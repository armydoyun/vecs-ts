import type { Vec4Array, Vec4Like, VecArray, VecLike } from "./vec.js";

export default class IntVec4 {
    private readonly values = new Int32Array(4);

    public constructor(x: number, y: number, z: number, w: number) {
        this.x = Math.floor(x);
        this.y = Math.floor(y);
        this.z = Math.floor(z);
        this.w = Math.floor(w);
    }

    public static from(vec: VecLike): IntVec4 {
        return new IntVec4(Math.floor(vec.x), Math.floor(vec.y), Math.floor(vec.z ?? 0), Math.floor(vec.w ?? 0));
    }

    public static fromScalar(scalar: number): IntVec4 {
        const floor = Math.floor(scalar);
        return new IntVec4(floor, floor, floor, floor);
    }

    public static fromArray(arr: VecArray): IntVec4 {
        return new IntVec4(arr[0], arr[1], arr[2] ?? 0, arr[3] ?? 0);
    }

    public static fromString(str: string): IntVec4 {
        const [ x, y, z, w ] = str.slice(1, -1).split(", ").map(parseFloat);
        return new IntVec4(Math.floor(x), Math.floor(y), Math.floor(z), Math.floor(w));
    }
    
    /**
     * 두 벡터를 더한 새로운 Vec4 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec4 객체
     */
    public static add(a: Vec4Like, b: Vec4Like): IntVec4 {
        return new IntVec4(a.x + b.x, a.y + b.y, a.z + b.z, a.w + b.w);
    }

    /**
     * 두 벡터를 뺀 새로운 Vec4 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec4 객체
     */
    public static sub(a: Vec4Like, b: Vec4Like): IntVec4 {
        return new IntVec4(a.x - b.x, a.y - b.y, a.z - b.z, a.w - b.w);
    }

    /**
     * 두 벡터를 곱한 새로운 Vec4 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec4 객체
     */
    public static mul(a: Vec4Like, b: Vec4Like): IntVec4 {
        return new IntVec4(a.x * b.x, a.y * b.y, a.z * b.z, a.w * b.w);
    }

    /**
     * 두 벡터를 나눈 새로운 Vec4 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec4 객체
     */
    public static div(a: Vec4Like, b: Vec4Like): IntVec4 {
        return new IntVec4(a.x / b.x, a.y / b.y, a.z / b.z, a.w / b.w);
    }

    /**
     * 두 벡터의 나머지를 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec4 객체
     */
    public static mod(a: Vec4Like, b: Vec4Like): IntVec4 {
        return new IntVec4(a.x % b.x, a.y % b.y, a.z % b.z, a.w % b.w);
    }

    /**
     * 두 벡터의 내적을 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적을 구한 새로운 Vec4 객체
     */
    public static dot(a: Vec4Like, b: Vec4Like): number {
        return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
    }

    /**
     * 두 벡터의 거리를 반환합니다.
     * @param a 거리를 구할 벡터
     * @param b 거리를 구할 벡터
     * @returns 두 벡터의 거리
     */
    public static distance(a: Vec4Like, b: Vec4Like): number {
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
    public static distanceSquared(a: Vec4Like, b: Vec4Like): number {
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
    public static distanceManhattan(a: Vec4Like, b: Vec4Like): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.w - b.w);
    }

