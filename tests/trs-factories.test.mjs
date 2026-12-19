import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4, Quat, Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4 } from '../dist/vec.js';

// EXPANSION-03C: Mat3.fromTRS2D and Mat4.fromTRS (policy A: direct formula, existing 03A/03B numeric policies per component).
// The references below never call the product's rotation or factory code: nested-array T·R·S products, explicit
// scale → rotate → translate application, and Hamilton-product vector rotation with an independently normalized quaternion.
// Row-major flat arrays, column-vector application, right-handed active rotation.

const PI = Math.PI;
const HALF = Math.SQRT1_2;

// ---- independent reference ----

const same = (actual, expected, message = '') => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Object.is(value, expected[i]), `${message} [${i}]: ${value} vs ${expected[i]}`));
};
/** Absolute + relative tolerance for finite general inputs (a test bound, not a product epsilon). */
const close = (actual, expected, tolerance = 1e-12, message = '') => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance * Math.max(1, Math.abs(expected[i])),
        `${message} [${i}]: ${value} vs ${expected[i]}`));
};
const matmul = (a, b) => {
    const n = Math.round(Math.sqrt(a.length));
    return Array.from({ length: n * n }, (_, k) => {
        const i = Math.floor(k / n), j = k % n;
        let sum = 0;
        for (let m = 0; m < n; m++) sum += a[i * n + m] * b[m * n + j];
        return sum;
    });
};
const apply = (flat, v) => {
    const n = v.length;
    return Array.from({ length: n }, (_, i) => v.reduce((sum, x, j) => sum + flat[i * n + j] * x, 0));
};
const refT3 = (t) => [1, 0, t[0], 0, 1, t[1], 0, 0, 1];
const refS3 = (s) => [s[0], 0, 0, 0, s[1], 0, 0, 0, 1];
const refR3 = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const refT4 = (t) => [1, 0, 0, t[0], 0, 1, 0, t[1], 0, 0, 1, t[2], 0, 0, 0, 1];
const refS4 = (s) => [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1];
/** Hamilton product, components (x, y, z, w) with w scalar. */
const qmul = (p, q) => [
    p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1],
    p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0],
    p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3],
    p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2],
];
/** v' = u v u* with u the independently normalized quaternion (original magnitude scaled out first, so it cannot overflow). */
const quatApply = (q, v) => {
    const m = Math.max(...q.map(Math.abs));
    const s = q.map(x => x / m);
    const n = Math.sqrt(s[0] ** 2 + s[1] ** 2 + s[2] ** 2 + s[3] ** 2);
    const u = s.map(x => x / n);
    const conj = [-u[0], -u[1], -u[2], u[3]];
    return qmul(qmul(u, [v[0], v[1], v[2], 0]), conj).slice(0, 3);
};
const refR4 = (q) => {
    const cols = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => quatApply(q, e));
    return [0, 1, 2].flatMap(i => [...[0, 1, 2].map(j => cols[j][i]), 0]).concat([0, 0, 0, 1]);
};
const refTRS2 = (t, a, s) => matmul(refT3(t), matmul(refR3(a), refS3(s)));
const refTRS3 = (t, q, s) => matmul(refT4(t), matmul(refR4(q), refS4(s)));
/** Sequential scale → rotate → translate application of a 3D point. */
const seqPoint3 = (t, q, s, p) => quatApply(q, p.map((x, i) => x * s[i])).map((x, i) => x + t[i]);
const seqPoint2 = (t, a, s, p) => {
    const x = p[0] * s[0], y = p[1] * s[1], c = Math.cos(a), sn = Math.sin(a);
    return [c * x - sn * y + t[0], sn * x + c * y + t[1]];
};

const v2 = (a) => ({ x: a[0], y: a[1] });
const v3 = (a) => ({ x: a[0], y: a[1], z: a[2] });
const q4 = (a) => ({ x: a[0], y: a[1], z: a[2], w: a[3] });

/** Counts reads of every listed key; any key listed in `forbidden` throws when read. */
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

// Mulberry32 with fixed seeds.
const rng = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- API shape ----

test('exactly two static factories, no instance form, return classes', () => {
    assert.equal(typeof Mat3.fromTRS2D, 'function');
    assert.equal(typeof Mat4.fromTRS, 'function');
    assert.equal(Mat3.fromTRS2D.length, 3);
    assert.equal(Mat4.fromTRS.length, 3);
    for (const [Mat, name] of [[Mat3, 'fromTRS2D'], [Mat4, 'fromTRS']]) {
        assert.equal(Object.hasOwn(Mat.prototype, name), false);
        assert.deepEqual(Object.getOwnPropertyNames(Mat).filter(key => /TRS|compose/i.test(key)), [name]);
        assert.deepEqual(Object.getOwnPropertyNames(Mat.prototype).filter(key => /TRS|compose|decompose/i.test(key)), []);
    }
    assert.equal(Mat2.fromTRS, undefined);
    assert.equal(Mat2.fromTRS2D, undefined);
    assert.equal(Mat3.fromTRS, undefined);
    assert.equal(Mat4.fromTRS2D, undefined);
    const a = Mat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 1 });
    const b = Mat4.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
    assert.ok(a instanceof Mat3 && a.constructor === Mat3);
    assert.ok(b instanceof Mat4 && b.constructor === Mat4);
    assert.equal([...a].length, 9);
    assert.equal([...b].length, 16);
});

