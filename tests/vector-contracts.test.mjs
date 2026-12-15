import assert from 'node:assert/strict';
import test from 'node:test';
import { IntVec2, IntVec3, IntVec4, Vec2, Vec3, Vec4 } from '../dist/vec.js';

const axes = ['x', 'y', 'z', 'w'];
const point = values => Object.fromEntries(values.map((value, i) => [axes[i], value]));
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const norm = values => Math.hypot(...values);
const unit = values => values.map(value => value / norm(values));

function near(actual, expected, label) {
    assert.equal(actual.length, expected.length, label);
    actual.forEach((value, i) => {
        assert.ok(Number.isFinite(value) && Math.abs(value - expected[i]) <= 1e-12,
            `${label}, component ${i}: ${value} ≈ ${expected[i]}`);
    });
}

for (const [label, a, b, angle] of [
    ['same direction', [1, 6], [1, 6], 0],
    ['opposite direction', [1, 6], [-1, -6], Math.PI],
    ['orthogonal directions', [1, 6], [-6, 1], Math.PI / 2],
    ['general angle', [0, 2], [1, 1], Math.PI / 4],
    ['zero receiver', [0, 0], [1, 6], 0],
    ['zero operand', [1, 6], [0, 0], 0],
]) {
    test(`Vec2.angleTo returns scalar radians: ${label}`, () => {
        const receiver = new Vec2(...a);
        const operand = Object.freeze(point(b));
        near([receiver.angleTo(operand)], [angle], label);
        assert.deepEqual([...receiver], a);
    });
}

test('Vec3/Vec4 angleTo return a scalar angle (EXPANSION-01B, ISS-01)', () => {
    const a = new Vec3(0, 2, 0);
    const b = new Vec4(0, 0, 0, 2);
    const angle3 = a.angleTo(Object.freeze({ x: 1, y: 1, z: 0, w: 99 }));
    const angle4 = b.angleTo(Object.freeze({ x: 0, y: 2, z: 0, w: 2 }));
    assert.equal(typeof angle3, 'number');
    assert.equal(typeof angle4, 'number');
    near([angle3], [Math.PI / 4], 'Vec3 ignores w');
    near([angle4], [Math.PI / 4], 'Vec4 includes w');
    assert.ok(Object.is(a.angleTo(Vec3.zero), 0));
    assert.ok(Object.is(Vec4.zero.angleTo(b), 0));
    assert.deepEqual([...a], [0, 2, 0]);
    assert.deepEqual([...b], [0, 0, 0, 2]);
});

const cross3 = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];

function rotate(a, axis, angle) {
    const tangent = cross3(axis, a);
    const parallel = dot(axis, a);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return a.map((value, i) => value * cos + tangent[i] * sin + axis[i] * parallel * (1 - cos));
}

test('IntVec3.slerp regression rotates (3, 4, 0) halfway toward +Y', () => {
    const a = new IntVec3(3, 4, 0);
    const b = new IntVec3(0, 5, 0);
    assert.equal(a.slerp(b, 0.5), a);
    assert.deepEqual([...a], [1, 4, 0]);
    assert.deepEqual([...b], [0, 5, 0]);
});

test('IntVec3.slerp matches Rodrigues rotation with exactly one store per component', () => {
    const writes = [];
    class TrackedIntVec3 extends IntVec3 {
        get x() { return super.x; }
        get y() { return super.y; }
        get z() { return super.z; }
        set x(value) { writes.push(['x', value]); super.x = value; }
        set y(value) { writes.push(['y', value]); super.y = value; }
        set z(value) { writes.push(['z', value]); super.z = value; }
    }

    const start = [3, -7, 11];
    for (const end of [[-9, 5, 2], [-0.35, 2.75, 1.125]]) {
        const operand = Object.freeze(point(end));
        const axis = unit(cross3(start, end));
        const angle = Math.atan2(norm(cross3(start, end)), dot(start, end));
        for (const t of [0.25, 0.5, 0.75, 1, -0.25, 1.25]) {
            const label = `end=${end}, t=${t}`;
            const receiver = new TrackedIntVec3(...start);
            writes.length = 0;
            assert.equal(receiver.slerp(operand, t), receiver, label);
            const expected = rotate(start, axis, angle * t);
            assert.ok(expected.every(value => Math.abs(value - Math.round(value)) > 1e-6), label);
            assert.deepEqual(writes.map(([key]) => key), axes.slice(0, 3), label);
            const beforeFloor = writes.map(([, value]) => value);
            near(beforeFloor, expected, label);
            near([norm(beforeFloor)], [norm(start)], label);
            assert.deepEqual([...receiver], expected.map(Math.floor), label);
        }
    }
});

