import assert from 'node:assert/strict';
import test from 'node:test';
import { Vec3 } from '../dist/vec.js';

const components = ({ x, y, z }) => [x, y, z];
const scale = (v, factor) => v.map(value => value * factor);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const length = v => Math.hypot(...v);
const unit = v => scale(v, 1 / length(v));

function near(actual, expected, context, atol = 3e-14, rtol = 1e-13) {
    const tolerance = atol + rtol * Math.max(Math.abs(actual), Math.abs(expected));
    assert.ok(Number.isFinite(actual) && Number.isFinite(expected)
        && Math.abs(actual - expected) <= tolerance, `${context}: got ${actual}, expected ${expected}`);
}

function vectorNear(actual, expected, context) {
    actual.forEach((value, i) => near(value, expected[i], `${context} component ${i}`));
}

// The chord formula resolves small angles whose dot product rounds to 1.
function angleBetween(a, b) {
    const first = unit(a);
    const second = unit(b);
    const difference = first.map((value, i) => value - second[i]);
    const sum = first.map((value, i) => value + second[i]);
    return 2 * Math.atan2(length(difference), length(sum));
}

function reference(a, b, t) {
    const u = unit(a), v = unit(b);
    const theta = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
    const denominator = Math.sin(theta);
    return u.map((value, i) =>
        (value * Math.sin((1 - t) * theta) + v[i] * Math.sin(t * theta)) / denominator);
}

function checkApis(a, b, t, expected, context = `t=${t}`) {
    const start = components(a), end = components(b);
    const result = Vec3.slerp(a, b, t);
    const receiver = new Vec3(...start);
    assert.ok(result instanceof Vec3);
    assert.notEqual(result, a);
    assert.notEqual(result, b);
    assert.deepEqual(components(a), start, `${context} static start`);
    assert.deepEqual(components(b), end, `${context} static end`);
    assert.equal(receiver.slerp(b, t), receiver, `${context} this`);
    assert.deepEqual(components(b), end, `${context} separate operand`);

    const actual = components(result);
    assert.deepEqual(components(receiver), actual, `${context} static/instance parity`);
    vectorNear(actual, expected, context);
    near(length(actual), length(expected) === 0 ? 0 : 1, `${context} length`);

    result.set(9, 8, 7);
    assert.deepEqual(components(a), start, `${context} independent start storage`);
    assert.deepEqual(components(b), end, `${context} independent end storage`);
    return actual;
}

function checkArc(actual, start, end, planeDirection, t, theta, context) {
    const u = unit(start);
    const p = unit(planeDirection);
    const projection = u.map((value, i) => dot(actual, u) * value + dot(actual, p) * p[i]);
    vectorNear(actual, projection, `${context} plane`);
    near(angleBetween(start, actual), t * theta, `${context} angular distance from start`);
    near(angleBetween(actual, end), (1 - t) * theta, `${context} angular distance to end`);
}

const x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1];
const onArc = (u, p, angle) => u.map((value, i) => value * Math.cos(angle) + p[i] * Math.sin(angle));

for (const [t, name] of [
    [0, 'Vec3 static slerp returns the start at t=0'],
    [0.25, 'Vec3 static slerp follows the expected quarter angle'],
    [0.5, 'Vec3 slerp bisects a right angle'],
    [0.75, 'Vec3 slerp follows a right angle at t=0.75'],
    [1, 'Vec3 slerp returns the end at t=1'],
]) {
    test(name, () => {
        const expected = t === 0 ? x : t === 1 ? y : onArc(x, y, t * Math.PI / 2);
        const actual = checkApis(new Vec3(...x), new Vec3(...y), t, expected);
        checkArc(actual, x, y, y, t, Math.PI / 2, 'right angle');
    });
}

for (const [name, a, b] of [
    ['acute', [2, -1, 3], [3, 2, 1]],
    ['obtuse', [1, -2, 3], [-3, 2, 1]],
]) {
    test(`Vec3 slerp moves at constant angular speed over an ${name} arc`, () => {
        const u = unit(a), v = unit(b);
        const p = v.map((value, i) => value - dot(u, v) * u[i]);
        const theta = angleBetween(a, b);
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const actual = checkApis(new Vec3(...a), new Vec3(...b), t, reference(a, b, t));
            checkArc(actual, a, b, p, t, theta, name);
        }
    });
}

