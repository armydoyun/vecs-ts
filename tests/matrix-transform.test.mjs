import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat3, Mat4, Vec2, Vec3, IntVec2, IntVec3 } from '../dist/vec.js';

// EXPANSION-02B2: MatN.transformPoint / transformDirection. Row-major storage, column-vector application.
// Expected values come from hand-written constants or from the array-based reference below, never from the
// product's multiplyVector/transformPoint.

const keys = ['x', 'y', 'z'];
const cases = [
    { name: 'Mat3', Mat: Mat3, Vec: Vec2, n: 3, d: 2 },
    { name: 'Mat4', Mat: Mat4, Vec: Vec3, n: 4, d: 3 },
];

// ---- independent reference ----

const rowsOf = (flat, n) => Array.from({ length: n }, (_, i) => flat.slice(i * n, i * n + n));
const dotRow = (row, v) => row.slice(1).reduce((sum, m, j) => sum + m * v[j + 1], row[0] * v[0]);
/** Homogeneous point reference: rows · (p, 1), then divide by the last component. */
const refPoint = (flat, n, p) => {
    const h = rowsOf(flat, n).map(row => dotRow(row, [...p, 1]));
    return h.slice(0, n - 1).map(c => c / h[n - 1]);
};
/** Direction reference: only the upper-left (n-1)×(n-1) block. */
const refDirection = (flat, n, d) => rowsOf(flat, n).slice(0, n - 1).map(row => dotRow(row.slice(0, n - 1), d));
const refMatMul = (a, b, n) => {
    const A = rowsOf(a, n), B = rowsOf(b, n);
    return A.flatMap((row, i) => B[0].map((_, j) => row.reduce((sum, _m, k) => sum + A[i][k] * B[k][j], 0)));
};
const like = (components) => Object.fromEntries(components.map((value, k) => [keys[k], value]));
const comps = (vec, d) => keys.slice(0, d).map(key => vec[key]);
const make = (Mat, flat) => new Mat(...flat);

/** Exact comparison that treats NaN as equal to NaN and distinguishes +0 from -0. */
const same = (actual, expected, message) => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Object.is(value, expected[i]), `${message ?? ''} [${i}]: ${value} vs ${expected[i]}`));
};
const close = (actual, expected, tolerance = 1e-9, message) => {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance * Math.max(1, Math.abs(expected[i])),
        `${message ?? ''} [${i}]: ${value} vs ${expected[i]}`));
};

/** Embeds a 2D or 3D affine linear part and translation into a flat n×n row-major matrix. */
const affine = (linear, translation) => {
    const d = translation.length, n = d + 1, flat = new Array(n * n).fill(0);
    for (let i = 0; i < d; i++) {
        for (let j = 0; j < d; j++) flat[i * n + j] = linear[i * d + j];
        flat[i * n + d] = translation[i];
    }
    flat[n * n - 1] = 1;
    return flat;
};

// mulberry32 fixed-seed generator
const rng = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const sample = (random, count) => Array.from({ length: count }, () => random() * 20 - 10);

// ---- fixed examples ----

test('Mat3 point/direction fixed examples', () => {
    const rot = new Mat3(0, -1, 5, 1, 0, -2, 0, 0, 1); // quarter turn + translation (5, -2)
    same(rot.transformPoint({ x: 1, y: 0 }).toArray(), [5, -1]);
    same(rot.transformDirection({ x: 1, y: 0 }).toArray(), [0, 1]);
    same(Mat3.transformPoint(rot, { x: 2, y: 3 }).toArray(), [2, 0]);
    same(Mat3.transformDirection(rot, { x: 2, y: 3 }).toArray(), [-3, 2]);
    // identity
    same(Mat3.identity.transformPoint({ x: 3, y: -4 }).toArray(), [3, -4]);
    same(Mat3.identity.transformDirection({ x: 3, y: -4 }).toArray(), [3, -4]);
    // non-uniform scale: direction length is not normalized
    const scale = new Mat3(3, 0, 0, 0, 0.5, 0, 0, 0, 1);
    same(scale.transformDirection({ x: 1, y: 2 }).toArray(), [3, 1]);
    // shear
    const shear = new Mat3(1, 2, 0, 0, 1, 0, 0, 0, 1);
    same(shear.transformPoint({ x: 1, y: 1 }).toArray(), [3, 1]);
    // reflection
    const reflect = new Mat3(1, 0, 4, 0, -1, 0, 0, 0, 1);
    same(reflect.transformPoint({ x: 2, y: 3 }).toArray(), [6, -3]);
    same(reflect.transformDirection({ x: 2, y: 3 }).toArray(), [2, -3]);
    // zero vector: point gets the translation, direction stays zero
    same(rot.transformPoint({ x: 0, y: 0 }).toArray(), [5, -2]);
    same(rot.transformDirection({ x: 0, y: 0 }).toArray(), [0, 0]);
    // asymmetric general affine (detects transposed/row-vector implementations)
    const general = new Mat3(1, 2, 3, 4, 5, 6, 0, 0, 1);
    same(general.transformPoint({ x: 1, y: 10 }).toArray(), [24, 60]);
    same(general.transformDirection({ x: 1, y: 10 }).toArray(), [21, 54]);
});

