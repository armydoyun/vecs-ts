import Vec2 from "./vec2.js";
import type { Vec2Like } from "./vec.js";
export default class Mat2 {
    private readonly values;
    constructor(a: number, b: number, c: number, d: number);
    static get identity(): Mat2;
    static get zero(): Mat2;
    static get one(): Mat2;
    static scalar(scalar: number): Mat2;
    /** 2D linear scale diag(x, y). Reads `scale.x` and `scale.y` once each; zero, negative and non-finite values are stored as given. */
    static fromScale(scale: Vec2Like): Mat2;
    /** Active right-handed 2D rotation [c -s; s c] by `radians`; +X maps to +Y at π/2. Uses one `Math.sin` and one `Math.cos`. */
    static fromRotation(radians: number): Mat2;
    static add(a: Mat2, b: Mat2): Mat2;
    static sub(a: Mat2, b: Mat2): Mat2;
    static mul(a: Mat2, b: Mat2): Mat2;
    /**
     * Returns the matrix-vector product `M·v` as a new `Vec2`, treating `vector` as a column vector.
     * Each result component is the dot product of a matrix row with `vector`.
     * Neither `matrix` nor `vector` is modified.
     */
    static multiplyVector(matrix: Mat2, vector: Vec2Like): Vec2;
    getRows(): Generator<number[]>;
    getColumns(): Generator<number[]>;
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
    get clone(): Mat2;
    get determinant(): number;
    /** See `invert`. Throws the same errors and leaves this matrix unchanged. */
    get inversed(): Mat2;
    get transposed(): Mat2;
    /**
     * Inverts this matrix in place with partial-pivot Gauss–Jordan elimination (the same numerical policy as Mat4).
     * @throws Error when a pivot is exactly zero (no epsilon is applied).
     * @throws RangeError for a non-finite component, when the inverse is not representable with finite components, or
     * when the candidate inverse X fails the residual check max(|A·X − I|, |X·A − I|) ≤ 1e-6 (a singular or very
     * ill-conditioned matrix). A failed call leaves this matrix unchanged.
     */
    invert(): Mat2;
    transpose(): Mat2;
    addScalar(scalar: number): Mat2;
    subScalar(scalar: number): Mat2;
    mulScalar(scalar: number): Mat2;
    divScalar(scalar: number): Mat2;
    add(matrix: Mat2): Mat2;
    sub(matrix: Mat2): Mat2;
    mul(matrix: Mat2): Mat2;
    /**
     * Returns `this·v` as a new `Vec2`, treating `vector` as a column vector.
     * Unlike `mul`, this is a read operation: the receiver matrix and `vector` are not modified.
     */
    multiplyVector(vector: Vec2Like): Vec2;
    toString(): string;
    get [Symbol.toStringTag](): string;
}
