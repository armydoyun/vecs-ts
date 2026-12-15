import type { Vec2Array, VecLike, Vec2Like, VecArray } from "./vec.js";

export default class Vec2 {
    private readonly values = new Float64Array(2);

    public constructor(x: number, y: number) {
        this.values[0] = x;
        this.values[1] = y;
    }

    public static from(vec: VecLike): Vec2 {
        return new Vec2(vec.x, vec.y);
    }

    public static fromScalar(scalar: number): Vec2 {
        return new Vec2(scalar, scalar);
    }

    public static fromArray(arr: VecArray): Vec2 {
        return new Vec2(arr[0], arr[1]);
    }

    public static fromString(str: string): Vec2 {
        const [x, y] = str.slice(1, -1).split(", ").map(parseFloat);
        return new Vec2(x, y);
    }

    /**
     * 두 벡터를 더한 새로운 Vec2 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec2 객체
     */
    public static add(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(a.x + b.x, a.y + b.y);
    }
    
    /**
     * 두 벡터를 뺀 새로운 Vec2 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec2 객체
     */
    public static sub(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(a.x - b.x, a.y - b.y);
    }

    /**
     * 두 벡터를 곱한 새로운 Vec2 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec2 객체
     */
    public static mul(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(a.x * b.x, a.y * b.y);
    }

    /**
     * 두 벡터를 나눈 새로운 Vec2 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터를 나눈 새로운 Vec2 객체
     */
    public static div(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(a.x / b.x, a.y / b.y);
    }

    /**
     * 두 벡터를 나눈 나머지를 구한 새로운 Vec2 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec2 객체
     */
    public static mod(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(a.x % b.x, a.y % b.y);
    }

    /**
     * 두 벡터의 내적을 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적
     */
    public static dot(a: VecLike, b: VecLike): number {
        return a.x * b.x + a.y * b.y;
    }

    /**
     * 두 벡터의 외적을 반환합니다.
     * @param a 외적할 벡터
     * @param b 외적할 벡터
     * @returns 두 벡터의 외적
     */
    public static cross(a: VecLike, b: VecLike): number {
        return a.x * b.y - a.y * b.x;
    }

    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec2 객체
     */
    public static min(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(Math.min(a.x, b.x), Math.min(a.y, b.y));
    }
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec2 객체
     */
    public static max(a: VecLike, b: VecLike): Vec2 {
        return new Vec2(Math.max(a.x, b.x), Math.max(a.y, b.y));
    }

    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec2 객체
     */
    public static average(a: VecLike, b: VecLike): Vec2 {
        return new Vec2((a.x + b.x) / 2, (a.y + b.y) / 2);
    }

    /**
     * 두 벡터를 선형 보간한 새로운 Vec2 객체를 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 두 벡터를 선형 보간한 새로운 Vec2 객체
     */
    public static lerp(a: VecLike, b: VecLike, t: number): Vec2 {
        return new Vec2(
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t
        );
    }

    /**
     * 두 벡터의 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 거리
     */
    public static distance(a: VecLike, b: VecLike): number {
        return Math.hypot(a.x - b.x, a.y - b.y);
    }

    /**
     * 두 벡터의 거리의 제곱을 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 거리의 제곱
     */
    public static distanceSquared(a: VecLike, b: VecLike): number {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        return dx * dx + dy * dy;
    }