test('Mat4 point/direction fixed examples', () => {
    const t = new Mat4(1, 0, 0, 5, 0, 1, 0, -2, 0, 0, 1, 7, 0, 0, 0, 1);
    same(t.transformPoint({ x: 1, y: 1, z: 1 }).toArray(), [6, -1, 8]);
    same(t.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [1, 1, 1]);
    same(Mat4.identity.transformPoint({ x: 1, y: 2, z: 3 }).toArray(), [1, 2, 3]);
    same(Mat4.identity.transformDirection({ x: 1, y: 2, z: 3 }).toArray(), [1, 2, 3]);
    // rotation about z by 90 degrees
    const rz = new Mat4(0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    same(rz.transformPoint({ x: 1, y: 0, z: 2 }).toArray(), [0, 1, 2]);
    // uniform and non-uniform scale: direction keeps scale (no normalization)
    const s = new Mat4(2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1);
    same(s.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [2, 3, 4]);
    same(Mat4.transformDirection(new Mat4(2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1), { x: 0, y: 0, z: 1 }).toArray(), [0, 0, 2]);
    // shear and reflection
    const sh = new Mat4(1, 0, 3, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    same(sh.transformPoint({ x: 1, y: 1, z: 2 }).toArray(), [7, 1, 2]);
    const rf = new Mat4(1, 0, 0, 1, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1);
    same(rf.transformPoint({ x: 1, y: 2, z: 3 }).toArray(), [2, 2, -3]);
    same(rf.transformDirection({ x: 1, y: 2, z: 3 }).toArray(), [1, 2, -3]);
    // zero vector
    same(t.transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [5, -2, 7]);
    same(t.transformDirection({ x: 0, y: 0, z: 0 }).toArray(), [0, 0, 0]);
    // asymmetric general affine
    const g = new Mat4(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 0, 0, 1);
    same(g.transformPoint({ x: 1, y: 10, z: 100 }).toArray(), [325, 773, 1221]);
    same(g.transformDirection({ x: 1, y: 10, z: 100 }).toArray(), [321, 765, 1209]);
});

// ---- homogeneous division ----

test('homogeneous division', () => {
    // wh = 1, 2, -2
    same(new Mat3(1, 0, 6, 0, 1, 8, 0, 0, 1).transformPoint({ x: 0, y: 0 }).toArray(), [6, 8]);
    same(new Mat3(1, 0, 6, 0, 1, 8, 0, 0, 2).transformPoint({ x: 0, y: 0 }).toArray(), [3, 4]);
    same(new Mat3(1, 0, 6, 0, 1, 8, 0, 0, -2).transformPoint({ x: 0, y: 0 }).toArray(), [-3, -4]);
    same(new Mat4(1, 0, 0, 6, 0, 1, 0, 8, 0, 0, 1, 10, 0, 0, 0, 2).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [3, 4, 5]);
    same(new Mat4(1, 0, 0, 6, 0, 1, 0, 8, 0, 0, 1, 10, 0, 0, 0, -2).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [-3, -4, -5]);
    // coordinate-dependent wh: 2D perspective-like, wh = 1 + x
    same(new Mat3(1, 0, 0, 0, 1, 0, 1, 0, 1).transformPoint({ x: 3, y: 8 }).toArray(), [0.75, 2]);
    // 3D: wh = 1 + z, point (2, 4, 1) → (1, 2, 0.5)
    same(new Mat4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1).transformPoint({ x: 2, y: 4, z: 1 }).toArray(), [1, 2, 0.5]);
    // wh = 0 and -0: IEEE-754 division, no exception
    const zero3 = new Mat3(1, 0, 1, 0, 1, -1, 0, 0, 0);
    same(zero3.transformPoint({ x: 0, y: 0 }).toArray(), [Infinity, -Infinity]);
    const negZero3 = new Mat3(1, 0, 1, 0, 1, 0, -0, -0, -0); // 0 + -0 would be +0, so every wh term is -0
    same(negZero3.transformPoint({ x: 0, y: 0 }).toArray(), [-Infinity, NaN]);
    const nan3 = new Mat3(0, 0, 0, 0, 0, 0, 0, 0, 0);
    same(nan3.transformPoint({ x: 1, y: 1 }).toArray(), [NaN, NaN]);
    same(new Mat4(1, 0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [Infinity, -Infinity, NaN]);
    same(new Mat4(1, 0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, -0, -0, -0, -0).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [-Infinity, Infinity, NaN]);
    // tiny wh: direct division, not a reciprocal multiply
    const tiny = Number.MIN_VALUE;
    same(new Mat3(0, 0, tiny, 0, 0, tiny, 0, 0, tiny).transformPoint({ x: 0, y: 0 }).toArray(), [1, 1]);
    same(new Mat4(0, 0, 0, tiny, 0, 0, 0, tiny, 0, 0, 0, tiny, 0, 0, 0, tiny).transformPoint({ x: 0, y: 0, z: 0 }).toArray(), [1, 1, 1]);
    assert.equal(1 / tiny, Infinity, 'the reciprocal of the smallest subnormal overflows');
    // finite quotient although the reciprocal overflows
    same(new Mat3(0, 0, 4 * tiny, 0, 0, -6 * tiny, 0, 0, 2 * tiny).transformPoint({ x: 0, y: 0 }).toArray(), [2, -3]);
});

// ---- non-finite and irrelevant components ----

test('non-finite propagation and unused components', () => {
    // used components propagate
    same(Mat3.identity.transformPoint({ x: NaN, y: 1 }).toArray(), [NaN, NaN]); // 0 * NaN reaches every row
    same(new Mat3(1, 0, Infinity, 0, 1, 0, 0, 0, 1).transformPoint({ x: 1, y: 1 }).toArray(), [Infinity, 1]);
    same(new Mat4(1, 0, 0, NaN, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1).transformPoint({ x: 1, y: 1, z: 1 }).toArray(), [NaN, 1, 1]);
    same(Mat4.identity.transformPoint({ x: Infinity, y: 0, z: 0 }).toArray(), [NaN, NaN, NaN]); // 0 * Infinity = NaN in wh
    // direction ignores translation column and last row
    const m3 = new Mat3(1, 2, NaN, 3, 4, Infinity, NaN, Infinity, -Infinity);
    same(m3.transformDirection({ x: 1, y: 1 }).toArray(), [3, 7]);
    const m4 = new Mat4(1, 2, 3, NaN, 4, 5, 6, Infinity, 7, 8, 9, -Infinity, NaN, NaN, Infinity, NaN);
    same(m4.transformDirection({ x: 1, y: 1, z: 1 }).toArray(), [6, 15, 24]);
    // a non-affine last row is not read or validated
    same(new Mat3(1, 0, 0, 0, 1, 0, 5, 6, 7).transformDirection({ x: 2, y: 3 }).toArray(), [2, 3]);
    // direction with non-finite input still follows ordinary arithmetic
    same(Mat3.identity.transformDirection({ x: Infinity, y: 1 }).toArray(), [Infinity, NaN]);
});

test('higher-dimensional input is accepted and extra components are not read', () => {
    const trap = (extra) => ({ x: 1, y: 2, ...extra });
    const noRead = { get z() { throw new Error('z must not be read'); }, get w() { throw new Error('w must not be read'); } };
    const p2 = Object.create(null, {
        x: { value: 1, enumerable: true }, y: { value: 2, enumerable: true },
        z: Object.getOwnPropertyDescriptor(noRead, 'z'), w: Object.getOwnPropertyDescriptor(noRead, 'w'),
    });
    same(Mat3.identity.transformPoint(p2).toArray(), [1, 2]);
    same(Mat3.identity.transformDirection(p2).toArray(), [1, 2]);
    const p3 = Object.create(null, {
        x: { value: 1, enumerable: true }, y: { value: 2, enumerable: true }, z: { value: 3, enumerable: true },
        w: Object.getOwnPropertyDescriptor(noRead, 'w'),
    });
    same(Mat4.identity.transformPoint(p3).toArray(), [1, 2, 3]);
    same(Mat4.identity.transformDirection(p3).toArray(), [1, 2, 3]);
    same(Mat3.identity.transformPoint(new Vec3(1, 2, 3)).toArray(), [1, 2]);
    same(Mat4.identity.transformDirection(new IntVec3(1, 2, 3)).toArray(), [1, 2, 3]);
    same(Mat3.identity.transformPoint(new IntVec2(4, 5)).toArray(), [4, 5]);
    assert.deepEqual(trap({}), { x: 1, y: 2 });
});

// ---- property checks against the reference ----

for (const { name, Mat, n, d } of cases) {
    test(`${name} seeded property checks`, () => {
        const random = rng(0x02B2 + n);
        for (let iteration = 0; iteration < 200; iteration++) {
            const flat = sample(random, n * n);
            const p = sample(random, d);
            const dir = sample(random, d);
            const m = make(Mat, flat);
            // projective points: keep wh away from zero
            const wh = dotRow(rowsOf(flat, n)[n - 1], [...p, 1]);
            if (Math.abs(wh) > 0.5) {
                same(comps(m.transformPoint(like(p)), d), refPoint(flat, n, p), 'point');
                same(comps(Mat.transformPoint(m, like(p)), d), refPoint(flat, n, p), 'static point');
            }
            same(comps(m.transformDirection(like(dir)), d), refDirection(flat, n, dir), 'direction');
            same(comps(Mat.transformDirection(m, like(dir)), d), refDirection(flat, n, dir), 'static direction');

            // affine structure
            const linearA = sample(random, d * d), tA = sample(random, d);
            const linearB = sample(random, d * d), tB = sample(random, d);
            const A = affine(linearA, tA), B = affine(linearB, tB);
            const mA = make(Mat, A), mB = make(Mat, B), mAB = make(Mat, refMatMul(A, B, n));
            // transformPoint(p) = L p + t
            const lp = rowsOf(linearA, d).map((row, i) => dotRow(row, p) + tA[i]);
            close(comps(mA.transformPoint(like(p)), d), lp, 1e-12, 'L p + t');
            // composition order for points and directions: (A·B) applied equals A applied after B
            close(comps(mAB.transformPoint(like(p)), d), comps(mA.transformPoint(mB.transformPoint(like(p))), d), 1e-9, 'point composition');
            close(comps(mAB.transformDirection(like(dir)), d), comps(mA.transformDirection(mB.transformDirection(like(dir))), d), 1e-9, 'direction composition');
            // transformPoint(p + e) - transformPoint(p) ≈ transformDirection(e)
            const pe = p.map((v, i) => v + dir[i]);
            const delta = comps(mA.transformPoint(like(pe)), d).map((v, i) => v - comps(mA.transformPoint(like(p)), d)[i]);
            close(delta, comps(mA.transformDirection(like(dir)), d), 1e-9, 'point difference');
        }
    });

    test(`${name} does not modify inputs and returns independent objects`, () => {
        const flat = Array.from({ length: n * n }, (_, i) => i + 1);
        flat[n * n - 1] = 2;
        const m = make(Mat, flat);
        const input = like(Array.from({ length: d }, (_, i) => i + 1));
        const snapshot = { ...input };
        for (const call of [
            () => m.transformPoint(input), () => Mat.transformPoint(m, input),
            () => m.transformDirection(input), () => Mat.transformDirection(m, input),
        ]) {
            const first = call();
            assert.deepEqual([...m], flat);
            assert.deepEqual(input, snapshot);
            assert.notEqual(first, input);
            const before = first.toArray();
            input.x = 99; // later input mutation does not affect the earlier result
            same(first.toArray(), before);
            input.x = snapshot.x;
            const second = call();
            assert.notEqual(first, second);
            first.x = -1; // result mutation does not affect the input or the matrix
            assert.deepEqual(input, snapshot);
            assert.deepEqual([...m], flat);
            same(second.toArray(), before);
        }
        // identity still returns a new object, never the input
        const id = Mat.identity;
        const v = new (cases.find(c => c.Mat === Mat).Vec)(...Array.from({ length: d }, (_, i) => i + 1));
        assert.notEqual(id.transformPoint(v), v);
        assert.notEqual(id.transformDirection(v), v);
    });

    test(`${name} reads each required component exactly once`, () => {
        const reads = { x: 0, y: 0, z: 0 };
        const input = {};
        keys.slice(0, d).forEach((key, i) => Object.defineProperty(input, key, { get() { reads[key]++; return i + 1; } }));
        const flat = Array.from({ length: n * n }, (_, i) => i + 1);
        const m = make(Mat, flat);
        for (const method of ['transformPoint', 'transformDirection']) {
            keys.forEach(k => { reads[k] = 0; });
            m[method](input);
            keys.slice(0, d).forEach(k => assert.equal(reads[k], 1, `${method} reads ${k} once`));
            keys.forEach(k => { reads[k] = 0; });
            Mat[method](m, input);
            keys.slice(0, d).forEach(k => assert.equal(reads[k], 1, `static ${method} reads ${k} once`));
        }
    });
}

test('existing multiplyVector and mul are unchanged', () => {
    same(new Mat3(1, 2, 3, 4, 5, 6, 7, 8, 9).multiplyVector({ x: 1, y: 1, z: 1 }).toArray(), [6, 15, 24]);
    same(new Mat4(...Array.from({ length: 16 }, (_, i) => i + 1)).multiplyVector({ x: 1, y: 0, z: 0, w: 1 }).toArray(), [5, 13, 21, 29]);
    assert.deepEqual([...Mat3.mul(Mat3.identity, Mat3.identity)], [...Mat3.identity]);
});
