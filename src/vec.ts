export { default as Quat } from "./quat.js";
export { default as Vec2 } from "./vec2.js";
export { default as Vec3 } from "./vec3.js";
export { default as Vec4 } from "./vec4.js";
export { default as IntVec2 } from "./int-vec2.js";
export { default as IntVec3 } from "./int-vec3.js";
export { default as IntVec4 } from "./int-vec4.js";
export { Mat2, Mat3 } from "./mat.js";

/** 고정 좌표축에 대한 능동 회전의 적용 순서입니다. XYZ는 X, Y, Z 순입니다. */
export enum RotationPriority {
    XYZ,
    XZY,
    YXZ,
    YZX,
    ZXY,
    ZYX
}

export type Vec2Array = [number, number];
export type Vec3Array = [number, number, number];
export type Vec4Array = [number, number, number, number];
export type VecArray = [number, number, number?, number?];
export type Vec2Like = {
    x: number;
    y: number;
};
export type Vec3Like = {
    x: number;
    y: number;
    z: number;
};
export type Vec4Like = {
    x: number;
    y: number;
    z: number
    w: number;
};
export type VecLike = {
    x: number;
    y: number;
    z?: number;
    w?: number;
};