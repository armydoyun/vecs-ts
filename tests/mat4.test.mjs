import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Mat4 as RootMat4 } from '../dist/vec.js';
import { Mat4 as BarrelMat4 } from '../dist/mat.js';
import Mat4 from '../dist/mat4.js';

const seed = 0x02a4a7;
const sampleCount = 24;
const range = [0, 1, 2, 3];
const seq = Array.from({ length: 16 }, (_, k) => k + 1);
const rowsOf = flat => range.map(i => flat.slice(i * 4, i * 4 + 4));
const make = rows => new Mat4(...rows.flat());
const entries = matrix => [...matrix];
const grid = entry => range.map(i => range.map(j => entry(i, j)));
const diagonalRows = (...d) => grid((i, j) => i === j ? d[i] : 0);
const nonFinite = [NaN, Infinity, -Infinity];

// ---- independent references (none of them mirrors the product algorithms) ----

const dot = (a, b) => a.reduce((sum, value, k) => sum + value * b[k], 0);
const transposeRows = rows => grid((i, j) => rows[j][i]);
const multiplyRows = (a, b) => {
    const columns = transposeRows(b);
    return a.map(row => columns.map(column => dot(row, column)));
};
const apply = (rows, vector) => rows.map(row => dot(row, vector));

function permutations(items) {
    if (items.length <= 1) return [items];
    return items.flatMap((item, index) =>
        permutations([...items.slice(0, index), ...items.slice(index + 1)]).map(rest => [item, ...rest]));
}
function parity(permutation) {
    let inversions = 0;
    for (let i = 0; i < permutation.length; i++) {
        for (let j = i + 1; j < permutation.length; j++) {
            if (permutation[i] > permutation[j]) inversions++;
        }
    }
    return inversions % 2 === 0 ? 1 : -1;
}
// Leibniz formula over all permutations of any square size.
function leibniz(rows) {
    return permutations(rows.map((_, i) => i)).reduce((sum, permutation) =>
        sum + parity(permutation) * permutation.reduce((product, column, row) => product * rows[row][column], 1), 0);
}
const submatrix = (rows, i, j) => rows.filter((_, r) => r !== i).map(row => row.filter((_, c) => c !== j));
const minorRef = (rows, i, j) => leibniz(submatrix(rows, i, j));
const cofactorRef = (rows, i, j) => (-1) ** (i + j) * minorRef(rows, i, j);
const adjugateRef = rows => grid((i, j) => cofactorRef(rows, j, i));
const inverseRef = rows => {
    const det = leibniz(rows);
    return adjugateRef(rows).map(row => row.map(value => value / det));
};

function lcg(initial = seed) {
    let state = initial;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
}
const integerRows = random => grid(() => Math.floor(random() * 9) - 4);
const realRows = random => grid(() => 8 * random() - 4);

// ---- tolerance helpers ----

const maxAbs = values => Math.max(...values.map(Math.abs));
/** Entry-wise |actual - expected| <= relative * |expected| + absolute. */
function close(actual, expected, relative, absolute, label) {
    assert.equal(actual.length, expected.length, label);
    for (const [index, value] of actual.entries()) {
        const target = expected[index];
        assert.ok(Number.isFinite(value) && Number.isFinite(target)
            && Math.abs(value - target) <= relative * Math.abs(target) + absolute, `${label} [${index}]: ${value} ≈ ${target}`);
    }
}
/** Error relative to the largest reference entry: the usual normwise measure for matrices. */
function closeNormwise(actual, expected, relative, label) {
    close(actual, expected, 0, relative * maxAbs(expected), label);
}
const same = (matrix, expected, label) => assert.deepEqual(entries(matrix).map(v => v + 0), expected.flat().map(v => v + 0), label);

// A well-conditioned invertible sample: determinant away from 0 and a moderate 1-norm condition number.
function wellConditioned(random) {
    for (;;) {
        const rows = realRows(random);
        const inverse = inverseRef(rows);
        const norm1 = r => Math.max(...range.map(j => r.reduce((sum, row) => sum + Math.abs(row[j]), 0)));
        if (Math.abs(leibniz(rows)) > 1 && norm1(rows) * norm1(inverse) < 100) return rows;
    }
}

const identityRows = diagonalRows(1, 1, 1, 1);
const sampleA = [[2, 0, 1, 3], [1, 4, 0, 2], [0, 1, 5, 1], [3, 0, 2, 6]]; // det 58
const sampleB = [[1, -2, 0, 4], [0, 3, 1, -1], [5, 0, -2, 2], [-3, 1, 4, 0]];
const rank2 = rowsOf(seq);

test('Mat4 is an independent class exported from every entry point', () => {
    assert.equal(RootMat4, Mat4);
    assert.equal(BarrelMat4, Mat4);
    assert.equal(Mat4.name, 'Mat4');
    assert.equal(Object.getPrototypeOf(Mat4.prototype), Object.prototype);
    assert.ok(!(new Mat4(...seq) instanceof Mat3) && !(new Mat4(...seq) instanceof Mat2));
    assert.equal(Object.prototype.toString.call(Mat4.identity), '[object Mat4]');
    assert.equal(Mat4.identity[Symbol.toStringTag], 'Mat4');
});

test('constructor, iterator and accessors use row-major storage', () => {
    const m = new Mat4(...seq);
    assert.deepEqual(entries(m), seq);
    for (const i of range) {
        for (const j of range) {
            assert.equal(m.get(i, j), i * 4 + j + 1, `get(${i}, ${j})`);
        }
        assert.deepEqual(m.getRow(i), seq.slice(i * 4, i * 4 + 4));
        assert.deepEqual(m.getColumn(i), range.map(r => r * 4 + i + 1));
    }
    assert.deepEqual([...m.getRows()], rowsOf(seq));
    assert.deepEqual([...m.getColumns()], transposeRows(rowsOf(seq)));
    assert.deepEqual(m.diagonal, [1, 6, 11, 16]);
    assert.deepEqual(m.antiDiagonal, [4, 7, 10, 13]);
    assert.equal(m.trace, 34);
    assert.deepEqual([...m], [...m], 'the iterator can be consumed repeatedly');
});

test('constructor stores float64 values and does not alias caller arrays', () => {
    const source = [...seq];
    const m = new Mat4(...source);
    source.fill(-1);
    assert.deepEqual(entries(m), seq);
    assert.equal(new Mat4(...seq.map(v => v + 0.1)).get(3, 3), 16.1);
    assert.ok(Object.is(new Mat4(-0, ...seq.slice(1)).get(0, 0), -0));
});

