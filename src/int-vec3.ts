import Quat from "./quat.js";
import { RotationPriority } from "./rotation-priority.js";
import type { Vec3Array, Vec3Like, Vec4Array, Vec4Like, VecArray, VecLike } from "./vec.js";

export default class IntVec3 {
    private readonly values = new Int32Array(3);

    public constructor(x: number, y: number, z: number) {
        this.x = Math.floor(x);
        this.y = Math.floor(y);
        this.z = Math.floor(z);
    }

    public static from(vec: VecLike): IntVec3 {
        return new IntVec3(Math.floor(vec.x), Math.floor(vec.y), Math.floor(vec.z ?? 0));
    }

    public static fromScalar(scalar: number): IntVec3 {
        const floor = Math.floor(scalar);
        return new IntVec3(floor, floor, floor);
    }

    public static fromArray(arr: VecArray): IntVec3 {
        return new IntVec3(Math.floor(arr[0]), Math.floor(arr[1]), Math.floor(arr[2] ?? 0));
    }

    public static fromString(str: string): IntVec3 {
        const [ x, y, z ] = str.slice(1, -1).split(", ").map(parseFloat);
        return new IntVec3(Math.floor(x), Math.floor(y), Math.floor(z));
    }

    
    /**
     * 두 벡터를 더한 새로운 Vec3 객체를 반환합니다.
     * @param a 더할 벡터
     * @param b 더할 벡터
     * @returns 두 벡터를 더한 새로운 Vec3 객체
     */
    public static add(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(a.x + b.x, a.y + b.y, a.z + b.z);
    }

    /**
     * 두 벡터를 뺀 새로운 Vec3 객체를 반환합니다.
     * @param a 벡터
     * @param b 빼는 벡터
     * @returns 두 벡터를 뺀 새로운 Vec3 객체
     */
    public static sub(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(a.x - b.x, a.y - b.y, a.z - b.z);
    }

    /**
     * 두 벡터를 곱한 새로운 Vec3 객체를 반환합니다.
     * @param a 곱할 벡터
     * @param b 곱할 벡터
     * @returns 두 벡터를 곱한 새로운 Vec3 객체
     */
    public static mul(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(a.x * b.x, a.y * b.y, a.z * b.z);
    }

    /**
     * 두 벡터를 나눈 새로운 Vec3 객체를 반환합니다.
     * @param a 나눌 벡터
     * @param b 나눌 벡터
     * @returns 두 벡터를 나눈 새로운 Vec3 객체
     */
    public static div(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(a.x / b.x, a.y / b.y, a.z / b.z);
    }

