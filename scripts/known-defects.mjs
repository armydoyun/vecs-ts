// Registry of known defects whose desired-behavior tests live in tests/known-bugs.test.mjs.
// Each entry names a test that must fail with exactly the recorded assertion.
// The registry is empty when no known defect is open (VEC-008 was the last one and was
// promoted to tests/quat-conjugate-inverse.test.mjs in EXPANSION-01A). The verifier and CI
// then require tests/known-bugs.test.mjs to hold exactly one passing sentinel test and succeed.
//
// Entry shape (names must match tests/known-bugs.test.mjs):
// {
//     id: 'VEC-nnn',
//     name: 'test name',
//     scenario: 'what is compared',
//     assertion: { operator, actual, expected, message },
// }
export const knownDefects = [];