test('03A and 03B static surfaces are unchanged apart from the two new names', () => {
    const fromNames = (Mat) => Object.getOwnPropertyNames(Mat).filter(key => key.startsWith('from')).sort();
    assert.deepEqual(fromNames(Mat2), ['fromRotation', 'fromScale']);
    assert.deepEqual(fromNames(Mat3), ['fromAxisAngle', 'fromEuler', 'fromQuat', 'fromRotationX', 'fromRotationY', 'fromRotationZ',
        'fromScale2D', 'fromScale3D', 'fromTRS2D', 'fromTranslation2D']);
    assert.deepEqual(fromNames(Mat4), ['fromAxisAngle', 'fromEuler', 'fromQuat', 'fromRotationX', 'fromRotationY', 'fromRotationZ',
        'fromScale', 'fromTRS', 'fromTranslation']);
});

// ---- hand-computed examples (§2) ----

test('2D hand example: t=(10,20), θ=π/2, s=(2,-3), p=(1,1) → (13,22), direction (3,2)', () => {
    const m = Mat3.fromTRS2D({ x: 10, y: 20 }, PI / 2, { x: 2, y: -3 });
    const c = Math.cos(PI / 2), s = 1; // cos(π/2) is 6.123e-17, not corrected to 0
    same([...m], [c * 2, -s * -3, 10, s * 2, c * -3, 20, 0, 0, 1]);
    close(m.transformPoint({ x: 1, y: 1 }).toArray(), [13, 22], 1e-15);
    close(m.transformDirection({ x: 1, y: 1 }).toArray(), [3, 2], 1e-15);
});

test('3D hand example: t=(10,20,30), q=(0,0,√½,√½), s=(2,3,4), p=(1,1,1) → (7,22,34), direction (-3,2,4)', () => {
    const m = Mat4.fromTRS({ x: 10, y: 20, z: 30 }, { x: 0, y: 0, z: HALF, w: HALF }, { x: 2, y: 3, z: 4 });
    close([...m], [0, -3, 0, 10, 2, 0, 0, 20, 0, 0, 4, 30, 0, 0, 0, 1], 1e-15);
    close(m.transformPoint({ x: 1, y: 1, z: 1 }).toArray(), [7, 22, 34], 1e-15);
    close(m.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [-3, 2, 4], 1e-15);
    // The magnitude of a non-unit quaternion never mixes into the scale.
    const big = Mat4.fromTRS({ x: 10, y: 20, z: 30 }, { x: 0, y: 0, z: 5 * HALF, w: 5 * HALF }, { x: 2, y: 3, z: 4 });
    close([...big], [...m], 1e-15);
});

test('identity, pure translation, pure rotation, pure scale', () => {
    const zero2 = { x: 0, y: 0 }, one2 = { x: 1, y: 1 };
    same([...Mat3.fromTRS2D(zero2, 0, one2)], [1, -0, 0, 0, 1, 0, 0, 0, 1]);
    same([...Mat3.fromTRS2D({ x: 3, y: -4 }, 0, one2)], [1, -0, 3, 0, 1, -4, 0, 0, 1]);
    same([...Mat3.fromTRS2D(zero2, 0, { x: 2, y: -5 })], [2, -0 * -5, 0, 0 * 2, -5, 0, 0, 0, 1]);
    const rotationOnly = Mat3.fromTRS2D(zero2, 0.7, one2);
    close([...rotationOnly], [...Mat3.fromRotationZ(0.7)], 1e-15);
    const zero3 = { x: 0, y: 0, z: 0 }, one3 = { x: 1, y: 1, z: 1 }, idq = { x: 0, y: 0, z: 0, w: 1 };
    same([...Mat4.fromTRS(zero3, idq, one3)], [...Mat4.fromQuat(idq)]);
    same([...Mat4.fromTRS({ x: 3, y: -4, z: 5 }, idq, one3)], [...Mat4.mul(Mat4.fromTranslation({ x: 3, y: -4, z: 5 }), Mat4.fromQuat(idq))]);
    close([...Mat4.fromTRS(zero3, idq, { x: 2, y: -3, z: 4 })], [...Mat4.fromScale({ x: 2, y: -3, z: 4 })], 0);
    const half = { x: 0.1, y: -0.4, z: 0.3, w: 0.8 };
    close([...Mat4.fromTRS(zero3, half, one3)], [...Mat4.fromQuat(half)], 1e-15);
});

