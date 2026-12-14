import assert from 'node:assert/strict';
import test from 'node:test';
import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4 } from '../dist/vec.js';

const components = ['x', 'y', 'z', 'w'];
const vectorLike = values => Object.fromEntries(values.map((value, i) => [components[i], value]));
const snapshot = value => Array.isArray(value) || typeof value?.[Symbol.iterator] === 'function'
    ? [...value]
    : value && typeof value === 'object' ? { ...value } : value;

for (const Vector of [Vec4, IntVec4]) {
    const a = [1, -2, 3, -4];
    for (const [name, b, expected] of [
        ['difference only in w', [1, -2, 3, -9], 25],
        ['differences in every component', [3, -5, 7, -9], 54],
        ['equal components', a, 0],
        ['negative components', [-1, -2, -3, -4], 40],
        ['fractional structural operand', [1, -2, 3, -4.5], 0.25],
    ]) {
        test(`${Vector.name}.distanceSquared regression: ${name}`, () => {
            const receiver = new Vector(...a);
            for (const operand of Number.isInteger(b[3])
                ? [new Vector(...b), vectorLike(b)] : [vectorLike(b)]) {
                const before = snapshot(operand);
                const staticResult = Vector.distanceSquared(receiver, operand);
                assert.equal(staticResult, expected, 'static result');
                assert.deepEqual([...receiver], a, 'static receiver input preserved');
                assert.deepEqual(snapshot(operand), before, 'static operand preserved');
                const instanceResult = receiver.distanceSquared(operand);
                assert.deepEqual([...receiver], a, 'instance receiver preserved');
                assert.deepEqual(snapshot(operand), before, 'instance operand preserved');
                assert.equal(instanceResult, expected, 'instance result');
                assert.equal(instanceResult, staticResult, 'static/instance agreement');
            }
        });
    }
}

const seed = 0x02b5eed;
const iterations = 64;
const atol = 1e-10;
const rtol = 1e-12;

function random(seed) {
    let state = seed;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
}

function compare(actual, expected, exact, context) {
    if (exact) {
        assert.equal(actual, expected, context);
        return;
    }
    const tolerance = atol + rtol * Math.max(Math.abs(actual), Math.abs(expected));
    assert.ok(Number.isFinite(actual) && Number.isFinite(expected)
        && Math.abs(actual - expected) <= tolerance, `${context}: got ${actual}, expected ${expected}`);
}

const pairwise = (a, b, operation) => a.map((value, i) => operation(value, b[i]));
const sum = values => values.reduce((total, value) => total + value, 0);
const dot = (a, b) => sum(pairwise(a, b, (x, y) => x * y));
const subtract = (a, b) => pairwise(a, b, (x, y) => x - y);
const norm = a => Math.sqrt(dot(a, a));
const unit = a => a.map(value => value / norm(a));
const l1 = a => sum(a.map(Math.abs));
const int32 = value => Math.floor(value) | 0;
const determinant = ([x, y], [u, v]) => x * v - y * u;
const cross3 = (a, b) => a.map((_, i) => {
    const indices = [(i + 1) % 3, (i + 2) % 3];
    return determinant(indices.map(j => a[j]), indices.map(j => b[j]));
});

const arithmetic = {
    add: (a, b) => a + b,
    sub: (a, b) => a - b,
    mul: (a, b) => a * b,
    div: (a, b) => a / b,
    mod: (a, b) => a % b,
};
const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const fraction = value => value - Math.floor(value);

