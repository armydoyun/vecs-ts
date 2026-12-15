// Intentionally red at the recovered v1.6.0 baseline. These are desired-behavior tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Quat } from '../dist/vec.js';

const near = (actual, expected, eps = 1e-10) => {
    assert.equal(actual.length, expected.length);
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) <= eps, `${v} != ${expected[i]} at ${i}`));
};

test('conjugate agrees with conjugated for a non-unit quaternion', () => {
    const q = new Quat(1, 2, 3, 4), a = q.clone.conjugate(), b = q.conjugated;
    near([a.x, a.y, a.z, a.w], [b.x, b.y, b.z, b.w]);
});
