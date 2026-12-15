import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4, Vec2, Vec3, Vec4, IntVec3 } from '../dist/vec.js';

// EXPANSION-02B1: MatN.multiplyVector(matrix, vector) and matrix.multiplyVector(vector) compute M·v with
// row-major storage and column-vector application. Expected values come from the nested-array reference
// below or from hand-written constants, never from the product's mul/dot.

const keys = ['x', 'y', 'z', 'w'];
const cases = [
    { name: 'Mat2', Mat: Mat2, Vec: Vec2, n: 2 },
    { name: 'Mat3', Mat: Mat3, Vec: Vec3, n: 3 },
    { name: 'Mat4', Mat: Mat4, Vec: Vec4, n: 4 },
];

// ---- independent reference ----

/** Row-major flat entries → nested rows. */
const rowsOf = (flat, n) => Array.from({ length: n }, (_, i) => flat.slice(i * n, i * n + n));
/**
 * Σ_j rows[i][j]·v[j], summed left to right starting from the first term (not from 0, so that a
 * signed zero result is not turned into +0 by an extra `0 +`). IEEE-754 operations are deterministic,
 * so this order gives bit-identical results for the documented formula.
 */
const reference = (rows, v) => rows.map(row => row.slice(1).reduce((sum, m, j) => sum + m * v[j + 1], row[0] * v[0]));
const like = (components) => Object.fromEntries(components.map((value, k) => [keys[k], value]));
const componentsOf = (vec, n) => keys.slice(0, n).map(key => vec[key]);
const make = (Mat, flat) => new Mat(...flat);

