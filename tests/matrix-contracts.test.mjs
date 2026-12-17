import assert from 'node:assert/strict';
import test from 'node:test';
import { Mat2, Mat3, Quat, RotationPriority, Vec3 } from '../dist/vec.js';

const sampleCount = 24;
const seed = 0x03c5eed;
const absoluteTolerance = 1e-12;
const relativeTolerance = 1e-12;
const square = (n, entry) => Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => entry(i, j)));
const diagonal = (n, scale = 1) => square(n, (i, j) => i === j ? scale : 0);
const make = (Matrix, rows) => new Matrix(...rows.flat());

function rowsOf(matrix, n) {
    const entries = [...matrix];
    assert.equal(entries.length, n * n);
    return Array.from({ length: n }, (_, i) => entries.slice(i * n, (i + 1) * n));
}

function near(actual, expected, label) {
    assert.equal(actual.length, expected.length, label);
    for (const [index, value] of actual.entries()) {
        const target = expected[index];
        const tolerance = absoluteTolerance + relativeTolerance * Math.abs(target);
        assert.ok(Number.isFinite(value) && Number.isFinite(target)
            && Math.abs(value - target) <= tolerance, `${label} [${index}]: ${value} ≈ ${target}`);
    }
}

const dot = (a, b) => a.reduce((sum, value, k) => sum + value * b[k], 0);
const apply = (rows, vector) => rows.map(row => dot(row, vector));
const transpose = rows => square(rows.length, (i, j) => rows[j][i]);
const multiply = (a, b) => {
    const columns = transpose(b);
    return a.map(row => columns.map(column => dot(row, column)));
};

// Leibniz formula. Every skipped available column adds one inversion.
function determinant(rows, columns = rows.map((_, i) => i)) {
    if (columns.length === 0) return 1;
    const row = rows[rows.length - columns.length];
    return columns.reduce((sum, column, index) => {
        const remaining = columns.filter(candidate => candidate !== column);
        return sum + (-1) ** index * row[column] * determinant(rows, remaining);
    }, 0);
}

function inverse(rows) {
    const n = rows.length;
    const identity = diagonal(n);
    const augmented = rows.map((row, i) => [...row, ...identity[i]]);
    for (let column = 0; column < n; column++) {
        let pivot = column;
        for (let i = column + 1; i < n; i++) {
            if (Math.abs(augmented[i][column]) > Math.abs(augmented[pivot][column])) pivot = i;
        }
        const divisor = augmented[pivot][column];
        assert.notEqual(divisor, 0, 'reference inverse requires a nonsingular sample');
        const pivotRow = augmented[pivot].map(value => value / divisor);
        augmented[pivot] = augmented[column];
        augmented[column] = pivotRow;
        for (let i = 0; i < n; i++) {
            if (i === column) continue;
            const factor = augmented[i][column];
            augmented[i] = augmented[i].map((value, j) => value - factor * pivotRow[j]);
        }
    }
    return augmented.map(row => row.slice(n));
}

function samples(n) {
    let state = seed;
    const random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
    return Array.from({ length: sampleCount }, () => ({
        a: square(n, () => 8 * random() - 4),
        b: square(n, () => 8 * random() - 4),
        scalar: -0.5 - 2 * random(),
    }));
}

function referenceNorms(rows) {
    const abs = rows.map(row => row.map(Math.abs));
    const sum = values => values.reduce((total, value) => total + value, 0);
    return {
        frobenius: Math.sqrt(sum(abs.flat().map(value => value * value))),
        one: Math.max(...transpose(abs).map(sum)),
        inf: Math.max(...abs.map(sum)),
    };
}

const mat3Integer = [[1, 2, 3], [0, 1, 4], [5, 6, 0]];
const mat3Singular = [[1, 2, 3], [4, 5, 6], [5, 7, 9]];

