import type { Vec2Array, VecLike, Vec2Like, VecArray } from "./vec.js";

export default class IntVec2 {
    private readonly values = new Int32Array(2);

    public constructor(x: number, y: number) {
        this.x = Math.floor(x);
        this.y = Math.floor(y);
    }

    public static from(vec: VecLike): IntVec2 {
        return new IntVec2(Math.floor(vec.x), Math.floor(vec.y));
    }

    public static fromScalar(scalar: number): IntVec2 {
        const floor = Math.floor(scalar);
        return new IntVec2(floor, floor);
    }

    public static fromArray(arr: VecArray): IntVec2 {
        return new IntVec2(Math.floor(arr[0]), Math.floor(arr[1]));
    }

    public static fromString(str: string): IntVec2 {
        const [ x, y ] = str.slice(1, -1).split(", ").map(parseFloat);
        return new IntVec2(Math.floor(x), Math.floor(y));
    }

    
    /**
     * 두 벡터를 더한 새로운 Vec2 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec2 객체
     */
    public static add(a: VecLike, b: VecLike): IntVec2 {
        return new IntVec2(a.x + b.x, a.y + b.y);
    }
    
    /**
     * 두 벡터를 뺀 새로운 Vec2 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec2 객체
     */
    public static sub(a: VecLike, b: VecLike): IntVec2 {
        return new IntVec2(a.x - b.x, a.y - b.y);
    }

    /**
     * 두 벡터를 곱한 새로운 Vec2 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec2 객체
     */
    public static mul(a: VecLike, b: VecLike): IntVec2 {
        return new IntVec2(a.x * b.x, a.y * b.y);
    }

    /**
     * 두 벡터를 나눈 새로운 Vec2 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터를 나눈 새로운 Vec2 객체
     */
    public static div(a: VecLike, b: VecLike): IntVec2 {
        return new IntVec2(a.x / b.x, a.y / b.y);
    }