test('IntVec3.slerp follows the least-component axis convention for antiparallel inputs', () => {
    const start = [3, -3, 11];
    const end = Object.freeze(point(start.map(value => -2 * value)));
    const axis = unit(cross3(start, [1, 0, 0])); // x wins the x/y tie.
    for (const t of [0.25, 0.5, 0.75]) {
        const receiver = new IntVec3(...start);
        const expected = rotate(start, axis, Math.PI * t);
        assert.ok(expected.every(value => Math.abs(value - Math.round(value)) > 1e-6), `t=${t}`);
        assert.equal(receiver.slerp(end, t), receiver);
        assert.deepEqual([...receiver], expected.map(Math.floor), `t=${t}`);
    }

    // Exact integer boundary with an axis-aligned half-turn quaternion.
    const axial = new IntVec3(5, 0, 0);
    assert.deepEqual([...axial.slerp({ x: -9, y: 0, z: 0 }, 1)], [-5, 0, 0]);
});

test('IntVec3.slerp preserves the receiver at t=0, for parallel directions, and for zero vectors', () => {
    const start = [3, -7, 11];
    const receiver = new IntVec3(...start);
    const unused = { get x() { assert.fail('t=0 must skip reading the target'); } };
    for (const [operand, t] of [[unused, 0], [point([6, -14, 22]), 0.75], [receiver, 1], [IntVec3.zero, 0.5]]) {
        assert.equal(receiver.slerp(operand, t), receiver);
        assert.deepEqual([...receiver], start);
    }
    const zero = IntVec3.zero;
    assert.equal(zero.slerp(receiver, 0.5), zero);
    assert.deepEqual([...zero], [0, 0, 0]);
    assert.deepEqual([...receiver], start);
});

for (const [Vector, start] of [
    [Vec2, [3, 4]], [Vec3, [3, 4, -2]], [Vec4, [3, 4, -2, 1]],
]) {
    const dimension = start.length;
    const methodCases = [
        ['project', (a, n) => n.map(value => value * dot(a, n) / dot(n, n))],
        ['reflect', (a, n) => a.map((value, i) => value - 2 * dot(a, n) * n[i])],
    ];

    for (const [method, reference] of methodCases) {
        test(`${Vector.name}.${method} snapshots receiver-dependent getters`, () => {
            const direction = start.map((_, i) => start[(i + 1) % dimension] / norm(start));
            const expected = reference(start, direction);
            const receiver = new Vector(...start);
            const reads = [];
            const operand = Object.fromEntries(axes.slice(0, dimension).map((key, i) =>
                [key, { get() {
                    assert.deepEqual([...receiver], start, 'read before the first receiver write');
                    reads.push(key);
                    return receiver[axes[(i + 1) % dimension]] / norm(start);
                } }]));
            assert.equal(receiver[method](Object.defineProperties({}, operand)), receiver);
            assert.deepEqual(reads, axes.slice(0, dimension));
            near([...receiver], expected, 'getter operand');

            const independent = new Vector(...start);
            const separate = new Vector(...direction);
            assert.equal(independent[method](separate), independent);
            near([...independent], expected, 'separate operand');
            assert.deepEqual([...separate], direction);
            independent[method](separate);
            near([...independent], method === 'project' ? expected : start, 'second application');
            if (method === 'reflect') near([norm(expected)], [norm(start)], 'unit normal preserves length');

            const self = new Vector(...start);
            assert.equal(self[method](self), self);
            near([...self], reference(start, start), 'self operand');
        });
    }

    test(`${Vector.name} keeps zero projection and normalization fallbacks`, () => {
        const receiver = new Vector(...start);
        const zero = Vector.zero;
        const zeros = Array(dimension).fill(0);
        assert.equal(receiver.project(zero), receiver);
        assert.equal(zero.normalize(), zero);
        assert.deepEqual([...receiver], zeros);
        assert.deepEqual([...zero], zeros);
        assert.deepEqual([...zero.normalized], zeros);
    });
}

