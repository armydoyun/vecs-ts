import assert from 'node:assert/strict';
import test from 'node:test';
import { IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat, Vec2, Vec3, Vec4 } from '../dist/vec.js';

// These tests pin the observable behavior that the RECOVERY-04B optimizations
// must keep: the fixed TypedArray storage and the floor-then-Int32 policy of the integer vectors.
// (The former Mat3 inverse bit-pattern contracts were replaced in EXPANSION-02C.)

const seed = 0x04b5eed;
function generator(start) {
    let state = start >>> 0;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

const bits = new Float64Array(1);
const words = new Uint32Array(bits.buffer);
const bitsOf = value => {
    bits[0] = value;
    return `${words[1].toString(16)}:${words[0].toString(16)}`;
};
function assertSameBits(actual, expected, label) {
    assert.deepEqual([...actual].map(bitsOf), [...expected].map(bitsOf), label);
}

// Rows are strictly diagonally dominant, so every sample is nonsingular.
function dominantRows(next) {
    const rows = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (next() - 0.5) * 8));
    rows.forEach((row, i) => {
        const others = row.reduce((sum, value, j) => sum + (i === j ? 0 : Math.abs(value)), 0);
        row[i] = (i % 2 === 0 ? 1 : -1) * (others + 1 + next());
    });
    return rows.flat();
}

// A subclass that counts how often the public cofactor machinery is reached.
// The inverse must not reach it at all (EXPANSION-02C).
class CountingMat3 extends Mat3 {
    adjugateReads = 0;
    cofactorCalls = 0;
    get adjugate() {
        this.adjugateReads++;
        return super.adjugate;
    }
    getCofactor(i, j) {
        this.cofactorCalls++;
        return super.getCofactor(i, j);
    }
}

// EXPANSION-02C (owner-approved A) replaced the adjugate/determinant based Mat3 inverse. The former contracts on
// division-vs-reciprocal bits, NaN without exception, and adjugate read counts no longer apply; they are replaced by
// the checks below. Results now agree between invert() and inversed, and no overridable member is consulted.
test('Mat3.invert and inversed return identical bits and the same independent result', () => {
    const next = generator(seed);
    const samples = Array.from({ length: 64 }, () => dominantRows(next));
    samples.push(
        [2, 0, 0, 0, 4, 0, 0, 0, 8],
        [0, 1, 0, 1, 0, 0, 0, 0, 1],
        [1e-100, 0, 0, 0, 1e-100, 0, 0, 0, 1e-100],
        [1e200, 0, 0, 0, 1e200, 0, 0, 0, 1e200],
        [-0, 1, -0, 3, -0, 5, 7, 8, -0],
        [1, 2, 3, 0, 1, 4, 5, 6, 0],
    );
    for (const [index, entries] of samples.entries()) {
        const original = new Mat3(...entries);
        const copy = original.inversed;
        assertSameBits(original, entries, `inversed leaves the receiver intact, sample ${index}`);
        const receiver = new Mat3(...entries);
        assert.equal(receiver.invert(), receiver);
        assertSameBits(receiver, copy, `invert equals inversed, sample ${index}`);
        assert.notEqual(copy, receiver);
    }
});

test('Mat3.invert with a NaN component throws RangeError and leaves the receiver unchanged', () => {
    const entries = [NaN, 1, 2, 3, 4, 5, 6, 7, 8];
    const receiver = new Mat3(...entries);
    assert.throws(() => receiver.invert(), RangeError);
    assert.throws(() => receiver.inversed, RangeError);
    assertSameBits(receiver, entries, 'NaN receiver after failure');
});

