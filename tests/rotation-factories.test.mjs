import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4, Quat, Vec3, Vec4, IntVec3, IntVec4, RotationPriority } from '../dist/vec.js';

// EXPANSION-03B: Mat3/Mat4 fromAxisAngle, fromEuler, fromQuat (policy A: finite nonzero axis/quaternion of any magnitude).
// Expected values are hand-written literals or the independent formulas below, which never call the product's
// rotation code: Rodrigues' vector formula, an explicit Hamilton product, per-axis rotation matrices and sequential
// fixed-axis vector rotation. Row-major flat arrays, column-vector application, right-handed active rotation.

const PI = Math.PI;
const HALF = Math.SQRT1_2;

// ---- independent reference ----

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const n = Math.sqrt(dot(v, v)); return v.map(x => x / n); };
const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Flat row-major matrix whose columns are the images of the basis vectors under `image`. */
const fromImages = (image) => {
    const cols = E.map(image);
    return [0, 1, 2].flatMap(i => [0, 1, 2].map(j => cols[j][i]));
};
/** Rodrigues' vector formula Rv = v cos + (u × v) sin + u (u · v)(1 − cos) for a unit axis. */
const rodriguesApply = (u, t, v) => {
    const c = Math.cos(t), s = Math.sin(t), uxv = cross(u, v), k = dot(u, v) * (1 - c);
    return [0, 1, 2].map(i => v[i] * c + uxv[i] * s + u[i] * k);
};
const refAxisAngle = (axis, t) => { const u = unit(axis); return fromImages(v => rodriguesApply(u, t, v)); };
/** Hamilton product, components (x, y, z, w) with w scalar. */
const qmul = (p, q) => [
    p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1],
    p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0],
    p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3],
    p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2],
];
/** v' = q v q* for the normalized quaternion. */
const quatApply = (q, v) => {
    const n = Math.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2);
    const u = q.map(x => x / n);
    return qmul(qmul(u, [...v, 0]), [-u[0], -u[1], -u[2], u[3]]).slice(0, 3);
};
const refQuat = (q) => fromImages(v => quatApply(q, v));
const refRotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const refRotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const refRotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mul3 = (a, b) => Array.from({ length: 9 }, (_, k) => {
    const i = Math.floor(k / 3), j = k % 3;
    return a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
});
const apply3 = (m, v) => [0, 1, 2].map(i => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]);
const embed4 = (m) => [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1];
const transpose3 = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const det3 = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);

const PRIORITIES = [
    ['XYZ', RotationPriority.XYZ, 0, ['X', 'Y', 'Z']],
    ['XZY', RotationPriority.XZY, 1, ['X', 'Z', 'Y']],
    ['YXZ', RotationPriority.YXZ, 2, ['Y', 'X', 'Z']],
    ['YZX', RotationPriority.YZX, 3, ['Y', 'Z', 'X']],
    ['ZXY', RotationPriority.ZXY, 4, ['Z', 'X', 'Y']],
    ['ZYX', RotationPriority.ZYX, 5, ['Z', 'Y', 'X']],
];
/** Independent Euler matrix: later rotations multiply on the left (fixed axes), first applied axis is rightmost. */
const refEulerMatrix = (x, y, z, order) => {
    const rot = { X: refRotX(x), Y: refRotY(y), Z: refRotZ(z) };
    return order.reduce((acc, axis) => mul3(rot[axis], acc), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
};
/** Independent Euler by sequentially rotating a vector about the fixed axes (no matrix product). */
const sequentialEuler = (x, y, z, order, v) => {
    const angle = { X: x, Y: y, Z: z };
    const axis = { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] };
    return order.reduce((p, a) => rodriguesApply(axis[a], angle[a], p), v);
};

/** Exact comparison that treats NaN as NaN and distinguishes +0 from -0. */
const same = (actual, expected, message = '') => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Object.is(value, expected[i]), `${message} [${i}]: ${value} vs ${expected[i]}`));
};
const close = (actual, expected, tolerance = 1e-12, message = '') => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance * Math.max(1, Math.abs(expected[i])),
        `${message} [${i}]: ${value} vs ${expected[i]}`));
};
const block = (m) => { const a = [...m]; return a.length === 16 ? [a[0], a[1], a[2], a[4], a[5], a[6], a[8], a[9], a[10]] : a; };