    /**
     * 두 벡터의 나머지를 구한 새로운 Vec3 객체를 반환합니다.
     * @param a 나머지를 구할 벡터
     * @param b 나머지를 구할 벡터
     * @returns 두 벡터의 나머지를 구한 새로운 Vec3 객체
     */
    public static mod(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(a.x % b.x, a.y % b.y, a.z % b.z);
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
    public static cross(a: Vec3Like, b: Vec3Like): IntVec3 {
        return new IntVec3(
            a.y * b.z - a.z * b.y,
            a.z * b.x - a.x * b.z,
            a.x * b.y - a.y * b.x
        );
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
    public static get zero(): IntVec3 {
        return new IntVec3(0, 0, 0);
    }
    /**
     * @returns 모든 요소가 1인 벡터를 반환합니다.
     */
    public static get one(): IntVec3 {
        return new IntVec3(1, 1, 1);
    }
    /**
     * @returns x요소가 1인 벡터를 반환합니다.
     */
    public static get east(): IntVec3 {
        return new IntVec3(1, 0, 0);
    }
    /**
     * @returns x요소가 -1인 벡터를 반환합니다.
     */
    public static get west(): IntVec3 {
        return new IntVec3(-1, 0, 0);
    }
    /**
     * @returns y요소가 1인 벡터를 반환합니다.
     */
    public static get above(): IntVec3 {
        return new IntVec3(0, 1, 0);
    }
    /**
     * @returns y요소가 -1인 벡터를 반환합니다.
     */
    public static get below(): IntVec3 {
        return new IntVec3(0, -1, 0);
    }
    /**
     * @returns z요소가 1인 벡터를 반환합니다.
     */
    public static get north(): IntVec3 {
        return new IntVec3(0, 0, 1);
    }
    /**
     * @returns z요소가 -1인 벡터를 반환합니다.
     */
    public static get south(): IntVec3 {
        return new IntVec3(0, 0, -1);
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
        this.x *= scale;
        this.y *= scale;
        this.z *= scale;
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
        this.x *= scale;
        this.y *= scale;
        this.z *= scale;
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
    public get clone(): IntVec3 {
        return new IntVec3(this.values[0], this.values[1], this.values[2]);
    }

    /**
     * @returns 벡터를 정규화한 새로운 Vec3 객체를 반환합니다.
     */
    public get normalized(): IntVec3 {
        const length = this.length;
        if (length === 0) return IntVec3.zero;
        return new IntVec3(this.values[0] / length, this.values[1] / length, this.values[2] / length);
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
     * @param vec 더할 벡터
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public add(vec: VecLike): IntVec3 {
        this.x += vec.x;
        this.y += vec.y;
        this.z += vec.z ?? 0;
        return this;
    }
    /**
     * @param scalar 더할 스칼라
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addScalar(scalar: number): IntVec3 {
        this.x += scalar;
        this.y += scalar;
        this.z += scalar;
        return this;
    }
    /**
     * @param arr 더할 배열
     * @returns 원본 벡터에 값을 더한 후 반환합니다.
     */
    public addArray(arr: VecArray): IntVec3 {
        this.x += arr[0];
        this.y += arr[1];
        this.z += arr[2] ?? 0;
        return this;
    }

    /**
     * @param vec 뺄 벡터
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public sub(vec: VecLike): IntVec3 {
        this.x -= vec.x;
        this.y -= vec.y;
        this.z -= vec.z ?? 0;
        return this;
    }
    /**
     * @param scalar 뺄 스칼라
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subScalar(scalar: number): IntVec3 {
        this.x -= scalar;
        this.y -= scalar;
        this.z -= scalar;
        return this;
    }
    /**
     * @param arr 뺄 배열
     * @returns 원본 벡터에서 값을 뺀 후 반환합니다.
     */
    public subArray(arr: VecArray): IntVec3 {
        this.x -= arr[0];
        this.y -= arr[1];
        this.z -= arr[2] ?? 0;
        return this;
    }

    /**
     * @param vec 곱할 벡터
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mul(vec: VecLike): IntVec3 {
        this.x *= vec.x;
        this.y *= vec.y;
        this.z *= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 곱할 스칼라
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulScalar(scalar: number): IntVec3 {
        this.x *= scalar;
        this.y *= scalar;
        this.z *= scalar;
        return this;
    }
    /**
     * @param arr 곱할 배열
     * @returns 원본 벡터에 값을 곱한 후 반환합니다.
     */
    public mulArray(arr: VecArray): IntVec3 {
        this.x *= arr[0];
        this.y *= arr[1];
        this.z *= arr[2] ?? 1;
        return this;
    }

    /**
     * @param vec 나눌 벡터
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public div(vec: VecLike): IntVec3 {
        this.x /= vec.x;
        this.y /= vec.y;
        this.z /= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 나눌 스칼라
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divScalar(scalar: number): IntVec3 {
        this.x /= scalar;
        this.y /= scalar;
        this.z /= scalar;
        return this;
    }
    /**
     * @param arr 나눌 배열
     * @returns 원본 벡터를 값으로 나눈 후 반환합니다.
     */
    public divArray(arr: VecArray): IntVec3 {
        this.x /= arr[0];
        this.y /= arr[1];
        this.z /= arr[2] ?? 1;
        return this;
    }

    /**
     * @param vec 나머지를 구할 벡터
     * @returns 원본 벡터에서 벡터와의 나머지를 구한 후 반환합니다.
     */
    public mod(vec: VecLike): IntVec3 {
        this.x %= vec.x;
        this.y %= vec.y;
        this.z %= vec.z ?? 1;
        return this;
    }
    /**
     * @param scalar 나머지를 구할 스칼라
     * @returns 원본 벡터에서 스칼라와의 나머지를 구한 후 반환합니다.
     */
    public modScalar(scalar: number): IntVec3 {
        this.x %= scalar;
        this.y %= scalar;
        this.z %= scalar;
        return this;
    }
    /**
     * @param arr 나머지를 구할 배열
     * @returns 원본 벡터에서 배열과의 나머지를 구한 후 반환합니다.
     */
    public modArray(arr: VecArray): IntVec3 {
        this.x %= arr[0];
        this.y %= arr[1];
        this.z %= arr[2] ?? 1;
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
    public cross(vec: VecLike): IntVec3 {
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
        this.x = rotated.x;
        this.y = rotated.y;
        this.z = rotated.z;
        return this;
    }

    /**
     * @param euler 고정된 x, y, z축에 대한 오른손 회전각 (라디안)
     * @param priority 회전 적용 순서 (XYZ는 X, Y, Z 순)
     * @returns 원본 벡터를 주어진 각도만큼 회전한 후 반환합니다.
     */
    public rotationFromEuler(euler: IntVec3 | Vec4Like, priority: RotationPriority) {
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
        this.x = rotated.x;
        this.y = rotated.y;
        this.z = rotated.z;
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
     * @returns 원본 벡터의 요소를 절댓값으로 변경한 후 반환합니다.
     */
    public abs(): IntVec3 {
        this.x = Math.abs(this.values[0]);
        this.y = Math.abs(this.values[1]);
        this.z = Math.abs(this.values[2]);
        return this;
    }
    /**
     * @param func 적용할 함수
     * @returns 원본 벡터의 요소에 함수를 적용한 후 반환합니다.
     */
    public do(func: (value: number) => number): IntVec3 {
        this.x = func(this.values[0]);
        this.y = func(this.values[1]);
        this.z = func(this.values[2]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 min연산을 수행합니다.
     */
    public min(vec: Vec3Like | Vec4Like): IntVec3 {
        this.x = Math.min(this.values[0], vec.x);
        this.y = Math.min(this.values[1], vec.y);
        this.z = Math.min(this.values[2], vec.z);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 min연산을 수행합니다.
     */
    public minScalar(scalar: number): IntVec3 {
        this.x = Math.min(this.values[0], scalar);
        this.y = Math.min(this.values[1], scalar);
        this.z = Math.min(this.values[2], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 min연산을 수행합니다.
     */
    public minArr(arr: Vec3Array | Vec4Array): IntVec3 {
        this.x = Math.min(this.values[0], arr[0]);
        this.y = Math.min(this.values[1], arr[1]);
        this.z = Math.min(this.values[2], arr[2]);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 원본 벡터의 요소와 비교할 벡터에 대해서 max연산을 수행합니다.
     */
    public max(vec: Vec3Like | Vec4Like): IntVec3 {
        this.x = Math.max(this.values[0], vec.x);
        this.y = Math.max(this.values[1], vec.y);
        this.z = Math.max(this.values[2], vec.z);
        return this;
    }
    /**
     * @param scalar 비교할 스칼라
     * @returns 원본 벡터의 요소와 비교할 스칼라에 대해서 max연산을 수행합니다.
     */
    public maxScalar(scalar: number): IntVec3 {
        this.x = Math.max(this.values[0], scalar);
        this.y = Math.max(this.values[1], scalar);
        this.z = Math.max(this.values[2], scalar);
        return this;
    }
    /**
     * @param arr 비교할 배열
     * @returns 원본 벡터의 요소와 비교할 배열에 대해서 max연산을 수행합니다.
     */
    public maxArr(arr: Vec3Array | Vec4Array): IntVec3 {
        this.x = Math.max(this.values[0], arr[0]);
        this.y = Math.max(this.values[1], arr[1]);
        this.z = Math.max(this.values[2], arr[2]);
        return this;
    }

    /**
     * @param min 최소 벡터
     * @param max 최대 벡터
     * @returns 원본 벡터의 요소를 최소 벡터와 최대 벡터 사이의 값으로 클램프한 후 반환합니다.
     */
    public clamp(min: Vec3Like | Vec4Like, max: Vec3Like | Vec4Like): IntVec3 {
        this.x = Math.max(min.x, Math.min(max.x, this.values[0]));
        this.y = Math.max(min.y, Math.min(max.y, this.values[1]));
        this.z = Math.max(min.z, Math.min(max.z, this.values[2]));
        return this;
    }
    /**
     * @param min 최소 스칼라
     * @param max 최대 스칼라
     * @returns 원본 벡터의 요소를 최소 스칼라와 최대 스칼라 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampScalar(min: number, max: number): IntVec3 {
        this.x = Math.max(min, Math.min(max, this.values[0]));
        this.y = Math.max(min, Math.min(max, this.values[1]));
        this.z = Math.max(min, Math.min(max, this.values[2]));
        return this;
    }
    /**
     * @param min 최소 배열
     * @param max 최대 배열
     * @returns 원본 벡터의 요소를 최소 배열과 최대 배열 사이의 값으로 클램프한 후 반환합니다.
     */
    public clampArr(min: Vec3Array | Vec4Array, max: Vec3Array | Vec4Array): IntVec3 {
        this.x = Math.max(min[0], Math.min(max[0], this.values[0]));
        this.y = Math.max(min[1], Math.min(max[1], this.values[1]));
        this.z = Math.max(min[2], Math.min(max[2], this.values[2]));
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
     * @returns 원본 벡터를 정규화한 후 반환합니다.
     */
    public normalize(): IntVec3 {
        const length = this.length;
        if (length === 0) return this;
        this.x /= length;
        this.y /= length;
        this.z /= length;
        return this;
    }

    /**
     * @returns 원본 벡터의 요소를 반대로 변경한 후 반환합니다.
     */
    public negate(): IntVec3 {
        this.x = -this.values[0];
        this.y = -this.values[1];
        this.z = -this.values[2];
        return this;
    }

    /**
     * @param vec 목표 벡터
     * @param t 진행도
     * @returns 원본 벡터를 목표 벡터로 선형 보간한 후 반환합니다.
     */
    public lerp(vec: Vec3Like, t: number): IntVec3 {
        this.x += (vec.x - this.values[0]) * t;
        this.y += (vec.y - this.values[1]) * t;
        this.z += (vec.z - this.values[2]) * t;
        return this;
    }

    /**
     * 원본 크기를 유지하는 최단 부분 회전을 계산하고 결과를 정수 성분으로 저장합니다.
     * 영벡터와 같은 방향은 회전하지 않으며 반대 방향의 경로는 Quat.rotationTo를 따릅니다.
     * @param v 목표 방향
     * @param t 진행도 (보간은 0에서 1 사이)
     * @returns 회전 결과를 저장한 this
     */
    public slerp(v: Vec3Like, t: number) {
        if (t === 0) return this;

        const rotation = Quat.rotationTo(this, v);
        const { x, y, z, w } = rotation;
        const sinHalf = Math.hypot(x, y, z);
        if (sinHalf === 0) return this;
        if (t === 1) {
            rotation.rotateVec3(this);
            return this;
        }

        const halfAngle = t * Math.atan2(sinHalf, w);
        const sin = Math.sin(halfAngle);
        rotation.x = (x / sinHalf) * sin;
        rotation.y = (y / sinHalf) * sin;
        rotation.z = (z / sinHalf) * sin;
        rotation.w = Math.cos(halfAngle);
        rotation.rotateVec3(this);
        return this;
    }

    /**
     * @param vec 비교할 벡터
     * @returns 사용하는 모든 성분이 `===`로 정확히 같은지 비교합니다. `+0`과 `-0`은 같고 `NaN`은 자기 자신과도 다릅니다. 오차를 허용하려면 {@link IntVec3.equalsApprox}를 사용합니다.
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
    public toString(): string {
        return `(${this.values[0]}, ${this.values[1]}, ${this.values[2]})`;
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