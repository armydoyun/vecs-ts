import Vec2 from "./vec2.js";
import type { Vec2Like } from "./vec.js";

const DIMENSION = 2;
const SINGULAR_MESSAGE = "This matrix is singular and cannot be inversed.";
/** Largest accepted |A·X − I| and |X·A − I| entry of a computed inverse X. A result-quality bound, not a singularity test. */
const RESIDUAL_LIMIT = 1e-6;

/** Largest entry of |A·X − I| and |X·A − I|, X = [x0 x1; x2 x3]. NaN propagates through Math.max. */
function inverseResidual(source: Float64Array, x0: number, x1: number, x2: number, x3: number): number {
    const a = source[0], b = source[1], c = source[2], d = source[3];
    let residual = Math.max(0, Math.abs(0 + a * x0 + b * x2 - 1), Math.abs(0 + x0 * a + x1 * c - 1));
    residual = Math.max(residual, Math.abs(0 + a * x1 + b * x3), Math.abs(0 + x0 * b + x1 * d));
    residual = Math.max(residual, Math.abs(0 + c * x0 + d * x2), Math.abs(0 + x2 * a + x3 * c));
    return Math.max(residual, Math.abs(0 + c * x1 + d * x3 - 1), Math.abs(0 + x2 * b + x3 * d - 1));
}

/**
 * out = source⁻¹ by Gauss–Jordan elimination of [A | I] with partial pivoting, unrolled for 2×2 with the same
 * operation order as the general form (same numerical policy as Mat4), followed by a two-sided residual check.
 * `out` may be `source`; it is written only after the whole computation and the check succeeded, so a failure leaves
 * both unchanged.
 */
function invertInto(source: Float64Array, out: Float64Array): void {
    if (!Number.isFinite(source[0]) || !Number.isFinite(source[1]) || !Number.isFinite(source[2]) || !Number.isFinite(source[3])) {
        throw new RangeError("Mat2 cannot be inversed because it has a non-finite component.");
    }
    // Row 0 = (p0 p1 | p2 p3), row 1 = (q0 q1 | q2 q3) of [A | I]; the row with the larger |entry| of column 0 comes first.
    let p0: number, p1: number, p2: number, p3: number, q0: number, q1: number, q2: number, q3: number;
    if (Math.abs(source[2]) > Math.abs(source[0])) {
        p0 = source[2]; p1 = source[3]; p2 = 0; p3 = 1;
        q0 = source[0]; q1 = source[1]; q2 = 1; q3 = 0;
    } else {
        p0 = source[0]; p1 = source[1]; p2 = 1; p3 = 0;
        q0 = source[2]; q1 = source[3]; q2 = 0; q3 = 1;
    }
    let pivot = p0;
    if (pivot === 0) {
        throw new Error(SINGULAR_MESSAGE);
    }
    // Divide by the pivot instead of multiplying by 1 / pivot, which would overflow for tiny pivots.
    p0 /= pivot; p1 /= pivot; p2 /= pivot; p3 /= pivot;
    let factor = q0;
    if (factor !== 0) {
        q0 -= factor * p0; q1 -= factor * p1; q2 -= factor * p2; q3 -= factor * p3;
    }
    if (!allFinite(p0, p1, p2, p3, q0, q1, q2, q3)) {
        throw new RangeError("Mat2 inverse is not representable with finite components.");
    }
    pivot = q1;
    if (pivot === 0) {
        throw new Error(SINGULAR_MESSAGE);
    }
    q0 /= pivot; q1 /= pivot; q2 /= pivot; q3 /= pivot;
    factor = p1;
    if (factor !== 0) {
        p0 -= factor * q0; p1 -= factor * q1; p2 -= factor * q2; p3 -= factor * q3;
    }
    if (!allFinite(p0, p1, p2, p3, q0, q1, q2, q3)) {
        throw new RangeError("Mat2 inverse is not representable with finite components.");
    }
    // `!(x <= limit)` also rejects NaN. A result-quality bound; it does not prove that an accepted matrix is nonsingular.
    if (!(inverseResidual(source, p2, p3, q2, q3) <= RESIDUAL_LIMIT)) {
        throw new RangeError("Mat2 inverse is not usable: the residual of A·X or X·A exceeds the limit, so the matrix is singular or too ill-conditioned.");
    }
    out[0] = p2; out[1] = p3; out[2] = q2; out[3] = q3;
}

function allFinite(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number): boolean {
    return Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d)
        && Number.isFinite(e) && Number.isFinite(f) && Number.isFinite(g) && Number.isFinite(h);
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

    /** 2D linear scale diag(x, y). Reads `scale.x` and `scale.y` once each; zero, negative and non-finite values are stored as given. */
    public static fromScale(scale: Vec2Like): Mat2 {
        const x = scale.x, y = scale.y;
        return new Mat2(
            x, 0,
            0, y
        );
    }

    /** Active right-handed 2D rotation [c -s; s c] by `radians`; +X maps to +Y at π/2. Uses one `Math.sin` and one `Math.cos`. */
    public static fromRotation(radians: number): Mat2 {
        const c = Math.cos(radians), s = Math.sin(radians);
        return new Mat2(
            c, -s,
            s, c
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
