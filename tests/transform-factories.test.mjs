import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4, Vec2, Vec3, IntVec2, IntVec3, Vec4 } from '../dist/vec.js';

// EXPANSION-03A: static transform factories. Row-major storage, column-vector application, right-handed active
// rotation, radians. Expected values are hand-written literals or the nested-array formulas below. The product's
// vector rotation methods are used only as a secondary cross-check, never as the sole reference.

// ---- independent reference (design §3, written out as flat row-major arrays) ----

const refRot2 = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, s, c]; };
const refRotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const refRotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const refRotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
/** Embeds a 3×3 into a 4×4 with last row/column (0 0 0 1). */
const embed4 = (m) => [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1];
/** Row-major n×n times a column vector, summed left to right. */
const apply = (flat, v) => {
    const n = v.length;
    return Array.from({ length: n }, (_, i) => v.reduce((sum, x, j) => sum + flat[i * n + j] * x, 0));
};
const matmul = (a, b, n) => Array.from({ length: n * n }, (_, k) => {
    const i = Math.floor(k / n), j = k % n;
    let sum = 0;
    for (let m = 0; m < n; m++) sum += a[i * n + m] * b[m * n + j];
    return sum;
});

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

/** Counts reads of every listed key; any other key (e.g. an extra component) throws when read. */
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

const PI = Math.PI;
// Math.cos(π/2) and Math.sin(π) are not zero in binary floating point; these literals are hand-written.
const COS_HALF_PI = 6.123233995736766e-17;
const SIN_PI = 1.2246467991473532e-16;

const angles = [0, -0, PI / 2, -PI / 2, PI, -PI, 0.3, -1.7, 2 * PI, 1e6, -123456.789, 1e22, Number.MAX_VALUE, Number.MIN_VALUE];
const rotationFactories = [
    { name: 'Mat2.fromRotation', make: (t) => Mat2.fromRotation(t), ref: refRot2 },
    { name: 'Mat3.fromRotationX', make: (t) => Mat3.fromRotationX(t), ref: refRotX },
    { name: 'Mat3.fromRotationY', make: (t) => Mat3.fromRotationY(t), ref: refRotY },
    { name: 'Mat3.fromRotationZ', make: (t) => Mat3.fromRotationZ(t), ref: refRotZ },
    { name: 'Mat4.fromRotationX', make: (t) => Mat4.fromRotationX(t), ref: (t) => embed4(refRotX(t)) },
    { name: 'Mat4.fromRotationY', make: (t) => Mat4.fromRotationY(t), ref: (t) => embed4(refRotY(t)) },
    { name: 'Mat4.fromRotationZ', make: (t) => Mat4.fromRotationZ(t), ref: (t) => embed4(refRotZ(t)) },
];

// ---- hand-computed entries ----

test('hand-written entries: scale and translation factories', () => {
    same([...Mat2.fromScale({ x: 2, y: -3 })], [2, 0, 0, -3]);
    same([...Mat3.fromTranslation2D({ x: 4, y: 5 })], [1, 0, 4, 0, 1, 5, 0, 0, 1]);
    same([...Mat3.fromScale2D({ x: 2, y: 3 })], [2, 0, 0, 0, 3, 0, 0, 0, 1]);
    same([...Mat3.fromScale3D({ x: 2, y: 3, z: 4 })], [2, 0, 0, 0, 3, 0, 0, 0, 4]);
    same([...Mat4.fromTranslation({ x: 4, y: 5, z: 6 })], [1, 0, 0, 4, 0, 1, 0, 5, 0, 0, 1, 6, 0, 0, 0, 1]);
    same([...Mat4.fromScale({ x: 2, y: 3, z: 4 })], [2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1]);
});

