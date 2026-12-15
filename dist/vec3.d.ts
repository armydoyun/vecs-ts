import { RotationPriority } from "./rotation-priority.js";
import Vec2 from "./vec2.js";
import type { Vec3Array, Vec3Like, Vec4Array, Vec4Like, VecArray, VecLike } from "./vec.js";
export default class Vec3 {
    private readonly values;
    constructor(x: number, y: number, z: number);
    static from(vec: VecLike): Vec3;
    static fromScalar(scalar: number): Vec3;
    static fromArray(arr: VecArray): Vec3;
    static fromString(str: string): Vec3;
    /**
     * 두 벡터를 더한 새로운 Vec3 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec3 객체
     */
    static add(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터를 뺀 새로운 Vec3 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec3 객체
     */
    static sub(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터를 곱한 새로운 Vec3 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec3 객체
     */
    static mul(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터를 나눈 새로운 Vec3 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec3 객체
     */
    static div(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터의 나머지를 구한 새로운 Vec3 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec3 객체
     */
    static mod(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터의 내적을 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적
     */
    static dot(a: Vec3Like, b: Vec3Like): number;
    /**
     * 두 벡터의 외적을 구한 새로운 Vec3 객체를 반환합니다.
     * @param a 외적할 벡터
     * @param b 외적할 벡터
     * @returns 두 벡터의 외적을 구한 새로운 Vec3 객체
     */
    static cross(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec3 객체
     */
    static min(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec3 객체
     */
    static max(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec3 객체
     */
    static average(a: Vec3Like, b: Vec3Like): Vec3;
    /**
     * 두 벡터를 선형 보간한 새로운 Vec3 객체를 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 두 벡터를 선형 보간한 새로운 Vec3 객체
     */
    static lerp(a: Vec3Like, b: Vec3Like, t: number): Vec3;
    /**
     * 두 벡터의 단위 방향을 최단 구면 경로로 보간합니다.
     * 반평행이면 시작 방향의 절댓값이 가장 작은 성분의 좌표축을 직교 사영합니다(동률은 x, y, z 순).
     * 영벡터가 포함되면 정규화한 입력의 선형 보간을 다시 정규화합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 보간한 방향을 가진 새로운 Vec3 객체
     */
    static slerp(a: Vec3Like, b: Vec3Like, t: number): Vec3;
    /**
     * 두 벡터 사이의 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터 사이의 거리
     */
    static distance(a: Vec3Like, b: Vec3Like): number;
    /**
     * 두 벡터 사이의 거리 제곱을 반환합니다.
     * @param a 거리 제곱 구할 벡터
     * @param b 거리 제곱 구할 벡터
     * @returns 두 벡터 사이의 거리 제곱
     */
    static distanceSquared(a: Vec3Like, b: Vec3Like): number;
    /**
     * 두 벡터 사이의 맨해튼 거리를 반환합니다.
     * @param a 맨해튼 거리 구할 벡터
     * @param b 맨해튼 거리 구할 벡터
     * @returns 두 벡터 사이의 맨해튼 거리
     */
    static distanceManhattan(a: Vec3Like, b: Vec3Like): number;
    /**
     * 두 벡터 사이의 택시캡 거리를 반환합니다.
     * @param a 택시캡 거리 구할 벡터
     * @param b 택시캡 거리 구할 벡터
     * @returns 두 벡터 사이의 택시캡 거리
     */
    static distanceTaxicab(a: Vec3Like, b: Vec3Like): number;
    [Symbol.iterator](): Generator<number, void, undefined>;
    get [Symbol.toStringTag](): string;
    [Symbol.toPrimitive](hint: "number" | "string" | "default"): string | number;
    /**
     * @returns 영벡터를 반환합니다.
     */
    static get zero(): Vec3;
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    static get one(): Vec3;
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    static get east(): Vec3;
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    static get west(): Vec3;
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    static get above(): Vec3;
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    static get below(): Vec3;
    /**
     * @returns z요소가 1인 벡터를 반환합니다.
     */
    static get north(): Vec3;
    /**
     * @returns z요소가 -1인 벡터를 반환합니다.
     */
    static get south(): Vec3;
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
     * @returns 벡터를 복사한 새로운 Vec3 객체를 반환합니다.
     */
    get clone(): Vec3;
    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec3 객체를 반환합니다.
     */
    fracted(): Vec3;
    /**
     * @returns 벡터를 정규화한 새로운 Vec3 객체를 반환합니다.
     */
    get normalized(): Vec3;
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
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    get xy(): Vec2;
    /**
     * @param value 벡터의 x와 y값을 가진 Vec2 객체
     * @returns 기존 벡터의 x와 y값을 설정합니다.
     */
    set xy(value: VecLike);
    /**
     * @returns 기존 벡터의 y와 x값을 가진 Vec2 객체를 반환합니다.
     */
    get yx(): Vec2;
    /**
     * @param value 벡터의 y와 x값을 가진 Vec2 객체
     * @returns 기존 벡터의 y와 x값을 설정합니다.
     */
    set yx(value: VecLike);
    /**
     * @returns 기존 벡터의 x, y, z값을 가진 Vec3 객체를 반환합니다.
     */
    get xyz(): Vec3;
    /**
     * @param value 벡터의 x, y, z값을 가진 Vec3 객체
     * @returns 기존 벡터의 x, y, z값을 설정합니다.
     */
    set xyz(value: Vec3Like | Vec4Like);
    /**
     * @returns 기존 벡터의 z, y, x값을 가진 Vec3 객체를 반환합니다.
     */
    get zyx(): Vec3;
    /**
     * @param value 벡터의 z, y, x값을 가진 Vec3 객체
     * @returns 기존 벡터의 z, y, x값을 설정합니다.
     */
    set zyx(value: Vec3Like | Vec4Like);
    /**
     * @returns 원본 벡터의 요소를 설정한 후 반환합니다.
     * @param x x값
     * @param y y값
     * @param z z값
     */
    set(x: number, y: number, z: number): Vec3;
    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    add(vec: VecLike): Vec3;
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addScalar(scalar: number): Vec3;
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    addArray(arr: VecArray): Vec3;
    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    sub(vec: VecLike): Vec3;
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subScalar(scalar: number): Vec3;
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    subArray(arr: VecArray): Vec3;
    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mul(vec: VecLike): Vec3;
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulScalar(scalar: number): Vec3;
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    mulArray(arr: VecArray): Vec3;
    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    div(vec: VecLike): Vec3;
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divScalar(scalar: number): Vec3;
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    divArray(arr: VecArray): Vec3;
    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    mod(vec: VecLike): Vec3;
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    modScalar(scalar: number): Vec3;
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    modArray(arr: VecArray): Vec3;
    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    scale(scalar: number): Vec3;
    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    dot(vec: VecLike): number;
    /**
     * @param vec 외적할 벡터
     * @returns 두 벡터의 외적을 반환합니다.
     */
    cross(vec: VecLike): Vec3;
    /**
     * @param u 단위 회전축 (x, y, z 성분 사용)
     * @param radians 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 주어진 축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    rotationFromQuaternion(u: Vec3Like | Vec4Like, radians: number): this;
    /**
     * @param euler 고정된 x, y, z축에 대한 오른손 회전각 (라디안)
     * @param priority 회전 적용 순서 (XYZ는 X, Y, Z 순)
     * @returns 원본 벡터를 주어진 각도만큼 회전한 후 반환합니다.
     */
    rotationFromEuler(euler: Vec3 | Vec4Like, priority: RotationPriority): this;
    /**
     * @param radians +X축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 x축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    rotateX(radians: number): this;
    /**
     * @param radians +Y축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 y축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    rotateY(radians: number): this;
    /**
     * @param radians +Z축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 z축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    rotateZ(radians: number): this;
    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     */
    round(digits?: number): Vec3;
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     */
    floor(digits?: number): Vec3;
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     */
    ceil(digits?: number): Vec3;
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     */
    trunc(digits?: number): Vec3;
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    abs(): Vec3;
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    do(func: (value: number) => number): Vec3;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    min(vec: Vec3Like | Vec4Like): Vec3;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    minScalar(scalar: number): Vec3;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    minArr(arr: Vec3Array | Vec4Array): Vec3;
    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    max(vec: Vec3Like | Vec4Like): Vec3;
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    maxScalar(scalar: number): Vec3;
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    maxArr(arr: Vec3Array | Vec4Array): Vec3;
    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    clamp(min: Vec3Like | Vec4Like, max: Vec3Like | Vec4Like): Vec3;
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    clampScalar(min: number, max: number): Vec3;
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    clampArr(min: Vec3Array | Vec4Array, max: Vec3Array | Vec4Array): Vec3;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    distanceSquared(vec: Vec3Like | Vec4Like): number;
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    distance(vec: Vec3Like | Vec4Like): number;
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    manhattanDistance(vec: Vec3Like | Vec4Like): number;
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    taxicabDistance(vec: Vec3Like | Vec4Like): number;
    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y, z를 사용하고 w는 무시합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    angleTo(vec: Vec3Like | Vec4Like): number;
    /**
     * @param vec 벡터
     * @returns 원본 벡터를 벡터에 투영한 후 반환합니다.
     */
    project(vec: Vec3Like | Vec4Like): Vec3;
    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     */
    fract(): Vec3;
    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    normalize(): Vec3;
    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    negate(): Vec3;
    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    lerp(vec: Vec3Like, t: number): Vec3;
    /**
     * 원본 벡터에 두 벡터의 단위 방향을 구면 보간한 값을 저장합니다.
     * 반평행 경로와 영벡터 처리는 정적 slerp와 같습니다.
     * @param v 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 보간 결과를 저장한 this
     */
    slerp(v: Vec3Like, t: number): this;
    /**
     * @param normal 반사할 법선 벡터
     * @returns 원본 벡터를 주어진 법선 벡터에 대해 반사한 후 반환합니다.
     */
    reflect(normal: Vec3Like): Vec3;
    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec3.equalsApprox}를 사용합니다.
     */
    equals(vec: Vec3Like): boolean;
    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    equalsApprox(vec: Vec3Like, epsilon?: number): boolean;
    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    toString(fractionDigits?: number): string;
    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    toObject(): Vec3Like;
    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    toArray(): Vec3Array;
    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    toJSON(): Vec3Like;
}
