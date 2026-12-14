// Intentionally red at the recovered v1.6.0 baseline. These are desired-behavior tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vec3, Quat } from '../dist/vec.js';

const near = (actual, expected, eps = 1e-10) => {
    assert.equal(actual.length, expected.length);
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) <= eps, `${v} != ${expected[i]} at ${i}`));
};

test('Vec3 static slerp returns the start at t=0', () => near([...Vec3.slerp(new Vec3(1, 0, 0), new Vec3(0, 1, 0), 0)], [1, 0, 0]));
test('Vec3 static slerp follows the expected quarter angle', () => near([...Vec3.slerp(new Vec3(1, 0, 0), new Vec3(0, 1, 0), 0.25)], [Math.cos(Math.PI / 8), Math.sin(Math.PI / 8), 0]));
test('Y rotation agrees with quaternion rotation', () => {
    const a = new Vec3(1, 0, 0), b = a.clone;
    a.rotateY(Math.PI / 2);
    b.rotationFromQuaternion(new Vec3(0, 1, 0), Math.PI / 2);
    near([...a], [...b]);
});
test('rotationTo maps a unit vector to its target', () => {
    const a = new Vec3(1, 0, 0), b = new Vec3(0, 1, 0);
    Quat.rotationTo(a, b).rotateVec3(a);
    near([...a], [...b]);
});
test('rotationTo maps antiparallel directions', () => {
    const a = new Vec3(1, 0, 0), b = new Vec3(-1, 0, 0);
    Quat.rotationTo(a, b).rotateVec3(a);
    near([...a], [...b]);
});
test('conjugate agrees with conjugated for a non-unit quaternion', () => {
    const q = new Quat(1, 2, 3, 4), a = q.clone.conjugate(), b = q.conjugated;
    near([a.x, a.y, a.z, a.w], [b.x, b.y, b.z, b.w]);
});
