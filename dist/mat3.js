import Vec2 from "./vec2.js";
import Vec3 from "./vec3.js";
import { axisAngleBlock, eulerBlock, quatBlock } from "./rotation-matrix.js";
const DIMENSION = 3;
const SINGULAR_MESSAGE = "This matrix is singular and cannot be inversed.";
/** Largest accepted |A·X − I| and |X·A − I| entry of a computed inverse X. A result-quality bound, not a singularity test. */
const RESIDUAL_LIMIT = 1e-6;
/** Work buffer for [A | I] (3×6). Every entry is rewritten at the start of each call. */
const inverseBuffer = new Float64Array(18);
/**
 * Largest entry of |A·X − I| and |X·A − I| for the candidate inverse X stored in columns 3..5 of the work buffer.
 * Computed directly from the buffers without allocating. NaN propagates through Math.max.
 */
function inverseResidual(source, work) {
    let residual = 0;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            let left = 0, right = 0;
            for (let k = 0; k < 3; k++) {
                left += source[i * 3 + k] * work[k * 6 + 3 + j];
                right += work[i * 6 + 3 + k] * source[k * 3 + j];
            }
            const expected = i === j ? 1 : 0;
            residual = Math.max(residual, Math.abs(left - expected), Math.abs(right - expected));
        }
    }
    return residual;
}
/**
 * out = source⁻¹ by Gauss–Jordan elimination of [A | I] with partial pivoting, followed by a two-sided residual check
 * of the candidate. `out` may be `source`; it is written only after the whole computation and the check succeeded, so a
 * failure leaves both buffers unchanged. Same numerical policy as Mat4.
 */
