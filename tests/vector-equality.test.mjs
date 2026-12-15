import assert from 'node:assert/strict';
import test from 'node:test';
import { IntVec2, IntVec3, IntVec4, Vec2, Vec3, Vec4 } from '../dist/vec.js';

// EXPANSION-01C (ISS-02): equals() is exact (===) and equalsApprox() is a per-component
// absolute-error comparison, `a === b || Math.abs(a - b) <= epsilon`, on all six vector classes.

const axes = ['x', 'y', 'z', 'w'];
const real = { 2: Vec2, 3: Vec3, 4: Vec4 };
const integer = { 2: IntVec2, 3: IntVec3, 4: IntVec4 };
const all = [[Vec2, 2], [Vec3, 3], [Vec4, 4], [IntVec2, 2], [IntVec3, 3], [IntVec4, 4]];
const pad = (values, dim) => Array.from({ length: dim }, (_, i) => values[i] ?? 0);
const point = values => Object.fromEntries(values.map((value, i) => [axes[i], value]));
// A structural operand with junk in every component above the dimension.
const operand = (dim, values) => Object.freeze(point([...pad(values, dim), ...[91, 92].slice(0, 4 - dim)]));
const withComponent = (dim, base, index, value) => operand(dim, pad(base, dim).map((v, i) => (i === index ? value : v)));
const snapshot = vector => [...vector];

