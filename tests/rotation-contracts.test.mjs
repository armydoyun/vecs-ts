import assert from 'node:assert/strict';
import test from 'node:test';
import { IntVec3, Quat, RotationPriority, Vec3 } from '../dist/vec.js';

const axes = ['X', 'Y', 'Z'];
const basis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const orders = ['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX'];
const asPoint = ([x, y, z]) => ({ x, y, z });
const components = ({ x, y, z }) => [x, y, z];
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);

function near(actual, expected, label) {
    assert.equal(actual.length, expected.length, label);
    actual.forEach((value, i) => {
        const target = expected[i];
        const tolerance = 3e-14 + 1e-13 * Math.abs(target);
        assert.ok(Number.isFinite(value) && Number.isFinite(target)
            && Math.abs(value - target) <= tolerance, `${label}, component ${i}: ${value} ≈ ${target}`);
    });
}

function axisMatrix(axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    switch (axis) {
        case 'X': return [[1, 0, 0], [0, c, -s], [0, s, c]];
        case 'Y': return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
        case 'Z': return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
        default: throw new Error(`Unknown axis ${axis}`);
    }
}

function applyMatrix(matrix, vector) {
    return matrix.map(row => dot(row, vector));
}

function applyEuler(order, angles, vector) {
    return [...order].reduce((result, axis) =>
        applyMatrix(axisMatrix(axis, angles[axes.indexOf(axis)]), result), vector);
}

function rodrigues(axis, angle, vector) {
    const [x, y, z] = axis;
    const [a, b, c] = vector;
    const cross = [y * c - z * b, z * a - x * c, x * b - y * a];
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const projection = dot(axis, vector) * (1 - cos);
    return vector.map((value, i) => value * cos + cross[i] * sin + axis[i] * projection);
}

function applyQuat(q, input, expected, label) {
    const point = asPoint(input);
    const before = [...q];
    assert.equal(q.rotateVec3(point), point, label);
    near(components(point), expected, label);
    assert.deepEqual([...q], before, label);
    return components(point);
}

function int32Floor(vector) {
    return Array.from(Int32Array.from(vector, Math.floor));
}

function checkInteger(actual, expected, label) {
    assert.ok(expected.every(value => Math.abs(value - Math.round(value)) > 1e-6), label);
    assert.deepEqual([...actual], int32Floor(expected), label);
}

test('VEC-005: Y rotation agrees with quaternion rotation', () => {
    const [x, y] = basis;
    const angle = Math.PI / 2;
    const expected = [0, 0, -1];
    near([...new Vec3(...x).rotateY(angle)], expected, 'Vec3.rotateY');
    near([...new Vec3(...x).rotationFromQuaternion(asPoint(y), angle)], expected, 'axis-angle');
    assert.deepEqual([...new IntVec3(...x).rotateY(angle)], expected);
    assert.deepEqual([...new IntVec3(...x).rotationFromQuaternion(asPoint(y), angle)], expected);
});

const quarterTurns = [[0, 0, 1], [0, 0, -1], [0, 1, 0]];
const generic = [2.25, -3.5, 4.75];
for (const [index, axis] of axes.entries()) {
    test(`+${axis} active rotation agrees with column-vector matrices`, () => {
        const unit = Object.freeze(asPoint(basis[index]));
        const method = `rotate${axis}`;
        const quarterInput = basis[index === 0 ? 1 : 0];
        near([...new Vec3(...quarterInput)[method](Math.PI / 2)], quarterTurns[index], 'positive quarter turn');
        for (const angle of [0, Math.PI / 2, -Math.PI / 2, Math.PI, 0.37, -0.83]) {
            const q = Quat.fromAxisAngle(unit, angle);
            near([Math.hypot(...q)], [1], 'unit quaternion');
            for (const input of [...basis, generic]) {
                const label = `${axis}, angle=${angle}, vector=${input}`;
                const expected = applyMatrix(axisMatrix(axis, angle), input);
                const direct = new Vec3(...input);
                assert.equal(direct[method](angle), direct);
                near([...direct], expected, label);
                const viaAxis = new Vec3(...input);
                assert.equal(viaAxis.rotationFromQuaternion(unit, angle), viaAxis);
                near([...viaAxis], expected, label);
                applyQuat(q, input, expected, label);
            }
        }
        const input = [2, -3, 5];
        const point = new IntVec3(...input);
        assert.equal(point[method](0.37), point);
        const expected = applyMatrix(axisMatrix(axis, 0.37), input);
        const rotatedIndices = [0, 1, 2].filter(component => component !== index);
        checkInteger(rotatedIndices.map(component => point[component]),
            rotatedIndices.map(component => expected[component]), method);
        assert.equal(point[index], input[index]);
    });
}

