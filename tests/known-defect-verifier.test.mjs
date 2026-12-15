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

// With no registered defect the known-defect file holds exactly one passing test with this name.
// An empty file is not accepted: Node.js 24 reports it with the same file, line 1 and column 1 as a
// real test at the top of a file, so only the test's name can tell an unregistered test apart.
const sentinelName = 'no known defects are registered';
const sentinel = {
    type: 'test:pass',
    data: { file, name: sentinelName, nesting: 0, line: 6, column: 5, details: { duration_ms: 1, type: 'test' } },
};
const emptySummary = {
    type: 'test:summary',
    data: { success: true, counts: { tests: 1, failed: 0, passed: 1, cancelled: 0, skipped: 0, todo: 0, suites: 0 } },
};
const passing = name => ({ type: 'test:pass', data: { file, name, nesting: 0, details: { type: 'test' } } });

test('with an empty registry accepts exactly the sentinel test', async () => {
    assert.deepEqual(await verifyKnownDefects([sentinel, emptySummary], [], file), { matched: [], problems: [] });
});

const counts = (tests, passed, failed = 0) => ({
    type: 'test:summary',
    data: { success: failed === 0, counts: { tests, failed, passed, cancelled: 0, skipped: 0, todo: 0, suites: 0 } },
});
for (const [description, events, diagnostic] of [
    ['an unregistered test named after the file path (F4)', [passing(file), emptySummary], /Unexpected test result/],
    ['the file-level result of a file without tests (Node.js 22 shape)',
        [{ type: 'test:pass', data: { name: file, nesting: 0, details: { type: 'test' } } }, emptySummary], /Unexpected test result/],
    ['the file-level result of a file without tests (Node.js 24 shape)',
        [{ type: 'test:pass', data: { file, name: file, nesting: 0, line: 1, column: 1, details: { type: 'test' } } }, emptySummary], /Unexpected test result/],
    ['a missing sentinel', [counts(0, 0)], /sentinel|runner summary/],
    ['an unregistered test next to the sentinel', [sentinel, passing('extra'), counts(2, 2)], /Unexpected test result/],
    ['a duplicate sentinel', [sentinel, sentinel, counts(2, 2)], /Unexpected test result/],
    ['a failing test', [failure, summary], /Unexpected test result/],
    ['a failing sentinel', [{ ...failure, data: { ...failure.data, name: sentinelName } }, summary], /Unexpected test result/],
    ['a file crash', [{ type: 'test:fail', data: { file, name: file, nesting: 0, details: { error: { message: 'crash' } } } },
        counts(1, 0, 1)], /Unexpected test result/],
    ['a sentinel from another file', [{ ...sentinel, data: { ...sentinel.data, file: '/elsewhere.test.mjs' } }, emptySummary], /Unexpected test result/],
    ['a nested sentinel', [{ ...sentinel, data: { ...sentinel.data, nesting: 1 } }, emptySummary], /Unexpected test result/],
    ['a skipped sentinel', [{ ...sentinel, data: { ...sentinel.data, skip: 'x' } }, emptySummary], /Unexpected test result|sentinel/],
    ['a todo sentinel', [{ ...sentinel, data: { ...sentinel.data, todo: true } }, emptySummary], /Unexpected test result|sentinel/],
    ['an incomplete run', [sentinel], /runner summary/],
]) {
    test(`with an empty registry rejects ${description}`, async () => {
        const { problems } = await verifyKnownDefects(events, [], file);
        assert.ok(problems.length > 0, 'expected a problem');
        assert.match(problems.join('\n'), diagnostic);
    });
}

test('with a registered defect rejects the sentinel test', async () => {
    const { problems } = await verifyKnownDefects([sentinel, summary], [defect], file);
    assert.match(problems.join('\n'), /Unexpected test result/);
    assert.match(problems.join('\n'), /missing/);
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

const sentinelFile = `import test from 'node:test';\ntest(${JSON.stringify(sentinelName)}, () => {});\n`;

test('the verifier process accepts an empty registry with only the sentinel test', t => {
    const { run } = fixture(t, [], sentinelFile);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
});

for (const [description, body] of [
    ['a test named after its own file path (F4)', `import test from 'node:test';
import { fileURLToPath } from 'node:url';
test(fileURLToPath(import.meta.url), () => {});
`],
    ['a test at line 1, column 1 through a hoisted import', `test(import.meta.filename, () => {});import test from 'node:test';`],
    ['a passing test with another name', `import test from 'node:test';\ntest('something else', () => {});\n`],
    ['a failing test', failingTest],
    ['a file without tests', '// no tests\n'],
]) {
    test(`the verifier process rejects ${description} while the registry is empty`, t => {
        const { run } = fixture(t, [], body);
        const result = run();
        assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
    });
}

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
