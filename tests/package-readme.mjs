import assert from 'node:assert/strict';
import { Vec3, Quat, Mat2, Mat3, Mat4, RotationPriority } from 'vecs-ts';

// The README examples, run against the installed package.
const v1 = new Vec3(1, 2, 3);
const v2 = new Vec3(4, 5, 6);
const v3 = Vec3.add(v1, v2);
assert.equal(v3.toString(), '(5.00, 7.00, 9.00)');
assert.equal(v1.toString(), '(1.00, 2.00, 3.00)');
assert.equal(v1.clone.add(v2).toString(), '(5.00, 7.00, 9.00)');
v1.add(v2).mulScalar(2);
assert.equal(v1.toString(), '(10.00, 14.00, 18.00)');
assert.ok(Number.isFinite(v1.length));
assert.ok(Math.abs(v1.normalized.length - 1) < 1e-12);
assert.equal(Vec3.dot(v1, v2), 218);
assert.equal(Vec3.cross(v1, v2).toString(), '(-6.00, 12.00, -6.00)');

const point = new Vec3(1, 0, 0);
const axis = new Vec3(0, 1, 0);
point.rotationFromQuaternion(axis, Math.PI / 2);
assert.equal(point.round(5).toString(), '(0.00, 0.00, -1.00)');
point.rotationFromEuler(new Vec3(0, Math.PI / 2, 0), RotationPriority.YXZ);
assert.equal(point.round(5).toString(), '(-1.00, 0.00, 0.00)');

const matrix = new Mat3(1, 2, 3, 0, 1, 4, 5, 6, 0);
assert.deepEqual([...Mat3.mul(matrix, Mat3.identity)], [1, 2, 3, 0, 1, 4, 5, 6, 0]);
const exactInverse = [-24, 18, 5, 20, -15, -4, -5, 4, 1];
[...matrix.inversed].forEach((value, index) => {
    assert.ok(Math.abs(value - exactInverse[index]) <= 1e-12 * Math.max(1, Math.abs(exactInverse[index])), `inverse [${index}]: ${value}`);
});
assert.deepEqual([...matrix.transposed], [1, 0, 5, 2, 1, 6, 3, 4, 0]);
assert.equal(Mat3.mul(matrix, Mat3.identity).toString(), '┌ 1 2 3 ┐\n│ 0 1 4 │\n└ 5 6 0 ┘');

// The Mat4 README example.
const entries = [
    1, 0, 0, 2,
    0, 2, 0, 3,
    0, 0, 4, 4,
    0, 0, 0, 1,
];
const m4 = new Mat4(...entries);
assert.equal(m4.determinant, 8);
assert.deepEqual([...m4.inversed], [1, 0, 0, -2, 0, 0.5, 0, -1.5, 0, 0, 0.25, -1, 0, 0, 0, 1]);
assert.equal(Mat4.mul(m4, m4.inversed).toString(), '┌ 1 0 0 0 ┐\n│ 0 1 0 0 │\n│ 0 0 1 0 │\n└ 0 0 0 1 ┘');
assert.equal(m4.clone.invert().mul(m4).trace, 4);
assert.deepEqual([...m4], entries, 'the README example leaves its matrix untouched');

// The multiplyVector README example.
const m3 = new Mat3(1, 2, 3, 0, 1, 4, 5, 6, 0);
const mv = new Vec3(2, -1, 3);
assert.deepEqual(Mat3.multiplyVector(m3, mv).toArray(), [9, 11, 4]);
assert.deepEqual(m3.multiplyVector(mv).toArray(), [9, 11, 4]);
assert.deepEqual(mv.toArray(), [2, -1, 3]);
assert.deepEqual([...m3], [1, 2, 3, 0, 1, 4, 5, 6, 0]);
assert.deepEqual(new Mat2(0, -1, 1, 0).multiplyVector({ x: 1, y: 0 }).toArray(), [0, 1]);
assert.deepEqual(new Mat4(...entries).multiplyVector({ x: 1, y: 1, z: 1, w: 1 }).toArray(), [3, 5, 8, 1]);

// The transformPoint / transformDirection README example.
const tm = new Mat3(0, -1, 5, 1, 0, -2, 0, 0, 1);
assert.deepEqual(tm.transformPoint({ x: 1, y: 0 }).toArray(), [5, -1]);
assert.deepEqual(tm.transformDirection({ x: 1, y: 0 }).toArray(), [0, 1]);
assert.deepEqual(Mat3.transformPoint(tm, { x: 2, y: 3 }).toArray(), [2, 0]);
assert.deepEqual(new Mat4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1).transformPoint({ x: 2, y: 4, z: 1 }).toArray(), [1, 2, 0.5]);
assert.deepEqual(new Mat4(2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1).transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [2, 3, 4]);