const spy = (values, forbidden = []) => {
    const reads = {};
    const source = {};
    for (const [key, value] of Object.entries(values)) {
        reads[key] = 0;
        Object.defineProperty(source, key, { enumerable: true, get() { reads[key]++; return value; } });
    }
    for (const key of forbidden) {
        Object.defineProperty(source, key, { enumerable: true, get() { throw new Error(`unexpected read of ${key}`); } });
    }
    return { source, reads };
};

const FACTORIES = [
    { name: 'Mat3', Mat: Mat3, wrap: (r) => r },
    { name: 'Mat4', Mat: Mat4, wrap: embed4 },
];

// Mulberry32 with fixed seeds.
const rng = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- API shape ----

test('six static factories exist and Mat2 has none', () => {
    for (const { Mat } of FACTORIES) {
        for (const name of ['fromAxisAngle', 'fromEuler', 'fromQuat']) {
            assert.equal(typeof Mat[name], 'function', `${Mat.name}.${name}`);
            assert.equal(Object.hasOwn(Mat.prototype, name), false, `${Mat.name}.prototype.${name}`);
        }
        assert.equal(Mat.fromAxisAngle.length, 2);
        assert.equal(Mat.fromQuat.length, 1);
        assert.equal(Mat.fromEuler.length, 4); // `priority` is optional in the type, not defaulted in the signature
    }
    for (const name of ['fromAxisAngle', 'fromEuler', 'fromQuat']) assert.equal(Mat2[name], undefined);
    assert.ok(Mat3.fromQuat({ x: 0, y: 0, z: 0, w: 1 }) instanceof Mat3);
    assert.ok(Mat4.fromQuat({ x: 0, y: 0, z: 0, w: 1 }) instanceof Mat4);
});

// ---- hand-computed examples ----

test('hand-written axis-angle examples (π/2 about each axis, π, identity, sign flip)', () => {
    for (const { Mat, wrap, name } of FACTORIES) {
        const f = (a, t) => block(Mat.fromAxisAngle(a, t));
        close(f({ x: 0, y: 0, z: 1 }, PI / 2), [0, -1, 0, 1, 0, 0, 0, 0, 1], 1e-15, `${name} Z`);
        close(f({ x: 1, y: 0, z: 0 }, PI / 2), [1, 0, 0, 0, 0, -1, 0, 1, 0], 1e-15, `${name} X`);
        close(f({ x: 0, y: 1, z: 0 }, PI / 2), [0, 0, 1, 0, 1, 0, -1, 0, 0], 1e-15, `${name} Y`);
        close(f({ x: 0, y: 0, z: 1 }, PI), [-1, 0, 0, 0, -1, 0, 0, 0, 1], 1e-15, `${name} Z π`);
        close(f({ x: 0, y: 1, z: 0 }, 0), [1, 0, 0, 0, 1, 0, 0, 0, 1], 0, `${name} angle 0`);
        close(f({ x: 0, y: 0, z: -1 }, PI / 2), f({ x: 0, y: 0, z: 1 }, -PI / 2), 1e-15, `${name} axis sign`);
        // (1,1,1) by 2π/3 cyclically permutes X→Y→Z→X: columns e_y, e_z, e_x.
        close(f({ x: 1, y: 1, z: 1 }, 2 * PI / 3), [0, 0, 1, 1, 0, 0, 0, 1, 0], 1e-15, `${name} diagonal`);
        close(f({ x: 5, y: 5, z: 5 }, 2 * PI / 3), [0, 0, 1, 1, 0, 0, 0, 1, 0], 1e-15, `${name} scaled diagonal`);
        // the axis is fixed by its own rotation
        const axis = [1, -2, 3];
        close(apply3(f({ x: 1, y: -2, z: 3 }, 1.1), axis), axis, 1e-14, `${name} fixed axis`);
        assert.deepEqual([...Mat.fromAxisAngle({ x: 1, y: 0, z: 0 }, PI / 2)].length, name === 'Mat3' ? 9 : 16);
        void wrap;
    }
});