    /**
     * 두 벡터를 나눈 나머지를 구한 새로운 Vec2 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec2 객체
     */
    public static mod(a: VecLike, b: VecLike): IntVec2 {
        return new IntVec2(a.x % b.x, a.y % b.y);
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
    public static get zero(): IntVec2 {
        return new IntVec2(0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    public static get one(): IntVec2 {
        return new IntVec2(1, 1);
    }
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    public static get right(): IntVec2 {
        return new IntVec2(1, 0);
    }
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    public static get left(): IntVec2 {
        return new IntVec2(-1, 0);
    }
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    public static get up(): IntVec2 {
        return new IntVec2(0, 1);
    }
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    public static get down(): IntVec2 {
        return new IntVec2(0, -1);
    }

    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    public get lengthSquared(): number {
        return this.values[0] * this.values[0] + this.values[1] * this.values[1];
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
     * const vec = new IntVec2(3, 4);
     * vec.length = 10;
     * 
     * console.log(vec.toString()); // (6, 8)
     */
    public set length(value: number) {
        const currentLength = this.length;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.x *= scale;
        this.y *= scale;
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
     * const vec = new IntVec2(3, 4);
     * vec.magnitude = 10;
     * 
     * console.log(vec.toString()); // (6, 8)
     */
    public set magnitude(value: number) {
        const currentLength = this.magnitude;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.x *= scale;
        this.y *= scale;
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
    public get clone(): IntVec2 {
        return new IntVec2(this.values[0], this.values[1]);
    }

    /**
     * @returns 벡터를 정규화한 새로운 Vec2 객체를 반환합니다.
     */
    public get normalized(): IntVec2 {
        const length = this.length;
        if (length === 0) return IntVec2.zero;
        return new IntVec2(this.values[0] / length, this.values[1] / length);
    }

    /**
     * @returns 벡터를 수직으로 회전한 새로운 Vec2 객체를 반환합니다.
     */
    public get perpendicular(): IntVec2 {
        return new IntVec2(-this.values[1], this.values[0]);
    }

    /**
     * @returns 벡터의 각도를 반환합니다.
     */
    public get angle(): number {
        return Math.atan2(this.y, this.x);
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
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public add(vec: VecLike): IntVec2 {
        this.x += vec.x;
        this.y += vec.y;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addScalar(scalar: number): IntVec2 {
        this.x += scalar;
        this.y += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addArray(arr: VecArray): IntVec2 {
        this.x += arr[0];
        this.y += arr[1];
        return this;
    }

    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public sub(vec: VecLike): IntVec2 {
        this.x -= vec.x;
        this.y -= vec.y;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subScalar(scalar: number): IntVec2 {
        this.x -= scalar;
        this.y -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subArray(arr: VecArray): IntVec2 {
        this.x -= arr[0];
        this.y -= arr[1];
        return this;
    }

    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mul(vec: VecLike): IntVec2 {
        this.x *= vec.x;
        this.y *= vec.y;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulScalar(scalar: number): IntVec2 {
        this.x *= scalar;
        this.y *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulArray(arr: VecArray): IntVec2 {
        this.x *= arr[0];
        this.y *= arr[1];
        return this;
    }

    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public div(vec: VecLike): IntVec2 {
        this.x /= vec.x;
        this.y /= vec.y;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public divScalar(scalar: number): IntVec2 {
        this.x /= scalar;
        this.y /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    public divArray(arr: VecArray): IntVec2 {
        this.x /= arr[0];
        this.y /= arr[1];
        return this;
    }

    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    public mod(vec: VecLike): IntVec2 {
        this.x %= vec.x;
        this.y %= vec.y;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    public modScalar(scalar: number): IntVec2 {
        this.x %= scalar;
        this.y %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    public modArray(arr: VecArray): IntVec2 {
        this.x %= arr[0];
        this.y %= arr[1];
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
    public rotate(radians: number): IntVec2 {
        const x = this.values[0];
        const y = this.values[1];
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.x = x * cos - y * sin;
        this.y = x * sin + y * cos;
        return this;
    }

    /**
     * @param center 중심점
     * @param radians 회전할 각도
     * @returns 원본 벡터를 중심점을 기준으로 회전한 후 반환합니다.
     */
    public rotateAround(center: VecLike, radians: number): IntVec2 {
        const x = this.values[0] - center.x;
        const y = this.values[1] - center.y;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.x = x * cos - y * sin + center.x;
        this.y = x * sin + y * cos + center.y;
        return this;
    }
    
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    public abs(): IntVec2 {
        this.x = Math.abs(this.values[0]);
        this.y = Math.abs(this.values[1]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    public do(func: (value: number) => number): IntVec2 {
        this.x = func(this.values[0]);
        this.y = func(this.values[1]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    public min(vec: VecLike): IntVec2 {
        this.x = Math.min(this.values[0], vec.x);
        this.y = Math.min(this.values[1], vec.y);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    public minScalar(scalar: number): IntVec2 {
        this.x = Math.min(this.values[0], scalar);
        this.y = Math.min(this.values[1], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    public minArr(arr: VecArray): IntVec2 {
        this.x = Math.min(this.values[0], arr[0]);
        this.y = Math.min(this.values[1], arr[1]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    public max(vec: VecLike): IntVec2 {
        this.x = Math.max(this.values[0], vec.x);
        this.y = Math.max(this.values[1], vec.y);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    public maxScalar(scalar: number): IntVec2 {
        this.x = Math.max(this.values[0], scalar);
        this.y = Math.max(this.values[1], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    public maxArr(arr: VecArray): IntVec2 {
        this.x = Math.max(this.values[0], arr[0]);
        this.y = Math.max(this.values[1], arr[1]);
        return this;
    }

    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    public clamp(min: VecLike, max: VecLike): IntVec2 {
        this.x = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.y = Math.max(min.y, Math.min(max.y, this.values[1]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampScalar(min: number, max: number): IntVec2 {
        this.x = Math.max(min, Math.min(max, this.values[0]));
        this.y = Math.max(min, Math.min(max, this.values[1]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampArr(min: VecArray, max: VecArray): IntVec2 {
        this.x = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.y = Math.max(min[1], Math.min(max[1], this.values[1]));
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
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y);
    }
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    public taxicabDistance(vec: VecLike): number {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y);
    }

    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    public normalize(): IntVec2 {
        const length = this.length;
        if (length === 0) return this;
        this.x /= length;
        this.y /= length;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    public negate(): IntVec2 {
        this.x = -this.values[0];
        this.y = -this.values[1];
        return this;
    }

    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    public lerp(vec: Vec2Like, t: number): IntVec2 {
        this.x += (vec.x - this.values[0]) * t;
        this.y += (vec.y - this.values[1]) * t;
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link IntVec2.equalsApprox}를 사용합니다.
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
    public toString(): string {
        return `(${this.values[0]}, ${this.values[1]})`;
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