for (const [Vector, dim] of all) {
    const isInt = Vector.name.startsWith('Int');
    const base = [3, -5, 7, 11];
    const make = values => new Vector(...pad(values, dim));

    test(`${Vector.name}.equals is exact on every used component`, () => {
        const a = make(base);
        assert.equal(a.equals(operand(dim, base)), true);
        assert.equal(a.equals(make(base)), true);
        assert.equal(a.equals(a), true);
        for (let i = 0; i < dim; i++) {
            assert.equal(a.equals(withComponent(dim, base, i, pad(base, dim)[i] + 1)), false, `component ${i}`);
        }
    });

    test(`${Vector.name}.equals has no tolerance and no epsilon parameter`, () => {
        const zero = Vector.zero;
        for (let i = 0; i < dim; i++) {
            assert.equal(zero.equals(withComponent(dim, [], i, 0.5e-6)), false);
            assert.equal(zero.equals(withComponent(dim, [], i, 1e-300)), false);
        }
        assert.equal(Vector.prototype.equals.length, 1);
        assert.equal(zero.equals(zero), true);
    });

    test(`${Vector.name}.equals ignores components above its dimension and keeps signed zero equal`, () => {
        const a = make(base);
        assert.equal(a.equals(operand(dim, base)), true);
        assert.equal(Vector.zero.equals(operand(dim, Array(dim).fill(-0))), true);
        assert.equal(make(Array(dim).fill(-0)).equals(operand(dim, Array(dim).fill(0))), true);
    });

    test(`${Vector.name} comparisons do not change the receiver or the operand`, () => {
        const a = make(base);
        const before = snapshot(a);
        const other = operand(dim, [3, -5.25, 7, 11]);
        a.equals(other);
        a.equalsApprox(other);
        a.equalsApprox(other, 1);
        assert.deepEqual(snapshot(a), before);
        assert.deepEqual({ ...other }, { ...operand(dim, [3, -5.25, 7, 11]) });
    });

    test(`${Vector.name}.equalsApprox: default epsilon is 1e-6 and the bound is inclusive`, () => {
        const zero = Vector.zero;
        for (let i = 0; i < dim; i++) {
            const at = value => zero.equalsApprox(withComponent(dim, [], i, value));
            assert.equal(at(0.5e-6), true, `inside ${i}`);
            assert.equal(at(-0.5e-6), true);
            assert.equal(at(1e-6), true, `exactly epsilon ${i}`);
            assert.equal(at(-1e-6), true);
            assert.equal(at(2e-6), false, `outside ${i}`);
            assert.equal(at(-2e-6), false);
        }
    });

    test(`${Vector.name}.equalsApprox: custom epsilon, per component, inclusive`, () => {
        const zero = Vector.zero;
        for (let i = 0; i < dim; i++) {
            const at = (value, epsilon) => zero.equalsApprox(withComponent(dim, [], i, value), epsilon);
            assert.equal(at(0.25, 0.5), true);
            assert.equal(at(0.5, 0.5), true);
            assert.equal(at(-0.5, 0.5), true);
            assert.equal(at(0.5000000000000001, 0.5), false);
            assert.equal(at(1e-6, 1e-7), false);
            assert.equal(at(1e-7, 1e-7), true);
        }
    });

    test(`${Vector.name}.equalsApprox: a failing component fails the comparison wherever it is`, () => {
        const a = make(base);
        for (let i = 0; i < dim; i++) {
            assert.equal(a.equalsApprox(withComponent(dim, base, i, pad(base, dim)[i] + 0.4), 0.5), true);
            assert.equal(a.equalsApprox(withComponent(dim, base, i, pad(base, dim)[i] + 0.6), 0.5), false);
        }
    });

    test(`${Vector.name}.equalsApprox compares components, not Euclidean distance`, () => {
        // Every component is within 0.6 but the Euclidean distance is 0.6 * sqrt(dim) > 0.6.
        const near = operand(dim, Array(dim).fill(0.6));
        assert.equal(Vector.zero.equalsApprox(near, 0.6), true);
        assert.equal(Vector.zero.equalsApprox(near, 0.5999999999999999), false);
        // Distance-based tolerance would accept this (0.3 * sqrt(dim) < 0.6) and so would a component test.
        assert.equal(Vector.zero.equalsApprox(operand(dim, Array(dim).fill(0.3)), 0.6), true);
    });

    test(`${Vector.name}.equalsApprox: epsilon 0 and -0 behave like equals`, () => {
        const a = make(base);
        const samples = [base, [3, -5, 7, 11.000000000000002], [3, -5.5, 7, 11], [3, -5, 7, 11]];
        for (const values of samples) {
            const other = operand(dim, values);
            assert.equal(a.equalsApprox(other, 0), a.equals(other));
            assert.equal(a.equalsApprox(other, -0), a.equals(other));
        }
        assert.equal(a.equalsApprox(a, 0), true);
        assert.equal(Vector.zero.equalsApprox(operand(dim, Array(dim).fill(-0)), -0), true);
    });

    test(`${Vector.name}.equalsApprox: invalid epsilon throws RangeError even when the result is trivial`, () => {
        const a = make(base);
        const same = operand(dim, base);
        const far = operand(dim, [100, 100, 100, 100]);
        for (const epsilon of [-1, -1e-300, -Number.MIN_VALUE, NaN, Infinity, -Infinity]) {
            assert.throws(() => a.equalsApprox(same, epsilon), RangeError, `same ${epsilon}`);
            assert.throws(() => a.equalsApprox(a, epsilon), RangeError, `self ${epsilon}`);
            assert.throws(() => a.equalsApprox(far, epsilon), RangeError, `far ${epsilon}`);
        }
        assert.throws(() => a.equalsApprox(operand(dim, [NaN, NaN, NaN, NaN]), NaN), RangeError);
        assert.equal(a.equalsApprox(same, Number.MAX_VALUE), true);
        assert.equal(a.equalsApprox(same, undefined), true);
    });

    test(`${Vector.name}.equalsApprox: Number.MIN_VALUE and subnormal differences are exact`, () => {
        const zero = Vector.zero;
        for (let i = 0; i < dim; i++) {
            const at = (value, epsilon) => zero.equalsApprox(withComponent(dim, [], i, value), epsilon);
            assert.equal(at(Number.MIN_VALUE, 0), false);
            assert.equal(at(Number.MIN_VALUE, Number.MIN_VALUE), true);
            assert.equal(at(2 * Number.MIN_VALUE, Number.MIN_VALUE), false);
            assert.equal(at(1e-310, 1e-310), true);
            assert.equal(at(1e-310, 1e-311), false);
        }
    });

    test(`${Vector.name}: NaN and infinite operand components`, () => {
        const a = make(base);
        const zero = Vector.zero;
        for (let i = 0; i < dim; i++) {
            const nan = withComponent(dim, base, i, NaN);
            assert.equal(a.equals(nan), false);
            assert.equal(a.equalsApprox(nan), false);
            assert.equal(a.equalsApprox(nan, Number.MAX_VALUE), false);
            for (const infinity of [Infinity, -Infinity]) {
                const other = withComponent(dim, base, i, infinity);
                assert.equal(a.equals(other), false);
                assert.equal(a.equalsApprox(other, Number.MAX_VALUE), false);
                assert.equal(zero.equals(withComponent(dim, [], i, infinity)), false);
            }
        }
        // A NaN operand never equals anything, itself included, and an Infinity operand does not
        // equal a finite receiver even with the largest epsilon.
        const nanOperand = operand(dim, [NaN, NaN, NaN, NaN]);
        assert.equal(zero.equals(nanOperand), false);
        assert.equal(zero.equalsApprox(nanOperand, 1), false);
    });

    test(`${Vector.name}.equalsApprox: overflowing differences are unequal, not NaN-tolerated`, () => {
        const a = make(Array(dim).fill(-Number.MAX_VALUE));
        const other = operand(dim, Array(dim).fill(Number.MAX_VALUE));
        // Integer receivers store -MAX_VALUE as Int32 0; the operand is the real number.
        if (!isInt) {
            assert.equal(a.equals(other), false);
            assert.equal(a.equalsApprox(other, Number.MAX_VALUE), false);
            assert.equal(a.equalsApprox(a.toObject(), 0), true);
        }
        // The difference |0 - MAX_VALUE| is MAX_VALUE, which does not overflow and is within epsilon.
        assert.equal(Vector.zero.equalsApprox(other, Number.MAX_VALUE), true);
        assert.equal(Vector.zero.equalsApprox(other, Number.MAX_VALUE / 2), false);
    });
}