test('hand-written quaternion examples', () => {
    for (const { Mat, name } of FACTORIES) {
        const f = (x, y, z, w) => block(Mat.fromQuat({ x, y, z, w }));
        same(f(0, 0, 0, 1), [1, 0, 0, 0, 1, 0, 0, 0, 1], `${name} identity`);
        close(f(0, 0, HALF, HALF), [0, -1, 0, 1, 0, 0, 0, 0, 1], 1e-15, `${name} Z π/2: X→Y`);
        close(f(1, 0, 0, 0), [1, 0, 0, 0, -1, 0, 0, 0, -1], 1e-15, `${name} X π: Y→-Y, Z→-Z`);
        close(f(0, 1, 0, 0), [-1, 0, 0, 0, 1, 0, 0, 0, -1], 1e-15, `${name} Y π`);
        close(f(0, 0, 1, 0), [-1, 0, 0, 0, -1, 0, 0, 0, 1], 1e-15, `${name} Z π`);
        close(f(HALF, 0, 0, HALF), [1, 0, 0, 0, 0, -1, 0, 1, 0], 1e-15, `${name} X π/2`);
        // non-unit: 3q and -2q are the same rotations as q
        close(f(0, 0, 3 * HALF, 3 * HALF), [0, -1, 0, 1, 0, 0, 0, 0, 1], 1e-15, `${name} 3q`);
        close(f(0, 0, -2 * HALF, -2 * HALF), [0, -1, 0, 1, 0, 0, 0, 0, 1], 1e-15, `${name} -2q`);
        close(f(0, 0, 0, 5), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-15, `${name} 5·identity`);
    }
});

test('Mat4: constants are exact and the upper block equals Mat3; no translation', () => {
    const cases = [
        [Mat3.fromAxisAngle({ x: 1, y: 2, z: 3 }, 0.8), Mat4.fromAxisAngle({ x: 1, y: 2, z: 3 }, 0.8)],
        [Mat3.fromEuler(0.1, 0.2, 0.3, RotationPriority.ZXY), Mat4.fromEuler(0.1, 0.2, 0.3, RotationPriority.ZXY)],
        [Mat3.fromQuat({ x: 1, y: -2, z: 3, w: 4 }), Mat4.fromQuat({ x: 1, y: -2, z: 3, w: 4 })],
    ];
    for (const [m3, m4] of cases) {
        same([...m4], embed4([...m3]));
        const a = [...m4];
        same([a[3], a[7], a[11], a[12], a[13], a[14], a[15]], [0, 0, 0, 0, 0, 0, 1]);
    }
    // finite point/direction: Mat3 vector product and Mat4 transformPoint/Direction agree; multiplyVector keeps w.
    const q = { x: 0.3, y: -0.5, z: 0.2, w: 0.9 };
    const r3 = Mat3.fromQuat(q), r4 = Mat4.fromQuat(q), p = { x: 1.5, y: -2, z: 0.25 };
    close(r4.transformPoint(p).toArray(), r3.multiplyVector(p).toArray(), 1e-15);
    close(r4.transformDirection(p).toArray(), r3.multiplyVector(p).toArray(), 1e-15);
    const h = r4.multiplyVector({ x: 1.5, y: -2, z: 0.25, w: 7 });
    assert.equal(h.w, 7);
    close([h.x, h.y, h.z], r3.multiplyVector(p).toArray(), 1e-15);
});

// ---- input handling ----