test('returned rows, columns, diagonals and iterator values are independent copies', () => {
    const m = new Mat4(...seq);
    for (const array of [m.getRow(1), m.getColumn(1), m.diagonal, m.antiDiagonal, ...m.getRows(), ...m.getColumns()]) {
        array.fill(99);
    }
    assert.deepEqual(entries(m), seq);
    m.getRow(0).push(7);
    assert.deepEqual(m.getRow(0), [1, 2, 3, 4]);
    assert.notEqual(m.getRow(0), m.getRow(0));
    assert.notEqual(m.diagonal, m.diagonal);
    const clone = m.clone;
    assert.notEqual(clone, m);
    clone.set(0, 0, 100);
    m.set(3, 3, -5);
    assert.equal(m.get(0, 0), 1);
    assert.equal(clone.get(3, 3), 16);
    assert.notEqual(m.clone, m.clone);
});

test('identity, zero, one and scalar are exact and never share storage', () => {
    same(Mat4.identity, identityRows);
    same(Mat4.zero, grid(() => 0));
    same(Mat4.one, grid(() => 1));
    same(Mat4.scalar(2.5), diagonalRows(2.5, 2.5, 2.5, 2.5));
    same(Mat4.scalar(-3), diagonalRows(-3, -3, -3, -3));
    for (const getter of ['identity', 'zero', 'one']) {
        const first = Mat4[getter];
        const snapshot = entries(first);
        first.set(1, 2, 42);
        assert.notEqual(Mat4[getter], first);
        assert.deepEqual(entries(Mat4[getter]), snapshot, getter);
    }
    const scaled = Mat4.scalar(7);
    scaled.set(0, 0, 0);
    assert.equal(Mat4.scalar(7).get(0, 0), 7);
    const mixed = [Mat4.identity, Mat4.zero, Mat4.one, Mat4.scalar(1)];
    mixed[0].addScalar(5);
    assert.deepEqual(entries(mixed[3]), entries(Mat4.identity));
});

const badIndices = [-1, 4, 5, 0.5, 1 / 4, -0.5, NaN, Infinity, -Infinity, '1', null, undefined, true, 1n, {}, [1]];

test('every valid coordinate is accepted, including -0', () => {
    const m = new Mat4(...seq);
    for (const i of [...range, -0]) {
        for (const j of [...range, -0]) {
            const k = (Object.is(i, -0) ? 0 : i) * 4 + (Object.is(j, -0) ? 0 : j) + 1;
            assert.equal(m.get(i, j), k);
            assert.equal(m.getMinor(i, j), m.getMinor(Math.abs(i), Math.abs(j)));
        }
    }
    assert.deepEqual(m.getRow(-0), [1, 2, 3, 4]);
    assert.deepEqual(m.getColumn(-0), [1, 5, 9, 13]);
    m.set(-0, -0, 50);
    assert.equal(m.get(0, 0), 50);
});

test('invalid indices throw RangeError independently on each axis and failed set writes nothing', () => {
    const m = new Mat4(...seq);
    for (const bad of badIndices) {
        const label = typeof bad === 'bigint' ? `${bad}n` : String(bad);
        assert.throws(() => m.get(bad, 0), RangeError, `get(${label}, 0)`);
        assert.throws(() => m.get(0, bad), RangeError, `get(0, ${label})`);
        assert.throws(() => m.set(bad, 0, 99), RangeError, `set(${label}, 0)`);
        assert.throws(() => m.set(0, bad, 99), RangeError, `set(0, ${label})`);
        assert.throws(() => m.set(bad, bad, 99), RangeError);
        assert.throws(() => m.getRow(bad), RangeError, `getRow(${label})`);
        assert.throws(() => m.getColumn(bad), RangeError, `getColumn(${label})`);
        assert.throws(() => m.getMinor(bad, 1), RangeError, `getMinor(${label}, 1)`);
        assert.throws(() => m.getMinor(1, bad), RangeError, `getMinor(1, ${label})`);
        assert.throws(() => m.getCofactor(bad, 1), RangeError, `getCofactor(${label}, 1)`);
        assert.throws(() => m.getCofactor(1, bad), RangeError, `getCofactor(1, ${label})`);
        assert.deepEqual(entries(m), seq, `unchanged after ${label}`);
    }
    // The old linear-index trap: (0, 4) must not read the next row and (1, -1) must not read the previous one.
    assert.throws(() => m.get(0, 4), RangeError);
    assert.throws(() => m.get(1, -1), RangeError);
    assert.throws(() => m.set(0, 4, 99), RangeError);
    assert.throws(() => m.get(), RangeError);
    assert.deepEqual(entries(m), seq);
});

test('binary operations match a reference, preserve their inputs and keep receiver/chaining semantics', () => {
    const random = lcg();
    for (let n = 0; n < sampleCount; n++) {
        const a = realRows(random);
        const b = realRows(random);
        const ma = make(a);
        const mb = make(b);
        const snapshotA = entries(ma);
        const snapshotB = entries(mb);
        const sum = Mat4.add(ma, mb);
        const difference = Mat4.sub(ma, mb);
        const product = Mat4.mul(ma, mb);
        assert.deepEqual(entries(ma), snapshotA);
        assert.deepEqual(entries(mb), snapshotB);
        assert.ok([sum, difference, product].every(r => r !== ma && r !== mb));
        assert.deepEqual(entries(sum), a.flat().map((v, k) => v + b.flat()[k]));
        assert.deepEqual(entries(difference), a.flat().map((v, k) => v - b.flat()[k]));
        close(entries(product), multiplyRows(a, b).flat(), 1e-13, 1e-13, 'product');
        const receiver = ma.clone;
        assert.equal(receiver.add(mb), receiver);
        assert.deepEqual(entries(receiver), entries(sum));
        assert.deepEqual(entries(mb), snapshotB);
        assert.equal(receiver.sub(mb), receiver);
        assert.deepEqual(entries(receiver), snapshotA.map((v, k) => v + snapshotB[k] - snapshotB[k]));
        const multiplied = ma.clone;
        assert.equal(multiplied.mul(mb), multiplied);
        assert.deepEqual(entries(multiplied), entries(product));
        assert.deepEqual(entries(mb), snapshotB);
    }
    const chained = Mat4.identity;
    assert.equal(chained.add(Mat4.one).sub(Mat4.identity).mulScalar(2).addScalar(1).subScalar(1).divScalar(2), chained);
    same(chained, grid(() => 1));
});