test('2D and 3D projection and reflection use only the receiver dimensions', () => {
    const operand = Object.freeze({ x: 2, y: 0, z: 9, w: 9 });
    assert.deepEqual([...new Vec2(1, 2).project(operand)], [1, 0]);
    assert.deepEqual([...new Vec2(1, 2).reflect(operand)], [-7, 2]); // Non-unit normal.
    assert.deepEqual([...new Vec3(1, 2, 3).project({ ...operand, z: 0 })], [1, 0, 0]);
    assert.deepEqual([...new Vec3(1, 2, 3).reflect({ ...operand, z: 0 })], [-7, 2, 3]);
});

test('Vec3/Vec4 project and reflect treat missing upper components as zero', () => {
    const cases = [
        [Vec3, [1, 2, 3], 'reflect', { x: 0, y: 1 }, [1, -2, 3]],
        [Vec4, [1, 2, 3, 4], 'reflect', { x: 0, y: 1 }, [1, -2, 3, 4]],
        [Vec3, [1, 2, 3], 'project', { x: 0, y: 1 }, [0, 2, 0]],
        [Vec4, [1, 2, 3, 4], 'project', { x: 0, y: 1 }, [0, 2, 0, 0]],
        [Vec4, [1, 2, 3, 4], 'reflect', { x: 0, y: 0, w: 1 }, [1, 2, 3, -4]],
        [Vec4, [1, 2, 3, 4], 'project', { x: 0, y: 0, w: 1 }, [0, 0, 0, 4]],
        [Vec4, [1, 2, 3, 4], 'reflect', { x: 0, y: 1, z: 0, w: undefined }, [1, -2, 3, 4]],
        [Vec3, [1, 2, 3], 'project', { x: 0, y: 1, z: undefined }, [0, 2, 0]],
    ];
    for (const [Vector, start, method, operand, expected] of cases) {
        const receiver = new Vector(...start);
        assert.equal(receiver[method](operand), receiver);
        assert.deepEqual([...receiver], expected, `${Vector.name}.${method}(${JSON.stringify(operand)})`);
    }
    // Same result as explicit zeros; null at runtime behaves like missing.
    assert.deepEqual([...new Vec4(1, 2, 3, 4).reflect({ x: 0, y: 1, z: null, w: null })], [1, -2, 3, 4]);
    // Components beyond the receiver dimension are not read.
    const spy = { x: 2, y: 0, get z() { throw new Error('z read'); }, get w() { throw new Error('w read'); } };
    assert.deepEqual([...new Vec2(1, 2).project(spy)], [1, 0]);
    // Explicit NaN is not replaced by zero.
    assert.ok(Number.isNaN(new Vec3(1, 2, 3).reflect({ x: 0, y: 1, z: NaN }).z));
    assert.ok(Number.isNaN(new Vec4(1, 2, 3, 4).project({ x: 1, y: 0, w: NaN }).x));
    // Zero operand still zeroes the receiver.
    assert.deepEqual([...new Vec4(1, 2, 3, 4).project({ x: 0, y: 0 })], [0, 0, 0, 0]);
});

