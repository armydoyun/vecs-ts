import Vec4 from "./vec4.js";
import type { Vec4Like } from "./vec.js";
export default class Mat4 {
    private readonly values;
    constructor(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number);
    static get identity(): Mat4;
    static get zero(): Mat4;
    static get one(): Mat4;
    static scalar(scalar: number): Mat4;
    static add(a: Mat4, b: Mat4): Mat4;
    static sub(a: Mat4, b: Mat4): Mat4;
    static mul(a: Mat4, b: Mat4): Mat4;
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec4`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix: Mat4, vector: Vec4Like): Vec4;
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
    toString(): string;
    get [Symbol.toStringTag](): string;
}
