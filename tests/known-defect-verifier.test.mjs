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

test('rejects an explicit process exit after matching every registered assertion', t => {
    const dir = mkdtempSync(join(tmpdir(), 'vecs-ts-worker-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, 'fixture.mjs');
    const original = `
        import { AssertionError } from 'node:assert';
        import test from 'node:test';
        for (const { name, assertion } of ${JSON.stringify(knownDefects)}) {
            test(name, () => { throw new AssertionError(assertion); });
        }
    `;
    const verifier = fileURLToPath(new URL('../scripts/verify-known-defects.mjs', import.meta.url));

    writeFileSync(file, original);
    const normal = spawnSync(process.execPath, [verifier, file], { encoding: 'utf8' });
    assert.equal(normal.status, 0, normal.stderr);
    assert.equal(normal.stdout.match(/^Matched /gm)?.length, knownDefects.length, normal.stdout);

    for (const code of [0, 7]) {
        writeFileSync(file, `${original}\nsetTimeout(() => process.exit(${code}), 100);\n`);
        const result = spawnSync(process.execPath, [verifier, file], { encoding: 'utf8' });
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, /worker did not complete successfully/);
    }
});
