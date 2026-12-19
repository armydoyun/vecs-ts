import type { RotationPriority } from "./rotation-priority.js";
import type { Vec3Like, Vec4Like } from "./vec.js";
import type { Mat3Array } from "./mat.js";
/**
 * Rodrigues rotation block for a finite nonzero axis of any magnitude and any angle.
 * Components are divided by the largest magnitude first and only then unitized, so neither the squared original
 * length nor its reciprocal is ever formed. A non-finite angle yields an all-NaN block.
 */
export declare function axisAngleBlock(axis: Vec3Like, radians: number): Mat3Array;
/** Rotation block for any finite nonzero quaternion (x, y, z, w), w being the scalar part. */
export declare function quatBlock(quaternion: Vec4Like): Mat3Array;
/**
 * Rotation block for fixed-axis Euler angles, built from the existing `Quat.fromEuler`. An invalid priority throws
 * the existing `Error`; non-finite angles produce an all-NaN block instead of an exception.
 */
export declare function eulerBlock(x: number, y: number, z: number, priority?: RotationPriority): Mat3Array;