for (const dim of [2, 3, 4]) {
    const Vector = real[dim];
    test(`Vec${dim}: non-finite components follow ===`, () => {
        for (let i = 0; i < dim; i++) {
            for (const infinity of [Infinity, -Infinity]) {
                const values = Array(dim).fill(0);
                values[i] = infinity;
                const v = new Vector(...values);
                assert.equal(v.equals(operand(dim, values)), true, `${infinity} equals itself at ${i}`);
                assert.equal(v.equalsApprox(operand(dim, values), 0), true);
                assert.equal(v.equalsApprox(operand(dim, values)), true);
                const flipped = [...values];
                flipped[i] = -infinity;
                assert.equal(v.equals(operand(dim, flipped)), false);
                assert.equal(v.equalsApprox(operand(dim, flipped), Number.MAX_VALUE), false);
                const finite = [...values];
                finite[i] = Number.MAX_VALUE;
                assert.equal(v.equals(operand(dim, finite)), false);
                assert.equal(v.equalsApprox(operand(dim, finite), Number.MAX_VALUE), false);
            }
            const nan = Array(dim).fill(0);
            nan[i] = NaN;
            const v = new Vector(...nan);
            assert.equal(v.equals(v), false, 'object identity must not short-circuit NaN');
            assert.equal(v.equalsApprox(v), false);
            assert.equal(v.equalsApprox(v, 0), false);
            assert.equal(v.equals(operand(dim, nan)), false);
            assert.equal(v.equalsApprox(operand(dim, nan), Number.MAX_VALUE), false);
        }
    });

    test(`Vec${dim}: Number.MAX_VALUE and difference overflow`, () => {
        const max = Number.MAX_VALUE;
        for (let i = 0; i < dim; i++) {
            const at = value => {
                const values = Array(dim).fill(0);
                values[i] = value;
                return values;
            };
            const v = new Vector(...at(max));
            assert.equal(v.equals(operand(dim, at(max))), true);
            assert.equal(v.equalsApprox(operand(dim, at(max)), 0), true);
            assert.equal(v.equalsApprox(operand(dim, at(max * 0.5)), max), true);
            assert.equal(v.equalsApprox(operand(dim, at(-max)), max), false); // |max - -max| overflows to Infinity
            assert.equal(v.equals(operand(dim, at(-max))), false);
            assert.equal(v.equalsApprox(operand(dim, at(max * (1 - 2 ** -52))), 2 ** 972), true);
            assert.equal(v.equalsApprox(operand(dim, at(max * (1 - 2 ** -52))), 2 ** 971), false);
        }
    });
}