test('T·R·S order is not commutative: scale applies in the local axes, translation is neither rotated nor scaled', () => {
    const t = [5, -7], s = [2, 3], a = PI / 2;
    const m = [...Mat3.fromTRS2D(v2(t), a, v2(s))];
    // R·S differs from S·R for non-uniform scale
    close(m, refTRS2(t, a, s), 1e-15);
    const wrongOrder = matmul(refT3(t), matmul(refS3(s), refR3(a)));
    assert.ok(m.some((x, i) => Math.abs(x - wrongOrder[i]) > 0.5), 'S·R must differ from R·S here');
    const wrongTranslation = matmul(refR3(a), matmul(refT3(t), refS3(s)));
    assert.ok(m.some((x, i) => Math.abs(x - wrongTranslation[i]) > 0.5));
    // scale multiplies the columns of R (not rows): the first column carries sx only
    close([m[0], m[3]], [Math.cos(a) * 2, Math.sin(a) * 2], 1e-15);
    close([m[1], m[4]], [-Math.sin(a) * 3, Math.cos(a) * 3], 1e-15);
    // exact constant last row and translation column
    same([m[2], m[5], m[6], m[7], m[8]], [5, -7, 0, 0, 1]);
    const q = [0.2, -0.5, 0.1, 0.9];
    const m4 = [...Mat4.fromTRS({ x: 1, y: 2, z: 3 }, q4(q), { x: 2, y: 3, z: 4 })];
    same([m4[3], m4[7], m4[11], m4[12], m4[13], m4[14], m4[15]], [1, 2, 3, 0, 0, 0, 1]);
    close(m4, refTRS3([1, 2, 3], q, [2, 3, 4]), 1e-15);
});

test('zero and negative scale are valid; signed zero results follow the direct formula', () => {
    const q = [0.3, 0.4, -0.2, 0.8];
    for (const s of [[0, 1, 1], [1, 0, 1], [1, 1, 0], [-1, 1, 1], [1, -2, 3], [0, 0, 0], [-1, -1, -1]]) {
        close([...Mat4.fromTRS({ x: 1, y: 2, z: 3 }, q4(q), v3(s))], refTRS3([1, 2, 3], q, s), 1e-15, `scale ${s}`);
    }
    for (const s of [[0, 1], [1, 0], [-1, 1], [0, 0], [-3, -2]]) {
        close([...Mat3.fromTRS2D({ x: 1, y: 2 }, 0.9, v2(s))], refTRS2([1, 2], 0.9, s), 1e-15, `scale ${s}`);
    }
    // a reflection flips the sign of the determinant-carrying axis
    const reflect = Mat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: -1, y: 1 });
    same(reflect.transformPoint({ x: 2, y: 3 }).toArray(), [-2, 3]);
    // signed zeros are stored as computed, never normalized
    const sz = Mat3.fromTRS2D({ x: -0, y: 0 }, 0, { x: -0, y: 1 });
    same([...sz], [1 * -0, -0 * 1, -0, 0 * -0, 1 * 1, 0, 0, 0, 1]);
    const mz = Mat4.fromTRS({ x: -0, y: 0, z: -0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
    assert.ok(Object.is(mz.get(0, 3), -0) && Object.is(mz.get(1, 3), 0) && Object.is(mz.get(2, 3), -0));
});

// ---- inputs ----

