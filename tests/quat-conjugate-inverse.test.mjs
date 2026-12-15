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

// --- EXPANSION-01A-F3: subnormal results ---------------------------------------------------
// Exact reference. A double is X · 2^-1074 for an integer X, so for q = (X_i · 2^-1074) the exact
// component of q* / |q|² in units of 2^-1074 is -X_i · 2^2148 / Σ X_j² (sign for the vector part).
// The correctly rounded result (ties to even) is an exact double when it is below 2^52 units;
// larger (normal-range) components return null. The implementation divides by a rounded |q|²,
// so results above 2^20 units are compared with a relative tolerance of 2^-51; below that exactly.
const UNIT = 2 ** -1074;
const toUnits = value => {
    const bits = new DataView(new ArrayBuffer(8));
    bits.setFloat64(0, Math.abs(value));
    const high = bits.getUint32(0), low = bits.getUint32(4);
    const exponent = (high >>> 20) & 0x7ff;
    const mantissa = (BigInt(high & 0xfffff) << 32n) | BigInt(low);
    const units = exponent === 0 ? mantissa : (mantissa | (1n << 52n)) << BigInt(exponent - 1);
    return value < 0 ? -units : units;
};
const exactInverse = components => {
    const units = components.map(toUnits);
    const lengthSquared = units.reduce((sum, X) => sum + X * X, 0n);
    return units.map((X, i) => {
        const numerator = (X < 0n ? -X : X) << 2148n;
        let n = numerator / lengthSquared;
        const remainder = numerator % lengthSquared;
        if (2n * remainder > lengthSquared || (2n * remainder === lengthSquared && n % 2n === 1n)) n += 1n;
        if (n >= 1n << 52n) return null;
        const magnitude = Number(n) * UNIT;
        const negative = (i < 3) === (X > 0n);
        return { value: X === 0n ? (i < 3 ? -0 : 0) : negative ? -magnitude : magnitude, units: Number(n) };
    });
};

const MIN = Number.MIN_VALUE;
const subnormalCases = [];
for (const small of [MIN, 2 * MIN, 3 * MIN, 5e-320, 1e-310, 2.2250738585072009e-308]) {
    for (const position of [0, 1, 2, 3]) {
        for (const sign of [1, -1]) {
            for (const rest of [0.75, -0.75, 1, 3]) {
                const q = [rest, -rest, rest, -rest];
                q[position] = sign * small;
                subnormalCases.push(q);
            }
        }
    }
}

test('F3: the reported case keeps the representable subnormal x', () => {
    const q = new Quat(MIN, 0.75, 0.75, 0.75);
    assert.equal(q.inversed.x, -MIN, 'inversed');
    assert.equal(q.clone.invert().x, -MIN, 'invert');
});

test('F3: subnormal components of every position and sign match the exact reference', () => {
    for (const q of subnormalCases) {
        const expected = exactInverse(q);
        for (const [mode, actual] of [['inversed', parts(make(q).inversed)], ['invert', parts(make(q).invert())]]) {
            actual.forEach((value, i) => {
                if (expected[i] === null) return;
                const tolerance = expected[i].units < 2 ** 20 ? 0 : expected[i].units * 2 ** -51 * UNIT;
                assert.ok(Math.abs(value - expected[i].value) <= tolerance,
                    `${mode} ${JSON.stringify(q)} component ${i}: ${value} != ${expected[i].value}`);
            });
        }
    }
});

test('F3: results straddling the direct and scaled computation ranges stay accurate', () => {
    // |q|² near 1e300 and 1e-250, where an implementation may switch strategy.
    for (const m of [0.999e150, 1e150, 1.001e150, 0.999e-125, 1e-125, 1.001e-125, 3e-100, 7e100]) {
        for (const q of [[0, 0, 0, m], [m, 0, 0, 0], [m, -m, m, -m]]) {
            const length2 = q.reduce((sum, v) => sum + (v / m) ** 2, 0) * m; // |q|² / m
            const expected = q.map((v, i) => (i < 3 ? -v : v) / length2 / m);
            close(parts(make(q).inversed), expected, 1e-14, `m=${m} ${JSON.stringify(q)}`);
        }
    }
});

test('F3: subnormal results are also kept on the scaled path (|q|² outside the direct range)', () => {
    const cases = [
        [1.1e150, 1e-20, 0, 0],          // |q|² ≈ 1.2e300 is above the direct range; x/|q|² ≈ 8e-321 is subnormal
        [1.5e160, -1e-30, 2e-300, 1e150], // |q|² overflows
        [1e-130, 5e-324, 0, 0],            // |q|² ≈ 1e-260 is below the direct range
        [3e-130, 0, -1e-322, 4e-130],
    ];
    for (const q of cases) {
        const expected = exactInverse(q);
        for (const actual of [parts(make(q).inversed), parts(make(q).invert())]) {
            actual.forEach((value, i) => {
                if (expected[i] === null) return;
                const tolerance = expected[i].units < 2 ** 20 ? 0 : expected[i].units * 2 ** -51 * UNIT;
                assert.ok(Math.abs(value - expected[i].value) <= tolerance, `${JSON.stringify(q)} component ${i}: ${value} != ${expected[i].value}`);
            });
        }
    }
});