// The transform factories README example.
const near = (actual, expected) => actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-12, `${value} vs ${expected[i]}`));
const ft = Mat4.fromTranslation({ x: 10, y: 20, z: 30 });
const fr = Mat4.fromRotationZ(Math.PI / 2);
const fs = Mat4.fromScale({ x: 2, y: 3, z: 4 });
const trs = Mat4.mul(ft, Mat4.mul(fr, fs));
near(trs.transformPoint({ x: 1, y: 1, z: 1 }).toArray(), [7, 22, 34]);
near(trs.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [-3, 2, 4]);
const fm = Mat3.mul(Mat3.fromTranslation2D({ x: 1, y: 0 }), Mat3.fromRotationZ(Math.PI / 2));
near(fm.transformPoint({ x: 1, y: 0 }).toArray(), [1, 1]);
near(Mat2.fromRotation(Math.PI / 2).multiplyVector({ x: 1, y: 0 }).toArray(), [0, 1]);

// The 03B rotation factories README example.
const diagonal = Mat3.fromAxisAngle({ x: 1, y: 1, z: 1 }, (2 * Math.PI) / 3);
near(diagonal.multiplyVector({ x: 1, y: 0, z: 0 }).toArray(), [0, 1, 0]);
near(diagonal.multiplyVector({ x: 0, y: 0, z: 1 }).toArray(), [1, 0, 0]);
near(Mat3.fromEuler(Math.PI / 2, Math.PI / 2, 0).multiplyVector({ x: 0, y: 1, z: 0 }).toArray(), [1, 0, 0]);
near(Mat3.fromEuler(Math.PI / 2, Math.PI / 2, 0, RotationPriority.YXZ).multiplyVector({ x: 0, y: 1, z: 0 }).toArray(), [0, 0, 1]);
const half = Math.SQRT1_2;
near(Mat4.fromQuat({ x: 0, y: 0, z: 10 * half, w: 10 * half }).transformDirection({ x: 1, y: 0, z: 0 }).toArray(), [0, 1, 0]);
assert.throws(() => Mat3.fromAxisAngle({ x: 0, y: 0, z: 0 }, 0), RangeError);
assert.throws(() => Mat4.fromQuat({ x: 0, y: 0, z: 0, w: 0 }), RangeError);

// The 03C TRS factories README example.
const world3 = Mat4.fromTRS({ x: 10, y: 20, z: 30 }, { x: 0, y: 0, z: half, w: half }, { x: 2, y: 3, z: 4 });
near(world3.transformPoint({ x: 1, y: 1, z: 1 }).toArray(), [7, 22, 34]);
near(world3.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [-3, 2, 4]);
const world2 = Mat3.fromTRS2D({ x: 10, y: 20 }, Math.PI / 2, { x: 2, y: -3 });
near(world2.transformPoint({ x: 1, y: 1 }).toArray(), [13, 22]);
near(world2.transformDirection({ x: 1, y: 1 }).toArray(), [3, 2]);
near(Mat4.mul(world3, Mat4.fromTRS({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 })).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [10, 22, 30]);
assert.throws(() => Mat4.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 0 }, { x: 1, y: 1, z: 1 }), RangeError);

// The 04A lookAt README example.
const view = Mat4.lookAt({ x: 1, y: 2, z: 3 }, { x: 2, y: 2, z: 3 }, { x: 0, y: 1, z: 0 });
assert.deepEqual([...view].map(value => value + 0), [0, 0, 1, -3, 0, 1, 0, -2, -1, 0, 0, 1, 0, 0, 0, 1]);
assert.deepEqual(view.transformPoint({ x: 1, y: 2, z: 3 }).toArray().map(value => value + 0), [0, 0, 0]);
assert.deepEqual(view.transformPoint({ x: 2, y: 2, z: 3 }).toArray().map(value => value + 0), [0, 0, -1]);
assert.deepEqual(Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [0, 0, -5]);
assert.throws(() => Mat4.lookAt({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }), RangeError);

const quat = new Quat(1, 2, 3, 4);
assert.deepEqual([...quat.conjugated], [-1, -2, -3, 4]);
assert.deepEqual([...quat.clone.conjugate()], [-1, -2, -3, 4]);
assert.deepEqual([...quat.inversed].map(v => Math.round(v * 30)), [-1, -2, -3, 4]);
assert.throws(() => new Quat(0, 0, 0, 0).inversed, RangeError);
console.log('README examples verified against the installed package.');
