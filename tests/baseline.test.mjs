import test from 'node:test';
import assert from 'node:assert/strict';
import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3 } from '../dist/vec.js';

const near = (actual, expected, eps = 1e-10) => {
    assert.equal(actual.length, expected.length);
    actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) <= eps, `${v} != ${expected[i]} at ${i}`));
};

test('Vec2 normalization', () => near([...new Vec2(3, 4).normalize()], [0.6, 0.8]));
test('Vec3 static addition preserves operands', () => {
    const a = new Vec3(1, 2, 3), b = new Vec3(4, 5, 6);
    assert.deepEqual([...Vec3.add(a, b)], [5, 7, 9]);
    assert.deepEqual([...a], [1, 2, 3]);
    assert.deepEqual([...b], [4, 5, 6]);
});
test('Vec3 cross product and aliasing', () => {
    const a = new Vec3(1, 2, 3), b = new Vec3(4, 5, 6);
    assert.deepEqual([...Vec3.cross(a, b)], [-3, 6, -3]);
    assert.deepEqual([...a.cross(a)], [0, 0, 0]);
});
test('IntVec3 floors negative block coordinates', () => assert.deepEqual([...new IntVec3(-1.2, 2.9, -0.1)], [-2, 2, -1]));
test('Mat2 inverse', () => {
    const a = new Mat2(1, 2, 3, 4);
    near([...Mat2.mul(a, a.inversed)], [...Mat2.identity]);
});
test('Mat3 inverse and self multiplication', () => {
    const a = new Mat3(1, 2, 3, 0, 1, 4, 5, 6, 0);
    near([...Mat3.mul(a, a.inversed)], [...Mat3.identity]);
    const square = Mat3.mul(a, a);
    near([...a.mul(a)], [...square]);
});

const componentNames = ['x', 'y', 'z', 'w'];
const fractional = [-1.25, 2.75, 2147483648.5, -3.25];
const int32 = [-2, 2, -2147483648, -4];

for (const [Vector, dimension, integer] of [
    [Vec2, 2, false], [Vec3, 3, false], [Vec4, 4, false],
    [IntVec2, 2, true], [IntVec3, 3, true], [IntVec4, 4, true],
]) {
    const inputs = fractional.slice(0, dimension);
    const stored = integer ? int32.slice(0, dimension) : inputs;
    const names = componentNames.slice(0, dimension);
    const indices = names.map((_, index) => index);

    test(`${Vector.name} constructor, numeric getters and iterator agree`, () => {
        const vec = new Vector(...inputs);
        assert.deepEqual([...vec], stored);
        assert.deepEqual(indices.map(index => vec[index]), stored);
    });

    for (const [index, name] of names.entries()) {
        test(`${Vector.name}.${name} reads its own component`, () => {
            const vec = new Vector(...inputs);
            assert.equal(vec[name], stored[index]);
            assert.equal(vec[name], vec[index]);
        });

        for (const key of [name, index]) {
            test(`${Vector.name} setter for ${key} writes only component ${index}`, () => {
                const vec = new Vector(...inputs);
                const input = key === name ? -2147483648.25 : 9.75;
                const expected = [...stored];
                expected[index] = integer ? (key === name ? 2147483647 : 9) : input;
                vec[key] = input;
                assert.deepEqual([...vec], expected);
                assert.deepEqual(indices.map(i => vec[i]), expected);
                assert.deepEqual(names.map(component => vec[component]), expected);
            });
        }
    }
}