test('Mat3.invert on a singular matrix throws without changing the receiver or reading overridable members', () => {
    for (const entries of [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 2, 3, 1, 2, 3, 0, 1, 0],
    ]) {
        const receiver = new CountingMat3(...entries);
        assert.throws(() => receiver.invert(), Error);
        assertSameBits(receiver, entries, 'receiver after failure');
        assert.equal(receiver.adjugateReads, 0);
        assert.equal(receiver.cofactorCalls, 0);
    }
    // 1e-200 I used to be rejected because its determinant underflows; its inverse 1e200 I is finite.
    const tiny = new CountingMat3(1e-200, 0, 0, 0, 1e-200, 0, 0, 0, 1e-200);
    assert.deepEqual([...tiny.invert()], [1e200, 0, 0, 0, 1e200, 0, 0, 0, 1e200]);
});

// The exact integer inverse of [1,2,3,0,1,4,5,6,0], compared on the raw values with a 1e-12 tolerance.
function assertNearInverse(actual) {
    const expected = [-24, 18, 5, 20, -15, -4, -5, 4, 1];
    [...actual].forEach((value, index) => {
        assert.ok(Math.abs(value - expected[index]) <= 1e-12 * Math.max(1, Math.abs(expected[index])),
            `[${index}]: ${value} ≈ ${expected[index]}`);
    });
}

test('Mat3 inverse does not read the adjugate or cofactors, in either form', () => {
    const entries = [1, 2, 3, 0, 1, 4, 5, 6, 0];
    const inverting = new CountingMat3(...entries);
    inverting.invert();
    assert.equal(inverting.adjugateReads, 0);
    assert.equal(inverting.cofactorCalls, 0);
    assertNearInverse(inverting);

    const copying = new CountingMat3(...entries);
    const inverse = copying.inversed;
    assert.equal(copying.adjugateReads, 0);
    assert.equal(copying.cofactorCalls, 0);
    assertNearInverse(inverse);
});

test('Mat3 adjugate, minors and cofactors keep their public behavior', () => {
    const matrix = new Mat3(1, 2, 3, 0, 1, 4, 5, 6, 0);
    assert.deepEqual([...matrix.adjugate], [-24, 18, 5, 20, -15, -4, -5, 4, 1]);
    assert.deepEqual([...matrix.cofactorMatrix], [-24, 20, -5, 18, -15, 4, 5, -4, 1]);
    assert.equal(matrix.getMinor(0, 0), -24);
    assert.equal(matrix.getCofactor(0, 1), 20);
    assert.notEqual(matrix.adjugate, matrix.adjugate, 'the getter is not cached');
});

const storage = [
    [Vec2, Float64Array, 2], [Vec3, Float64Array, 3], [Vec4, Float64Array, 4],
    [Quat, Float64Array, 4], [Mat2, Float64Array, 4], [Mat3, Float64Array, 9],
    [IntVec2, Int32Array, 2], [IntVec3, Int32Array, 3], [IntVec4, Int32Array, 4],
];
for (const [Class, Storage, length] of storage) {
    test(`${Class.name} keeps one ${Storage.name} of length ${length}, fully written by its constructor`, () => {
        const next = generator(seed ^ length);
        const integer = Storage === Int32Array;
        const inputs = Array.from({ length }, () => (next() - 0.5) * 64);
        const instance = new Class(...inputs);
        assert.deepEqual(Object.getOwnPropertyNames(instance), ['values']);
        assert.equal(instance.values.constructor, Storage);
        assert.equal(instance.values.length, length);
        assert.equal(instance.values.byteOffset, 0);
        assert.equal(instance.values.buffer.byteLength, length * Storage.BYTES_PER_ELEMENT);
        const expected = integer ? inputs.map(value => Math.floor(value) | 0) : inputs;
        assertSameBits(instance.values, expected, 'stored components');
        assert.notEqual(new Class(...inputs).values.buffer, instance.values.buffer);

        // A previous instance never leaks into a later one: -0, NaN and the
        // infinities are stored exactly as the typed array converts them.
        const special = [-0, NaN, Infinity, -Infinity, 0, -1, 1, 2 ** 53, 1e-320].slice(0, length);
        const stored = new Class(...special).values;
        const reference = new Storage(special);
        assertSameBits(stored, reference, 'special values');
    });
}