for (const [Matrix, integer, singular, pivotSwap] of [
    [Mat2, [[2, -3], [4, 1]], [[1, 2], [2, 4]], [[0, -2], [3, 1]]],
    [Mat3, mat3Integer, mat3Singular, [[0, 2, 1], [3, -1, 2], [1, 0, 4]]],
]) {
    const name = Matrix.name;
    const n = integer.length;
    const identity = diagonal(n);
    const zero = square(n, () => 0);
    const one = square(n, () => 1);
    const randomSamples = samples(n);

    test(`${name} constructor, iterator and accessors use row-major order`, () => {
        const entries = square(n, (i, j) => i * n + j + 1);
        const matrix = make(Matrix, entries);
        const columns = transpose(entries);
        assert.deepEqual([...matrix], entries.flat());
        assert.deepEqual([...matrix.getRows()], entries);
        assert.deepEqual([...matrix.getColumns()], columns);
        assert.deepEqual(matrix.diagonal, entries.map((row, i) => row[i]));
        assert.deepEqual(matrix.antiDiagonal, entries.map((row, i) => row[n - 1 - i]));
        assert.equal(matrix.trace, entries.reduce((sum, row, i) => sum + row[i], 0));

        for (const [i, row] of entries.entries()) {
            assert.deepEqual(matrix.getRow(i), row);
            assert.deepEqual(matrix.getColumn(i), columns[i]);
            for (const [j, value] of row.entries()) {
                assert.equal(matrix.get(i, j), value, `get(${i}, ${j})`);
                const changed = make(Matrix, entries);
                assert.equal(changed.set(i, j, -value), undefined);
                assert.equal(changed.get(i, j), -value);
                const expected = square(n, (r, c) => r === i && c === j ? -value : entries[r][c]);
                assert.deepEqual([...changed], expected.flat(), `set(${i}, ${j})`);
            }
        }
    });

    test(`${name} clone and returned rows, columns and diagonals have independent storage`, () => {
        const matrix = make(Matrix, integer);
        const clone = matrix.clone;
        assert.deepEqual([...clone], integer.flat());
        clone.set(0, 0, -50);
        assert.deepEqual([...matrix], integer.flat());

        for (const read of [
            () => matrix.getRow(0), () => matrix.getColumn(0),
            () => matrix.getRows().next().value, () => matrix.getColumns().next().value,
            () => matrix.diagonal, () => matrix.antiDiagonal,
        ]) {
            const first = read();
            const saved = [...first];
            const second = read();
            first[0] = -60;
            assert.deepEqual(second, saved);
            assert.deepEqual([...matrix], integer.flat());
        }
        const rows = [...matrix.getRows()];
        const columns = [...matrix.getColumns()];
        rows[0][0] = -70;
        columns[0][0] = -80;
        assert.deepEqual(rows.slice(1), integer.slice(1));
        assert.deepEqual(columns.slice(1), transpose(integer).slice(1));
        matrix.set(0, 1, -90);
        assert.deepEqual(rows[0].slice(1), integer[0].slice(1));
        assert.deepEqual(columns[1], transpose(integer)[1]);
        assert.equal(clone.get(0, 1), integer[0][1]);
    });

    test(`${name} identity, zero, one and scalar allocate independent matrices`, () => {
        for (const [create, expected] of [
            [() => Matrix.identity, identity],
            [() => Matrix.zero, zero],
            [() => Matrix.one, one],
            [() => Matrix.scalar(-2.5), diagonal(n, -2.5)],
        ]) {
            const first = create();
            const second = create();
            assert.deepEqual([...first], expected.flat());
            first.set(0, 0, 99);
            assert.deepEqual([...second], expected.flat());
            assert.deepEqual([...create()], expected.flat());
        }
    });

    test(`${name} get, set, getRow and getColumn keep valid-coordinate behavior, including -0`, () => {
        for (const i of [...Array(n).keys()]) {
            for (const j of [...Array(n).keys()]) {
                assert.equal(Object.is(make(Matrix, integer).get(i, j), integer[i][j]), true, `get(${i}, ${j})`);
            }
        }
        const matrix = make(Matrix, integer);
        assert.equal(matrix.get(-0, -0), integer[0][0]);
        assert.deepEqual(matrix.getRow(-0), integer[0]);
        assert.deepEqual(matrix.getColumn(-0), transpose(integer)[0]);
        assert.equal(matrix.set(-0, -0, 55), undefined);
        assert.equal(matrix.get(0, 0), 55);
        // Returned rows and columns remain independent copies.
        matrix.getRow(0)[0] = 99;
        matrix.getColumn(0)[0] = 99;
        assert.equal(matrix.get(0, 0), 55);
    });

    test(`${name} rejects invalid row and column indices with RangeError`, () => {
        const nonNumbers = ['0', '1', '', null, undefined, true, 1n, [], [0], {}, Symbol('i')];
        const invalid = [n, n + 1, -1, 0.5, 1 / n, NaN, Infinity, -Infinity, 2 ** 53, ...nonNumbers];
        const matrix = make(Matrix, integer);
        for (const bad of invalid) {
            const label = typeof bad === 'symbol' ? 'symbol' : typeof bad === 'bigint' ? `${bad}n` : JSON.stringify(bad) ?? String(bad);
            // Each axis is checked on its own while the other axis is valid.
            for (const [i, j] of [[bad, 0], [0, bad], [1, bad], [bad, 1]]) {
                assert.throws(() => matrix.get(i, j), RangeError, `get with ${label}`);
                assert.throws(() => matrix.set(i, j, 77), RangeError, `set with ${label}`);
            }
            assert.throws(() => matrix.getRow(bad), RangeError, `getRow(${label})`);
            assert.throws(() => matrix.getColumn(bad), RangeError, `getColumn(${label})`);
        }
        for (const [i, j] of [[0, n], [1, -1], [1 / n, 0], [n, n], [-1, -1]]) {
            assert.throws(() => matrix.get(i, j), RangeError);
            assert.throws(() => matrix.set(i, j, 77), RangeError);
        }
        // Failed set calls never modify any element.
        assert.deepEqual([...matrix], integer.flat());
        assert.throws(() => matrix.get(), RangeError);
        assert.throws(() => matrix.getRow(), RangeError);
    });

    test(`${name} static and mutating arithmetic match independent arrays`, () => {
        const cases = [
            { a: integer, b: pivotSwap, scalar: -2 },
            { a: integer, b: identity, scalar: 0.75 },
            { a: zero, b: integer, scalar: 2 },
            ...randomSamples,
        ];
        assert.deepEqual([...Matrix.mul(make(Matrix, integer), make(Matrix, pivotSwap))],
            multiply(integer, pivotSwap).flat());

        for (const [sample, { a, b, scalar }] of cases.entries()) {
            for (const [op, reference] of [
                ['add', (x, y) => square(n, (i, j) => x[i][j] + y[i][j])],
                ['sub', (x, y) => square(n, (i, j) => x[i][j] - y[i][j])],
                ['mul', multiply],
            ]) {
                const label = `${op}, sample ${sample}`;
                const left = make(Matrix, a);
                const right = make(Matrix, b);
                const expected = reference(a, b).flat();
                const result = Matrix[op](left, right);
                near([...result], expected, `static ${label}`);
                assert.deepEqual([...left], a.flat(), label);
                assert.deepEqual([...right], b.flat(), label);
                result.set(0, 0, 999);
                assert.deepEqual([...left], a.flat(), label);
                assert.deepEqual([...right], b.flat(), label);

                assert.equal(left[op](right), left, label);
                near([...left], expected, `instance ${label}`);
                assert.deepEqual([...right], b.flat(), label);

                const self = make(Matrix, a);
                assert.equal(self[op](self), self, label);
                near([...self], reference(a, a).flat(), `self ${label}`);
            }

            for (const [op, reference] of [
                ['addScalar', x => x + scalar], ['subScalar', x => x - scalar],
                ['mulScalar', x => x * scalar], ['divScalar', x => x / scalar],
            ]) {
                const matrix = make(Matrix, a);
                const label = `${op}, sample ${sample}`;
                assert.equal(matrix[op](scalar), matrix, label);
                near([...matrix], a.flat().map(reference), label);
            }
        }
    });

    test(`${name} determinant and transpose satisfy the product identities`, () => {
        for (const [sample, { a, b }] of [
            { a: integer, b: pivotSwap }, { a: singular, b: integer }, ...randomSamples,
        ].entries()) {
            const label = `sample ${sample}`;
            const left = make(Matrix, a);
            const right = make(Matrix, b);
            const det = determinant(a);
            near([left.determinant], [det], `det(A), ${label}`);
            near([right.determinant], [determinant(b)], `det(B), ${label}`);

            const transposed = left.transposed;
            assert.deepEqual([...transposed], transpose(a).flat(), label);
            assert.deepEqual([...left], a.flat(), label);
            assert.deepEqual([...transposed.transposed], a.flat(), label);
            near([transposed.determinant], [det], `det(transpose(A)), ${label}`);

            const product = Matrix.mul(left, right);
            near([product.determinant], [det * determinant(b)], `det(AB), ${label}`);
            const reversed = Matrix.mul(right.transposed, transposed);
            near([...product.transposed], [...reversed], `transpose(AB), ${label}`);
            near([...reversed], transpose(multiply(a, b)).flat(), `reference transpose(AB), ${label}`);

            transposed.set(0, 1, 99);
            assert.deepEqual([...left], a.flat(), label);
            assert.equal(left.transpose(), left, label);
            assert.deepEqual([...left], transpose(a).flat(), label);
            assert.equal(left.transpose(), left, label);
            assert.deepEqual([...left], a.flat(), label);
        }
    });

    test(`${name} inversed and invert agree with partial-pivot Gauss–Jordan`, () => {
        const dominant = randomSamples.map(({ a }) => square(n, (i, j) => {
            if (i !== j) return a[i][j];
            return 2 + a[i].reduce((sum, value, k) => k === i ? sum : sum + Math.abs(value), 0);
        }));
        for (const [sample, rows] of [identity, integer, pivotSwap, ...dominant].entries()) {
            const expected = inverse(rows).flat();
            const matrix = make(Matrix, rows);
            const copy = matrix.inversed;
            near([...copy], expected, `inversed, sample ${sample}`);
            assert.deepEqual([...matrix], rows.flat());
            near([...Matrix.mul(matrix, copy)], identity.flat(), `A inverse(A), sample ${sample}`);
            near([...Matrix.mul(copy, matrix)], identity.flat(), `inverse(A) A, sample ${sample}`);
            assert.equal(matrix.invert(), matrix);
            near([...matrix], expected, `invert, sample ${sample}`);
            copy.set(0, 0, 99);
            near([...matrix], expected, `independent inverse, sample ${sample}`);
        }
    });

    test(`${name} throws on exact singularity and signed zero division before writing`, () => {
        for (const rows of [zero, singular]) {
            const matrix = make(Matrix, rows);
            assert.equal(Math.abs(matrix.determinant), 0);
            assert.throws(() => matrix.inversed, Error);
            assert.deepEqual([...matrix], rows.flat());
            assert.throws(() => matrix.invert(), Error);
            assert.deepEqual([...matrix], rows.flat());
        }

        const matrix = make(Matrix, integer);
        for (const scalar of [0, -0]) {
            assert.throws(() => matrix.divScalar(scalar), Error);
            assert.deepEqual([...matrix], integer.flat());
        }
    });

    test(`${name} distinguishes small scale from singularity and exposes determinant range limits`, () => {
        const nearSingular = square(n, (i, j) => {
            if (i < 2 && j < 2) return i === 1 && j === 1 ? 1 + 2 ** -30 : 1;
            return identity[i][j];
        });
        const illConditioned = make(Matrix, nearSingular);
        assert.equal(illConditioned.determinant, 2 ** -30);
        near([...illConditioned.inversed], inverse(nearSingular).flat(), 'near singular inversed');
        near([...illConditioned.invert()], inverse(nearSingular).flat(), 'near singular invert');

        const small = Matrix.scalar(1e-100);
        const expected = diagonal(n, 1e100).flat();
        assert.ok(small.determinant > 0 && small.determinant < 1e-190);
        near([...small.inversed], expected, 'small scale inversed');
        near([...small.invert()], expected, 'small scale invert');

        // EXPANSION-02C (owner-approved A): the inverse no longer depends on the determinant, so the determinant
        // range limits below are still observed but the inverses are finite and analytic.
        const underflow = Matrix.scalar(1e-200);
        assert.equal(underflow.determinant, 0);
        for (const result of [underflow.inversed, Matrix.scalar(1e-200).invert()]) {
            assert.deepEqual([...result], diagonal(n, 1e200).flat(), 'underflowing determinant, finite inverse');
        }
        assert.deepEqual([...underflow], diagonal(n, 1e-200).flat());

        const overflow = Matrix.scalar(1e200);
        assert.equal(overflow.determinant, Infinity);
        // The true inverse has nonzero finite diagonal entries of 1e-200.
        for (const result of [overflow.inversed, Matrix.scalar(1e200).invert()]) {
            assert.deepEqual([...result], diagonal(n, 1e-200).flat(), 'overflowing determinant, finite inverse');
        }
        assert.deepEqual([...overflow], diagonal(n, 1e200).flat());
    });

    test(`${name} norms follow the Frobenius, maximum column sum and maximum row sum definitions`, () => {
        const fixed = [
            zero, identity, integer, pivotSwap, one,
            square(n, (i, j) => (i + 1) * (j + 0.5) * (-1) ** j),
            square(n, (i, j) => -(i * n + j + 1)),
            square(n, i => i === 0 ? 0 : i + 1),
            square(n, (i, j) => j === 0 ? 0 : i - j),
        ];
        for (const [index, rows] of [...fixed, ...randomSamples.map(sample => sample.a)].entries()) {
            const matrix = make(Matrix, rows);
            const label = `sample ${index}`;
            const reference = referenceNorms(rows);
            near([matrix.frobeniusNorm, matrix.norm, matrix.norm1, matrix.normInf],
                [reference.frobenius, reference.frobenius, reference.one, reference.inf], label);
            assert.equal(matrix.norm, matrix.frobeniusNorm, `${label}: norm aliases frobeniusNorm`);
            const transposed = make(Matrix, transpose(rows));
            assert.equal(matrix.norm1, transposed.normInf, `${label}: norm1(A) = normInf(A^T)`);
            assert.equal(matrix.normInf, transposed.norm1, `${label}: normInf(A) = norm1(A^T)`);
            near([matrix.transposed.frobeniusNorm], [matrix.frobeniusNorm], `${label}: transpose invariance`);
        }
    });

    test(`${name} norms are positive for a zero first row and exact for simple matrices`, () => {
        const zeroFirstRow = make(Matrix, square(n, i => i === 0 ? 0 : 1));
        assert.ok(zeroFirstRow.norm > 0);
        assert.equal(zeroFirstRow.norm, Math.sqrt(n * (n - 1)));
        assert.equal(make(Matrix, zero).norm, 0);
        assert.equal(Matrix.identity.norm, Math.sqrt(n));
        assert.equal(Matrix.identity.norm1, 1);
        assert.equal(Matrix.identity.normInf, 1);
        assert.equal(Matrix.one.norm1, n);
        assert.equal(Matrix.one.normInf, n);
        // Asymmetric: only the last row is nonzero, so row and column sums differ.
        const lastRow = make(Matrix, square(n, (i, j) => i === n - 1 ? -(j + 1) : 0));
        assert.equal(lastRow.norm1, n);
        assert.equal(lastRow.normInf, (n * (n + 1)) / 2);
    });

    test(`${name} norms satisfy homogeneity, the triangle inequality and submultiplicativity`, () => {
        const slack = 1 + 1e-12;
        for (const [sample, { a, b, scalar }] of randomSamples.entries()) {
            const A = make(Matrix, a);
            const B = make(Matrix, b);
            const sum = Matrix.add(A, B);
            const product = Matrix.mul(A, B);
            const scaled = Matrix.mul(Matrix.scalar(scalar), A);
            for (const key of ['frobeniusNorm', 'norm', 'norm1', 'normInf']) {
                const label = `${key}, sample ${sample}`;
                near([scaled[key]], [Math.abs(scalar) * A[key]], `${label}: |s| ||A||`);
                assert.ok(sum[key] <= (A[key] + B[key]) * slack, `${label}: triangle`);
                assert.ok(product[key] <= A[key] * B[key] * slack, `${label}: submultiplicative`);
            }
        }
    });

    test(`${name} frobeniusNorm avoids needless overflow and underflow`, () => {
        for (const scale of [1e200, 1e300, 1e-200, 1e-300, 1e-310]) {
            const matrix = Matrix.scalar(scale);
            const expected = Math.sqrt(n) * scale;
            const all = make(Matrix, square(n, () => scale));
            for (const [value, target] of [[matrix.frobeniusNorm, expected], [all.frobeniusNorm, n * scale]]) {
                assert.ok(Number.isFinite(value) && value > 0, `scale ${scale}: ${value}`);
                // Relative error only, so returning 0 or Infinity cannot pass.
                assert.ok(Math.abs(value - target) <= 1e-14 * target + Number.MIN_VALUE, `scale ${scale}: ${value} vs ${target}`);
            }
            assert.equal(matrix.norm, matrix.frobeniusNorm);
        }
        const tiny = make(Matrix, square(n, (i, j) => i === n - 1 && j === n - 1 ? Number.MIN_VALUE : 0));
        assert.equal(tiny.frobeniusNorm, Number.MIN_VALUE);
        assert.equal(tiny.norm, Number.MIN_VALUE);
        assert.equal(tiny.norm1, Number.MIN_VALUE);
        assert.equal(tiny.normInf, Number.MIN_VALUE);
        const subnormals = make(Matrix, square(n, () => Number.MIN_VALUE));
        assert.ok(subnormals.frobeniusNorm >= Number.MIN_VALUE);
        assert.ok(Math.abs(subnormals.frobeniusNorm - n * Number.MIN_VALUE) <= Number.MIN_VALUE);
        // The true norm exceeds Number.MAX_VALUE, so Infinity is the correct rounded result.
        assert.equal(make(Matrix, square(n, () => Number.MAX_VALUE)).frobeniusNorm, Infinity);
    });

    test(`${name} norms follow JavaScript semantics for NaN and Infinity without throwing`, () => {
        const withEntry = value => make(Matrix, square(n, (i, j) => i === 0 && j === 0 ? value : 1));
        for (const infinite of [Infinity, -Infinity]) {
            const matrix = withEntry(infinite);
            assert.deepEqual([matrix.frobeniusNorm, matrix.norm, matrix.norm1, matrix.normInf],
                [Infinity, Infinity, Infinity, Infinity]);
        }
        const nan = withEntry(NaN);
        assert.ok(Number.isNaN(nan.frobeniusNorm) && Number.isNaN(nan.norm));
        assert.ok(Number.isNaN(nan.norm1) && Number.isNaN(nan.normInf));
        // Math.hypot lets Infinity win over NaN; Math.max propagates NaN.
        const mixed = make(Matrix, square(n, (i, j) => i === 0 && j === 0 ? NaN : i === 0 && j === 1 ? Infinity : 1));
        assert.equal(mixed.frobeniusNorm, Infinity);
        assert.equal(mixed.norm, Infinity);
        assert.ok(Number.isNaN(mixed.norm1));
        assert.ok(Number.isNaN(mixed.normInf));
    });
}

