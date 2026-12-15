import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { knownDefects } from '../scripts/known-defects.mjs';
import { verifyKnownDefects } from '../scripts/verify-known-defects.mjs';

const file = '/tests/known-bugs.test.mjs';
const defect = {
    id: 'FIXTURE-001',
    name: 'matches the registered vector',
    assertion: { operator: 'deepStrictEqual', actual: [3, 2, 3], expected: [3, 2, 1] },
};
const failure = {
    type: 'test:fail',
    data: {
        file,
        name: defect.name,
        nesting: 0,
        details: {
            error: { failureType: 'testCodeFailure', cause: { code: 'ERR_ASSERTION', ...defect.assertion } },
        },
    },
};
const summary = {
    type: 'test:summary',
    data: { success: false, counts: { tests: 1, failed: 1, cancelled: 0, skipped: 0, todo: 0, suites: 0 } },
};

test('accepts the exact registered assertion and completed run', async () => {
    assert.deepEqual(await verifyKnownDefects([failure, summary], [defect], file), {
        matched: [defect],
        problems: [],
    });
});

const changed = overrides => ({ ...failure, data: { ...failure.data, ...overrides } });
for (const [description, events, diagnostic] of [
    ['wrong assertion operands', [changed({ details: { error: {
        failureType: 'testCodeFailure',
        cause: { code: 'ERR_ASSERTION', ...defect.assertion, actual: [0, 0, 0] },
    } } }), summary], /unexpected failure/],
    ['unexpected exception', [changed({ details: { error: {
        failureType: 'testCodeFailure', cause: new TypeError('invalid operand'),
    } } }), summary], /unexpected failure/],
    ['unexpected pass', [{ ...failure, type: 'test:pass' }, summary], /unexpectedly passed/],
    ['duplicate result', [failure, failure, summary], /Unexpected test result/],
    ['unregistered failure', [changed({ name: 'something else' }), summary], /Unexpected test result/],
    ['child process failure', [failure, changed({ name: file, details: {
        error: { failureType: 'testCodeFailure', message: 'test failed', cause: 'test failed' },
    } }), summary], /Unexpected test result/],
    ['skipped case', [changed({ skip: 'disabled' }), summary], /skipped or marked todo/],
    ['missing case', [summary], /missing/],
    ['incomplete process', [failure], /runner summary/],
]) {
    test(`rejects ${description}`, async () => {
        const { problems } = await verifyKnownDefects(events, [defect], file);
        assert.match(problems.join('\n'), diagnostic);
    });
}

const placeholder = { type: 'test:pass', data: { name: file, nesting: 0, details: { type: 'test' } } };
const emptySummary = {
    type: 'test:summary',
    data: { success: true, counts: { tests: 1, failed: 0, passed: 1, cancelled: 0, skipped: 0, todo: 0, suites: 0 } },
};

test('with an empty registry accepts a file without tests (Node.js 22 and 24 result shapes)', async () => {
    assert.deepEqual(await verifyKnownDefects([placeholder, emptySummary], [], file), { matched: [], problems: [] });
    const withFile = { ...placeholder, data: { ...placeholder.data, file } };
    assert.deepEqual(await verifyKnownDefects([withFile, emptySummary], [], file), { matched: [], problems: [] });
});

test('with an empty registry rejects a placeholder that belongs to another file', async () => {
    const other = { ...placeholder, data: { ...placeholder.data, file: '/elsewhere.test.mjs' } };
    const { problems } = await verifyKnownDefects([other, emptySummary], [], file);
    assert.match(problems.join('\n'), /Unexpected test result/);
});

