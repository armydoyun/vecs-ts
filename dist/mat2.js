import Vec2 from "./vec2.js";
const DIMENSION = 2;
const SINGULAR_MESSAGE = "This matrix is singular and cannot be inversed.";
/** Largest accepted |A·X − I| and |X·A − I| entry of a computed inverse X. A result-quality bound, not a singularity test. */
const RESIDUAL_LIMIT = 1e-6;
/** Work buffer for [A | I] (2×4). Every entry is rewritten at the start of each call. */
const inverseBuffer = new Float64Array(8);
/**
 * Largest entry of |A·X − I| and |X·A − I| for the candidate inverse X stored in columns 2..3 of the work buffer.
 * Computed directly from the buffers without allocating. NaN propagates through Math.max.
 */
function inverseResidual(source, work) {
    let residual = 0;
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
            let left = 0, right = 0;
            for (let k = 0; k < 2; k++) {
                left += source[i * 2 + k] * work[k * 4 + 2 + j];
                right += work[i * 4 + 2 + k] * source[k * 2 + j];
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
    for (let k = 0; k < 4; k++) {
        if (!Number.isFinite(source[k])) {
            throw new RangeError("Mat2 cannot be inversed because it has a non-finite component.");
        }
    }
    const w = inverseBuffer;
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
            w[i * 4 + j] = source[i * 2 + j];
            w[i * 4 + 2 + j] = i === j ? 1 : 0;
        }
    }
    for (let column = 0; column < 2; column++) {
        let pivotRow = column;
        for (let row = column + 1; row < 2; row++) {
            if (Math.abs(w[row * 4 + column]) > Math.abs(w[pivotRow * 4 + column]))
                pivotRow = row;
        }
        const pivot = w[pivotRow * 4 + column];
        if (pivot === 0) {
            throw new Error(SINGULAR_MESSAGE);
        }
        if (pivotRow !== column) {
            for (let k = 0; k < 4; k++) {
                const swap = w[column * 4 + k];
                w[column * 4 + k] = w[pivotRow * 4 + k];
                w[pivotRow * 4 + k] = swap;
            }
        }
        // Divide by the pivot instead of multiplying by 1 / pivot, which would overflow for tiny pivots.
        for (let k = 0; k < 4; k++) {
            w[column * 4 + k] /= pivot;
        }
        for (let row = 0; row < 2; row++) {
            const factor = w[row * 4 + column];
            if (row === column || factor === 0)
                continue;
            for (let k = 0; k < 4; k++) {
                w[row * 4 + k] -= factor * w[column * 4 + k];
            }
        }
        for (let k = 0; k < 8; k++) {
            if (!Number.isFinite(w[k])) {
                throw new RangeError("Mat2 inverse is not representable with finite components.");
            }
        }
    }
    // Reject a candidate that is not a usable inverse. `!(x <= limit)` also rejects NaN. This is a result-quality
    // bound; it does not prove that an accepted matrix is nonsingular.
    if (!(inverseResidual(source, w) <= RESIDUAL_LIMIT)) {
        throw new RangeError("Mat2 inverse is not usable: the residual of A·X or X·A exceeds the limit, so the matrix is singular or too ill-conditioned.");
    }
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
            out[i * 2 + j] = w[i * 4 + 2 + j];
        }
    }
}
function checkIndex(value, kind) {
    if (!Number.isInteger(value) || value < 0 || value >= DIMENSION) {
        const received = typeof value === "number" ? String(value) : typeof value;
        throw new RangeError(`Mat2 ${kind} index must be an integer in [0, ${DIMENSION}), received ${received}.`);
    }
}
export default class Mat2 {
    constructor(a, b, c, d) {
        this.values = new Float64Array(4);
        this.values[0] = a;
        this.values[1] = b;
        this.values[2] = c;
        this.values[3] = d;
    }
    static get identity() {
        return new Mat2(1, 0, 0, 1);
    }
    static get zero() {
        return new Mat2(0, 0, 0, 0);
    }
    static get one() {
        return new Mat2(1, 1, 1, 1);
    }
    static scalar(scalar) {
        return new Mat2(scalar, 0, 0, scalar);
    }
    static add(a, b) {
        return new Mat2(a.values[0] + b.values[0], a.values[1] + b.values[1], a.values[2] + b.values[2], a.values[3] + b.values[3]);
    }
    static sub(a, b) {
        return new Mat2(a.values[0] - b.values[0], a.values[1] - b.values[1], a.values[2] - b.values[2], a.values[3] - b.values[3]);
    }
    static mul(a, b) {
        return new Mat2(a.values[0] * b.values[0] + a.values[1] * b.values[2], a.values[0] * b.values[1] + a.values[1] * b.values[3], a.values[2] * b.values[0] + a.values[3] * b.values[2], a.values[2] * b.values[1] + a.values[3] * b.values[3]);
    }
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec2`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix, vector) {
        return matrix.multiplyVector(vector);
    }
    *getRows() {
        yield [this.values[0], this.values[1]];
        yield [this.values[2], this.values[3]];
    }
    *getColumns() {
        yield [this.values[0], this.values[2]];
        yield [this.values[1], this.values[3]];
    }
    *[Symbol.iterator]() {
        for (const e of this.values) {
            yield e;
        }
    }
    getRow(row) {
        checkIndex(row, "row");
        return [this.values[row * 2], this.values[row * 2 + 1]];
    }
    getColumn(col) {
        checkIndex(col, "column");
        return [this.values[col], this.values[col + 2]];
    }
    get(i, j) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return this.values[i * 2 + j];
    }
    set(i, j, value) {
        checkIndex(i, "row");
        checkIndex(j, "column");
        this.values[i * 2 + j] = value;
    }
    get diagonal() {
        return [this.values[0], this.values[3]];
    }
    get antiDiagonal() {
        return [this.values[1], this.values[2]];
    }
    get trace() {
        return this.values[0] + this.values[3];
    }
    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    get frobeniusNorm() {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    get norm() {
        return this.frobeniusNorm;
    }
    /** Maximum absolute column sum. */
    get norm1() {
        return Math.max(Math.abs(this.values[0]) + Math.abs(this.values[2]), Math.abs(this.values[1]) + Math.abs(this.values[3]));
    }
    /** Maximum absolute row sum. */
    get normInf() {
        return Math.max(Math.abs(this.values[0]) + Math.abs(this.values[1]), Math.abs(this.values[2]) + Math.abs(this.values[3]));
    }
    get clone() {
        return new Mat2(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    get determinant() {
        return this.values[0] * this.values[3] - this.values[1] * this.values[2];
    }
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed() {
        const result = Mat2.zero;
        invertInto(this.values, result.values);
        return result;
    }
    get transposed() {
        return new Mat2(this.values[0], this.values[2], this.values[1], this.values[3]);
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
        this.values[1] = this.values[2];
        this.values[2] = temp;
        return this;
    }
    addScalar(scalar) {
        this.values[0] += scalar;
        this.values[1] += scalar;
        this.values[2] += scalar;
        this.values[3] += scalar;
        return this;
    }
    subScalar(scalar) {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        this.values[2] -= scalar;
        this.values[3] -= scalar;
        return this;
    }
    mulScalar(scalar) {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        this.values[3] *= scalar;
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
        return this;
    }
    add(matrix) {
        this.values[0] += matrix.values[0];
        this.values[1] += matrix.values[1];
        this.values[2] += matrix.values[2];
        this.values[3] += matrix.values[3];
        return this;
    }
    sub(matrix) {
        this.values[0] -= matrix.values[0];
        this.values[1] -= matrix.values[1];
        this.values[2] -= matrix.values[2];
        this.values[3] -= matrix.values[3];
        return this;
    }
    mul(matrix) {
        [
            this.values[0], this.values[1],
            this.values[2], this.values[3]
        ] = [
            this.values[0] * matrix.values[0] + this.values[1] * matrix.values[2], this.values[0] * matrix.values[1] + this.values[1] * matrix.values[3],
            this.values[2] * matrix.values[0] + this.values[3] * matrix.values[2], this.values[2] * matrix.values[1] + this.values[3] * matrix.values[3]
        ];
        return this;
    }
    /**
     * Returns `this·v` as a new `Vec2`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector) {
        const x = vector.x, y = vector.y;
        return new Vec2(this.values[0] * x + this.values[1] * y, this.values[2] * x + this.values[3] * y);
    }
    toString() {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[2].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[3].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ┐\n└ ${this.values[2].toString().padStart(columnWidth1, " ")} ${this.values[3].toString().padStart(columnWidth2, " ")} ┘`;
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
}
