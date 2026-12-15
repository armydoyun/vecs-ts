import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { SCHEMA, classify, holmAdjust, median, permutationP, quantile, summarize } from '../benchmarks/stats.mjs';

// Keeps the archived RECOVERY-04B samples and the statistics that read them
// consistent with the figures in docs/design/RECOVERY-04B.md.
const directory = new URL('../benchmarks/results/recovery-04b/', import.meta.url);
const load = name => JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
const near = (actual, expected, tolerance, label) =>
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} ≈ ${expected}`);

test('quantiles interpolate between order statistics', () => {
    assert.equal(median([3, 1, 2]), 2);
    assert.equal(median([4, 1, 3, 2]), 2.5);
    assert.equal(quantile([1, 2, 3, 4], 0.25), 1.75);
    assert.equal(quantile([1, 2, 3, 4], 0.75), 3.25);
    assert.equal(quantile([5], 0.9), 5);
});

test('the exact permutation test enumerates every split', () => {
    assert.equal(permutationP([1, 2, 3], [4, 5, 6]), 2 / 20);
    assert.equal(permutationP([1, 2, 3], [1, 2, 3]), 1);
    assert.equal(permutationP([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]), 2 / 252);
});

test('Holm adjustment is monotone and capped at 1', () => {
    near(holmAdjust([0.01, 0.04, 0.03])[0], 0.03, 1e-12, 'smallest');
    assert.deepEqual(holmAdjust([0.01, 0.04, 0.03]).map(value => Number(value.toFixed(12))), [0.03, 0.06, 0.06]);
    assert.deepEqual(holmAdjust([0.6, 0.9]), [1, 1]);
});

test('a verdict needs both p <= 0.05 and a shift of at least 3%', () => {
    assert.equal(classify(0.7, 0.008), 'faster');
    assert.equal(classify(1.2, 0.03), 'SLOWER');
    assert.equal(classify(0.99, 0.008), 'no difference detected');
    assert.equal(classify(0.5, 0.2), 'no difference detected');
    assert.equal(classify(1.115, 0.071), 'no difference detected');
});

const archives = readdirSync(directory).filter(name => name.endsWith('.json')).sort();
test('every archived result is present', () => {
    assert.deepEqual(archives, [
        'a-a-control.json', 'baseline-vs-final.json', 'candidate-b-isolated.json',
        'candidate-c-isolated.json', 'supplementary-mat3-new-9rounds.json',
    ]);
});

for (const name of archives) {
    test(`${name} holds complete raw samples`, () => {
        const archive = load(name);
        assert.equal(archive.schema, SCHEMA);
        assert.equal(archive.environment.node, 'v22.23.5');
        assert.equal(archive.environment.typescript, 'Version 5.8.3');
        for (const side of ['baseline', 'candidate']) {
            assert.match(archive[side].distJsSha256, /^[0-9a-f]{64}$/);
            assert.ok(archive[side].revision);
        }
        const supplementary = name.startsWith('supplementary');
        assert.equal(archive.cases.length, supplementary ? 1 : 51);
        for (const entry of archive.cases) {
            for (const side of ['baseline', 'candidate']) {
                const runs = entry.builds[side];
                assert.equal(runs.length, archive.options.rounds, `${entry.name} ${side} rounds`);
                assert.deepEqual(runs.map(run => run.round), runs.map((_, index) => index));
                for (const run of runs) {
                    assert.equal(run.nsPerOp.length, archive.options.samplesPerProcess);
                    assert.ok(run.nsPerOp.every(value => Number.isFinite(value) && value > 0), entry.name);
                    assert.equal(typeof run.measuredFirst, 'boolean');
                    assert.match(run.digest, /^[0-9a-f]{8}$/);
                }
            }
            // Within one round exactly one build ran first.
            entry.builds.baseline.forEach((run, index) =>
                assert.notEqual(run.measuredFirst, entry.builds.candidate[index].measuredFirst, entry.name));
        }
        for (const row of summarize(archive)) {
            assert.ok(row.sameDigest, `${row.name} digest`);
            assert.ok(row.finite, `${row.name} finiteness`);
        }
    });
}

test('the final comparison reproduces the figures of the design document', () => {
    const rows = summarize(load('baseline-vs-final.json'));
    const byName = name => rows.find(row => row.name === name);
    assert.equal(rows.filter(row => row.verdict === 'faster').length, 34);
    assert.equal(rows.filter(row => row.verdict === 'SLOWER').length, 0);
    assert.equal(rows.filter(row => row.verdict === 'no difference detected').length, 17);
    near(byName('Mat3.invert').ratio, 0.109, 0.0005, 'Mat3.invert ratio');
    assert.equal(byName('Mat3.invert').roundsFaster, 5);
    // A regression of Mat3.new is not excluded: 4 of 5 rounds were slower.
    near(byName('Mat3.new').ratio, 1.115, 0.0005, 'Mat3.new ratio');
    near(byName('Mat3.new').p, 0.071, 0.0005, 'Mat3.new p');
    assert.equal(byName('Mat3.new').roundsFaster, 1);
    // Five rounds cannot reach a small family-wise p over 51 tests.
    near(Math.min(...rows.map(row => row.p)), 2 / 252, 1e-12, 'smallest possible p');
    assert.ok(rows.every(row => row.pHolm > 0.05));
});

test('the control and isolated runs reproduce the documented counts', () => {
    const count = (name, verdict) => summarize(load(name)).filter(row => row.verdict === verdict).length;
    assert.equal(count('a-a-control.json', 'SLOWER'), 1);
    assert.equal(count('a-a-control.json', 'faster'), 0);
    assert.equal(count('candidate-b-isolated.json', 'faster'), 33);
    assert.equal(count('candidate-b-isolated.json', 'SLOWER'), 0);
    assert.equal(count('candidate-c-isolated.json', 'no difference detected'), 51);
});
