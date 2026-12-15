// Compares two builds of the library on the cases in benchmarks/cases.mjs.
//
//   node benchmarks/run.mjs --baseline-ref <git rev> [--candidate-dist <dir>]
//
// Both builds are produced by the repository's TypeScript (5.8.3) unless a
// dist directory is given. Every (build, case) pair is measured in its own
// process; build order alternates between cases and rounds. Options:
//   --baseline-ref REV | --baseline-dist DIR   comparison baseline (default: HEAD)
//   --candidate-dist DIR                       default: build of the working tree
//   --rounds N (5)  --samples N (9)  --warmup MS (100)  --min-time MS (30)
//   --filter REGEX  --out FILE.json  --markdown FILE.md
// Passing the same directory twice is an A/A run that estimates the noise floor.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tsc = join(root, 'node_modules/typescript/bin/tsc');
const args = process.argv.slice(2);
const option = (name, fallback) => {
    const index = args.indexOf(`--${name}`);
    return index === -1 ? fallback : args[index + 1];
};
const rounds = Number(option('rounds', 5));
const samples = Number(option('samples', 9));
const warmup = Number(option('warmup', 100));
const minTime = Number(option('min-time', 30));
const filter = option('filter') ? new RegExp(option('filter')) : null;
if (!(rounds >= 3) || !(samples >= 9)) {
    throw new Error('Use at least 3 rounds and 9 samples per process');
}

function run(command, commandArgs, options = {}) {
    const result = spawnSync(command, commandArgs, { encoding: 'utf8', cwd: root, maxBuffer: 1 << 26, ...options });
    if (result.error || result.status !== 0) {
        throw new Error(`${command} ${commandArgs.join(' ')} failed: ${result.error ?? result.stderr}`);
    }
    return result.stdout;
}

function hashFiles(dir, extension) {
    const hash = createHash('sha256');
    for (const file of readdirSync(dir).filter(name => name.endsWith(extension)).sort()) {
        hash.update(file).update('\0').update(readFileSync(join(dir, file))).update('\0');
    }
    return hash.digest('hex');
}

const work = mkdtempSync(join(tmpdir(), 'vecs-ts-bench-'));
function build(srcDir, label) {
    const outDir = join(work, label, 'dist');
    run(process.execPath, [tsc, '-p', join(srcDir, 'tsconfig.json'), '--outDir', outDir]);
    return outDir;
}

function describeTarget(label, distDir, srcDir, revision) {
    return { label, distDir, revision, srcSha256: srcDir ? hashFiles(join(srcDir, 'src'), '.ts') : null,
        distJsSha256: hashFiles(distDir, '.js') };
}

const dirty = run('git', ['status', '--porcelain', '--', 'src', 'tsconfig.json']).trim() !== '';
const head = run('git', ['rev-parse', 'HEAD']).trim();
let baseline;
if (option('baseline-dist')) {
    baseline = describeTarget('baseline', resolve(option('baseline-dist')), null, 'external dist');
} else {
    const ref = option('baseline-ref', 'HEAD');
    const sha = run('git', ['rev-parse', ref]).trim();
    const srcDir = join(work, 'baseline-src');
    mkdirSync(srcDir);
    const archive = spawnSync('git', ['archive', sha, 'src', 'tsconfig.json'], { cwd: root, maxBuffer: 1 << 26 });
    if (archive.status !== 0) throw new Error('git archive failed');
    run('tar', ['-x', '-C', srcDir], { input: archive.stdout });
    baseline = describeTarget('baseline', build(srcDir, 'baseline'), srcDir, sha);
}
let candidate;
if (option('candidate-dist')) {
    candidate = describeTarget('candidate', resolve(option('candidate-dist')), null, 'external dist');
} else {
    candidate = describeTarget('candidate', build(root, 'candidate'), root, `${head}${dirty ? '+working-tree' : ''}`);
}

const targets = [baseline, candidate];
const listing = JSON.parse(run(process.execPath, [join(root, 'benchmarks/worker.mjs'), '--list']));
const selected = listing.map((entry, index) => ({ ...entry, index })).filter(entry => !filter || filter.test(entry.name));
const environment = {
    node: process.version,
    typescript: run(process.execPath, [tsc, '-v']).trim(),
    platform: `${process.platform} ${process.arch}`,
    cpu: `${cpus()[0].model} x${cpus().length}`,
    memoryGiB: Math.round(totalmem() / 2 ** 30),
    rounds, samplesPerProcess: samples, warmupMs: warmup, minTimeMs: minTime,
};
console.error(JSON.stringify({ environment, baseline, candidate }, null, 2));

