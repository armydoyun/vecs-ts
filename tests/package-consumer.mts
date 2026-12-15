import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat, RotationPriority } from 'vecs-ts';
import type { Vec2Array, Vec3Array, Vec4Array, VecArray, VecLike, Vec2Like, Vec3Like, Vec4Like } from 'vecs-ts';
import { Mat2 as DeepMat2, Mat3 as DeepMat3 } from 'vecs-ts/dist/mat.js';
import type { Mat2Array, Mat3Array } from 'vecs-ts/dist/mat.js';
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
