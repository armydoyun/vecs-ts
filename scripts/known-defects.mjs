// Names match tests/known-bugs.test.mjs. Messages distinguish numerical
// mismatches reported by near(), which all have the same Boolean operands.
export const knownDefects = [
    {
        id: 'VEC-008',
        name: 'conjugate agrees with conjugated for a non-unit quaternion',
        scenario: 'Compare both conjugate APIs for Quat(1, 2, 3, 4).',
        assertion: { operator: '==', actual: false, expected: true, message: '-0.03333333333333333 != -1 at 0' },
    },
];
