import assert from 'node:assert/strict';
import test from 'node:test';
import { Vec2, Vec3, Vec4 } from '../dist/vec.js';

// EXPANSION-01B: Vec2/3/4.angleTo is the unsigned angle in radians, as a scalar.
// References are independent of the implementation (atan of a known tangent, and
// Kahan's half-angle formula), never the implementation's atan2(wedge, dot).

const axes = ['x', 'y', 'z', 'w'];
const classes = { 2: Vec2, 3: Vec3, 4: Vec4 };
const dims = [2, 3, 4];
const pad = (values, dim) => Array.from({ length: dim }, (_, i) => values[i] ?? 0);
const point = values => Object.fromEntries(values.map((value, i) => [axes[i], value]));
const make = (dim, values) => new classes[dim](...pad(values, dim));
// Operand carries junk in every component the dimension must ignore.
const operand = (dim, values) => Object.freeze(point([...pad(values, dim), ...[91, 92].slice(0, 4 - dim)]));
const angle = (dim, a, b) => make(dim, a).angleTo(operand(dim, b));

function within(actual, expected, tolerance, label) {
    assert.equal(typeof actual, 'number', label);
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected} (tol ${tolerance})`);
}

// Place the 2D pattern (p, q) on axes (i, j) of a dim-dimensional space.
const onAxes = (dim, i, j, p, q) => {
    const values = Array(dim).fill(0);
    values[i] = p;
    values[j] = q;
    return values;
};
const axisPairs = dim => dims.includes(dim)
    ? [...Array(dim).keys()].flatMap(i => [...Array(dim).keys()].filter(j => j !== i).map(j => [i, j]))
    : [];

for (const dim of dims) {
    test(`Vec${dim}.angleTo: analytic angles and scalar type`, () => {
        for (const [label, a, b, expected] of [
            ['same direction', [1, 6], [1, 6], 0],
            ['scaled same direction', [1, 6], [3, 18], 0],
            ['opposite direction', [1, 6], [-1, -6], Math.PI],
            ['orthogonal', [1, 6], [-6, 1], Math.PI / 2],
            ['pi/4', [0, 2], [1, 1], Math.PI / 4],
            ['pi/3', [1, 0], [1, Math.sqrt(3)], Math.PI / 3],
            ['3 pi/4', [1, 0], [-1, 1], 3 * Math.PI / 4],
        ]) {
            within(angle(dim, a, b), expected, 1e-15 * 4, `Vec${dim} ${label}`);
            within(angle(dim, b, a), expected, 1e-15 * 4, `Vec${dim} ${label} swapped`);
        }
    });

    test(`Vec${dim}.angleTo: receiver and operand are not modified, self angle is 0`, () => {
        const values = pad([3, -4, 5, -6], dim);
        const receiver = make(dim, values);
        const frozen = operand(dim, [2, 7, -1, 3]);
        const before = JSON.stringify(frozen);
        receiver.angleTo(frozen);
        assert.deepEqual([...receiver], values);
        assert.equal(JSON.stringify(frozen), before);
        assert.equal(receiver.angleTo(receiver), 0);
        assert.equal(receiver.angleTo(make(dim, values)), 0);
    });

    test(`Vec${dim}.angleTo: zero vectors give +0, signed zeros ignored`, () => {
        const unit = make(dim, [1, 2, 3, 4]);
        assert.ok(Object.is(make(dim, [0]).angleTo(operand(dim, [0])), 0));
        assert.ok(Object.is(make(dim, [0]).angleTo(operand(dim, [1, 6])), 0));
        assert.ok(Object.is(unit.angleTo(operand(dim, [0])), 0));
        assert.ok(Object.is(unit.angleTo(operand(dim, [-0, -0, -0, -0])), 0));
        assert.ok(Object.is(make(dim, [-0, -0, -0, -0]).angleTo(operand(dim, [-0, -0, -0, -0])), 0));
        assert.ok(Object.is(angle(dim, [-0, 1], [0, 1]), 0));
        assert.ok(Object.is(angle(dim, [1, -0], [1, 0]), 0));
        within(angle(dim, [-0, 1], [0, -1]), Math.PI, 0, 'antiparallel with signed zeros');
    });

    test(`Vec${dim}.angleTo: NaN and Infinity in a used component give NaN`, () => {
        for (const bad of [NaN, Infinity, -Infinity]) {
            for (let k = 0; k < dim; k++) {
                const poisoned = pad([1, 2, 3, 4], dim);
                poisoned[k] = bad;
                const finite = pad([4, -3, 2, 1], dim);
                assert.ok(Number.isNaN(make(dim, poisoned).angleTo(operand(dim, finite))), `receiver ${bad}@${k}`);
                assert.ok(Number.isNaN(make(dim, finite).angleTo(operand(dim, poisoned))), `operand ${bad}@${k}`);
                // Non-finite wins over the zero-vector policy.
                assert.ok(Number.isNaN(make(dim, poisoned).angleTo(operand(dim, [0]))), `zero operand ${bad}@${k}`);
                assert.ok(Number.isNaN(make(dim, [0]).angleTo(operand(dim, poisoned))), `zero receiver ${bad}@${k}`);
            }
        }
    });

    test(`Vec${dim}.angleTo: reads each used operand component once and ignores the rest`, () => {
        const reads = { x: 0, y: 0, z: 0, w: 0 };
        const values = { x: 1, y: 2, z: 3, w: 4 };
        const spy = {};
        for (const key of axes) {
            Object.defineProperty(spy, key, {
                get() {
                    reads[key]++;
                    return key === 'w' && dim < 4 || key === 'z' && dim < 3 ? NaN : values[key];
                },
            });
        }
        const result = make(dim, [3, 1, 4, 1]).angleTo(spy);
        assert.ok(Number.isFinite(result), 'unused NaN components do not affect the result');
        axes.forEach((key, i) => assert.equal(reads[key], i < dim ? 1 : 0, `${key} reads`));
    });

    test(`Vec${dim}.angleTo: unused higher components never change the result`, () => {
        const a = make(dim, [1, 2, 3, 4]);
        const clean = a.angleTo(Object.freeze(point(pad([2, -1, 5, 1], dim))));
        for (const junk of [0, 1e300, -1e300, NaN, Infinity]) {
            const operandWithJunk = point([...pad([2, -1, 5, 1], dim), junk, junk].slice(0, 4));
            for (let k = dim; k < 4; k++) operandWithJunk[axes[k]] = junk;
            assert.equal(a.angleTo(Object.freeze(operandWithJunk)), clean, `junk ${junk}`);
        }
    });

    test(`Vec${dim}.angleTo: extreme finite magnitudes keep their direction`, () => {
        for (const [label, p, q, expected] of [
            ['1e200 orthogonal', 1e200, 1e200, Math.PI / 2],
            ['1e-200 orthogonal', 1e-200, 1e-200, Math.PI / 2],
            ['MAX_VALUE', Number.MAX_VALUE, Number.MAX_VALUE, Math.PI / 4],
            ['MIN_VALUE', Number.MIN_VALUE, Number.MIN_VALUE, Math.PI / 4],
        ]) {
            for (const [i, j] of axisPairs(dim)) {
                const a = onAxes(dim, i, j, p, 0);
                const diagonal = onAxes(dim, i, j, p, q);
                const perpendicular = onAxes(dim, i, j, 0, q);
                if (expected === Math.PI / 4) within(angle(dim, a, diagonal), expected, 1e-15, `${label} ${i}${j} diagonal`);
                else within(angle(dim, a, perpendicular), expected, 1e-15, `${label} ${i}${j} perpendicular`);
                within(angle(dim, diagonal, diagonal), 0, 0, `${label} ${i}${j} same direction`);
                within(angle(dim, a, a.map(value => -value)), Math.PI, 0, `${label} ${i}${j} opposite`);
            }
        }
        // Mixed magnitudes: 1e-300 against 1e300 in the same direction.
        within(angle(dim, [1e-300, 1e-300], [1e300, 1e300]), 0, 0, 'tiny vs huge, same direction');
        within(angle(dim, [Number.MIN_VALUE, 0], [1e300, 1e300]), Math.PI / 4, 1e-15, 'MIN_VALUE vs huge');
        within(angle(dim, [Number.MAX_VALUE, 0], [1e-300, 1e-300]), Math.PI / 4, 1e-15, 'MAX_VALUE vs tiny');
    });

    test(`Vec${dim}.angleTo: near-parallel and near-antiparallel angles are not rounded to 0 or pi`, () => {
        for (const eps of [1e-4, 1e-6, 1e-8, 1e-10, 1e-12, 1e-14, 1e-15, 1e-16]) {
            const expected = Math.atan(eps);
            for (const [i, j] of axisPairs(dim)) {
                const near0 = angle(dim, onAxes(dim, i, j, 1, 0), onAxes(dim, i, j, 1, eps));
                assert.ok(near0 > 0, `eps ${eps} ${i}${j} must not be 0`);
                within(near0, expected, expected * 4e-16, `Vec${dim} eps ${eps} ${i}${j} parallel`);
                const nearPi = angle(dim, onAxes(dim, i, j, 1, 0), onAxes(dim, i, j, -1, eps));
                // Neighbouring doubles near pi are 4.4e-16 apart; allow one.
                within(nearPi, Math.PI - expected, 4.5e-16, `Vec${dim} eps ${eps} ${i}${j} antiparallel`);
                assert.ok(nearPi < Math.PI || eps < 1e-15, `eps ${eps} ${i}${j} should be below pi where representable`);
            }
        }
        // A tiny angle on top of extra axes with large but unrelated magnitudes.
        within(angle(dim, [1e150, 0], [1e-150, 1e-170]), 1e-20, 1e-20 * 1e-15, 'tiny angle across scales');
    });
}

test('Vec3/Vec4.angleTo use the extra components', () => {
    within(new Vec3(0, 0, 1).angleTo({ x: 0, y: 1, z: 0 }), Math.PI / 2, 0, 'z axis');
    within(new Vec3(1, 0, 0).angleTo({ x: 1, y: 0, z: 1, w: 50 }), Math.PI / 4, 1e-15, 'Vec3 ignores w');
    within(new Vec4(0, 0, 0, 1).angleTo({ x: 0, y: 0, z: 0, w: -1 }), Math.PI, 0, 'w axis opposite');
    within(new Vec4(1, 0, 0, 0).angleTo({ x: 1, y: 0, z: 0, w: 1 }), Math.PI / 4, 1e-15, 'w component');
    within(new Vec4(1, 1, 1, 1).angleTo({ x: 1, y: 1, z: -1, w: -1 }), Math.PI / 2, 1e-15, 'four-dimensional orthogonal');
    // acos(1/sqrt(3)) between (1,0,0) and (1,1,1); acos(1/2) between (1,0,0,0) and (1,1,1,1).
    within(new Vec3(1, 0, 0).angleTo({ x: 1, y: 1, z: 1 }), Math.atan(Math.SQRT2), 1e-15, 'cube diagonal');
    within(new Vec4(1, 0, 0, 0).angleTo({ x: 1, y: 1, z: 1, w: 1 }), Math.PI / 3, 1e-15, 'hypercube diagonal');
});

// ---- Seeded property checks ----

function mulberry32(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Kahan's half-angle formula 2*atan2(|a/|a| - b/|b||, |a/|a| + b/|b||): independent of atan2(wedge, dot).
function reference(a, b) {
    const na = Math.hypot(...a);
    const nb = Math.hypot(...b);
    const u = a.map(value => value / na);
    const v = b.map(value => value / nb);
    return 2 * Math.atan2(Math.hypot(...u.map((value, i) => value - v[i])), Math.hypot(...u.map((value, i) => value + v[i])));
}

// A rotation in the (i, j) plane: an orthogonal transform.
function givens(values, i, j, theta) {
    const out = values.slice();
    out[i] = Math.cos(theta) * values[i] - Math.sin(theta) * values[j];
    out[j] = Math.sin(theta) * values[i] + Math.cos(theta) * values[j];
    return out;
}

for (const dim of dims) {
    test(`Vec${dim}.angleTo: seeded properties`, () => {
        const random = mulberry32(0x1b + dim);
        const vector = () => Array.from({ length: dim }, () => (random() * 2 - 1) * 10 ** Math.floor(random() * 6 - 3));
        for (let n = 0; n < 300; n++) {
            const a = vector();
            const b = vector();
            const theta = angle(dim, a, b);
            const label = `Vec${dim} sample ${n}`;
            assert.ok(theta >= 0 && theta <= Math.PI, `${label}: range ${theta}`);
            within(theta, reference(a, b), 1e-13, `${label}: reference`);
            assert.equal(angle(dim, b, a), theta, `${label}: symmetry`);
            within(angle(dim, a, b.map(value => value * 7.3)), theta, 1e-13, `${label}: scale operand`);
            within(angle(dim, a.map(value => value * 1e-3), b.map(value => value * 1e5)), theta, 1e-13, `${label}: scale both`);
            within(angle(dim, a, b.map(value => -value)), Math.PI - theta, 1e-13, `${label}: negated operand`);
            within(angle(dim, a.map(value => -value), b), Math.PI - theta, 1e-13, `${label}: negated receiver`);
            within(angle(dim, a.map(value => -value), b.map(value => -value)), theta, 1e-13, `${label}: both negated`);
            const i = Math.floor(random() * dim);
            const j = (i + 1 + Math.floor(random() * (dim - 1))) % dim;
            const turn = random() * 2 * Math.PI;
            within(angle(dim, givens(a, i, j, turn), givens(b, i, j, turn)), theta, 1e-13, `${label}: orthogonal invariance`);
            for (let wider = dim + 1; wider <= 4; wider++) {
                within(angle(wider, a, b), theta, 1e-14, `${label}: zero-extended to ${wider}D`);
            }
        }
    });
}