function invertInto(source, out) {
    for (let k = 0; k < 9; k++) {
        if (!Number.isFinite(source[k])) {
            throw new RangeError("Mat3 cannot be inversed because it has a non-finite component.");
        }
    }
    const w = inverseBuffer;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            w[i * 6 + j] = source[i * 3 + j];
            w[i * 6 + 3 + j] = i === j ? 1 : 0;
        }
    }
    for (let column = 0; column < 3; column++) {
        let pivotRow = column;
        for (let row = column + 1; row < 3; row++) {
            if (Math.abs(w[row * 6 + column]) > Math.abs(w[pivotRow * 6 + column]))
                pivotRow = row;
        }
        const pivot = w[pivotRow * 6 + column];
        if (pivot === 0) {
            throw new Error(SINGULAR_MESSAGE);
        }
        if (pivotRow !== column) {
            for (let k = 0; k < 6; k++) {
                const swap = w[column * 6 + k];
                w[column * 6 + k] = w[pivotRow * 6 + k];
                w[pivotRow * 6 + k] = swap;
            }
        }
        // Divide by the pivot instead of multiplying by 1 / pivot, which would overflow for tiny pivots.
        for (let k = 0; k < 6; k++) {
            w[column * 6 + k] /= pivot;
        }
        for (let row = 0; row < 3; row++) {
            const factor = w[row * 6 + column];
            if (row === column || factor === 0)
                continue;
            for (let k = 0; k < 6; k++) {
                w[row * 6 + k] -= factor * w[column * 6 + k];
            }
        }
        for (let k = 0; k < 18; k++) {
            if (!Number.isFinite(w[k])) {
                throw new RangeError("Mat3 inverse is not representable with finite components.");
            }
        }
    }
    // Reject a candidate that is not a usable inverse. `!(x <= limit)` also rejects NaN. This is a result-quality
    // bound; it does not prove that an accepted matrix is nonsingular.
    if (!(inverseResidual(source, w) <= RESIDUAL_LIMIT)) {
        throw new RangeError("Mat3 inverse is not usable: the residual of A·X or X·A exceeds the limit, so the matrix is singular or too ill-conditioned.");
    }
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            out[i * 3 + j] = w[i * 6 + 3 + j];
        }
    }
}
function checkIndex(value, kind) {
    if (!Number.isInteger(value) || value < 0 || value >= DIMENSION) {
        const received = typeof value === "number" ? String(value) : typeof value;
        throw new RangeError(`Mat3 ${kind} index must be an integer in [0, ${DIMENSION}), received ${received}.`);
    }
}
export default class Mat3 {
    constructor(a, b, c, d, e, f, g, h, i) {
        this.values = new Float64Array(9);
        this.values[0] = a;
        this.values[1] = b;
        this.values[2] = c;
        this.values[3] = d;
        this.values[4] = e;
        this.values[5] = f;
        this.values[6] = g;
        this.values[7] = h;
        this.values[8] = i;
    }
    static get identity() {
        return new Mat3(1, 0, 0, 0, 1, 0, 0, 0, 1);
    }
    static get zero() {
        return new Mat3(0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
    static get one() {
        return new Mat3(1, 1, 1, 1, 1, 1, 1, 1, 1);
    }
    static scalar(scalar) {
        return new Mat3(scalar, 0, 0, 0, scalar, 0, 0, 0, scalar);
    }
    /** 2D homogeneous translation [1 0 x; 0 1 y; 0 0 1]. Reads `translation.x` and `translation.y` once each. */
    static fromTranslation2D(translation) {
        const x = translation.x, y = translation.y;
        return new Mat3(1, 0, x, 0, 1, y, 0, 0, 1);
    }
    /** 2D homogeneous scale diag(x, y, 1). Reads `scale.x` and `scale.y` once each. */
    static fromScale2D(scale) {
        const x = scale.x, y = scale.y;
        return new Mat3(x, 0, 0, 0, y, 0, 0, 0, 1);
    }
    /** 3D linear scale diag(x, y, z). Reads `scale.x`, `scale.y` and `scale.z` once each. Not a 2D affine transform. */
    static fromScale3D(scale) {
        const x = scale.x, y = scale.y, z = scale.z;
        return new Mat3(x, 0, 0, 0, y, 0, 0, 0, z);
    }
    /** Active right-handed rotation about the X axis; +Y maps to +Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationX(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat3(1, 0, 0, 0, c, -s, 0, s, c);
    }
    /** Active right-handed rotation about the Y axis; +X maps to -Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationY(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat3(c, 0, s, 0, 1, 0, -s, 0, c);
    }
    /** Active right-handed rotation about the Z axis; +X maps to +Y at π/2. Also the 2D homogeneous rotation. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationZ(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat3(c, -s, 0, s, c, 0, 0, 0, 1);
    }
    /**
     * 3D linear rotation. Active right-handed rotation by `radians` about `axis`. The axis may have any finite nonzero magnitude and
     * is unitized by largest-component scaling; a zero or non-finite axis throws `RangeError` even for angle 0.
     * Reads `axis.x`, `.y` and `.z` once each. A non-finite angle gives NaN in every rotation entry.
     */
    static fromAxisAngle(axis, radians) {
        const r = axisAngleBlock(axis, radians);
        return new Mat3(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]);
    }
    /**
     * 3D linear rotation. Fixed-axis Euler rotation from `Quat.fromEuler` (x, y, z are per-axis angles in radians; XYZ applies X, then Y,
     * then Z). An invalid `priority` throws `Error`; non-finite angles give NaN in every rotation entry.
     */
    static fromEuler(x, y, z, priority) {
        const r = eulerBlock(x, y, z, priority);
        return new Mat3(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]);
    }
    /**
     * 3D linear rotation. Pure rotation of the quaternion (x, y, z, w), w being the scalar part. Any finite nonzero magnitude is
     * accepted and only the direction is used (q and any nonzero multiple give the same rotation). A zero or non-finite
     * component set throws `RangeError`. Reads `x`, `y`, `z` and `w` once each.
     */
    static fromQuat(quaternion) {
        const r = quatBlock(quaternion);
        return new Mat3(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]);
    }
    /**
     * 2D homogeneous translation·rotation·scale `T·R·S` (scale first, then the active counter-clockwise rotation by `radians`,
     * then translation): `[c·sx −s·sy tx; s·sx c·sy ty; 0 0 1]` with `c = cos θ`, `s = sin θ`. Each rotation column is multiplied by its
     * scale component. Reads `translation.x/.y` and `scale.x/.y` once each and uses one `Math.sin` and one `Math.cos`. Zero and
     * negative scales are allowed. Plain IEEE arithmetic: a non-finite angle makes the upper-left 2×2 block `NaN`; translation and the
     * last row are stored exactly. The direct formula can differ from a dense product in non-finite propagation and signed zeros.
     */
    static fromTRS2D(translation, radians, scale) {
        const tx = translation.x, ty = translation.y;
        const sx = scale.x, sy = scale.y;
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat3(c * sx, -s * sy, tx, s * sx, c * sy, ty, 0, 0, 1);
    }
    static add(a, b) {
        return new Mat3(a.values[0] + b.values[0], a.values[1] + b.values[1], a.values[2] + b.values[2], a.values[3] + b.values[3], a.values[4] + b.values[4], a.values[5] + b.values[5], a.values[6] + b.values[6], a.values[7] + b.values[7], a.values[8] + b.values[8]);
    }
    static sub(a, b) {
        return new Mat3(a.values[0] - b.values[0], a.values[1] - b.values[1], a.values[2] - b.values[2], a.values[3] - b.values[3], a.values[4] - b.values[4], a.values[5] - b.values[5], a.values[6] - b.values[6], a.values[7] - b.values[7], a.values[8] - b.values[8]);
    }
    static mul(a, b) {
        return new Mat3(a.values[0] * b.values[0] + a.values[1] * b.values[3] + a.values[2] * b.values[6], a.values[0] * b.values[1] + a.values[1] * b.values[4] + a.values[2] * b.values[7], a.values[0] * b.values[2] + a.values[1] * b.values[5] + a.values[2] * b.values[8], a.values[3] * b.values[0] + a.values[4] * b.values[3] + a.values[5] * b.values[6], a.values[3] * b.values[1] + a.values[4] * b.values[4] + a.values[5] * b.values[7], a.values[3] * b.values[2] + a.values[4] * b.values[5] + a.values[5] * b.values[8], a.values[6] * b.values[0] + a.values[7] * b.values[3] + a.values[8] * b.values[6], a.values[6] * b.values[1] + a.values[7] * b.values[4] + a.values[8] * b.values[7], a.values[6] * b.values[2] + a.values[7] * b.values[5] + a.values[8] * b.values[8]);
    }
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec3`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix, vector) {
        return matrix.multiplyVector(vector);
    }
    /**
     * Transforms the 2D point `point` (extended with homogeneous component 1) by `matrix` and divides by the
     * resulting homogeneous component. See the instance form for the contract.
     */
    static transformPoint(matrix, point) {
        return matrix.transformPoint(point);
    }
    /**
     * Applies only the upper-left 2×2 linear block of `matrix` to `direction`; translation is ignored.
     * See the instance form for the contract.
     */
    static transformDirection(matrix, direction) {
        return matrix.transformDirection(direction);
    }
    *getRows() {
        yield [this.values[0], this.values[1], this.values[2]];
        yield [this.values[3], this.values[4], this.values[5]];
        yield [this.values[6], this.values[7], this.values[8]];
    }
    *getColumns() {
        yield [this.values[0], this.values[3], this.values[6]];
        yield [this.values[1], this.values[4], this.values[7]];
        yield [this.values[2], this.values[5], this.values[8]];
    }
    *[Symbol.iterator]() {
        for (let e of this.values) {
            yield e;
        }
    }
    getRow(row) {
        checkIndex(row, "row");
        return [this.values[row * 3], this.values[row * 3 + 1], this.values[row * 3 + 2]];
    }
    getColumn(col) {
        checkIndex(col, "column");
        return [this.values[col], this.values[col + 3], this.values[col + 6]];
    }
    get(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return this.values[i * 3 + j];
    }
    set(i, j, value) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        this.values[i * 3 + j] = value;
    }
    get diagonal() {
        return [this.values[0], this.values[4], this.values[8]];
    }
    get antiDiagonal() {
        return [this.values[2], this.values[4], this.values[6]];
    }
    get trace() {
        return this.values[0] + this.values[4] + this.values[8];
    }
    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    get frobeniusNorm() {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3], this.values[4], this.values[5], this.values[6], this.values[7], this.values[8]);
    }
    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    get norm() {
        return this.frobeniusNorm;
    }
    /** Maximum absolute column sum. */
    get norm1() {
        return Math.max(Math.abs(this.values[0]) + Math.abs(this.values[3]) + Math.abs(this.values[6]), Math.abs(this.values[1]) + Math.abs(this.values[4]) + Math.abs(this.values[7]), Math.abs(this.values[2]) + Math.abs(this.values[5]) + Math.abs(this.values[8]));
    }
    /** Maximum absolute row sum. */
    get normInf() {
        return Math.max(Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]), Math.abs(this.values[3]) + Math.abs(this.values[4]) + Math.abs(this.values[5]), Math.abs(this.values[6]) + Math.abs(this.values[7]) + Math.abs(this.values[8]));
    }
    get clone() {
        return new Mat3(this.values[0], this.values[1], this.values[2], this.values[3], this.values[4], this.values[5], this.values[6], this.values[7], this.values[8]);
    }
    get determinant() {
        return this.values[0] * (this.values[4] * this.values[8] - this.values[5] * this.values[7]) -
            this.values[1] * (this.values[3] * this.values[8] - this.values[5] * this.values[6]) +
            this.values[2] * (this.values[3] * this.values[7] - this.values[4] * this.values[6]);
    }
    getMinor(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        const subMatrix = [];
        for (let row = 0; row < 3; row++) {
            if (row === i)
                continue;
            for (let col = 0; col < 3; col++) {
                if (col === j)
                    continue;
                subMatrix.push(this.get(row, col));
            }
        }
        return subMatrix[0] * subMatrix[3] - subMatrix[1] * subMatrix[2];
    }
    getCofactor(i, j) {
        const minor = this.getMinor(i, j);
        return ((i + j) % 2 === 0 ? minor : -minor);
    }
    get adjugate() {
        return new Mat3(this.getCofactor(0, 0), this.getCofactor(1, 0), this.getCofactor(2, 0), this.getCofactor(0, 1), this.getCofactor(1, 1), this.getCofactor(2, 1), this.getCofactor(0, 2), this.getCofactor(1, 2), this.getCofactor(2, 2));
    }
    get cofactorMatrix() {
        return new Mat3(this.getCofactor(0, 0), this.getCofactor(0, 1), this.getCofactor(0, 2), this.getCofactor(1, 0), this.getCofactor(1, 1), this.getCofactor(1, 2), this.getCofactor(2, 0), this.getCofactor(2, 1), this.getCofactor(2, 2));
    }
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed() {
        const result = Mat3.zero;
        invertInto(this.values, result.values);
        return result;
    }
    get transposed() {
        return new Mat3(this.values[0], this.values[3], this.values[6], this.values[1], this.values[4], this.values[7], this.values[2], this.values[5], this.values[8]);
    }
    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination (the same numerical policy as Mat4).
     * @throws Error when a pivot is exactly zero (no epsilon is applied).
     * @throws RangeError for a non-finite component, when the inverse is not representable with finite components, or
     * when the candidate inverse X fails the residual check max(|A·X − I|, |X·A − I|) ≤ 1e-6 (a singular or very
     * ill-conditioned matrix). A failed call leaves this matrix unchanged.
     */
    invert() {
        invertInto(this.values, this.values);
        return this;
    }
    transpose() {
        const temp = this.values[1];
        this.values[1] = this.values[3];
        this.values[3] = temp;
        const temp2 = this.values[2];
        this.values[2] = this.values[6];
        this.values[6] = temp2;
        const temp3 = this.values[5];
        this.values[5] = this.values[7];
        this.values[7] = temp3;
        return this;
    }
    addScalar(scalar) {
        this.values[0] += scalar;
        this.values[1] += scalar;
        this.values[2] += scalar;
        this.values[3] += scalar;
        this.values[4] += scalar;
        this.values[5] += scalar;
        this.values[6] += scalar;
        this.values[7] += scalar;
        this.values[8] += scalar;
        return this;
    }
    subScalar(scalar) {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        this.values[2] -= scalar;
        this.values[3] -= scalar;
        this.values[4] -= scalar;
        this.values[5] -= scalar;
        this.values[6] -= scalar;
        this.values[7] -= scalar;
        this.values[8] -= scalar;
        return this;
    }
    mulScalar(scalar) {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        this.values[3] *= scalar;
        this.values[4] *= scalar;
        this.values[5] *= scalar;
        this.values[6] *= scalar;
        this.values[7] *= scalar;
        this.values[8] *= scalar;
        return this;
    }
    divScalar(scalar) {
        if (scalar === 0) {
            throw new Error("Division by zero");
        }
        this.values[0] /= scalar;
        this.values[1] /= scalar;
        this.values[2] /= scalar;
        this.values[3] /= scalar;
        this.values[4] /= scalar;
        this.values[5] /= scalar;
        this.values[6] /= scalar;
        this.values[7] /= scalar;
        this.values[8] /= scalar;
        return this;
    }
    add(matrix) {
        this.values[0] += matrix.values[0];
        this.values[1] += matrix.values[1];
        this.values[2] += matrix.values[2];
        this.values[3] += matrix.values[3];
        this.values[4] += matrix.values[4];
        this.values[5] += matrix.values[5];
        this.values[6] += matrix.values[6];
        this.values[7] += matrix.values[7];
        this.values[8] += matrix.values[8];
        return this;
    }
    sub(matrix) {
        this.values[0] -= matrix.values[0];
        this.values[1] -= matrix.values[1];
        this.values[2] -= matrix.values[2];
        this.values[3] -= matrix.values[3];
        this.values[4] -= matrix.values[4];
        this.values[5] -= matrix.values[5];
        this.values[6] -= matrix.values[6];
        this.values[7] -= matrix.values[7];
        this.values[8] -= matrix.values[8];
        return this;
    }
    mul(matrix) {
        [
            this.values[0], this.values[1], this.values[2],
            this.values[3], this.values[4], this.values[5],
            this.values[6], this.values[7], this.values[8],
        ] = [
            this.values[0] * matrix.values[0] + this.values[1] * matrix.values[3] + this.values[2] * matrix.values[6],
            this.values[0] * matrix.values[1] + this.values[1] * matrix.values[4] + this.values[2] * matrix.values[7],
            this.values[0] * matrix.values[2] + this.values[1] * matrix.values[5] + this.values[2] * matrix.values[8],
            this.values[3] * matrix.values[0] + this.values[4] * matrix.values[3] + this.values[5] * matrix.values[6],
            this.values[3] * matrix.values[1] + this.values[4] * matrix.values[4] + this.values[5] * matrix.values[7],
            this.values[3] * matrix.values[2] + this.values[4] * matrix.values[5] + this.values[5] * matrix.values[8],
            this.values[6] * matrix.values[0] + this.values[7] * matrix.values[3] + this.values[8] * matrix.values[6],
            this.values[6] * matrix.values[1] + this.values[7] * matrix.values[4] + this.values[8] * matrix.values[7],
            this.values[6] * matrix.values[2] + this.values[7] * matrix.values[5] + this.values[8] * matrix.values[8],
        ];
        return this;
    }
    /**
     * Returns `this·v` as a new `Vec3`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector) {
        const x = vector.x, y = vector.y, z = vector.z;
        return new Vec3(this.values[0] * x + this.values[1] * y + this.values[2] * z, this.values[3] * x + this.values[4] * y + this.values[5] * z, this.values[6] * x + this.values[7] * y + this.values[8] * z);
    }
    /**
     * Transforms a 2D point as the column vector `(x, y, 1)` and returns a new `Vec2`:
     * `(xh / wh, yh / wh)` with `xh = m00x + m01y + m02`, `yh = m10x + m11y + m12`, `wh = m20x + m21y + m22`.
     * Affine and projective matrices are supported. The division is direct IEEE-754 division: `wh = ±0` yields
     * `±Infinity` or `NaN` and no exception, epsilon or clipping is applied. The receiver and `point` are not modified.
     * Unlike `multiplyVector`, which is the raw same-dimension product, this adds the homogeneous component and divides.
     */
    transformPoint(point) {
        const v = this.values;
        const x = point.x, y = point.y;
        const w = v[6] * x + v[7] * y + v[8];
        return new Vec2((v[0] * x + v[1] * y + v[2]) / w, (v[3] * x + v[4] * y + v[5]) / w);
    }
    /**
     * Applies the upper-left 2×2 linear block to `direction` and returns a new `Vec2`:
     * `(m00x + m01y, m10x + m11y)`. The translation column and the last row are not read, and the result is not
     * normalized, so scale, reflection and shear change its length and direction. The matrix is assumed to be affine
     * (last row `[0, 0, 1]`); this is not checked. The receiver and `direction` are not modified.
     */
    transformDirection(direction) {
        const v = this.values;
        const x = direction.x, y = direction.y;
        return new Vec2(v[0] * x + v[1] * y, v[3] * x + v[4] * y);
    }
    toString() {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[3].toString().length, this.values[6].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[4].toString().length, this.values[7].toString().length);
        const columnWidth3 = Math.max(this.values[2].toString().length, this.values[5].toString().length, this.values[8].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ${this.values[2].toString().padStart(columnWidth3)} ┐\n│ ${this.values[3].toString().padStart(columnWidth1, " ")} ${this.values[4].toString().padStart(columnWidth2)} ${this.values[5].toString().padStart(columnWidth3)} │\n└ ${this.values[6].toString().padStart(columnWidth1, " ")} ${this.values[7].toString().padStart(columnWidth2)} ${this.values[8].toString().padStart(columnWidth3)} ┘`;
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
}
