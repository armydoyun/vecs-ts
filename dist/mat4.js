import Vec3 from "./vec3.js";
import Vec4 from "./vec4.js";
import { axisAngleBlock, eulerBlock, quatBlock } from "./rotation-matrix.js";
const DIMENSION = 4;
const SINGULAR_MESSAGE = "This matrix is singular and cannot be inversed.";
/** Largest accepted |A·X − I| and |X·A − I| entry of a computed inverse X. A result-quality bound, not a singularity test. */
const RESIDUAL_LIMIT = 1e-6;
function checkIndex(value, kind) {
    if (!Number.isInteger(value) || value < 0 || value >= DIMENSION) {
        const received = typeof value === "number" ? String(value) : typeof value;
        throw new RangeError(`Mat4 ${kind} index must be an integer in [0, ${DIMENSION}), received ${received}.`);
    }
}
// Shared fixed-size work buffers. They are fully overwritten before every read and never escape this module.
const productBuffer = new Float64Array(16);
const inverseBuffer = new Float64Array(32);
/** out = a · b. Any of the three may be the same buffer: the product is formed in a scratch buffer first. */
function multiply(a, b, out) {
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            productBuffer[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j]
                + a[i * 4 + 2] * b[8 + j] + a[i * 4 + 3] * b[12 + j];
        }
    }
    out.set(productBuffer);
}
/** Determinant of the 3×3 submatrix that remains after removing row `i` and column `j`. */
function minor(v, i, j) {
    const r0 = i > 0 ? 0 : 1, r1 = i > 1 ? 1 : 2, r2 = i > 2 ? 2 : 3;
    const c0 = j > 0 ? 0 : 1, c1 = j > 1 ? 1 : 2, c2 = j > 2 ? 2 : 3;
    const a = v[r0 * 4 + c0], b = v[r0 * 4 + c1], c = v[r0 * 4 + c2];
    const d = v[r1 * 4 + c0], e = v[r1 * 4 + c1], f = v[r1 * 4 + c2];
    const g = v[r2 * 4 + c0], h = v[r2 * 4 + c1], k = v[r2 * 4 + c2];
    return a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);
}
function cofactor(v, i, j) {
    const value = minor(v, i, j);
    return (i + j) % 2 === 0 ? value : -value;
}
/** Sum of |v[start + step * k]| for k = 0..3: a column for step 4, a row for step 1. */
function absSum(v, start, step) {
    return Math.abs(v[start]) + Math.abs(v[start + step]) + Math.abs(v[start + 2 * step]) + Math.abs(v[start + 3 * step]);
}
function isFinite16(values) {
    for (let k = 0; k < 16; k++) {
        if (!Number.isFinite(values[k]))
            return false;
    }
    return true;
}
/**
 * Largest entry of |A·X − I| and |X·A − I| for the candidate inverse X stored in columns 4..7 of the 4×8 work buffer.
 * Computed directly from the buffers without allocating. NaN propagates through Math.max.
 */