test('matrix products follow A·B with the right factor acting first on column vectors', () => {
    const a = make(sampleA);
    const b = make(sampleB);
    const ab = Mat4.mul(a, b);
    const ba = Mat4.mul(b, a);
    same(ab, multiplyRows(sampleA, sampleB));
    same(ba, multiplyRows(sampleB, sampleA));
    assert.notDeepEqual(entries(ab), entries(ba), 'the sample pair does not commute');
    for (const v of [[1, 0, 0, 0], [0, 1, 0, 0], [1, -2, 3, 4], [0.5, 2, -1, 7]]) {
        assert.deepEqual(apply(rowsOf(entries(ab)), v), apply(sampleA, apply(sampleB, v)), `(AB)v = A(Bv) for ${v}`);
    }
    // Associativity on exact integers.
    const c = make(rank2);
    same(Mat4.mul(Mat4.mul(a, b), c), multiplyRows(multiplyRows(sampleA, sampleB), rank2));
    same(Mat4.mul(a, Mat4.mul(b, c)), multiplyRows(multiplyRows(sampleA, sampleB), rank2));
    // Identity and zero.
    same(Mat4.mul(a, Mat4.identity), sampleA);
    same(Mat4.mul(Mat4.identity, a), sampleA);
    same(Mat4.mul(a, Mat4.zero), grid(() => 0));
    same(Mat4.mul(Mat4.zero, a), grid(() => 0));
    same(Mat4.add(a, Mat4.zero), sampleA);
    same(Mat4.sub(a, a), grid(() => 0));
    // Element (0, 3) of AB is row 0 of A times column 3 of B, so each factor really sits where expected.
    assert.equal(ab.get(0, 3), dot(sampleA[0], sampleB.map(row => row[3])));
});

test('A.mul(A) squares the original matrix and every aliasing form is safe', () => {
    for (const rows of [sampleA, sampleB, rank2, grid((i, j) => i * 3 - j * 2 + 1)]) {
        const expected = multiplyRows(rows, rows);
        const m = make(rows);
        assert.equal(m.mul(m), m);
        same(m, expected, 'in-place square');
        same(Mat4.mul(make(rows), make(rows)), expected);
        const shared = make(rows);
        same(Mat4.mul(shared, shared), expected, 'static square of one instance');
        assert.deepEqual(entries(shared), rows.flat(), 'the static square leaves its input alone');
        same(Mat4.add(shared, shared), rows.map(row => row.map(v => v * 2)));
        same(Mat4.sub(shared, shared), grid(() => 0));
        same(make(rows).add(make(rows)), rows.map(row => row.map(v => v * 2)));
        const doubled = make(rows);
        same(doubled.add(doubled), rows.map(row => row.map(v => v * 2)), 'A.add(A)');
        const cleared = make(rows);
        same(cleared.sub(cleared), grid(() => 0), 'A.sub(A)');
    }
    // Repeated products: the shared work buffer must not leak state between calls.
    const a = make(sampleA);
    const b = make(sampleB);
    const first = Mat4.mul(a, b);
    Mat4.mul(b, b);
    same(first, multiplyRows(sampleA, sampleB));
    same(Mat4.mul(a, b), multiplyRows(sampleA, sampleB));
});

test('scalar operations touch every entry and mutate only the receiver', () => {
    const random = lcg(seed + 1);
    for (let n = 0; n < sampleCount; n++) {
        const rows = realRows(random);
        const s = random() * 6 - 3 || 1;
        const flat = rows.flat();
        const m = make(rows);
        assert.equal(m.addScalar(s), m);
        assert.deepEqual(entries(m), flat.map(v => v + s));
        assert.equal(m.subScalar(s), m);
        assert.deepEqual(entries(m), flat.map(v => v + s - s));
        const scaled = make(rows);
        assert.equal(scaled.mulScalar(s), scaled);
        assert.deepEqual(entries(scaled), flat.map(v => v * s));
        const divided = make(rows);
        assert.equal(divided.divScalar(s), divided);
        assert.deepEqual(entries(divided), flat.map(v => v / s));
    }
    same(Mat4.zero.addScalar(3), grid(() => 3));
    same(Mat4.identity.mulScalar(0), grid(() => 0));
    same(new Mat4(...seq).divScalar(-2), rowsOf(seq.map(v => v / -2)));
});

test('divScalar(0) and divScalar(-0) throw Error and leave the matrix unchanged', () => {
    for (const zero of [0, -0]) {
        const m = new Mat4(...seq);
        assert.throws(() => m.divScalar(zero), error => error.constructor === Error && error.message === 'Division by zero');
        assert.deepEqual(entries(m), seq);
    }
    const m = new Mat4(...seq);
    assert.deepEqual(entries(m.divScalar(Infinity)), seq.map(() => 0));
    assert.ok(entries(new Mat4(...seq).divScalar(NaN)).every(Number.isNaN), 'non-finite scalars keep JavaScript arithmetic');
});

test('transpose, transposed and transpose identities', () => {
    const m = new Mat4(...seq);
    same(m.transposed, transposeRows(rowsOf(seq)));
    assert.deepEqual(entries(m), seq, 'the getter does not mutate');
    assert.notEqual(m.transposed, m);
    assert.equal(m.transpose(), m);
    same(m, transposeRows(rowsOf(seq)));
    same(m.transpose(), rowsOf(seq), 'double transpose');
    const random = lcg(seed + 2);
    for (let n = 0; n < sampleCount; n++) {
        const a = integerRows(random);
        const b = integerRows(random);
        const lhs = Mat4.mul(make(a), make(b)).transposed;
        const rhs = Mat4.mul(make(b).transposed, make(a).transposed);
        assert.deepEqual(entries(lhs), entries(rhs), '(AB)ᵀ = BᵀAᵀ');
        assert.deepEqual(entries(make(a).transposed.transposed), a.flat());
    }
});