test('Vec3 slerp preserves the direction of parallel vectors of different sizes', () => {
    const a = new Vec3(2, -3, 6), b = new Vec3(8, -12, 24);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        checkApis(a, b, t, [2 / 7, -3 / 7, 6 / 7]);
    }
});

for (const [name, start, tangent] of [
    ['+X to −X uses +Y (y/z tie)', x, y],
    ['x/y tie selects +X', [1, 1, 2], [5, -1, -2]],
    ['the smallest component selects +Z', [2, 3, 1], [-2, -3, 13]],
]) {
    test(`Vec3 slerp antiparallel path: ${name}`, () => {
        const end = scale(start, -3);
        const a = new Vec3(...start), b = new Vec3(...end);
        const u = unit(start), p = unit(tangent);
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const expected = t === 0 ? u : t === 1 ? unit(end) : onArc(u, p, Math.PI * t);
            const actual = checkApis(a, b, t, expected);
            checkArc(actual, start, end, tangent, t, Math.PI, name);
            assert.deepEqual(components(Vec3.slerp(a, b, t)), actual);
        }
    });
}

for (const delta of [1e-3, 1e-8, 1e-12]) {
    for (const [name, theta] of [['parallel', delta], ['antiparallel', Math.PI - delta]]) {
        test(`Vec3 slerp near ${name} at ${delta} rad stays in the input plane`, t => {
            let maxError = 0;
            // In the XZ plane the exact antiparallel fallback would incorrectly pass through +Y.
            // The tilted basis also has two nonzero components in its start direction.
            for (const [start, u] of [[x, x], [[3, 4, 0], [0.6, 0.8, 0]]]) {
                const sign = name === 'parallel' ? 1 : -1;
                const end = scale(start, sign * Math.cos(delta));
                end[2] = length(start) * Math.sin(delta);
                for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
                    const expected = fraction === 1
                        ? onArc(scale(u, sign), z, delta)
                        : onArc(u, z, fraction * theta);
                    const actual = checkApis(new Vec3(...start), new Vec3(...end), fraction, expected);
                    const error = angleBetween(actual, expected);
                    maxError = Math.max(maxError, error);
                    near(error, 0, 'direction error (rad)', 1.5e-15, 0);
                    if (name === 'parallel') {
                        const traveled = Math.atan2(dot(actual, z), dot(actual, u));
                        near(traveled, fraction * delta, 'small traveled angle', 0, 1e-12);
                    } else {
                        near(dot(actual, u), dot(expected, u), 'longitudinal component', 1.5e-15, 1e-15);
                    }
                }
            }
            t.diagnostic(`maximum angular error: ${maxError.toExponential(3)} rad`);
        });
    }
}

test('Vec3 slerp follows a nearly antiparallel plane with three nonzero components', () => {
    const start = [1, 0.5, 0.25];
    const tangent = [0, 1, -2];
    // Binary fractions keep this orthogonal perturbation representable in the endpoint.
    const offset = 2 ** -40;
    const end = [-1, -0.5 + offset, -0.25 - 2 * offset];
    const theta = Math.PI - Math.atan(length(tangent) * offset / length(start));
    const u = unit(start), p = unit(tangent);
    for (const t of [0.25, 0.5, 0.75]) {
        const expected = onArc(u, p, t * theta);
        const actual = checkApis(new Vec3(...start), new Vec3(...end), t, expected);
        checkArc(actual, start, end, tangent, t, theta, 'oblique near-antiparallel plane');
        near(angleBetween(actual, expected), 0, 'oblique direction error (rad)', 1.5e-15, 0);
    }
});

for (const [name, a, b, expectedAt] of [
    ['both zero', [0, 0, 0], [0, 0, 0], () => [0, 0, 0]],
    ['zero start', [0, 0, 0], [0, -5, 0], t => t === 0 ? [0, 0, 0] : [0, -1, 0]],
    ['zero end', [0, 0, 7], [0, 0, 0], t => t === 1 ? [0, 0, 0] : z],
]) {
    test(`Vec3 slerp normalized linear fallback: ${name}`, () => {
        for (const t of [0, Number.MIN_VALUE, 0.25, 0.5, 0.75, 1 - Number.EPSILON / 2, 1]) {
            checkApis(new Vec3(...a), new Vec3(...b), t, expectedAt(t));
        }
    });
}

