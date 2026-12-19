import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Mat4, Quat, RotationPriority } from 'vecs-ts';
import type { Vec2Array, Vec3Array, Vec4Array, VecArray, VecLike, Vec2Like, Vec3Like, Vec4Like } from 'vecs-ts';
import { Mat2 as DeepMat2, Mat3 as DeepMat3, Mat4 as BarrelMat4 } from 'vecs-ts/dist/mat.js';
import type { Mat2Array, Mat3Array, Mat4Array } from 'vecs-ts/dist/mat.js';
import DeepMat4 from 'vecs-ts/dist/mat4.js';
import DeepVec3 from 'vecs-ts/dist/vec3.js';
import DeepQuat from 'vecs-ts/dist/quat.js';
import { RotationPriority as DeepRotationPriority } from 'vecs-ts/dist/rotation-priority.js';

const v: Vec3 = new Vec3(1, 2, 3);
const m: Mat3 = Mat3.identity;
export const api = { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat, v, m };

const xy: VecLike = { x: 1, y: 2 };
const xyz: Vec3Like = { ...xy, z: 3 };
const xyzw: Vec4Like = { ...xyz, w: 4 };
const priority: RotationPriority = DeepRotationPriority.ZYX;
const deepVec: DeepVec3 = new Vec3(1, 2, 3);
const deepQuat: DeepQuat = Quat.fromEuler(0, 0, 1, priority);
const v2: Vec2Array = Vec2.add(xy, xy).toArray();
const v3: Vec3Array = deepVec.add(xy).rotationFromEuler(xyzw, priority).toArray();
const v4: Vec4Array = Vec4.add(xyzw, xyzw).toArray();
const mixed: VecArray = v2;
const slice2: Mat2Array = [1, 2, 3, 4];
const slice3: Mat3Array = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const matrix2: Mat2 = new DeepMat2(...slice2);
const matrix3: Mat3 = new DeepMat3(...slice3);
export const compatibility = { v2, v3, v4, mixed, deepQuat, matrix2, matrix3 };

// EXPANSION-01B: angleTo is a scalar query on every vector dimension.
const angle2: number = new Vec2(1, 0).angleTo(xy);
const angle3: number = new Vec3(1, 0, 0).angleTo(xyz);
const angle3FromVec4: number = new Vec3(1, 0, 0).angleTo(xyzw);
const angle4: number = new Vec4(1, 0, 0, 0).angleTo(xyzw);
export const angles: number[] = [angle2, angle3, angle3FromVec4, angle4];

// EXPANSION-01C: equals is an exact boolean query and equalsApprox takes an optional number epsilon.
const xy2: Vec2Like = xy;
export const equality: boolean[] = [
    new Vec2(1, 2).equals(xy2), new Vec2(1, 2).equalsApprox(xy2), new Vec2(1, 2).equalsApprox(xy2, 1e-3),
    new Vec3(1, 2, 3).equals(xyz), new Vec3(1, 2, 3).equalsApprox(xyz), new Vec3(1, 2, 3).equalsApprox(xyz, 1e-3),
    new Vec4(1, 2, 3, 4).equals(xyzw), new Vec4(1, 2, 3, 4).equalsApprox(xyzw), new Vec4(1, 2, 3, 4).equalsApprox(xyzw, 1e-3),
    new IntVec2(1, 2).equals(xy2), new IntVec2(1, 2).equalsApprox(xy2), new IntVec2(1, 2).equalsApprox(xy2, 0.5),
    new IntVec3(1, 2, 3).equals(xyz), new IntVec3(1, 2, 3).equalsApprox(xyz), new IntVec3(1, 2, 3).equalsApprox(xyz, 0.5),
    new IntVec4(1, 2, 3, 4).equals(xyzw), new IntVec4(1, 2, 3, 4).equalsApprox(xyzw), new IntVec4(1, 2, 3, 4).equalsApprox(xyzw, 0.5),
];
// The input types are unchanged: Vec2/Vec3 receivers still accept Vec2Like/Vec3Like and the others still require
// their own dimension's components.
new Vec3(1, 2, 3).equalsApprox(xyz, undefined);
// @ts-expect-error epsilon must be a number
new Vec3(1, 2, 3).equalsApprox(xyz, '1e-6');
// @ts-expect-error Vec3.equals no longer takes a second argument (it was an epsilon before EXPANSION-01C)
new Vec3(1, 2, 3).equals(xyz, 1e-6);
// @ts-expect-error Vec2.equals no longer takes a second argument (it was an epsilon before EXPANSION-01C)
new Vec2(1, 2).equals(xy2, 1e-6);
// @ts-expect-error Vec4.equals requires w
new Vec4(1, 2, 3, 4).equals(xyz);
// @ts-expect-error Vec4.equalsApprox requires w
new Vec4(1, 2, 3, 4).equalsApprox(xyz);
// @ts-expect-error IntVec3.equals still requires z
new IntVec3(1, 2, 3).equals(xy2);