const results = new Map(selected.map(entry => [entry.name, { ...entry, runs: [[], []] }]));
for (let round = 0; round < rounds; round++) {
    selected.forEach((entry, position) => {
        // The build measured first alternates with both the round and the case.
        const order = (round + position) % 2 === 0 ? [0, 1] : [1, 0];
        for (const targetIndex of order) {
            const output = run(process.execPath, ['--expose-gc', join(root, 'benchmarks/worker.mjs'),
                '--lib', targets[targetIndex].distDir, '--case', String(entry.index),
                '--warmup', String(warmup), '--samples', String(samples), '--min-time', String(minTime)]);
            results.get(entry.name).runs[targetIndex].push({ round, ...JSON.parse(output) });
        }
    });
    console.error(`round ${round + 1}/${rounds} done`);
}
rmSync(work, { recursive: true, force: true });

const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Two-sided exact permutation test on process medians (difference of means).
function permutationP(a, b) {
    const all = [...a, ...b];
    const total = all.reduce((sum, value) => sum + value, 0);
    const observed = Math.abs(a.reduce((s, v) => s + v, 0) / a.length - (total - a.reduce((s, v) => s + v, 0)) / b.length);
    let extreme = 0;
    let count = 0;
    const pick = (start, chosen, sum) => {
        if (chosen === a.length) {
            const diff = Math.abs(sum / a.length - (total - sum) / b.length);
            count++;
            if (diff >= observed - 1e-12 * Math.abs(observed)) extreme++;
            return;
        }
        for (let index = start; index <= all.length - (a.length - chosen); index++) {
            pick(index + 1, chosen + 1, sum + all[index]);
        }
    };
    pick(0, 0, 0);
    return extreme / count;
}

const rows = [];
let mismatches = 0;
for (const entry of results.values()) {
    const [base, cand] = entry.runs;
    const digests = new Set([...base, ...cand].map(item => item.digest));
    const sameDigest = digests.size === 1;
    if (!sameDigest) mismatches++;
    const processMedians = runs => runs.map(item => median(item.nsPerOp));
    const baseMedians = processMedians(base);
    const candMedians = processMedians(cand);
    const baseMedian = median(base.flatMap(item => item.nsPerOp));
    const candMedian = median(cand.flatMap(item => item.nsPerOp));
    const pairedRatios = baseMedians.map((value, index) => candMedians[index] / value);
    rows.push({
        name: entry.name, group: entry.group, digest: sameDigest ? [...digests][0] : [...digests].join('/'), sameDigest,
        baseNs: baseMedian, candNs: candMedian, ratio: candMedian / baseMedian,
        p: permutationP(baseMedians, candMedians),
        baseProcessMedians: baseMedians, candProcessMedians: candMedians,
        ratioMin: Math.min(...pairedRatios), ratioMax: Math.max(...pairedRatios),
        finite: [...base, ...cand].every(item => item.finiteSink),
    });
}
const classify = row => row.p <= 0.05 && Math.abs(row.ratio - 1) >= 0.03
    ? (row.ratio < 1 ? 'faster' : 'SLOWER') : 'no change';
for (const row of rows) row.verdict = classify(row);

const fmt = (value, digits = 2) => value.toFixed(digits);
const header = ['case', 'group', 'base ns/op', 'cand ns/op', 'cand/base', 'range', 'p', 'verdict', 'digest'];
const table = rows.map(row => [row.name, row.group, fmt(row.baseNs), fmt(row.candNs), fmt(row.ratio, 3),
    `${fmt(row.ratioMin, 3)}-${fmt(row.ratioMax, 3)}`, fmt(row.p, 3), row.verdict, row.sameDigest ? `${row.digest} ok` : `MISMATCH ${row.digest}`]);
const widths = header.map((title, column) => Math.max(title.length, ...table.map(cells => cells[column].length)));
const line = cells => cells.map((cell, column) => cell.padEnd(widths[column])).join('  ');
console.log([line(header), ...table.map(line)].join('\n'));
console.log(`\n${rows.filter(r => r.verdict === 'faster').length} faster, ${rows.filter(r => r.verdict === 'SLOWER').length} slower, `
    + `${rows.filter(r => r.verdict === 'no change').length} no change of ${rows.length}; digest mismatches: ${mismatches}`);

if (option('out')) {
    writeFileSync(option('out'), JSON.stringify({ environment, baseline, candidate, rows, runs: [...results.values()] }, null, 2));
}
if (option('markdown')) {
    const md = [`| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`, ...table.map(cells => `| ${cells.join(' | ')} |`)];
    writeFileSync(option('markdown'), md.join('\n') + '\n');
}
if (mismatches) process.exitCode = 2;