test('inputs: structural types, each required component read once, extras unread, inputs unchanged, new matrix each call', () => {
    const t2 = spy({ x: 1, y: 2 }, ['z', 'w']), s2 = spy({ x: 3, y: 4 }, ['z']);
    Mat3.fromTRS2D(t2.source, 0.5, s2.source);
    assert.deepEqual(t2.reads, { x: 1, y: 1 });
    assert.deepEqual(s2.reads, { x: 1, y: 1 });
    const t3 = spy({ x: 1, y: 2, z: 3 }, ['w']), r = spy({ x: 0.1, y: 0.2, z: 0.3, w: 0.9 }), s3 = spy({ x: 3, y: 4, z: 5 }, ['w']);
    Mat4.fromTRS(t3.source, r.source, s3.source);
    assert.deepEqual(t3.reads, { x: 1, y: 1, z: 1 });
    assert.deepEqual(r.reads, { x: 1, y: 1, z: 1, w: 1 });
    assert.deepEqual(s3.reads, { x: 1, y: 1, z: 1 });
    // one object in several roles is read once per role
    const shared = spy({ x: 0.1, y: 0.2, z: 0.3, w: 0.9 });
    Mat4.fromTRS(shared.source, shared.source, shared.source);
    assert.deepEqual(shared.reads, { x: 3, y: 3, z: 3, w: 1 });
    const shared2 = spy({ x: 1, y: 2 });
    Mat3.fromTRS2D(shared2.source, 0.3, shared2.source);
    assert.deepEqual(shared2.reads, { x: 2, y: 2 });
    // structural variants: Vec/IntVec/higher dimension/Quat/frozen objects give the same matrix
    const ref3 = [...Mat3.fromTRS2D({ x: 1, y: 2 }, 0.4, { x: 3, y: 4 })];
    same([...Mat3.fromTRS2D(new Vec2(1, 2), 0.4, new IntVec2(3, 4))], ref3);
    same([...Mat3.fromTRS2D(new Vec3(1, 2, 99), 0.4, new Vec4(3, 4, 98, 97))], ref3);
    same([...Mat3.fromTRS2D(Object.freeze({ x: 1, y: 2 }), 0.4, Object.freeze({ x: 3, y: 4 }))], ref3);
    const ref4 = [...Mat4.fromTRS({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3, w: 4 }, { x: 5, y: 6, z: 7 })];
    same([...Mat4.fromTRS(new Vec3(1, 2, 3), new Quat(1, 2, 3, 4), new IntVec3(5, 6, 7))], ref4);
    same([...Mat4.fromTRS(new Vec4(1, 2, 3, 99), new Vec4(1, 2, 3, 4), new Vec4(5, 6, 7, 99))], ref4);
    same([...Mat4.fromTRS(new IntVec4(1, 2, 3, 99), new IntVec4(1, 2, 3, 4), Object.freeze({ x: 5, y: 6, z: 7 }))], ref4);
    // inputs are unchanged and the result is independent
    const t = { x: 1, y: 2, z: 3 }, q = new Quat(1, 2, 3, 4), s = { x: 5, y: 6, z: 7 };
    const a = Mat4.fromTRS(t, q, s), b = Mat4.fromTRS(t, q, s);
    assert.notEqual(a, b);
    a.set(0, 0, 123);
    assert.notEqual(b.get(0, 0), 123);
    assert.deepEqual([t.x, t.y, t.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z], [1, 2, 3, 1, 2, 3, 4, 5, 6, 7]);
    t.x = 50;
    assert.equal(b.get(0, 3), 1);
});

test('quaternion validation: zero, signed zero, NaN and ±Infinity throw RangeError, even with zero scale; inputs unchanged', () => {
    const t = { x: 1, y: 2, z: 3 }, s = { x: 1, y: 1, z: 1 }, z = { x: 0, y: 0, z: 0 };
    const bad = [[0, 0, 0, 0], [-0, -0, -0, -0], [NaN, 0, 0, 1], [0, Infinity, 0, 1], [0, 0, -Infinity, 1], [0, 0, 0, NaN],
        [Infinity, Infinity, Infinity, Infinity], [NaN, NaN, NaN, NaN]];
    for (const q of bad) {
        assert.throws(() => Mat4.fromTRS(t, q4(q), s), RangeError, `q ${q}`);
        assert.throws(() => Mat4.fromTRS(t, q4(q), z), RangeError, `q ${q} with zero scale`);
    }
    // non-finite Euler output is a non-finite quaternion and therefore rejected here
    assert.throws(() => Mat4.fromTRS(t, Quat.fromEuler(NaN, 0, 0), s), RangeError);
    assert.throws(() => Mat4.fromTRS(t, Quat.fromEuler(Infinity, 0, 0), s), RangeError);
    // an invalid quaternion does not mutate any input
    const q = q4([0, 0, 0, 0]);
    assert.throws(() => Mat4.fromTRS(t, q, s), RangeError);
    assert.deepEqual([t, q, s], [{ x: 1, y: 2, z: 3 }, q4([0, 0, 0, 0]), { x: 1, y: 1, z: 1 }]);
});

// ---- extreme quaternions ----