const int32 = value => new Int32Array([Math.floor(value)])[0];
const edges = [
    0, -0, 0.5, -0.5, 1, -1, -1.2, 1.9, 2 ** 31 - 0.5, 2 ** 31, 2 ** 31 + 0.75, -(2 ** 31) - 0.5,
    2 ** 32 + 3.9, -(2 ** 32) - 0.1, 2 ** 53, -(2 ** 53), 1e300, -1e300, Number.MIN_VALUE, NaN, Infinity, -Infinity,
];
const likeKeys = ['x', 'y', 'z', 'w'];
for (const [Vector, dimension] of [[IntVec2, 2], [IntVec3, 3], [IntVec4, 4]]) {
    test(`${Vector.name} quantizes every factory and setter as floor then Int32`, () => {
        const next = generator(seed + dimension);
        const randoms = Array.from({ length: 200 }, () => (next() - 0.5) * 2 ** (next() * 40));
        for (const value of [...edges, ...randoms]) {
            const expected = Array(dimension).fill(int32(value));
            const label = String(value);
            assert.deepEqual([...new Vector(...expected.map(() => value))], expected, `new ${label}`);
            assert.deepEqual([...Vector.fromScalar(value)], expected, `fromScalar ${label}`);
            assert.deepEqual([...Vector.fromArray(expected.map(() => value))], expected, `fromArray ${label}`);
            assert.deepEqual([...Vector.from(Object.fromEntries(likeKeys.slice(0, dimension).map(key => [key, value])))],
                expected, `from ${label}`);
            assert.deepEqual([...Vector.fromString(`(${expected.map(() => value).join(', ')})`)],
                expected.map(() => Number.isNaN(value) ? 0 : int32(Number(String(value)))), `fromString ${label}`);
            const target = Vector.fromScalar(0);
            for (let index = 0; index < dimension; index++) {
                target[index] = value;
                assert.equal(target[index], int32(value), `[${index}] setter ${label}`);
            }
            target.x = value;
            assert.equal(target.x, int32(value), `x setter ${label}`);
        }
    });

    test(`${Vector.name} fills missing trailing components with 0 in from and fromArray`, () => {
        assert.deepEqual([...Vector.from({ x: 1.5, y: -1.5 })], [1, -2, 0, 0].slice(0, dimension));
        assert.deepEqual([...Vector.fromArray([1.5, -1.5])], [1, -2, 0, 0].slice(0, dimension));
        assert.deepEqual([...Vector.fromArray([1.5, -1.5, 2.5, -2.5])], [1, -2, 2, -3].slice(0, dimension));
    });

    test(`${Vector.name} coerces each non-number input once per component`, () => {
        const calls = [];
        const probe = (name, value) => ({ valueOf() { calls.push(name); return value; } });
        const entry = (name, value) => probe(name, value);
        const reads = [];
        const like = Object.fromEntries(likeKeys.slice(0, dimension).map((key, index) => [key, entry(key, index + 0.5)]));
        const fresh = () => { calls.length = 0; reads.length = 0; };

        fresh();
        assert.deepEqual([...Vector.from(like)], [0, 1, 2, 3].slice(0, dimension));
        assert.deepEqual(calls, likeKeys.slice(0, dimension), 'from');
        fresh();
        assert.deepEqual([...Vector.fromArray(Object.values(like))], [0, 1, 2, 3].slice(0, dimension));
        assert.deepEqual(calls, likeKeys.slice(0, dimension), 'fromArray');
        fresh();
        assert.deepEqual([...new Vector(...Object.values(like))], [0, 1, 2, 3].slice(0, dimension));
        assert.deepEqual(calls, likeKeys.slice(0, dimension), 'constructor');
        fresh();
        assert.deepEqual([...Vector.fromScalar(entry('s', 2.5))], Array(dimension).fill(2));
        assert.deepEqual(calls, ['s'], 'fromScalar');
        fresh();
        const target = Vector.fromScalar(0);
        target.x = entry('x', -0.5);
        assert.equal(target.x, -1);
        assert.deepEqual(calls, ['x'], 'setter');
    });
}