test('Mat3 minors, cofactors and adjugate match independent determinants', () => {
    for (const [sample, rows] of [mat3Integer, mat3Singular, ...samples(3).map(({ a }) => a)].entries()) {
        const matrix = make(Mat3, rows);
        const minors = square(3, (i, j) =>
            determinant(rows.filter((_, row) => row !== i).map(row => row.filter((_, column) => column !== j))));
        const cofactors = square(3, (i, j) => (-1) ** (i + j) * minors[i][j]);
        const label = `sample ${sample}`;
        for (const [i, row] of rows.entries()) {
            for (const j of row.keys()) {
                near([matrix.getMinor(i, j), matrix.getCofactor(i, j)],
                    [minors[i][j], cofactors[i][j]], `${label}, minor/cofactor (${i}, ${j})`);
            }
        }
        const cofactorMatrix = matrix.cofactorMatrix;
        const adjugate = matrix.adjugate;
        near([...cofactorMatrix], cofactors.flat(), `cofactor matrix, ${label}`);
        near([...adjugate], transpose(cofactors).flat(), `adjugate, ${label}`);
        const expected = diagonal(3, determinant(rows)).flat();
        near([...Mat3.mul(matrix, adjugate)], expected, `A adj(A), ${label}`);
        near([...Mat3.mul(adjugate, matrix)], expected, `adj(A) A, ${label}`);
        cofactorMatrix.set(0, 0, 99);
        near([...adjugate], transpose(cofactors).flat(), `independent adjugate, ${label}`);
        adjugate.set(0, 0, 99);
        assert.deepEqual([...matrix], rows.flat());
    }
});

