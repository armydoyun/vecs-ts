import { RotationPriority, Vec3, Vec3Like } from "./vec.js";
export default class Quat {
    private readonly values;
    constructor(x: number, y: number, z: number, w: number);
    /**
     * 지정된 축과 각도로부터 쿼터니언을 생성합니다.
     * @param axis 회전 축 (단위 벡터)
     * @param angle 회전 각 (라디안)
     */
    static fromAxisAngle(axis: Vec3Like, angle: number): Quat;
    /**
     * 오일러 각으로부터 쿼터니언을 생성합니다.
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
    get conjugated(): Quat;
    get normalized(): Quat;
    add(quaternion: Quat): this;
    sub(quaternion: Quat): this;
    mul(quaternion: Quat): this;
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
     * 원본 쿼터니언을 역전시킵니다.
     */
    conjugate(): this;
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
