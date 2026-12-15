import test from 'node:test';
import assert from 'node:assert/strict';
import { Quat } from '../dist/vec.js';

// Independent reference: Hamilton product on plain [x, y, z, w] arrays.
const multiply = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
];
const parts = q => [q.x, q.y, q.z, q.w];
const make = ([x, y, z, w]) => new Quat(x, y, z, w);
const IDENTITY = [0, 0, 0, 1];

// Relative error scaled by the larger magnitude of the two values.
const close = (actual, expected, tolerance, context) => {
    assert.equal(actual.length, expected.length, context);
    actual.forEach((value, i) => {
        assert.ok(Number.isFinite(value), `${context}: component ${i} is ${value}`);
        const bound = tolerance * Math.max(Math.abs(value), Math.abs(expected[i]));
        assert.ok(Math.abs(value - expected[i]) <= bound, `${context}: ${value} != ${expected[i]} at ${i}`);
    });
};

// Absolute tolerance, for comparisons against exact zeros.
const near = (actual, expected, tolerance, context) => {
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance, `${context}: ${value} != ${expected[i]} at ${i}`));
};

const sample = [1, 2, 3, 4];
const norm2 = 1 + 4 + 9 + 16;

test('conjugate() negates the vector part, keeps the scalar part and returns this', () => {
    const q = make(sample);
    assert.equal(q.conjugate(), q);
    assert.deepEqual(parts(q), [-1, -2, -3, 4]);
    assert.deepEqual(parts(q.conjugate()), sample);
});

test('conjugate() of a non-unit quaternion agrees with conjugated (VEC-008)', () => {
    const q = make(sample), a = q.clone.conjugate(), b = q.conjugated;
    assert.deepEqual(parts(a), parts(b));
});

test('conjugated returns an independent object and leaves the receiver unchanged', () => {
    const q = make(sample), c = q.conjugated;
    assert.notEqual(c, q);
    assert.deepEqual(parts(q), sample);
    assert.deepEqual(parts(c), [-1, -2, -3, 4]);
    c.x = 99;
    assert.equal(q.x, 1);
});

test('conjugate of the zero quaternion is defined and returns this', () => {
    const q = new Quat(0, 0, 0, 0);
    assert.equal(q.conjugate(), q);
    assert.deepEqual(parts(q), [-0, -0, -0, 0]);
});

test('invert() stores the inverse q* / |q|² and returns this', () => {
    const q = make(sample);
    assert.equal(q.invert(), q);
    close(parts(q), [-1 / norm2, -2 / norm2, -3 / norm2, 4 / norm2], 1e-15, 'invert');
});

test('inversed returns an independent inverse and leaves the receiver unchanged', () => {
    const q = make(sample), r = q.inversed;
    assert.notEqual(r, q);
    assert.deepEqual(parts(q), sample);
    close(parts(r), [-1 / norm2, -2 / norm2, -3 / norm2, 4 / norm2], 1e-15, 'inversed');
    r.w = 99;
    assert.equal(q.w, 4);
});

test('the inverse of a unit quaternion equals its conjugate', () => {
    const q = Quat.fromAxisAngle({ x: 0, y: 0.6, z: 0.8 }, 1.1);
    close(parts(q.inversed), parts(q.conjugated), 1e-15, 'unit');
    assert.deepEqual(parts(Quat.fromEuler(0, 0, 0).inversed).map(v => v + 0), IDENTITY); // -0 and 0 are the same value here
});

test('the zero quaternion has no inverse: RangeError and the receiver is unchanged', () => {
    for (const zero of [[0, 0, 0, 0], [-0, -0, -0, -0]]) {
        const q = make(zero);
        assert.throws(() => q.invert(), RangeError);
        assert.deepEqual(parts(q).map(v => Object.is(v, -0)), zero.map(v => Object.is(v, -0)));
        assert.throws(() => q.inversed, RangeError);
        assert.deepEqual(parts(q).map(v => Object.is(v, -0)), zero.map(v => Object.is(v, -0)));
    }
});

test('q · q⁻¹ and q⁻¹ · q equal the identity; inverting twice restores q', () => {
    let seed = 0x01a5eed;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let n = 0; n < 128; n++) {
        const q = [0, 0, 0, 0].map(() => (random() * 2 - 1) * 10 ** (random() * 6 - 3));
        const inverse = parts(make(q).inversed);
        const scale = Math.hypot(...q) * Math.hypot(...inverse);
        near(multiply(q, inverse), IDENTITY, 1e-14 * Math.max(1, scale), `right ${n}`);
        near(multiply(inverse, q), IDENTITY, 1e-14 * Math.max(1, scale), `left ${n}`);
        close(parts(make(inverse).inversed), q, 1e-14, `involution ${n}`);
    }
});

test('(a · b)⁻¹ = b⁻¹ · a⁻¹', () => {
    const a = [1, -2, 0.5, 3], b = [-0.25, 4, 2, 1];
    const product = multiply(a, b);
    close(parts(make(product).inversed), multiply(parts(make(b).inversed), parts(make(a).inversed)), 1e-14, 'product');
});

test('extreme finite magnitudes do not overflow or underflow in |q|²', () => {
    // |q|² would be 1e400 (Infinity) or 1e-400 (0) if computed directly.
    close(parts(new Quat(0, 0, 0, 1e200).inversed), [0, 0, 0, 1e-200], 1e-15, 'large w');
    close(parts(new Quat(1e200, 0, 0, 0).inversed), [-1e-200, 0, 0, 0], 1e-15, 'large x');
    close(parts(new Quat(0, 1e-200, 0, 0).inversed), [0, -1e200, 0, 0], 1e-15, 'small y');
    close(parts(new Quat(0, 0, 0, 1e-300).inversed), [0, 0, 0, 1e300], 1e-15, 'tiny w');
    // |q|² = 4e400 (Infinity), so the true components are ∓1e200 / 4e400 = ∓0.25e-200.
    close(parts(new Quat(1e200, 1e200, 1e200, 1e200).inversed), [-0.25e-200, -0.25e-200, -0.25e-200, 0.25e-200], 1e-15, 'all large');
    close(parts(new Quat(1e-200, 1e-200, 1e-200, 1e-200).inversed), [-0.25e200, -0.25e200, -0.25e200, 0.25e200], 1e-15, 'all small');
    const max = Number.MAX_VALUE;
    close(parts(new Quat(0, 0, 0, max).inversed), [0, 0, 0, 1 / max], 1e-15, 'max finite');
    const subnormal = parts(new Quat(0, 0, 0, 1e-310).inversed);
    assert.equal(subnormal[3], Infinity, 'the true inverse 1e310 exceeds the finite range');
    assert.notEqual(subnormal[3], 0);
});

test('invert() on an extreme-magnitude receiver matches inversed', () => {
    const a = new Quat(3e150, -4e150, 0, 12e150), b = a.clone;
    assert.deepEqual(parts(a.invert()), parts(b.inversed));
});

test('invert() and inversed are visible in the compiled public type', async () => {
    const { readFile } = await import('node:fs/promises');
    const declaration = await readFile(new URL('../dist/quat.d.ts', import.meta.url), 'utf8');
    assert.match(declaration, /conjugate\(\): this;/);
    assert.match(declaration, /invert\(\): this;/);
    assert.match(declaration, /get inversed\(\): Quat;/);
    assert.match(declaration, /get conjugated\(\): Quat;/);
});