test('inputs: structural types accepted, each component read once, extras never read, inputs unchanged', () => {
    for (const { Mat, name } of FACTORIES) {
        const axisSpy = spy({ x: 1, y: 2, z: 3 }, ['w']);
        Mat.fromAxisAngle(axisSpy.source, 0.5);
        assert.deepEqual(axisSpy.reads, { x: 1, y: 1, z: 1 }, `${name} axis reads`);
        const quatSpy = spy({ x: 1, y: 2, z: 3, w: 4 });
        Mat.fromQuat(quatSpy.source);
        assert.deepEqual(quatSpy.reads, { x: 1, y: 1, z: 1, w: 1 }, `${name} quaternion reads`);
        // thrown validation reads each component once too
        const badSpy = spy({ x: 0, y: 0, z: 0, w: 0 });
        assert.throws(() => Mat.fromQuat(badSpy.source), RangeError);
        assert.deepEqual(badSpy.reads, { x: 1, y: 1, z: 1, w: 1 });
        const badAxis = spy({ x: 0, y: 0, z: 0 }, ['w']);
        assert.throws(() => Mat.fromAxisAngle(badAxis.source, 1), RangeError);
        assert.deepEqual(badAxis.reads, { x: 1, y: 1, z: 1 });
        // structural: Vec3 / Vec4 / IntVec3 / IntVec4 / Quat / frozen object / higher-dimension axis
        close(block(Mat.fromAxisAngle(new Vec4(0, 0, 1, 99), 0.7)), block(Mat.fromAxisAngle({ x: 0, y: 0, z: 1 }, 0.7)), 0);
        close(block(Mat.fromAxisAngle(new IntVec4(0, 1, 0, 5), 0.7)), block(Mat.fromAxisAngle(new IntVec3(0, 1, 0), 0.7)), 0);
        const quat = new Quat(0.1, 0.2, 0.3, 0.9);
        const frozen = Object.freeze({ x: 0.1, y: 0.2, z: 0.3, w: 0.9 });
        same(block(Mat.fromQuat(quat)), block(Mat.fromQuat(frozen)));
        same(block(Mat.fromQuat(new Vec4(0.1, 0.2, 0.3, 0.9))), block(Mat.fromQuat(quat)));
        same(block(Mat.fromQuat(new IntVec4(1, 2, 3, 4))), block(Mat.fromQuat({ x: 1, y: 2, z: 3, w: 4 })));
        assert.deepEqual([quat.x, quat.y, quat.z, quat.w], [0.1, 0.2, 0.3, 0.9]);
        const frozenAxis = Object.freeze({ x: 1, y: 2, z: 3 });
        Mat.fromAxisAngle(frozenAxis, 1);
        assert.deepEqual({ ...frozenAxis }, { x: 1, y: 2, z: 3 });
        // each call returns a new independent matrix
        const a = Mat.fromAxisAngle(frozenAxis, 1), b = Mat.fromAxisAngle(frozenAxis, 1);
        assert.notEqual(a, b);
        a.set(0, 0, 123);
        assert.notEqual(b.get(0, 0), 123);
        const e1 = Mat.fromEuler(1, 2, 3), e2 = Mat.fromEuler(1, 2, 3);
        e1.set(0, 0, 9);
        assert.notEqual(e2.get(0, 0), 9);
        const identityA = Mat.fromQuat({ x: 0, y: 0, z: 0, w: 1 });
        identityA.set(0, 0, 9);
        assert.equal(Mat.fromQuat({ x: 0, y: 0, z: 0, w: 1 }).get(0, 0), 1);
    }
});

test('axis and quaternion: zero, signed zero, NaN and ±Infinity throw RangeError, even for angle 0', () => {
    const bad = [0, -0, NaN, Infinity, -Infinity];
    for (const { Mat, name } of FACTORIES) {
        assert.throws(() => Mat.fromAxisAngle({ x: 0, y: 0, z: 0 }, 1), RangeError, name);
        assert.throws(() => Mat.fromAxisAngle({ x: -0, y: 0, z: -0 }, 0), RangeError, name);
        assert.throws(() => Mat.fromAxisAngle({ x: 0, y: 0, z: 0 }, NaN), RangeError, name);
        assert.throws(() => Mat.fromQuat({ x: 0, y: 0, z: 0, w: 0 }), RangeError, name);
        assert.throws(() => Mat.fromQuat({ x: -0, y: -0, z: -0, w: -0 }), RangeError, name);
        for (const v of bad.slice(2)) {
            for (const slot of ['x', 'y', 'z']) {
                for (const angle of [0, 1, NaN]) {
                    const axis = { x: 1, y: 2, z: 3, [slot]: v };
                    assert.throws(() => Mat.fromAxisAngle(axis, angle), RangeError, `${name} axis.${slot}=${v}`);
                    // mixed with zeros and extremes
                    assert.throws(() => Mat.fromAxisAngle({ x: 0, y: 0, z: 0, [slot]: v }, angle), RangeError);
                    assert.throws(() => Mat.fromAxisAngle({ x: Number.MAX_VALUE, y: 0, z: 0, [slot]: v }, angle), RangeError);
                }
            }
            for (const slot of ['x', 'y', 'z', 'w']) {
                const q = { x: 1, y: 2, z: 3, w: 4, [slot]: v };
                assert.throws(() => Mat.fromQuat(q), RangeError, `${name} q.${slot}=${v}`);
                assert.throws(() => Mat.fromQuat({ x: 0, y: 0, z: 0, w: 0, [slot]: v }), RangeError);
            }
        }
        // an error leaves the input unchanged
        const frozen = Object.freeze({ x: 0, y: 0, z: 0, w: 0 });
        assert.throws(() => Mat.fromQuat(frozen), RangeError);
        assert.deepEqual({ ...frozen }, { x: 0, y: 0, z: 0, w: 0 });
    }
});

// ---- Euler ----