test('norms follow the Frobenius, maximum-column and maximum-row definitions', () => {
    const random = lcg(seed + 3);
    const rowsList = [
        sampleA, sampleB, rank2, identityRows, grid(() => 0), grid((i, j) => (i === 0 ? 0 : i - j - 0.5)),
        ...Array.from({ length: sampleCount }, () => realRows(random)),
    ];
    for (const rows of rowsList) {
        const m = make(rows);
        const frobenius = Math.sqrt(rows.flat().reduce((sum, v) => sum + v * v, 0));
        const norm1 = Math.max(...range.map(j => rows.reduce((sum, row) => sum + Math.abs(row[j]), 0)));
        const normInf = Math.max(...rows.map(row => row.reduce((sum, v) => sum + Math.abs(v), 0)));
        close([m.frobeniusNorm], [frobenius], 1e-14, 0, 'frobenius');
        assert.equal(m.norm, m.frobeniusNorm);
        close([m.norm1], [norm1], 1e-14, 0, 'norm1');
        close([m.normInf], [normInf], 1e-14, 0, 'normInf');
        const t = m.transposed;
        assert.equal(m.norm1, t.normInf);
        assert.equal(m.normInf, t.norm1);
        close([t.frobeniusNorm], [m.frobeniusNorm], 1e-15, 0, 'frobenius is transpose invariant');
    }
    // A first row of zeros must not hide the other entries (the pre-01D Mat2/Mat3 defect class).
    const firstRowZero = new Mat4(0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12);
    close([firstRowZero.frobeniusNorm], [Math.sqrt(650)], 1e-15, 0, 'zero first row');
    assert.equal(firstRowZero.norm1, 24);
    assert.equal(firstRowZero.normInf, 42);
    assert.equal(Mat4.zero.norm, 0);
    assert.equal(Mat4.identity.norm, 2);
    assert.equal(Mat4.identity.norm1, 1);
    assert.equal(new Mat4(...seq).norm1, 4 + 8 + 12 + 16);
    assert.equal(new Mat4(...seq).normInf, 13 + 14 + 15 + 16);
});

test('extreme finite entries do not overflow or underflow the Frobenius norm', () => {
    for (const scale of [1e200, 1e300, 1e-200, 1e-300, 1e-310, Number.MIN_VALUE * 4]) {
        const norm = Mat4.one.mulScalar(scale).frobeniusNorm;
        assert.ok(Math.abs(norm - 4 * scale) <= 1e-14 * 4 * scale, `${scale}: ${norm}`);
    }
    close([Mat4.scalar(Number.MIN_VALUE).frobeniusNorm], [2 * Number.MIN_VALUE], 0, 0, 'subnormal norm of MIN_VALUE·I');
    assert.equal(new Mat4(Number.MIN_VALUE, ...Array(15).fill(0)).norm, Number.MIN_VALUE);
    assert.equal(Mat4.one.mulScalar(Number.MAX_VALUE).frobeniusNorm, Infinity, 'a norm above MAX_VALUE is Infinity');
    assert.equal(Mat4.scalar(1e308).norm1, 1e308);
});

test('norms of non-finite matrices follow Math.hypot and Math.max', () => {
    const withEntry = value => new Mat4(1, 2, 3, 4, 5, 6, value, 8, 9, 10, 11, 12, 13, 14, 15, 16);
    assert.ok(Number.isNaN(withEntry(NaN).frobeniusNorm));
    assert.equal(withEntry(Infinity).frobeniusNorm, Infinity);
    assert.equal(withEntry(-Infinity).norm, Infinity);
    assert.ok(Number.isNaN(withEntry(NaN).norm1) && Number.isNaN(withEntry(NaN).normInf));
    assert.equal(withEntry(Infinity).norm1, Infinity);
    assert.equal(withEntry(-Infinity).normInf, Infinity);
    const both = new Mat4(NaN, Infinity, ...Array(14).fill(0));
    assert.equal(both.frobeniusNorm, Infinity, 'hypot: Infinity wins over NaN');
    assert.ok(Number.isNaN(both.norm1) && Number.isNaN(both.normInf), 'max: NaN propagates');
});

test('determinant matches the permutation formula and its algebraic identities', () => {
    const random = lcg(seed + 4);
    const integers = [sampleA, sampleB, rank2, identityRows, grid(() => 0), diagonalRows(2, -3, 5, 7),
        ...Array.from({ length: sampleCount }, () => integerRows(random))];
    for (const rows of integers) {
        assert.equal(make(rows).determinant, leibniz(rows), 'exact on small integers');
        assert.equal(make(rows).transposed.determinant, leibniz(rows), 'det(Aᵀ) = det(A)');
    }
    assert.equal(make(sampleA).determinant, 58);
    assert.equal(Mat4.identity.determinant, 1);
    assert.equal(rank2.length, 4);
    assert.equal(make(rank2).determinant, 0);
    assert.equal(make(diagonalRows(2, -3, 5, 7)).determinant, -210);
    // Upper triangular, a permutation (odd), and a row swap flipping the sign.
    assert.equal(make([[2, 7, 1, 8], [0, 3, 1, 4], [0, 0, 5, 9], [0, 0, 0, 6]]).determinant, 180);
    assert.equal(new Mat4(0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1).determinant, -1);
    assert.equal(make([sampleA[1], sampleA[0], sampleA[2], sampleA[3]]).determinant, -58);
    // A zero row or a zero column makes the determinant 0.
    assert.equal(make([[0, 0, 0, 0], ...sampleA.slice(1)]).determinant, 0);
    assert.equal(make(sampleA.map(row => [row[0], 0, row[2], row[3]])).determinant, 0);
    for (let n = 0; n < sampleCount; n++) {
        const a = realRows(random);
        const b = realRows(random);
        const reference = leibniz(a);
        const scale = maxAbs(a.flat()) ** 4;
        assert.ok(Math.abs(make(a).determinant - reference) <= 1e-13 * scale, 'sample determinant');
        const product = Mat4.mul(make(a), make(b)).determinant;
        const expected = leibniz(a) * leibniz(b);
        assert.ok(Math.abs(product - expected) <= 1e-12 * (scale * maxAbs(b.flat()) ** 4), 'det(AB) = det(A)det(B)');
        close([make(a).determinant], [make(a).transposed.determinant], 1e-12, 1e-12 * scale, 'det(Aᵀ)');
    }
    const a = make(sampleA);
    const b = make(sampleB);
    assert.equal(Mat4.mul(a, b).determinant, 58 * leibniz(sampleB), 'det(AB) = det(A)det(B), exact integers');
    assert.equal(make(sampleA.map(row => row.map(v => v * 3))).determinant, 81 * 58, 'det(sA) = s⁴ det(A)');
    assert.equal(a.determinant, 58, 'the getter does not mutate');
});

