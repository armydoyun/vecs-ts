import Quat from "./quat.js";
import type { RotationPriority } from "./rotation-priority.js";
import type { Vec3Like, Vec4Like } from "./vec.js";
import type { Mat3Array } from "./mat.js";

/*
 * Internal fixed-dimension rotation formulas shared by Mat3 and Mat4 (EXPANSION-03B).
 * Not exported from the public barrel and not a supported API.
 * Every function returns a fresh row-major 3×3 block; there is no shared scratch state.
 */

/**
 * Rodrigues rotation block for a finite nonzero axis of any magnitude and any angle.
 * Components are divided by the largest magnitude first and only then unitized, so neither the squared original
 * length nor its reciprocal is ever formed. A non-finite angle yields an all-NaN block.
 */
export function axisAngleBlock(axis: Vec3Like, radians: number): Mat3Array {
    const { x, y, z } = axis;
    const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (m === 0 || !Number.isFinite(m)) {
        throw new RangeError("The rotation axis must have finite components and at least one nonzero component.");
    }
    const sx = x / m, sy = y / m, sz = z / m;
    const length = Math.hypot(sx, sy, sz);
    const a = sx / length, b = sy / length, c = sz / length;
    const cos = Math.cos(radians), sin = Math.sin(radians);
    const t = 1 - cos;
    return [
        cos + a * a * t, a * b * t - c * sin, a * c * t + b * sin,
        a * b * t + c * sin, cos + b * b * t, b * c * t - a * sin,
        a * c * t - b * sin, b * c * t + a * sin, cos + c * c * t,
    ];
}

/**
 * Pure rotation block of q(v,0)q⁻¹ for scalar-last components. The components are divided by their largest magnitude
 * and k = 2 / Σ (scaled components)² is applied, so the original norm is never formed. Performs no validation: a zero
 * or non-finite largest magnitude propagates NaN, which is how Euler angles that are not finite stay IEEE-style.
 */
function scaledQuatBlock(x: number, y: number, z: number, w: number): Mat3Array {
    const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w));
    const a = x / m, b = y / m, c = z / m, d = w / m;
    const k = 2 / (a * a + b * b + c * c + d * d);
    return [
        1 - k * (b * b + c * c), k * (a * b - c * d), k * (a * c + b * d),
        k * (a * b + c * d), 1 - k * (a * a + c * c), k * (b * c - a * d),
        k * (a * c - b * d), k * (b * c + a * d), 1 - k * (a * a + b * b),
    ];
}

/** Rotation block for any finite nonzero quaternion (x, y, z, w), w being the scalar part. */
export function quatBlock(quaternion: Vec4Like): Mat3Array {
    const { x, y, z, w } = quaternion;
    const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w));
    if (m === 0 || !Number.isFinite(m)) {
        throw new RangeError("The quaternion must have finite components and at least one nonzero component.");
    }
    return scaledQuatBlock(x, y, z, w);
}

/**
 * Rotation block for fixed-axis Euler angles, built from the existing `Quat.fromEuler`. An invalid priority throws
 * the existing `Error`; non-finite angles produce an all-NaN block instead of an exception.
 */
export function eulerBlock(x: number, y: number, z: number, priority?: RotationPriority): Mat3Array {
    const q = Quat.fromEuler(x, y, z, priority);
    return scaledQuatBlock(q.x, q.y, q.z, q.w);
}