test('Vec3 slerp extrapolates with the same angular rate', () => {
    for (const t of [-0.5, 1.5]) {
        checkApis(new Vec3(...x), new Vec3(...y), t, onArc(x, y, t * Math.PI / 2));
    }
});

test('Vec3 slerp supports using the same vector as both inputs', () => {
    const original = [3, -4, 12];
    const a = new Vec3(...original);
    for (const t of [0, 0.5, 1]) {
        checkApis(a, a, t, unit(original));
        const receiver = new Vec3(...original);
        assert.equal(receiver.slerp(receiver, t), receiver);
        vectorNear(components(receiver), unit(original), 'direct self reference');
    }
});

test('Vec3 slerp accepts structural Vec3Like inputs', () => {
    const a = Object.freeze({ x: 2, y: 3, z: 4 });
    const b = Object.freeze({ x: -5, y: 4, z: 2 });
    checkApis(a, b, 0.6, reference(components(a), components(b), 0.6));
});

test('Vec3 slerp reads receiver-backed getters before writing any destination component', () => {
    const original = [2, -3, 6];
    const receiver = new Vec3(...original);
    const reads = [];
    const operand = {
        get x() {
            assert.deepEqual(components(receiver), original);
            reads.push('x');
            return receiver.z;
        },
        get y() {
            assert.deepEqual(components(receiver), original);
            reads.push('y');
            return receiver.x;
        },
        get z() {
            assert.deepEqual(components(receiver), original);
            reads.push('z');
            return receiver.y;
        },
    };
    const expected = reference(original, [6, 2, -3], 0.6);
    vectorNear(components(Vec3.slerp(receiver, operand, 0.6)), expected, 'static getter input');
    assert.deepEqual(components(receiver), original);
    assert.equal(receiver.slerp(operand, 0.6), receiver);
    vectorNear(components(receiver), expected, 'instance getter input');
    assert.deepEqual(reads, ['x', 'y', 'z', 'x', 'y', 'z']);
});

test('Vec3 slerp normalizes finite vectors with overflowing norms and subnormal magnitudes', () => {
    const huge = Number.MAX_VALUE, tiny = Number.MIN_VALUE;
    const a = new Vec3(huge, huge / 2, -huge / 2);
    const b = new Vec3(-tiny, 2 * tiny, tiny);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        checkApis(a, b, t, reference([2, 1, -1], [-1, 2, 1], t));
    }
});

test('Vec3 slerp retains the direction of a subnormal cross product', () => {
    const tiny = Number.MIN_VALUE;
    const p = [0, Math.SQRT1_2, Math.SQRT1_2];
    checkApis(new Vec3(...x), new Vec3(-1, tiny, tiny), 0.5, p);
});

test('Vec3 slerp agrees with the sine-weight reference and is scale invariant (seed 0x02c5eed)', () => {
    let state = 0x02c5eed;
    const random = () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
    const sample = () => Array.from({ length: 3 }, () => 2 * random() - 1);
    for (let i = 0; i < 128;) {
        const a = sample(), b = sample();
        if (length(a) === 0 || length(b) === 0) continue;
        const u = unit(a), v = unit(b), cosine = dot(u, v);
        if (Math.abs(cosine) > 0.95) continue;
        const p = v.map((value, j) => value - cosine * u[j]);
        const theta = angleBetween(a, b);
        const aScaled = new Vec3(...scale(a, 10 ** (12 * random() - 6)));
        const bScaled = new Vec3(...scale(b, 10 ** (12 * random() - 6)));
        for (const t of [-0.5, 0, random(), 1, 1.5]) {
            const context = `sample ${i}, t=${t}`;
            const expected = reference(a, b, t);
            const actual = checkApis(aScaled, bScaled, t, expected, context);
            const unscaled = checkApis(new Vec3(...a), new Vec3(...b), t, expected, context);
            vectorNear(actual, unscaled, `${context} scale invariance`);
            if (t >= 0 && t <= 1) checkArc(actual, a, b, p, t, theta, context);
        }
        i++;
    }
});