test('determinant range limits: results outside the double range are Infinity or 0 and are not "singular" proofs', () => {
    assert.equal(Mat4.scalar(1e200).determinant, Infinity);
    assert.equal(Mat4.scalar(1e-200).determinant, 0);
    assert.ok(Math.abs(Mat4.scalar(1e75).determinant - 1e300) <= 1e286);
    assert.ok(Math.abs(Mat4.scalar(1e-75).determinant - 1e-300) <= 1e-314);
    // Cancellation: this matrix is exactly singular (rank 3) but its entries are not all exactly representable
    // products, so the computed value is only bounded by the rounding error of the 4-fold products (≈ 1e-13 here).
    const rankThree = make(rowsOf(seq).map((row, i) => i === 3 ? [13, 14, 15, 16 + 1e-9] : row));
    assert.ok(Math.abs(rankThree.determinant) <= 1e-12, `computed ${rankThree.determinant}, exact 0`);
    assert.ok(Number.isNaN(new Mat4(NaN, ...Array(15).fill(0)).determinant));
});

test('all 16 minors and cofactors match the independent permutation reference', () => {
    const random = lcg(seed + 5);
    const samples = [sampleA, sampleB, rank2, ...Array.from({ length: 6 }, () => integerRows(random)),
        ...Array.from({ length: 6 }, () => realRows(random))];
    for (const rows of samples) {
        const m = make(rows);
        for (const i of range) {
            for (const j of range) {
                close([m.getMinor(i, j)], [minorRef(rows, i, j)], 1e-13, 1e-13, `minor(${i}, ${j})`);
                close([m.getCofactor(i, j)], [cofactorRef(rows, i, j)], 1e-13, 1e-13, `cofactor(${i}, ${j})`);
                assert.equal(m.getCofactor(i, j) + 0, (i + j) % 2 === 0 ? m.getMinor(i, j) + 0 : -m.getMinor(i, j) + 0);
            }
        }
        // Row-0 cofactor expansion is another expression of the determinant.
        close([dot(rows[0], range.map(j => m.getCofactor(0, j)))], [m.determinant], 1e-12, 1e-12 * maxAbs(rows.flat()) ** 4, 'expansion');
        assert.deepEqual(entries(m), rows.flat(), 'minor and cofactor do not mutate');
    }
    assert.equal(make(sampleA).getMinor(0, 0), leibniz(submatrix(sampleA, 0, 0)));
    assert.equal(make(sampleA).getMinor(3, 1), leibniz([[2, 1, 3], [1, 0, 2], [0, 5, 1]]));
    assert.equal(new Mat4(...seq).getMinor(1, 2), 0);
});

test('cofactorMatrix and adjugate are independent objects related by transposition', () => {
    for (const rows of [sampleA, sampleB, rank2, grid(() => 0), diagonalRows(2, 3, 5, 7)]) {
        const m = make(rows);
        const cofactors = m.cofactorMatrix;
        const adjugate = m.adjugate;
        assert.ok(cofactors !== m && adjugate !== m && cofactors !== adjugate);
        assert.deepEqual(entries(cofactors).map(v => v + 0), rows.flatMap((_, i) => range.map(j => cofactorRef(rows, i, j) + 0)));
        assert.deepEqual(entries(adjugate).map(v => v + 0), adjugateRef(rows).flat().map(v => v + 0));
        assert.deepEqual(entries(cofactors.transposed).map(v => v + 0), entries(adjugate).map(v => v + 0));
        assert.deepEqual(entries(m), rows.flat(), 'the getters do not mutate');
        assert.notEqual(m.adjugate, m.adjugate);
        adjugate.set(0, 0, 12345);
        assert.notEqual(m.adjugate.get(0, 0), 12345);
        assert.notEqual(m.cofactorMatrix, m.cofactorMatrix);
    }
});

test('A·adj(A) = adj(A)·A = det(A)·I, also for singular matrices', () => {
    const random = lcg(seed + 6);
    const integers = [sampleA, sampleB, rank2, grid(() => 0), grid(() => 1), diagonalRows(1, 2, 0, 3),
        [[1, 2, 3, 4], [1, 2, 3, 4], [0, 1, 0, 2], [5, 6, 7, 8]], [[1, 2, 3, 4], [0, 0, 0, 0], [0, 1, 0, 2], [5, 6, 7, 8]],
        ...Array.from({ length: sampleCount }, () => integerRows(random))];
    for (const rows of integers) {
        const det = leibniz(rows);
        const expected = grid((i, j) => i === j ? det : 0);
        same(Mat4.mul(make(rows), make(rows).adjugate), expected, `A·adj(A), det ${det}`);
        same(Mat4.mul(make(rows).adjugate, make(rows)), expected, `adj(A)·A, det ${det}`);
        assert.equal(make(rows).determinant, det);
    }
    for (let n = 0; n < 8; n++) {
        const rows = realRows(random);
        const det = leibniz(rows);
        const scale = maxAbs(rows.flat()) ** 4;
        close(entries(Mat4.mul(make(rows), make(rows).adjugate)), grid((i, j) => i === j ? det : 0).flat(), 0, 1e-12 * scale, 'real A·adj(A)');
    }
});

test('inversion of identity, diagonal, triangular and permutation matrices matches known inverses', () => {
    same(Mat4.identity.inversed, identityRows);
    close(entries(make(diagonalRows(2, -4, 0.5, 8)).inversed), diagonalRows(0.5, -0.25, 2, 0.125).flat(), 1e-15, 0, 'diagonal');
    // Unit upper triangular matrix: inverse by back substitution on integers.
    const upper = [[1, 2, 3, 4], [0, 1, 5, 6], [0, 0, 1, 7], [0, 0, 0, 1]];
    const upperInverse = [[1, -2, 7, -41], [0, 1, -5, 29], [0, 0, 1, -7], [0, 0, 0, 1]];
    assert.deepEqual(multiplyRows(upper, upperInverse), identityRows, 'the hand-derived inverse is exact');
    close(entries(make(upper).inversed), upperInverse.flat(), 1e-14, 0, 'upper');
    const lower = transposeRows(upper);
    close(entries(make(lower).inversed), transposeRows(upperInverse).flat(), 1e-14, 0, 'lower');
    // The first pivot is 0: a row exchange is required. The matrix is a permutation, so its inverse is its transpose.
    const permutation = [[0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]];
    same(make(permutation).inversed, transposeRows(permutation));
    // The second pivot is 0 only after the first elimination step.
    const middle = [[1, 1, 0, 2], [1, 1, 3, 0], [0, 2, 1, 1], [2, 0, 1, 1]];
    const middleInverse = inverseRef(middle);
    assert.notEqual(leibniz(middle), 0);
    closeNormwise(entries(make(middle).inversed), middleInverse.flat(), 1e-13, 'middle pivot exchange');
    // A tiny leading entry must be avoided as a pivot by the partial pivoting.
    const smallLead = [[1e-14, 1, 0, 0], [1, 1, 0, 0], [0, 0, 2, 1], [0, 0, 1, 1]];
    closeNormwise(entries(make(smallLead).inversed), inverseRef(smallLead).flat(), 1e-12, 'small leading pivot');
    // Analytic inverse of an asymmetric general matrix: det 58, adjugate/58 with exact integer adjugate.
    const analytic = adjugateRef(sampleA).map(row => row.map(v => v / 58));
    closeNormwise(entries(make(sampleA).inversed), analytic.flat(), 1e-14, 'asymmetric');
});

