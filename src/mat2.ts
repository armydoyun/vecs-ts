import Vec2 from "./vec2.js";
import type { Vec2Like } from "./vec.js";

const DIMENSION = 2;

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

    public get inversed(): Mat2 {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        return new Mat2(
            this.values[3] / det, -this.values[1] / det,
            -this.values[2] / det, this.values[0] / det
        );
    }

    public get transposed(): Mat2 {
        return new Mat2(
            this.values[0], this.values[2],
            this.values[1], this.values[3]
        );
    }

    public invert(): Mat2 {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        [
            this.values[0], this.values[1],
            this.values[2], this.values[3]
        ] = [
            this.values[3] / det, -this.values[1] / det,
            -this.values[2] / det, this.values[0] / det
        ]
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
