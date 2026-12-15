// Measures one case against one built library in a fresh process.
// Usage: node --expose-gc benchmarks/worker.mjs --lib <dist dir> --case <index>
//        [--warmup ms] [--samples n] [--min-time ms] [--list]
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { BLOCK, createCases, mulberry32 } from './cases.mjs';

function option(name, fallback) {
    const index = process.argv.indexOf(`--${name}`);
    return index === -1 ? fallback : process.argv[index + 1];
}

const cases = createCases();
if (process.argv.includes('--list')) {
    console.log(JSON.stringify(cases.map(({ name, group }) => ({ name, group }))));
    process.exit(0);
}

const libDir = resolve(option('lib'));
const entry = cases[Number(option('case'))];
const warmupMs = Number(option('warmup', 100));
const sampleCount = Number(option('samples', 9));
const minTimeMs = Number(option('min-time', 30));
const L = await import(pathToFileURL(join(libDir, 'vec.js')).href);
const seed = [...entry.name].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 0x01000193), 0x811c9dc5) >>> 0;
const { run, restore, digest } = entry.setup(L, mulberry32(seed));

// The digest covers every component of every result of one fresh block and is
// computed before any timed work, so it depends only on the inputs and the code.
const digestValue = digest();
restore();

let sink = 0;
function timedBlocks(limitMs) {
    let elapsed = 0;
    let blocks = 0;
    while (elapsed < limitMs) {
        restore();
        const start = performance.now();
        sink += run();
        elapsed += performance.now() - start;
        blocks++;
    }
    return { elapsed, blocks };
}

timedBlocks(warmupMs);
const nsPerOp = [];
for (let sample = 0; sample < sampleCount; sample++) {
    globalThis.gc?.();
    const { elapsed, blocks } = timedBlocks(minTimeMs);
    nsPerOp.push((elapsed * 1e6) / (blocks * BLOCK));
}

if (!Number.isFinite(sink)) {
    // Not an error: some inputs legitimately overflow. The sink only exists so
    // the timed results are consumed; report it so a degenerate state is visible.
    console.error(`non-finite sink in ${entry.name}`);
}
console.log(JSON.stringify({
    name: entry.name,
    group: entry.group,
    digest: digestValue.toString(16).padStart(8, '0'),
    nsPerOp,
    finiteSink: Number.isFinite(sink),
}));
