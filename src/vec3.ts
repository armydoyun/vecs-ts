import Quat from "./quat.js";
import { RotationPriority } from "./rotation-priority.js";
import Vec2 from "./vec2.js";
import type { Vec3Array, Vec3Like, Vec4Array, Vec4Like, VecArray, VecLike } from "./vec.js";

export default class Vec3 {
    private readonly values = new Float64Array(3);

    public constructor(x: number, y: number, z: number) {
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
    }

    public static from(vec: VecLike): Vec3 {
        return new Vec3(vec.x, vec.y, vec.z ?? 0);
    }

    public static fromScalar(scalar: number): Vec3 {
        return new Vec3(scalar, scalar, scalar);
    }

    public static fromArray(arr: VecArray): Vec3 {
        return new Vec3(arr[0], arr[1], arr[2] ?? 0);
    }

    public static fromString(str: string): Vec3 {
        const [ x, y, z ] = str.slice(1, -1).split(", ").map(parseFloat);
        return new Vec3(x, y, z);
    }

    /**
     * 두 벡터를 더한 새로운 Vec3 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec3 객체
     */
    public static add(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(a.x + b.x, a.y + b.y, a.z + b.z);
    }

    /**
     * 두 벡터를 뺀 새로운 Vec3 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec3 객체
     */
    public static sub(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(a.x - b.x, a.y - b.y, a.z - b.z);
    }

    /**
     * 두 벡터를 곱한 새로운 Vec3 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec3 객체
     */
    public static mul(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(a.x * b.x, a.y * b.y, a.z * b.z);
    }

    /**
     * 두 벡터를 나눈 새로운 Vec3 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec3 객체
     */
    public static div(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(a.x / b.x, a.y / b.y, a.z / b.z);
    }

    /**
     * 두 벡터의 나머지를 구한 새로운 Vec3 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec3 객체
     */
    public static mod(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(a.x % b.x, a.y % b.y, a.z % b.z);
    }

    /**
     * 두 벡터의 내적을 반환합니다.
     * @param a 내적할 벡터
     * @param b 내적할 벡터
     * @returns 두 벡터의 내적
     */
    public static dot(a: Vec3Like, b: Vec3Like): number {
        return a.x * b.x + a.y * b.y + a.z * b.z;
    }

    /**
     * 두 벡터의 외적을 구한 새로운 Vec3 객체를 반환합니다.
     * @param a 외적할 벡터
     * @param b 외적할 벡터
     * @returns 두 벡터의 외적을 구한 새로운 Vec3 객체
     */
    public static cross(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(
            a.y * b.z - a.z * b.y,
            a.z * b.x - a.x * b.z,
            a.x * b.y - a.y * b.x
        );
    }

