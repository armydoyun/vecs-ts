import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat, RotationPriority } from 'vecs-ts';
import type { Vec2Array, Vec3Array, Vec4Array, VecArray, VecLike, Vec3Like, Vec4Like } from 'vecs-ts';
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