test('quaternion magnitude and sign: q, -q and finite nonzero multiples give the same matrix; extreme magnitudes are pure rotations', () => {
    const t = { x: 1, y: 2, z: 3 }, s = { x: 2, y: 3, z: 4 };
    const base = [0.2, -0.4, 0.1, 0.8];
    const ref = [...Mat4.fromTRS(t, q4(base), s)];
    close([...Mat4.fromTRS(t, q4(base.map(x => -x)), s)], ref, 1e-15, '-q');
    for (const k of [10, 1e-5, 1e150, 1e-150, 123.456]) {
        close([...Mat4.fromTRS(t, q4(base.map(x => x * k)), s)], ref, 1e-13, `×${k}`);
    }
    for (const k of [Number.MAX_VALUE / 2, Number.MIN_VALUE * 1e10]) {
        close([...Mat4.fromTRS(t, q4([0, 0, k, k]), s)], [...Mat4.fromTRS(t, q4([0, 0, HALF, HALF]), s)], 1e-12, `extreme ${k}`);
    }
    // uniform and mixed magnitudes at both extremes
    for (const q of [[Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE],
        [Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE], [Number.MAX_VALUE, 0, 0, 0],
        [Number.MIN_VALUE, 0, 0, 0], [Number.MAX_VALUE, Number.MIN_VALUE, 0, 1], [-Number.MAX_VALUE, 1, 2, -3]]) {
        const m = [...Mat4.fromTRS(t, q4(q), { x: 1, y: 1, z: 1 })];
        close(m, refTRS3([1, 2, 3], q, [1, 1, 1]), 1e-12, `q ${q}`);
        close([...Mat4.fromTRS(t, q4(q), s)], refTRS3([1, 2, 3], q, [2, 3, 4]), 1e-12, `q ${q} scaled`);
    }
});

// ---- cross comparisons with existing factories (secondary) ----

test('cross-check: matches fromQuat/fromRotationZ columns scaled, and T·R·S built from the existing factories', () => {
    const q = [0.1, 0.5, -0.3, 0.7];
    const t = [3, -1, 2], s = [2, -3, 0.5];
    const qm = [...Mat4.fromQuat(q4(q))];
    const trs = [...Mat4.fromTRS(v3(t), q4(q), v3(s))];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.ok(Object.is(trs[i * 4 + j], qm[i * 4 + j] * s[j]), `[${i}][${j}]`);
    const general = Mat4.mul(Mat4.fromTranslation(v3(t)), Mat4.mul(Mat4.fromQuat(q4(q)), Mat4.fromScale(v3(s))));
    close(trs, [...general], 1e-15);
    const general2 = Mat3.mul(Mat3.fromTranslation2D(v2([3, -1])), Mat3.mul(Mat3.fromRotationZ(0.7), Mat3.fromScale2D(v2([2, -3]))));
    close([...Mat3.fromTRS2D(v2([3, -1]), 0.7, v2([2, -3]))], [...general2], 1e-15);
    // the Mat3 rotation at t=0, s=(1,1) equals the 03A Z rotation, and an axis-angle about +Z gives the same quaternion rotation
    close([...Mat3.fromTRS2D({ x: 0, y: 0 }, 1.1, { x: 1, y: 1 })], [...Mat3.fromRotationZ(1.1)], 1e-15);
    const h = Math.sin(0.55), c = Math.cos(0.55);
    close([...Mat4.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: h, w: c }, { x: 1, y: 1, z: 1 })], [...Mat4.fromRotationZ(1.1)], 1e-15);
});

test('2D uses exactly one Math.sin and one Math.cos; the 3D path uses no trigonometry', () => {
    const { sin, cos } = Math;
    let sins = 0, coss = 0;
    Math.sin = (x) => { sins++; return sin(x); };
    Math.cos = (x) => { coss++; return cos(x); };
    try {
        Mat3.fromTRS2D({ x: 1, y: 2 }, 0.7, { x: 3, y: 4 });
        assert.deepEqual([sins, coss], [1, 1]);
        sins = coss = 0;
        Mat4.fromTRS({ x: 1, y: 2, z: 3 }, { x: 0.1, y: 0.2, z: 0.3, w: 0.9 }, { x: 3, y: 4, z: 5 });
        assert.deepEqual([sins, coss], [0, 0]);
    } finally {
        Math.sin = sin;
        Math.cos = cos;
    }
});

// ---- 2D angles ----

test('2D angles: 0, ±π/2, ±π, general and large finite angles match nested T·R·S products', () => {
    const t = [4, -6], s = [1.5, -2.5];
    for (const a of [0, -0, PI / 2, -PI / 2, PI, -PI, 2 * PI, 0.3, -1.7, 123456.789, -1e6, 1e22, Number.MAX_VALUE, Number.MIN_VALUE]) {
        const m = [...Mat3.fromTRS2D(v2(t), a, v2(s))];
        close(m, refTRS2(t, a, s), 1e-12, `angle ${a}`);
        const c = Math.cos(a), sn = Math.sin(a);
        same(m, [c * s[0], -sn * s[1], 4, sn * s[0], c * s[1], -6, 0, 0, 1], `angle ${a} exact`);
    }
});

// ---- IEEE policy and non-finite propagation (§3 A) ----

const isNaNs = (arr, indices) => indices.every(i => Number.isNaN(arr[i]));

