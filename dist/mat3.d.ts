export default class Mat3 {
    private readonly values;
    constructor(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number);
    static get identity(): Mat3;
    static get zero(): Mat3;
    static get one(): Mat3;
    static scalar(scalar: number): Mat3;
    static add(a: Mat3, b: Mat3): Mat3;
    static sub(a: Mat3, b: Mat3): Mat3;
    static mul(a: Mat3, b: Mat3): Mat3;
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
    get clone(): Mat3;
    get determinant(): number;
    getMinor(i: number, j: number): number;
    getCofactor(i: number, j: number): number;
    get adjugate(): Mat3;
    get cofactorMatrix(): Mat3;
    get inversed(): Mat3;
    get transposed(): Mat3;
    invert(): Mat3;
    transpose(): Mat3;
    addScalar(scalar: number): Mat3;
    subScalar(scalar: number): Mat3;
    mulScalar(scalar: number): Mat3;
    divScalar(scalar: number): Mat3;
    add(matrix: Mat3): Mat3;
    sub(matrix: Mat3): Mat3;
    mul(matrix: Mat3): Mat3;
    toString(): string;
    get [Symbol.toStringTag](): string;
}
