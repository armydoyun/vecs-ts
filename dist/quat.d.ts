import { RotationPriority } from "./rotation-priority.js";
import Vec3 from "./vec3.js";
import type { Vec3Like } from "./vec.js";
export default class Quat {
    private readonly values;
    constructor(x: number, y: number, z: number, w: number);
    /**
     * 단위 축과 각도로부터 오른손 규약의 능동 회전을 생성합니다.
     * @param axis 회전 축 (단위 벡터)
     * @param angle 회전 각 (라디안)
     */
    static fromAxisAngle(axis: Vec3Like, angle: number): Quat;
    /**
     * 고정축에 대한 오른손 규약의 능동 회전을 합성합니다.
     * XYZ는 X, Y, Z 순으로 적용하며 합성 곱은 qz * qy * qx입니다.
     * @param x x축 회전 (라디안)
     * @param y y축 회전 (라디안)
     * @param z z축 회전 (라디안)
     * @param priority 회전 적용 순서 (기본값: XYZ)
     * @returns 생성된 쿼터니언
     */
    static fromEuler(x: number, y: number, z: number, priority?: RotationPriority): Quat;
    /**
     * 두 유한한 비영벡터의 방향을 잇는 최단 회전의 단위 쿼터니언을 반환합니다.
     * 어느 한 입력이 영벡터이면 항등 회전을 반환합니다.
     */
    static rotationTo(a: Vec3Like, b: Vec3Like): Quat;
    /**
     * 두 쿼터니언 사이를 구면 선형 보간한 새로운 쿼터니언을 반환합니다.
     * @param start 시작 쿼터니언
     * @param end 끝 쿼터니언
     * @param t 보간 계수 (0.0 ~ 1.0)
     */
    static slerp(start: Quat, end: Quat, t: number): Quat;
    [Symbol.iterator](): Generator<number, void, undefined>;
    get [Symbol.toStringTag](): string;
    [Symbol.toPrimitive](hint: "number" | "string" | "default"): string | number;
    static get zero(): Quat;
    static get identity(): Quat;
    get x(): number;
    set x(value: number);
    get [0](): number;
    set [0](value: number);
    get y(): number;
    set y(value: number);
    get [1](): number;
    set [1](value: number);
    get z(): number;
    set z(value: number);
    get [2](): number;
    set [2](value: number);
    get w(): number;
    set w(value: number);
    get [3](): number;
    set [3](value: number);
    get lengthSquared(): number;
    get length(): number;
    get clone(): Quat;
    /** 수학적 켤레 q*를 새 쿼터니언으로 반환합니다. */
    get conjugated(): Quat;
    get normalized(): Quat;
    add(quaternion: Quat): this;
    sub(quaternion: Quat): this;
    /** Hamilton 곱 this * quaternion을 this에 저장합니다. 회전은 오른쪽 피연산자부터 적용됩니다. */
    mul(quaternion: Quat): this;
    /** 단위 쿼터니언으로 qvq*를 적용하고 변경한 vec를 반환합니다. */
    rotateVec3(vec: Vec3Like): Vec3Like;
    /**
     * 다른 쿼터니언과의 내적을 계산합니다.
     */
    dot(other: Quat): number;
    /**
     * 쿼터니언을 정규화합니다.
     */
    normalize(): this;
    /**
     * 다른 쿼터니언을 향해 선형 보간(Lerp)합니다.
     */
    lerp(other: Quat, t: number): this;
    /**
     * 다른 쿼터니언을 향해 구면 선형 보간(Slerp)합니다. (원본 수정)
     * @param other 목표 쿼터니언
     * @param t 보간 계수 (0.0 ~ 1.0)
     */
    slerp(other: Quat, t: number): this;
    /**
     * 수학적 켤레 q*로 this를 변경하고 this를 반환합니다. 벡터부의 부호를 반전하고 스칼라부는 유지합니다.
     * 2.0 방향의 변경: 1.6.0까지는 역원을 저장했습니다. 역원은 invert()를 사용합니다.
     */
    conjugate(): this;
    /**
     * 역원 q* / |q|²을 새 쿼터니언으로 반환합니다. 영쿼터니언이면 RangeError를 던집니다.
     */
    get inversed(): Quat;
    /**
     * this를 역원 q* / |q|²로 변경하고 this를 반환합니다.
     * 영쿼터니언은 역원이 없으므로 RangeError를 던지며 this는 변경되지 않습니다.
     * |q|²이 안전한 범위에 있으면 직접 계산해 q*를 한 번만 나눕니다. 그렇지 않으면(|q|²이
     * overflow/underflow할 수 있는 크기) 최대 성분으로 나눈 값으로 계산합니다. 두 경로 모두
     * 유한한 입력의 |q|² overflow/underflow에도 결과가 유지됩니다. 역원 자체가 유한 범위를
     * 넘으면 Infinity가 됩니다. 직접 경로는 성분이 subnormal인 역원도 한 번의 나눗셈으로 구합니다.
     * NaN/Infinity 성분은 정책 밖이며 NaN이 전파됩니다.
     */
    invert(): this;
    /**
     * 쿼터니언의 회전 각만 반환합니다.
     */
    getAngle(): number;
    /**
     * 쿼터니언의 회전 축만 반환합니다.
     */
    getAxis(): Vec3;
    toString(): string;
}
