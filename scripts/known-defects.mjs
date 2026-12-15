// Names match tests/known-bugs.test.mjs. Messages distinguish numerical
// mismatches reported by near(), which all have the same Boolean operands.
export const knownDefects = [
    {
        id: 'VEC-005',
        name: 'Y rotation agrees with quaternion rotation',
        scenario: 'Rotate +X by π/2 around +Y through both vector and quaternion paths.',
        assertion: { operator: '==', actual: false, expected: true, message: '1 != -1 at 2' },
    },
    {
        id: 'VEC-006',
        name: 'rotationTo maps a unit vector to its target',
        scenario: 'Apply Quat.rotationTo(+X, +Y) to +X and compare with +Y.',
        assertion: { operator: '==', actual: false, expected: true, message: '2 != 1 at 1' },
    },
    {
        id: 'VEC-007',
        name: 'rotationTo maps antiparallel directions',
        scenario: 'Apply Quat.rotationTo(+X, −X) to +X and compare with −X.',
        assertion: { operator: '==', actual: false, expected: true, message: '1 != -1 at 0' },
    },
    {
        id: 'VEC-008',
        name: 'conjugate agrees with conjugated for a non-unit quaternion',
        scenario: 'Compare both conjugate APIs for Quat(1, 2, 3, 4).',
        assertion: { operator: '==', actual: false, expected: true, message: '-0.03333333333333333 != -1 at 0' },
    },
];
