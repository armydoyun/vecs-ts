import assert from 'node:assert/strict';
import test from 'node:test';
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