{
    // Fixed-seed finite inputs: the mixed-dimension operand, the same operand with every missing component written as
    // an explicit 0, and an independent array reference must agree. Reflection uses an arbitrary (not unit) operand,
    // matching the unchanged formula v - 2 * dot(v, n) * n.
    const seed = 0x01c0f1;
    let state = seed;
    const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 20 - 10;
    };
    const keys = ['x', 'y', 'z', 'w'];
    const sum = (a, b) => a.reduce((total, value, i) => total + value * b[i], 0);
    const reference = {
        project: (a, n) => n.map(value => value * sum(a, n) / sum(n, n)),
        reflect: (a, n) => a.map((value, i) => value - 2 * sum(a, n) * n[i]),
    };
    // Which components the operand supplies (x/y are always present).
    const operandShapes = [['x', 'y'], ['x', 'y', 'z'], ['x', 'y', 'w'], ['x', 'y', 'z', 'w']];
    for (const [Vector, dimension] of [[Vec3, 3], [Vec4, 4]]) {
        for (const method of ['project', 'reflect']) {
            test(`${Vector.name}.${method} mixed-dimension operands match explicit zeros and the array reference (seed 0x${seed.toString(16)})`, () => {
                for (const present of operandShapes) {
                    for (let round = 0; round < 25; round++) {
                        const start = Array.from({ length: dimension }, next);
                        const operand = Object.fromEntries(present.map(key => [key, next()]));
                        // Components beyond the receiver dimension must be ignored: an unread getter would throw.
                        const guarded = { ...operand };
                        for (const key of keys.slice(dimension)) {
                            Object.defineProperty(guarded, key, { get() { throw new Error(`${key} read`); } });
                        }
                        const full = keys.slice(0, dimension).map(key => operand[key] ?? 0);
                        const explicit = Object.fromEntries(keys.slice(0, dimension).map((key, i) => [key, full[i]]));
                        const mixed = [...new Vector(...start)[method](dimension === 3 ? guarded : operand)];
                        const padded = [...new Vector(...start)[method](explicit)];
                        assert.deepEqual(mixed, padded, `${present} equals explicit zeros`);
                        near(mixed, reference[method](start, full), `${present} matches reference`);
                    }
                }
            });
        }
    }
}

for (const [Vector, Float, dimension] of [
    [IntVec2, Vec2, 2], [IntVec3, Vec3, 3], [IntVec4, Vec4, 4],
]) {
    test(`${Vector.name} stores floor then signed Int32 and quantizes each mutation`, () => {
        const input = [-1.125, 2 ** 31 + 0.75, -(2 ** 31) - 0.5, 2 ** 32 + 3.9];
        const stored = [-2, -(2 ** 31), 2 ** 31 - 1, 3];
        assert.deepEqual([...new Vector(...input.slice(0, dimension))], stored.slice(0, dimension));
        for (const value of [NaN, Infinity, -Infinity]) {
            assert.deepEqual([...Vector.fromScalar(value)], Array(dimension).fill(0));
        }
        const receiver = Vector.fromScalar(1);
        assert.equal(receiver.addScalar(-0.25).addScalar(-0.25), receiver);
        assert.deepEqual([...receiver], Array(dimension).fill(-1));
        assert.deepEqual([...Vector.fromScalar(1).addScalar(-0.5)], Array(dimension).fill(0));
        const a = Object.freeze(point(Array(dimension).fill(0.75)));
        const b = Object.freeze(point(Array(dimension).fill(0.5)));
        assert.deepEqual([...Vector.add(a, b)], Array(dimension).fill(1));
        assert.equal(Vector.dot(a, b), dimension * 0.375);
        assert.equal(Vector.fromScalar(1).distance(Vector.zero), Math.sqrt(dimension));
    });

    test(`${Vector.name} normalize stores floored components and normalized makes a copy`, () => {
        const start = [-3, -4, 0, 0].slice(0, dimension);
        const expected = [-1, -1, 0, 0].slice(0, dimension);
        const receiver = new Vector(...start);
        const normalized = receiver.normalized;
        assert.notEqual(normalized, receiver);
        assert.deepEqual([...normalized], expected);
        assert.deepEqual([...receiver], start);
        near([...Float.from(receiver).normalize()], unit(start), 'float conversion');
        assert.equal(receiver.normalize(), receiver);
        assert.deepEqual([...receiver], expected);
        assert.deepEqual([...new Vector(...start.map(value => Math.abs(value))).normalize()],
            Array(dimension).fill(0));
        const zero = Vector.zero;
        assert.equal(zero.normalize(), zero);
        assert.deepEqual([...zero.normalized], Array(dimension).fill(0));
    });
}