// EXPANSION-01C-FIX: Vec3/Vec4 project and reflect accept VecLike (required x/y, optional z/w) and keep their return types.
const xy3: Vec2Like = xy;
export const mixedDimension: [Vec3, Vec3, Vec4, Vec4, Vec3, Vec3, Vec4, Vec4] = [
    new Vec3(1, 2, 3).project(xy),
    new Vec3(1, 2, 3).reflect(xy3),
    new Vec4(1, 2, 3, 4).project(xyz),
    new Vec4(1, 2, 3, 4).reflect(xyzw),
    new Vec3(1, 2, 3).project(xyz),
    new Vec3(1, 2, 3).reflect(xyzw),
    new Vec4(1, 2, 3, 4).project({ x: 0, y: 1, w: 1 }),
    new Vec4(1, 2, 3, 4).reflect({ x: 0, y: 1 }),
];
const chained: Vec3 = new Vec3(1, 2, 3).project(xy).reflect(xy);
export const chainedProjection: Vec3 = chained;
// @ts-expect-error x and y are required
new Vec3(1, 2, 3).project({ y: 1 });
// @ts-expect-error x and y are required
new Vec3(1, 2, 3).reflect({ x: 1, z: 1 });
// @ts-expect-error x and y are required
new Vec4(1, 2, 3, 4).project({ x: 1, w: 1 });
// @ts-expect-error x and y are required
new Vec4(1, 2, 3, 4).reflect({ z: 1, w: 1 });

// EXPANSION-02A: Mat4 is reachable from the root, the mat barrel and its own module with one constructor type.
const slice4: Mat4Array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const matrix4: Mat4 = new DeepMat4(...slice4);
const barrelMatrix4: BarrelMat4 = new Mat4(...slice4);
const sameType: DeepMat4 = barrelMatrix4;
const rowGenerator: Generator<number[], void, unknown> = matrix4.getRows();
const columnGenerator: Generator<number[], void, unknown> = matrix4.getColumns();
const iterator: Generator<number> = matrix4[Symbol.iterator]();
const flat: number[] = [...matrix4];
const rows4: number[][] = [...matrix4.getRows()];
export const mat4Matrices: Mat4[] = [
    Mat4.identity, Mat4.zero, Mat4.one, Mat4.scalar(2), matrix4.clone, Mat4.add(matrix4, sameType),
    Mat4.sub(matrix4, sameType), Mat4.mul(matrix4, sameType), matrix4.clone.add(sameType), matrix4.clone.sub(sameType),
    matrix4.clone.mul(sameType), matrix4.clone.addScalar(1), matrix4.clone.subScalar(1), matrix4.clone.mulScalar(2),
    matrix4.clone.divScalar(2), matrix4.clone.transpose(), matrix4.transposed, matrix4.cofactorMatrix, matrix4.adjugate,
    Mat4.identity.inversed, Mat4.identity.invert(),
];
export const mat4Numbers: number[] = [
    matrix4.determinant, matrix4.trace, matrix4.norm, matrix4.frobeniusNorm, matrix4.norm1, matrix4.normInf,
    matrix4.get(0, 0), matrix4.getMinor(0, 1), matrix4.getCofactor(1, 0),
];
export const mat4Arrays: number[][] = [matrix4.getRow(0), matrix4.getColumn(0), matrix4.diagonal, matrix4.antiDiagonal, flat];
const setResult: void = matrix4.set(0, 0, 1);
const text: string = matrix4.toString();
const tag: string = matrix4[Symbol.toStringTag];
export const mat4Misc = { setResult, text, tag };
export const mat4Generators = { rowGenerator, columnGenerator, iterator, rows4 };
// @ts-expect-error Mat4 needs exactly 16 components
new Mat4(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);
// @ts-expect-error Mat4 needs exactly 16 components
new Mat4(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17);
// @ts-expect-error a Mat4Array with a missing component is a type error
const short: Mat4Array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
// @ts-expect-error a Mat4Array with an extra component is a type error
const long: Mat4Array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
// @ts-expect-error Mat4 operations take Mat4, not Mat3
Mat4.add(matrix4, Mat3.identity);
// @ts-expect-error get needs both indices as numbers
matrix4.get('0', 0);
// @ts-expect-error the inverse getter is read-only for the type system
matrix4.inversed = matrix4;
export const unusedMat4Negatives = [short, long];