test('well-conditioned seeded matrices: A·A⁻¹ = A⁻¹·A = I and agreement with the adjugate reference', () => {
    const random = lcg(seed + 7);
    for (let n = 0; n < sampleCount; n++) {
        const rows = wellConditioned(random);
        const m = make(rows);
        const inverse = m.inversed;
        closeNormwise(entries(inverse), inverseRef(rows).flat(), 1e-12, 'against adjugate/determinant');
        close(entries(Mat4.mul(m, inverse)), identityRows.flat(), 0, 1e-12, 'A·A⁻¹');
        close(entries(Mat4.mul(inverse, m)), identityRows.flat(), 0, 1e-12, 'A⁻¹·A');
        close(entries(m.clone.invert().invert()), rows.flat(), 1e-11, 1e-11 * maxAbs(rows.flat()), '(A⁻¹)⁻¹');
        close(entries(inverse.transposed), entries(m.transposed.inversed), 0, 1e-12 * maxAbs(entries(inverse)), '(A⁻¹)ᵀ = (Aᵀ)⁻¹');
    }
});

test('invert mutates and returns the receiver while inversed is a non-mutating independent result', () => {
    const m = make(sampleA);
    const snapshot = entries(m);
    const inverse = m.inversed;
    assert.notEqual(inverse, m);
    assert.deepEqual(entries(m), snapshot);
    assert.notEqual(m.inversed, m.inversed);
    inverse.set(0, 0, 0);
    assert.deepEqual(entries(m), snapshot);
    const inPlace = make(sampleA);
    assert.equal(inPlace.invert(), inPlace);
    assert.deepEqual(entries(inPlace), entries(m.inversed), 'invert and inversed share one computation');
    // Chaining: the receiver returned by invert is usable immediately.
    close(entries(inPlace.mul(make(sampleA))), identityRows.flat(), 0, 1e-12, 'chained');
});

test('exactly singular matrices throw Error with the Mat2/Mat3 message and stay unchanged', () => {
    const message = 'This matrix is singular and cannot be inversed.';
    assert.throws(() => Mat3.zero.inversed, { message });
    assert.throws(() => Mat2.zero.inversed, { message });
    const singular = {
        zero: grid(() => 0),
        'all ones': grid(() => 1),
        'zero row': [[1, 2, 3, 4], [0, 0, 0, 0], [5, 6, 7, 8], [9, 1, 2, 3]],
        'zero column': [[1, 0, 3, 4], [5, 0, 7, 8], [9, 0, 2, 3], [4, 0, 6, 1]],
        'duplicate rows': [[1, 2, 3, 4], [5, 6, 7, 8], [1, 2, 3, 4], [9, 1, 2, 3]],
        'duplicate columns': [[1, 2, 1, 4], [5, 6, 5, 8], [9, 1, 9, 3], [4, 3, 4, 1]],
        'rank 2': rank2,
        'zero last pivot': diagonalRows(1, 2, 3, 0),
        'zero middle pivot': diagonalRows(1, 0, 3, 4),
    };
    for (const [name, rows] of Object.entries(singular)) {
        const m = make(rows);
        assert.throws(() => m.inversed, error => error.constructor === Error && error.message === message, `inversed: ${name}`);
        assert.throws(() => m.invert(), error => error.constructor === Error && error.message === message, `invert: ${name}`);
        assert.deepEqual(entries(m), rows.flat(), `${name} unchanged`);
    }
});

const residualOf = (rows, inverse) => {
    const x = rowsOf(entries(inverse));
    const target = identityRows.flat();
    return Math.max(maxAbs(multiplyRows(rows, x).flat().map((v, k) => v - target[k])),
        maxAbs(multiplyRows(x, rows).flat().map((v, k) => v - target[k])));
};
const residualMessage = /residual/;

test('exactly dependent rows never yield an inverse: the residual check rejects what the pivot test misses', () => {
    // Row 2 = row 0 + row 1 exactly and det === 0, but no computed pivot is exactly zero: the last pivot is ≈4.4e-16 and
    // the Gauss–Jordan candidate has entries ≈4.5e15 with maxAbs(A·X − I) = 3 and maxAbs(X·A − I) ≈ 8.34.
    const rows = [[1, 2, 3, 4], [5, 6, 7, 8], [6, 8, 10, 12], [9, 1, 2, 3]];
    assert.equal(make(rows).determinant, 0);
    for (const call of [m => m.invert(), m => m.inversed]) {
        const m = make(rows);
        assert.throws(() => call(m), error => error.constructor === RangeError && residualMessage.test(error.message));
        assert.deepEqual(entries(m), rows.flat(), 'unchanged after the residual failure');
    }
});

test('seeded exactly dependent small-integer matrices are always rejected and unchanged', () => {
    const random = lcg(seed + 9);
    const outcomes = { zeroPivot: 0, residual: 0 };
    for (let n = 0; n < 60; n++) {
        const rows = integerRows(random);
        const dependent = Math.floor(random() * 4);
        const others = range.filter(row => row !== dependent);
        const coefficients = others.map(() => Math.floor(random() * 5) - 2);
        rows[dependent] = range.map(j => others.reduce((sum, row, index) => sum + coefficients[index] * rows[row][j], 0));
        assert.equal(leibniz(rows), 0, 'the sample is exactly singular');
        for (const call of [m => m.invert(), m => m.inversed]) {
            const m = make(rows);
            let error;
            try {
                call(m);
            } catch (caught) {
                error = caught;
            }
            assert.ok(error, `a singular matrix returned an inverse: ${JSON.stringify(rows)}`);
            if (error.constructor === RangeError) {
                assert.match(error.message, residualMessage);
            } else {
                assert.equal(error.constructor, Error);
                assert.equal(error.message, 'This matrix is singular and cannot be inversed.');
            }
            assert.deepEqual(entries(m), rows.flat(), 'unchanged');
        }
        try {
            make(rows).inversed;
        } catch (error) {
            outcomes[error.constructor === RangeError ? 'residual' : 'zeroPivot']++;
        }
    }
    assert.ok(outcomes.zeroPivot > 0 && outcomes.residual > 0, `both rejection paths are exercised: ${JSON.stringify(outcomes)}`);
});