    /**
     * 두 벡터의 맨해튼 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 맨해튼 거리
     */
    public static manhattanDistance(a: VecLike, b: VecLike): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    /**
     * 두 벡터의 택시캡 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 택시캡 거리
     */
    public static taxicabDistance(a: VecLike, b: VecLike): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    /**
     * 벡터를 정규화한 새로운 Vec2 객체를 반환합니다.
     * @param vec 정규화할 벡터
     * @returns 정규화된 Vec2 객체
     */
    public static normalize(vec: Vec2Like): Vec2 {
        const length = Math.hypot(vec.x, vec.y);
        if (length === 0) return Vec2.zero;
        return new Vec2(vec.x / length, vec.y / length);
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
    public static get zero(): Vec2 {
        return new Vec2(0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    public static get one(): Vec2 {
        return new Vec2(1, 1);
    }
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    public static get right(): Vec2 {
        return new Vec2(1, 0);
    }
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    public static get left(): Vec2 {
        return new Vec2(-1, 0);
    }
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    public static get up(): Vec2 {
        return new Vec2(0, 1);
    }
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    public static get down(): Vec2 {
        return new Vec2(0, -1);
    }

    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    public get lengthSquared(): number {
        return (
            this.values[0] * this.values[0] + this.values[1] * this.values[1]
        );
    }
    /**
     * @alias magnitude
     * @returns 벡터의 크기를 반환합니다.
     */
    public get length(): number {
        return Math.hypot(this.values[0], this.values[1]);
    }
    /**
     * @alias magnitude
     * @param value 벡터의 크기
     * @example
     * const vec = new Vec2(3, 4);
     * vec.length = 10;
     *
     * console.log(vec.toString()); // (6, 8)
     */
    public set length(value: number) {
        const currentLength = this.length;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
    }
    /**
     * @alias length
     * @returns 벡터의 크기를 반환합니다.
     */
    public get magnitude(): number {
        return Math.hypot(this.values[0], this.values[1]);
    }
    /**
     * @alias length
     * @param value 벡터의 크기
     * @example
     * const vec = new Vec2(3, 4);
     * vec.magnitude = 10;
     *
     * console.log(vec.toString()); // (6, 8)
     */
    public set magnitude(value: number) {
        const currentLength = this.magnitude;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
    }

    /**
     * @alias taxicabLength
     * @returns 벡터의 맨해튼 거리를 반환합니다.
     */
    public get manhattanLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]);
    }
    /**
     * @alias manhattanLength
     * @returns 벡터의 택시캡 거리를 반환합니다.
     */
    public get taxicabLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]);
    }

    /**
     * @returns 벡터를 복사한 새로운 Vec2 객체를 반환합니다.
     */
    public get clone(): Vec2 {
        return new Vec2(this.values[0], this.values[1]);
    }

    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec2 객체를 반환합니다.
     */
    public fracted(): Vec2 {
        return new Vec2(
            this.values[0] - Math.floor(this.values[0]),
            this.values[1] - Math.floor(this.values[1])
        );
    }

    /**
     * @returns 벡터를 정규화한 새로운 Vec2 객체를 반환합니다.
     */
    public get normalized(): Vec2 {
        const length = this.length;
        if (length === 0) return Vec2.zero;
        return new Vec2(this.values[0] / length, this.values[1] / length);
    }

    /**
     * @returns 벡터를 수직으로 회전한 새로운 Vec2 객체를 반환합니다.
     */
    public get perpendicular(): Vec2 {
        return new Vec2(-this.values[1], this.values[0]);
    }

    /**
     * @returns 벡터의 각도를 반환합니다.
     */
    public get angle(): number {
        return Math.atan2(this.values[1], this.values[0]);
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
        this.values[0] = value;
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
        this.values[0] = value;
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
        this.values[1] = value;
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
        this.values[1] = value;
    }

    /**
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    public get xy(): Vec2 {
        return new Vec2(this.values[0], this.values[1]);
    }
    /**
     * @param vec x와 y값을 가진 벡터
     * @example
     * const vec = new Vec2(1, 2);
     * vec.xy = { x: 3, y: 4 };
     *
     * console.log(vec.toString()); // (3, 4)
     */
    public set xy(vec: VecLike) {
        const { x, y } = vec;
        this.values[0] = x;
        this.values[1] = y;
    }

    /**
     * @returns 기존 벡터의 y와 x값을 가진 Vec2 객체를 반환합니다.
     */
    public get yx(): Vec2 {
        return new Vec2(this.values[1], this.values[0]);
    }
    /**
     * @param vec y와 x값을 가진 벡터
     * @example
     * const vec = new Vec2(1, 2);
     * vec.yx = { x: 3, y: 4 };
     *
     * console.log(vec.toString()); // (4, 3)
     */
    public set yx(vec: VecLike) {
        const { y, x } = vec;
        this.values[0] = y;
        this.values[1] = x;
    }

    /**
     * @returns 원본 벡터의 요소를 설정한 후 반환합니다.
     * @param x x값
     * @param y y값
     * @example
     * const vec = new Vec2(1, 2);
     * vec.set(3, 4);
     *
     * console.log(vec.toString()); // (3, 4)
     */
    public set(x: number, y: number): Vec2 {
        this.values[0] = x;
        this.values[1] = y;
        return this;
    }

    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public add(vec: VecLike): Vec2 {
        this.values[0] += vec.x;
        this.values[1] += vec.y;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addScalar(scalar: number): Vec2 {
        this.values[0] += scalar;
        this.values[1] += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addArray(arr: VecArray): Vec2 {
        this.values[0] += arr[0];
        this.values[1] += arr[1];
        return this;
    }

    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public sub(vec: VecLike): Vec2 {
        this.values[0] -= vec.x;
        this.values[1] -= vec.y;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subScalar(scalar: number): Vec2 {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subArray(arr: VecArray): Vec2 {
        this.values[0] -= arr[0];
        this.values[1] -= arr[1];
        return this;
    }

    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mul(vec: VecLike): Vec2 {
        this.values[0] *= vec.x;
        this.values[1] *= vec.y;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulScalar(scalar: number): Vec2 {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulArray(arr: VecArray): Vec2 {
        this.values[0] *= arr[0];
        this.values[1] *= arr[1];
        return this;
    }

    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public div(vec: VecLike): Vec2 {
        this.values[0] /= vec.x;
        this.values[1] /= vec.y;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public divScalar(scalar: number): Vec2 {
        this.values[0] /= scalar;
        this.values[1] /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public divArray(arr: VecArray): Vec2 {
        this.values[0] /= arr[0];
        this.values[1] /= arr[1];
        return this;
    }



    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    public mod(vec: VecLike): Vec2 {
        this.values[0] %= vec.x;
        this.values[1] %= vec.y;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    public modScalar(scalar: number): Vec2 {
        this.values[0] %= scalar;
        this.values[1] %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    public modArray(arr: VecArray): Vec2 {
        this.values[0] %= arr[0];
        this.values[1] %= arr[1];
        return this;
    }

    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    public scale(scalar: number): Vec2 {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        return this;
    }

    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    public dot(vec: VecLike): number {
        return this.values[0] * vec.x + this.values[1] * vec.y;
    }

    /**
     * @param vec 외적할 벡터
     * @returns 두 벡터의 외적을 반환합니다.
     */
    public cross(vec: VecLike): number {
        return this.values[0] * vec.y - this.values[1] * vec.x;
    }

    /**
     * @param radians 회전할 각도
     * @returns 원본 벡터를 회전한 후 반환합니다.
     */
    public rotate(radians: number): Vec2 {
        const x = this.values[0];
        const y = this.values[1];
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.values[0] = x * cos - y * sin;
        this.values[1] = x * sin + y * cos;
        return this;
    }

    /**
     * @param center 중심점
     * @param radians 회전할 각도
     * @returns 원본 벡터를 중심점을 기준으로 회전한 후 반환합니다.
     */
    public rotateAround(center: VecLike, radians: number): Vec2 {
        const x = this.values[0] - center.x;
        const y = this.values[1] - center.y;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.values[0] = x * cos - y * sin + center.x;
        this.values[1] = x * sin + y * cos + center.y;
        return this;
    }

    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.round(2);
     *
     * console.log(vec.toString()); // (3.14, 2.72)
     */
    public round(digits: number = 0): Vec2 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.round(this.values[0] * pow) / pow;
        this.values[1] = Math.round(this.values[1] * pow) / pow;
        return this;
    }
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.floor(2);
     *
     * console.log(vec.toString()); // (3.14, 2.71)
     */
    public floor(digits: number = 0): Vec2 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.floor(this.values[0] * pow) / pow;
        this.values[1] = Math.floor(this.values[1] * pow) / pow;
        return this;
    }
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.ceil(2);
     *
     * console.log(vec.toString()); // (3.15, 2.72)
     */
    public ceil(digits: number = 0): Vec2 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.ceil(this.values[0] * pow) / pow;
        this.values[1] = Math.ceil(this.values[1] * pow) / pow;
        return this;
    }
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.trunc(2);
     *
     * console.log(vec.toString()); // (3.14, 2.71)
     */
    public trunc(digits: number = 0): Vec2 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.trunc(this.values[0] * pow) / pow;
        this.values[1] = Math.trunc(this.values[1] * pow) / pow;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    public abs(): Vec2 {
        this.values[0] = Math.abs(this.values[0]);
        this.values[1] = Math.abs(this.values[1]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    public do(func: (value: number) => number): Vec2 {
        this.values[0] = func(this.values[0]);
        this.values[1] = func(this.values[1]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    public min(vec: VecLike): Vec2 {
        this.values[0] = Math.min(this.values[0], vec.x);
        this.values[1] = Math.min(this.values[1], vec.y);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    public minScalar(scalar: number): Vec2 {
        this.values[0] = Math.min(this.values[0], scalar);
        this.values[1] = Math.min(this.values[1], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    public minArr(arr: VecArray): Vec2 {
        this.values[0] = Math.min(this.values[0], arr[0]);
        this.values[1] = Math.min(this.values[1], arr[1]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    public max(vec: VecLike): Vec2 {
        this.values[0] = Math.max(this.values[0], vec.x);
        this.values[1] = Math.max(this.values[1], vec.y);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    public maxScalar(scalar: number): Vec2 {
        this.values[0] = Math.max(this.values[0], scalar);
        this.values[1] = Math.max(this.values[1], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    public maxArr(arr: VecArray): Vec2 {
        this.values[0] = Math.max(this.values[0], arr[0]);
        this.values[1] = Math.max(this.values[1], arr[1]);
        return this;
    }

    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    public clamp(min: VecLike, max: VecLike): Vec2 {
        this.values[0] = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.values[1] = Math.max(min.y, Math.min(max.y, this.values[1]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampScalar(min: number, max: number): Vec2 {
        this.values[0] = Math.max(min, Math.min(max, this.values[0]));
        this.values[1] = Math.max(min, Math.min(max, this.values[1]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampArr(min: VecArray, max: VecArray): Vec2 {
        this.values[0] = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.values[1] = Math.max(min[1], Math.min(max[1], this.values[1]));
        return this;
    }

    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    public distanceSquared(vec: VecLike): number {
        const dx = this.values[0] - vec.x;
        const dy = this.values[1] - vec.y;
        return dx * dx + dy * dy;
    }
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    public distance(vec: VecLike): number {
        return Math.hypot(this.values[0] - vec.x, this.values[1] - vec.y);
    }
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    public manhattanDistance(vec: VecLike): number {
        return (
            Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y)
        );
    }
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    public taxicabDistance(vec: VecLike): number {
        return (
            Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y)
        );
    }

    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y만 사용합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    public angleTo(vec: VecLike): number {
        let ax = this.values[0];
        let ay = this.values[1];
        let bx = vec.x;
        let by = vec.y;
        const scaleA = Math.max(Math.abs(ax), Math.abs(ay));
        const scaleB = Math.max(Math.abs(bx), Math.abs(by));
        if (!(scaleA < Infinity) || !(scaleB < Infinity)) return NaN;
        if (scaleA === 0 || scaleB === 0) return 0;
        ax /= scaleA;
        ay /= scaleA;
        bx /= scaleB;
        by /= scaleB;
        return Math.atan2(Math.abs(ax * by - ay * bx), ax * bx + ay * by);
    }

    /**
     * @param vec 벡터
     * @returns 원본 벡터를 벡터에 투영한 후 반환합니다.
     */
    public project(vec: VecLike): Vec2 {
        const { x, y } = vec;
        const dot = this.values[0] * x + this.values[1] * y;
        const lengthSquared = x * x + y * y;
        if (lengthSquared === 0) {
            this.values[0] = 0;
            this.values[1] = 0;
            return this;
        }
        const scale = dot / lengthSquared;
        this.values[0] = x * scale;
        this.values[1] = y * scale;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14, -2.71);
     * vec.fract();
     * console.log(vec.toString()); // (0.14, 0.29)
     */
    public fract(): Vec2 {
        this.values[0] = this.values[0] - Math.floor(this.values[0]);
        this.values[1] = this.values[1] - Math.floor(this.values[1]);
        return this;
    }

    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    public normalize(): Vec2 {
        const length = this.length;
        if (length === 0) return this;
        this.values[0] /= length;
        this.values[1] /= length;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    public negate(): Vec2 {
        this.values[0] = -this.values[0];
        this.values[1] = -this.values[1];
        return this;
    }

    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    public lerp(vec: Vec2Like, t: number): Vec2 {
        this.values[0] += (vec.x - this.values[0]) * t;
        this.values[1] += (vec.y - this.values[1]) * t;
        return this;
    }

    /**
     * @param normal 법선 벡터
     * @returns 원본 벡터를 법선 벡터에 대해 반사한 후 반환합니다.
     */
    public reflect(normal: VecLike): Vec2 {
        const { x, y } = normal;
        const dot = this.values[0] * x + this.values[1] * y;
        this.values[0] -= 2 * dot * x;
        this.values[1] -= 2 * dot * y;
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec2.equalsApprox}를 사용합니다.
     */
    public equals(vec: Vec2Like): boolean {
        return this.values[0] === vec.x &&
            this.values[1] === vec.y;
    }

    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    public equalsApprox(vec: Vec2Like, epsilon: number = 1e-6): boolean {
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
        return true;
    }

    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    public toString(fractionDigits: number = 2): string {
        return `(${this.values[0].toFixed(fractionDigits)}, ${this.values[1].toFixed(fractionDigits)})`;
    }

    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    public toObject(): Vec2Like {
        return { x: this.values[0], y: this.values[1] };
    }

    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    public toArray(): Vec2Array {
        return [this.values[0], this.values[1]];
    }

    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    public toJSON(): Vec2Like {
        return { x: this.values[0], y: this.values[1] };
    }
}