test('Mat3 getMinor and getCofactor reject invalid coordinates and keep calling the public get', () => {
    const rows = mat3Integer;
    const matrix = make(Mat3, rows);
    const invalid = [3, -1, 0.5, 1 / 3, NaN, Infinity, -Infinity, '1', null, undefined, 1n];
    for (const bad of invalid) {
        for (const [i, j] of [[bad, 0], [0, bad], [bad, 1], [1, bad], [bad, bad]]) {
            assert.throws(() => matrix.getMinor(i, j), RangeError);
            assert.throws(() => matrix.getCofactor(i, j), RangeError);
        }
    }
    assert.throws(() => matrix.getMinor(0, 3), RangeError);
    assert.throws(() => matrix.getCofactor(5, 5), RangeError);
    assert.equal(matrix.getMinor(-0, -0), matrix.getMinor(0, 0));
    assert.equal(matrix.getCofactor(-0, 1), matrix.getCofactor(0, 1));
    assert.deepEqual([...matrix], rows.flat());

    const calls = [];
    class Spy extends Mat3 {
        get(i, j) {
            calls.push([i, j]);
            return super.get(i, j);
        }
    }
    const spy = new Spy(...rows.flat());
    assert.equal(spy.getMinor(1, 1), matrix.getMinor(1, 1));
    assert.deepEqual(calls, [[0, 0], [0, 2], [2, 0], [2, 2]]);
    calls.length = 0;
    assert.throws(() => spy.getMinor(3, 1), RangeError);
    assert.throws(() => spy.getCofactor(1, 3), RangeError);
    assert.deepEqual(calls, []);
    near([...spy.adjugate], [...matrix.adjugate], 'adjugate through a subclass');
    near([...spy.inversed], [...matrix.inversed], 'inversed through a subclass');
});