test('Euler: six orders match independent matrix products and sequential fixed-axis rotation', () => {
    const [x, y, z] = [0.3, -0.7, 1.1];
    for (const { Mat, wrap, name } of FACTORIES) {
        for (const [label, priority, , order] of PRIORITIES) {
            const m = block(Mat.fromEuler(x, y, z, priority));
            const expected = refEulerMatrix(x, y, z, order);
            close(m, expected, 1e-14, `${name} ${label} matrix`);
            for (const v of E.concat([[1, 2, 3]])) {
                close(apply3(m, v), sequentialEuler(x, y, z, order, v), 1e-14, `${name} ${label} vector`);
            }
            const full = [...Mat.fromEuler(x, y, z, priority)];
            close(full, wrap(expected), 1e-14, `${name} ${label} full`);
        }
        // default order is XYZ, and the orders are genuinely different
        same([...Mat.fromEuler(x, y, z)], [...Mat.fromEuler(x, y, z, RotationPriority.XYZ)]);
        const flats = PRIORITIES.map(([, p]) => block(Mat.fromEuler(x, y, z, p)));
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
            assert.ok(flats[i].some((v, k) => Math.abs(v - flats[j][k]) > 1e-3), `${name} ${i} vs ${j}`);
        }
    }
    // hand-written: XYZ with x=y=π/2 (X first, then Y): +Y→+Z→+X, so e_y ↦ e_x; +Z→+Z... via Rz·Ry·Rx
    close(block(Mat3.fromEuler(PI / 2, PI / 2, 0)), mul3(refRotY(PI / 2), refRotX(PI / 2)), 1e-15);
    close(apply3(block(Mat3.fromEuler(PI / 2, PI / 2, 0)), [0, 1, 0]), [1, 0, 0], 1e-15);
    close(apply3(block(Mat3.fromEuler(PI / 2, PI / 2, 0, RotationPriority.YXZ)), [0, 1, 0]), [0, 0, 1], 1e-15);
});

