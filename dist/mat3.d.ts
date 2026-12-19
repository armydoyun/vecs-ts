import Vec2 from "./vec2.js";
import Vec3 from "./vec3.js";
import type { Vec2Like, Vec3Like, Vec4Like } from "./vec.js";
import type { RotationPriority } from "./rotation-priority.js";
export default class Mat3 {
    private readonly values;
    constructor(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number);
    static get identity(): Mat3;
    static get zero(): Mat3;
    static get one(): Mat3;
    static scalar(scalar: number): Mat3;
    /** 2D homogeneous translation [1 0 x; 0 1 y; 0 0 1]. Reads `translation.x` and `translation.y` once each. */
    static fromTranslation2D(translation: Vec2Like): Mat3;
    /** 2D homogeneous scale diag(x, y, 1). Reads `scale.x` and `scale.y` once each. */
    static fromScale2D(scale: Vec2Like): Mat3;
    /** 3D linear scale diag(x, y, z). Reads `scale.x`, `scale.y` and `scale.z` once each. Not a 2D affine transform. */
    static fromScale3D(scale: Vec3Like): Mat3;
    /** Active right-handed rotation about the X axis; +Y maps to +Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationX(radians: number): Mat3;
    /** Active right-handed rotation about the Y axis; +X maps to -Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationY(radians: number): Mat3;
    /** Active right-handed rotation about the Z axis; +X maps to +Y at π/2. Also the 2D homogeneous rotation. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationZ(radians: number): Mat3;
    /**
     * 3D linear rotation. Active right-handed rotation by `radians` about `axis`. The axis may have any finite nonzero magnitude and
     * is unitized by largest-component scaling; a zero or non-finite axis throws `RangeError` even for angle 0.
     * Reads `axis.x`, `.y` and `.z` once each. A non-finite angle gives NaN in every rotation entry.
     */
    static fromAxisAngle(axis: Vec3Like, radians: number): Mat3;
    /**
     * 3D linear rotation. Fixed-axis Euler rotation from `Quat.fromEuler` (x, y, z are per-axis angles in radians; XYZ applies X, then Y,
     * then Z). An invalid `priority` throws `Error`; non-finite angles give NaN in every rotation entry.
     */
    static fromEuler(x: number, y: number, z: number, priority?: RotationPriority): Mat3;
    /**
     * 3D linear rotation. Pure rotation of the quaternion (x, y, z, w), w being the scalar part. Any finite nonzero magnitude is
     * accepted and only the direction is used (q and any nonzero multiple give the same rotation). A zero or non-finite
     * component set throws `RangeError`. Reads `x`, `y`, `z` and `w` once each.
     */
    static fromQuat(quaternion: Vec4Like): Mat3;
    /**
     * 2D homogeneous translation·rotation·scale `T·R·S` (scale first, then the active counter-clockwise rotation by `radians`,
     * then translation): `[c·sx −s·sy tx; s·sx c·sy ty; 0 0 1]` with `c = cos θ`, `s = sin θ`. Each rotation column is multiplied by its
     * scale component. Reads `translation.x/.y` and `scale.x/.y` once each and uses one `Math.sin` and one `Math.cos`. Zero and
     * negative scales are allowed. Plain IEEE arithmetic: a non-finite angle makes the upper-left 2×2 block `NaN`; translation and the
     * last row are stored exactly. The direct formula can differ from a dense product in non-finite propagation and signed zeros.
     */
    static fromTRS2D(translation: Vec2Like, radians: number, scale: Vec2Like): Mat3;
    static add(a: Mat3, b: Mat3): Mat3;
    static sub(a: Mat3, b: Mat3): Mat3;
    static mul(a: Mat3, b: Mat3): Mat3;
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec3`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix: Mat3, vector: Vec3Like): Vec3;
    /**
     * Transforms the 2D point `point` (extended with homogeneous component 1) by `matrix` and divides by the
     * resulting homogeneous component. See the instance form for the contract.
     */
    static transformPoint(matrix: Mat3, point: Vec2Like): Vec2;
    /**
     * Applies only the upper-left 2×2 linear block of `matrix` to `direction`; translation is ignored.
     * See the instance form for the contract.
     */
    static transformDirection(matrix: Mat3, direction: Vec2Like): Vec2;
    getRows(): Generator<number[], void, unknown>;
    getColumns(): Generator<number[], void, unknown>;
    [Symbol.iterator](): Generator<number>;
    getRow(row: number): number[];
    getColumn(col: number): number[];
    get(i: number, j: number): number;
    set(i: number, j: number, value: number): void;
    get diagonal(): number[];
    get antiDiagonal(): number[];
    get trace(): number;
    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    get frobeniusNorm(): number;
    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    get norm(): number;
    /** Maximum absolute column sum. */
    get norm1(): number;
    /** Maximum absolute row sum. */
    get normInf(): number;
    get clone(): Mat3;
    get determinant(): number;
    getMinor(i: number, j: number): number;
    getCofactor(i: number, j: number): number;
    get adjugate(): Mat3;
    get cofactorMatrix(): Mat3;
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed(): Mat3;
    get transposed(): Mat3;
    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination (the same numerical policy as Mat4).
     * @throws Error when a pivot is exactly zero (no epsilon is applied).
     * @throws RangeError for a non-finite component, when the inverse is not representable with finite components, or
     * when the candidate inverse X fails the residual check max(|A·X − I|, |X·A − I|) ≤ 1e-6 (a singular or very
     * ill-conditioned matrix). A failed call leaves this matrix unchanged.
     */
    invert(): Mat3;
    transpose(): Mat3;
    addScalar(scalar: number): Mat3;
    subScalar(scalar: number): Mat3;
    mulScalar(scalar: number): Mat3;
    divScalar(scalar: number): Mat3;
    add(matrix: Mat3): Mat3;
    sub(matrix: Mat3): Mat3;
    mul(matrix: Mat3): Mat3;
    /**
     * Returns `this·v` as a new `Vec3`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector: Vec3Like): Vec3;
    /**
     * Transforms a 2D point as the column vector `(x, y, 1)` and returns a new `Vec2`:
     * `(xh / wh, yh / wh)` with `xh = m00x + m01y + m02`, `yh = m10x + m11y + m12`, `wh = m20x + m21y + m22`.
     * Affine and projective matrices are supported. The division is direct IEEE-754 division: `wh = ±0` yields
     * `±Infinity` or `NaN` and no exception, epsilon or clipping is applied. The receiver and `point` are not modified.
     * Unlike `multiplyVector`, which is the raw same-dimension product, this adds the homogeneous component and divides.
     */
    transformPoint(point: Vec2Like): Vec2;
    /**
     * Applies the upper-left 2×2 linear block to `direction` and returns a new `Vec2`:
     * `(m00x + m01y, m10x + m11y)`. The translation column and the last row are not read, and the result is not
     * normalized, so scale, reflection and shear change its length and direction. The matrix is assumed to be affine
     * (last row `[0, 0, 1]`); this is not checked. The receiver and `direction` are not modified.
     */
    transformDirection(direction: Vec2Like): Vec2;
    toString(): string;
    get [Symbol.toStringTag](): string;
}