test('hand-written entries: rotations at 0, π/2, π', () => {
    // angle 0: cos = 1, sin = +0, so every -s entry is -0.
    same([...Mat2.fromRotation(0)], [1, -0, 0, 1]);
    same([...Mat3.fromRotationX(0)], [1, 0, 0, 0, 1, -0, 0, 0, 1]);
    same([...Mat3.fromRotationY(0)], [1, 0, 0, 0, 1, 0, -0, 0, 1]);
    same([...Mat3.fromRotationZ(0)], [1, -0, 0, 0, 1, 0, 0, 0, 1]);
    // π/2: c = COS_HALF_PI (not exactly 0, not corrected), s = 1.
    const h = COS_HALF_PI;
    same([...Mat2.fromRotation(PI / 2)], [h, -1, 1, h]);
    same([...Mat3.fromRotationX(PI / 2)], [1, 0, 0, 0, h, -1, 0, 1, h]);
    same([...Mat3.fromRotationY(PI / 2)], [h, 0, 1, 0, 1, 0, -1, 0, h]);
    same([...Mat3.fromRotationZ(PI / 2)], [h, -1, 0, 1, h, 0, 0, 0, 1]);
    same([...Mat4.fromRotationX(PI / 2)], [1, 0, 0, 0, 0, h, -1, 0, 0, 1, h, 0, 0, 0, 0, 1]);
    same([...Mat4.fromRotationY(PI / 2)], [h, 0, 1, 0, 0, 1, 0, 0, -1, 0, h, 0, 0, 0, 0, 1]);
    same([...Mat4.fromRotationZ(PI / 2)], [h, -1, 0, 0, 1, h, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    // π: c = -1, s = SIN_PI.
    same([...Mat2.fromRotation(PI)], [-1, -SIN_PI, SIN_PI, -1]);
    same([...Mat3.fromRotationZ(PI)], [-1, -SIN_PI, 0, SIN_PI, -1, 0, 0, 0, 1]);
    same([...Mat4.fromRotationY(PI)], [-1, 0, SIN_PI, 0, 0, 1, 0, 0, -SIN_PI, 0, -1, 0, 0, 0, 0, 1]);
    // negative angles flip the sine terms.
    same([...Mat2.fromRotation(-PI / 2)], [h, 1, -1, h]);
    same([...Mat3.fromRotationX(-PI / 2)], [1, 0, 0, 0, h, 1, 0, -1, h]);
    // angle -0: sin = -0, so the -s entries are +0.
    same([...Mat3.fromRotationZ(-0)], [1, 0, 0, -0, 1, 0, 0, 0, 1]);
});

// ---- all angles against the array formulas ----

for (const { name, make, ref } of rotationFactories) {
    test(`${name} matches the reference formula for every angle`, () => {
        for (const t of angles) same([...make(t)], ref(t), `${name}(${t})`);
    });
}

test('rotations: non-finite angles give NaN trigonometric terms and keep the constants', () => {
    for (const t of [NaN, Infinity, -Infinity]) {
        same([...Mat2.fromRotation(t)], [NaN, NaN, NaN, NaN]);
        same([...Mat3.fromRotationX(t)], [1, 0, 0, 0, NaN, NaN, 0, NaN, NaN]);
        same([...Mat3.fromRotationY(t)], [NaN, 0, NaN, 0, 1, 0, NaN, 0, NaN]);
        same([...Mat3.fromRotationZ(t)], [NaN, NaN, 0, NaN, NaN, 0, 0, 0, 1]);
        same([...Mat4.fromRotationX(t)], [1, 0, 0, 0, 0, NaN, NaN, 0, 0, NaN, NaN, 0, 0, 0, 0, 1]);
        same([...Mat4.fromRotationY(t)], [NaN, 0, NaN, 0, 0, 1, 0, 0, NaN, 0, NaN, 0, 0, 0, 0, 1]);
        same([...Mat4.fromRotationZ(t)], [NaN, NaN, 0, 0, NaN, NaN, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    }
});

test('rotations: each call evaluates Math.sin and Math.cos exactly once', () => {
    const { sin, cos } = Math;
    let sins = 0, coss = 0;
    Math.sin = (x) => { sins++; return sin(x); };
    Math.cos = (x) => { coss++; return cos(x); };
    try {
        for (const { name, make } of rotationFactories) {
            sins = coss = 0;
            make(0.7);
            assert.deepEqual([sins, coss], [1, 1], name);
        }
    } finally {
        Math.sin = sin;
        Math.cos = cos;
    }
});

// ---- scale and translation: values, extremes, signed zero, non-finite ----

const scaleValues = [1, -1, 0, -0, 2.5, -7, 1e-320, Number.MIN_VALUE, 1e308, -Number.MAX_VALUE, 1e-300, NaN, Infinity, -Infinity];

test('scale and translation components are stored unchanged, including signed zero and non-finite values', () => {
    for (const a of scaleValues) {
        for (const b of [3, -0, NaN, -Infinity]) {
            same([...Mat2.fromScale({ x: a, y: b })], [a, 0, 0, b]);
            same([...Mat3.fromScale2D({ x: a, y: b })], [a, 0, 0, 0, b, 0, 0, 0, 1]);
            same([...Mat3.fromTranslation2D({ x: a, y: b })], [1, 0, a, 0, 1, b, 0, 0, 1]);
            same([...Mat3.fromScale3D({ x: a, y: b, z: a })], [a, 0, 0, 0, b, 0, 0, 0, a]);
            same([...Mat4.fromScale({ x: a, y: b, z: 5 })], [a, 0, 0, 0, 0, b, 0, 0, 0, 0, 5, 0, 0, 0, 0, 1]);
            same([...Mat4.fromTranslation({ x: a, y: b, z: -a })], [1, 0, 0, a, 0, 1, 0, b, 0, 0, 1, -a, 0, 0, 0, 1]);
        }
    }
});

test('zero and negative scale are valid transforms: collapse and reflection', () => {
    const collapse = Mat4.fromScale({ x: 1, y: 0, z: 1 });
    same([...Mat4.transformPoint(collapse, { x: 3, y: 9, z: -4 }).toArray()], [3, 0, -4]);
    const mirror = Mat3.fromScale2D({ x: -1, y: 1 });
    same([...Mat3.transformPoint(mirror, { x: 3, y: 9 }).toArray()], [-3, 9]);
    same([Mat3.fromScale3D({ x: 1, y: 1, z: -1 }).determinant, Mat2.fromScale({ x: 0, y: 5 }).determinant], [-1, 0]);
});

test('uniform scale passes the same component for every axis', () => {
    same([...Mat4.fromScale({ x: 3, y: 3, z: 3 })], [...Mat4.scalar(3)].map((v, i) => (i === 15 ? 1 : v)));
    same([...Mat3.fromScale3D({ x: 3, y: 3, z: 3 })], [...Mat3.scalar(3)]);
    same([...Mat2.fromScale({ x: 3, y: 3 })], [...Mat2.scalar(3)]);
    // scalar() scales the homogeneous corner too, so it is not a homogeneous scale.
    assert.notDeepEqual([...Mat4.scalar(3)], [...Mat4.fromScale({ x: 3, y: 3, z: 3 })]);
    assert.notDeepEqual([...Mat3.scalar(3)], [...Mat3.fromScale2D({ x: 3, y: 3 })]);
});

// ---- inputs: read once, only the needed components, unchanged ----

test('vector inputs: required components are read exactly once, extra components are never read', () => {
    let { source, reads } = spy({ x: 1, y: 2 }, ['z', 'w']);
    Mat2.fromScale(source);
    assert.deepEqual(reads, { x: 1, y: 1 });
    ({ source, reads } = spy({ x: 1, y: 2 }, ['z', 'w']));
    Mat3.fromTranslation2D(source);
    assert.deepEqual(reads, { x: 1, y: 1 });
    ({ source, reads } = spy({ x: 1, y: 2 }, ['z', 'w']));
    Mat3.fromScale2D(source);
    assert.deepEqual(reads, { x: 1, y: 1 });
    for (const [Mat, name] of [[Mat3, 'fromScale3D'], [Mat4, 'fromScale'], [Mat4, 'fromTranslation']]) {
        ({ source, reads } = spy({ x: 1, y: 2, z: 3 }, ['w']));
        Mat[name](source);
        assert.deepEqual(reads, { x: 1, y: 1, z: 1 }, `${Mat.name}.${name}`);
    }
});

test('vector inputs: higher-dimension and integer vectors are accepted structurally', () => {
    same([...Mat2.fromScale(new Vec3(2, 3, 99))], [2, 0, 0, 3]);
    same([...Mat3.fromTranslation2D(new Vec3(2, 3, 99))], [1, 0, 2, 0, 1, 3, 0, 0, 1]);
    same([...Mat3.fromScale2D(new IntVec3(2, 3, 99))], [2, 0, 0, 0, 3, 0, 0, 0, 1]);
    same([...Mat3.fromScale3D(new IntVec3(2, 3, 4))], [2, 0, 0, 0, 3, 0, 0, 0, 4]);
    same([...Mat4.fromTranslation(new Vec4(1, 2, 3, 99))], [1, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 3, 0, 0, 0, 1]);
    same([...Mat4.fromScale(new IntVec3(-1, 0, 2))], [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1]);
    same([...Mat2.fromScale(new IntVec2(5, 6))], [5, 0, 0, 6]);
});

test('inputs are not modified, including frozen objects', () => {
    const v2 = Object.freeze({ x: 1, y: -2 });
    const v3 = Object.freeze({ x: 1, y: -2, z: 3 });
    const vec = new Vec3(1, 2, 3);
    Mat2.fromScale(v2); Mat3.fromTranslation2D(v2); Mat3.fromScale2D(v2);
    Mat3.fromScale3D(v3); Mat4.fromScale(v3); Mat4.fromTranslation(v3);
    Mat4.fromTranslation(vec); Mat4.fromScale(vec);
    assert.deepEqual(v2, { x: 1, y: -2 });
    assert.deepEqual(v3, { x: 1, y: -2, z: 3 });
    assert.deepEqual([...vec], [1, 2, 3]);
});

test('every call returns a new, independent matrix', () => {
    const v2 = { x: 1, y: 2 }, v3 = { x: 1, y: 2, z: 3 };
    const calls = [
        () => Mat2.fromScale(v2), () => Mat2.fromRotation(0.5),
        () => Mat3.fromTranslation2D(v2), () => Mat3.fromScale2D(v2), () => Mat3.fromScale3D(v3),
        () => Mat3.fromRotationX(0.5), () => Mat3.fromRotationY(0.5), () => Mat3.fromRotationZ(0.5),
        () => Mat4.fromTranslation(v3), () => Mat4.fromScale(v3),
        () => Mat4.fromRotationX(0.5), () => Mat4.fromRotationY(0.5), () => Mat4.fromRotationZ(0.5),
    ];
    for (const call of calls) {
        const a = call(), b = call();
        assert.notEqual(a, b);
        const before = [...b];
        a.set(0, 0, 12345);
        assert.deepEqual([...b], before);
        assert.deepEqual([...call()], before);
    }
    // Changing the source object after the call does not change the matrix.
    const mutable = { x: 1, y: 1, z: 1 };
    const m = Mat4.fromTranslation(mutable);
    mutable.x = 50;
    assert.equal(m.get(0, 3), 1);
});

test('API surface: exactly the thirteen static factories, no aliases or instance forms', () => {
    const expected = {
        Mat2: ['fromScale', 'fromRotation'],
        Mat3: ['fromTranslation2D', 'fromScale2D', 'fromScale3D', 'fromRotationX', 'fromRotationY', 'fromRotationZ'],
        Mat4: ['fromTranslation', 'fromScale', 'fromRotationX', 'fromRotationY', 'fromRotationZ'],
    };
    const classes = { Mat2, Mat3, Mat4 };
    let total = 0;
    for (const [name, Mat] of Object.entries(classes)) {
        // EXPANSION-03B adds exactly fromAxisAngle/fromEuler/fromQuat to Mat3 and Mat4 (checked in rotation-factories.test.mjs);
        // the 03A surface itself must stay exactly these thirteen.
        const added03b = name === 'Mat2' ? [] : ['fromAxisAngle', 'fromEuler', 'fromQuat'];
        // EXPANSION-03C adds exactly Mat3.fromTRS2D and Mat4.fromTRS (checked in trs-factories.test.mjs).
        const added03c = { Mat2: [], Mat3: ['fromTRS2D'], Mat4: ['fromTRS'] }[name];
        const statics = Object.getOwnPropertyNames(Mat).filter(key => key.startsWith('from') && !added03b.includes(key) && !added03c.includes(key)).sort();
        assert.deepEqual(Object.getOwnPropertyNames(Mat).filter(key => added03c.includes(key)), added03c, `${name} 03C factories`);
        assert.deepEqual(statics, [...expected[name]].sort(), name);
        const present03b = Object.getOwnPropertyNames(Mat).filter(key => added03b.includes(key)).sort();
        assert.deepEqual(present03b, [...added03b].sort(), `${name} 03B factories`);
        total += statics.length;
        const instance = Object.getOwnPropertyNames(Mat.prototype).filter(key => key.startsWith('from') || /rotat|translat|scale/i.test(key));
        assert.deepEqual(instance, [], `${name} has no instance form`);
    }
    assert.equal(total, 13);
    assert.equal(Mat2.fromScale.length, 1);
    assert.equal(Mat4.fromRotationX.length, 1);
    // Existing scalar semantics are unchanged.
    same([...Mat3.scalar(2)], [2, 0, 0, 0, 2, 0, 0, 0, 2]);
    same([...Mat4.scalar(2)], [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2]);
});

// ---- basis directions (hand-computed, not via the product's rotation methods) ----

const near = (actual, expected, message) => close(actual, expected, 1e-15, message);

test('+π/2 rotations send basis vectors in the right-handed directions', () => {
    const q = PI / 2;
    // X: +Y → +Z, +Z → -Y. Y: +X → -Z, +Z → +X. Z: +X → +Y, +Y → -X.
    near(apply([...Mat3.fromRotationX(q)], [0, 1, 0]), [0, 0, 1], 'X: +Y→+Z');
    near(apply([...Mat3.fromRotationX(q)], [0, 0, 1]), [0, -1, 0], 'X: +Z→-Y');
    near(apply([...Mat3.fromRotationX(q)], [1, 0, 0]), [1, 0, 0], 'X fixes +X');
    near(apply([...Mat3.fromRotationY(q)], [1, 0, 0]), [0, 0, -1], 'Y: +X→-Z');
    near(apply([...Mat3.fromRotationY(q)], [0, 0, 1]), [1, 0, 0], 'Y: +Z→+X');
    near(apply([...Mat3.fromRotationY(q)], [0, 1, 0]), [0, 1, 0], 'Y fixes +Y');
    near(apply([...Mat3.fromRotationZ(q)], [1, 0, 0]), [0, 1, 0], 'Z: +X→+Y');
    near(apply([...Mat3.fromRotationZ(q)], [0, 1, 0]), [-1, 0, 0], 'Z: +Y→-X');
    near(apply([...Mat3.fromRotationZ(q)], [0, 0, 1]), [0, 0, 1], 'Z fixes +Z');
    near(apply([...Mat2.fromRotation(q)], [1, 0]), [0, 1], '2D: +X→+Y');
    near(apply([...Mat2.fromRotation(q)], [0, 1]), [-1, 0], '2D: +Y→-X');
    near(apply([...Mat4.fromRotationX(q)], [0, 1, 0, 1]), [0, 0, 1, 1], 'Mat4 X');
    near(apply([...Mat4.fromRotationY(q)], [1, 0, 0, 1]), [0, 0, -1, 1], 'Mat4 Y');
    near(apply([...Mat4.fromRotationZ(q)], [1, 0, 0, 1]), [0, 1, 0, 1], 'Mat4 Z');
    // -π/2 reverses; π maps +X to -X for Z.
    near(apply([...Mat3.fromRotationZ(-q)], [1, 0, 0]), [0, -1, 0], 'Z -π/2');
    near(apply([...Mat3.fromRotationZ(PI)], [1, 0, 0]), [-1, 0, 0], 'Z π');
});

test('general-angle rotation by 30 degrees matches hand-computed sqrt(3)/2 and 1/2', () => {
    const t = PI / 6, c = Math.sqrt(3) / 2, s = 0.5;
    near([...Mat2.fromRotation(t)], [c, -s, s, c]);
    near([...Mat3.fromRotationX(t)], [1, 0, 0, 0, c, -s, 0, s, c]);
    near([...Mat3.fromRotationY(t)], [c, 0, s, 0, 1, 0, -s, 0, c]);
    near([...Mat3.fromRotationZ(t)], [c, -s, 0, s, c, 0, 0, 0, 1]);
    near([...Mat4.fromRotationY(t)], [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]);
});

// ---- translation: point versus direction ----

test('translation moves points and leaves directions unchanged', () => {
    const t3 = Mat4.fromTranslation({ x: 10, y: 20, z: 30 });
    same(Mat4.transformPoint(t3, { x: 1, y: 2, z: 3 }).toArray(), [11, 22, 33]);
    same(Mat4.transformDirection(t3, { x: 1, y: 2, z: 3 }).toArray(), [1, 2, 3]);
    const t2 = Mat3.fromTranslation2D({ x: -5, y: 7 });
    same(Mat3.transformPoint(t2, { x: 1, y: 2 }).toArray(), [-4, 9]);
    same(Mat3.transformDirection(t2, { x: 1, y: 2 }).toArray(), [1, 2]);
    // The translation column is the last column (not the last row).
    assert.equal(t3.get(0, 3), 10); assert.equal(t3.get(3, 0), 0);
    assert.equal(t2.get(1, 2), 7); assert.equal(t2.get(2, 1), 0);
    // An infinite translation does not leak into directions (the column is not read) but does into points.
    const inf = Mat4.fromTranslation({ x: Infinity, y: 0, z: 0 });
    same(Mat4.transformDirection(inf, { x: 1, y: 2, z: 3 }).toArray(), [1, 2, 3]);
    assert.equal(Mat4.transformPoint(inf, { x: 1, y: 2, z: 3 }).x, Infinity);
});

test('scale applies to points and directions; homogeneous last row stays exact', () => {
    const s = Mat4.fromScale({ x: 2, y: -3, z: 0.5 });
    same(Mat4.transformPoint(s, { x: 1, y: 1, z: 4 }).toArray(), [2, -3, 2]);
    same(Mat4.transformDirection(s, { x: 1, y: 1, z: 4 }).toArray(), [2, -3, 2]);
    const s2 = Mat3.fromScale2D({ x: 2, y: -3 });
    same(Mat3.transformPoint(s2, { x: 1, y: 1 }).toArray(), [2, -3]);
    // Last row/column are exact constants, even for non-finite inputs and angles.
    for (const m of [Mat4.fromScale({ x: NaN, y: Infinity, z: -0 }), Mat4.fromRotationZ(NaN), Mat4.fromRotationX(1e22), Mat4.fromTranslation({ x: NaN, y: NaN, z: NaN })]) {
        same([...m.getRow(3)], [0, 0, 0, 1]);
    }
    for (const m of [Mat3.fromScale2D({ x: NaN, y: Infinity }), Mat3.fromRotationZ(NaN), Mat3.fromTranslation2D({ x: NaN, y: NaN })]) {
        same([...m.getRow(2)], [0, 0, 1]);
    }
});

// ---- cross-checks with other classes (secondary references) ----

test('Mat2.fromRotation and Mat3.fromRotationZ describe the same 2D rotation', () => {
    for (const t of angles.filter(Number.isFinite)) {
        const m2 = [...Mat2.fromRotation(t)], m3 = [...Mat3.fromRotationZ(t)];
        same([m3[0], m3[1], m3[3], m3[4]], m2, `angle ${t}`);
        same([m3[2], m3[5], m3[6], m3[7], m3[8]], [0, 0, 0, 0, 1]);
        const p = { x: 1.5, y: -2.25 };
        same(Mat3.transformPoint(Mat3.fromRotationZ(t), p).toArray(), Mat2.multiplyVector(Mat2.fromRotation(t), p).toArray());
        same(Mat3.transformDirection(Mat3.fromRotationZ(t), p).toArray(), Mat2.multiplyVector(Mat2.fromRotation(t), p).toArray());
    }
});

test('Mat3.fromRotationZ works as a 3D rotation (multiplyVector) and as a 2D homogeneous rotation', () => {
    const r = Mat3.fromRotationZ(PI / 2);
    near([...Mat3.multiplyVector(r, { x: 1, y: 0, z: 5 }).toArray()], [0, 1, 5]);
    near([...Mat3.transformPoint(r, { x: 1, y: 0 }).toArray()], [0, 1]);
    near([...Mat3.transformDirection(r, { x: 0, y: 1 }).toArray()], [-1, 0]);
    // 2D: translate then rotate acts on the translated point.
    const m = Mat3.mul(r, Mat3.fromTranslation2D({ x: 1, y: 0 }));
    near([...Mat3.transformPoint(m, { x: 1, y: 0 }).toArray()], [0, 2]);
});

test('Mat3 and Mat4 rotations and scales share the upper-left 3×3 block', () => {
    for (const t of angles.filter(Number.isFinite)) {
        for (const axis of ['X', 'Y', 'Z']) {
            const a = [...Mat3[`fromRotation${axis}`](t)], b = [...Mat4[`fromRotation${axis}`](t)];
            same([b[0], b[1], b[2], b[4], b[5], b[6], b[8], b[9], b[10]], a, `${axis} ${t}`);
            same([b[3], b[7], b[11], b[12], b[13], b[14], b[15]], [0, 0, 0, 0, 0, 0, 1]);
        }
    }
    const k = { x: 2, y: -3, z: 0.25 };
    const a = [...Mat3.fromScale3D(k)], b = [...Mat4.fromScale(k)];
    same([b[0], b[1], b[2], b[4], b[5], b[6], b[8], b[9], b[10]], a);
});

test('rotation matrices agree with Vec2.rotate and Vec3.rotateX/Y/Z on finite angles (secondary check)', () => {
    for (const t of [0.4, -2.2, 3.9, 1e3]) {
        const p = [1.25, -0.5, 2];
        close(Mat2.multiplyVector(Mat2.fromRotation(t), { x: p[0], y: p[1] }).toArray(), new Vec2(p[0], p[1]).rotate(t).toArray(), 1e-12);
        close(Mat3.multiplyVector(Mat3.fromRotationX(t), { x: p[0], y: p[1], z: p[2] }).toArray(), new Vec3(...p).rotateX(t).toArray(), 1e-12);
        close(Mat3.multiplyVector(Mat3.fromRotationY(t), { x: p[0], y: p[1], z: p[2] }).toArray(), new Vec3(...p).rotateY(t).toArray(), 1e-12);
        close(Mat3.multiplyVector(Mat3.fromRotationZ(t), { x: p[0], y: p[1], z: p[2] }).toArray(), new Vec3(...p).rotateZ(t).toArray(), 1e-12);
        close(Mat4.transformPoint(Mat4.fromRotationY(t), { x: p[0], y: p[1], z: p[2] }).toArray(), new Vec3(...p).rotateY(t).toArray(), 1e-12);
    }
});

// ---- composition and application order ----

test('T·R·S composed with mul applies scale first, then rotation, then translation', () => {
    // 2D: p = (1, 1): S(2,3) → (2, 3); R(π/2) → (-3, 2); T(10, 20) → (7, 22).
    const S2 = Mat3.fromScale2D({ x: 2, y: 3 }), R2 = Mat3.fromRotationZ(PI / 2), T2 = Mat3.fromTranslation2D({ x: 10, y: 20 });
    const trs2 = Mat3.mul(T2, Mat3.mul(R2, S2));
    near([...Mat3.transformPoint(trs2, { x: 1, y: 1 }).toArray()], [7, 22]);
    // Direction ignores T: R·S (1, 1) = (-3, 2).
    near([...Mat3.transformDirection(trs2, { x: 1, y: 1 }).toArray()], [-3, 2]);
    // The reversed order is a different transform (R·S·T: translate first).
    const srt2 = Mat3.mul(S2, Mat3.mul(R2, T2));
    assert.notDeepEqual([...srt2].map(v => Math.round(v * 1e9)), [...trs2].map(v => Math.round(v * 1e9)));
    // 3D: p = (1, 1, 1): S(2,3,4) → (2,3,4); Rz(π/2) → (-3,2,4); T(10,20,30) → (7,22,34).
    const S3 = Mat4.fromScale({ x: 2, y: 3, z: 4 }), R3 = Mat4.fromRotationZ(PI / 2), T3 = Mat4.fromTranslation({ x: 10, y: 20, z: 30 });
    const trs3 = Mat4.mul(T3, Mat4.mul(R3, S3));
    near([...Mat4.transformPoint(trs3, { x: 1, y: 1, z: 1 }).toArray()], [7, 22, 34]);
    near([...Mat4.transformDirection(trs3, { x: 1, y: 1, z: 1 }).toArray()], [-3, 2, 4]);
    // Rotation order is not commutative: Rx then Ry differs from Ry then Rx.
    const rxy = Mat4.mul(Mat4.fromRotationY(PI / 2), Mat4.fromRotationX(PI / 2));
    // Ry·Rx applies Rx first: +Y → +Z, then Ry: +Z → +X.
    near([...Mat4.transformDirection(rxy, { x: 0, y: 1, z: 0 }).toArray()], [1, 0, 0]);
    // Rx·Ry applies Ry first: +Y stays +Y, then Rx: +Y → +Z.
    const ryx = Mat4.mul(Mat4.fromRotationX(PI / 2), Mat4.fromRotationY(PI / 2));
    near([...Mat4.transformDirection(ryx, { x: 0, y: 1, z: 0 }).toArray()], [0, 0, 1]);
});

test('composition equals the nested-array product reference for random factories (fixed seed)', () => {
    let seed = 20261219;
    const rand = () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const u = (lo, hi) => lo + (hi - lo) * rand();
    for (let i = 0; i < 200; i++) {
        const a = u(-10, 10), b = u(-10, 10);
        const k = { x: u(-5, 5), y: u(-5, 5), z: u(-5, 5) };
        const t = { x: u(-50, 50), y: u(-50, 50), z: u(-50, 50) };
        const p = [u(-9, 9), u(-9, 9), u(-9, 9)];
        // Mat4: T·Ry(a)·Rx(b)·S applied to the point, against the array reference.
        const M = Mat4.mul(Mat4.fromTranslation(t), Mat4.mul(Mat4.fromRotationY(a), Mat4.mul(Mat4.fromRotationX(b), Mat4.fromScale(k))));
        const refS = [k.x, 0, 0, 0, 0, k.y, 0, 0, 0, 0, k.z, 0, 0, 0, 0, 1];
        const refT = [1, 0, 0, t.x, 0, 1, 0, t.y, 0, 0, 1, t.z, 0, 0, 0, 1];
        const refM = matmul(refT, matmul(embed4(refRotY(a)), matmul(embed4(refRotX(b)), refS, 4), 4), 4);
        close([...M], refM, 1e-12, `seed iteration ${i}`);
        close(Mat4.transformPoint(M, { x: p[0], y: p[1], z: p[2] }).toArray(), apply(refM, [...p, 1]).slice(0, 3), 1e-11);
        // Rotations preserve length and dot products, determinant 1, R(-a)·R(a) = I, R(a)·R(b) = R(a+b).
        const R = [...Mat3.fromRotationZ(a)];
        const q = [u(-3, 3), u(-3, 3), u(-3, 3)], r = [u(-3, 3), u(-3, 3), u(-3, 3)];
        const Rq = apply(R, q), Rr = apply(R, r);
        close([Math.hypot(...Rq)], [Math.hypot(...q)], 1e-12);
        close([Rq[0] * Rr[0] + Rq[1] * Rr[1] + Rq[2] * Rr[2]], [q[0] * r[0] + q[1] * r[1] + q[2] * r[2]], 1e-12);
        for (const axis of ['X', 'Y', 'Z']) {
            const f = (t) => [...Mat3[`fromRotation${axis}`](t)];
            close(matmul(f(-a), f(a), 3), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12, `inverse ${axis}`);
            close(matmul(f(a), f(b), 3), f(a + b), 1e-12, `sum ${axis}`);
            close([Mat3.fromRotationX(a).determinant, Mat4.fromRotationY(a).determinant, Mat2.fromRotation(a).determinant], [1, 1, 1], 1e-12);
        }
        close(matmul([...Mat2.fromRotation(a)], [...Mat2.fromRotation(b)], 2), [...Mat2.fromRotation(a + b)], 1e-12);
    }
});

test('NaN and Infinity propagate through application by ordinary IEEE arithmetic', () => {
    // A NaN scale reaches the transformed point; an infinite scale on a zero coordinate gives NaN (0 * Infinity).
    assert.ok(Number.isNaN(Mat3.transformPoint(Mat3.fromScale2D({ x: NaN, y: 1 }), { x: 1, y: 1 }).x));
    assert.ok(Number.isNaN(Mat3.transformPoint(Mat3.fromScale2D({ x: Infinity, y: 1 }), { x: 0, y: 1 }).x));
    assert.ok(Number.isNaN(Mat4.transformPoint(Mat4.fromRotationX(NaN), { x: 0, y: 1, z: 0 }).y));
    // Rx(∞) = [1 0 0; 0 NaN NaN; 0 NaN NaN]: the x row has only exact constants, so x stays 1 while y and z become NaN.
    const r = Mat3.multiplyVector(Mat3.fromRotationX(Infinity), { x: 1, y: 0, z: 0 });
    assert.equal(r.x, 1);
    assert.ok(Number.isNaN(r.y) && Number.isNaN(r.z));
});