for (const [Vector, dimension, integer] of [
    [Vec2, 2, false], [Vec3, 3, false], [Vec4, 4, false],
    [IntVec2, 2, true], [IntVec3, 3, true], [IntVec4, 4, true],
]) {
    const vector = values => new Vector(...values);
    const stored = values => integer ? values.map(int32) : values;
    const filled = value => Array(dimension).fill(value);
    const name = Vector.name;
    const staticManhattan = dimension === 2 ? 'manhattanDistance' : 'distanceManhattan';
    const staticTaxicab = dimension === 2 ? 'taxicabDistance' : 'distanceTaxicab';

    function samples(group, check) {
        test(`${name} ${group} (seed 0x${seed.toString(16)})`, () => {
            const next = random(seed);
            const draw = () => integer ? Math.floor(next() * 65) - 32 : (next() * 2 - 1) * 16;
            for (let i = 0; i < iterations; i++) {
                const a = Array.from({ length: dimension }, draw);
                // Every component can safely be a divisor, and b is nonzero for projection.
                const b = Array.from({ length: dimension }, () => {
                    const value = draw();
                    return Math.abs(value) < 0.5 ? 1 : value;
                });
                const t = integer ? (1 + Math.floor(next() * 7)) / 8 : next();
                check(a, b, t, `sample ${i}, seed 0x${seed.toString(16)}, ${name}, a=${a}, b=${b}, t=${t}`);
            }
        });
    }

    function compareVector(actual, expected, context) {
        assert.ok(actual instanceof Vector, `${context}: expected a ${name}`);
        const values = [...actual];
        assert.equal(values.length, expected.length, context);
        expected.forEach((value, i) => compare(values[i], value, integer, `${context}, expected=[${expected}], ${components[i]}`));
    }

    function checkInstance(receiver, method, args, expected, context) {
        const label = `${context}, ${name}#${method}(${JSON.stringify(args.map(snapshot))})`;
        const before = args.map(snapshot);
        const result = receiver[method](...args);
        assert.equal(result, receiver, `${label}: returns this`);
        compareVector(result, stored(expected), label);
        args.forEach((arg, i) => {
            if (arg !== receiver) assert.deepEqual(snapshot(arg), before[i], `${label}: operand ${i} preserved`);
        });
        return result;
    }

    function checkStatic(method, args, expected, context) {
        const before = args.map(snapshot);
        const label = `${context}, ${name}.${method}(${JSON.stringify(before)})`;
        const result = Vector[method](...args);
        assert.ok(!args.includes(result), `${label}: returns a separate vector`);
        compareVector(result, stored(expected), label);
        assert.deepEqual(args.map(snapshot), before, `${label}: inputs preserved`);
        return result;
    }

    function checkCopy(receiver, member, expected, context, getter = false) {
        const before = [...receiver];
        const label = `${context}, ${name}#${member}`;
        const copy = getter ? receiver[member] : receiver[member]();
        assert.notEqual(copy, receiver, `${label}: returns a separate vector`);
        compareVector(copy, expected, label);
        assert.deepEqual([...receiver], before, `${label}: receiver preserved`);
        receiver.x += 10;
        compareVector(copy, expected, `${label}: storage independent`);
        return copy;
    }

    function checkBoth(method, a, operand, extra, expected, context) {
        const result = checkInstance(vector(a), method, [operand, ...extra], expected, context);
        const staticResult = checkStatic(method, [vector(a), operand, ...extra], expected, context);
        compareVector(staticResult, [...result], `${context}, ${method} static/instance agreement`);
    }

    samples('component arithmetic', (a, b, t, context) => {
        const scalar = -(1 + t);
        for (const [method, operation] of Object.entries(arithmetic)) {
            checkBoth(method, a, vectorLike(b), [], pairwise(a, b, operation), context);
            checkInstance(vector(a), `${method}Scalar`, [scalar], a.map(x => operation(x, scalar)), context);
            checkInstance(vector(a), `${method}Array`, [b], pairwise(a, b, operation), context);
        }
        if (!integer) checkInstance(vector(a), 'scale', [scalar], a.map(x => x * scalar), context);
    });

    samples('bounds and component transforms', (a, b, t, context) => {
        const low = b.map(value => value - 3);
        const high = b.map(value => value + 3);
        for (const [method, operation] of [['min', Math.min], ['max', Math.max]]) {
            const expected = pairwise(a, b, operation);
            if (integer) {
                checkInstance(vector(a), method, [vectorLike(b)], expected, context);
            } else {
                checkBoth(method, a, vectorLike(b), [], expected, context);
            }
            checkInstance(vector(a), `${method}Arr`, [b], expected, context);
            checkInstance(vector(a), `${method}Scalar`, [t], a.map(x => operation(x, t)), context);
        }
        const bounded = a.map((x, i) => clamp(x, low[i], high[i]));
        checkInstance(vector(a), 'clamp', [vectorLike(low), vectorLike(high)], bounded, context);
        checkInstance(vector(a), 'clampArr', [low, high], bounded, context);
        checkInstance(vector(a), 'clampScalar', [-2 - t, 3 + t], a.map(x => clamp(x, -2 - t, 3 + t)), context);
        checkInstance(vector(a), 'abs', [], a.map(Math.abs), context);
        checkInstance(vector(a), 'negate', [], a.map(x => -x), context);
        if (!integer) {
            checkInstance(vector(a), 'fract', [], a.map(fraction), context);
            checkCopy(vector(a), 'fracted', a.map(fraction), context);
            for (const [method, round] of [
                ['round', Math.round], ['floor', Math.floor], ['ceil', Math.ceil], ['trunc', Math.trunc],
            ]) {
                checkInstance(vector(a), method, [], a.map(round), context);
                for (const digits of [-1, 2]) {
                    const factor = 10 ** digits;
                    checkInstance(vector(a), method, [digits], a.map(x => round(x * factor) / factor), context);
                }
            }
        }
    });

    samples('dot, length and distance properties', (a, b, _t, context) => {
        const v = vector(a);
        const w = vector(b);
        const delta = subtract(a, b);
        const read = (method, staticMethod, expected, exact) => {
            const result = v[method](w);
            const staticResult = Vector[staticMethod](v, w);
            compare(result, expected, exact, `${context}, ${name}#${method}`);
            compare(staticResult, expected, exact, `${context}, ${name}.${staticMethod}`);
            compare(staticResult, result, exact, `${context}, ${method} static/instance agreement`);
            compare(w[method](v), result, exact, `${context}, ${method} symmetry (instance)`);
            compare(Vector[staticMethod](w, v), staticResult, exact, `${context}, ${method} symmetry (static)`);
            return result;
        };

        read('dot', 'dot', dot(a, b), integer);
        const distance = read('distance', 'distance', norm(delta), false);
        const squared = read('distanceSquared', 'distanceSquared', dot(delta, delta), integer);
        compare(distance ** 2, squared, false, `${context}, distance squared vs distanceSquared`);
        const manhattan = read('manhattanDistance', staticManhattan, l1(delta), integer);
        const taxicab = read('taxicabDistance', staticTaxicab, l1(delta), integer);
        assert.equal(manhattan, taxicab, `${context}, Manhattan/Taxicab distance aliases`);

        for (const method of ['distance', 'distanceSquared', 'manhattanDistance', 'taxicabDistance']) {
            assert.equal(v[method](v), 0, `${context}, ${method}(self)`);
        }
        for (const method of ['distance', 'distanceSquared', staticManhattan, staticTaxicab]) {
            assert.equal(Vector[method](v, v), 0, `${context}, static ${method}(self, self)`);
        }
        for (const [getter, expected, exact] of [
            ['lengthSquared', dot(a, a), integer],
            ['length', norm(a), false],
            ['magnitude', norm(a), false],
            ['manhattanLength', l1(a), integer],
            ['taxicabLength', l1(a), integer],
        ]) {
            compare(v[getter], expected, exact, `${context}, ${getter}`);
        }
        compare(v.dot(v), v.lengthSquared, integer, `${context}, dot(self) vs lengthSquared`);
        compare(Vector.dot(v, v), v.lengthSquared, integer, `${context}, static dot(self, self) vs lengthSquared`);
        assert.equal(v.manhattanLength, v.taxicabLength, `${context}, Manhattan/Taxicab length aliases`);
        assert.deepEqual([...v], a, `${context}, read-only receiver preserved`);
        assert.deepEqual([...w], b, `${context}, read-only operand preserved`);
    });

    if (dimension < 4) {
        samples('cross product properties', (a, b, _t, context) => {
            const operand = vector(b);
            if (dimension === 2) {
                const receiver = vector(a);
                const expected = determinant(a, b);
                for (const [label, result, reversed] of [
                    ['instance cross', receiver.cross(operand), operand.cross(receiver)],
                    ['static cross', Vector.cross(receiver, operand), Vector.cross(operand, receiver)],
                ]) {
                    compare(result, expected, integer, `${context}, ${label}`);
                    compare(result + reversed, 0, integer, `${context}, ${label} antisymmetry`);
                }
                compare(Vector.cross(receiver, operand), receiver.cross(operand), integer,
                    `${context}, cross static/instance agreement`);
                assert.deepEqual([...receiver], a, context);
                assert.deepEqual([...operand], b, context);
            } else {
                const expected = cross3(a, b);
                const forward = checkInstance(vector(a), 'cross', [operand], expected, context);
                const reverse = checkInstance(vector(b), 'cross', [vector(a)], expected.map(x => -x), context);
                const staticForward = checkStatic('cross', [vector(a), operand], expected, context);
                const staticReverse = checkStatic('cross', [operand, vector(a)], expected.map(x => -x), context);
                for (const [label, result, reversed] of [
                    ['instance cross', forward, reverse], ['static cross', staticForward, staticReverse],
                ]) {
                    compareVector(result, stored([...reversed].map(x => -x)), `${context}, ${label} antisymmetry`);
                    for (const input of [a, b]) {
                        compare(dot([...result], input), 0, integer, `${context}, ${label} orthogonal to [${input}]`);
                    }
                }
                compareVector(staticForward, [...forward], `${context}, cross static/instance agreement`);
            }
        });
    }

    samples('linear interpolation', (a, b, t, context) => {
        for (const factor of [0, t, 1]) {
            const expected = pairwise(a, b, (x, y) => (1 - factor) * x + factor * y);
            if (integer) {
                checkInstance(vector(a), 'lerp', [vector(b), factor], expected, context);
            } else {
                checkBoth('lerp', a, vector(b), [factor], expected, context);
            }
        }
        if (!integer) checkStatic('average', [vector(a), vector(b)], pairwise(a, b, (x, y) => (x + y) / 2), context);
    });

    if (!integer) {
        samples('normalization, projection and reflection', (a, b, _t, context) => {
            const receiver = vector(b);
            const normal = unit(b);
            const normalOperand = vector(normal);
            const normalized = checkInstance(vector(b), 'normalize', [], normal, context);
            const copy = checkCopy(vector(b), 'normalized', normal, context, true);
            compare(normalized.length, 1, false, `${context}, normalize unit length`);
            compare(copy.length, 1, false, `${context}, normalized unit length`);
            compareVector(copy, [...normalized], `${context}, normalize/normalized agreement`);
            if (dimension === 2) {
                const result = checkStatic('normalize', [vector(b)], normal, context);
                compare(result.length, 1, false, `${context}, static normalize unit length`);
                compareVector(result, [...normalized], `${context}, normalize static/instance agreement`);
            }

            const parallel = normal.map(x => x * dot(a, normal));
            const projected = checkInstance(vector(a), 'project', [receiver], parallel, context);
            const once = [...projected];
            checkInstance(projected, 'project', [receiver], parallel, context);
            compareVector(projected, once, `${context}, project idempotence`);

            const expected = subtract(a, parallel.map(x => 2 * x));
            const reflected = checkInstance(vector(a), 'reflect', [normalOperand], expected, context);
            compare(reflected.length, norm(a), false, `${context}, reflect preserves length`);
            checkInstance(reflected, 'reflect', [normalOperand], a, context);
        });
    }

    if (dimension > 2) {
        test(`${name} arithmetic with a lower-dimensional operand`, () => {
            const a = [-9, 5, -7, 11].slice(0, dimension);
            const b = [2, -3];
            for (const [method, missing] of [['add', 0], ['sub', 0], ['mul', 1], ['div', 1]]) {
                const expanded = a.map((_, i) => b[i] ?? missing);
                const expected = pairwise(a, expanded, arithmetic[method]);
                checkInstance(vector(a), method, [vectorLike(b)], expected, '2D operand');
                checkInstance(vector(a), `${method}Array`, [b], expected, '2D array');
            }
        });
    }

    if (integer) {
        test(`${name} vector storage conversion and number results`, () => {
            const a = [2147483647, -5, 7, -11].slice(0, dimension);
            const b = [1.75, 0.5, -0.25, 0.75].slice(0, dimension);
            const expected = pairwise(a, b, arithmetic.add);
            checkBoth('add', a, vectorLike(b), [], expected, 'floor and Int32 wrap');
            const receiver = vector(a);
            const operand = vectorLike(b);
            const expectedDot = dot(a, b);
            assert.equal(receiver.dot(operand), expectedDot, `${name}#dot(${a}, ${b})`);
            assert.equal(Vector.dot(receiver, operand), expectedDot, `${name}.dot(${a}, ${b})`);
            assert.deepEqual([...receiver], a);
            assert.deepEqual(operand, vectorLike(b));
        });
    }

    test(`${name} arithmetic with the receiver as the operand`, () => {
        const a = [-3, 5, -7, 11].slice(0, dimension);
        for (const [method, expected] of [
            ['add', a.map(x => 2 * x)], ['sub', filled(0)], ['mul', a.map(x => x ** 2)],
            ['div', filled(1)], ['mod', filled(0)], ['lerp', a],
        ]) {
            const receiver = vector(a);
            const args = method === 'lerp' ? [receiver, 0.25] : [receiver];
            checkInstance(receiver, method, args, expected, 'self operand');
        }
        if (dimension === 3) {
            const receiver = vector(a);
            checkInstance(receiver, 'cross', [receiver], filled(0), 'self operand');
        }
        if (!integer) {
            const receiver = vector(a);
            checkInstance(receiver, 'project', [receiver], a, 'self operand');
        }
    });
}
