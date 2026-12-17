import Vec2 from "./vec2.js";
import type { Vec2Like } from "./vec.js";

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
function inverseResidual(source: Float64Array, work: Float64Array): number {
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
function invertInto(source: Float64Array, out: Float64Array): void {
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
            if (Math.abs(w[row * 4 + column]) > Math.abs(w[pivotRow * 4 + column])) pivotRow = row;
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
            if (row === column || factor === 0) continue;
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

function checkIndex(value: number, kind: "row" | "column"): void {
    if (!Number.isInteger(value) || value < 0 || value >= DIMENSION) {
        const received = typeof value === "number" ? String(value) : typeof value;
        throw new RangeError(`Mat2 ${kind} index must be an integer in [0, ${DIMENSION}), received ${received}.`);
    }
}

export default class Mat2 {
    private readonly values = new Float64Array(4);

    public constructor(
        a: number, b: number,
        c: number, d: number
    ) {
        this.values[0] = a;
        this.values[1] = b;
        this.values[2] = c;
        this.values[3] = d;
    }

    public static get identity(): Mat2 {
        return new Mat2(
            1, 0,
            0, 1
        );
    }

    public static get zero(): Mat2 {
        return new Mat2(
            0, 0,
            0, 0
        );
    }

    public static get one(): Mat2 {
        return new Mat2(
            1, 1,
            1, 1
        );
    }

    public static scalar(scalar: number): Mat2 {
        return new Mat2(
            scalar, 0,
            0, scalar
        );
    }

    public static add(a: Mat2, b: Mat2): Mat2 {
        return new Mat2(
            a.values[0] + b.values[0], a.values[1] + b.values[1],
            a.values[2] + b.values[2], a.values[3] + b.values[3]
        );
    }

    public static sub(a: Mat2, b: Mat2): Mat2 {
        return new Mat2(
            a.values[0] - b.values[0], a.values[1] - b.values[1],
            a.values[2] - b.values[2], a.values[3] - b.values[3]
        );
    }

    public static mul(a: Mat2, b: Mat2): Mat2 {
        return new Mat2(
            a.values[0] * b.values[0] + a.values[1] * b.values[2], a.values[0] * b.values[1] + a.values[1] * b.values[3],
            a.values[2] * b.values[0] + a.values[3] * b.values[2], a.values[2] * b.values[1] + a.values[3] * b.values[3]
        );
    }

    /**
     * Returns the matrix-vector product `M·v` as a new `Vec2`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    public static multiplyVector(matrix: Mat2, vector: Vec2Like): Vec2 {
        return matrix.multiplyVector(vector);
    }

    public *getRows(): Generator<number[]> {
        yield [this.values[0], this.values[1]];
        yield [this.values[2], this.values[3]];
    }

    public *getColumns(): Generator<number[]> {
        yield [this.values[0], this.values[2]];
        yield [this.values[1], this.values[3]];
    }

    public *[Symbol.iterator](): Generator<number> {
        for (const e of this.values) {
            yield e;
        }
    }

    public getRow(row: number): number[] {
        checkIndex(row, "row");
        return [this.values[row * 2], this.values[row * 2 + 1]];
    }

    public getColumn(col: number): number[] {
        checkIndex(col, "column");
        return [this.values[col], this.values[col + 2]];
    }

    public get(i: number, j: number): number {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return this.values[i * 2 + j];
    }

    public set(i: number, j: number, value: number): void {
        checkIndex(i, "row");
        checkIndex(j, "column");
        this.values[i * 2 + j] = value;
    }

    public get diagonal(): number[] {
        return [this.values[0], this.values[3]];
    }

    public get antiDiagonal(): number[] {
        return [this.values[1], this.values[2]];
    }

    public get trace(): number {
        return this.values[0] + this.values[3];
    }

    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    public get frobeniusNorm(): number {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }

    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    public get norm(): number {
        return this.frobeniusNorm;
    }

    /** Maximum absolute column sum. */
    public get norm1(): number {
        return Math.max(
            Math.abs(this.values[0]) + Math.abs(this.values[2]),
            Math.abs(this.values[1]) + Math.abs(this.values[3])
        );
    }

    /** Maximum absolute row sum. */
    public get normInf(): number {
        return Math.max(
            Math.abs(this.values[0]) + Math.abs(this.values[1]),
            Math.abs(this.values[2]) + Math.abs(this.values[3])
        );
    }

    public get clone(): Mat2 {
        return new Mat2(
            this.values[0], this.values[1],
            this.values[2], this.values[3]
        );
    }

    public get determinant(): number {
        return this.values[0] * this.values[3] - this.values[1] * this.values[2];
    }

    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    public get inversed(): Mat2 {
        const result = Mat2.zero;
        invertInto(this.values, result.values);
        return result;
    }

    public get transposed(): Mat2 {
        return new Mat2(
            this.values[0], this.values[2],
            this.values[1], this.values[3]
        );
    }

    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination (the same numerical policy as Mat4).
     * @throws Error when a pivot is exactly zero (no epsilon is applied).
     * @throws RangeError for a non-finite component, when the inverse is not representable with finite components, or
     * when the candidate inverse X fails the residual check max(|A·X − I|, |X·A − I|) ≤ 1e-6 (a singular or very
     * ill-conditioned matrix). A failed call leaves this matrix unchanged.
     */
    public invert(): Mat2 {
        invertInto(this.values, this.values);
        return this;
    }

    public transpose(): Mat2 {
        const temp = this.values[1];
        this.values[1] = this.values[2];
        this.values[2] = temp;
        return this;
    }

    public addScalar(scalar: number): Mat2 {
        this.values[0] += scalar;
        this.values[1] += scalar;
        this.values[2] += scalar;
        this.values[3] += scalar;
        return this;
    }

    public subScalar(scalar: number): Mat2 {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        this.values[2] -= scalar;
        this.values[3] -= scalar;
        return this;
    }

    public mulScalar(scalar: number): Mat2 {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        this.values[3] *= scalar;
        return this;
    }

    public divScalar(scalar: number): Mat2 {
        if (scalar === 0) {
            throw new Error("Division by zero");
        }
        this.values[0] /= scalar;
        this.values[1] /= scalar;
        this.values[2] /= scalar;
        this.values[3] /= scalar;
        return this;
    }

    public add(matrix: Mat2): Mat2 {
        this.values[0] += matrix.values[0];
        this.values[1] += matrix.values[1];
        this.values[2] += matrix.values[2];
        this.values[3] += matrix.values[3];
        return this;
    }

    public sub(matrix: Mat2): Mat2 {
        this.values[0] -= matrix.values[0];
        this.values[1] -= matrix.values[1];
        this.values[2] -= matrix.values[2];
        this.values[3] -= matrix.values[3];
        return this;
    }

    public mul(matrix: Mat2): Mat2 {
        [
            this.values[0], this.values[1],
            this.values[2], this.values[3]
        ] = [
            this.values[0] * matrix.values[0] + this.values[1] * matrix.values[2], this.values[0] * matrix.values[1] + this.values[1] * matrix.values[3],
            this.values[2] * matrix.values[0] + this.values[3] * matrix.values[2], this.values[2] * matrix.values[1] + this.values[3] * matrix.values[3]
        ]

        return this;
    }

    /**
     * Returns `this·v` as a new `Vec2`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    public multiplyVector(vector: Vec2Like): Vec2 {
        const x = vector.x, y = vector.y;
        return new Vec2(
            this.values[0] * x + this.values[1] * y,
            this.values[2] * x + this.values[3] * y
        );
    }

    public toString(): string {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[2].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[3].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ┐\n└ ${this.values[2].toString().padStart(columnWidth1, " ")} ${this.values[3].toString().padStart(columnWidth2, " ")} ┘`;
    }

    public get [Symbol.toStringTag](): string {
        return this.constructor.name;
    }
}