// EXPANSION-02B1: MatN.multiplyVector takes the matching VecNLike and returns a new real vector of that dimension.
const point2: Vec2Like = { x: 1, y: 2 };
const point3: Vec3Like = { x: 1, y: 2, z: 3 };
const point4: Vec4Like = { x: 1, y: 2, z: 3, w: 4 };
const product2: Vec2 = Mat2.multiplyVector(matrix2, point2);
const product3: Vec3 = Mat3.multiplyVector(matrix3, point3);
const product4: Vec4 = Mat4.multiplyVector(matrix4, point4);
const instance2: Vec2 = matrix2.multiplyVector(new Vec2(1, 2));
const instance3: Vec3 = matrix3.multiplyVector(new IntVec3(1, 2, 3));
const instance4: Vec4 = matrix4.multiplyVector(new Vec4(1, 2, 3, 4));
const deepProduct3: DeepVec3 = new DeepMat3(...slice3).multiplyVector({ x: 1, y: 2, z: 3 });
const barrelProduct4: Vec4 = BarrelMat4.multiplyVector(new DeepMat4(...slice4), point4);
export const multiplyVectorResults = {
    product2, product3, product4, instance2, instance3, instance4, deepProduct3, barrelProduct4,
};
// @ts-expect-error Vec2Like needs y
Mat2.multiplyVector(matrix2, { x: 1 });
// @ts-expect-error Vec3Like needs z
matrix3.multiplyVector({ x: 1, y: 2 });
// @ts-expect-error Vec4Like needs w
Mat4.multiplyVector(matrix4, { x: 1, y: 2, z: 3 });
// @ts-expect-error a Vec2 is not a Vec3Like
Mat3.multiplyVector(matrix3, new Vec2(1, 2));
// @ts-expect-error a Vec3 is not a Vec4Like
matrix4.multiplyVector(new Vec3(1, 2, 3));
// @ts-expect-error a VecLike with optional z is not a Vec3Like
matrix3.multiplyVector(xy);
// @ts-expect-error array input is not supported
Mat2.multiplyVector(matrix2, [1, 2]);
// @ts-expect-error array input is not supported
matrix4.multiplyVector(slice4);
// @ts-expect-error the static form takes a matrix first
Mat3.multiplyVector(point3, matrix3);
// @ts-expect-error a Mat3 is not a Mat2
Mat2.multiplyVector(matrix3, point2);
// @ts-expect-error Mat2 returns a Vec2, not a Vec3
export const wrongResult: Vec3 = matrix2.multiplyVector(point2);

