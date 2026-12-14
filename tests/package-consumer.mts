import { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat } from 'vecs-ts';

const v: Vec3 = new Vec3(1, 2, 3);
const m: Mat3 = Mat3.identity;
export const api = { Vec2, Vec3, Vec4, IntVec2, IntVec3, IntVec4, Mat2, Mat3, Quat, v, m };