test('a small nonzero pivot with a correct inverse is accepted', () => {
    // 1e-9 · H with H a ±1 Hadamard matrix: every pivot is 1e-9 and the inverse is 1e9 · Hᵀ / 4 exactly.
    const hadamard = [[1, 1, 1, 1], [1, -1, 1, -1], [1, 1, -1, -1], [1, -1, -1, 1]];
    const small = make(hadamard.map(row => row.map(v => v * 1e-9)));
    const inverse = small.inversed;
    close(entries(inverse), transposeRows(hadamard).flat().map(v => v * 1e9 / 4), 1e-14, 0, 'scaled Hadamard');
    assert.ok(residualOf(hadamard.map(row => row.map(v => v * 1e-9)), inverse) <= 1e-12);
    assert.equal(make(diagonalRows(1, 1, 1, 1e-12)).inversed.get(3, 3), 1e12);
});

test('residual rejection: very ill-conditioned invertible matrices may be refused (documented limit)', () => {
    // sequence matrix + εI is invertible for every ε > 0 with an inverse of size about 0.7/ε. Measured on the current
    // implementation: accepted for ε ≥ 1e-8 (residual ≈1.2e-7 at 1e-8), refused for ε ≤ 1e-9.
    const withEpsilon = epsilon => rowsOf(seq).map((row, i) => row.map((v, j) => v + (i === j ? epsilon : 0)));
    for (const epsilon of [1e-3, 1e-6, 1e-8]) {
        const rows = withEpsilon(epsilon);
        const inverse = make(rows).inversed;
        const residual = residualOf(rows, inverse);
        assert.ok(residual <= 1e-6, `ε ${epsilon}: independent residual ${residual}`);
        assert.ok(residual > 0, 'the residual is not exactly zero for a dense ill-conditioned matrix');
    }
    for (const epsilon of [1e-9, 1e-12]) {
        const rows = withEpsilon(epsilon);
        assert.notEqual(leibniz(rows), 0, 'the matrix is invertible in exact arithmetic');
        const m = make(rows);
        assert.throws(() => m.invert(), error => error.constructor === RangeError && residualMessage.test(error.message));
        assert.throws(() => m.inversed, error => error.constructor === RangeError && residualMessage.test(error.message));
        assert.deepEqual(entries(m), rows.flat());
    }
});

test('both residual directions are enforced: inputs that pass A·X ≈ I alone or X·A ≈ I alone are still rejected', () => {
    // Near-dependent rows (row 3 = row 0 + row 1 + a perturbation of about 1e-9). Found by a seeded search: a build that
    // checked only max|A·X − I| accepted the first matrix, and a build that checked only max|X·A − I| accepted the second.
    const onlyRightSideFails = [[-2, 0, -3, 0], [2, -3, -3, 3], [-2, 3, 3, -4], [-2e-9, -2.999999999, -6.000000002, 2.999999999]];
    const onlyLeftSideFails = [[-3, -2, 1, -1], [3, -2, -4, 0], [-1, -3, -1, -4], [1e-9, -4.000000001, -3.000000002, -1.000000001]];
    for (const rows of [onlyRightSideFails, onlyLeftSideFails]) {
        for (const call of [m => m.invert(), m => m.inversed]) {
            const m = make(rows);
            assert.throws(() => call(m), error => error.constructor === RangeError && residualMessage.test(error.message));
            assert.deepEqual(entries(m), rows.flat());
        }
    }
});

test('a residual failure does not disturb the shared work buffer or later inversions', () => {
    const good = make(sampleA);
    const before = entries(good.inversed);
    const rejected = [[1, 2, 3, 4], [5, 6, 7, 8], [6, 8, 10, 12], [9, 1, 2, 3]];
    const afterNonFinite = [new Mat4(NaN, ...Array(15).fill(0)), make(diagonalRows(1, 1, 1, 0))];
    for (const bad of [make(rejected), ...afterNonFinite]) {
        assert.throws(() => bad.inversed);
        assert.deepEqual(entries(good.inversed), before, 'bit-identical to the result before the failure');
        assert.deepEqual(entries(make(sampleB).inversed), entries(make(sampleB).inversed));
    }
    const twice = make(sampleA);
    twice.invert();
    assert.deepEqual(entries(twice), before, 'invert() agrees with the earlier inversed');
    closeNormwise(before, adjugateRef(sampleA).flat().map(v => v / 58), 1e-13, 'still the correct inverse');
});

test('invert() and inversed apply the same policy and return bit-identical results', () => {
    const random = lcg(seed + 10);
    const accepted = [sampleA, sampleB, middleCase(), diagonalRows(2, -4, 0.5, 8), diagonalRows(1e200, 1e-200, 2, 0.5),
        ...Array.from({ length: 6 }, () => wellConditioned(random))];
    for (const rows of accepted) {
        const viaGetter = make(rows).inversed;
        const viaMethod = make(rows).invert();
        assert.deepEqual(entries(viaMethod), entries(viaGetter), 'same bits');
    }
    const refused = [[[1, 2, 3, 4], [5, 6, 7, 8], [6, 8, 10, 12], [9, 1, 2, 3]], rowsOf(seq), grid(() => 0),
        [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1e-200, 1e200], [0, 0, 0, 1]]];
    for (const rows of refused) {
        const describe = call => {
            const m = make(rows);
            try {
                call(m);
            } catch (error) {
                assert.deepEqual(entries(m), rows.flat(), 'unchanged');
                return `${error.constructor.name}: ${error.message}`;
            }
            return 'returned';
        };
        const getter = describe(m => m.inversed);
        assert.notEqual(getter, 'returned');
        assert.equal(describe(m => m.invert()), getter, 'same error type and message');
    }
});

function middleCase() {
    return [[1, 1, 0, 2], [1, 1, 3, 0], [0, 2, 1, 1], [2, 0, 1, 1]];
}

