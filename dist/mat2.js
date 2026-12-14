export default class Mat2 {
    constructor(a, b, c, d) {
        this.values = new Float64Array(4).fill(0);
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
        return [this.values[row * 2], this.values[row * 2 + 1]];
    }
    getColumn(col) {
        return [this.values[col], this.values[col + 2]];
    }
    get(i, j) {
        return this.values[i * 2 + j];
    }
    set(i, j, value) {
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
    get frobeniusNorm() {
        return Math.sqrt(this.values[0] ** 2 + this.values[1] ** 2 + this.values[2] ** 2 + this.values[3] ** 2);
    }
    get norm() {
        return Math.sqrt(this.values[0] ** 2 + this.values[1] ** 2);
    }
    get norm1() {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) + Math.abs(this.values[3]);
    }
    get normInf() {
        return Math.max(Math.abs(this.values[0]), Math.abs(this.values[1]), Math.abs(this.values[2]), Math.abs(this.values[3]));
    }
    get clone() {
        return new Mat2(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    get determinant() {
        return this.values[0] * this.values[3] - this.values[1] * this.values[2];
    }
    get inversed() {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        return new Mat2(this.values[3] / det, -this.values[1] / det, -this.values[2] / det, this.values[0] / det);
    }
    get transposed() {
        return new Mat2(this.values[0], this.values[2], this.values[1], this.values[3]);
    }
    invert() {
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
        ];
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
    toString() {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[2].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[3].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ┐\n└ ${this.values[2].toString().padStart(columnWidth1, " ")} ${this.values[3].toString().padStart(columnWidth2, " ")} ┘`;
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
}
