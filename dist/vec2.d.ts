import type { Vec2Array, VecLike, Vec2Like, VecArray } from "./vec.js";
export default class Vec2 {
    private readonly values;
    constructor(x: number, y: number);
    static from(vec: VecLike): Vec2;
    static fromScalar(scalar: number): Vec2;
    static fromArray(arr: VecArray): Vec2;
    static fromString(str: string): Vec2;
    /**
     * 두 벡터를 더한 새로운 Vec2 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec2 객체
     */
    static add(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터를 뺀 새로운 Vec2 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec2 객체
     */
    static sub(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터를 곱한 새로운 Vec2 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec2 객체
     */
    static mul(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터를 나눈 새로운 Vec2 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터를 나눈 새로운 Vec2 객체
     */
    static div(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터를 나눈 나머지를 구한 새로운 Vec2 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나누는 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec2 객체
     */
    static mod(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터의 내적을 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적
     */
    static dot(a: VecLike, b: VecLike): number;
    /**
     * 두 벡터의 외적을 반환합니다.
     * @param a 외적할 벡터
     * @param b 외적할 벡터
     * @returns 두 벡터의 외적
     */
    static cross(a: VecLike, b: VecLike): number;
    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec2 객체
     */
    static min(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec2 객체
     */
    static max(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec2 객체
     */
    static average(a: VecLike, b: VecLike): Vec2;
    /**
     * 두 벡터를 선형 보간한 새로운 Vec2 객체를 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 두 벡터를 선형 보간한 새로운 Vec2 객체
     */
    static lerp(a: VecLike, b: VecLike, t: number): Vec2;
    /**
     * 두 벡터의 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 거리
     */
    static distance(a: VecLike, b: VecLike): number;
    /**
     * 두 벡터의 거리의 제곱을 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 거리의 제곱
     */
    static distanceSquared(a: VecLike, b: VecLike): number;
    /**
     * 두 벡터의 맨해튼 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 맨해튼 거리
     */
    static manhattanDistance(a: VecLike, b: VecLike): number;
    /**
     * 두 벡터의 택시캡 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터의 택시캡 거리
     */
    static taxicabDistance(a: VecLike, b: VecLike): number;
    /**
     * 벡터를 정규화한 새로운 Vec2 객체를 반환합니다.
     * @param vec 정규화할 벡터
     * @returns 정규화된 Vec2 객체
     */
    static normalize(vec: Vec2Like): Vec2;
    [Symbol.iterator](): Generator<number, void, undefined>;
    get [Symbol.toStringTag](): string;
    [Symbol.toPrimitive](hint: "number" | "string" | "default"): string | number;
    /**
     * @returns 영벡터를 반환합니다.
     */
    static get zero(): Vec2;
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    static get one(): Vec2;
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    static get right(): Vec2;
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    static get left(): Vec2;
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    static get up(): Vec2;
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    static get down(): Vec2;
    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    get lengthSquared(): number;
    /**
     * @alias magnitude
     * @returns 벡터의 크기를 반환합니다.
     */
    get length(): number;
    /**
     * @alias magnitude
     * @param value 벡터의 크기
     * @example
     * const vec = new Vec2(3, 4);
     * vec.length = 10;
     *
     * console.log(vec.toString()); // (6, 8)
     */
    set length(value: number);
    /**
     * @alias length
     * @returns 벡터의 크기를 반환합니다.
     */
    get magnitude(): number;
    /**
     * @alias length
     * @param value 벡터의 크기
     * @example
     * const vec = new Vec2(3, 4);
     * vec.magnitude = 10;
     *
     * console.log(vec.toString()); // (6, 8)
     */
    set magnitude(value: number);
    /**
     * @alias taxicabLength
     * @returns 벡터의 맨해튼 거리를 반환합니다.
     */
    get manhattanLength(): number;
    /**
     * @alias manhattanLength
     * @returns 벡터의 택시캡 거리를 반환합니다.
     */
    get taxicabLength(): number;
    /**
     * @returns 벡터를 복사한 새로운 Vec2 객체를 반환합니다.
     */
    get clone(): Vec2;
    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec2 객체를 반환합니다.
     */
    fracted(): Vec2;
    /**
     * @returns 벡터를 정규화한 새로운 Vec2 객체를 반환합니다.
     */
    get normalized(): Vec2;
    /**
     * @returns 벡터를 수직으로 회전한 새로운 Vec2 객체를 반환합니다.
     */
    get perpendicular(): Vec2;
    /**
     * @returns 벡터의 각도를 반환합니다.
     */
    get angle(): number;
    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    get x(): number;
    /**
     * @param value 벡터의 x값
     */
    set x(value: number);
    /**
     * @returns 벡터의 x값을 반환합니다.
     */
    get [0](): number;
    /**
     * @param value 벡터의 x값
     */
    set [0](value: number);
    /**
     * @returns 벡터의 y값을 반환합니다.
     */
    get y(): number;
    /**
     * @param value 벡터의 y값
     */
    set y(value: number);
    /**
     * @returns 벡터의 y값을 반환합니다.
     */
    get [1](): number;
    /**
     * @param value 벡터의 y값
     */
    set [1](value: number);
    /**
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    get xy(): Vec2;
    /**
     * @param vec x와 y값을 가진 벡터
     * @example
     * const vec = new Vec2(1, 2);
     * vec.xy = { x: 3, y: 4 };
     *
     * console.log(vec.toString()); // (3, 4)
     */
    set xy(vec: VecLike);
    /**
     * @returns 기존 벡터의 y와 x값을 가진 Vec2 객체를 반환합니다.
     */
    get yx(): Vec2;
    /**
     * @param vec y와 x값을 가진 벡터
     * @example
     * const vec = new Vec2(1, 2);
     * vec.yx = { x: 3, y: 4 };
     *
     * console.log(vec.toString()); // (4, 3)
     */
    set yx(vec: VecLike);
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
    set(x: number, y: number): Vec2;
    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    add(vec: VecLike): Vec2;
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addScalar(scalar: number): Vec2;
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addArray(arr: VecArray): Vec2;
    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    sub(vec: VecLike): Vec2;
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subScalar(scalar: number): Vec2;
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subArray(arr: VecArray): Vec2;
    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mul(vec: VecLike): Vec2;
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulScalar(scalar: number): Vec2;
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulArray(arr: VecArray): Vec2;
    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    div(vec: VecLike): Vec2;
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    divScalar(scalar: number): Vec2;
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터에서 값을 나눈 후 반환합니다.
     */
    divArray(arr: VecArray): Vec2;
    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    mod(vec: VecLike): Vec2;
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    modScalar(scalar: number): Vec2;
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    modArray(arr: VecArray): Vec2;
    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    scale(scalar: number): Vec2;
    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    dot(vec: VecLike): number;
    /**
     * @param vec 외적할 벡터
     * @returns 두 벡터의 외적을 반환합니다.
     */
    cross(vec: VecLike): number;
    /**
     * @param radians 회전할 각도
     * @returns 원본 벡터를 회전한 후 반환합니다.
     */
    rotate(radians: number): Vec2;
    /**
     * @param center 중심점
     * @param radians 회전할 각도
     * @returns 원본 벡터를 중심점을 기준으로 회전한 후 반환합니다.
     */
    rotateAround(center: VecLike, radians: number): Vec2;
    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.round(2);
     *
     * console.log(vec.toString()); // (3.14, 2.72)
     */
    round(digits?: number): Vec2;
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.floor(2);
     *
     * console.log(vec.toString()); // (3.14, 2.71)
     */
    floor(digits?: number): Vec2;
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.ceil(2);
     *
     * console.log(vec.toString()); // (3.15, 2.72)
     */
    ceil(digits?: number): Vec2;
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14159, 2.71828);
     * vec.trunc(2);
     *
     * console.log(vec.toString()); // (3.14, 2.71)
     */
    trunc(digits?: number): Vec2;
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    abs(): Vec2;
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    do(func: (value: number) => number): Vec2;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    min(vec: VecLike): Vec2;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    minScalar(scalar: number): Vec2;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    minArr(arr: VecArray): Vec2;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    max(vec: VecLike): Vec2;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    maxScalar(scalar: number): Vec2;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    maxArr(arr: VecArray): Vec2;
    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    clamp(min: VecLike, max: VecLike): Vec2;
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    clampScalar(min: number, max: number): Vec2;
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    clampArr(min: VecArray, max: VecArray): Vec2;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    distanceSquared(vec: VecLike): number;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    distance(vec: VecLike): number;
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    manhattanDistance(vec: VecLike): number;
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    taxicabDistance(vec: VecLike): number;
    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y만 사용합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    angleTo(vec: VecLike): number;
    /**
     * @param vec 벡터
     * @returns 원본 벡터를 벡터에 투영한 후 반환합니다.
     */
    project(vec: VecLike): Vec2;
    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     * @example
     * const vec = new Vec2(3.14, -2.71);
     * vec.fract();
     * console.log(vec.toString()); // (0.14, 0.29)
     */
    fract(): Vec2;
    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    normalize(): Vec2;
    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    negate(): Vec2;
    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    lerp(vec: Vec2Like, t: number): Vec2;
    /**
     * @param normal 법선 벡터
     * @returns 원본 벡터를 법선 벡터에 대해 반사한 후 반환합니다.
     */
    reflect(normal: VecLike): Vec2;
    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec2.equalsApprox}를 사용합니다.
     */
    equals(vec: Vec2Like): boolean;
    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    equalsApprox(vec: Vec2Like, epsilon?: number): boolean;
    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    toString(fractionDigits?: number): string;
    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    toObject(): Vec2Like;
    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    toArray(): Vec2Array;
    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    toJSON(): Vec2Like;
}