test('2D: non-finite angle gives an all-NaN upper-left block (even with zero scale); translation and last row stay exact', () => {
    for (const a of [NaN, Infinity, -Infinity]) {
        for (const s of [[1, 1], [0, 0], [-2, 3]]) {
            const m = [...Mat3.fromTRS2D({ x: 7, y: 8 }, a, v2(s))];
            assert.ok(isNaNs(m, [0, 1, 3, 4]), `angle ${a} scale ${s}`);
            same([m[2], m[5], m[6], m[7], m[8]], [7, 8, 0, 0, 1]);
        }
    }
});

test('2D: scale/translation component positions propagate by IEEE multiplication; design example', () => {
    // §3 example: θ=0, s=(Infinity,2), t=(7,8): first column [Infinity, NaN, 0], second column [-0, 2, 0], translation [7, 8, 1]
    same([...Mat3.fromTRS2D({ x: 7, y: 8 }, 0, { x: Infinity, y: 2 })], [Infinity, -0, 7, NaN, 2, 8, 0, 0, 1]);
    same([...Mat3.fromTRS2D({ x: 7, y: 8 }, 0, { x: 3, y: -Infinity })], [3, NaN, 7, 0, -Infinity, 8, 0, 0, 1]);
    // NaN scale poisons its own column only
    const m = [...Mat3.fromTRS2D({ x: 7, y: 8 }, 0.5, { x: NaN, y: 2 })];
    assert.ok(isNaNs(m, [0, 3]));
    same([m[1], m[4]], [-Math.sin(0.5) * 2, Math.cos(0.5) * 2]);
    same([m[2], m[5], m[6], m[7], m[8]], [7, 8, 0, 0, 1]);
    // non-finite translation never touches the linear block
    for (const tx of [NaN, Infinity, -Infinity]) {
        const n = [...Mat3.fromTRS2D({ x: tx, y: -Infinity }, 0.5, { x: 2, y: 3 })];
        same([n[0], n[1], n[3], n[4]], [Math.cos(0.5) * 2, -Math.sin(0.5) * 3, Math.sin(0.5) * 2, Math.cos(0.5) * 3]);
        same([n[2], n[5], n[6], n[7], n[8]], [tx, -Infinity, 0, 0, 1]);
    }
});

test('3D: non-finite scale and translation follow the direct formula, column by column', () => {
    const id = { x: 0, y: 0, z: 0, w: 1 };
    // identity quaternion: the rotation block is exactly the identity, so only the scaled diagonal and 0×s terms differ
    const m = [...Mat4.fromTRS({ x: 1, y: 2, z: 3 }, id, { x: Infinity, y: 2, z: 3 })];
    same(m, [Infinity, 0, 0, 1, NaN, 2, 0, 2, NaN, 0, 3, 3, 0, 0, 0, 1]);
    const n = [...Mat4.fromTRS({ x: 1, y: 2, z: 3 }, id, { x: 1, y: NaN, z: -Infinity })];
    const col1 = [n[1], n[5], n[9]], col2 = [n[2], n[6], n[10]];
    assert.ok(Number.isNaN(col1[0]) && Number.isNaN(col1[1]) && Number.isNaN(col1[2]), 'NaN scale poisons column 1');
    assert.ok(Number.isNaN(col2[0]) && Number.isNaN(col2[1]) && col2[2] === -Infinity);
    same([n[0], n[4], n[8]], [1, 0, 0]);
    same([n[3], n[7], n[11], n[12], n[13], n[14], n[15]], [1, 2, 3, 0, 0, 0, 1]);
    // non-finite translation is stored as is and does not affect the linear block
    const q = [0.1, 0.2, 0.3, 0.9];
    const lin = [...Mat4.fromTRS({ x: 0, y: 0, z: 0 }, q4(q), { x: 2, y: 3, z: 4 })];
    const tr = [...Mat4.fromTRS({ x: NaN, y: Infinity, z: -Infinity }, q4(q), { x: 2, y: 3, z: 4 })];
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15]) assert.ok(Object.is(tr[i], lin[i]), `index ${i}`);
    assert.ok(Number.isNaN(tr[3]) && tr[7] === Infinity && tr[11] === -Infinity);
});