test('Mat2 rotation and noncommuting composition act on column vectors', () => {
    const angle = Math.PI / 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const rotation = [[c, -s], [s, c]];
    const scaling = [[2, 0], [0, 3]];
    const a = make(Mat2, rotation);
    const b = make(Mat2, scaling);
    const input = [1, 0];
    near(apply(rowsOf(a, 2), input), [0, 1], 'positive quarter turn');
    const ab = apply(rowsOf(Mat2.mul(a, b), 2), input);
    const ba = apply(rowsOf(Mat2.mul(b, a), 2), input);
    near(ab, apply(rotation, apply(scaling, input)), 'rotation after scale');
    near(ba, apply(scaling, apply(rotation, input)), 'scale after rotation');
    near(ab, [0, 2], 'AB');
    near(ba, [0, 3], 'BA');
});

function rotation3(axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    switch (axis) {
        case 'X': return [[1, 0, 0], [0, c, -s], [0, s, c]];
        case 'Y': return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
        case 'Z': return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
        default: throw new Error(`Unknown rotation axis ${axis}`);
    }
}

test('Mat3 axis and Euler compositions follow RECOVERY-03A', () => {
    for (const [axis, input, expected] of [
        ['X', [0, 1, 0], [0, 0, 1]],
        ['Y', [1, 0, 0], [0, 0, -1]],
        ['Z', [1, 0, 0], [0, 1, 0]],
    ]) {
        const quarterTurn = make(Mat3, rotation3(axis, Math.PI / 2));
        near(apply(rowsOf(quarterTurn, 3), input), expected, `right-handed +${axis}`);
        near([...new Vec3(...input)[`rotate${axis}`](Math.PI / 2)], expected, `Vec3.rotate${axis}`);
    }

    const angles = [0.41, -0.73, 1.02];
    const input = [2.25, -3.5, 4.75];
    const [x, y, z] = angles;
    const rotations = { X: rotation3('X', x), Y: rotation3('Y', y), Z: rotation3('Z', z) };
    const results = new Map();
    for (const order of ['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX']) {
        const [first, second, third] = [...order].map(axis => rotations[axis]);
        const product = Mat3.mul(make(Mat3, third), make(Mat3, second)).mul(make(Mat3, first));
        const result = apply(rowsOf(product, 3), input);
        near(result, apply(third, apply(second, apply(first, input))), `${order} sequential application`);
        near(result, [...new Vec3(...input).rotationFromEuler(new Vec3(...angles), RotationPriority[order])], `${order} Vec3`);
        near(result, [...Quat.fromEuler(...angles, RotationPriority[order]).rotateVec3(new Vec3(...input))], `${order} Quat`);
        results.set(order, result);
    }
    assert.ok(Math.abs(results.get('XYZ')[0] - results.get('ZYX')[0]) > 0.1);
});