for (const dim of [2, 3, 4]) {
    const Vector = integer[dim];
    test(`IntVec${dim}: comparison uses the stored Int32 receiver and the unmodified operand`, () => {
        const a = new Vector(...pad([2.9, -1.1, 5, 8], dim)); // stored as floor: 2, -2, 5, 8
        assert.deepEqual(snapshot(a), pad([2, -2, 5, 8], dim));
        assert.equal(a.equals(operand(dim, [2, -2, 5, 8])), true);
        assert.equal(a.equals(operand(dim, [2.9, -1.1, 5, 8])), false, 'operand is not floored');
        assert.equal(a.equalsApprox(operand(dim, [2.5, -1.5, 5, 8]), 0.5), true);
        assert.equal(a.equalsApprox(operand(dim, [2.5, -1.5, 5, 8]), 0.4999999999999999), false);
        assert.equal(a.equalsApprox(operand(dim, [2.5, -2.5, 5, 8]), 0.5), true);
        assert.equal(a.equalsApprox(operand(dim, [2.1, -2.2, 5, 8])), false);
        assert.equal(a.equalsApprox(operand(dim, [2 + 1e-7, -2, 5, 8])), true);
        for (let i = 0; i < dim; i++) {
            assert.equal(a.equalsApprox(withComponent(dim, [2, -2, 5, 8], i, pad([2, -2, 5, 8], dim)[i] + 0.25), 0.25), true);
        }
    });

    test(`IntVec${dim}: non-finite constructor input is stored as 0, a non-finite operand is compared as given`, () => {
        const stored = new Vector(...Array(dim).fill(Infinity));
        assert.deepEqual(snapshot(stored), Array(dim).fill(0));
        assert.equal(stored.equals(operand(dim, Array(dim).fill(0))), true);
        assert.equal(stored.equals(operand(dim, Array(dim).fill(Infinity))), false);
        assert.equal(stored.equalsApprox(operand(dim, Array(dim).fill(Infinity)), Number.MAX_VALUE), false);
        const nan = new Vector(...Array(dim).fill(NaN));
        assert.equal(nan.equals(operand(dim, Array(dim).fill(0))), true, 'NaN is stored as 0');
        assert.equal(nan.equals(operand(dim, Array(dim).fill(NaN))), false);
    });
}

