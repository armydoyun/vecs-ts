import Vec2 from "./vec2.js";
import Vec3 from "./vec3.js";
import type { Vec3Like, Vec4Array, Vec4Like, VecArray, VecLike } from "./vec.js";
export default class Vec4 {
    private readonly values;
    constructor(x: number, y: number, z: number, w: number);
    static from(vec: VecLike): Vec4;
    static fromScalar(scalar: number): Vec4;
    static fromArray(arr: VecArray): Vec4;
    static fromString(str: string): Vec4;
    /**
     * 두 벡터를 더한 새로운 Vec4 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec4 객체
     */
    static add(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터를 뺀 새로운 Vec4 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec4 객체
     */
    static sub(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터를 곱한 새로운 Vec4 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec4 객체
     */
    static mul(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터를 나눈 새로운 Vec4 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec4 객체
     */
    static div(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터의 나머지를 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec4 객체
     */
    static mod(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터의 내적을 구한 새로운 Vec4 객체를 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적을 구한 새로운 Vec4 객체
     */
    static dot(a: Vec4Like, b: Vec4Like): number;
    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec4 객체
     */
    static min(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec4 객체
     */
    static max(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec4 객체
     */
    static average(a: Vec4Like, b: Vec4Like): Vec4;
    /**
     * 두 벡터의 선형 보간을 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 보간 계수 (0에서 1 사이)
     * @returns 두 벡터의 선형 보간을 가진 새로운 Vec4 객체
     */
    static lerp(a: Vec4Like, b: Vec4Like, t: number): Vec4;
    /**
     * 두 벡터의 거리를 반환합니다.
     * @param a 거리를 구할 벡터
     * @param b 거리를 구할 벡터
     * @returns 두 벡터의 거리
     */
    static distance(a: Vec4Like, b: Vec4Like): number;
    /**
     * 두 벡터의 거리의 제곱을 반환합니다.
     * @param a 거리의 제곱을 구할 벡터
     * @param b 거리의 제곱을 구할 벡터
     * @returns 두 벡터의 거리의 제곱
     */
    static distanceSquared(a: Vec4Like, b: Vec4Like): number;
    /**
     * 두 벡터의 맨해튼 거리를 반환합니다.
     * @param a 맨해튼 거리를 구할 벡터
     * @param b 맨해튼 거리를 구할 벡터
     * @returns 두 벡터의 맨해튼 거리
     */
    static distanceManhattan(a: Vec4Like, b: Vec4Like): number;
    /**
     * 두 벡터의 택시캡 거리를 반환합니다.
     * @param a 택시캡 거리를 구할 벡터
     * @param b 택시캡 거리를 구할 벡터
     * @returns 두 벡터의 택시캡 거리
     */
    static distanceTaxicab(a: Vec4Like, b: Vec4Like): number;
    [Symbol.iterator](): Generator<number, void, undefined>;
    get [Symbol.toStringTag](): string;
    [Symbol.toPrimitive](hint: "number" | "string" | "default"): string | number;
    /**
     * @returns 영벡터를 반환합니다.
     */
    static get zero(): Vec4;
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    static get one(): Vec4;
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
     * @returns 벡터를 복사한 새로운 Vec4 객체를 반환합니다.
     */
    get clone(): Vec4;
    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec4 객체를 반환합니다.
     */
    fracted(): Vec4;
    /**
     * @returns 벡터를 정규화한 새로운 Vec4 객체를 반환합니다.
     */
    get normalized(): Vec4;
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
     * @returns 벡터의 z값을 반환합니다.
    */
    get z(): number;
    /**
     * @param value 벡터의 z값
    */
    set z(value: number);
    /**
     * @returns 벡터의 z값을 반환합니다.
    */
    get [2](): number;
    /**
     * @param value 벡터의 z값
    */
    set [2](value: number);
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    get w(): number;
    /**
     * @param value 벡터의 w값
    */
    set w(value: number);
    /**
     * @returns 벡터의 w값을 반환합니다.
    */
    get [3](): number;
    /**
     * @param value 벡터의 w값
    */
    set [3](value: number);
    /**
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    get xy(): Vec2;
    /**
     * @param vec 벡터의 x와 y값을 가진 Vec2 객체
     * @returns 기존 벡터의 x와 y값을 설정합니다.
     */
    set xy(vec: VecLike);
    /**
     * @returns 기존 벡터의 y와 x값을 가진 Vec2 객체를 반환합니다.
     */
    get yx(): Vec2;
    /**
     * @param vec 벡터의 y와 x값을 가진 Vec2 객체
     * @returns 기존 벡터의 y와 x값을 설정합니다.
     */
    set yx(vec: VecLike);
    /**
     * @returns 기존 벡터의 x, y, z값을 가진 Vec3 객체를 반환합니다.
     */
    get xyz(): Vec3;
    /**
     * @param vec 벡터의 x, y, z값을 가진 Vec3 객체
     * @returns 기존 벡터의 x, y, z값을 설정합니다.
     */
    set xyz(vec: Vec3Like | Vec4Like);
    /**
     * @returns 기존 벡터의 z, y, x값을 가진 Vec2 객체를 반환합니다.
     */
    get zyx(): Vec3;
    /**
     * @param vec 벡터의 z, y, x값을 가진 Vec2 객체
     * @returns 기존 벡터의 z, y, x값을 설정합니다.
     */
    set zyx(vec: Vec3Like | Vec4Like);
    /**
     * @returns 기존 벡터의 x, y, z, w값을 가진 Vec4 객체를 반환합니다.
     */
    get xyzw(): Vec4;
    /**
     * @param vec 벡터의 x, y, z, w값을 가진 Vec4 객체
     * @returns 기존 벡터의 x, y, z, w값을 설정합니다.
     */
    set xyzw(vec: Vec4Like);
    /**
     * @returns 기존 벡터의 w, x, y, z값을 가진 Vec4 객체를 반환합니다.
     */
    get wxyz(): Vec4;
    /**
     * @param vec 벡터의 w, x, y, z값을 가진 Vec4 객체
     * @returns 기존 벡터의 w, x, y, z값을 설정합니다.
     */
    set wxyz(vec: Vec4Like);
    /**
     * 원본 벡터의 요소를 설정한 후 반환합니다.
     * @param x x값
     * @param y y값
     * @param z z값
     * @param w w값
     */
    set(x: number, y: number, z: number, w: number): Vec4;
    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    add(vec: VecLike): Vec4;
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addScalar(scalar: number): Vec4;
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addArray(arr: VecArray): Vec4;
    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    sub(vec: VecLike): Vec4;
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subScalar(scalar: number): Vec4;
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subArray(arr: VecArray): Vec4;
    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mul(vec: VecLike): Vec4;
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulScalar(scalar: number): Vec4;
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulArray(arr: VecArray): Vec4;
    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    div(vec: VecLike): Vec4;
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divScalar(scalar: number): Vec4;
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divArray(arr: VecArray): Vec4;
    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    mod(vec: VecLike): Vec4;
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    modScalar(scalar: number): Vec4;
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    modArray(arr: VecArray): Vec4;
    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    scale(scalar: number): Vec4;
    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    dot(vec: VecLike): number;
    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     */
    round(digits?: number): Vec4;
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     */
    floor(digits?: number): Vec4;
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     */
    ceil(digits?: number): Vec4;
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     */
    trunc(digits?: number): Vec4;
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    abs(): Vec4;
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    do(func: (value: number) => number): Vec4;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    min(vec: Vec4Like): Vec4;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    minScalar(scalar: number): Vec4;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    minArr(arr: Vec4Array): Vec4;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    max(vec: Vec4Like): Vec4;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    maxScalar(scalar: number): Vec4;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    maxArr(arr: Vec4Array): Vec4;
    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    clamp(min: Vec4Like, max: Vec4Like): Vec4;
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    clampScalar(min: number, max: number): Vec4;
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    clampArr(min: Vec4Array, max: Vec4Array): Vec4;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    distanceSquared(vec: Vec4Like): number;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    distance(vec: Vec4Like): number;
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    manhattanDistance(vec: Vec4Like): number;
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    taxicabDistance(vec: Vec4Like): number;
    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y, z, w를 모두 사용합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    angleTo(vec: Vec4Like): number;
    project(vec: Vec4Like): Vec4;
    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     */
    fract(): Vec4;
    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    normalize(): Vec4;
    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    negate(): Vec4;
    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    lerp(vec: Vec4Like, t: number): Vec4;
    /**
     * @param normal 반사할 법선 벡터
     * @returns 원본 벡터를 법선 벡터에 대해 반사한 후 반환합니다.
     */
    reflect(normal: Vec4Like): Vec4;
    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec4.equalsApprox}를 사용합니다.
     */
    equals(vec: Vec4Like): boolean;
    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    equalsApprox(vec: Vec4Like, epsilon?: number): boolean;
    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    toString(fractionDigits?: number): string;
    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    toObject(): Vec4Like;
    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    toArray(): Vec4Array;
    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    toJSON(): Vec4Like;
}
