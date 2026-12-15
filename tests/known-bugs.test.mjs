// Desired-behavior tests for open defects. Each test added here must fail intentionally and
// be registered in scripts/known-defects.mjs with its exact assertion. No defect is open
// (VEC-008 moved to tests/quat-conjugate-inverse.test.mjs in EXPANSION-01A), so the file holds
// only the sentinel below. `npm run test:known` then succeeds and the verifier requires exactly
// this one passing test: a file without tests or any other test is rejected. Remove the sentinel
// when the first defect is registered. Its name must match emptyRegistryTestName in
// scripts/verify-known-defects.mjs.
import test from 'node:test';

test('no known defects are registered', () => {});