// EXPANSION-02B2: Mat3 transforms Vec2Like points/directions, Mat4 transforms Vec3Like; both return a new real vector.
const tp3: Vec2 = Mat3.transformPoint(matrix3, { x: 1, y: 2 });
const td3: Vec2 = Mat3.transformDirection(matrix3, new Vec2(1, 2));
const tpi3: Vec2 = matrix3.transformPoint(new IntVec2(1, 2));
const tdi3: Vec2 = matrix3.transformDirection(new Vec3(1, 2, 3));
const tp4: Vec3 = Mat4.transformPoint(matrix4, point3);
const td4: Vec3 = Mat4.transformDirection(matrix4, new IntVec3(1, 2, 3));
const tpi4: Vec3 = matrix4.transformPoint(new Vec3(1, 2, 3));
const tdi4: Vec3 = matrix4.transformDirection(new Vec4(1, 2, 3, 4));
const deepTp3: Vec2 = new DeepMat3(...slice3).transformPoint({ x: 1, y: 2 });
const barrelTd4: Vec3 = BarrelMat4.transformDirection(new DeepMat4(...slice4), point3);
export const transformResults = { tp3, td3, tpi3, tdi3, tp4, td4, tpi4, tdi4, deepTp3, barrelTd4 };
// @ts-expect-error Vec2Like needs y
Mat3.transformPoint(matrix3, { x: 1 });
// @ts-expect-error Vec3Like needs z
matrix4.transformDirection({ x: 1, y: 2 });
// @ts-expect-error a Vec2 is not a Vec3Like
Mat4.transformPoint(matrix4, new Vec2(1, 2));
// @ts-expect-error a number is not a vector
matrix3.transformDirection(1);
// @ts-expect-error array input is not supported
Mat3.transformPoint(matrix3, [1, 2]);
// @ts-expect-error array input is not supported
matrix4.transformDirection([1, 2, 3]);
// @ts-expect-error the static form takes a matrix first
Mat4.transformPoint(point3, matrix4);
// @ts-expect-error a Mat4 is not a Mat3
Mat3.transformDirection(matrix4, point2);
// @ts-expect-error Mat2 has no transformPoint
matrix2.transformPoint(point2);
// @ts-expect-error Mat2 has no transformDirection
Mat2.transformDirection(matrix2, point2);
// @ts-expect-error Mat3 returns a Vec2, not a Vec3
export const wrongTransform3: Vec3 = matrix3.transformPoint(point2);
// @ts-expect-error Mat4 returns a Vec3, not a Vec4
export const wrongTransform4: Vec4 = matrix4.transformDirection(point3);