    /**
     * 두 벡터의 최소값을 반환합니다.
     * @param a 최소값 구할 벡터
     * @param b 최소값 구할 벡터
     * @returns 두 벡터의 최소값을 가진 새로운 Vec3 객체
     */
    public static min(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z));
    }
    /**
     * 두 벡터의 최대값을 반환합니다.
     * @param a 최대값 구할 벡터
     * @param b 최대값 구할 벡터
     * @returns 두 벡터의 최대값을 가진 새로운 Vec3 객체
     */
    public static max(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z));
    }

    /**
     * 두 벡터의 평균값을 반환합니다.
     * @param a 평균값 구할 벡터
     * @param b 평균값 구할 벡터
     * @returns 두 벡터의 평균값을 가진 새로운 Vec3 객체
     */
    public static average(a: Vec3Like, b: Vec3Like): Vec3 {
        return new Vec3(
            (a.x + b.x) / 2,
            (a.y + b.y) / 2,
            (a.z + b.z) / 2
        );
    }

    /**
     * 두 벡터를 선형 보간한 새로운 Vec3 객체를 반환합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 두 벡터를 선형 보간한 새로운 Vec3 객체
     */
    public static lerp(a: Vec3Like, b: Vec3Like, t: number): Vec3 {
        return new Vec3(
            a.x + (b.x - a.x) * t,
            a.y + (b.y - a.y) * t,
            a.z + (b.z - a.z) * t
        );
    }

    /**
     * 두 벡터의 단위 방향을 최단 구면 경로로 보간합니다.
     * 반평행이면 시작 방향의 절댓값이 가장 작은 성분의 좌표축을 직교 사영합니다(동률은 x, y, z 순).
     * 영벡터가 포함되면 정규화한 입력의 선형 보간을 다시 정규화합니다.
     * @param a 시작 벡터
     * @param b 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 보간한 방향을 가진 새로운 Vec3 객체
     */
    public static slerp(a: Vec3Like, b: Vec3Like, t: number): Vec3 {
        const result = new Vec3(0, 0, 0);
        slerpInto(result.values, a, b, t);
        return result;
    }

    /**
     * 두 벡터 사이의 거리를 반환합니다.
     * @param a 거리 구할 벡터
     * @param b 거리 구할 벡터
     * @returns 두 벡터 사이의 거리
     */
    public static distance(a: Vec3Like, b: Vec3Like): number {
        return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }

    /**
     * 두 벡터 사이의 거리 제곱을 반환합니다.
     * @param a 거리 제곱 구할 벡터
     * @param b 거리 제곱 구할 벡터
     * @returns 두 벡터 사이의 거리 제곱
     */
    public static distanceSquared(a: Vec3Like, b: Vec3Like): number {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return dx * dx + dy * dy + dz * dz;
    }

    /**
     * 두 벡터 사이의 맨해튼 거리를 반환합니다.
     * @param a 맨해튼 거리 구할 벡터
     * @param b 맨해튼 거리 구할 벡터
     * @returns 두 벡터 사이의 맨해튼 거리
     */
    public static distanceManhattan(a: Vec3Like, b: Vec3Like): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z);
    }

    /**
     * 두 벡터 사이의 택시캡 거리를 반환합니다.
     * @param a 택시캡 거리 구할 벡터
     * @param b 택시캡 거리 구할 벡터
     * @returns 두 벡터 사이의 택시캡 거리
     */
    public static distanceTaxicab(a: Vec3Like, b: Vec3Like): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z);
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
    public static get zero(): Vec3 {
        return new Vec3(0, 0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    public static get one(): Vec3 {
        return new Vec3(1, 1, 1);
    }
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    public static get east(): Vec3 {
        return new Vec3(1, 0, 0);
    }
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    public static get west(): Vec3 {
        return new Vec3(-1, 0, 0);
    }
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    public static get above(): Vec3 {
        return new Vec3(0, 1, 0);
    }
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    public static get below(): Vec3 {
        return new Vec3(0, -1, 0);
    }
    /**
     * @returns z요소가 1인 벡터를 반환합니다.
     */
    public static get north(): Vec3 {
        return new Vec3(0, 0, 1);
    }
    /**
     * @returns z요소가 -1인 벡터를 반환합니다.
     */
    public static get south(): Vec3 {
        return new Vec3(0, 0, -1);
    }

    /**
     * @returns 벡터의 길이의 제곱을 반환합니다.
     */
    public get lengthSquared(): number {
        return this.values[0] * this.values[0] + this.values[1] * this.values[1] + this.values[2] * this.values[2];
    }
    /**
     * @alias magnitude
     * @returns 벡터의 크기를 반환합니다.
     */
    public get length(): number {
        return Math.hypot(this.values[0], this.values[1], this.values[2]);
    }
    /**
     * @alias magnitude
     * @param value 벡터의 크기
     */
    public set length(value: number) {
        const currentLength = this.length;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
        this.values[2] *= scale;
    }
    /**
     * @alias length
     * @returns 벡터의 크기를 반환합니다.
     */
    public get magnitude(): number {
        return Math.hypot(this.values[0], this.values[1], this.values[2]);
    }
    /**
     * @alias length
     * @param value 벡터의 크기
     */
    public set magnitude(value: number) {
        const currentLength = this.magnitude;
        if (currentLength === 0) return;
        const scale = value / currentLength;
        this.values[0] *= scale;
        this.values[1] *= scale;
        this.values[2] *= scale;
    }

    /**
     * @alias taxicabLength
     * @returns 벡터의 맨해튼 거리를 반환합니다.
     */
    public get manhattanLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]);
    }
    /**
     * @alias manhattanLength
     * @returns 벡터의 택시캡 거리를 반환합니다.
     */
    public get taxicabLength(): number {
        return Math.abs(this.values[0]) + Math.abs(this.values[1]) + Math.abs(this.values[2]);
    }

    /**
     * @returns 벡터를 복사한 새로운 Vec3 객체를 반환합니다.
     */
    public get clone(): Vec3 {
        return new Vec3(this.values[0], this.values[1], this.values[2]);
    }

    /**
     * @returns 벡터의 소수점 이하 부분을 가진 새로운 Vec3 객체를 반환합니다.
     */
    public fracted(): Vec3 {
        return new Vec3(
            this.values[0] - Math.floor(this.values[0]),
            this.values[1] - Math.floor(this.values[1]),
            this.values[2] - Math.floor(this.values[2])
        );
    }

    /**
     * @returns 벡터를 정규화한 새로운 Vec3 객체를 반환합니다.
     */
    public get normalized(): Vec3 {
        const length = this.length;
        if (length === 0) return Vec3.zero;
        return new Vec3(this.values[0] / length, this.values[1] / length, this.values[2] / length);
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
     * @returns 벡터의 z값을 반환합니다.
    */
    public get z(): number {
        return this.values[2];
    }
    /**
     * @param value 벡터의 z값
    */
    public set z(value: number) {
        this.values[2] = value;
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
        this.values[2] = value;
    }

    /**
     * @returns 기존 벡터의 x와 y값을 가진 Vec2 객체를 반환합니다.
     */
    public get xy(): Vec2 {
        return new Vec2(this.values[0], this.values[1]);
    }
    /**
     * @param value 벡터의 x와 y값을 가진 Vec2 객체
     * @returns 기존 벡터의 x와 y값을 설정합니다.
     */
    public set xy(value: VecLike) {
        const { x, y } = value;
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
     * @param value 벡터의 y와 x값을 가진 Vec2 객체
     * @returns 기존 벡터의 y와 x값을 설정합니다.
     */
    public set yx(value: VecLike) {
        const { y, x } = value;
        this.values[0] = y;
        this.values[1] = x;
    }

    /**
     * @returns 기존 벡터의 x, y, z값을 가진 Vec3 객체를 반환합니다.
     */
    public get xyz(): Vec3 {
        return new Vec3(this.values[0], this.values[1], this.values[2]);
    }
    /**
     * @param value 벡터의 x, y, z값을 가진 Vec3 객체
     * @returns 기존 벡터의 x, y, z값을 설정합니다.
     */
    public set xyz(value: Vec3Like | Vec4Like) {
        const { x, y, z } = value;
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
    }

    /**
     * @returns 기존 벡터의 z, y, x값을 가진 Vec3 객체를 반환합니다.
     */
    public get zyx(): Vec3 {
        return new Vec3(this.values[2], this.values[1], this.values[0]);
    }
    /**
     * @param value 벡터의 z, y, x값을 가진 Vec3 객체
     * @returns 기존 벡터의 z, y, x값을 설정합니다.
     */
    public set zyx(value: Vec3Like | Vec4Like) {
        const { z, y, x } = value;
        this.values[0] = z;
        this.values[1] = y;
        this.values[2] = x;
    }

    /**
     * @returns 원본 벡터의 요소를 설정한 후 반환합니다.
     * @param x x값
     * @param y y값
     * @param z z값
     */
    public set(x: number, y: number, z: number): Vec3 {
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
        return this;
    }

    /**
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public add(vec: VecLike): Vec3 {
        this.values[0] += vec.x;
        this.values[1] += vec.y;
        this.values[2] += vec.z ?? 0;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addScalar(scalar: number): Vec3 {
        this.values[0] += scalar;
        this.values[1] += scalar;
        this.values[2] += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addArray(arr: VecArray): Vec3 {
        this.values[0] += arr[0];
        this.values[1] += arr[1];
        this.values[2] += arr[2] ?? 0;
        return this;
    }

    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public sub(vec: VecLike): Vec3 {
        this.values[0] -= vec.x;
        this.values[1] -= vec.y;
        this.values[2] -= vec.z ?? 0;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subScalar(scalar: number): Vec3 {
        this.values[0] -= scalar;
        this.values[1] -= scalar;
        this.values[2] -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subArray(arr: VecArray): Vec3 {
        this.values[0] -= arr[0];
        this.values[1] -= arr[1];
        this.values[2] -= arr[2] ?? 0;
        return this;
    }

    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mul(vec: VecLike): Vec3 {
        this.values[0] *= vec.x;
        this.values[1] *= vec.y;
        this.values[2] *= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulScalar(scalar: number): Vec3 {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulArray(arr: VecArray): Vec3 {
        this.values[0] *= arr[0];
        this.values[1] *= arr[1];
        this.values[2] *= arr[2] ?? 1;
        return this;
    }

    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public div(vec: VecLike): Vec3 {
        this.values[0] /= vec.x;
        this.values[1] /= vec.y;
        this.values[2] /= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divScalar(scalar: number): Vec3 {
        this.values[0] /= scalar;
        this.values[1] /= scalar;
        this.values[2] /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divArray(arr: VecArray): Vec3 {
        this.values[0] /= arr[0];
        this.values[1] /= arr[1];
        this.values[2] /= arr[2] ?? 1;
        return this;
    }

    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    public mod(vec: VecLike): Vec3 {
        this.values[0] %= vec.x;
        this.values[1] %= vec.y;
        this.values[2] %= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    public modScalar(scalar: number): Vec3 {
        this.values[0] %= scalar;
        this.values[1] %= scalar;
        this.values[2] %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    public modArray(arr: VecArray): Vec3 {
        this.values[0] %= arr[0];
        this.values[1] %= arr[1];
        this.values[2] %= arr[2] ?? 1;
        return this;
    }

    /**
     * @param scalar 스칼라 값
     * @returns 원본 벡터에 스칼라 값을 곱한 후 반환합니다.
     */
    public scale(scalar: number): Vec3 {
        this.values[0] *= scalar;
        this.values[1] *= scalar;
        this.values[2] *= scalar;
        return this;
    }

    /**
     * @param vec 내적할 벡터
     * @returns 두 벡터의 내적을 반환합니다.
     */
    public dot(vec: VecLike): number {
        return this.values[0] * vec.x + this.values[1] * vec.y + this.values[2] * (vec.z ?? 0);
    }

    /**
     * @param vec 외적할 벡터
     * @returns 두 벡터의 외적을 반환합니다.
     */
    public cross(vec: VecLike): Vec3 {
        const { x, y, z } = this;
        const vx = vec.x;
        const vy = vec.y;
        const vz = vec.z ?? 0;
        this.x = y * vz - z * vy;
        this.y = z * vx - x * vz;
        this.z = x * vy - y * vx;
        return this;
    }

    /**
     * @param u 단위 회전축 (x, y, z 성분 사용)
     * @param radians 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 주어진 축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotationFromQuaternion(u: Vec3Like | Vec4Like, radians: number) {
        const v = new Quat(this.values[0], this.values[1], this.values[2], 0);
        const radianHalf = radians / 2;
        const sin = Math.sin(radianHalf);
        const cos = Math.cos(radianHalf);
        const q = new Quat(
            u.x * sin,
            u.y * sin,
            u.z * sin,
            cos
        ).normalized;
        const qConjugate = q.conjugated;
        const rotated = q.mul(v).mul(qConjugate);
        this.values[0] = rotated.x;
        this.values[1] = rotated.y;
        this.values[2] = rotated.z;
        return this;
    }

    /**
     * @param euler 고정된 x, y, z축에 대한 오른손 회전각 (라디안)
     * @param priority 회전 적용 순서 (XYZ는 X, Y, Z 순)
     * @returns 원본 벡터를 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotationFromEuler(euler: Vec3 | Vec4Like, priority: RotationPriority) {
        const { x, y, z } = euler;
        const cx = Math.cos(x / 2);
        const cy = Math.cos(y / 2);
        const cz = Math.cos(z / 2);
        const sx = Math.sin(x / 2);
        const sy = Math.sin(y / 2);
        const sz = Math.sin(z / 2);
        const qx = new Quat(sx, 0, 0, cx);
        const qy = new Quat(0, sy, 0, cy);
        const qz = new Quat(0, 0, sz, cz);
        let q: Quat;
        switch (priority) {
            case RotationPriority.XYZ:
                q = qz.mul(qy).mul(qx);
                break;
            case RotationPriority.XZY:
                q = qy.mul(qz).mul(qx);
                break;
            case RotationPriority.YXZ:
                q = qz.mul(qx).mul(qy);
                break;
            case RotationPriority.YZX:
                q = qx.mul(qz).mul(qy);
                break;
            case RotationPriority.ZXY:
                q = qy.mul(qx).mul(qz);
                break;
            case RotationPriority.ZYX:
                q = qx.mul(qy).mul(qz);
                break;
            default:
                throw new Error("Invalid rotation priority");
        }
        const v = new Quat(this.values[0], this.values[1], this.values[2], 0);
        const qConjugate = q.conjugated;
        const rotated = q.mul(v).mul(qConjugate);
        this.values[0] = rotated.x;
        this.values[1] = rotated.y;
        this.values[2] = rotated.z;
        return this;
    }

    /**
     * @param radians +X축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 x축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotateX(radians: number) {
        const { y, z } = this;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.y = y * cos - z * sin;
        this.z = y * sin + z * cos;
        return this;
    }
    /**
     * @param radians +Y축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 y축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotateY(radians: number) {
        const { x, z } = this;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.x = x * cos + z * sin;
        this.z = -x * sin + z * cos;
        return this;
    }
    /**
     * @param radians +Z축에 대한 오른손 규약의 능동 회전 각도 (라디안)
     * @returns 원본 벡터를 z축으로 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotateZ(radians: number) {
        const { x, y } = this;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        this.x = x * cos - y * sin;
        this.y = x * sin + y * cos;
        return this;
    }

    /**
     * @param digits 반올림할 자릿수
     * @returns 원본 벡터를 반올림한 후 반환합니다.
     */
    public round(digits: number = 0): Vec3 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.round(this.values[0] * pow) / pow;
        this.values[1] = Math.round(this.values[1] * pow) / pow;
        this.values[2] = Math.round(this.values[2] * pow) / pow;
        return this;
    }
    /**
     * @param digits 내림할 자릿수
     * @returns 원본 벡터를 내림한 후 반환합니다.
     */
    public floor(digits: number = 0): Vec3 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.floor(this.values[0] * pow) / pow;
        this.values[1] = Math.floor(this.values[1] * pow) / pow;
        this.values[2] = Math.floor(this.values[2] * pow) / pow;
        return this;
    }
    /**
     * @param digits 올림할 자릿수
     * @returns 원본 벡터를 올림한 후 반환합니다.
     */
    public ceil(digits: number = 0): Vec3 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.ceil(this.values[0] * pow) / pow;
        this.values[1] = Math.ceil(this.values[1] * pow) / pow;
        this.values[2] = Math.ceil(this.values[2] * pow) / pow;
        return this;
    }
    /**
     * @param digits 버릴 자릿수
     * @returns 원본 벡터를 버린 후 반환합니다.
     */
    public trunc(digits: number = 0): Vec3 {
        const pow = Math.pow(10, digits);
        this.values[0] = Math.trunc(this.values[0] * pow) / pow;
        this.values[1] = Math.trunc(this.values[1] * pow) / pow;
        this.values[2] = Math.trunc(this.values[2] * pow) / pow;
        return this;
    }
    
    /**
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    public abs(): Vec3 {
        this.values[0] = Math.abs(this.values[0]);
        this.values[1] = Math.abs(this.values[1]);
        this.values[2] = Math.abs(this.values[2]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    public do(func: (value: number) => number): Vec3 {
        this.values[0] = func(this.values[0]);
        this.values[1] = func(this.values[1]);
        this.values[2] = func(this.values[2]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    public min(vec: Vec3Like | Vec4Like): Vec3 {
        this.values[0] = Math.min(this.values[0], vec.x);
        this.values[1] = Math.min(this.values[1], vec.y);
        this.values[2] = Math.min(this.values[2], vec.z);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    public minScalar(scalar: number): Vec3 {
        this.values[0] = Math.min(this.values[0], scalar);
        this.values[1] = Math.min(this.values[1], scalar);
        this.values[2] = Math.min(this.values[2], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    public minArr(arr: Vec3Array | Vec4Array): Vec3 {
        this.values[0] = Math.min(this.values[0], arr[0]);
        this.values[1] = Math.min(this.values[1], arr[1]);
        this.values[2] = Math.min(this.values[2], arr[2]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    public max(vec: Vec3Like | Vec4Like): Vec3 {
        this.values[0] = Math.max(this.values[0], vec.x);
        this.values[1] = Math.max(this.values[1], vec.y);
        this.values[2] = Math.max(this.values[2], vec.z);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    public maxScalar(scalar: number): Vec3 {
        this.values[0] = Math.max(this.values[0], scalar);
        this.values[1] = Math.max(this.values[1], scalar);
        this.values[2] = Math.max(this.values[2], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    public maxArr(arr: Vec3Array | Vec4Array): Vec3 {
        this.values[0] = Math.max(this.values[0], arr[0]);
        this.values[1] = Math.max(this.values[1], arr[1]);
        this.values[2] = Math.max(this.values[2], arr[2]);
        return this;
    }

    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    public clamp(min: Vec3Like | Vec4Like, max: Vec3Like | Vec4Like): Vec3 {
        this.values[0] = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.values[1] = Math.max(min.y, Math.min(max.y, this.values[1]));
        this.values[2] = Math.max(min.z, Math.min(max.z, this.values[2]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampScalar(min: number, max: number): Vec3 {
        this.values[0] = Math.max(min, Math.min(max, this.values[0]));
        this.values[1] = Math.max(min, Math.min(max, this.values[1]));
        this.values[2] = Math.max(min, Math.min(max, this.values[2]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampArr(min: Vec3Array | Vec4Array, max: Vec3Array | Vec4Array): Vec3 {
        this.values[0] = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.values[1] = Math.max(min[1], Math.min(max[1], this.values[1]));
        this.values[2] = Math.max(min[2], Math.min(max[2], this.values[2]));
        return this;
    }

    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리의 제곱을 반환합니다.
     */
    public distanceSquared(vec: Vec3Like | Vec4Like): number {
        const dx = this.values[0] - vec.x;
        const dy = this.values[1] - vec.y;
        const dz = this.values[2] - vec.z;
        return dx * dx + dy * dy + dz * dz;
    }
    /**
     * @param vec 벡터
     * @returns 두 벡터 사이의 거리를 반환합니다.
     */
    public distance(vec: Vec3Like | Vec4Like): number {
        return Math.hypot(this.values[0] - vec.x, this.values[1] - vec.y, this.values[2] - vec.z);
    }
    /**
     * @alias taxicabDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 맨해튼 거리를 반환합니다.
     */
    public manhattanDistance(vec: Vec3Like | Vec4Like): number {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z);
    }
    /**
     * @alias manhattanDistance
     * @param vec 벡터
     * @returns 두 벡터 사이의 택시캡 거리를 반환합니다.
     */
    public taxicabDistance(vec: Vec3Like | Vec4Like): number {
        return Math.abs(this.values[0] - vec.x) + Math.abs(this.values[1] - vec.y) + Math.abs(this.values[2] - vec.z);
    }

    /**
     * 두 벡터의 방향 사이의 부호 없는 최소 각도를 라디안 스칼라로 반환합니다.
     * 유한 비영 입력의 범위는 [0, π]입니다. 한쪽이 영벡터이면 0, 사용 성분에 NaN 또는 ±Infinity가
     * 있으면 NaN을 반환합니다. 어느 쪽도 변경하지 않으며 x, y, z를 사용하고 w는 무시합니다.
     * @param vec 벡터
     * @returns 두 벡터 사이의 각도(라디안)를 반환합니다.
     */
    public angleTo(vec: Vec3Like | Vec4Like): number {
        let ax = this.values[0];
        let ay = this.values[1];
        let az = this.values[2];
        let bx = vec.x;
        let by = vec.y;
        let bz = vec.z;
        const scaleA = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az));
        const scaleB = Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz));
        if (!(scaleA < Infinity) || !(scaleB < Infinity)) return NaN;
        if (scaleA === 0 || scaleB === 0) return 0;
        ax /= scaleA;
        ay /= scaleA;
        az /= scaleA;
        bx /= scaleB;
        by /= scaleB;
        bz /= scaleB;
        return Math.atan2(
            Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx),
            ax * bx + ay * by + az * bz,
        );
    }

    /**
     * @param vec 벡터
     * @returns 원본 벡터를 벡터에 투영한 후 반환합니다.
     */
    public project(vec: VecLike): Vec3 {
        const x = vec.x;
        const y = vec.y;
        const z = vec.z ?? 0;
        const dot = this.values[0] * x + this.values[1] * y + this.values[2] * z;
        const lengthSquared = x * x + y * y + z * z;
        if (lengthSquared === 0) {
            this.values[0] = 0;
            this.values[1] = 0;
            this.values[2] = 0;
            return this;
        }
        const scale = dot / lengthSquared;
        this.values[0] = x * scale;
        this.values[1] = y * scale;
        this.values[2] = z * scale;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 소수점 이하로 변경한 후 반환합니다.
     */
    public fract(): Vec3 {
        this.values[0] = this.values[0] - Math.floor(this.values[0]);
        this.values[1] = this.values[1] - Math.floor(this.values[1]);
        this.values[2] = this.values[2] - Math.floor(this.values[2]);
        return this;
    }

    /**
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    public normalize(): Vec3 {
        const length = this.length;
        if (length === 0) return this;
        this.values[0] /= length;
        this.values[1] /= length;
        this.values[2] /= length;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    public negate(): Vec3 {
        this.values[0] = -this.values[0];
        this.values[1] = -this.values[1];
        this.values[2] = -this.values[2];
        return this;
    }

    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    public lerp(vec: Vec3Like, t: number): Vec3 {
        this.values[0] += (vec.x - this.values[0]) * t;
        this.values[1] += (vec.y - this.values[1]) * t;
        this.values[2] += (vec.z - this.values[2]) * t;
        return this;
    }

    /**
     * 원본 벡터에 두 벡터의 단위 방향을 구면 보간한 값을 저장합니다.
     * 반평행 경로와 영벡터 처리는 정적 slerp와 같습니다.
     * @param v 끝 벡터
     * @param t 진행도 (0에서 1 사이)
     * @returns 보간 결과를 저장한 this
     */
    public slerp(v: Vec3Like, t: number): this {
        slerpInto(this.values, this, v, t);
        return this;
    }

    /**
     * @param normal 반사할 법선 벡터
     * @returns 원본 벡터를 주어진 법선 벡터에 대해 반사한 후 반환합니다.
     */
    public reflect(normal: VecLike): Vec3 {
        const x = normal.x;
        const y = normal.y;
        const z = normal.z ?? 0;
        const dot = this.values[0] * x + this.values[1] * y + this.values[2] * z;
        this.values[0] -= 2 * dot * x;
        this.values[1] -= 2 * dot * y;
        this.values[2] -= 2 * dot * z;
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link Vec3.equalsApprox}를 사용합니다.
     */
    public equals(vec: Vec3Like): boolean {
        return this.values[0] === vec.x &&
            this.values[1] === vec.y &&
            this.values[2] === vec.z;
    }

    /**
     * @param vec 비교할 벡터
     * @param epsilon 성분별 허용 절대 오차입니다. 유한하고 음수가 아닌 숫자여야 합니다.
     * @returns 사용하는 모든 성분에서 `a === b || Math.abs(a - b) <= epsilon`이면 `true`입니다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아닙니다.
     * @throws {RangeError} `epsilon`이 음수이거나 `NaN`, `±Infinity`, 숫자가 아닌 경우
     */
    public equalsApprox(vec: Vec3Like, epsilon: number = 1e-6): boolean {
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
        return true;
    }

    /**
     * @returns 벡터를 문자열 형태로 반환합니다.
     */
    public toString(fractionDigits: number = 2): string {
        return `(${this.values[0].toFixed(fractionDigits)}, ${this.values[1].toFixed(fractionDigits)}, ${this.values[2].toFixed(fractionDigits)})`;
    }

    /**
     * @returns 벡터를 객체 형태로 반환합니다.
     */
    public toObject(): Vec3Like {
        return { x: this.values[0], y: this.values[1], z: this.values[2] };
    }

    /**
     * @returns 벡터를 배열 형태로 반환합니다.
     */
    public toArray(): Vec3Array {
        return [this.values[0], this.values[1], this.values[2]];
    }

    /**
     * @returns 벡터를 JSON 형태로 변환합니다.
     */
    public toJSON(): Vec3Like {
        return { x: this.values[0], y: this.values[1], z: this.values[2] };
    }
}

