// Compares two builds of the library on the cases in benchmarks/cases.mjs.
//
//   node benchmarks/run.mjs --baseline-ref <git rev> [--candidate-dist <dir>]
//
// Both builds are produced by the repository's TypeScript (5.8.3) unless a
// dist directory is given. Every (build, case) pair is measured in its own
// process; build order alternates between cases and rounds. Options:
//   --baseline-ref REV | --baseline-dist DIR   comparison baseline (default: HEAD)
//   --candidate-dist DIR                       default: build of the working tree
//   --baseline-revision TEXT --candidate-revision TEXT   labels recorded for external dist directories
//   --rounds N (5)  --samples N (9)  --warmup MS (100)  --min-time MS (30)
//   --filter REGEX  --out FILE.json (raw samples, see stats.mjs)  --markdown FILE.md
// Recompute any saved result later with: node benchmarks/report.mjs FILE.json
// Passing the same directory twice is an A/A run that estimates the noise floor.
// With at most 9 rounds the permutation test is exact; the smallest possible p
// is 2 / C(2 * rounds, rounds), so many separate tests cannot reach a small
// family-wise p with 5 rounds (see the Holm column of report.mjs).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMA, renderMarkdown, renderSummary, renderTable, renderText, summarize } from './stats.mjs';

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
if (!(rounds >= 3 && rounds <= 9) || !(samples >= 9)) {
    throw new Error('Use 3 to 9 rounds (exact permutation test) and at least 9 samples per process');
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
    baseline = describeTarget('baseline', resolve(option('baseline-dist')), null, option('baseline-revision', 'external dist'));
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
    candidate = describeTarget('candidate', resolve(option('candidate-dist')), null, option('candidate-revision', 'external dist'));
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

const cases = new Map(selected.map(entry => [entry.name, { name: entry.name, group: entry.group, builds: { baseline: [], candidate: [] } }]));
const names = ['baseline', 'candidate'];
for (let round = 0; round < rounds; round++) {
    selected.forEach((entry, position) => {
        // The build measured first alternates with both the round and the case.
        const order = (round + position) % 2 === 0 ? [0, 1] : [1, 0];
        for (const targetIndex of order) {
            const output = run(process.execPath, ['--expose-gc', join(root, 'benchmarks/worker.mjs'),
                '--lib', targets[targetIndex].distDir, '--case', String(entry.index),
                '--warmup', String(warmup), '--samples', String(samples), '--min-time', String(minTime)]);
            const { digest, finiteSink, nsPerOp } = JSON.parse(output);
            cases.get(entry.name).builds[names[targetIndex]].push({
                round, measuredFirst: targetIndex === order[0], digest, finiteSink, nsPerOp,
            });
        }
    });
    console.error(`round ${round + 1}/${rounds} done`);
}
rmSync(work, { recursive: true, force: true });

const describe = ({ label, revision, srcSha256, distJsSha256 }) => ({ label, revision, srcSha256, distJsSha256 });
const archive = {
    schema: SCHEMA,
    environment,
    options: { rounds, samplesPerProcess: samples, warmupMs: warmup, minTimeMs: minTime, filter: option('filter') ?? null,
        blockSize: 1024, orderRule: 'baseline first when (round + caseIndex) is even', orderRecorded: true },
    baseline: describe(baseline),
    candidate: describe(candidate),
    cases: [...cases.values()],
};
const rows = summarize(archive);
console.log(renderText(renderTable(rows)));
console.log(`\n${renderSummary(rows)}`);

if (option('out')) {
    // One case per line keeps the file small and reviewable in diffs.
    const { cases: list, ...meta } = archive;
    const body = list.map(entry => `    ${JSON.stringify(entry)}`).join(',\n');
    writeFileSync(option('out'), `${JSON.stringify(meta, null, 4).replace(/\n}$/, ',')}\n    "cases": [\n${body}\n    ]\n}\n`);
}
if (option('markdown')) {
    writeFileSync(option('markdown'), renderMarkdown(renderTable(rows)));
}
if (rows.some(row => !row.sameDigest)) process.exitCode = 2;
