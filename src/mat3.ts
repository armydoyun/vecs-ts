import Vec2 from "./vec2.js";
import Vec3 from "./vec3.js";
import type { Vec2Like, Vec3Like } from "./vec.js";

const DIMENSION = 3;

function checkIndex(value: number, kind: "row" | "column"): void {
    if (!Number.isInteger(value) || value < 0 || value >= DIMENSION) {
        const received = typeof value === "number" ? String(value) : typeof value;
        throw new RangeError(`Mat3 ${kind} index must be an integer in [0, ${DIMENSION}), received ${received}.`);
    }
}

export default class Mat3 {
    private readonly values = new Float64Array(9);
    public constructor(
        a: number, b: number, c: number,
        d: number, e: number, f: number,
        g: number, h: number, i: number,
    ) {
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

    public static get identity(): Mat3 {
        return new Mat3(
            1, 0, 0,
            0, 1, 0,
            0, 0, 1,
        );
    }

    public static get zero(): Mat3 {
        return new Mat3(
            0, 0, 0,
            0, 0, 0,
            0, 0, 0,
        );
    }

    public static get one(): Mat3 {
        return new Mat3(
            1, 1, 1,
            1, 1, 1,
            1, 1, 1,
        );
    }

    public static scalar(scalar: number): Mat3 {
        return new Mat3(
            scalar, 0, 0,
            0, scalar, 0,
            0, 0, scalar,
        );
    }

    public static add(a: Mat3, b: Mat3): Mat3 {
        return new Mat3(
            a.values[0] + b.values[0], a.values[1] + b.values[1], a.values[2] + b.values[2],
            a.values[3] + b.values[3], a.values[4] + b.values[4], a.values[5] + b.values[5],
            a.values[6] + b.values[6], a.values[7] + b.values[7], a.values[8] + b.values[8],
        );
    }

    public static sub(a: Mat3, b: Mat3): Mat3 {
        return new Mat3(
            a.values[0] - b.values[0], a.values[1] - b.values[1], a.values[2] - b.values[2],
            a.values[3] - b.values[3], a.values[4] - b.values[4], a.values[5] - b.values[5],
            a.values[6] - b.values[6], a.values[7] - b.values[7], a.values[8] - b.values[8],
        );
    }

    public static mul(a: Mat3, b: Mat3): Mat3 {
        return new Mat3(
            a.values[0] * b.values[0] + a.values[1] * b.values[3] + a.values[2] * b.values[6],
            a.values[0] * b.values[1] + a.values[1] * b.values[4] + a.values[2] * b.values[7],
            a.values[0] * b.values[2] + a.values[1] * b.values[5] + a.values[2] * b.values[8],

            a.values[3] * b.values[0] + a.values[4] * b.values[3] + a.values[5] * b.values[6],
            a.values[3] * b.values[1] + a.values[4] * b.values[4] + a.values[5] * b.values[7],
            a.values[3] * b.values[2] + a.values[4] * b.values[5] + a.values[5] * b.values[8],

            a.values[6] * b.values[0] + a.values[7] * b.values[3] + a.values[8] * b.values[6],
            a.values[6] * b.values[1] + a.values[7] * b.values[4] + a.values[8] * b.values[7],
            a.values[6] * b.values[2] + a.values[7] * b.values[5] + a.values[8] * b.values[8],
        );
    }

    /**
     * Returns the matrix-vector product `M·v` as a new `Vec3`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    public static multiplyVector(matrix: Mat3, vector: Vec3Like): Vec3 {
        return matrix.multiplyVector(vector);
    }

    /**
     * Transforms the 2D point `point` (extended with homogeneous component 1) by `matrix` and divides by the
     * resulting homogeneous component. See the instance form for the contract.
     */
    public static transformPoint(matrix: Mat3, point: Vec2Like): Vec2 {
        return matrix.transformPoint(point);
    }

    /**
     * Applies only the upper-left 2×2 linear block of `matrix` to `direction`; translation is ignored.
     * See the instance form for the contract.
     */
    public static transformDirection(matrix: Mat3, direction: Vec2Like): Vec2 {
        return matrix.transformDirection(direction);
    }

    public *getRows() {
        yield [this.values[0], this.values[1], this.values[2]];
        yield [this.values[3], this.values[4], this.values[5]];
        yield [this.values[6], this.values[7], this.values[8]];
    }

    public *getColumns() {
        yield [this.values[0], this.values[3], this.values[6]];
        yield [this.values[1], this.values[4], this.values[7]];
        yield [this.values[2], this.values[5], this.values[8]];
    }

    public *[Symbol.iterator](): Generator<number> {
        for (let e of this.values) {
            yield e;
        }
    }

    public getRow(row: number): number[] {
        checkIndex(row, "row");
        return [this.values[row * 3], this.values[row * 3 + 1], this.values[row * 3 + 2]];
    }

    public getColumn(col: number): number[] {
        checkIndex(col, "column");
        return [this.values[col], this.values[col + 3], this.values[col + 6]];
    }

    public get(i: number, j: number): number {
        checkIndex(i, "row");
        checkIndex(j, "column");
        return this.values[i * 3 + j];
    }

    public set(i: number, j: number, value: number): void {
        checkIndex(i, "row");
        checkIndex(j, "column");
        this.values[i * 3 + j] = value;
    }

    public get diagonal(): number[] {
        return [this.values[0], this.values[4], this.values[8]];
    }

    public get antiDiagonal(): number[] {
        return [this.values[2], this.values[4], this.values[6]];
    }

    public get trace(): number {
        return this.values[0] + this.values[4] + this.values[8];
    }

    /** Square root of the sum of squared entries, computed with `Math.hypot` to avoid needless overflow/underflow. */
    public get frobeniusNorm(): number {
        return Math.hypot(
            this.values[0], this.values[1], this.values[2],
            this.values[3], this.values[4], this.values[5],
            this.values[6], this.values[7], this.values[8],
        );
    }

    /** Alias of `frobeniusNorm`. This is not the induced 2-norm. */
    public get norm(): number {
        return this.frobeniusNorm;
    }

    /** Maximum absolute column sum. */
    public get norm1(): number {
        return Math.max(
            Math.abs(this.values[0]) + Math.abs(this.values[3]) + Math.abs(this.values[6]),
            Math.abs(this.values[1]) + Math.abs(this.values[4]) + Math.abs(this.values[7]),
            Math.abs(this.values[2]) + Math.abs(this.values[5]) + Math.abs(this.values[8]),
        );
    }

    /** Maximum absolute row sum. */
    public get normInf(): number {
        return Math.max(
            Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]),
            Math.abs(this.values[3]) + Math.abs(this.values[4]) + Math.abs(this.values[5]),
            Math.abs(this.values[6]) + Math.abs(this.values[7]) + Math.abs(this.values[8]),
        );
    }

    public get clone(): Mat3 {
        return new Mat3(
            this.values[0], this.values[1], this.values[2],
            this.values[3], this.values[4], this.values[5],
            this.values[6], this.values[7], this.values[8],
        );
    }

    public get determinant(): number {
        return this.values[0] * (this.values[4] * this.values[8] - this.values[5] * this.values[7]) -
            this.values[1] * (this.values[3] * this.values[8] - this.values[5] * this.values[6]) +
            this.values[2] * (this.values[3] * this.values[7] - this.values[4] * this.values[6]);
    }

    public getMinor(i: number, j: number): number {
        checkIndex(i, "row");
        checkIndex(j, "column");
        const subMatrix: number[] = [];
        for (let row = 0; row < 3; row++) {
            if (row === i) continue;
            for (let col = 0; col < 3; col++) {
                if (col === j) continue;
                subMatrix.push(this.get(row, col));
            }
        }
        return subMatrix[0] * subMatrix[3] - subMatrix[1] * subMatrix[2];
    }

    public getCofactor(i: number, j: number): number {
        const minor = this.getMinor(i, j);
        return ((i + j) % 2 === 0 ? minor : -minor);
    }

    public get adjugate(): Mat3 {
        return new Mat3(
            this.getCofactor(0, 0), this.getCofactor(1, 0), this.getCofactor(2, 0),
            this.getCofactor(0, 1), this.getCofactor(1, 1), this.getCofactor(2, 1),
            this.getCofactor(0, 2), this.getCofactor(1, 2), this.getCofactor(2, 2),
        );
    }

    public get cofactorMatrix(): Mat3 {
        return new Mat3(
            this.getCofactor(0, 0), this.getCofactor(0, 1), this.getCofactor(0, 2),
            this.getCofactor(1, 0), this.getCofactor(1, 1), this.getCofactor(1, 2),
            this.getCofactor(2, 0), this.getCofactor(2, 1), this.getCofactor(2, 2),
        );
    }

    public get inversed(): Mat3 {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        return this.adjugate.mulScalar(1 / det);
    }

    public get transposed(): Mat3 {
        return new Mat3(
            this.values[0], this.values[3], this.values[6],
            this.values[1], this.values[4], this.values[7],
            this.values[2], this.values[5], this.values[8],
        );
    }

    public invert(): Mat3 {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        const adjugate = this.adjugate.values;
        [
            this.values[0], this.values[1], this.values[2],
            this.values[3], this.values[4], this.values[5],
            this.values[6], this.values[7], this.values[8],
        ] = [
            adjugate[0] / det, adjugate[1] / det, adjugate[2] / det,
            adjugate[3] / det, adjugate[4] / det, adjugate[5] / det,
            adjugate[6] / det, adjugate[7] / det, adjugate[8] / det,
        ]
        return this;
    }

    public transpose(): Mat3 {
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

    public addScalar(scalar: number): Mat3 {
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

    public subScalar(scalar: number): Mat3 {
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

    public mulScalar(scalar: number): Mat3 {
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

    public divScalar(scalar: number): Mat3 {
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

    public add(matrix: Mat3): Mat3 {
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

    public sub(matrix: Mat3): Mat3 {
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

    public mul(matrix: Mat3): Mat3 {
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
        ]

        return this;
    }

    /**
     * Returns `this·v` as a new `Vec3`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    public multiplyVector(vector: Vec3Like): Vec3 {
        const x = vector.x, y = vector.y, z = vector.z;
        return new Vec3(
            this.values[0] * x + this.values[1] * y + this.values[2] * z,
            this.values[3] * x + this.values[4] * y + this.values[5] * z,
            this.values[6] * x + this.values[7] * y + this.values[8] * z,
        );
    }

    /**
     * Transforms a 2D point as the column vector `(x, y, 1)` and returns a new `Vec2`:
     * `(xh / wh, yh / wh)` with `xh = m00x + m01y + m02`, `yh = m10x + m11y + m12`, `wh = m20x + m21y + m22`.
     * Affine and projective matrices are supported. The division is direct IEEE-754 division: `wh = ±0` yields
     * `±Infinity` or `NaN` and no exception, epsilon or clipping is applied. The receiver and `point` are not modified.
     * Unlike `multiplyVector`, which is the raw same-dimension product, this adds the homogeneous component and divides.
     */
    public transformPoint(point: Vec2Like): Vec2 {
        const v = this.values;
        const x = point.x, y = point.y;
        const w = v[6] * x + v[7] * y + v[8];
        return new Vec2(
            (v[0] * x + v[1] * y + v[2]) / w,
            (v[3] * x + v[4] * y + v[5]) / w,
        );
    }

    /**
     * Applies the upper-left 2×2 linear block to `direction` and returns a new `Vec2`:
     * `(m00x + m01y, m10x + m11y)`. The translation column and the last row are not read, and the result is not
     * normalized, so scale, reflection and shear change its length and direction. The matrix is assumed to be affine
     * (last row `[0, 0, 1]`); this is not checked. The receiver and `direction` are not modified.
     */
    public transformDirection(direction: Vec2Like): Vec2 {
        const v = this.values;
        const x = direction.x, y = direction.y;
        return new Vec2(
            v[0] * x + v[1] * y,
            v[3] * x + v[4] * y,
        );
    }

    public toString(): string {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[3].toString().length, this.values[6].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[4].toString().length, this.values[7].toString().length);
        const columnWidth3 = Math.max(this.values[2].toString().length, this.values[5].toString().length, this.values[8].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ${this.values[2].toString().padStart(columnWidth3)} ┐\n│ ${this.values[3].toString().padStart(columnWidth1, " ")} ${this.values[4].toString().padStart(columnWidth2)} ${this.values[5].toString().padStart(columnWidth3)} │\n└ ${this.values[6].toString().padStart(columnWidth1, " ")} ${this.values[7].toString().padStart(columnWidth2)} ${this.values[8].toString().padStart(columnWidth3)} ┘`;
    }

    public get [Symbol.toStringTag](): string {
        return this.constructor.name;
    }
}