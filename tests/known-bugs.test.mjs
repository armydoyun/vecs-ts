// Desired-behavior tests for open defects. Each test added here must fail intentionally and
// be registered in scripts/known-defects.mjs with its exact assertion. No defect is open
// (VEC-008 moved to tests/quat-conjugate-inverse.test.mjs in EXPANSION-01A), so this file
// has no tests; `npm run test:known` then succeeds and `npm run verify` requires that.
