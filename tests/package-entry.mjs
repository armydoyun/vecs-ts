import assert from 'node:assert/strict';

// A child process can select a deep import as its first library module.
const first = process.argv[2] ?? 'vecs-ts';
const firstModule = await import(first);
const dist = new URL('./', first === 'vecs-ts' ? import.meta.resolve(first) : first);
const load = file => import(new URL(file, dist));
const { default: Vec2 } = await load('vec2.js');
const { default: Vec3 } = await load('vec3.js');
const { default: Vec4 } = await load('vec4.js');
const { default: IntVec2 } = await load('int-vec2.js');
const { default: IntVec3 } = await load('int-vec3.js');
const { default: IntVec4 } = await load('int-vec4.js');
const { default: Quat } = await load('quat.js');
const { default: Mat2 } = await load('mat2.js');
const { default: Mat3 } = await load('mat3.js');
const { default: Mat4 } = await load('mat4.js');
const { RotationPriority } = await load('rotation-priority.js');

function near(actual, expected) {
    assert.equal(actual.length, expected.length);
    for (const [i, value] of actual.entries()) {
        assert.ok(Math.abs(value - expected[i]) <= 1e-12, `component ${i}: ${value} != ${expected[i]}`);
    }
}

// Exercise the direct modules before explicitly loading either barrel.
const x = () => new Vec3(1, 0, 0);
const y = { x: 0, y: 1, z: 0 };
const z = { x: 0, y: 0, z: 1 };
const quarterTurn = Math.PI / 2;
assert.deepEqual([...Vec3.add(new Vec3(1, 2, 3), new Vec3(4, 5, 6))], [5, 7, 9]);
near(x().rotationFromQuaternion(z, quarterTurn).toArray(), [0, 1, 0]);
near(x().rotationFromEuler(new Vec3(0, 0, quarterTurn), RotationPriority.XYZ).toArray(), [0, 1, 0]);
near(Vec3.slerp(x(), y, 0.5).toArray(), [Math.SQRT1_2, Math.SQRT1_2, 0]);
near(x().slerp(y, 0.5).toArray(), [Math.SQRT1_2, Math.SQRT1_2, 0]);

const yx = new Vec3(1, 2, 3).yx;
const zyx = new Vec4(1, 2, 3, 4).zyx;
assert.ok(yx instanceof Vec2);
assert.ok(zyx instanceof Vec3);
assert.deepEqual(yx.toArray(), [2, 1]);
assert.deepEqual(zyx.toArray(), [3, 2, 1]);
assert.deepEqual(new Vec4(1, 2, 3, 4).yx.toArray(), [2, 1]);

const axis = Quat.fromEuler(0, 0, quarterTurn).getAxis();
assert.ok(axis instanceof Vec3);
near(axis.toArray(), [0, 0, 1]);
const rotated = x();
Quat.rotationTo(rotated, y).rotateVec3(rotated);
near(rotated.toArray(), [0, 1, 0]);

const intX = () => new IntVec3(5, 0, 0);
const eighthTurn = Math.PI / 4;
assert.deepEqual(intX().rotationFromQuaternion(z, eighthTurn).toArray(), [3, 3, 0]);
assert.deepEqual(intX().rotationFromEuler(new Vec4(0, 0, eighthTurn, 0), RotationPriority.XYZ).toArray(), [3, 3, 0]);
assert.deepEqual(intX().slerp(y, 0.5).toArray(), [3, 3, 0]);
assert.deepEqual([...Mat2.mul(new Mat2(1, 2, 3, 4), Mat2.scalar(2))], [2, 4, 6, 8]);
assert.deepEqual([...Mat3.mul(new Mat3(1, 2, 3, 4, 5, 6, 7, 8, 9), Mat3.scalar(2))],
    [2, 4, 6, 8, 10, 12, 14, 16, 18]);
assert.deepEqual([...Mat4.mul(new Mat4(...Array.from({ length: 16 }, (_, k) => k + 1)), Mat4.scalar(2))],
    Array.from({ length: 16 }, (_, k) => 2 * (k + 1)));
assert.equal(Mat4.identity.inversed.determinant, 1);

const vec = await load('vec.js');
const mat = await load('mat.js');
for (const [name, constructor] of Object.entries({ Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Mat4, Quat })) {
    assert.equal(typeof constructor, 'function');
    assert.equal(vec[name], constructor, name);
}
assert.equal(mat.Mat2, Mat2);
assert.equal(mat.Mat3, Mat3);
assert.equal(mat.Mat4, Mat4);
assert.equal(vec.RotationPriority, RotationPriority);
for (const [value, name] of ['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX'].entries()) {
    assert.equal(RotationPriority[name], value);
    assert.equal(RotationPriority[value], name);
}
if (first === 'vecs-ts') {
    // Deep imports by package specifier must keep working and share identity with the entry point.
    const specifiers = {
        Vec2: 'vec2.js', Vec3: 'vec3.js', Vec4: 'vec4.js', IntVec2: 'int-vec2.js', IntVec3: 'int-vec3.js',
        IntVec4: 'int-vec4.js', Quat: 'quat.js', Mat2: 'mat2.js', Mat3: 'mat3.js', Mat4: 'mat4.js',
    };
    for (const [name, file] of Object.entries(specifiers)) {
        assert.equal((await import(`vecs-ts/dist/${file}`)).default, firstModule[name], name);
    }
    assert.equal((await import('vecs-ts/dist/vec.js')).RotationPriority, firstModule.RotationPriority);
    assert.equal((await import('vecs-ts/dist/mat.js')).Mat3, firstModule.Mat3);
    assert.equal((await import('vecs-ts/dist/mat.js')).Mat4, firstModule.Mat4);
    assert.equal(firstModule, vec);
    console.log('Node ESM package entry point: constructors, enum identity and module operations verified.');
}