test('near-singular matrices are inverted without an epsilon and keep their conditioning', () => {
    // diag(1, 1, 1, 1e-12) is nonsingular and exactly invertible by scaling.
    const tiny = make(diagonalRows(1, 1, 1, 1e-12)).inversed;
    assert.equal(tiny.get(3, 3), 1e12);
    assert.equal(tiny.get(0, 0), 1);
    // The rank-2 sequence matrix plus a small multiple of I is nonsingular with an inverse of size about 1/ε. A small
    // but nonzero pivot is not rejected, and the residual shows that the huge inverse is still meaningful.
    for (const epsilon of [1e-3, 1e-6]) {
        const nearly = make(rowsOf(seq).map((row, i) => row.map((v, j) => v + (i === j ? epsilon : 0))));
        const inverse = nearly.inversed;
        assert.ok(maxAbs(entries(inverse)) > 0.1 / epsilon, 'a near-singular matrix has a large inverse');
        const residual = entries(Mat4.mul(nearly, inverse)).map((v, k) => v - identityRows.flat()[k]);
        assert.ok(maxAbs(residual) <= 1e-14 / epsilon, `A·A⁻¹ residual ${maxAbs(residual)}`); // measured ≈ 3e-15 / ε
    }
});

test('seeded near-dependent rows keep A·A⁻¹ ≈ I relative to the condition number', () => {
    const random = lcg(seed + 8);
    for (let n = 0; n < 8; n++) {
        const rows = realRows(random);
        rows[3] = rows[0].map((v, j) => 0.5 * v + 0.25 * rows[1][j] + 1e-6 * (random() - 0.5));
        const m = make(rows);
        const inverse = m.inversed;
        const norm1 = matrix => Math.max(...range.map(j => matrix.getColumn(j).reduce((s, v) => s + Math.abs(v), 0)));
        const condition = norm1(m) * norm1(inverse);
        assert.ok(condition > 1e5, 'the sample really is ill-conditioned');
        const residual = maxAbs(entries(Mat4.mul(m, inverse)).map((v, k) => v - identityRows.flat()[k]));
        assert.ok(residual <= 1e-16 * condition * 32, `residual ${residual} for condition ${condition}`);
    }
});

test('scaled diagonal matrices whose determinant leaves the double range still invert', () => {
    const big = make(diagonalRows(1e200, 1e200, 1e200, 1e200));
    assert.equal(big.determinant, Infinity);
    same(big.inversed, diagonalRows(1e-200, 1e-200, 1e-200, 1e-200));
    const small = make(diagonalRows(1e-200, 1e-200, 1e-200, 1e-200));
    assert.equal(small.determinant, 0);
    same(small.inversed, diagonalRows(1e200, 1e200, 1e200, 1e200));
    same(Mat4.scalar(1e200).invert(), diagonalRows(1e-200, 1e-200, 1e-200, 1e-200));
    const mixed = make(diagonalRows(1e200, 1e-200, 2, 0.5));
    close(entries(mixed.inversed), diagonalRows(1e-200, 1e200, 0.5, 2).flat(), 1e-15, 0, 'mixed scales');
    // A dense matrix with a scale factor: (sA)⁻¹ = A⁻¹ / s.
    for (const s of [1e-200, 1e100, 1e200]) {
        const scaled = make(sampleA.map(row => row.map(v => v * s)));
        closeNormwise(entries(scaled.inversed), adjugateRef(sampleA).flat().map(v => v / 58 / s), 1e-13, `scale ${s}`);
    }
    same(Mat4.scalar(Number.MAX_VALUE).inversed, diagonalRows(...Array(4).fill(1 / Number.MAX_VALUE)));
});

test('non-finite input and non-representable inverses throw RangeError and leave the matrix unchanged', () => {
    for (const value of nonFinite) {
        for (const position of [0, 5, 10, 15, 3, 12]) {
            const flat = [...seq.map(v => (v * 7) % 11 + 1)];
            flat[position] = value;
            const m = new Mat4(...flat);
            assert.throws(() => m.invert(), RangeError, `invert with ${value} at ${position}`);
            assert.throws(() => m.inversed, RangeError);
            assert.ok(entries(m).every((v, k) => Object.is(v, flat[k])), 'unchanged');
        }
    }
    // The inverse of MIN_VALUE·I would be 1/MIN_VALUE = 2^1074 > MAX_VALUE.
    const underflowing = Mat4.scalar(Number.MIN_VALUE);
    assert.throws(() => underflowing.inversed, RangeError);
    assert.throws(() => underflowing.invert(), RangeError);
    same(underflowing, diagonalRows(...Array(4).fill(Number.MIN_VALUE)));
    // Computation overflow: the exact inverse contains -1e400.
    const overflow = [[1e-200, 1e200, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const m = make(overflow);
    assert.throws(() => m.inversed, RangeError);
    assert.throws(() => m.invert(), RangeError);
    assert.deepEqual(entries(m), overflow.flat());
    // The same overflow in another row and column.
    assert.throws(() => make([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1e-200, 1e200], [0, 0, 0, 1]]).inversed, RangeError);
    // Extreme mixed scales: the exact inverse (entry -1e400) is not representable. Partial pivoting picks 1e200 first and
    // the update -1e-200·1e-200 underflows to 0, so this one reports an exactly zero pivot (Error) rather than RangeError.
    // Either way it is an explicit exception and the matrix is untouched.
    const mixedScale = [[1e-200, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [1e200, 0, 0, 1]];
    const mixed = make(mixedScale);
    assert.throws(() => mixed.invert(), Error);
    assert.throws(() => mixed.inversed, Error);
    assert.deepEqual(entries(mixed), mixedScale.flat());
    // After every failure the shared work buffer must not leak into a later valid inversion.
    closeNormwise(entries(make(sampleA).inversed), adjugateRef(sampleA).flat().map(v => v / 58), 1e-13, 'after failures');
});

test('toString draws a bracketed 4×4 grid with right-aligned columns', () => {
    assert.equal(Mat4.identity.toString(),
        '┌ 1 0 0 0 ┐\n│ 0 1 0 0 │\n│ 0 0 1 0 │\n└ 0 0 0 1 ┘');
    assert.equal(new Mat4(1, 20, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, -16).toString(),
        '┌  1 20  3   4 ┐\n│  5  6  7   8 │\n│  9 10 11  12 │\n└ 13 14 15 -16 ┘');
    assert.equal(`${Mat4.identity}`, Mat4.identity.toString());
});

test('Mat2 and Mat3 keep working next to Mat4 (no shared state or behavior change)', () => {
    assert.deepEqual([...Mat2.mul(new Mat2(1, 2, 3, 4), Mat2.scalar(2))], [2, 4, 6, 8]);
    assert.deepEqual([...Mat3.identity.inversed].map(v => v + 0), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    assert.equal(Mat3.zero.norm, 0);
    assert.throws(() => Mat3.zero.get(3, 0), RangeError);
});