const angles = [0.37, -0.82, 1.13];
const integerInput = [3, -7, 11];

for (const [value, order] of orders.entries()) {
    test(`Euler ${order} (enum ${value}) applies fixed axes in written order`, () => {
        const priority = RotationPriority[order];
        assert.equal(priority, value);
        assert.equal(RotationPriority[value], order);

        const q = Quat.fromEuler(...angles, priority);
        near([Math.hypot(...q)], [1], 'unit Euler quaternion');
        const euler = Object.freeze({ ...asPoint(angles), w: 99 });
        for (const input of [...basis, generic]) {
            const expected = applyEuler(order, angles, input);
            applyQuat(q, input, expected, order);
            const point = new Vec3(...input);
            assert.equal(point.rotationFromEuler(euler, priority), point);
            near([...point], expected, order);
        }

        const point = new IntVec3(...integerInput);
        assert.equal(point.rotationFromEuler(euler, priority), point);
        checkInteger(point, applyEuler(order, angles, integerInput), order);
    });
}

test('Quat.fromEuler defaults to XYZ', () => {
    applyQuat(Quat.fromEuler(...angles), generic, applyEuler('XYZ', angles, generic), 'default');
});

test('Quat.mul composes right operand first and preserves the right input', () => {
    const right = Quat.fromAxisAngle(asPoint(basis[0]), angles[0]);
    const left = Quat.fromAxisAngle(asPoint(basis[1]), angles[1]);
    const originalRight = [...right];
    assert.equal(left.mul(right), left);
    assert.deepEqual([...right], originalRight);
    const expected = applyEuler('XY', angles, generic);
    applyQuat(left, generic, expected, 'left * right');
    applyQuat(new Quat(...[...left].map(value => -value)), generic, expected, 'negated product');
});

test('IntVec3 rotation floors negative fractions before Int32 wrapping', () => {
    const input = [2147483647, 0, 2147483647];
    const angle = 0.49;
    const expected = applyMatrix(axisMatrix('Y', angle), input);
    assert.ok(expected[0] > 2147483647);
    checkInteger([new IntVec3(...input).rotateY(angle).x], [expected[0]], 'positive overflow');
    const point = new IntVec3(1, 0, 0);
    assert.equal(point.rotationFromQuaternion(asPoint(basis[1]), 0.7), point);
    assert.deepEqual([...point], [0, 0, -1]);
});

test('seeded unit rotations preserve length and inner product and are invertible', () => {
    const seed = 0x03a5eed;
    let state = seed;
    const draw = () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return 2 * state / 2 ** 32 - 1;
    };
    const sample = scale => [draw() * scale, draw() * scale, draw() * scale];
    for (let i = 0; i < 64; i++) {
        const rawAxis = sample(1);
        const norm = Math.hypot(...rawAxis);
        assert.ok(norm > 0);
        const axis = rawAxis.map(value => value / norm);
        const angle = draw() * Math.PI;
        const a = sample(16);
        const b = sample(16);
        const expectedA = rodrigues(axis, angle, a);
        const expectedB = rodrigues(axis, angle, b);
        const label = `seed 0x${seed.toString(16)}, sample ${i}`;
        const unit = Object.freeze(asPoint(axis));
        const q = Quat.fromAxisAngle(unit, angle);
        near([Math.hypot(...q)], [1], label);
        const actualA = applyQuat(q, a, expectedA, label);
        const actualB = applyQuat(q, b, expectedB, label);
        near([Math.hypot(...actualA), Math.hypot(...actualB), dot(actualA, actualB)],
            [Math.hypot(...a), Math.hypot(...b), dot(a, b)], label);
        const point = new Vec3(...a);
        assert.equal(point.rotationFromQuaternion(unit, angle), point);
        near([...point], expectedA, label);
        applyQuat(Quat.fromAxisAngle(unit, -angle), actualA, a, label);

        const euler = sample(Math.PI);
        const order = orders[i % orders.length];
        const expectedEuler = applyEuler(order, euler, a);
        const priority = RotationPriority[order];
        applyQuat(Quat.fromEuler(...euler, priority), a, expectedEuler, label);
        near([...new Vec3(...a).rotationFromEuler(new Vec3(...euler), priority)], expectedEuler, label);
    }
});
