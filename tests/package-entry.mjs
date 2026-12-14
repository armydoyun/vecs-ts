import assert from 'node:assert/strict';
import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat } from 'vecs-ts';

for (const constructor of [Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat]) {
    assert.equal(typeof constructor, 'function');
}
assert.deepEqual([...Vec3.add(new Vec3(1, 2, 3), new Vec3(4, 5, 6))], [5, 7, 9]);
console.log('Node ESM package entry point: nine constructors and Vec3 addition verified.');
