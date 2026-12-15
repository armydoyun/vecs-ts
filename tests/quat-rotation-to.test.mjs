import assert from 'node:assert/strict';
import test from 'node:test';
import { Quat, Vec3 } from '../dist/vec.js';

const components = ({ x, y, z }) => [x, y, z];
const quaternion = q => [...components(q), q.w];
const length = v => Math.hypot(...v);
const unit = v => {
    const norm = length(v);
    return v.map(value => value / norm);
};
const scale = (v, factor) => v.map(value => value * factor);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const cross = (a, b) => a.map((_, i) => {
    const j = (i + 1) % 3, k = (i + 2) % 3;
    return a[j] * b[k] - a[k] * b[j];
});

const x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1];
const zero = [0, 0, 0], identity = [...zero, 1];
const auxiliary = [0.3, -0.4, 0.8];

function near(actual, expected, context, atol = 3e-14, rtol = 1e-13) {
    const tolerance = atol + rtol * Math.max(Math.abs(actual), Math.abs(expected));
    assert.ok(Number.isFinite(actual) && Number.isFinite(expected)
        && Math.abs(actual - expected) <= tolerance, `${context}: got ${actual}, expected ${expected}`);
}

function vectorNear(actual, expected, context) {
    assert.equal(actual.length, expected.length);
    actual.forEach((value, i) => near(value, expected[i], `${context} component ${i}`));
}

function angleBetween(a, b) {
    const u = unit(a), v = unit(b);
    return 2 * Math.atan2(
        length(u.map((value, i) => value - v[i])),
        length(u.map((value, i) => value + v[i]))
    );
}

function multiply(a, b) {
    const aVector = a.slice(0, 3), bVector = b.slice(0, 3);
    const product = cross(aVector, bVector);
    return [
        ...product.map((value, i) => value + a[3] * bVector[i] + b[3] * aVector[i]),
        a[3] * b[3] - dot(aVector, bVector),
    ];
}

const conjugate = ([a, b, c, w]) => [-a, -b, -c, w];
const apply = (q, v) => multiply(multiply(q, [...v, 0]), conjugate(q)).slice(0, 3);
const rotationAngle = q => 2 * Math.atan2(length(q.slice(0, 3)), q[3]);

function rodrigues(v, axis, theta) {
    const perpendicular = cross(axis, v);
    const alongAxis = dot(axis, v);
    const cos = Math.cos(theta), sin = Math.sin(theta);
    return v.map((value, i) => value * cos + perpendicular[i] * sin + axis[i] * alongAxis * (1 - cos));
}

function checkRotation(a, b, context, reference = {}) {
    const u = reference.u ?? unit(a), v = reference.v ?? unit(b);
    const theta = reference.theta ?? angleBetween(u, v);
    const start = new Vec3(...a), end = new Vec3(...b);
    const result = Quat.rotationTo(start, end);
    const q = quaternion(result);
    assert.ok(result instanceof Quat);
    assert.deepEqual(components(start), a, `${context} start input`);
    assert.deepEqual(components(end), b, `${context} end input`);
    assert.ok(q.every(Number.isFinite), `${context} finite quaternion`);
    assert.ok(q[3] >= 0, `${context} canonical w`);
    assert.ok(rotationAngle(q) <= Math.PI, `${context} shortest rotation`);
    near(length(q), 1, `${context} unit quaternion`);
    near(rotationAngle(q), theta, `${context} chord angle`, 0, 1e-13);
    if (theta > 0) {
        const axis = unit(q.slice(0, 3));
        near(dot(axis, u), 0, `${context} axis orthogonal to start`);
        near(dot(axis, v), 0, `${context} axis orthogonal to end`);
    }

    const rotated = apply(q, u), rotatedAuxiliary = apply(q, auxiliary);
    vectorNear(rotated, v, `${context} independent direction`);
    near(length(rotatedAuxiliary), length(auxiliary), `${context} auxiliary length`);
    near(dot(rotated, rotatedAuxiliary), dot(u, auxiliary), `${context} inner product`);
    vectorNear(apply(conjugate(q), rotated), u, `${context} inverse direction`);
    vectorNear(apply(conjugate(q), rotatedAuxiliary), auxiliary, `${context} inverse auxiliary`);
    const receiver = new Vec3(...u);
    assert.equal(result.rotateVec3(receiver), receiver);
    vectorNear(components(receiver), v, `${context} public direction`);
    vectorNear(components(receiver), rotated, `${context} independent/public agreement`);

    if (reference.checkRaw !== false) {
        const rotatedRaw = apply(q, a);
        const applied = components(result.rotateVec3(new Vec3(...a)));
        near(length(rotatedRaw), length(a), `${context} independent original length`, 0, 1e-13);
        near(length(applied), length(a), `${context} public original length`, 0, 1e-13);
        vectorNear(unit(rotatedRaw), v, `${context} independent original direction`);
        vectorNear(unit(applied), v, `${context} public original direction`);
    }
    return q;
}