const mixedOperations = [
    ['add', 0, (a, b) => a + b],
    ['sub', 0, (a, b) => a - b],
    ['mul', 1, (a, b) => a * b],
    ['div', 1, (a, b) => a / b],
    ['mod', 1, (a, b) => a % b],
];

for (const [Vector, start, integer] of [
    [Vec3, [-7.5, 9.5, -5.25], false], [Vec4, [-7.5, 9.5, -5.25, 6.5], false],
    [IntVec3, [-7, 9, -5], true], [IntVec4, [-7, 9, -5, 6], true],
]) {
    test(`${Vector.name} mixed-dimension defaults for object and array operands`, () => {
        const dimension = start.length;
        const shorter = [3, -2, 4].slice(0, dimension - 1);
        const operands = dimension === 3 ? [shorter] : [shorter.slice(0, 2), shorter];
        for (const raw of operands) {
            const obj = Object.freeze(point(raw));
            const arr = Object.freeze(raw);
            for (const [method, missing, operation] of mixedOperations) {
                const expected = start.map((value, i) => operation(value, raw[i] ?? missing));
                for (const [name, operand] of [[method, obj], [`${method}Array`, arr]]) {
                    const receiver = new Vector(...start);
                    assert.equal(receiver[name](operand), receiver);
                    assert.deepEqual([...receiver], integer ? expected.map(value => Math.floor(value) + 0) : expected);
                }
            }
            const receiver = new Vector(...start);
            assert.equal(receiver.dot(obj), start.slice(0, raw.length).reduce((sum, value, i) => sum + value * raw[i], 0));
            assert.deepEqual([...receiver], start);
        }
    });
}

test('2D instance and static arithmetic ignore extra dimensions', () => {
    for (const Vector of [Vec2, IntVec2]) {
        const a = Object.freeze({ x: -7, y: 9, z: 12, w: 18 });
        const b = Object.freeze({ x: 3, y: -2, z: 4, w: 6 });
        const receiver = Vector.from(a);
        assert.deepEqual([...Vector.mod(a, b)], [-1, 1]);
        assert.deepEqual([...receiver.modArray([3, -2, 4, 6])], [-1, 1]);
        assert.equal(Vector.dot(a, b), -39);
    }
});

// EXPANSION-01C (ISS-02) replaced the 1.6.0 policy test: Vec2/Vec3.equals used a strict `< epsilon`
// comparison while Vec4 and the integer vectors were exact. All six classes are now exact in equals()
// and tolerant, with an inclusive bound, in equalsApprox(). The full contract is in vector-equality.test.mjs.
test('equals is exact on all six classes; the old Vec2/Vec3 tolerance moved to equalsApprox', () => {
    for (const [Vector, key] of [[Vec2, 'y'], [Vec3, 'z'], [Vec4, 'w'], [IntVec2, 'y'], [IntVec3, 'z'], [IntVec4, 'w']]) {
        const zero = Vector.zero;
        const base = zero.toObject();
        assert.equal(zero.equals(zero.toObject()), true);
        assert.equal(zero.equals({ ...base, [key]: 0.5e-6 }), false);
        assert.equal(zero.equalsApprox({ ...base, [key]: 0.5e-6 }), true);
        assert.equal(zero.equalsApprox({ ...base, [key]: 1e-6 }), true, 'the epsilon bound is inclusive');
        assert.equal(zero.equalsApprox({ ...base, [key]: 1e-6 }, 2e-6), true);
        assert.equal(zero.equalsApprox(zero, 0), true);
    }
});
