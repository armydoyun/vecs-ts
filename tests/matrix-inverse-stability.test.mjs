import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3 } from '../dist/vec.js';

// EXPANSION-02C: Mat2/Mat3 inverses use the Mat4 policy (partial-pivot Gauss–Jordan, finiteness checks,
// two-sided residual check). The references below are independent of the product code: exact integer/rational
// arithmetic with BigInt fractions, and analytic diagonal inverses.

const SINGULAR = 'This matrix is singular and cannot be inversed.';
const dims = [['Mat2', Mat2, 2], ['Mat3', Mat3, 3]];

const bits = new Float64Array(1);
const words = new Uint32Array(bits.buffer);
const bitsOf = value => { bits[0] = value; return `${words[1].toString(16)}:${words[0].toString(16)}`; };
const bitList = matrix => [...matrix].map(bitsOf);
const make = (Matrix, rows) => new Matrix(...rows.flat());
const square = (n, entry) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => entry(i, j)));
const diagonal = (n, scale) => square(n, (i, j) => i === j ? scale : 0);
const identity = n => diagonal(n, 1);

// Exact rational Gauss–Jordan over BigInt fractions for small integer matrices.
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const frac = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const fmul = ([a, b], [c, d]) => frac(a * c, b * d);
const fsub = ([a, b], [c, d]) => frac(a * d - c * b, b * d);
const fdiv = ([a, b], [c, d]) => frac(a * d, b * c);
function exactInverse(rows) {
    const n = rows.length;
    const m = rows.map((row, i) => [...row.map(v => frac(BigInt(v))), ...identity(n)[i].map(v => frac(BigInt(v)))]);
    for (let c = 0; c < n; c++) {
        const p = m.findIndex((row, i) => i >= c && row[c][0] !== 0n);
        if (p < 0) return null;
        [m[c], m[p]] = [m[p], m[c]];
        const pivot = m[c][c];
        m[c] = m[c].map(v => fdiv(v, pivot));
        for (let i = 0; i < n; i++) {
            if (i === c || m[i][c][0] === 0n) continue;
            const f = m[i][c];
            m[i] = m[i].map((v, k) => fsub(v, fmul(f, m[c][k])));
        }
    }
    return m.map(row => row.slice(n).map(([a, b]) => Number(a) / Number(b)));
}

const maxAbsResidual = (a, x, n) => {
    let r = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let l = 0, rr = 0;
        for (let k = 0; k < n; k++) { l += a[i][k] * x[k][j]; rr += x[i][k] * a[k][j]; }
        const e = i === j ? 1 : 0;
        r = Math.max(r, Math.abs(l - e), Math.abs(rr - e));
    }
    return r;
};
const rowsOf = (matrix, n) => { const e = [...matrix]; return square(n, (i, j) => e[i * n + j]); };

function relNear(actual, expected, label, tolerance = 1e-12) {
    assert.equal(actual.length, expected.length, label);
    actual.forEach((value, k) => {
        const target = expected[k];
        assert.ok(Number.isFinite(value), `${label} [${k}] finite: ${value}`);
        if (target === 0) assert.ok(value === 0, `${label} [${k}] zero`);
        else {
            assert.notEqual(value, 0, `${label} [${k}] nonzero`);
            assert.ok(Math.abs(value - target) <= tolerance * Math.abs(target), `${label} [${k}]: ${value} vs ${target}`);
        }
    });
}

// Both call forms must agree: same result bits, or the same error class/message.
function outcome(fn) {
    try { return { value: bitList(fn()) }; } catch (error) { return { error: `${error.constructor.name}:${error.message}` }; }
}
function bothForms(Matrix, entries) {
    const viaGetter = outcome(() => new Matrix(...entries).inversed);
    const viaInvert = outcome(() => new Matrix(...entries).invert());
    assert.deepEqual(viaInvert, viaGetter, `invert and inversed agree for [${entries}]`);
    return viaGetter;
}