test('rotationTo maps a unit vector to its target', () => {
    const a = new Vec3(1, 0, 0), b = new Vec3(0, 1, 0);
    Quat.rotationTo(a, b).rotateVec3(a);
    vectorNear([...a], [...b], 'VEC-006');
});

test('rotationTo maps antiparallel directions', () => {
    const a = new Vec3(1, 0, 0), b = new Vec3(-1, 0, 0);
    Quat.rotationTo(a, b).rotateVec3(a);
    vectorNear([...a], [...b], 'VEC-007');
});

test('rotationTo uses the signed axis for +X to −Z', () => {
    vectorNear(checkRotation(x, scale(z, -1), '+X to −Z'),
        [0, Math.SQRT1_2, 0, Math.SQRT1_2], 'canonical quaternion');
});

test('rotationTo handles all 36 ordered pairs of signed coordinate directions', () => {
    const axes = [x, y, z];
    const opposingAxes = [z, [0, 0, -1], y];
    for (const [i, a] of axes.entries()) {
        for (const [j, b] of axes.entries()) {
            for (const aSign of [1, -1]) {
                for (const bSign of [1, -1]) {
                    const start = scale(a, aSign), end = scale(b, bSign);
                    const context = `[${start}] to [${end}]`;
                    const q = checkRotation(start, end, context);
                    if (i === j && aSign === bSign) {
                        assert.deepEqual(q, identity, context);
                    } else if (i === j) {
                        assert.equal(q[3], 0, context);
                        vectorNear(q.slice(0, 3), scale(opposingAxes[i], aSign), context);
                    } else {
                        vectorNear(q, [...scale(cross(start, end), Math.SQRT1_2), Math.SQRT1_2], context);
                    }
                }
            }
        }
    }
});

for (const [name, a, b] of [
    ['acute', [2, -1, 3], [9, 6, 3]],
    ['obtuse', [4, -8, 12], [-3, 2, 1]],
]) {
    test(`rotationTo generates a shortest ${name} rotation for non-unit vectors`, () => {
        const q = checkRotation(a, b, name);
        const axis = unit(cross(unit(a), unit(b)));
        vectorNear(apply(q, auxiliary), rodrigues(auxiliary, axis, angleBetween(a, b)), name);
    });
}

test('rotationTo returns the identity for scaled parallels and self-reference', () => {
    assert.deepEqual(checkRotation([2, -3, 6], [8, -12, 24], 'scaled parallel',
        { theta: 0 }), identity);
    const a = new Vec3(2, -3, 6);
    assert.deepEqual(quaternion(Quat.rotationTo(a, a)), identity);
    assert.deepEqual(components(a), [2, -3, 6]);
});

test('rotationTo chooses a deterministic antiparallel axis for oblique starts and ties', () => {
    for (const [a, expectedAxis] of [
        [[2, 3, 1], [3, -2, 0]],
        [[1, 1, 2], [0, 2, -1]],
        [[1, 1, 1], [0, 1, -1]],
        [[-1, 1, 1], [0, 1, -1]],
    ]) {
        const q = checkRotation(a, scale(a, -8), `antiparallel [${a}]`);
        assert.equal(q[3], 0);
        vectorNear(q.slice(0, 3), unit(expectedAxis), 'canonical axis');
    }
    assert.deepEqual(quaternion(Quat.rotationTo(new Vec3(...x), new Vec3(-1, 0, 0))), [0, 0, 1, 0]);
});