test('direct formula differs from a dense product for non-finite inputs and signed zeros (specified behavior)', () => {
    const dense2 = (t, a, s) => [...Mat3.mul(Mat3.fromTranslation2D(t), Mat3.mul(Mat3.fromRotationZ(a), Mat3.fromScale2D(s)))];
    // tx = Infinity: the direct formula stores it; the dense product multiplies it with the constant 0 of the last row and gets NaN
    const c = Math.cos(0.5), sn = Math.sin(0.5);
    same([...Mat3.fromTRS2D({ x: Infinity, y: 0 }, 0.5, { x: 2, y: 3 })], [c * 2, -sn * 3, Infinity, sn * 2, c * 3, 0, 0, 0, 1]);
    const dense = dense2({ x: Infinity, y: 0 }, 0.5, { x: 2, y: 3 });
    assert.ok(Number.isNaN(dense[0]) && Number.isNaN(dense[1]) && dense[2] === Infinity, 'dense product spreads NaN into the first row');
    // Infinity scale at angle 0: the direct formula leaves the translation column and last row untouched, the dense product does not
    same([...Mat3.fromTRS2D({ x: 7, y: 8 }, 0, { x: Infinity, y: 2 })], [Infinity, -0, 7, NaN, 2, 8, 0, 0, 1]);
    same(dense2({ x: 7, y: 8 }, 0, { x: Infinity, y: 2 }), [NaN, 0, 7, NaN, 2, 8, NaN, 0, 1]);
    // finite signed zero: the direct formula keeps the product's -0, the dense sum normalizes it to +0
    same([...Mat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 1 })], [1, -0, 0, 0, 1, 0, 0, 0, 1]);
    same(dense2({ x: 0, y: 0 }, 0, { x: 1, y: 1 }), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    // 3D: an Infinity translation stays in the last column while the dense product produces NaN in the linear block
    const t3 = { x: Infinity, y: 0, z: 0 }, q = { x: 0.1, y: 0.2, z: 0.3, w: 0.9 }, s3 = { x: 2, y: 3, z: 4 };
    const direct = [...Mat4.fromTRS(t3, q, s3)];
    const denseM = [...Mat4.mul(Mat4.fromTranslation(t3), Mat4.mul(Mat4.fromQuat(q), Mat4.fromScale(s3)))];
    assert.ok(direct.every((x, i) => i === 3 ? x === Infinity : Number.isFinite(x)));
    assert.ok(denseM.slice(0, 3).every(Number.isNaN));
});

// ---- seeded general inputs ----

test('seeded: 500 random 2D inputs vs nested T·R·S and sequential scale → rotate → translate', () => {
    const rand = rng(0x03c2);
    const r = (lo, hi) => lo + (hi - lo) * rand();
    for (let n = 0; n < 500; n++) {
        const t = [r(-100, 100), r(-100, 100)], a = r(-10, 10);
        const s = [rand() < 0.15 ? 0 : r(-5, 5), rand() < 0.15 ? 0 : r(-5, 5)];
        const p = [r(-50, 50), r(-50, 50)];
        const m = Mat3.fromTRS2D(v2(t), a, v2(s));
        close([...m], refTRS2(t, a, s), 1e-12, `matrix ${n}`);
        close(m.transformPoint(v2(p)).toArray(), seqPoint2(t, a, s, p), 1e-12, `point ${n}`);
        const sd = seqPoint2([0, 0], a, s, p);
        close(m.transformDirection(v2(p)).toArray(), sd, 1e-12, `direction ${n}`);
        // raw homogeneous application: w=1 point, w=0 direction, arbitrary finite w scales the translation
        const w = rand() < 0.5 ? 1 : r(-3, 3);
        const hom = m.multiplyVector({ x: p[0], y: p[1], z: w });
        close(hom.toArray(), [sd[0] + t[0] * w, sd[1] + t[1] * w, w], 1e-12, `homogeneous ${n}`);
    }
});

test('seeded: 500 random 3D inputs (non-unit quaternions, zero/negative/non-uniform scale) vs independent references', () => {
    const rand = rng(0x03c3);
    const r = (lo, hi) => lo + (hi - lo) * rand();
    for (let n = 0; n < 500; n++) {
        const t = [r(-100, 100), r(-100, 100), r(-100, 100)];
        let q = [r(-1, 1), r(-1, 1), r(-1, 1), r(-1, 1)];
        if (q.every(x => x === 0)) q = [0, 0, 0, 1];
        q = q.map(x => x * 10 ** r(-3, 3)); // arbitrary finite nonzero magnitude
        const s = [0, 1, 2].map(() => (rand() < 0.15 ? 0 : r(-5, 5)));
        const p = [r(-50, 50), r(-50, 50), r(-50, 50)];
        const m = Mat4.fromTRS(v3(t), q4(q), v3(s));
        close([...m], refTRS3(t, q, s), 1e-12, `matrix ${n}`);
        close(m.transformPoint(v3(p)).toArray(), seqPoint3(t, q, s, p), 1e-12, `point ${n}`);
        close(m.transformDirection(v3(p)).toArray(), seqPoint3([0, 0, 0], q, s, p), 1e-12, `direction ${n}`);
        const w = rand() < 0.5 ? 1 : r(-3, 3);
        const hom = m.multiplyVector({ x: p[0], y: p[1], z: p[2], w });
        const sd = seqPoint3([0, 0, 0], q, s, p);
        close(hom.toArray(), [sd[0] + t[0] * w, sd[1] + t[1] * w, sd[2] + t[2] * w, w], 1e-12, `homogeneous ${n}`);
        // secondary: existing factories and generic multiplication
        close([...m], [...Mat4.mul(Mat4.fromTranslation(v3(t)), Mat4.mul(Mat4.fromQuat(q4(q)), Mat4.fromScale(v3(s))))], 1e-12, `generic ${n}`);
        same([...m].slice(12), [0, 0, 0, 1]);
    }
});

