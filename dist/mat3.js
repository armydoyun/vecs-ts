export default class Mat3 {
    constructor(a, b, c, d, e, f, g, h, i) {
        this.values = new Float64Array(9).fill(0);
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
    static get identity() {
        return new Mat3(1, 0, 0, 0, 1, 0, 0, 0, 1);
    }
    static get zero() {
        return new Mat3(0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
    static get one() {
        return new Mat3(1, 1, 1, 1, 1, 1, 1, 1, 1);
    }
    static scalar(scalar) {
        return new Mat3(scalar, 0, 0, 0, scalar, 0, 0, 0, scalar);
    }
    static add(a, b) {
        return new Mat3(a.values[0] + b.values[0], a.values[1] + b.values[1], a.values[2] + b.values[2], a.values[3] + b.values[3], a.values[4] + b.values[4], a.values[5] + b.values[5], a.values[6] + b.values[6], a.values[7] + b.values[7], a.values[8] + b.values[8]);
    }
    static sub(a, b) {
        return new Mat3(a.values[0] - b.values[0], a.values[1] - b.values[1], a.values[2] - b.values[2], a.values[3] - b.values[3], a.values[4] - b.values[4], a.values[5] - b.values[5], a.values[6] - b.values[6], a.values[7] - b.values[7], a.values[8] - b.values[8]);
    }
    static mul(a, b) {
        return new Mat3(a.values[0] * b.values[0] + a.values[1] * b.values[3] + a.values[2] * b.values[6], a.values[0] * b.values[1] + a.values[1] * b.values[4] + a.values[2] * b.values[7], a.values[0] * b.values[2] + a.values[1] * b.values[5] + a.values[2] * b.values[8], a.values[3] * b.values[0] + a.values[4] * b.values[3] + a.values[5] * b.values[6], a.values[3] * b.values[1] + a.values[4] * b.values[4] + a.values[5] * b.values[7], a.values[3] * b.values[2] + a.values[4] * b.values[5] + a.values[5] * b.values[8], a.values[6] * b.values[0] + a.values[7] * b.values[3] + a.values[8] * b.values[6], a.values[6] * b.values[1] + a.values[7] * b.values[4] + a.values[8] * b.values[7], a.values[6] * b.values[2] + a.values[7] * b.values[5] + a.values[8] * b.values[8]);
    }
    *getRows() {
        yield [this.values[0], this.values[1], this.values[2]];
        yield [this.values[3], this.values[4], this.values[5]];
        yield [this.values[6], this.values[7], this.values[8]];
    }
    *getColumns() {
        yield [this.values[0], this.values[3], this.values[6]];
        yield [this.values[1], this.values[4], this.values[7]];
        yield [this.values[2], this.values[5], this.values[8]];
    }
    *[Symbol.iterator]() {
        for (let e of this.values) {
            yield e;
        }
    }
    getRow(row) {
        return [this.values[row * 3], this.values[row * 3 + 1], this.values[row * 3 + 2]];
    }
    getColumn(col) {
        return [this.values[col], this.values[col + 3], this.values[col + 6]];
    }
    get(i, j) {
        return this.values[i * 3 + j];
    }
    set(i, j, value) {
        this.values[i * 3 + j] = value;
    }
    get diagonal() {
        return [this.values[0], this.values[4], this.values[8]];
    }
    get antiDiagonal() {
        return [this.values[2], this.values[4], this.values[6]];
    }
    get trace() {
        return this.values[0] + this.values[4] + this.values[8];
    }
    get frobeniusNorm() {
        return Math.sqrt(this.values[0] ** 2 + this.values[1] ** 2 + this.values[2] ** 2 +
            this.values[3] ** 2 + this.values[4] ** 2 + this.values[5] ** 2 +
            this.values[6] ** 2 + this.values[7] ** 2 + this.values[8] ** 2);
    }
    get norm() {
        return Math.sqrt(this.values[0] ** 2 + this.values[1] ** 2 + this.values[2] ** 2);
    }
    get norm1() {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) +
            Math.abs(this.values[3]) + Math.abs(this.values[4]) + Math.abs(this.values[5]) +
            Math.abs(this.values[6]) + Math.abs(this.values[7]) + Math.abs(this.values[8]);
    }
    get normInf() {
        return Math.max(Math.abs(this.values[0]), Math.abs(this.values[1]), Math.abs(this.values[2]), Math.abs(this.values[3]), Math.abs(this.values[4]), Math.abs(this.values[5]), Math.abs(this.values[6]), Math.abs(this.values[7]), Math.abs(this.values[8]));
    }
    get clone() {
        return new Mat3(this.values[0], this.values[1], this.values[2], this.values[3], this.values[4], this.values[5], this.values[6], this.values[7], this.values[8]);
    }
    get determinant() {
        return this.values[0] * (this.values[4] * this.values[8] - this.values[5] * this.values[7]) -
            this.values[1] * (this.values[3] * this.values[8] - this.values[5] * this.values[6]) +
            this.values[2] * (this.values[3] * this.values[7] - this.values[4] * this.values[6]);
    }
    getMinor(i, j) {
        const subMatrix = [];
        for (let row = 0; row < 3; row++) {
            if (row === i)
                continue;
            for (let col = 0; col < 3; col++) {
                if (col === j)
                    continue;
                subMatrix.push(this.get(row, col));
            }
        }
        return subMatrix[0] * subMatrix[3] - subMatrix[1] * subMatrix[2];
    }
    getCofactor(i, j) {
        const minor = this.getMinor(i, j);
        return ((i + j) % 2 === 0 ? minor : -minor);
    }
    get adjugate() {
        return new Mat3(this.getCofactor(0, 0), this.getCofactor(1, 0), this.getCofactor(2, 0), this.getCofactor(0, 1), this.getCofactor(1, 1), this.getCofactor(2, 1), this.getCofactor(0, 2), this.getCofactor(1, 2), this.getCofactor(2, 2));
    }
    get cofactorMatrix() {
        return new Mat3(this.getCofactor(0, 0), this.getCofactor(0, 1), this.getCofactor(0, 2), this.getCofactor(1, 0), this.getCofactor(1, 1), this.getCofactor(1, 2), this.getCofactor(2, 0), this.getCofactor(2, 1), this.getCofactor(2, 2));
    }
    get inversed() {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        return this.adjugate.mulScalar(1 / det);
    }
    get transposed() {
        return new Mat3(this.values[0], this.values[3], this.values[6], this.values[1], this.values[4], this.values[7], this.values[2], this.values[5], this.values[8]);
    }
    invert() {
        const det = this.determinant;
        if (det === 0) {
            throw new Error("This matrix is singular and cannot be inversed.");
        }
        [
            this.values[0], this.values[1], this.values[2],
            this.values[3], this.values[4], this.values[5],
            this.values[6], this.values[7], this.values[8],
        ] = [
            this.adjugate.values[0] / det, this.adjugate.values[1] / det, this.adjugate.values[2] / det,
            this.adjugate.values[3] / det, this.adjugate.values[4] / det, this.adjugate.values[5] / det,
            this.adjugate.values[6] / det, this.adjugate.values[7] / det, this.adjugate.values[8] / det,
        ];
        return this;
    }
    transpose() {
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
    addScalar(scalar) {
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
    subScalar(scalar) {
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
    mulScalar(scalar) {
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
    divScalar(scalar) {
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
    add(matrix) {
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
    sub(matrix) {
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
    mul(matrix) {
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
        ];
        return this;
    }
    toString() {
        const columnWidth1 = Math.max(this.values[0].toString().length, this.values[3].toString().length, this.values[6].toString().length);
        const columnWidth2 = Math.max(this.values[1].toString().length, this.values[4].toString().length, this.values[7].toString().length);
        const columnWidth3 = Math.max(this.values[2].toString().length, this.values[5].toString().length, this.values[8].toString().length);
        return `┌ ${this.values[0].toString().padStart(columnWidth1, " ")} ${this.values[1].toString().padStart(columnWidth2)} ${this.values[2].toString().padStart(columnWidth3)} ┐\n│ ${this.values[3].toString().padStart(columnWidth1, " ")} ${this.values[4].toString().padStart(columnWidth2)} ${this.values[5].toString().padStart(columnWidth3)} │\n└ ${this.values[6].toString().padStart(columnWidth1, " ")} ${this.values[7].toString().padStart(columnWidth2)} ${this.values[8].toString().padStart(columnWidth3)} ┘`;
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
}
