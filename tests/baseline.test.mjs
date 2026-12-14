import test from 'node:test';
import assert from 'node:assert/strict';
import { Vec2, Vec3, IntVec3, Mat2, Mat3 } from '../dist/vec.js';

const near = (actual, expected, eps = 1e-10) => {
    assert.equal(actual.length, expected.length);
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) <= eps, `${v} != ${expected[i]} at ${i}`));
};

test('Vec2 normalization', () => near([...new Vec2(3, 4).normalize()], [0.6, 0.8]));
test('Vec3 static addition preserves operands', () => {
    const a = new Vec3(1, 2, 3), b = new Vec3(4, 5, 6);
    assert.deepEqual([...Vec3.add(a, b)], [5, 7, 9]);
    assert.deepEqual([...a], [1, 2, 3]);
    assert.deepEqual([...b], [4, 5, 6]);
});
test('Vec3 cross product and aliasing', () => {
    const a = new Vec3(1, 2, 3), b = new Vec3(4, 5, 6);
    assert.deepEqual([...Vec3.cross(a, b)], [-3, 6, -3]);
    assert.deepEqual([...a.cross(a)], [0, 0, 0]);
});
test('IntVec3 floors negative block coordinates', () => assert.deepEqual([...new IntVec3(-1.2, 2.9, -0.1)], [-2, 2, -1]));
test('Mat2 inverse', () => {
    const a = new Mat2(1, 2, 3, 4);
    near([...Mat2.mul(a, a.inversed)], [...Mat2.identity]);
});
test('Mat3 inverse and self multiplication', () => {
    const a = new Mat3(1, 2, 3, 0, 1, 4, 5, 6, 0);
    near([...Mat3.mul(a, a.inversed)], [...Mat3.identity]);
    const square = Mat3.mul(a, a);
    near([...a.mul(a)], [...square]);
});