test('Euler: zero angles, single axes and secondary comparison with Quat.fromEuler', () => {
    for (const { Mat, name } of FACTORIES) {
        for (const [, priority] of PRIORITIES) {
            close(block(Mat.fromEuler(0, 0, 0, priority)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-16, `${name} zero`);
            close(block(Mat.fromEuler(0.9, 0, 0, priority)), refRotX(0.9), 1e-15);
            close(block(Mat.fromEuler(0, -0.9, 0, priority)), refRotY(-0.9), 1e-15);
            close(block(Mat.fromEuler(0, 0, 2.2, priority)), refRotZ(2.2), 1e-15);
            // two zero axes in both positions
            close(block(Mat.fromEuler(0.4, 0.5, 0, priority)), refEulerMatrix(0.4, 0.5, 0, PRIORITIES[priority][3]), 1e-15);
            close(block(Mat.fromEuler(0, 0.5, 0.6, priority)), refEulerMatrix(0, 0.5, 0.6, PRIORITIES[priority][3]), 1e-15);
            const q = Quat.fromEuler(0.4, -1.2, 0.8, priority);
            close(block(Mat.fromEuler(0.4, -1.2, 0.8, priority)), block(Mat.fromQuat(q)), 1e-14, `${name} vs Quat.fromEuler`);
            // secondary reference: the existing Vec3.rotationFromEuler (it mutates its receiver)
            const secondary = new Vec3(1, 2, 3).rotationFromEuler(new Vec3(0.4, -1.2, 0.8), priority);
            close(apply3(block(Mat.fromEuler(0.4, -1.2, 0.8, priority)), [1, 2, 3]), secondary.toArray(), 1e-12, `${name} vs Vec3.rotationFromEuler`);
        }
        // π/2 is evaluated, not snapped (only checked against the reference within rounding)
        close(block(Mat.fromEuler(PI / 2, 0, 0)), refRotX(PI / 2), 1e-15);
    }
});

test('Euler: invalid priority throws the existing Error, including with non-finite angles', () => {
    for (const { Mat } of FACTORIES) {
        for (const p of [-1, 6, NaN, 100, 0.5, Infinity]) {
            assert.throws(() => Mat.fromEuler(0.1, 0.2, 0.3, p), (e) => e instanceof Error && !(e instanceof RangeError) && e.message === 'Invalid rotation priority', String(p));
            assert.throws(() => Mat.fromEuler(NaN, 0, 0, p), (e) => e.message === 'Invalid rotation priority');
        }
        assert.doesNotThrow(() => Mat.fromEuler(0.1, 0.2, 0.3, undefined));
    }
});

// ---- extreme magnitudes ----

const ONE_DIAG = Math.SQRT1_2;
const EXTREMES = [Number.MIN_VALUE, 1e-300, 1e-200, 1e-100, 1, 1e100, 1e200, 1e300, Number.MAX_VALUE];

test('axis: extreme magnitudes give the same pure rotation as the unit direction', () => {
    const t = 0.9;
    for (const { Mat, name } of FACTORIES) {
        for (const s of EXTREMES) {
            // (s, s, 0) and (s, 0, 0)-style; direction (1,1,0)/√2 and +X
            close(block(Mat.fromAxisAngle({ x: s, y: s, z: 0 }, t)), refAxisAngle([ONE_DIAG, ONE_DIAG, 0], t), 1e-13, `${name} (${s},${s},0)`);
            close(block(Mat.fromAxisAngle({ x: -s, y: 0, z: 0 }, t)), refRotX(-t), 1e-14, `${name} -${s}·X`);
            close(block(Mat.fromAxisAngle({ x: 0, y: 0, z: s }, t)), refRotZ(t), 1e-14);
            close(block(Mat.fromAxisAngle({ x: s, y: -s, z: s }, t)), refAxisAngle([1, -1, 1], t), 1e-13);
        }
        close(block(Mat.fromAxisAngle({ x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }, PI / 2)),
            refAxisAngle([1, 1, 0], PI / 2), 1e-14, `${name} (MAX,MAX,0)`);
        close(block(Mat.fromAxisAngle({ x: Number.MIN_VALUE, y: Number.MIN_VALUE, z: 0 }, PI / 2)),
            refAxisAngle([1, 1, 0], PI / 2), 1e-14, `${name} (MIN,MIN,0)`);
        // mixed extreme sizes: the smaller component underflows to 0 relative to the larger
        close(block(Mat.fromAxisAngle({ x: Number.MAX_VALUE, y: Number.MIN_VALUE, z: 1 }, t)), refRotX(t), 1e-14);
        close(block(Mat.fromAxisAngle({ x: 1e300, y: 1e-300, z: 0 }, t)), refRotX(t), 1e-14);
        // signed zeros mixed with a valid component
        // (signed zeros are not normalized, so compare numerically: -0 and +0 are equal here)
        close(block(Mat.fromAxisAngle({ x: -0, y: 0, z: 2 }, t)), block(Mat.fromAxisAngle({ x: 0, y: -0, z: 5 }, t)), 0);
        for (const s of [1e-300, 1e300, 3, 0.25]) {
            close(block(Mat.fromAxisAngle({ x: 2 * s, y: -3 * s, z: 6 * s }, 1.3)), refAxisAngle([2, -3, 6], 1.3), 1e-13);
        }
    }
});

test('quaternion: extreme magnitudes and signed multiples give the same rotation', () => {
    for (const { Mat, name } of FACTORIES) {
        for (const s of EXTREMES) {
            close(block(Mat.fromQuat({ x: s, y: 0, z: 0, w: s })), refRotX(PI / 2), 1e-15, `${name} (${s},0,0,${s})`);
            close(block(Mat.fromQuat({ x: -s, y: 0, z: 0, w: -s })), refRotX(PI / 2), 1e-15);
            close(block(Mat.fromQuat({ x: 0, y: s, z: 0, w: s })), refRotY(PI / 2), 1e-15);
            close(block(Mat.fromQuat({ x: 0, y: 0, z: -s, w: s })), refRotZ(-PI / 2), 1e-15);
            close(block(Mat.fromQuat({ x: s, y: 0, z: 0, w: 0 })), refRotX(PI), 1e-15);
            close(block(Mat.fromQuat({ x: 0, y: 0, z: 0, w: s })), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-15);
            close(block(Mat.fromQuat({ x: s, y: -s, z: -s, w: s })), refQuat([1, -1, -1, 1]), 1e-13);
            // every block is a proper rotation
            const m = block(Mat.fromQuat({ x: s, y: -s, z: s, w: s }));
            close(mul3(m, transpose3(m)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-14);
            assert.ok(Math.abs(det3(m) - 1) < 1e-14);
        }
        // mixed extreme sizes where the small part underflows relative to the large one
        close(block(Mat.fromQuat({ x: 1e300, y: 1e-300, z: 0, w: 0 })), refRotX(PI), 1e-15);
        close(block(Mat.fromQuat({ x: Number.MAX_VALUE, y: Number.MIN_VALUE, z: 0, w: Number.MAX_VALUE })), refRotX(PI / 2), 1e-15);
        // zeros of either sign mixed with a nonzero component
        close(block(Mat.fromQuat({ x: -0, y: 0, z: -0, w: 2 })), block(Mat.fromQuat({ x: 0, y: -0, z: 0, w: 1 })), 0);
    }
});

// ---- angles ----

test('angles: large finite angles, signed zero and non-finite angles follow plain IEEE arithmetic', () => {
    const axis = { x: 1, y: -2, z: 2 };
    for (const { Mat, name } of FACTORIES) {
        for (const t of [1e6, -123456.789, 1e22, 2 * PI, Number.MAX_VALUE, Number.MIN_VALUE]) {
            close(block(Mat.fromAxisAngle(axis, t)), refAxisAngle([1, -2, 2], t), 1e-13, `${name} t=${t}`);
            close(block(Mat.fromAxisAngle({ x: 0, y: 0, z: 1 }, t)), refRotZ(t), 1e-15);
        }
        // zero angles are the identity and -0 is not treated differently from +0 up to sign of zeros
        close(block(Mat.fromAxisAngle(axis, 0)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
        close(block(Mat.fromAxisAngle(axis, -0)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
        // π/2 is not snapped: cos(π/2) is 6.1e-17, not 0
        assert.equal(Mat.fromAxisAngle({ x: 0, y: 0, z: 1 }, PI / 2).get(0, 0), Math.cos(PI / 2));
        assert.notEqual(Mat.fromAxisAngle({ x: 0, y: 0, z: 1 }, PI / 2).get(0, 0), 0);
        for (const t of [NaN, Infinity, -Infinity]) {
            same(block(Mat.fromAxisAngle(axis, t)), new Array(9).fill(NaN), `${name} axis t=${t}`);
            same(block(Mat.fromEuler(t, 0.1, 0.2)), new Array(9).fill(NaN), `${name} euler x=${t}`);
            same(block(Mat.fromEuler(0.1, t, 0.2, RotationPriority.ZYX)), new Array(9).fill(NaN));
            same(block(Mat.fromEuler(0.1, 0.2, t, RotationPriority.YZX)), new Array(9).fill(NaN));
        }
        // non-finite angle with a valid axis does not throw, an invalid axis still does
        assert.doesNotThrow(() => Mat.fromAxisAngle(axis, NaN));
        assert.throws(() => Mat.fromAxisAngle({ x: 0, y: 0, z: 0 }, Infinity), RangeError);
    }
    const nan4 = [...Mat4.fromAxisAngle(axis, NaN)];
    same([nan4[3], nan4[7], nan4[11], nan4[12], nan4[13], nan4[14], nan4[15]], [0, 0, 0, 0, 0, 0, 1], 'Mat4 constants stay exact');
    const nanE = [...Mat4.fromEuler(NaN, 0, 0)];
    same([nanE[3], nanE[7], nanE[11], nanE[12], nanE[13], nanE[14], nanE[15]], [0, 0, 0, 0, 0, 0, 1]);
});

// ---- seeded property checks against independent references ----

const randomComponent = (next) => {
    const r = next();
    const magnitude = r < 0.5 ? 1 : 10 ** ((next() - 0.5) * 40);
    return (next() - 0.5) * 2 * magnitude;
};

test('seeded: 400 random axes/angles (non-unit, off-axis) vs Rodrigues vector formula', () => {
    const next = rng(0x03b01);
    for (let n = 0; n < 400; n++) {
        const axis = [randomComponent(next), randomComponent(next), randomComponent(next)];
        const largest = Math.max(...axis.map(Math.abs));
        if (largest === 0) continue;
        const scaled = axis.map(x => x / largest); // reference-side scaling keeps the vector formula in range
        const t = (next() - 0.5) * 20;
        const expected = refAxisAngle(scaled, t);
        for (const { Mat, wrap } of FACTORIES) {
            const m = Mat.fromAxisAngle({ x: axis[0], y: axis[1], z: axis[2] }, t);
            close([...m], wrap(expected), 1e-12, `axis ${axis} t=${t}`);
            const b = block(m);
            close(mul3(b, transpose3(b)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12);
            assert.ok(Math.abs(det3(b) - 1) < 1e-12);
            const v = [next() - 0.5, next() - 0.5, next() - 0.5];
            close(apply3(b, v), rodriguesApply(unit(scaled), t, v), 1e-12);
            close([Math.hypot(...apply3(b, v))], [Math.hypot(...v)], 1e-12);
            // inverse and composition
            const inv = block(Mat.fromAxisAngle({ x: axis[0], y: axis[1], z: axis[2] }, -t));
            close(mul3(inv, b), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12);
            close(block(Mat.fromAxisAngle({ x: -axis[0], y: -axis[1], z: -axis[2] }, -t)), b, 1e-12);
            const u = [next(), next(), next() + 0.1];
            const t2 = next() * 3;
            const comp = mul3(block(Mat.fromAxisAngle({ x: u[0], y: u[1], z: u[2] }, t2)), b);
            close(apply3(comp, v), apply3(block(Mat.fromAxisAngle({ x: u[0], y: u[1], z: u[2] }, t2)), apply3(b, v)), 1e-12);
        }
    }
});

test('seeded: 400 random quaternions vs explicit q(v,0)q* , scale and sign invariance', () => {
    const next = rng(0x03b02);
    for (let n = 0; n < 400; n++) {
        const q = [randomComponent(next), randomComponent(next), randomComponent(next), randomComponent(next)];
        const largest = Math.max(...q.map(Math.abs));
        if (largest === 0) continue;
        const scaled = q.map(x => x / largest);
        const expected = refQuat(scaled);
        for (const { Mat, wrap } of FACTORIES) {
            const m = Mat.fromQuat({ x: q[0], y: q[1], z: q[2], w: q[3] });
            close([...m], wrap(expected), 1e-12, `q ${q}`);
            const b = block(m);
            close(mul3(b, transpose3(b)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12);
            assert.ok(Math.abs(det3(b) - 1) < 1e-12);
            close(block(Mat.fromQuat({ x: -q[0], y: -q[1], z: -q[2], w: -q[3] })), b, 1e-12, 'q and -q');
            const lambda = 0.5 + next() * 3;
            close(block(Mat.fromQuat({ x: q[0] * lambda, y: q[1] * lambda, z: q[2] * lambda, w: q[3] * lambda })), b, 1e-12);
            const qn = Math.sqrt(scaled.reduce((sum, x) => sum + x * x, 0));
            const unitQ = scaled.map(x => x / qn);
            const v = [next() - 0.5, next() - 0.5, next() - 0.5];
            close(apply3(b, v), quatApply(unitQ, v), 1e-12);
            // secondary cross-check: existing unit-quaternion rotation of Vec3
            const secondary = new Quat(...unitQ).rotateVec3(new Vec3(...v));
            close(apply3(b, v), secondary.toArray(), 1e-12, 'Quat.rotateVec3 secondary');
        }
    }
});

test('seeded: 300 random Euler triples in all six orders vs matrix product and sequential rotation', () => {
    const next = rng(0x03b03);
    for (let n = 0; n < 300; n++) {
        const [x, y, z] = [0, 0, 0].map(() => (next() - 0.5) * 14);
        for (const [label, priority, , order] of PRIORITIES) {
            const expected = refEulerMatrix(x, y, z, order);
            for (const { Mat, wrap } of FACTORIES) {
                const m = Mat.fromEuler(x, y, z, priority);
                close([...m], wrap(expected), 1e-12, `${label} ${x},${y},${z}`);
                const b = block(m);
                const v = [next() - 0.5, next() - 0.5, next() - 0.5];
                close(apply3(b, v), sequentialEuler(x, y, z, order, v), 1e-12);
                close(mul3(b, transpose3(b)), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12);
            }
        }
    }
});

test('consistency: axis-angle on a coordinate axis equals the 03A factories; quaternion equals axis-angle', () => {
    for (const t of [0.3, -1.7, PI / 2, 2.9]) {
        for (const { Mat, wrap } of FACTORIES) {
            close([...Mat.fromAxisAngle({ x: 1, y: 0, z: 0 }, t)], wrap(block(Mat === Mat3 ? Mat3.fromRotationX(t) : Mat4.fromRotationX(t))), 1e-15);
            close(block(Mat.fromAxisAngle({ x: 0, y: 1, z: 0 }, t)), block(Mat === Mat3 ? Mat3.fromRotationY(t) : Mat4.fromRotationY(t)), 1e-15);
            close(block(Mat.fromAxisAngle({ x: 0, y: 0, z: 1 }, t)), block(Mat === Mat3 ? Mat3.fromRotationZ(t) : Mat4.fromRotationZ(t)), 1e-15);
            const q = Quat.fromAxisAngle({ x: 0.6, y: 0, z: 0.8 }, t);
            close(block(Mat.fromQuat(q)), block(Mat.fromAxisAngle({ x: 0.6, y: 0, z: 0.8 }, t)), 1e-14);
        }
    }
});
