import Vec2 from "./vec2.js";
import Vec3 from "./vec3.js";
export default class Vec4 {
    constructor(x, y, z, w) {
        this.values = new Float64Array(4);
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
        this.values[3] = w;
    }
    static from(vec) {
        return new Vec4(vec.x, vec.y, vec.z ?? 0, vec.w ?? 0);
    }
    static fromScalar(scalar) {
        return new Vec4(scalar, scalar, scalar, scalar);
    }
    static fromArray(arr) {
        return new Vec4(arr[0], arr[1], arr[2] ?? 0, arr[3] ?? 0);
    }
    static fromString(str) {
        const [x, y, z, w] = str.slice(1, -1).split(", ").map(parseFloat);
        return new Vec4(x, y, z, w);
    }
    /**
     * 두 벡터를 더한 새로운 Vec4 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec4 객체
     */
    static add(a, b) {
        return new Vec4(a.x + b.x, a.y + b.y, a.z + b.z, a.w + b.w);
    }
    /**
     * 두 벡터를 뺀 새로운 Vec4 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec4 객체
     */
    static sub(a, b) {
        return new Vec4(a.x - b.x, a.y - b.y, a.z - b.z, a.w - b.w);
    }
    /**
     * 두 벡터를 곱한 새로운 Vec4 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec4 객체
     */
    static mul(a, b) {
        return new Vec4(a.x * b.x, a.y * b.y, a.z * b.z, a.w * b.w);
    }
    /**
     * 두 벡터를 나눈 새로운 Vec4 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec4 객체
     */
    static div(a, b) {
        return new Vec4(a.x / b.x, a.y / b.y, a.z / b.z, a.w / b.w);
    }
    /**
     * 두 벡터의 나머지를 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec4 객체
     */
    static mod(a, b) {
        return new Vec4(a.x % b.x, a.y % b.y, a.z % b.z, a.w % b.w);
    }
    /**
     * 두 벡터의 내적을 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적을 구한 새로운 Vec4 객체
     */
    static dot(a, b) {
        return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
    }
    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec4 객체
     */
    static min(a, b) {
        return new Vec4(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z), Math.min(a.w, b.w));
    }
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec4 객체
     */
    static max(a, b) {
        return new Vec4(Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z), Math.max(a.w, b.w));
    }
    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec4 객체
     */
    static average(a, b) {
        return new Vec4((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, (a.w + b.w) / 2);
    }
    /**
     * 두 벡터의 선형 보간을 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 보간 계수 (0에서 1 사이)
     * @returns 두 벡터의 선형 보간을 가진 새로운 Vec4 객체
     */
    static lerp(a, b, t) {
        return new Vec4(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t);
    }
    /**
     * 두 벡터의 거리를 반환합니다.
     * @param a 거리를 구할 벡터
     * @param b 거리를 구할 벡터
     * @returns 두 벡터의 거리
     */
    static distance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const dw = a.w - b.w;
        return Math.hypot(dx, dy, dz, dw);
    }
    /**
     * 두 벡터의 거리의 제곱을 반환합니다.
     * @param a 거리의 제곱을 구할 벡터
     * @param b 거리의 제곱을 구할 벡터
     * @returns 두 벡터의 거리의 제곱
     */
    static distanceSquared(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const dw = a.w - b.w;
        return dx * dx + dy * dy + dz * dz + dw * dw;
    }
    /**
     * 두 벡터의 맨해튼 거리를 반환합니다.
     * @param a 맨해튼 거리를 구할 벡터
     * @param b 맨해튼 거리를 구할 벡터
     * @returns 두 벡터의 맨해튼 거리
     */
    static distanceManhattan(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.w - b.w);
    }
    /**
     * 두 벡터의 택시캡 거리를 반환합니다.
     * @param a 택시캡 거리를 구할 벡터
     * @param b 택시캡 거리를 구할 벡터
     * @returns 두 벡터의 택시캡 거리
     */
    static distanceTaxicab(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.w - b.w);
    }
    *[Symbol.iterator]() {
        yield* this.values;
    }
    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }
    [Symbol.toPrimitive](hint) {
        switch (hint) {
            case "number":
                return this.length;
            case "string":
            default:
                return this.toString();
        }
    }
    /**
     * @returns 영벡터를 반환합니다.
     */
    static get zero() {
        return new Vec4(0, 0, 0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    static get one() {
        return new Vec4(1, 1, 1, 1);
    }
    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    get lengthSquared() {
        return this.values[0] * this.values[0] + this.values[1] * this.values[1] + this.values[2] * this.values[2] + this.values[3] * this.values[3];
    }
    /**
     * @alias magnitude
     * @returns 벡터의 크기를 반환합니다.
     */
    get length() {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @alias magnitude
     * @param value 벡터의 크기
     */
    set length(value) {
        const currentLength = this.length;
        if (currentLength === 0)
            return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
        this.values[2] *= scale;
        this.values[3] *= scale;
    }
    /**
     * @alias length
     * @returns 벡터의 크기를 반환합니다.
     */
    get magnitude() {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @alias length
     * @param value 벡터의 크기
     */
    set magnitude(value) {
        const currentLength = this.magnitude;
        if (currentLength === 0)
            return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
        this.values[2] *= scale;
        this.values[3] *= scale;
    }
    /**
     * @alias taxicabLength
     * @returns 벡터의 맨해튼 거리를 반환합니다.
     */
    get manhattanLength() {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) + Math.abs(this.values[3]);
    }
    /**
     * @alias manhattanLength
     * @returns 벡터의 택시캡 거리를 반환합니다.
     */
    get taxicabLength() {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) + Math.abs(this.values[3]);
    }
    /**
     * @returns 벡터를 복사한 새로운 Vec4 객체를 반환합니다.
     */
    get clone() {
        return new Vec4(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec4 객체를 반환합니다.
     */
    fracted() {
        return new Vec4(this.values[0] - Math.floor(this.values[0]), this.values[1] - Math.floor(this.values[1]), this.values[2] - Math.floor(this.values[2]), this.values[3] - Math.floor(this.values[3]));
    }
    /**
     * @returns 벡터를 정규화한 새로운 Vec4 객체를 반환합니다.
     */
    get normalized() {
        const length = this.length;
        if (length === 0)
            return Vec4.zero;
        return new Vec4(this.values[0] / length, this.values[1] / length, this.values[2] / length, this.values[3] / length);
    }
    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    get x() {
        return this.values[0];
    }
    /**
     * @param value 벡터의 x값
     */
    set x(value) {
        this.values[0] = value;
    }
    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    get [0]() {
        return this.values[0];
    }
    /**
     * @param value 벡터의 x값
     */
    set [0](value) {
        this.values[0] = value;
    }
    /**
     * @returns 벡터의 y값을 반환합니다.
    */
    get y() {
        return this.values[1];
    }
    /**
     * @param value 벡터의 y값
    */
    set y(value) {
        this.values[1] = value;
    }
    /**
     * @returns 벡터의 y값을 반환합니다.
    */
    get [1]() {
        return this.values[1];
    }
    /**
     * @param value 벡터의 y값
    */
    set [1](value) {
        this.values[1] = value;
    }
    /**
     * @returns 벡터의 z값을 반환합니다.
    */
    get z() {
        return this.values[2];
    }
    /**
     * @param value 벡터의 z값
    */
    set z(value) {
        this.values[2] = value;
    }
    /**
     * @returns 벡터의 z값을 반환합니다.
    */
    get [2]() {
        return this.values[2];
    }
    /**
     * @param value 벡터의 z값
    */
    set [2](value) {
        this.values[2] = value;
    }
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    get w() {
        return this.values[3];
    }
    /**
     * @param value 벡터의 w값
    */
    set w(value) {
        this.values[3] = value;
    }
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    get [3]() {
        return this.values[3];
    }
    /**
     * @param value 벡터의 w값
    */
    set [3](value) {
        this.values[3] = value;
    }
    /**
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    get xy() {
        return new Vec2(this.values[0], this.values[1]);
    }
    /**
     * @param vec 벡터의 x와 y값을 가진 Vec2 객체
     * @returns 기존 벡터의 x와 y값을 설정합니다.
     */
    set xy(vec) {
        const { x, y } = vec;
        this.values[0] = x;
        this.values[1] = y;
    }
    /**
     * @returns 기존 벡터의 y와 x값을 가진 Vec2 객체를 반환합니다.
     */
    get yx() {
        return new Vec2(this.values[1], this.values[0]);
    }
    /**
     * @param vec 벡터의 y와 x값을 가진 Vec2 객체
     * @returns 기존 벡터의 y와 x값을 설정합니다.
     */
    set yx(vec) {
        const { y, x } = vec;
        this.values[0] = y;
        this.values[1] = x;
    }
    /**
     * @returns 기존 벡터의 x, y, z값을 가진 Vec3 객체를 반환합니다.
     */
    get xyz() {
        return new Vec3(this.values[0], this.values[1], this.values[2]);
    }
    /**
     * @param vec 벡터의 x, y, z값을 가진 Vec3 객체
     * @returns 기존 벡터의 x, y, z값을 설정합니다.
     */
    set xyz(vec) {
        const { x, y, z } = vec;
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
    }
    /**
     * @returns 기존 벡터의 z, y, x값을 가진 Vec2 객체를 반환합니다.
     */
    get zyx() {
        return new Vec3(this.values[2], this.values[1], this.values[0]);
    }
    /**
     * @param vec 벡터의 z, y, x값을 가진 Vec2 객체
     * @returns 기존 벡터의 z, y, x값을 설정합니다.
     */
    set zyx(vec) {
        const { z, y, x } = vec;
        this.values[0] = z;
        this.values[1] = y;
        this.values[2] = x;
    }
    /**
     * @returns 기존 벡터의 x, y, z, w값을 가진 Vec4 객체를 반환합니다.
     */
    get xyzw() {
        return new Vec4(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @param vec 벡터의 x, y, z, w값을 가진 Vec4 객체
     * @returns 기존 벡터의 x, y, z, w값을 설정합니다.
     */
    set xyzw(vec) {
        const { x, y, z, w } = vec;
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
        this.values[3] = w;
    }
    /**
     * @returns 기존 벡터의 w, x, y, z값을 가진 Vec4 객체를 반환합니다.
     */
    get wxyz() {
        return new Vec4(this.values[3], this.values[0], this.values[1], this.values[2]);
    }
    /**
     * @param vec 벡터의 w, x, y, z값을 가진 Vec4 객체
     * @returns 기존 벡터의 w, x, y, z값을 설정합니다.
     */
    set wxyz(vec) {
        const { w, x, y, z } = vec;
        this.values[0] = w;
        this.values[1] = x;
        this.values[2] = y;
        this.values[3] = z;
    }
    /**
     * 원본 벡터의 요소를 설정한 후 반환합니다.
     * @param x x값
     * @param y y값
     * @param z z값
     * @param w w값
     */
    set(x, y, z, w) {
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
        this.values[3] = w;
        return this;
    }
    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    add(vec) {
        this.values[0] += vec.x;
        this.values[1] += vec.y;
        this.values[2] += vec.z ?? 0;
        this.values[3] += vec.w ?? 0;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addScalar(scalar) {
        this.values[0] += scalar;
        this.values[1] += scalar;
        this.values[2] += scalar;
        this.values[3] += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addArray(arr) {
        this.values[0] += arr[0];
        this.values[1] += arr[1];
        this.values[2] += arr[2] ?? 0;
        this.values[3] += arr[3] ?? 0;
        return this;
    }
    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    sub(vec) {
        this.values[0] -= vec.x;
        this.values[1] -= vec.y;
        this.values[2] -= vec.z ?? 0;
        this.values[3] -= vec.w ?? 0;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subScalar(scalar) {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        this.values[2] -= scalar;
        this.values[3] -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subArray(arr) {
        this.values[0] -= arr[0];
        this.values[1] -= arr[1];
        this.values[2] -= arr[2] ?? 0;
        this.values[3] -= arr[3] ?? 0;
        return this;
    }
    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mul(vec) {
        this.values[0] *= vec.x;
        this.values[1] *= vec.y;
        this.values[2] *= vec.z ?? 1;
        this.values[3] *= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulScalar(scalar) {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        this.values[3] *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulArray(arr) {
        this.values[0] *= arr[0];
        this.values[1] *= arr[1];
        this.values[2] *= arr[2] ?? 1;
        this.values[3] *= arr[3] ?? 1;
        return this;
    }
    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    div(vec) {
        this.values[0] /= vec.x;
        this.values[1] /= vec.y;
        this.values[2] /= vec.z ?? 1;
        this.values[3] /= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divScalar(scalar) {
        this.values[0] /= scalar;
        this.values[1] /= scalar;
        this.values[2] /= scalar;
        this.values[3] /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divArray(arr) {
        this.values[0] /= arr[0];
        this.values[1] /= arr[1];
        this.values[2] /= arr[2] ?? 1;
        this.values[3] /= arr[3] ?? 1;
        return this;
    }
    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    mod(vec) {
        this.values[0] %= vec.x;
        this.values[1] %= vec.y;
        this.values[2] %= vec.z ?? 1;
        this.values[3] %= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    modScalar(scalar) {
        this.values[0] %= scalar;
        this.values[1] %= scalar;
        this.values[2] %= scalar;
        this.values[3] %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    modArray(arr) {
        this.values[0] %= arr[0];
        this.values[1] %= arr[1];
        this.values[2] %= arr[2] ?? 1;
        this.values[3] %= arr[3] ?? 1;
        return this;
    }
    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    scale(scalar) {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        this.values[3] *= scalar;
        return this;
    }
    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    dot(vec) {
        return this.values[0] * vec.x + this.values[1] * vec.y + this.values[2] * (vec.z ?? 0) + this.values[3] * (vec.w ?? 0);
    }
    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     */
    round(digits = 0) {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.round(this.values[0] * pow) / pow;
        this.values[1] = Math.round(this.values[1] * pow) / pow;
        this.values[2] = Math.round(this.values[2] * pow) / pow;
        this.values[3] = Math.round(this.values[3] * pow) / pow;
        return this;
    }
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     */
    floor(digits = 0) {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.floor(this.values[0] * pow) / pow;
        this.values[1] = Math.floor(this.values[1] * pow) / pow;
        this.values[2] = Math.floor(this.values[2] * pow) / pow;
        this.values[3] = Math.floor(this.values[3] * pow) / pow;
        return this;
    }
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     */
    ceil(digits = 0) {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.ceil(this.values[0] * pow) / pow;
        this.values[1] = Math.ceil(this.values[1] * pow) / pow;
        this.values[2] = Math.ceil(this.values[2] * pow) / pow;
        this.values[3] = Math.ceil(this.values[3] * pow) / pow;
        return this;
    }
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     */
    trunc(digits = 0) {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.trunc(this.values[0] * pow) / pow;
        this.values[1] = Math.trunc(this.values[1] * pow) / pow;
        this.values[2] = Math.trunc(this.values[2] * pow) / pow;
        this.values[3] = Math.trunc(this.values[3] * pow) / pow;
        return this;
    }
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    abs() {
        this.values[0] = Math.abs(this.values[0]);
        this.values[1] = Math.abs(this.values[1]);
        this.values[2] = Math.abs(this.values[2]);
        this.values[3] = Math.abs(this.values[3]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    do(func) {
        this.values[0] = func(this.values[0]);
        this.values[1] = func(this.values[1]);
        this.values[2] = func(this.values[2]);
        this.values[3] = func(this.values[3]);
        return this;
    }
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    min(vec) {
        this.values[0] = Math.min(this.values[0], vec.x);
        this.values[1] = Math.min(this.values[1], vec.y);
        this.values[2] = Math.min(this.values[2], vec.z);
        this.values[3] = Math.min(this.values[3], vec.w);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    minScalar(scalar) {
        this.values[0] = Math.min(this.values[0], scalar);
        this.values[1] = Math.min(this.values[1], scalar);
        this.values[2] = Math.min(this.values[2], scalar);
        this.values[3] = Math.min(this.values[3], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    minArr(arr) {
        this.values[0] = Math.min(this.values[0], arr[0]);
        this.values[1] = Math.min(this.values[1], arr[1]);
        this.values[2] = Math.min(this.values[2], arr[2]);
        this.values[3] = Math.min(this.values[3], arr[3]);
        return this;
    }
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    max(vec) {
        this.values[0] = Math.max(this.values[0], vec.x);
        this.values[1] = Math.max(this.values[1], vec.y);
        this.values[2] = Math.max(this.values[2], vec.z);
        this.values[3] = Math.max(this.values[3], vec.w);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    maxScalar(scalar) {
        this.values[0] = Math.max(this.values[0], scalar);
        this.values[1] = Math.max(this.values[1], scalar);
        this.values[2] = Math.max(this.values[2], scalar);
        this.values[3] = Math.max(this.values[3], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    maxArr(arr) {
        this.values[0] = Math.max(this.values[0], arr[0]);
        this.values[1] = Math.max(this.values[1], arr[1]);
        this.values[2] = Math.max(this.values[2], arr[2]);
        this.values[3] = Math.max(this.values[3], arr[3]);
        return this;
    }
    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    clamp(min, max) {
        this.values[0] = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.values[1] = Math.max(min.y, Math.min(max.y, this.values[1]));
        this.values[2] = Math.max(min.z, Math.min(max.z, this.values[2]));
        this.values[3] = Math.max(min.w, Math.min(max.w, this.values[3]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    clampScalar(min, max) {
        this.values[0] = Math.max(min, Math.min(max, this.values[0]));
        this.values[1] = Math.max(min, Math.min(max, this.values[1]));
        this.values[2] = Math.max(min, Math.min(max, this.values[2]));
        this.values[3] = Math.max(min, Math.min(max, this.values[3]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    clampArr(min, max) {
        this.values[0] = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.values[1] = Math.max(min[1], Math.min(max[1], this.values[1]));
        this.values[2] = Math.max(min[2], Math.min(max[2], this.values[2]));
        this.values[3] = Math.max(min[3], Math.min(max[3], this.values[3]));
        return this;
    }
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    distanceSquared(vec) {
        const dx = this.values[0] - vec.x;
        const dy = this.values[1] - vec.y;
        const dz = this.values[2] - vec.z;
        const dw = this.values[3] - vec.w;
        return dx * dx + dy * dy + dz * dz + dw * dw;
    }
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    distance(vec) {
        return Math.hypot(this.values[0] - vec.x, this.values[1] - vec.y, this.values[2] - vec.z, this.values[3] - vec.w);
    }
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    manhattanDistance(vec) {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z) + Math.abs(this.values[3] - vec.w);
    }
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    taxicabDistance(vec) {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z) + Math.abs(this.values[3] - vec.w);
    }
    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y, z, w를 모두 사용합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    angleTo(vec) {
        let ax = this.values[0];
        let ay = this.values[1];
        let az = this.values[2];
        let aw = this.values[3];
        let bx = vec.x;
        let by = vec.y;
        let bz = vec.z;
        let bw = vec.w;
        const scaleA = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az), Math.abs(aw));
        const scaleB = Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz), Math.abs(bw));
        if (!(scaleA < Infinity) || !(scaleB < Infinity))
            return NaN;
        if (scaleA === 0 || scaleB === 0)
            return 0;
        ax /= scaleA;
        ay /= scaleA;
        az /= scaleA;
        aw /= scaleA;
        bx /= scaleB;
        by /= scaleB;
        bz /= scaleB;
        bw /= scaleB;
        return Math.atan2(Math.hypot(ax * by - ay * bx, ax * bz - az * bx, ax * bw - aw * bx, ay * bz - az * by, ay * bw - aw * by, az * bw - aw * bz), ax * bx + ay * by + az * bz + aw * bw);
    }
    project(vec) {
        const x = vec.x;
        const y = vec.y;
        const z = vec.z ?? 0;
        const w = vec.w ?? 0;
        const dot = this.values[0] * x + this.values[1] * y + this.values[2] * z + this.values[3] * w;
        const lengthSquared = x * x + y * y + z * z + w * w;
        if (lengthSquared === 0) {
            this.values[0] = 0;
            this.values[1] = 0;
            this.values[2] = 0;
            this.values[3] = 0;
            return this;
        }
        ;
        const scale = dot / lengthSquared;
        this.values[0] = x * scale;
        this.values[1] = y * scale;
        this.values[2] = z * scale;
        this.values[3] = w * scale;
        return this;
    }
    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     */
    fract() {
        this.values[0] = this.values[0] - Math.floor(this.values[0]);
        this.values[1] = this.values[1] - Math.floor(this.values[1]);
        this.values[2] = this.values[2] - Math.floor(this.values[2]);
        this.values[3] = this.values[3] - Math.floor(this.values[3]);
        return this;
    }
    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    normalize() {
        const length = this.length;
        if (length === 0)
            return this;
        this.values[0] /= length;
        this.values[1] /= length;
        this.values[2] /= length;
        this.values[3] /= length;
        return this;
    }
    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    negate() {
        this.values[0] = -this.values[0];
        this.values[1] = -this.values[1];
        this.values[2] = -this.values[2];
        this.values[3] = -this.values[3];
        return this;
    }
    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    lerp(vec, t) {
        this.values[0] += (vec.x - this.values[0]) * t;
        this.values[1] += (vec.y - this.values[1]) * t;
        this.values[2] += (vec.z - this.values[2]) * t;
        this.values[3] += (vec.w - this.values[3]) * t;
        return this;
    }
    /**
     * @param normal 반사할 법선 벡터
     * @returns 원본 벡터를 법선 벡터에 대해 반사한 후 반환합니다.
     */
    reflect(normal) {
        const x = normal.x;
        const y = normal.y;
        const z = normal.z ?? 0;
        const w = normal.w ?? 0;
        const dot = this.values[0] * x + this.values[1] * y + this.values[2] * z + this.values[3] * w;
        this.values[0] -= 2 * dot * x;
        this.values[1] -= 2 * dot * y;
        this.values[2] -= 2 * dot * z;
        this.values[3] -= 2 * dot * w;
        return this;
    }
    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec4.equalsApprox}를 사용합니다.
     */
    equals(vec) {
        return this.values[0] === vec.x &&
            this.values[1] === vec.y &&
            this.values[2] === vec.z &&
            this.values[3] === vec.w;
    }
    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    equalsApprox(vec, epsilon = 1e-6) {
        if (!Number.isFinite(epsilon) || epsilon < 0) {
            throw new RangeError('epsilon must be a finite non-negative number');
        }
        const ax = this.values[0];
        const bx = vec.x;
        if (ax !== bx && !(Math.abs(ax - bx) <= epsilon)) {
            return false;
        }
        const ay = this.values[1];
        const by = vec.y;
        if (ay !== by && !(Math.abs(ay - by) <= epsilon)) {
            return false;
        }
        const az = this.values[2];
        const bz = vec.z;
        if (az !== bz && !(Math.abs(az - bz) <= epsilon)) {
            return false;
        }
        const aw = this.values[3];
        const bw = vec.w;
        if (aw !== bw && !(Math.abs(aw - bw) <= epsilon)) {
            return false;
        }
        return true;
    }
    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    toString(fractionDigits = 2) {
        return `(${this.values[0].toFixed(fractionDigits)}, ${this.values[1].toFixed(fractionDigits)}, ${this.values[2].toFixed(fractionDigits)}, ${this.values[3].toFixed(fractionDigits)})`;
    }
    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    toObject() {
        return { x: this.values[0], y: this.values[1], z: this.values[2], w: this.values[3] };
    }
    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    toArray() {
        return [this.values[0], this.values[1], this.values[2], this.values[3]];
    }
    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    toJSON() {
        return { x: this.values[0], y: this.values[1], z: this.values[2], w: this.values[3] };
    }
}