/** Exact comparison that treats NaN as equal to NaN and distinguishes +0 from -0. */
function same(actual, expected, message) {
    assert.equal(actual.length, expected.length, message);
    actual.forEach((value, k) => assert.ok(Object.is(value, expected[k]),
        `${message ?? ''} component ${k}: ${value} !== ${expected[k]}`));
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Asymmetric fixed examples with hand-computed results. Every row and column differs, so applying the
// transpose (row-vector convention v·M) or reading columns instead of rows gives a different answer.
const fixed = {
    Mat2: {
        entries: [1, 2,
                  3, 4],
        vector: [5, 7],
        expected: [1 * 5 + 2 * 7, 3 * 5 + 4 * 7], // [19, 43]
        transposed: [1 * 5 + 3 * 7, 2 * 5 + 4 * 7], // [26, 38], what v·M would give
    },
    Mat3: {
        entries: [1, 2, 3,
                  0, 1, 4,
                  5, 6, 0],
        vector: [2, -1, 3],
        expected: [2 - 2 + 9, 0 - 1 + 12, 10 - 6 + 0], // [9, 11, 4]
        transposed: [2 + 0 + 15, 4 - 1 + 18, 6 - 4 + 0], // [17, 21, 2]
    },
    Mat4: {
        entries: [ 1,  2,  3,  4,
                   5,  6,  7,  8,
                   9, 10, 11, 12,
                  13, 14, 15, 16],
        vector: [1, -2, 3, -4],
        expected: [1 - 4 + 9 - 16, 5 - 12 + 21 - 32, 9 - 20 + 33 - 48, 13 - 28 + 45 - 64], // [-10, -18, -26, -34]
        transposed: [1 - 10 + 27 - 52, 2 - 12 + 30 - 56, 3 - 14 + 33 - 60, 4 - 16 + 36 - 64], // [-34, -36, -38, -40]
    },
};

for (const { name, Mat, Vec, n } of cases) {
    const both = (matrix, vector) => {
        const fromStatic = Mat.multiplyVector(matrix, vector);
        const fromInstance = matrix.multiplyVector(vector);
        assert.ok(fromStatic instanceof Vec, `${name}.multiplyVector returns a ${Vec.name}`);
        assert.ok(fromInstance instanceof Vec, `${name}#multiplyVector returns a ${Vec.name}`);
        same(fromStatic.toArray(), fromInstance.toArray(), `${name} static and instance agree`);
        return fromStatic.toArray();
    };
    const identity = Array.from({ length: n * n }, (_, k) => (k % (n + 1) === 0 ? 1 : 0));

    test(`${name}.multiplyVector: the API exists as a static and an instance method`, () => {
        assert.equal(typeof Mat.multiplyVector, 'function');
        assert.equal(typeof Mat.prototype.multiplyVector, 'function');
        assert.equal(Mat.multiplyVector.length, 2);
        assert.equal(Mat.prototype.multiplyVector.length, 1);
    });

    test(`${name}.multiplyVector: identity returns the input components`, () => {
        const v = [3.5, -2, 7, 0.25].slice(0, n);
        same(both(Mat.identity, like(v)), v);
        same(both(make(Mat, identity), new Vec(...v)), v);
    });

    test(`${name}.multiplyVector: the zero matrix gives the zero vector`, () => {
        same(both(Mat.zero, like([1, -2, 3, -4].slice(0, n))), Array(n).fill(0));
    });

    test(`${name}.multiplyVector: asymmetric fixed example applies rows to a column vector (Mv)`, () => {
        const { entries, vector, expected, transposed } = fixed[name];
        same(reference(rowsOf(entries, n), vector), expected, 'the reference agrees with the hand values');
        const actual = both(make(Mat, entries), like(vector));
        same(actual, expected);
        assert.notDeepEqual(actual, transposed, 'not the row-vector (transposed) convention');
        // The transposed matrix must give the transposed answer.
        same(both(make(Mat, entries).transposed, like(vector)), transposed);
    });

    test(`${name}.multiplyVector: the zero vector maps to the zero vector`, () => {
        const { entries } = fixed[name];
        same(both(make(Mat, entries), like(Array(n).fill(0))), Array(n).fill(0));
    });

    test(`${name}.multiplyVector: each unit axis selects the matching matrix column`, () => {
        const { entries } = fixed[name];
        const rows = rowsOf(entries, n);
        for (let axis = 0; axis < n; axis++) {
            const unit = Array.from({ length: n }, (_, k) => (k === axis ? 1 : 0));
            const column = rows.map(row => row[axis]);
            same(both(make(Mat, entries), like(unit)), column, `axis ${keys[axis]}`);
        }
    });

    test(`${name}.multiplyVector: seeded random samples match the nested-array reference exactly`, () => {
        const random = mulberry32(0x02b1 + n);
        const value = () => (random() * 2 - 1) * 1000;
        for (let sample = 0; sample < 64; sample++) {
            const entries = Array.from({ length: n * n }, value);
            const vector = Array.from({ length: n }, value);
            same(both(make(Mat, entries), like(vector)), reference(rowsOf(entries, n), vector), `sample ${sample}`);
            same(both(make(Mat, entries), new Vec(...vector)), reference(rowsOf(entries, n), vector), `sample ${sample} (Vec)`);
        }
    });

    test(`${name}.multiplyVector: the matrix and the input vector are not modified`, () => {
        const { entries, vector, expected } = fixed[name];
        const matrix = make(Mat, entries);
        const plain = like(vector);
        const instance = new Vec(...vector);
        same(both(matrix, plain), expected);
        same(both(matrix, instance), expected);
        same([...matrix], entries, 'matrix entries');
        assert.deepEqual(plain, like(vector), 'plain input object');
        same(instance.toArray(), vector, 'Vec input');
        // Repeated application gives the same result: the receiver is not mutated like `mul`.
        same(matrix.multiplyVector(plain).toArray(), expected);
        same(Mat.multiplyVector(matrix, plain).toArray(), expected);
    });

    test(`${name}.multiplyVector: the result is a new, independent object`, () => {
        const { entries, vector, expected } = fixed[name];
        const matrix = make(Mat, entries);
        const input = new Vec(...vector);
        const fromStatic = Mat.multiplyVector(matrix, input);
        const fromInstance = matrix.multiplyVector(input);
        assert.notEqual(fromStatic, input);
        assert.notEqual(fromInstance, input);
        assert.notEqual(fromStatic, fromInstance);
        same(both(Mat.identity, input), vector);
        assert.notEqual(Mat.identity.multiplyVector(input), input, 'identity still returns a new vector');

        fromStatic.x = 1000;
        fromInstance.y = -1000;
        same(input.toArray(), vector, 'input unaffected by result writes');
        same([...matrix], entries, 'matrix unaffected by result writes');
        same(matrix.multiplyVector(input).toArray(), expected);
        // Writing the input afterwards does not change an earlier result.
        const result = matrix.multiplyVector(input);
        input.x = 12345;
        same(result.toArray(), expected);
    });

    test(`${name}.multiplyVector: structural input reads only the required components`, () => {
        const { entries, vector, expected } = fixed[name];
        const matrix = make(Mat, entries);
        // Extra higher components are ignored, not mixed into the product.
        const wide = { ...like(vector), z: 99, w: 99, [keys[n] ?? 'extra']: 99 };
        for (let k = 0; k < n; k++) wide[keys[k]] = vector[k];
        same(both(matrix, wide), expected);
        if (n === 3) {
            same(both(matrix, new Vec4(...vector, 99)), expected, 'a Vec4 is read as x, y, z');
            same(both(matrix, new IntVec3(...vector)), expected, 'an IntVec3 is a valid Vec3Like');
        }
        if (n === 2) {
            same(both(matrix, new Vec3(...vector, 99)), expected, 'a Vec3 is read as x, y');
        }
        // A getter-backed input is read; each required component exactly once.
        const reads = Object.fromEntries(keys.slice(0, n).map(key => [key, 0]));
        const counted = {};
        for (const [k, key] of keys.slice(0, n).entries()) {
            Object.defineProperty(counted, key, { get: () => { reads[key]++; return vector[k]; } });
        }
        same(matrix.multiplyVector(counted).toArray(), expected);
        assert.deepEqual(reads, Object.fromEntries(keys.slice(0, n).map(key => [key, 1])));
    });

    test(`${name}.multiplyVector: NaN and Infinity propagate by JavaScript arithmetic`, () => {
        const { entries, vector } = fixed[name];
        // NaN in one matrix row affects only that row's component.
        const withNaN = [...entries];
        withNaN[n] = NaN; // first entry of row 1
        const nanResult = both(make(Mat, withNaN), like(vector));
        same(nanResult, reference(rowsOf(withNaN, n), vector));
        assert.ok(Number.isNaN(nanResult[1]));
        assert.ok(nanResult.every((value, k) => k === 1 || Number.isFinite(value)));

        // NaN in a vector component reaches every row, even through a zero coefficient (0·NaN = NaN).
        const nanVector = [...vector];
        nanVector[0] = NaN;
        const nanVectorResult = both(Mat.identity, like(nanVector));
        assert.ok(nanVectorResult.every(Number.isNaN), 'identity·(NaN, …) is NaN everywhere because 0·NaN is NaN');

        // Infinity: positive coefficient keeps the sign, negative flips it, zero coefficient gives NaN.
        const infVector = Array(n).fill(1);
        infVector[0] = Infinity;
        const infEntries = Array(n * n).fill(1);
        infEntries[0] = 2;     // row 0: 2·∞ + … = +∞
        infEntries[n] = -3;    // row 1: −3·∞ + … = −∞
        if (n > 2) infEntries[2 * n] = 0; // row 2: 0·∞ = NaN
        const infResult = both(make(Mat, infEntries), like(infVector));
        same(infResult, reference(rowsOf(infEntries, n), infVector));
        assert.equal(infResult[0], Infinity);
        assert.equal(infResult[1], -Infinity);
        if (n > 2) assert.ok(Number.isNaN(infResult[2]));

        // ∞ − ∞ within one row gives NaN.
        const cancelling = Array(n * n).fill(0);
        cancelling[0] = Infinity;
        cancelling[1] = -Infinity;
        same(both(make(Mat, cancelling), like(Array(n).fill(1))), [NaN, ...Array(n - 1).fill(0)]);
    });

    test(`${name}.multiplyVector: overflow, underflow and signed zero follow IEEE-754`, () => {
        const max = Number.MAX_VALUE;
        // A finite product that overflows becomes Infinity, without an exception.
        same(both(Mat.scalar(1e300), like(Array(n).fill(1e10))), Array(n).fill(Infinity));
        // A sum of finite terms that overflows also becomes Infinity; opposite overflows cancel to NaN.
        const sumOverflow = Array(n * n).fill(0);
        sumOverflow[0] = max;
        sumOverflow[1] = max;
        sumOverflow[n] = max;
        sumOverflow[n + 1] = -max;
        const overflowVector = Array(n).fill(1);
        same(both(make(Mat, sumOverflow), like(overflowVector)), reference(rowsOf(sumOverflow, n), overflowVector));
        assert.equal(Mat.multiplyVector(make(Mat, sumOverflow), like(overflowVector)).x, Infinity);
        assert.equal(Mat.multiplyVector(make(Mat, sumOverflow), like(overflowVector)).y, 0, 'MAX − MAX is exactly 0');
        const opposite = Array(n * n).fill(0);
        opposite[0] = max;
        opposite[1] = -max;
        same(both(make(Mat, opposite), like([2, 2, 0, 0].slice(0, n))), [NaN, ...Array(n - 1).fill(0)],
            'MAX·2 − MAX·2 is ∞ − ∞ = NaN');
        // Underflow goes to zero (or a subnormal) rather than raising.
        same(both(Mat.scalar(1e-200), like(Array(n).fill(1e-200))), Array(n).fill(0));
        same(both(Mat.scalar(1e-160), like(Array(n).fill(1e-160))), Array(n).fill(1e-160 * 1e-160));
        assert.ok(1e-160 * 1e-160 > 0 && 1e-160 * 1e-160 < Number.MIN_VALUE * 2 ** 52, 'a subnormal result');
        // Signed zero: −0 + 0 = +0, −0 + −0 = −0.
        const negativeZeros = Array(n).fill(-0);
        same(both(Mat.identity, like(negativeZeros)), Array(n).fill(-0));
        same(both(Mat.identity, like([-0, ...Array(n - 1).fill(0)])), Array(n).fill(0),
            'identity·(−0, 0, …): x is −0 + 0 = +0 by IEEE-754 addition');
    });
}

test('multiplyVector does not change the matrix-matrix mul API', () => {
    // mul still multiplies matrices and still mutates its receiver; multiplyVector is separate.
    const a = new Mat2(1, 2, 3, 4);
    const b = new Mat2(0, 1, 1, 0);
    same([...Mat2.mul(a, b)], [2, 1, 4, 3]);
    assert.equal(a.mul(b), a);
    same([...a], [2, 1, 4, 3]);
    for (const Mat of [Mat2, Mat3, Mat4]) {
        assert.equal(Mat.mul.length, 2);
        assert.equal(Mat.prototype.mul.length, 1);
        assert.equal(Mat.prototype.mulVec, undefined, 'no mulVec alias');
        assert.equal(Mat.mulVec, undefined, 'no static mulVec alias');
    }
    for (const Vec of [Vec2, Vec3, Vec4]) {
        assert.equal(Vec.prototype.applyMatrix, undefined, 'no applyMatrix on vectors');
    }
});

test('multiplyVector is consistent with matrix composition (A·B)·v = A·(B·v)', () => {
    // Uses the reference for both sides, so it checks the column-vector convention of mul against multiplyVector.
    const a = [2, -1, 0, 3, 1, 4, -2, 0, 5];
    const b = [0, 1, 2, -3, 0, 1, 4, 2, -1];
    const v = { x: 1, y: -2, z: 3 };
    const left = Mat3.mul(new Mat3(...a), new Mat3(...b)).multiplyVector(v);
    const right = new Mat3(...a).multiplyVector(new Mat3(...b).multiplyVector(v));
    same(left.toArray(), right.toArray(), 'small integers are exact in both orders');
    same(right.toArray(), reference(rowsOf(a, 3), reference(rowsOf(b, 3), [1, -2, 3])));
});