function slerpInto(out: Float64Array, a: Vec3Like, b: Vec3Like, t: number): void {
    const { x: ax, y: ay, z: az } = a;
    const { x: bx, y: by, z: bz } = b;

    // Scale before taking lengths so directions survive extreme finite magnitudes.
    const aMax = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az));
    const bMax = Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz));
    const sx = ax / (aMax || 1), sy = ay / (aMax || 1), sz = az / (aMax || 1);
    const ex = bx / (bMax || 1), ey = by / (bMax || 1), ez = bz / (bMax || 1);
    const startLength = Math.hypot(sx, sy, sz) || 1;
    const endLength = Math.hypot(ex, ey, ez) || 1;
    const ux = sx / startLength, uy = sy / startLength, uz = sz / startLength;
    const vx = ex / endLength, vy = ey / endLength, vz = ez / endLength;

    let x = ux, y = uy, z = uz;
    if (t === 1) {
        x = vx;
        y = vy;
        z = vz;
    } else if (t !== 0) {
        if (aMax === 0 || bMax === 0) {
            // With a zero input, normalizing the weighted sum retains only the weight's sign.
            const startSign = Math.sign(1 - t);
            const endSign = Math.sign(t);
            x = startSign * ux + endSign * vx;
            y = startSign * uy + endSign * vy;
            z = startSign * uz + endSign * vz;
        } else {
            // The shared positive factor in the scaled cross and dot cancels in atan2.
            const cx = sy * ez - sz * ey;
            const cy = sz * ex - sx * ez;
            const cz = sx * ey - sy * ex;
            const crossMax = Math.max(Math.abs(cx), Math.abs(cy), Math.abs(cz));
            const dot = sx * ex + sy * ey + sz * ez;

            if (crossMax !== 0 || dot < 0) {
                let px: number, py: number, pz: number;
                let theta = Math.PI;
                if (crossMax !== 0) {
                    const nx = cx / crossMax, ny = cy / crossMax, nz = cz / crossMax;
                    theta = Math.atan2(crossMax * Math.hypot(nx, ny, nz), dot);
                    // n × u points from the start towards the end in the input plane.
                    px = ny * uz - nz * uy;
                    py = nz * ux - nx * uz;
                    pz = nx * uy - ny * ux;
                } else {
                    const absX = Math.abs(ux), absY = Math.abs(uy), absZ = Math.abs(uz);
                    const axis = absX <= absY && absX <= absZ ? 0 : absY <= absZ ? 1 : 2;
                    const projection = axis === 0 ? ux : axis === 1 ? uy : uz;
                    px = Number(axis === 0) - projection * ux;
                    py = Number(axis === 1) - projection * uy;
                    pz = Number(axis === 2) - projection * uz;
                }

                const tangentLength = Math.hypot(px, py, pz);
                const angle = t * theta;
                const alongStart = Math.cos(angle);
                const alongTangent = Math.sin(angle);
                x = alongStart * ux + alongTangent * (px / tangentLength);
                y = alongStart * uy + alongTangent * (py / tangentLength);
                z = alongStart * uz + alongTangent * (pz / tangentLength);
                const length = Math.hypot(x, y, z);
                x /= length;
                y /= length;
                z /= length;
            }
        }
    }

    out[0] = x;
    out[1] = y;
    out[2] = z;
}