// Failing 2×2 blocks (placed top-left; Mat3 gets a final diagonal entry of 1). Candidate residuals before the check:
// block 1: A·X = I exactly but |X·A − I| = 0.25; block 2: |A·X − I| = 1.9073486328125e-6 and X·A = I;
// block 3: the first pivot normalisation overflows although the true inverse is finite.
const failingBlocks = [
    ['AX passes, XA residual 0.25', [-7, -7, -21 + 2 ** -46, -21], 'only the X·A check rejects it'],
    ['XA passes, AX residual 1.9073486328125e-6', [-7, -7, -21, -21 + 2 ** -28], 'only the A·X check rejects it'],
    ['overflow during pivot normalisation', [1e-300, 1e300, 1e-300, -1e300], 'finite true inverse, policy rejects'],
];
const embed = (n, block) => n === 2 ? [[block[0], block[1]], [block[2], block[3]]]
    : [[block[0], block[1], 0], [block[2], block[3], 0], [0, 0, 1]];

for (const [name, Matrix, n] of dims) {
    const fill = (...vals) => vals;
    const lin = rows => rows.flat();

    test(`${name}: scalar(1e-200) and scalar(1e200) have finite analytic inverses`, () => {
        for (const [scale, inv] of [[1e-200, 1e200], [1e200, 1e-200]]) {
            for (const result of [Matrix.scalar(scale).inversed, Matrix.scalar(scale).invert()]) {
                relNear([...result], diagonal(n, inv).flat(), `${name} scalar(${scale})`);
            }
        }
    });

    test(`${name}: non-finite input throws RangeError at every position, both forms, receiver untouched`, () => {
        for (const bad of [NaN, Infinity, -Infinity]) {
            for (let position = 0; position < n * n; position++) {
                const entries = lin(identity(n)).slice();
                entries[position] = bad;
                const matrix = new Matrix(...entries);
                const before = bitList(matrix);
                assert.throws(() => matrix.inversed, RangeError);
                assert.deepEqual(bitList(matrix), before);
                assert.throws(() => matrix.invert(), RangeError);
                assert.deepEqual(bitList(matrix), before);
            }
        }
        for (const bad of [NaN, Infinity, -Infinity]) {
            assert.throws(() => Matrix.scalar(bad).inversed, RangeError);
            assert.throws(() => Matrix.scalar(bad).invert(), RangeError);
        }
    });

    test(`${name}: Number.MIN_VALUE scale (unrepresentable inverse) throws RangeError, receiver untouched`, () => {
        const matrix = Matrix.scalar(Number.MIN_VALUE);
        const before = bitList(matrix);
        assert.throws(() => matrix.inversed, RangeError);
        assert.throws(() => matrix.invert(), RangeError);
        assert.deepEqual(bitList(matrix), before);
    });

    test(`${name}: both call forms give identical results or errors over mixed samples`, () => {
        const samples = [
            lin(identity(n)), lin(diagonal(n, 1e-200)), lin(diagonal(n, 1e200)), lin(diagonal(n, 1e-105)),
            lin(square(n, () => 0)), lin(square(n, () => 1)), lin(square(n, (i, j) => (i + 1) * (j + 1))),
            lin(diagonal(n, Number.MIN_VALUE)), lin(square(n, (i, j) => i === j ? 1e-300 : 1e300)),
            lin(square(n, (i, j) => i === j ? 2 + i : 0.25 * (i - j))),
        ];
        for (const entries of samples) bothForms(Matrix, entries);
    });
}

test('Mat3.scalar(1e-105): inversed and invert both return the finite 1e105 I (F1)', () => {
    const matrix = Mat3.scalar(1e-105);
    assert.ok(matrix.determinant > 0 && 1 / matrix.determinant === Infinity, 'precondition: 1 / det overflows');
    for (const result of [matrix.inversed, Mat3.scalar(1e-105).invert()]) {
        relNear([...result], diagonal(3, 1e105).flat(), 'Mat3.scalar(1e-105)');
    }
    assert.deepEqual(bothForms(Mat3, diagonal(3, 1e-105).flat()).error, undefined);
});