    /**
     * 두 벡터의 택시캡 거리를 반환합니다.
     * @param a 택시캡 거리를 구할 벡터
     * @param b 택시캡 거리를 구할 벡터
     * @returns 두 벡터의 택시캡 거리
     */
    public static distanceTaxicab(a: Vec4Like, b: Vec4Like): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.w - b.w);
    }

    public *[Symbol.iterator](): Generator<number, void, undefined> {
        yield* this.values;
    }

    public get [Symbol.toStringTag](): string {
        return this.constructor.name;
    }

    public [Symbol.toPrimitive](hint: "number" | "string" | "default") {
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
    public static get zero(): IntVec4 {
        return new IntVec4(0, 0, 0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    public static get one(): IntVec4 {
        return new IntVec4(1, 1, 1, 1);
    }

    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    public get lengthSquared(): number {
        return this.values[0] * this.values[0] + this.values[1] * this.values[1] + this.values[2] * this.values[2] + this.values[3] * this.values[3];
    }
    /**
     * @alias magnitude
     * @returns 벡터의 크기를 반환합니다.
     */
    public get length(): number {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @alias magnitude
     * @param value 벡터의 크기
     */
    public set length(value: number) {
        const currentLength = this.length;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.x *= scale;
        this.y *= scale;
        this.z *= scale;
        this.w *= scale;
    }
    /**
     * @alias length
     * @returns 벡터의 크기를 반환합니다.
     */
    public get magnitude(): number {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }
    /**
     * @alias length
     * @param value 벡터의 크기
     */
    public set magnitude(value: number) {
        const currentLength = this.magnitude;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.x *= scale;
        this.y *= scale;
        this.z *= scale;
        this.w *= scale;
    }

    /**
     * @alias taxicabLength
     * @returns 벡터의 맨해튼 거리를 반환합니다.
     */
    public get manhattanLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) + Math.abs(this.values[3]);
    }
    /**
     * @alias manhattanLength
     * @returns 벡터의 택시캡 거리를 반환합니다.
     */
    public get taxicabLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]) + Math.abs(this.values[3]);
    }

    /**
     * @returns 벡터를 복사한 새로운 Vec4 객체를 반환합니다.
     */
    public get clone(): IntVec4 {
        return new IntVec4(this.values[0], this.values[1], this.values[2], this.values[3]);
    }

    /**
     * @returns 벡터를 정규화한 새로운 Vec4 객체를 반환합니다.
     */
    public get normalized(): IntVec4 {
        const length = this.length;
        if (length === 0) return IntVec4.zero;
        return new IntVec4(this.values[0] / length, this.values[1] / length, this.values[2] / length, this.values[3] / length);
    }

    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    public get x(): number {
        return this.values[0];
    }
    /**
     * @param value 벡터의 x값
     */
    public set x(value: number) {
        this.values[0] = Math.floor(value);
    }
    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    public get [0](): number {
        return this.values[0];
    }
    /**
     * @param value 벡터의 x값
     */
    public set [0](value: number) {
        this.values[0] = Math.floor(value);
    }

    /**
     * @returns 벡터의 y값을 반환합니다.
    */
    public get y(): number {
        return this.values[1];
    }
    /**
     * @param value 벡터의 y값
    */
    public set y(value: number) {
        this.values[1] = Math.floor(value);
    }
    /**
     * @returns 벡터의 y값을 반환합니다.
    */
    public get [1](): number {
        return this.values[1];
    }
    /**
     * @param value 벡터의 y값
    */
    public set [1](value: number) {
        this.values[1] = Math.floor(value);
    }

    /**
     * @returns 벡터의 z값을 반환합니다.
    */
    public get z(): number {
        return this.values[2];
    }
    /**
     * @param value 벡터의 z값
    */
    public set z(value: number) {
        this.values[2] = Math.floor(value);
    }
    /**
     * @returns 벡터의 z값을 반환합니다.
    */
    public get [2](): number {
        return this.values[2];
    }
    /**
     * @param value 벡터의 z값
    */
    public set [2](value: number) {
        this.values[2] = Math.floor(value);
    }
    
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    public get w(): number {
        return this.values[3];
    }
    /**
     * @param value 벡터의 w값
    */
    public set w(value: number) {
        this.values[3] = Math.floor(value);
    }
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    public get [3](): number {
        return this.values[3];
    }
    /**
     * @param value 벡터의 w값
    */
    public set [3](value: number) {
        this.values[3] = Math.floor(value);
    }

    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public add(vec: VecLike): IntVec4 {
        this.x += vec.x;
        this.y += vec.y;
        this.z += vec.z ?? 0;
        this.w += vec.w ?? 0;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addScalar(scalar: number): IntVec4 {
        this.x += scalar;
        this.y += scalar;
        this.z += scalar;
        this.w += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addArray(arr: VecArray): IntVec4 {
        this.x += arr[0];
        this.y += arr[1];
        this.z += arr[2] ?? 0;
        this.w += arr[3] ?? 0;
        return this;
    }

    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public sub(vec: VecLike): IntVec4 {
        this.x -= vec.x;
        this.y -= vec.y;
        this.z -= vec.z ?? 0;
        this.w -= vec.w ?? 0;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subScalar(scalar: number): IntVec4 {
        this.x -= scalar;
        this.y -= scalar;
        this.z -= scalar;
        this.w -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subArray(arr: VecArray): IntVec4 {
        this.x -= arr[0];
        this.y -= arr[1];
        this.z -= arr[2] ?? 0;
        this.w -= arr[3] ?? 0;
        return this;
    }

    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mul(vec: VecLike): IntVec4 {
        this.x *= vec.x;
        this.y *= vec.y;
        this.z *= vec.z ?? 1;
        this.w *= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulScalar(scalar: number): IntVec4 {
        this.x *= scalar;
        this.y *= scalar;
        this.z *= scalar;
        this.w *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulArray(arr: VecArray): IntVec4 {
        this.x *= arr[0];
        this.y *= arr[1];
        this.z *= arr[2] ?? 1;
        this.w *= arr[3] ?? 1;
        return this;
    }

    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public div(vec: VecLike): IntVec4 {
        this.x /= vec.x;
        this.y /= vec.y;
        this.z /= vec.z ?? 1;
        this.w /= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divScalar(scalar: number): IntVec4 {
        this.x /= scalar;
        this.y /= scalar;
        this.z /= scalar;
        this.w /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divArray(arr: VecArray): IntVec4 {
        this.x /= arr[0];
        this.y /= arr[1];
        this.z /= arr[2] ?? 1;
        this.w /= arr[3] ?? 1;
        return this;
    }

    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    public mod(vec: VecLike): IntVec4 {
        this.x %= vec.x;
        this.y %= vec.y;
        this.z %= vec.z ?? 1;
        this.w %= vec.w ?? 1;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    public modScalar(scalar: number): IntVec4 {
        this.x %= scalar;
        this.y %= scalar;
        this.z %= scalar;
        this.w %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    public modArray(arr: VecArray): IntVec4 {
        this.x %= arr[0];
        this.y %= arr[1];
        this.z %= arr[2] ?? 1;
        this.w %= arr[3] ?? 1;
        return this;
    }

    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    public dot(vec: VecLike): number {
        return this.values[0] * vec.x + this.values[1] * vec.y + this.values[2] * (vec.z ?? 0) + this.values[3] * (vec.w ?? 0);
    }
    
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    public abs(): IntVec4 {
        this.x = Math.abs(this.values[0]);
        this.y = Math.abs(this.values[1]);
        this.z = Math.abs(this.values[2]);
        this.w = Math.abs(this.values[3]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    public do(func: (value: number) => number): IntVec4 {
        this.x = func(this.values[0]);
        this.y = func(this.values[1]);
        this.z = func(this.values[2]);
        this.w = func(this.values[3]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    public min(vec: Vec4Like): IntVec4 {
        this.x = Math.min(this.values[0], vec.x);
        this.y = Math.min(this.values[1], vec.y);
        this.z = Math.min(this.values[2], vec.z);
        this.w = Math.min(this.values[3], vec.w);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    public minScalar(scalar: number): IntVec4 {
        this.x = Math.min(this.values[0], scalar);
        this.y = Math.min(this.values[1], scalar);
        this.z = Math.min(this.values[2], scalar);
        this.w = Math.min(this.values[3], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    public minArr(arr: Vec4Array): IntVec4 {
        this.x = Math.min(this.values[0], arr[0]);
        this.y = Math.min(this.values[1], arr[1]);
        this.z = Math.min(this.values[2], arr[2]);
        this.w = Math.min(this.values[3], arr[3]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    public max(vec: Vec4Like): IntVec4 {
        this.x = Math.max(this.values[0], vec.x);
        this.y = Math.max(this.values[1], vec.y);
        this.z = Math.max(this.values[2], vec.z);
        this.w = Math.max(this.values[3], vec.w);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    public maxScalar(scalar: number): IntVec4 {
        this.x = Math.max(this.values[0], scalar);
        this.y = Math.max(this.values[1], scalar);
        this.z = Math.max(this.values[2], scalar);
        this.w = Math.max(this.values[3], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    public maxArr(arr: Vec4Array): IntVec4 {
        this.x = Math.max(this.values[0], arr[0]);
        this.y = Math.max(this.values[1], arr[1]);
        this.z = Math.max(this.values[2], arr[2]);
        this.w = Math.max(this.values[3], arr[3]);
        return this;
    }

    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    public clamp(min: Vec4Like, max: Vec4Like): IntVec4 {
        this.x = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.y = Math.max(min.y, Math.min(max.y, this.values[1]));
        this.z = Math.max(min.z, Math.min(max.z, this.values[2]));
        this.w = Math.max(min.w, Math.min(max.w, this.values[3]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampScalar(min: number, max: number): IntVec4 {
        this.x = Math.max(min, Math.min(max, this.values[0]));
        this.y = Math.max(min, Math.min(max, this.values[1]));
        this.z = Math.max(min, Math.min(max, this.values[2]));
        this.w = Math.max(min, Math.min(max, this.values[3]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampArr(min: Vec4Array, max: Vec4Array): IntVec4 {
        this.x = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.y = Math.max(min[1], Math.min(max[1], this.values[1]));
        this.z = Math.max(min[2], Math.min(max[2], this.values[2]));
        this.w = Math.max(min[3], Math.min(max[3], this.values[3]));
        return this;
    }

    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    public distanceSquared(vec: Vec4Like): number {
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
    public distance(vec: Vec4Like): number {
        return Math.hypot(this.values[0] - vec.x, this.values[1] - vec.y, this.values[2] - vec.z, this.values[3] - vec.w);
    }
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    public manhattanDistance(vec: Vec4Like): number {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z) + Math.abs(this.values[3] - vec.w);
    }
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    public taxicabDistance(vec: Vec4Like): number {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z) + Math.abs(this.values[3] - vec.w);
    }

    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    public normalize(): IntVec4 {
        const length = this.length;
        if (length === 0) return this;
        this.x /= length;
        this.y /= length;
        this.z /= length;
        this.w /= length;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    public negate(): IntVec4 {
        this.x = -this.values[0];
        this.y = -this.values[1];
        this.z = -this.values[2];
        this.w = -this.values[3];
        return this;
    }

    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    public lerp(vec: Vec4Like, t: number): IntVec4 {
        this.x += (vec.x - this.values[0]) * t;
        this.y += (vec.y - this.values[1]) * t;
        this.z += (vec.z - this.values[2]) * t;
        this.w += (vec.w - this.values[3]) * t;
        return this;
    }

    
    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link IntVec4.equalsApprox}를 사용합니다.
     */
    public equals(vec: Vec4Like): boolean {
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
    public equalsApprox(vec: Vec4Like, epsilon: number = 1e-6): boolean {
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
    public toString(): string {
        return `(${this.values[0]}, ${this.values[1]}, ${this.values[2]}, ${this.values[3]})`;
    }

    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    public toObject(): Vec4Like {
        return { x: this.values[0], y: this.values[1], z: this.values[2], w: this.values[3] };
    }

    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    public toArray(): Vec4Array {
        return [this.values[0], this.values[1], this.values[2], this.values[3]];
    }

    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    public toJSON(): Vec4Like {
        return { x: this.values[0], y: this.values[1], z: this.values[2], w: this.values[3] };
    }
}