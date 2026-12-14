export { default as Quat } from "./quat.js";
export { default as Vec2 } from "./vec2.js";
export { default as Vec3 } from "./vec3.js";
export { default as Vec4 } from "./vec4.js";
export { default as IntVec2 } from "./int-vec2.js";
export { default as IntVec3 } from "./int-vec3.js";
export { default as IntVec4 } from "./int-vec4.js";
export { Mat2, Mat3 } from "./mat.js";
export var RotationPriority;
(function (RotationPriority) {
    RotationPriority[RotationPriority["XYZ"] = 0] = "XYZ";
    RotationPriority[RotationPriority["XZY"] = 1] = "XZY";
    RotationPriority[RotationPriority["YXZ"] = 2] = "YXZ";
    RotationPriority[RotationPriority["YZX"] = 3] = "YZX";
    RotationPriority[RotationPriority["ZXY"] = 4] = "ZXY";
    RotationPriority[RotationPriority["ZYX"] = 5] = "ZYX";
})(RotationPriority || (RotationPriority = {}));