// ---- coordinate systems ----

test('hierarchy: world = parent ∘ local (parent applied last), static mul leaves inputs unchanged', () => {
    const parent = Mat4.fromTRS({ x: 100, y: 0, z: -5 }, { x: 0, y: HALF, z: 0, w: HALF }, { x: 2, y: 2, z: 2 });
    const local = Mat4.fromTRS({ x: 1, y: 2, z: 3 }, { x: HALF, y: 0, z: 0, w: HALF }, { x: 1, y: 2, z: 3 });
    const parentBefore = [...parent], localBefore = [...local];
    const world = Mat4.mul(parent, local);
    assert.deepEqual([...parent], parentBefore);
    assert.deepEqual([...local], localBefore);
    const p = { x: 0.5, y: -1, z: 2 };
    close(world.transformPoint(p).toArray(), parent.transformPoint(local.transformPoint(p)).toArray(), 1e-12);
    close(world.transformDirection(p).toArray(), parent.transformDirection(local.transformDirection(p)).toArray(), 1e-12);
    // the local→parent order matters
    const swapped = Mat4.mul(local, parent);
    assert.ok(world.transformPoint(p).toArray().some((x, i) => Math.abs(x - swapped.transformPoint(p).toArray()[i]) > 1));
    // 2D
    const p2 = Mat3.fromTRS2D({ x: 10, y: 0 }, PI / 2, { x: 2, y: 2 }), l2 = Mat3.fromTRS2D({ x: 1, y: 1 }, 0, { x: 3, y: 1 });
    close(Mat3.mul(p2, l2).transformPoint({ x: 1, y: 0 }).toArray(), p2.transformPoint(l2.transformPoint({ x: 1, y: 0 })).toArray(), 1e-12);
    close(Mat3.mul(p2, l2).transformPoint({ x: 1, y: 0 }).toArray(), [10 - 2 * 1, 2 * 4], 1e-12);
});

test('non-uniform scale under rotation: a hierarchy can produce shear, so the world matrix need not be a simple TRS', () => {
    const parent = Mat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: 2, y: 1 });
    const local = Mat3.fromTRS2D({ x: 0, y: 0 }, PI / 4, { x: 1, y: 1 });
    const world = [...Mat3.mul(parent, local)];
    // columns of a rotation·scale are orthogonal; here they are not
    const dotCols = world[0] * world[1] + world[3] * world[4];
    assert.ok(Math.abs(dotCols) > 0.5);
});

test('world → local: the inverse round-trips when it exists; zero scale collapses a dimension and cannot be inverted', () => {
    const rand = rng(0x03c4);
    const r = (lo, hi) => lo + (hi - lo) * rand();
    for (let n = 0; n < 100; n++) {
        const t = [r(-10, 10), r(-10, 10), r(-10, 10)], q = [r(-1, 1), r(-1, 1), r(-1, 1), r(0.2, 1)];
        const s = [r(0.5, 3), -r(0.5, 3), r(0.5, 3)], p = [r(-5, 5), r(-5, 5), r(-5, 5)];
        const m = Mat4.fromTRS(v3(t), q4(q), v3(s));
        const world = m.transformPoint(v3(p));
        close(m.inversed.transformPoint(world).toArray(), p, 1e-9, `3D ${n}`);
        close(m.inversed.transformDirection(m.transformDirection(v3(p))).toArray(), p, 1e-9, `3D direction ${n}`);
        const m2 = Mat3.fromTRS2D(v2(t), r(-4, 4), v2([s[0], s[1]]));
        close(m2.inversed.transformPoint(m2.transformPoint(v2(p))).toArray(), [p[0], p[1]], 1e-9, `2D ${n}`);
    }
    assert.throws(() => Mat4.fromTRS({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 0, z: 1 }).inversed, /singular/);
    assert.throws(() => Mat3.fromTRS2D({ x: 1, y: 2 }, 0.5, { x: 0, y: 3 }).inversed, /singular/);
    // the collapsed dimension is lost: two points differing only along it map to the same world point
    const flat = Mat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 0 });
    same(flat.transformPoint({ x: 1, y: 5 }).toArray(), [1, 0]);
    assert.equal(flat.transformPoint({ x: 1, y: -5 }).y, 0);
});