// Each row records the existing mapping in both directions. The setter
// writes the selected input components into the leading destination slots.
for (const [Vector, dimension, swizzle, Result, readOrder, writeOrder] of [
    [Vec2, 2, 'xy', Vec2, [0, 1], [0, 1]],
    [Vec2, 2, 'yx', Vec2, [1, 0], [1, 0]],
    [Vec3, 3, 'xy', Vec2, [0, 1], [0, 1]],
    [Vec3, 3, 'yx', Vec2, [1, 0], [1, 0]],
    [Vec3, 3, 'xyz', Vec3, [0, 1, 2], [0, 1, 2]],
    [Vec3, 3, 'zyx', Vec3, [2, 1, 0], [2, 1, 0]],
    [Vec4, 4, 'xy', Vec2, [0, 1], [0, 1]],
    [Vec4, 4, 'yx', Vec2, [1, 0], [1, 0]],
    [Vec4, 4, 'xyz', Vec3, [0, 1, 2], [0, 1, 2]],
    [Vec4, 4, 'zyx', Vec3, [2, 1, 0], [2, 1, 0]],
    [Vec4, 4, 'xyzw', Vec4, [0, 1, 2, 3], [0, 1, 2, 3]],
    [Vec4, 4, 'wxyz', Vec4, [3, 0, 1, 2], [3, 0, 1, 2]],
]) {
    const original = [1, 2, 3, 4].slice(0, dimension);
    const width = writeOrder.length;
    const input = [11, 22, 33, 44].slice(0, width);
    const names = componentNames.slice(0, width);
    const label = `${Vector.name}.${swizzle}`;
    const written = values => [...writeOrder.map(i => values[i]), ...original.slice(width)];

    test(`${label} getter returns an independent ${Result.name} in the existing order`, () => {
        const vec = new Vector(...original);
        const result = vec[swizzle];
        const expected = readOrder.map(i => original[i]);
        assert.equal(Object.getPrototypeOf(result), Result.prototype);
        assert.deepEqual([...result], expected);
        result[0] = 99;
        assert.deepEqual([...vec], original);
        vec[readOrder[0]] = 77;
        assert.deepEqual([...result], [99, ...expected.slice(1)]);
    });

    test(`${label} setter accepts a plain object and a separate ${Result.name}`, () => {
        const object = Object.freeze(Object.fromEntries(names.map((name, i) => [name, input[i]])));
        const vector = new Result(...input);
        for (const source of [object, vector]) {
            const target = new Vector(...original);
            target[swizzle] = source;
            assert.deepEqual([...target], written(input));
            assert.deepEqual(names.map(name => source[name]), input);
        }
    });

    test(`${label} setter preserves source components on self-assignment`, () => {
        const vec = new Vector(...original);
        vec[swizzle] = vec;
        assert.deepEqual([...vec], written(original));
    });

    test(`${label} setter reads through aliases before writing any component`, () => {
        const target = new Vector(...original);
        const source = {};
        const reads = [];
        for (const [i, name] of names.entries()) {
            Object.defineProperty(source, name, { get() {
                assert.deepEqual([...target], original, `target changed before reading ${name}`);
                reads.push(name);
                return target[i] + 10;
            } });
        }
        target[swizzle] = source;
        assert.deepEqual(reads.sort(), [...names].sort());
        assert.deepEqual([...target], written(original.map(value => value + 10)));
    });
}

for (const Vector of [Vec4, IntVec4]) {
    const original = [1, 2, 3, 4];
    const operand = [5, 6, 7, 8];

    test(`${Vector.name} static and instance addition use w`, () => {
        const a = new Vector(...original);
        const b = new Vector(...operand);
        assert.deepEqual([...Vector.add(a, b)], [6, 8, 10, 12]);
        assert.deepEqual([...a], original);
        assert.equal(a.add(b), a);
        assert.deepEqual([...a], [6, 8, 10, 12]);
        assert.deepEqual([...b], operand);
    });

    test(`${Vector.name} static and instance dot products use w`, () => {
        const a = new Vector(...original);
        const b = new Vector(...operand);
        assert.equal(Vector.dot(a, b), 70);
        assert.equal(a.dot(b), 70);
    });

    test(`${Vector.name}.from copies w into independent storage`, () => {
        const a = new Vector(...original);
        const copy = Vector.from(a);
        assert.deepEqual([...copy], original);
        copy[3] = 9;
        assert.deepEqual([...a], original);
    });

    test(`${Vector.name}.equals compares vectors that differ only in w`, () => {
        const a = new Vector(...original);
        assert.equal(a.equals(new Vector(...original)), true);
        assert.equal(a.equals(new Vector(1, 2, 3, 9)), false);
        assert.equal(a.equals({ x: 1, y: 2, z: 3, w: 9 }), false);
    });

    test(`${Vector.name}.distanceSquared includes a difference in w`, () => {
        const a = new Vector(...original);
        const b = new Vector(1, 2, 3, 9);
        assert.equal(Vector.distanceSquared(a, b), 25);
    });
}