// EXPANSION-03A: static transform factories return a new matrix of the same class; vector inputs are structural.
const f2a: Mat2 = Mat2.fromScale({ x: 2, y: 3 });
const f2b: Mat2 = Mat2.fromRotation(Math.PI / 2);
const f3a: Mat3 = Mat3.fromTranslation2D(new Vec3(1, 2, 99));
const f3b: Mat3 = Mat3.fromScale2D(new IntVec2(2, 3));
const f3c: Mat3 = Mat3.fromScale3D(new IntVec3(2, 3, 4));
const f3d: Mat3 = Mat3.fromRotationX(1);
const f3e: Mat3 = Mat3.fromRotationY(1);
const f3f: Mat3 = Mat3.fromRotationZ(1);
const f4a: Mat4 = Mat4.fromTranslation(new Vec4(1, 2, 3, 4));
const f4b: Mat4 = Mat4.fromScale({ x: 1, y: 2, z: 3 });
const f4c: Mat4 = Mat4.fromRotationX(1);
const f4d: Mat4 = Mat4.fromRotationY(1);
const f4e: Mat4 = Mat4.fromRotationZ(1);
const barrelF4: BarrelMat4 = BarrelMat4.fromRotationZ(0);
const deepF4: DeepMat4 = DeepMat4.fromTranslation({ x: 0, y: 0, z: 0 });
const deepF3: DeepMat3 = DeepMat3.fromScale3D({ x: 1, y: 1, z: 1 });
const composed: Mat4 = Mat4.mul(f4a, Mat4.mul(f4e, f4b));
export const factoryResults = [f2a, f2b, f3a, f3b, f3c, f3d, f3e, f3f, f4a, f4b, f4c, f4d, f4e, barrelF4, deepF4, deepF3, composed];
// EXPANSION-03B: axis-angle, Euler and quaternion rotation factories return a new matrix of the same class.
const r3a: Mat3 = Mat3.fromAxisAngle(new Vec4(0, 0, 1, 9), 1);
const r3b: Mat3 = Mat3.fromEuler(1, 2, 3);
const r3c: Mat3 = Mat3.fromEuler(1, 2, 3, RotationPriority.ZYX);
const r3d: Mat3 = Mat3.fromQuat(new Quat(0, 0, 0, 1));
const r4a: Mat4 = Mat4.fromAxisAngle(new IntVec3(1, 0, 0), 1);
const r4b: Mat4 = Mat4.fromEuler(1, 2, 3, DeepRotationPriority.XZY);
const r4c: Mat4 = Mat4.fromQuat(new IntVec4(0, 0, 0, 1));
const r4d: Mat4 = Mat4.fromQuat(new Vec4(0, 0, 0, 1));
const r4e: Mat4 = BarrelMat4.fromQuat({ x: 0, y: 0, z: 0, w: 1 });
const r3e: Mat3 = DeepMat3.fromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI);
export const rotationFactoryResults = [r3a, r3b, r3c, r3d, r4a, r4b, r4c, r4d, r4e, r3e];
// @ts-expect-error a Vec2 is not a Vec3Like axis
Mat3.fromAxisAngle(new Vec2(1, 0), 1);
// @ts-expect-error array axis is not supported
Mat4.fromAxisAngle([0, 0, 1], 1);
// @ts-expect-error the angle must be a number
Mat3.fromAxisAngle({ x: 0, y: 0, z: 1 }, '1');
// @ts-expect-error a Vec3 lacks the scalar part w
Mat3.fromQuat(new Vec3(0, 0, 1));
// @ts-expect-error array quaternion is not supported
Mat4.fromQuat([0, 0, 0, 1]);
// @ts-expect-error array/vector Euler overloads do not exist
Mat3.fromEuler(new Vec3(1, 2, 3));
// @ts-expect-error priority must be a RotationPriority
Mat4.fromEuler(1, 2, 3, 'XYZ');
// @ts-expect-error Euler angles must be numbers
Mat4.fromEuler(1, 2, '3');
// EXPANSION-03C: TRS factories return a new matrix of the same class; vector and quaternion inputs are structural.
const trs3a: Mat3 = Mat3.fromTRS2D(new Vec3(1, 2, 99), Math.PI / 2, new IntVec2(2, -3));
const trs3b: Mat3 = DeepMat3.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 1 });
const trs4a: Mat4 = Mat4.fromTRS(new Vec4(1, 2, 3, 4), new Quat(0, 0, 0, 1), new IntVec3(1, 2, 3));
const trs4b: Mat4 = BarrelMat4.fromTRS({ x: 0, y: 0, z: 0 }, new IntVec4(0, 0, 0, 1), { x: 1, y: 1, z: 1 });
const trs4c: DeepMat4 = DeepMat4.fromTRS(new Vec3(0, 0, 0), new Vec4(0, 0, 0, 1), new Vec3(1, 1, 1));
const trsWorld: Mat4 = Mat4.mul(trs4a, trs4b);
export const trsFactoryResults = [trs3a, trs3b, trs4a, trs4b, trs4c, trsWorld];
// @ts-expect-error array translation is not supported
Mat3.fromTRS2D([1, 2], 0, { x: 1, y: 1 });
// @ts-expect-error the 2D angle must be a number
Mat3.fromTRS2D({ x: 1, y: 2 }, '0', { x: 1, y: 1 });
// @ts-expect-error scale must be a vector, not a number
Mat3.fromTRS2D({ x: 1, y: 2 }, 0, 2);
// @ts-expect-error a 3D vector translation is required for Mat4
Mat4.fromTRS(new Vec2(1, 2), { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
// @ts-expect-error a Vec3 lacks the scalar part w
Mat4.fromTRS({ x: 0, y: 0, z: 0 }, new Vec3(0, 0, 1), { x: 1, y: 1, z: 1 });
// @ts-expect-error array quaternion is not supported
Mat4.fromTRS({ x: 0, y: 0, z: 0 }, [0, 0, 0, 1], { x: 1, y: 1, z: 1 });
// @ts-expect-error a rotation matrix is not a quaternion
Mat4.fromTRS({ x: 0, y: 0, z: 0 }, Mat4.scalar(1), { x: 1, y: 1, z: 1 });
// @ts-expect-error scale cannot be a bare number
Mat4.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 2);
// @ts-expect-error Vec3Like scale needs z
Mat4.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1 });
// @ts-expect-error there is no instance form
trs4a.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
// @ts-expect-error Mat2 has no TRS factory
Mat2.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 1 });
// @ts-expect-error Mat3 has no 3D TRS factory
Mat3.fromTRS({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
// @ts-expect-error Mat4 has no 2D TRS factory
Mat4.fromTRS2D({ x: 0, y: 0 }, 0, { x: 1, y: 1 });
// EXPANSION-04A: Mat4.lookAt(eye, target, up) returns a new Mat4; the inputs are structural 3D vectors and all three are required.
const view1: Mat4 = Mat4.lookAt(new Vec3(0, 0, 5), new Vec3(0, 0, 0), new Vec3(0, 1, 0));
const view2: Mat4 = BarrelMat4.lookAt(new Vec4(1, 2, 3, 4), new IntVec3(0, 0, 0), { x: 0, y: 1, z: 0 });
const view3: DeepMat4 = DeepMat4.lookAt({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 }, new IntVec4(0, 1, 0, 0));
export const lookAtResults = [view1, view2, view3, Mat4.mul(view1, view2)];
// @ts-expect-error the up vector is required
Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 });
// @ts-expect-error array vectors are not supported
Mat4.lookAt([0, 0, 5], { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error a Vec2 lacks z
Mat4.lookAt(new Vec2(0, 5), { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error the target needs z
Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error up must be a vector, not a number
Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, 1);
// @ts-expect-error a fourth argument is not accepted
Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, 1);
// @ts-expect-error the result is a Mat4, not a Mat3
const viewAsMat3: Mat3 = Mat4.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error there is no instance form
view1.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error Mat3 has no lookAt
Mat3.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
// @ts-expect-error Mat2 has no lookAt
Mat2.lookAt({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
export { viewAsMat3 };
// @ts-expect-error there is no instance form
r3a.fromQuat({ x: 0, y: 0, z: 0, w: 1 });
// @ts-expect-error Mat2 has no 3D rotation factory
Mat2.fromAxisAngle({ x: 0, y: 0, z: 1 }, 1);
// @ts-expect-error Vec2Like needs y
Mat2.fromScale({ x: 1 });
// @ts-expect-error array input is not supported
Mat3.fromTranslation2D([1, 2]);
// @ts-expect-error Vec3Like needs z
Mat3.fromScale3D({ x: 1, y: 2 });
// @ts-expect-error a Vec2 is not a Vec3Like
Mat4.fromTranslation(new Vec2(1, 2));
// @ts-expect-error a bare number is not a vector
Mat4.fromScale(2);
// @ts-expect-error the angle must be a number
Mat2.fromRotation('90');
// @ts-expect-error the angle must be a number
Mat3.fromRotationX({ x: 1 });
// @ts-expect-error the angle is required
Mat4.fromRotationY();
// @ts-expect-error a Mat4 is not a Mat3
export const wrongFactoryResult: Mat3 = Mat4.fromRotationZ(1);
// @ts-expect-error Mat2 has no translation factory
Mat2.fromTranslation({ x: 1, y: 2 });
// @ts-expect-error Mat3 has no ambiguous fromScale
Mat3.fromScale({ x: 1, y: 2 });
// @ts-expect-error there is no instance form
matrix4.fromRotationX(1);
