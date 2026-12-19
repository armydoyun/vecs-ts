import Vec3 from "./vec3.js";
import Vec4 from "./vec4.js";
import type { Vec3Like, Vec4Like } from "./vec.js";
import type { RotationPriority } from "./rotation-priority.js";
export default class Mat4 {
    private readonly values;
    constructor(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number);
    static get identity(): Mat4;
    static get zero(): Mat4;
    static get one(): Mat4;
    static scalar(scalar: number): Mat4;
    /** 3D homogeneous translation; the translation is the last column. Reads `translation.x`, `.y` and `.z` once each. */
    static fromTranslation(translation: Vec3Like): Mat4;
    /** 3D homogeneous scale diag(x, y, z, 1). Reads `scale.x`, `scale.y` and `scale.z` once each. */
    static fromScale(scale: Vec3Like): Mat4;
    /** Active right-handed rotation about the X axis; +Y maps to +Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationX(radians: number): Mat4;
    /** Active right-handed rotation about the Y axis; +X maps to -Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationY(radians: number): Mat4;
    /** Active right-handed rotation about the Z axis; +X maps to +Y at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationZ(radians: number): Mat4;
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Active right-handed rotation by `radians` about `axis`. The axis may have any finite nonzero magnitude and
     * is unitized by largest-component scaling; a zero or non-finite axis throws `RangeError` even for angle 0.
     * Reads `axis.x`, `.y` and `.z` once each. A non-finite angle gives NaN in every rotation entry.
     */
    static fromAxisAngle(axis: Vec3Like, radians: number): Mat4;
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Fixed-axis Euler rotation from `Quat.fromEuler` (x, y, z are per-axis angles in radians; XYZ applies X, then Y,
     * then Z). An invalid `priority` throws `Error`; non-finite angles give NaN in every rotation entry.
     */
    static fromEuler(x: number, y: number, z: number, priority?: RotationPriority): Mat4;
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Pure rotation of the quaternion (x, y, z, w), w being the scalar part. Any finite nonzero magnitude is
     * accepted and only the direction is used (q and any nonzero multiple give the same rotation). A zero or non-finite
     * component set throws `RangeError`. Reads `x`, `y`, `z` and `w` once each.
     */
    static fromQuat(quaternion: Vec4Like): Mat4;
    /**
     * 3D homogeneous translation·rotation·scale `T·R·S` (scale first, then rotation, then translation): `[R·diag(s) t; 0 0 0 1]`.
     * Each column of the pure rotation block is multiplied by its scale component. The quaternion (x, y, z, w; w scalar) follows
     * `fromQuat`: any finite nonzero magnitude gives a pure rotation, zero or non-finite components throw `RangeError` even with
     * zero scale. Reads each required component of `translation`, `rotation` and `scale` once. Zero and negative scales are allowed;
     * translation and scale follow plain IEEE arithmetic and translation and the last row are stored exactly. The direct formula can
     * differ from a dense product in non-finite propagation and signed zeros.
     */
    static fromTRS(translation: Vec3Like, rotation: Vec4Like, scale: Vec3Like): Mat4;
    /**
     * Right-handed camera view matrix (world → view) for a camera at `eye` looking at `target`; `up` picks the screen's up direction.
     * Column vectors, row-major storage: `[x y z; ...]` rows are the camera axes in world space and the last column is `−dot(axis, eye)`.
     * In view space +X is right, +Y is up and the viewing direction is −Z, so `eye` maps to the origin and `target` to `(0, 0, −|target − eye|)`.
     * `up` need not be unit length or perpendicular to the view direction; it is projected onto the plane perpendicular to it.
     * This is the inverse of the camera's pose matrix, not the pose; no projection or clip-space convention is implied.
     *
     * `eye − target` is subtracted directly (both halved only if that overflows); directions are normalized after dividing by their
     * largest component. Throws `RangeError` for a non-finite component of any input, `eye` equal to `target`, a zero `up`, or an `up`
     * whose sine of the angle to the viewing axis (`|up × back|` for unit vectors) is at most 1e-8 (parallel or antiparallel within roughly
     * 1e-8 rad); no fallback `up` is substituted. It also throws if a translation entry is not representable as a finite number.
     * Every entry of a returned matrix is finite and the last row is exactly `[0, 0, 0, 1]`. Reads the x, y and z of each input once;
     * inputs are not modified. Rounding near the rejection boundary or for extreme magnitudes is not guaranteed to be exact.
     */
    static lookAt(eye: Vec3Like, target: Vec3Like, up: Vec3Like): Mat4;
    static add(a: Mat4, b: Mat4): Mat4;
    static sub(a: Mat4, b: Mat4): Mat4;
    static mul(a: Mat4, b: Mat4): Mat4;
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec4`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix: Mat4, vector: Vec4Like): Vec4;
    /**
     * Transforms the 3D point `point` (extended with homogeneous component 1) by `matrix` and divides by the
     * resulting homogeneous component. See the instance form for the contract.
     */
    static transformPoint(matrix: Mat4, point: Vec3Like): Vec3;
    /**
     * Applies only the upper-left 3×3 linear block of `matrix` to `direction`; translation is ignored.
     * See the instance form for the contract.
     */
    static transformDirection(matrix: Mat4, direction: Vec3Like): Vec3;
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
    get clone(): Mat4;
    /**
     * Determinant from the six 2×2 minors of the first two rows and of the last two rows (Laplace expansion along
     * row pairs). Only finite arithmetic on the entries is performed: a result outside the finite range is `Infinity`,
     * and an intermediate overflow can produce `NaN` even if the true determinant is representable.
     */
    get determinant(): number;
    getMinor(i: number, j: number): number;
    getCofactor(i: number, j: number): number;
    get cofactorMatrix(): Mat4;
    get adjugate(): Mat4;
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed(): Mat4;
    get transposed(): Mat4;
    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination.
     * @throws Error when a pivot is exactly zero (no epsilon is applied).
     * @throws RangeError for a non-finite component, when the inverse is not representable with finite components, or
     * when the candidate inverse X fails the residual check max(|A·X − I|, |X·A − I|) ≤ 1e-6 (a singular or very
     * ill-conditioned matrix). A failed call leaves this matrix unchanged.
     */
    invert(): Mat4;
    transpose(): Mat4;
    addScalar(scalar: number): Mat4;
    subScalar(scalar: number): Mat4;
    mulScalar(scalar: number): Mat4;
    divScalar(scalar: number): Mat4;
    add(matrix: Mat4): Mat4;
    sub(matrix: Mat4): Mat4;
    /** this = this · matrix, so `matrix` acts first on a column vector. `A.mul(A)` is the square of the original A. */
    mul(matrix: Mat4): Mat4;
    /**
     * Returns `this·v` as a new `Vec4`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector: Vec4Like): Vec4;
    /**
     * Transforms a 3D point as the column vector `(x, y, z, 1)` and returns a new `Vec3`:
     * `(xh / wh, yh / wh, zh / wh)` with `xh = m00x + m01y + m02z + m03` (and likewise for `yh`, `zh`) and
     * `wh = m30x + m31y + m32z + m33`. Affine and projective matrices are supported. The division is direct
     * IEEE-754 division: `wh = ±0` yields `±Infinity` or `NaN` and no exception, epsilon or clipping is applied.
     * The receiver and `point` are not modified.
     * Unlike `multiplyVector`, which is the raw same-dimension product, this adds the homogeneous component and divides.
     */
    transformPoint(point: Vec3Like): Vec3;
    /**
     * Applies the upper-left 3×3 linear block to `direction` and returns a new `Vec3`. The translation column and
     * the last row are not read, and the result is not normalized, so scale, reflection and shear change its length
     * and direction. The matrix is assumed to be affine (last row `[0, 0, 0, 1]`); this is not checked.
     * The receiver and `direction` are not modified.
     */
    transformDirection(direction: Vec3Like): Vec3;
    toString(): string;
    get [Symbol.toStringTag](): string;
}