for (const delta of [1e-3, 1e-8, 1e-12]) {
    for (const sign of [1, -1]) {
        test(`rotationTo preserves ${delta} rad from ${sign > 0 ? 'parallel' : 'antiparallel'}`, t => {
            let angularError = 0, halfError = 0;
            for (const a of [x, [3, 4, 0]]) {
                const u = unit(a);
                const b = scale(a, sign * Math.cos(delta));
                b[2] = length(a) * Math.sin(delta);
                const v = u.map((value, i) => sign * Math.cos(delta) * value + Math.sin(delta) * z[i]);
                const theta = sign > 0 ? delta : Math.PI - delta;
                const q = checkRotation(a, b, 'boundary rotation', { u, v, theta });
                const expectedHalf = Math.sin(delta / 2);
                const smallHalf = sign > 0 ? length(q.slice(0, 3)) : q[3];
                near(smallHalf, expectedHalf, 'small half-angle component', 0, 1e-13);
                const actual = components(new Quat(...q).rotateVec3(new Vec3(...u)));
                near(dot(actual, z), Math.sin(delta), 'signed transverse component', 0, 1e-13);
                vectorNear(unit(q.slice(0, 3)), cross(u, z), 'oriented axis');
                angularError = Math.max(angularError, angleBetween(actual, v));
                halfError = Math.max(halfError, Math.abs(smallHalf / expectedHalf - 1));
            }
            t.diagnostic(`maximum direction error ${angularError.toExponential(3)} rad, relative small-half error ${halfError.toExponential(3)}`);
        });
    }
}

test('rotationTo keeps an oblique near-antiparallel axis perpendicular despite cancellation', () => {
    const a = [1, 0.65, 0.11], b = [-1, -0.65 + Number.EPSILON, -0.11];
    const axis = unit(cross(a, y));
    const q = checkRotation(a, b, 'one-ulp oblique perturbation');
    vectorNear(unit(q.slice(0, 3)), axis, 'axis from exact perturbation');
    const smallHalf = Number.EPSILON * length(cross(a, y)) / (2 * dot(a, a));
    near(q[3], smallHalf, 'small w below the spacing of pi', 0, 1e-13);
});

test('rotationTo uses identity for either or both zero inputs', () => {
    for (const [a, b] of [[zero, zero], [zero, [1, -2, 3]], [[1, -2, 3], zero]]) {
        const start = new Vec3(...a), end = new Vec3(...b);
        assert.deepEqual(quaternion(Quat.rotationTo(start, end)), identity);
        assert.deepEqual(components(start), a);
        assert.deepEqual(components(end), b);
    }
});

test('rotationTo accepts structural inputs and reads each component once', () => {
    const start = Object.freeze({ x: 2, y: -1, z: 4 });
    const reads = [];
    const end = Object.freeze({
        get x() { reads.push('x'); return 4; },
        get y() { reads.push('y'); return 2; },
        get z() { reads.push('z'); return -1; },
    });
    const q = quaternion(Quat.rotationTo(start, end));
    assert.deepEqual(reads, ['x', 'y', 'z']);
    vectorNear(apply(q, unit([2, -1, 4])), unit([4, 2, -1]), 'structural direction');
});

test('rotationTo survives overflowing input norms and subnormal input magnitudes', t => {
    const huge = Number.MAX_VALUE, tiny = Number.MIN_VALUE;
    const u = unit([2, 1, -1]), v = unit([-1, 2, 1]);
    const q = checkRotation([huge, huge / 2, -huge / 2], [-tiny, 2 * tiny, tiny],
        'extreme inputs', { u, v, checkRaw: false });
    vectorNear(q, checkRotation([2, 1, -1], [-1, 2, 1], 'reference scale'), 'extreme scale invariance');
    checkRotation([huge / 4, 0, 0], z, 'large representable applied rotation');
    const applied = Quat.rotationTo(new Vec3(tiny, 0, 0), new Vec3(0, tiny, 0))
        .rotateVec3(new Vec3(4 * tiny, 0, 0));
    assert.deepEqual(components(applied), [0, 4 * tiny, 0]);
    t.diagnostic(`independent extreme-scale direction error ${angleBetween(apply(q, u), v).toExponential(3)} rad`);
});