function inverseResidual(source, work) {
    let residual = 0;
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            let left = 0, right = 0;
            for (let k = 0; k < 4; k++) {
                left += source[i * 4 + k] * work[k * 8 + 4 + j];
                right += work[i * 8 + 4 + k] * source[k * 4 + j];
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
 * failure leaves both buffers unchanged.
 */
function invertInto(source, out) {
    if (!isFinite16(source)) {
        throw new RangeError("Mat4 cannot be inversed because it has a non-finite component.");
    }
    const w = inverseBuffer;
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            w[i * 8 + j] = source[i * 4 + j];
            w[i * 8 + 4 + j] = i === j ? 1 : 0;
        }
    }
    for (let column = 0; column < 4; column++) {
        let pivotRow = column;
        for (let row = column + 1; row < 4; row++) {
            if (Math.abs(w[row * 8 + column]) > Math.abs(w[pivotRow * 8 + column]))
                pivotRow = row;
        }
        const pivot = w[pivotRow * 8 + column];
        if (pivot === 0) {
            throw new Error(SINGULAR_MESSAGE);
        }
        if (pivotRow !== column) {
            for (let k = 0; k < 8; k++) {
                const swap = w[column * 8 + k];
                w[column * 8 + k] = w[pivotRow * 8 + k];
                w[pivotRow * 8 + k] = swap;
            }
        }
        // Divide by the pivot instead of multiplying by 1 / pivot, which would overflow for tiny pivots.
        for (let k = 0; k < 8; k++) {
            w[column * 8 + k] /= pivot;
        }
        for (let row = 0; row < 4; row++) {
            const factor = w[row * 8 + column];
            if (row === column || factor === 0)
                continue;
            for (let k = 0; k < 8; k++) {
                w[row * 8 + k] -= factor * w[column * 8 + k];
            }
        }
        for (let k = 0; k < 32; k++) {
            if (!Number.isFinite(w[k])) {
                throw new RangeError("Mat4 inverse is not representable with finite components.");
            }
        }
    }
    // Reject a candidate that is not a usable inverse (singular or too ill-conditioned input). `!(x <= limit)` also
    // rejects NaN. This is a result-quality bound; it does not prove that an accepted matrix is nonsingular.
    if (!(inverseResidual(source, w) <= RESIDUAL_LIMIT)) {
        throw new RangeError("Mat4 inverse is not usable: the residual of A·X or X·A exceeds the limit, so the matrix is singular or too ill-conditioned.");
    }
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            out[i * 4 + j] = w[i * 8 + 4 + j];
        }
    }
}
/** Largest |component| of a 3-component direction. */
function maxAbs3(a, b, c) {
    return Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
}
/** Length of (a, b, c) / m for the finite positive m = maxAbs3(a, b, c): in [1, √3], so it cannot overflow or underflow. */
function scaledLength(a, b, c, m) {
    return Math.hypot(a / m, b / m, c / m);
}
/** −dot(b, e) taken directly; only when that overflows or is not finite is it recomputed with e divided by its largest component. */
function negatedDot(bx, by, bz, ex, ey, ez) {
    const direct = bx * ex + by * ey + bz * ez;
    if (Number.isFinite(direct))
        return -direct;
    const m = maxAbs3(ex, ey, ez);
    return -(bx * (ex / m) + by * (ey / m) + bz * (ez / m)) * m;
}
/** Largest |u × z| (the sine of the angle) at or below which `Mat4.lookAt` rejects `up` as parallel to the viewing direction. */
const LOOK_AT_MIN_SINE = 1e-8;
export default class Mat4 {
    constructor(a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p) {
        this.values = new Float64Array(16);
        this.values[0] = a;
        this.values[1] = b;
        this.values[2] = c;
        this.values[3] = d;
        this.values[4] = e;
        this.values[5] = f;
        this.values[6] = g;
        this.values[7] = h;
        this.values[8] = i;
        this.values[9] = j;
        this.values[10] = k;
        this.values[11] = l;
        this.values[12] = m;
        this.values[13] = n;
        this.values[14] = o;
        this.values[15] = p;
    }
    static get identity() {
        return Mat4.scalar(1);
    }
    static get zero() {
        return Mat4.scalar(0);
    }
    static get one() {
        return new Mat4(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    }
    static scalar(scalar) {
        return new Mat4(scalar, 0, 0, 0, 0, scalar, 0, 0, 0, 0, scalar, 0, 0, 0, 0, scalar);
    }
    /** 3D homogeneous translation; the translation is the last column. Reads `translation.x`, `.y` and `.z` once each. */
    static fromTranslation(translation) {
        const x = translation.x, y = translation.y, z = translation.z;
        return new Mat4(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
    }
    /** 3D homogeneous scale diag(x, y, z, 1). Reads `scale.x`, `scale.y` and `scale.z` once each. */
    static fromScale(scale) {
        const x = scale.x, y = scale.y, z = scale.z;
        return new Mat4(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
    }
    /** Active right-handed rotation about the X axis; +Y maps to +Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationX(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat4(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1);
    }
    /** Active right-handed rotation about the Y axis; +X maps to -Z at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationY(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat4(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
    }
    /** Active right-handed rotation about the Z axis; +X maps to +Y at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotationZ(radians) {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat4(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    }
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Active right-handed rotation by `radians` about `axis`. The axis may have any finite nonzero magnitude and
     * is unitized by largest-component scaling; a zero or non-finite axis throws `RangeError` even for angle 0.
     * Reads `axis.x`, `.y` and `.z` once each. A non-finite angle gives NaN in every rotation entry.
     */
    static fromAxisAngle(axis, radians) {
        const r = axisAngleBlock(axis, radians);
        return new Mat4(r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, 0, 0, 0, 1);
    }
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Fixed-axis Euler rotation from `Quat.fromEuler` (x, y, z are per-axis angles in radians; XYZ applies X, then Y,
     * then Z). An invalid `priority` throws `Error`; non-finite angles give NaN in every rotation entry.
     */
    static fromEuler(x, y, z, priority) {
        const r = eulerBlock(x, y, z, priority);
        return new Mat4(r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, 0, 0, 0, 1);
    }
    /**
     * 3D homogeneous rotation with last row and column (0 0 0 1), no translation. Pure rotation of the quaternion (x, y, z, w), w being the scalar part. Any finite nonzero magnitude is
     * accepted and only the direction is used (q and any nonzero multiple give the same rotation). A zero or non-finite
     * component set throws `RangeError`. Reads `x`, `y`, `z` and `w` once each.
     */
    static fromQuat(quaternion) {
        const r = quatBlock(quaternion);
        return new Mat4(r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, 0, 0, 0, 1);
    }
    /**
     * 3D homogeneous translation·rotation·scale `T·R·S` (scale first, then rotation, then translation): `[R·diag(s) t; 0 0 0 1]`.
     * Each column of the pure rotation block is multiplied by its scale component. The quaternion (x, y, z, w; w scalar) follows
     * `fromQuat`: any finite nonzero magnitude gives a pure rotation, zero or non-finite components throw `RangeError` even with
     * zero scale. Reads each required component of `translation`, `rotation` and `scale` once. Zero and negative scales are allowed;
     * translation and scale follow plain IEEE arithmetic and translation and the last row are stored exactly. The direct formula can
     * differ from a dense product in non-finite propagation and signed zeros.
     */
    static fromTRS(translation, rotation, scale) {
        const r = quatBlock(rotation);
        const tx = translation.x, ty = translation.y, tz = translation.z;
        const sx = scale.x, sy = scale.y, sz = scale.z;
        return new Mat4(r[0] * sx, r[1] * sy, r[2] * sz, tx, r[3] * sx, r[4] * sy, r[5] * sz, ty, r[6] * sx, r[7] * sy, r[8] * sz, tz, 0, 0, 0, 1);
    }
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
    static lookAt(eye, target, up) {
        const ex = eye.x, ey = eye.y, ez = eye.z;
        const tx = target.x, ty = target.y, tz = target.z;
        const ux = up.x, uy = up.y, uz = up.z;
        if (!Number.isFinite(ex) || !Number.isFinite(ey) || !Number.isFinite(ez)
            || !Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)
            || !Number.isFinite(ux) || !Number.isFinite(uy) || !Number.isFinite(uz)) {
            throw new RangeError("Mat4.lookAt requires finite eye, target and up components.");
        }
        // Back axis z = normalize(eye − target). If a finite subtraction overflowed, halve both operands: only the direction matters.
        let dx = ex - tx, dy = ey - ty, dz = ez - tz;
        if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz)) {
            dx = ex * 0.5 - tx * 0.5;
            dy = ey * 0.5 - ty * 0.5;
            dz = ez * 0.5 - tz * 0.5;
        }
        const dm = maxAbs3(dx, dy, dz);
        if (dm === 0) {
            throw new RangeError("Mat4.lookAt requires eye and target to differ.");
        }
        const dn = scaledLength(dx, dy, dz, dm);
        const zx = dx / dm / dn, zy = dy / dm / dn, zz = dz / dm / dn;
        // Unit up.
        const um = maxAbs3(ux, uy, uz);
        if (um === 0) {
            throw new RangeError("Mat4.lookAt requires a nonzero up vector.");
        }
        const un = scaledLength(ux, uy, uz, um);
        const nx = ux / um / un, ny = uy / um / un, nz = uz / um / un;
        // Right candidate u0 × z; its length is the sine of the angle between up and the viewing axis.
        const cx = ny * zz - nz * zy, cy = nz * zx - nx * zz, cz = nx * zy - ny * zx;
        if (!(Math.hypot(cx, cy, cz) > LOOK_AT_MIN_SINE)) {
            throw new RangeError("Mat4.lookAt requires up to be not parallel to the viewing direction (|up × back| must exceed 1e-8).");
        }
        const cm = maxAbs3(cx, cy, cz);
        const cn = scaledLength(cx, cy, cz, cm);
        const rx = cx / cm / cn, ry = cy / cm / cn, rz = cz / cm / cn;
        // Corrected up y = normalize(z × right), then right x = y × z, so that x, y, z are orthonormal.
        const px = zy * rz - zz * ry, py = zz * rx - zx * rz, pz = zx * ry - zy * rx;
        const pm = maxAbs3(px, py, pz);
        const pn = scaledLength(px, py, pz, pm);
        const yx = px / pm / pn, yy = py / pm / pn, yz = pz / pm / pn;
        const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx;
        const tX = negatedDot(xx, xy, xz, ex, ey, ez);
        const tY = negatedDot(yx, yy, yz, ex, ey, ez);
        const tZ = negatedDot(zx, zy, zz, ex, ey, ez);
        if (!Number.isFinite(tX) || !Number.isFinite(tY) || !Number.isFinite(tZ)) {
            throw new RangeError("Mat4.lookAt translation is not representable with finite components.");
        }
        return new Mat4(xx, xy, xz, tX, yx, yy, yz, tY, zx, zy, zz, tZ, 0, 0, 0, 1);
    }
    static add(a, b) {
        return a.clone.add(b);
    }
    static sub(a, b) {
        return a.clone.sub(b);
    }
    static mul(a, b) {
        return a.clone.mul(b);
    }
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec4`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix, vector) {
        return matrix.multiplyVector(vector);
    }
    /**
     * Transforms the 3D point `point` (extended with homogeneous component 1) by `matrix` and divides by the
     * resulting homogeneous component. See the instance form for the contract.
     */
    static transformPoint(matrix, point) {
        return matrix.transformPoint(point);
    }
    /**
     * Applies only the upper-left 3×3 linear block of `matrix` to `direction`; translation is ignored.
     * See the instance form for the contract.
     */
    static transformDirection(matrix, direction) {
        return matrix.transformDirection(direction);
    }
    *getRows() {
        for (let row = 0; row < 4; row++) {
            yield this.getRow(row);
        }
    }
    *getColumns() {
        for (let column = 0; column < 4; column++) {
            yield this.getColumn(column);
        }
    }
    *[Symbol.iterator]() {
        for (let e of this.values) {
            yield e;
        }
    }
    getRow(row) {
        checkIndex(row, "row");
        return [this.values[row * 4], this.values[row * 4 + 1], this.values[row * 4 + 2], this.values[row * 4 + 3]];
    }
    getColumn(col) {
        checkIndex(col, "column");
        return [this.values[col], this.values[col + 4], this.values[col + 8], this.values[col + 12]];
    }
    get(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return this.values[i * 4 + j];
    }
    set(i, j, value) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        this.values[i * 4 + j] = value;
    }
    get diagonal() {
        return [this.values[0], this.values[5], this.values[10], this.values[15]];
    }
    get antiDiagonal() {
        return [this.values[3], this.values[6], this.values[9], this.values[12]];
    }
    get trace() {
        return this.values[0] + this.values[5] + this.values[10] + this.values[15];
    }
    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    get frobeniusNorm() {
        const v = this.values;
        return Math.hypot(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], v[12], v[13], v[14], v[15]);
    }
    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    get norm() {
        return this.frobeniusNorm;
    }
    /** Maximum absolute column sum. */
    get norm1() {
        return Math.max(absSum(this.values, 0, 4), absSum(this.values, 1, 4), absSum(this.values, 2, 4), absSum(this.values, 3, 4));
    }
    /** Maximum absolute row sum. */
    get normInf() {
        return Math.max(absSum(this.values, 0, 1), absSum(this.values, 4, 1), absSum(this.values, 8, 1), absSum(this.values, 12, 1));
    }
    get clone() {
        const v = this.values;
        return new Mat4(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], v[12], v[13], v[14], v[15]);
    }
    /**
     * Determinant from the six 2×2 minors of the first two rows and of the last two rows (Laplace expansion along
     * row pairs). Only finite arithmetic on the entries is performed: a result outside the finite range is `Infinity`,
     * and an intermediate overflow can produce `NaN` even if the true determinant is representable.
     */
    get determinant() {
        const v = this.values;
        const b00 = v[0] * v[5] - v[1] * v[4];
        const b01 = v[0] * v[6] - v[2] * v[4];
        const b02 = v[0] * v[7] - v[3] * v[4];
        const b03 = v[1] * v[6] - v[2] * v[5];
        const b04 = v[1] * v[7] - v[3] * v[5];
        const b05 = v[2] * v[7] - v[3] * v[6];
        const b06 = v[8] * v[13] - v[9] * v[12];
        const b07 = v[8] * v[14] - v[10] * v[12];
        const b08 = v[8] * v[15] - v[11] * v[12];
        const b09 = v[9] * v[14] - v[10] * v[13];
        const b10 = v[9] * v[15] - v[11] * v[13];
        const b11 = v[10] * v[15] - v[11] * v[14];
        return b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    }
    getMinor(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return minor(this.values, i, j);
    }
    getCofactor(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return cofactor(this.values, i, j);
    }
    get cofactorMatrix() {
        const result = Mat4.zero;
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                result.values[i * 4 + j] = cofactor(this.values, i, j);
            }
        }
        return result;
    }
    get adjugate() {
        const result = Mat4.zero;
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                result.values[j * 4 + i] = cofactor(this.values, i, j);
            }
        }
        return result;
    }
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed() {
        const result = Mat4.zero;
        invertInto(this.values, result.values);
        return result;
    }
    get transposed() {
        return this.clone.transpose();
    }
    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination.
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
        for (let i = 0; i < 4; i++) {
            for (let j = i + 1; j < 4; j++) {
                const temp = this.values[i * 4 + j];
                this.values[i * 4 + j] = this.values[j * 4 + i];
                this.values[j * 4 + i] = temp;
            }
        }
        return this;
    }
    addScalar(scalar) {
        for (let k = 0; k < 16; k++) {
            this.values[k] += scalar;
        }
        return this;
    }
    subScalar(scalar) {
        for (let k = 0; k < 16; k++) {
            this.values[k] -= scalar;
        }
        return this;
    }
    mulScalar(scalar) {
        for (let k = 0; k < 16; k++) {
            this.values[k] *= scalar;
        }
        return this;
    }
    divScalar(scalar) {
        if (scalar === 0) {
            throw new Error("Division by zero");
        }
        for (let k = 0; k < 16; k++) {
            this.values[k] /= scalar;
        }
        return this;
    }
    add(matrix) {
        for (let k = 0; k < 16; k++) {
            this.values[k] += matrix.values[k];
        }
        return this;
    }
    sub(matrix) {
        for (let k = 0; k < 16; k++) {
            this.values[k] -= matrix.values[k];
        }
        return this;
    }
    /** this = this · matrix, so `matrix` acts first on a column vector. `A.mul(A)` is the square of the original A. */
    mul(matrix) {
        multiply(this.values, matrix.values, this.values);
        return this;
    }
    /**
     * Returns `this·v` as a new `Vec4`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector) {
        const v = this.values;
        const x = vector.x, y = vector.y, z = vector.z, w = vector.w;
        return new Vec4(v[0] * x + v[1] * y + v[2] * z + v[3] * w, v[4] * x + v[5] * y + v[6] * z + v[7] * w, v[8] * x + v[9] * y + v[10] * z + v[11] * w, v[12] * x + v[13] * y + v[14] * z + v[15] * w);
    }
    /**
     * Transforms a 3D point as the column vector `(x, y, z, 1)` and returns a new `Vec3`:
     * `(xh / wh, yh / wh, zh / wh)` with `xh = m00x + m01y + m02z + m03` (and likewise for `yh`, `zh`) and
     * `wh = m30x + m31y + m32z + m33`. Affine and projective matrices are supported. The division is direct
     * IEEE-754 division: `wh = ±0` yields `±Infinity` or `NaN` and no exception, epsilon or clipping is applied.
     * The receiver and `point` are not modified.
     * Unlike `multiplyVector`, which is the raw same-dimension product, this adds the homogeneous component and divides.
     */
    transformPoint(point) {
        const v = this.values;
        const x = point.x, y = point.y, z = point.z;
        const w = v[12] * x + v[13] * y + v[14] * z + v[15];
        return new Vec3((v[0] * x + v[1] * y + v[2] * z + v[3]) / w, (v[4] * x + v[5] * y + v[6] * z + v[7]) / w, (v[8] * x + v[9] * y + v[10] * z + v[11]) / w);
    }
    /**
     * Applies the upper-left 3×3 linear block to `direction` and returns a new `Vec3`. The translation column and
     * the last row are not read, and the result is not normalized, so scale, reflection and shear change its length
     * and direction. The matrix is assumed to be affine (last row `[0, 0, 0, 1]`); this is not checked.
     * The receiver and `direction` are not modified.
     */
    transformDirection(direction) {
        const v = this.values;
        const x = direction.x, y = direction.y, z = direction.z;
        return new Vec3(v[0] * x + v[1] * y + v[2] * z, v[4] * x + v[5] * y + v[6] * z, v[8] * x + v[9] * y + v[10] * z);
    }
    toString() {
        const columnWidths = [0, 1, 2, 3].map(column => Math.max(...[0, 1, 2, 3].map(row => this.values[row * 4 + column].toString().length)));
        const left = ["┌", "│", "│", "└"];
        const right = ["┐", "│", "│", "┘"];
        return [0, 1, 2, 3].map(row => {
            const cells = [0, 1, 2, 3].map(column => this.values[row * 4 + column].toString().padStart(columnWidths[column], " "));
            return `${left[row]} ${cells.join(" ")} ${right[row]}`;
        }).join("\n");
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
}
