// Names match tests/known-bugs.test.mjs. Messages distinguish numerical
// mismatches reported by near(), which all have the same Boolean operands.
export const knownDefects = [
    {
        id: 'VEC-001',
        name: 'Vec4.w accesses its own component',
        scenario: 'Read w from Vec4(1, 2, 3, 4) before trying to set it.',
        assertion: { operator: 'strictEqual', actual: 3, expected: 4 },
    },
    {
        id: 'VEC-002',
        name: 'IntVec4.w accesses its own component',
        scenario: 'Read w from IntVec4(1, 2, 3, 4).',
        assertion: { operator: 'strictEqual', actual: 3, expected: 4 },
    },
    {
        id: 'VEC-003',
        name: 'Vec3 static slerp returns the start at t=0',
        scenario: 'Interpolate +X to +Y at t=0 and compare with +X.',
        assertion: { operator: '==', actual: false, expected: true, message: 'NaN != 1 at 0' },
    },
    {
        id: 'VEC-004',
        name: 'Vec3 static slerp follows the expected quarter angle',
        scenario: 'Interpolate +X to +Y at t=0.25 and compare with the direction at π/8.',
        assertion: { operator: '==', actual: false, expected: true, message: '0.947446718542787 != 0.9238795325112867 at 0' },
    },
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
    {
        id: 'VEC-009',
        name: 'self-aliasing swizzle preserves source components',
        scenario: 'Assign v.zyx = v for Vec3(1, 2, 3).',
        assertion: { operator: 'deepStrictEqual', actual: [3, 2, 3], expected: [3, 2, 1] },
    },
];