// Deterministic pseudo-random properties (mulberry32, fixed seed).
function rng(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

test('seeded properties: symmetry, identity, epsilon 0 equivalence, monotonicity, immutability, shared policy', () => {
    const random = rng(0x1c01);
    const sample = () => {
        const kind = random();
        if (kind < 0.2) return Math.round(random() * 8 - 4);
        if (kind < 0.4) return Math.round(random() * 8 - 4) + (random() < 0.5 ? 1e-6 : -1e-6);
        if (kind < 0.5) return (random() - 0.5) * 1e-12;
        return (random() - 0.5) * 20;
    };
    const epsilons = [0, -0, 1e-12, 1e-6, 0.25, 1, 1e3, Number.MAX_VALUE];
    for (const [Vector, dim] of all) {
        for (let n = 0; n < 400; n++) {
            const aValues = Array.from({ length: dim }, sample);
            const bValues = aValues.map(v => (random() < 0.5 ? v : v + (random() - 0.5) * (random() < 0.5 ? 1e-6 : 3)));
            const a = new Vector(...aValues);
            const b = new Vector(...bValues);
            const aBefore = snapshot(a);
            const bBefore = snapshot(b);
            const bObject = b.toObject();
            assert.equal(a.equals(a), true);
            assert.equal(a.equalsApprox(a), true);
            assert.equal(a.equals(b), b.equals(a));
            let previous = a.equals(bObject);
            assert.equal(a.equalsApprox(bObject, 0), previous);
            for (const epsilon of epsilons) {
                const result = a.equalsApprox(bObject, epsilon);
                assert.equal(result, b.equalsApprox(a.toObject(), epsilon), 'symmetry');
                if (previous) assert.equal(result, true, 'larger epsilon must keep a true result');
                previous = result;
                // Reference: independent per-component formulation.
                const expected = Array.from({ length: dim }, (_, i) => snapshot(a)[i] === bObject[axes[i]]
                    || Math.abs(snapshot(a)[i] - bObject[axes[i]]) <= epsilon).every(Boolean);
                assert.equal(result, expected);
            }
            assert.deepEqual(snapshot(a), aBefore);
            assert.deepEqual(snapshot(b), bBefore);
        }
    }
    // The same inputs give the same answers on every dimension's real and integer class.
    for (let n = 0; n < 200; n++) {
        const values = Array.from({ length: 4 }, () => Math.round(random() * 6 - 3));
        const noise = values.map(v => v + (random() < 0.5 ? 0 : (random() - 0.5) * 2e-6));
        for (const epsilon of [0, 1e-6, 5e-7]) {
            for (const dim of [2, 3, 4]) {
                const operandValue = operand(dim, noise);
                assert.equal(new real[dim](...values.slice(0, dim)).equalsApprox(operandValue, epsilon),
                    new integer[dim](...values.slice(0, dim)).equalsApprox(operandValue, epsilon));
            }
        }
    }
});

test('documented numerical limit: the difference is rounded before it is compared with epsilon', () => {
    // The exact difference 1 + 2^-60 exceeds epsilon 1, but its double rounding is exactly 1.
    // No rational arithmetic is added to the product code; the limit is documented instead.
    for (const Vector of [Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4]) {
        const dim = Vector.name.endsWith('2') ? 2 : Vector.name.endsWith('3') ? 3 : 4;
        assert.equal(new Vector(...pad([1], dim)).equalsApprox(operand(dim, [-(2 ** -60)]), 1), true, Vector.name);
    }
});

// EXPANSION-01C-F2: IntVec2/3/4 compare through their public x/y/z/w accessors (as 1.6.0 did), so
// a subclass overriding an accessor changes equals() and equalsApprox() consistently.
for (const [Vector, dim] of [[IntVec2, 2], [IntVec3, 3], [IntVec4, 4]]) {
    test(`IntVec${dim}: equals and equalsApprox read the public accessors`, () => {
        for (let i = 0; i < dim; i++) {
            const key = axes[i];
            const reads = [];
            class Shifted extends Vector {
                get [key]() {
                    reads.push(key);
                    return super[key] + 10;
                }
                set [key](value) {
                    super[key] = value;
                }
            }
            const shifted = new Shifted(...Array(dim).fill(1));
            const plain = operand(dim, Array(dim).fill(1));
            const lifted = withComponent(dim, Array(dim).fill(1), i, 11);
            assert.equal(shifted.equals(plain), false, `component ${i}`);
            assert.equal(shifted.equals(lifted), true);
            assert.equal(shifted.equalsApprox(plain, 0), false);
            assert.equal(shifted.equalsApprox(lifted, 0), true);
            assert.equal(shifted.equalsApprox(plain, 10), true);
            assert.equal(shifted.equalsApprox(plain, 9.5), false);
            reads.length = 0;
            shifted.equalsApprox(lifted, 0);
            assert.equal(reads.length, 1, 'receiver accessor is read once');
        }
    });

    test(`IntVec${dim}: each operand component is read at most once`, () => {
        for (const method of ['equals', 'equalsApprox']) {
            for (const epsilon of [undefined, 0, 1]) {
                const counts = { x: 0, y: 0, z: 0, w: 0 };
                const spy = {};
                for (const key of axes.slice(0, dim)) {
                    Object.defineProperty(spy, key, { get() { counts[key]++; return 1.5; } });
                }
                const receiver = new Vector(...Array(dim).fill(1));
                if (method === 'equals') receiver.equals(spy); else receiver.equalsApprox(spy, epsilon);
                for (const key of axes.slice(0, dim)) assert.ok(counts[key] <= 1, `${method} ${key} read ${counts[key]} times`);
                assert.equal(counts.w + counts.z <= 2, true);
            }
        }
    });

    test(`IntVec${dim}: equalsApprox(vec, 0) matches equals(vec) with overridden accessors`, () => {
        class Floor extends Vector {
            get x() { return Math.round(super.x / 2); }
            set x(value) { super.x = value; }
        }
        for (const x of [0, 1, 2, 3]) {
            const a = new Floor(...pad([x, 4], dim));
            for (const other of [[0], [1], [2], [1.5]].map(v => operand(dim, [...v, 4]))) {
                assert.equal(a.equalsApprox(other, 0), a.equals(other));
            }
        }
    });
}