for (const [name, Matrix, n] of dims) {
    test(`${name}: exact rational reference for integer matrices, rows swapped and tiny leading pivots`, () => {
        const cases = n === 2
            ? [[[2, 1], [5, 3]], [[0, 1], [1, 0]], [[0, 2], [3, 0]], [[1, 2], [3, 4]], [[-3, 7], [11, -2]]]
            : [[[1, 2, 3], [0, 1, 4], [5, 6, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
                [[2, -1, 0], [-1, 2, -1], [0, -1, 2]], [[0, 2, 1], [3, 0, 4], [5, 6, 0]]];
        for (const rows of cases) {
            const expected = exactInverse(rows);
            assert.ok(expected, 'reference requires a nonsingular sample');
            for (const result of [make(Matrix, rows).inversed, make(Matrix, rows).invert()]) {
                relNear([...result], expected.flat(), `${name} ${JSON.stringify(rows)}`, 1e-13);
                assert.ok(maxAbsResidual(rows, rowsOf(result, n), n) <= 1e-12);
            }
        }
    });

    test(`${name}: a tiny leading pivot is not rejected for being small`, () => {
        const rows = n === 2 ? [[1e-12, 1], [1, 1]] : [[1e-12, 1, 0], [1, 1, 0], [0, 0, 1]];
        const result = make(Matrix, rows).inversed;
        // Check by residual against the original (independent of the inverse implementation).
        assert.ok(maxAbsResidual(rows, rowsOf(result, n), n) <= 1e-9);
        assert.ok([...result].every(Number.isFinite));
    });

    test(`${name}: exactly dependent matrices and the zero matrix throw the singular Error`, () => {
        const cases = n === 2
            ? [[[0, 0], [0, 0]], [[1, 2], [2, 4]], [[1, 1], [1, 1]], [[1, 0], [1, 0]], [[0, 1], [0, 1]]]
            : [[[0, 0, 0], [0, 0, 0], [0, 0, 0]], [[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 2, 3], [1, 2, 3], [0, 1, 0]], [[1, 0, 1], [0, 1, 1], [1, 1, 2]], [[1, 0, 0], [0, 0, 0], [0, 0, 1]]];
        // Rows that make an elimination pivot exactly zero get the singular Error. Dependent matrices such as
        // [[1,2,3],[4,5,6],[7,8,9]] leave a rounded nonzero pivot, so they are rejected by the residual check with a
        // RangeError instead (no epsilon pivot test exists). Either way the call must throw and never succeed.
        const roundedPivot = new Set(['[[1,2,3],[4,5,6],[7,8,9]]']);
        for (const rows of cases) {
            const matrix = make(Matrix, rows);
            const before = bitList(matrix);
            const expectedClass = roundedPivot.has(JSON.stringify(rows)) ? RangeError : Error;
            for (const call of [() => matrix.inversed, () => matrix.invert()]) {
                assert.throws(call, error => error.constructor === expectedClass
                    && (expectedClass === RangeError || error.message === SINGULAR), JSON.stringify(rows));
                assert.deepEqual(bitList(matrix), before);
            }
        }
        // The exact-zero pivot rule applies regardless of the sign of zero.
        const negative = make(Matrix, square(n, () => -0));
        assert.throws(() => negative.invert(), error => error.constructor === Error && error.message === SINGULAR);
    });

    test(`${name}: strongly different magnitudes keep the analytic diagonal inverse`, () => {
        const scales = n === 2 ? [1e-150, 1e150] : [1e-150, 1, 1e150];
        const matrix = make(Matrix, square(n, (i, j) => i === j ? scales[i] : 0));
        const expected = square(n, (i, j) => i === j ? 1 / scales[i] : 0).flat();
        relNear([...matrix.inversed], expected, `${name} mixed diagonal inversed`);
        relNear([...matrix.invert()], expected, `${name} mixed diagonal invert`);
    });

    test(`${name}: a well-conditioned neighbour of the failing inputs still inverts`, () => {
        const rows = embed(n, [-7, -7, -21, -21 + 2 ** -20]);
        for (const result of [make(Matrix, rows).inversed, make(Matrix, rows).invert()]) {
            assert.ok(maxAbsResidual(rows, rowsOf(result, n), n) <= 1e-6);
        }
    });

    for (const [label, block, reason] of failingBlocks) {
        test(`${name}: ${label} throws RangeError from both forms on the same receiver (${reason})`, () => {
            const rows = embed(n, block);
            const matrix = make(Matrix, rows);
            const before = bitList(matrix);
            for (let attempt = 0; attempt < 2; attempt++) {
                assert.throws(() => matrix.inversed, RangeError);
                assert.deepEqual(bitList(matrix), before, 'after inversed failure');
                assert.throws(() => matrix.invert(), RangeError);
                assert.deepEqual(bitList(matrix), before, 'after invert failure');
            }
            // The receiver is still usable: valid entries written into it invert normally.
            matrix.set(0, 0, 2); matrix.set(0, 1, 0); matrix.set(1, 0, 0); matrix.set(1, 1, 4);
            const expected = identity(n);
            expected[0][0] = 0.5; expected[1][1] = 0.25;
            relNear([...matrix.inversed], expected.flat(), `${name} inversed after failure`);
            relNear([...matrix.invert()], expected.flat(), `${name} invert after failure`);
        });
    }

    test(`${name}: failed calls leave the receiver bit-identical and later calls still work`, () => {
        const matrix = make(Matrix, identity(n));
        matrix.set(0, 0, 3);
        for (const bad of [NaN, Infinity, 0]) {
            const before = bitList(matrix);
            const saved = matrix.get(n - 1, n - 1);
            matrix.set(n - 1, n - 1, bad);
            const broken = bitList(matrix);
            assert.throws(() => matrix.invert());
            assert.throws(() => matrix.inversed);
            assert.deepEqual(bitList(matrix), broken);
            matrix.set(n - 1, n - 1, saved);
            assert.deepEqual(bitList(matrix), before);
            const expected = identity(n);
            expected[0][0] = 1 / 3;
            relNear([...matrix.inversed], expected.flat(), `${name} after failure`);
        }
        relNear([...matrix.invert()], square(n, (i, j) => i === j ? (i === 0 ? 1 / 3 : 1) : 0).flat(), `${name} invert after failures`);
    });

    test(`${name}: invert returns the receiver, inversed returns an independent object`, () => {
        const matrix = make(Matrix, square(n, (i, j) => i === j ? 2 + i : 0.5));
        const original = bitList(matrix);
        const copy = matrix.inversed;
        assert.notEqual(copy, matrix);
        assert.deepEqual(bitList(matrix), original);
        const copyBits = bitList(copy);
        copy.set(0, 0, 99);
        assert.deepEqual(bitList(matrix), original);
        assert.notEqual(matrix.inversed, matrix.inversed);
        assert.deepEqual(bitList(matrix.inversed), copyBits);
        assert.equal(matrix.invert(), matrix);
        assert.deepEqual(bitList(matrix), copyBits);
    });

    test(`${name}: the inverse does not depend on determinant, adjugate, cofactor or minor overrides`, () => {
        class Hostile extends Matrix {
            get determinant() { throw new Error('determinant read'); }
            get adjugate() { throw new Error('adjugate read'); }
            get cofactorMatrix() { throw new Error('cofactorMatrix read'); }
            getMinor() { throw new Error('getMinor called'); }
            getCofactor() { throw new Error('getCofactor called'); }
            get(...args) { throw new Error('get called'); }
        }
        const entries = square(n, (i, j) => i === j ? 2 + i : 0.5).flat();
        const reference = bitList(new Matrix(...entries).inversed);
        assert.deepEqual(bitList(new Hostile(...entries).inversed), reference);
        assert.deepEqual(bitList(new Hostile(...entries).invert()), reference);
    });
}