for (const [description, events, diagnostic] of [
    ['a passing test', [{ type: 'test:pass', data: { file, name: 'extra', nesting: 0, details: {} } }, emptySummary], /Unexpected test result/],
    ['a failing test', [failure, summary], /Unexpected test result/],
    ['a passing test next to the placeholder', [placeholder, { type: 'test:pass', data: { file, name: 'extra', nesting: 0, details: {} } },
        { ...emptySummary, data: { ...emptySummary.data, counts: { ...emptySummary.data.counts, tests: 2, passed: 2 } } }], /Unexpected test result/],
    ['a file crash', [{ type: 'test:fail', data: { file, name: file, nesting: 0, details: { error: { message: 'crash' } } } },
        { ...emptySummary, data: { success: false, counts: { ...emptySummary.data.counts, failed: 1, passed: 0 } } }], /Unexpected test result/],
    ['a missing placeholder', [emptySummary], /contain no tests/],
    ['an incomplete run', [placeholder], /runner summary/],
    ['a skipped placeholder', [{ ...placeholder, data: { ...placeholder.data, skip: 'x' } }, emptySummary], /Unexpected test result|contain no tests/],
]) {
    test(`with an empty registry rejects ${description}`, async () => {
        const { problems } = await verifyKnownDefects(events, [], file);
        assert.match(problems.join('\n'), diagnostic);
    });
}

test('with a registered defect rejects the empty-file placeholder', async () => {
    const { problems } = await verifyKnownDefects([placeholder, emptySummary], [defect], file);
    assert.match(problems.join('\n'), /missing/);
    assert.match(problems.join('\n'), /runner summary/);
});

const verifier = fileURLToPath(new URL('../scripts/verify-known-defects.mjs', import.meta.url));
const fixtureDefect = {
    id: 'FIXTURE-002',
    name: 'fixture defect',
    assertion: { operator: 'strictEqual', actual: 1, expected: 2, message: 'Expected values to be strictly equal:\n\n1 !== 2\n' },
};
const fixture = (t, defects, body) => {
    const dir = mkdtempSync(join(tmpdir(), 'vecs-ts-worker-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const registry = join(dir, 'registry.mjs');
    const file = join(dir, 'fixture.mjs');
    writeFileSync(registry, `export const knownDefects = ${JSON.stringify(defects)};`);
    writeFileSync(file, body);
    const run = () => spawnSync(process.execPath, [verifier, file, registry], { encoding: 'utf8' });
    return { file, run };
};
const failingTest = `import test from 'node:test'; import assert from 'node:assert';
    test(${JSON.stringify(fixtureDefect.name)}, () => assert.strictEqual(1, 2));`;

test('the verifier process accepts an empty registry with a file that has no tests', t => {
    const { run } = fixture(t, [], '// no tests\n');
    const result = run();
    assert.equal(result.status, 0, result.stderr);
});

test('the verifier process rejects tests while the registry is empty', t => {
    const { run } = fixture(t, [], failingTest);
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unexpected test result/);
});

test('the verifier process accepts a registered failing assertion', t => {
    const { run } = fixture(t, [fixtureDefect], failingTest);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Matched FIXTURE-002/);
});

test('the verifier process rejects a registered defect that no longer fails', t => {
    const { run } = fixture(t, [fixtureDefect], '// the test was removed\n');
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /FIXTURE-002 missing/);
});

test('rejects an explicit process exit after matching every registered assertion', t => {
    const { file, run } = fixture(t, [fixtureDefect], failingTest);
    const normal = run();
    assert.equal(normal.status, 0, normal.stderr);
    assert.equal(normal.stdout.match(/^Matched /gm)?.length, 1, normal.stdout);

    for (const code of [0, 7]) {
        writeFileSync(file, `${failingTest}\nsetTimeout(() => process.exit(${code}), 100);\n`);
        const result = run();
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, /worker did not complete successfully/);
    }
});

test('the committed registry matches the committed known-bugs file', () => {
    const result = spawnSync(process.execPath, [verifier], { encoding: 'utf8', cwd: fileURLToPath(new URL('..', import.meta.url)) });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.match(/^Matched /gm)?.length ?? 0, knownDefects.length, result.stdout);
});