test('rotationTo preserves the axis of subnormal angular differences', () => {
    const tiny = Number.MIN_VALUE;
    const a = [1, 0.5, 0], b = [-1, -0.5, 2 * tiny];
    const q = checkRotation(a, b, 'subnormal antiparallel perturbation');
    vectorNear(q.slice(0, 3), unit([0.5, -1, 0]), 'subnormal cross axis');
    assert.equal(q[3], tiny);
    assert.deepEqual(quaternion(Quat.rotationTo(new Vec3(...x), new Vec3(1, 2 * tiny, 2 * tiny))),
        [0, -tiny, tiny, 1]);
});

test('rotationTo partial rotations match the independently specified Vec3.slerp arcs', () => {
    const tilted = [3, 4, 0];
    for (const [a, b, axis, theta] of [
        [[2, -1, 3], [3, 2, 1], unit([-7, 7, 7]), angleBetween([2, -1, 3], [3, 2, 1])],
        [[2, -3, 6], [8, -12, 24], x, 0],
        [x, [-5, 0, 0], z, Math.PI],
        [[1, 1, 2], [-3, -3, -6], unit([0, 2, -1]), Math.PI],
        [tilted, [-3, -4, 5e-12], [0.8, -0.6, 0], Math.PI - Math.atan(1e-12)],
    ]) {
        const start = new Vec3(...a), end = new Vec3(...b);
        const q = quaternion(Quat.rotationTo(start, end));
        const actualAxis = theta === 0 ? x : unit(q.slice(0, 3));
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const half = rotationAngle(q) * t / 2;
            const partial = [...scale(actualAxis, Math.sin(half)), Math.cos(half)];
            const expected = rodrigues(unit(a), axis, t * theta);
            const context = `[${a}] to [${b}], t=${t}`;
            const slerp = components(Vec3.slerp(start, end, t));
            vectorNear(apply(partial, unit(a)), expected, `${context} independent partial rotation`);
            vectorNear(slerp, expected, `${context} slerp`);
            vectorNear(apply(partial, unit(a)), slerp, `${context} path agreement`);
        }
    }
});

test('rotationTo is scale invariant and agrees with Rodrigues rotation (seed 0x02d5eed)', t => {
    let state = 0x02d5eed;
    const random = () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
    const sample = () => Array.from({ length: 3 }, () => 2 * random() - 1);
    let directionError = 0, unitError = 0, angleError = 0, lengthError = 0;
    for (let i = 0; i < 256; i++) {
        const a = sample(), b = sample();
        const aScaled = scale(a, 10 ** (300 * random() - 150));
        const bScaled = scale(b, 10 ** (300 * random() - 150));
        const q = checkRotation(aScaled, bScaled, `scaled sample ${i}`);
        const reference = checkRotation(a, b, `unscaled sample ${i}`);
        // Either quaternion sign represents the same rotation.
        vectorNear(dot(q, reference) < 0 ? scale(q, -1) : q, reference, 'scale invariance');
        const theta = angleBetween(a, b);
        const axis = unit(cross(unit(a), unit(b)));
        vectorNear(apply(q, auxiliary), rodrigues(auxiliary, axis, theta), 'independent Rodrigues rotation');
        directionError = Math.max(directionError, angleBetween(apply(q, unit(a)), b));
        unitError = Math.max(unitError, Math.abs(length(q) - 1));
        angleError = Math.max(angleError, Math.abs(rotationAngle(q) - theta));
        lengthError = Math.max(lengthError, Math.abs(length(apply(q, aScaled)) / length(aScaled) - 1));
    }
    t.diagnostic(`max errors: direction ${directionError.toExponential(3)} rad, unit ${unitError.toExponential(3)}, angle ${angleError.toExponential(3)} rad, relative length ${lengthError.toExponential(3)}`);
});
