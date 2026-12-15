import { RotationPriority } from "./rotation-priority.js";
import Vec3 from "./vec3.js";
import type { Vec3Like, Vec4Array } from "./vec.js";

export default class Quat {
    private readonly values = new Float64Array(4);
    constructor(x: number, y: number, z: number, w: number) {
        this.values[0] = x;
        this.values[1] = y;
        this.values[2] = z;
        this.values[3] = w;
    }

    /**
     * 단위 축과 각도로부터 오른손 규약의 능동 회전을 생성합니다.
     * @param axis 회전 축 (단위 벡터)
     * @param angle 회전 각 (라디안)
     */
    public static fromAxisAngle(axis: Vec3Like, angle: number): Quat {
        const halfAngle = angle / 2;
        const s = Math.sin(halfAngle);
        return new Quat(
            axis.x * s,
            axis.y * s,
            axis.z * s,
            Math.cos(halfAngle)
        );
    }

    /**
     * 고정축에 대한 오른손 규약의 능동 회전을 합성합니다.
     * XYZ는 X, Y, Z 순으로 적용하며 합성 곱은 qz * qy * qx입니다.
     * @param x x축 회전 (라디안)
     * @param y y축 회전 (라디안)
     * @param z z축 회전 (라디안)
     * @param priority 회전 적용 순서 (기본값: XYZ)
     * @returns 생성된 쿼터니언
     */
    public static fromEuler(x: number, y: number, z: number, priority: RotationPriority = RotationPriority.XYZ): Quat {
        const halfX = x * 0.5;
        const halfY = y * 0.5;
        const halfZ = z * 0.5;

        const sx = Math.sin(halfX);
        const cx = Math.cos(halfX);
        const sy = Math.sin(halfY);
        const cy = Math.cos(halfY);
        const sz = Math.sin(halfZ);
        const cz = Math.cos(halfZ);

        // 각 축에 대한 회전 쿼터니언을 미리 생성합니다.
        const qx = new Quat(sx, 0, 0, cx);
        const qy = new Quat(0, sy, 0, cy);
        const qz = new Quat(0, 0, sz, cz);

        switch (priority) {
            case RotationPriority.XYZ:
                return qz.mul(qy).mul(qx);
            case RotationPriority.XZY:
                return qy.mul(qz).mul(qx);
            case RotationPriority.YXZ:
                return qz.mul(qx).mul(qy);
            case RotationPriority.YZX:
                return qx.mul(qz).mul(qy);
            case RotationPriority.ZXY:
                return qy.mul(qx).mul(qz);
            case RotationPriority.ZYX:
                return qx.mul(qy).mul(qz);
            default:
                // 혹시 모를 예외 상황 처리
                throw new Error("Invalid rotation priority");
        }
    }

    /**
     * 두 유한한 비영벡터의 방향을 잇는 최단 회전의 단위 쿼터니언을 반환합니다.
     * 어느 한 입력이 영벡터이면 항등 회전을 반환합니다.
     */
    public static rotationTo(a: Vec3Like, b: Vec3Like): Quat {
        const { x: ax, y: ay, z: az } = a;
        const { x: bx, y: by, z: bz } = b;

        const aMax = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az));
        const bMax = Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz));
        if (aMax === 0 || bMax === 0) {
            return new Quat(0, 0, 0, 1);
        }

        const ux = ax / aMax, uy = ay / aMax, uz = az / aMax;
        const vx = bx / bMax, vy = by / bMax, vz = bz / bMax;
        const dot = ux * vx + uy * vy + uz * vz;
        const sign = dot < 0 ? -1 : 1;

        // u × (v ∓ u) equals u × v. Taking the shorter sum or difference
        // first avoids cancellation in products when the directions are close.
        const dx = vx - sign * ux, dy = vy - sign * uy, dz = vz - sign * uz;
        const deltaMax = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
        if (deltaMax === 0) {
            if (sign > 0) {
                return new Quat(0, 0, 0, 1);
            }

            // Match the Vec3 slerp tangent by taking u × e with the same axis e.
            const absX = Math.abs(ux), absY = Math.abs(uy), absZ = Math.abs(uz);
            const axis = absX <= absY && absX <= absZ ? 0 : absY <= absZ ? 1 : 2;
            const nx = axis === 0 ? 0 : axis === 1 ? 0 - uz : uy;
            const ny = axis === 0 ? uz : axis === 1 ? 0 : 0 - ux;
            const nz = axis === 0 ? 0 - uy : axis === 1 ? ux : 0;
            const length = Math.hypot(nx, ny, nz);
            return new Quat(nx / length, ny / length, nz / length, 0);
        }

        // Scale before crossing so the axis survives even a subnormal difference.
        const sx = dx / deltaMax, sy = dy / deltaMax, sz = dz / deltaMax;
        const cx = uy * sz - uz * sy;
        const cy = uz * sx - ux * sz;
        const cz = ux * sy - uy * sx;
        const crossLength = Math.hypot(cx, cy, cz);

        // Solve for the larger half-angle component, then recover the smaller
        // one from sin(theta) to retain precision near both 0 and pi.
        const r = Math.hypot(dot, deltaMax * crossLength);
        const largeHalf = Math.sqrt((r + Math.abs(dot)) / (2 * r));
        const denominator = 2 * r * largeHalf;
        if (sign > 0) {
            return new Quat(
                deltaMax * (cx / denominator),
                deltaMax * (cy / denominator),
                deltaMax * (cz / denominator),
                largeHalf
            );
        }

        const axisScale = largeHalf / crossLength;
        return new Quat(cx * axisScale, cy * axisScale, cz * axisScale, deltaMax * (crossLength / denominator));
    }

    /**
     * 두 쿼터니언 사이를 구면 선형 보간한 새로운 쿼터니언을 반환합니다.
     * @param start 시작 쿼터니언
     * @param end 끝 쿼터니언
     * @param t 보간 계수 (0.0 ~ 1.0)
     */
    public static slerp(start: Quat, end: Quat, t: number): Quat {
        // t가 0이면 시작값, 1이면 끝값을 바로 반환
        if (t === 0) return start.clone;
        if (t === 1) return end.clone;

        let cosTheta = start.dot(end);

        // 두 쿼터니언이 표현하는 회전각이 180도를 넘을 경우,
        // 더 짧은 경로로 회전하도록 끝 쿼터니언의 부호를 바꾼다.
        let endQuat = end;
        if (cosTheta < 0) {
            endQuat = new Quat(-end.x, -end.y, -end.z, -end.w);
            cosTheta = -cosTheta;
        }
        
        // 두 쿼터니언이 거의 같아서 각도가 매우 작을 경우,
        // sin(theta)가 0이 되어버리는 것을 방지하기 위해 선형 보간(Lerp)을 사용한다.
        if (cosTheta > 0.999999) {
            const result = start.clone.lerp(endQuat, t);
            return result.normalize();
        }

        // 핵심 Slerp 계산
        const theta = Math.acos(cosTheta);
        const sinTheta = Math.sin(theta);
        
        const scaleStart = Math.sin((1 - t) * theta) / sinTheta;
        const scaleEnd = Math.sin(t * theta) / sinTheta;
        
        const newX = start.x * scaleStart + endQuat.x * scaleEnd;
        const newY = start.y * scaleStart + endQuat.y * scaleEnd;
        const newZ = start.z * scaleStart + endQuat.z * scaleEnd;
        const newW = start.w * scaleStart + endQuat.w * scaleEnd;

        return new Quat(newX, newY, newZ, newW);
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

    public static get zero() {
        return new Quat(0, 0, 0, 0);
    }

    public static get identity() {
        return new Quat(0, 0, 0, 1);
    }

    public get x() {
        return this.values[0];
    }
    public set x(value: number) {
        this.values[0] = value;
    }
    public get [0]() {
        return this.values[0];
    }
    public set [0](value: number) {
        this.values[0] = value;
    }
    public get y() {
        return this.values[1];
    }
    public set y(value: number) {
        this.values[1] = value;
    }
    public get [1]() {
        return this.values[1];
    }
    public set [1](value: number) {
        this.values[1] = value;
    }
    public get z() {
        return this.values[2];
    }
    public set z(value: number) {
        this.values[2] = value;
    }
    public get [2]() {
        return this.values[2];
    }
    public set [2](value: number) {
        this.values[2] = value;
    }
    public get w() {
        return this.values[3];
    }
    public set w(value: number) {
        this.values[3] = value;
    }
    public get [3]() {
        return this.values[3];
    }
    public set [3](value: number) {
        this.values[3] = value;
    }

    public get lengthSquared() {
        return this.values[0] * this.values[0] + this.values[1] * this.values[1] + this.values[2] * this.values[2] + this.values[3] * this.values[3];
    }

    public get length() {
        return Math.hypot(this.values[0], this.values[1], this.values[2], this.values[3]);
    }

    public get clone() {
        return new Quat(this.values[0], this.values[1], this.values[2], this.values[3]);
    }

    /** 수학적 켤레 q*를 새 쿼터니언으로 반환합니다. */
    public get conjugated() {
        return new Quat(-this.values[0], -this.values[1], -this.values[2], this.values[3]);
    }

    public get normalized() {
        const length = this.length;
        if (length === 0) return Quat.zero;
        return new Quat(
            this.values[0] / length,
            this.values[1] / length,
            this.values[2] / length,
            this.values[3] / length
        );
    }

    public add(quaternion: Quat) {
        this.values[0] += quaternion.values[0];
        this.values[1] += quaternion.values[1];
        this.values[2] += quaternion.values[2];
        this.values[3] += quaternion.values[3];
        return this;
    }

    public sub(quaternion: Quat) {
        this.values[0] -= quaternion.values[0];
        this.values[1] -= quaternion.values[1];
        this.values[2] -= quaternion.values[2];
        this.values[3] -= quaternion.values[3];
        return this;
    }

    /** Hamilton 곱 this * quaternion을 this에 저장합니다. 회전은 오른쪽 피연산자부터 적용됩니다. */
    public mul(quaternion: Quat) {
        const { x, y, z, w } = this;
        const { x: qx, y: qy, z: qz, w: qw } = quaternion;
        this.x = w * qx + qw * x + y * qz - z * qy;
        this.y = w * qy + qw * y + z * qx - x * qz;
        this.z = w * qz + qw * z + x * qy - y * qx;
        this.w = w * qw - x * qx - y * qy - z * qz;
        return this;
    }

    /** 단위 쿼터니언으로 qvq*를 적용하고 변경한 vec를 반환합니다. */
    public rotateVec3(vec: Vec3Like) {
        const { x, y, z } = vec;
        const { x: qx, y: qy, z: qz, w: qw } = this;

        const ix = qw * x + qy * z - qz * y;
        const iy = qw * y + qz * x - qx * z;
        const iz = qw * z + qx * y - qy * x;
        const iw = -qx * x - qy * y - qz * z;

        vec.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
        vec.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
        vec.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;

        return vec;
    }

    /**
     * 다른 쿼터니언과의 내적을 계산합니다.
     */
    public dot(other: Quat): number {
        return this.x * other.x + this.y * other.y + this.z * other.z + this.w * other.w;
    }

    /**
     * 쿼터니언을 정규화합니다.
     */
    public normalize(): this {
        const length = this.length;
        if (length > 0) {
            this.x /= length;
            this.y /= length;
            this.z /= length;
            this.w /= length;
        }
        return this;
    }

    /**
     * 다른 쿼터니언을 향해 선형 보간(Lerp)합니다.
     */
    public lerp(other: Quat, t: number): this {
        this.x += (other.x - this.x) * t;
        this.y += (other.y - this.y) * t;
        this.z += (other.z - this.z) * t;
        this.w += (other.w - this.w) * t;
        return this;
    }

    /**
     * 다른 쿼터니언을 향해 구면 선형 보간(Slerp)합니다. (원본 수정)
     * @param other 목표 쿼터니언
     * @param t 보간 계수 (0.0 ~ 1.0)
     */
    public slerp(other: Quat, t: number): this {
        const result = Quat.slerp(this, other, t);
        this.x = result.x;
        this.y = result.y;
        this.z = result.z;
        this.w = result.w;
        return this;
    }

    /**
     * 수학적 켤레 q*로 this를 변경하고 this를 반환합니다. 벡터부의 부호를 반전하고 스칼라부는 유지합니다.
     * 2.0 방향의 변경: 1.6.0까지는 역원을 저장했습니다. 역원은 invert()를 사용합니다.
     */
    public conjugate(): this {
        this.x = -this.x;
        this.y = -this.y;
        this.z = -this.z;
        return this;
    }

    /**
     * 역원 q* / |q|²을 새 쿼터니언으로 반환합니다. 영쿼터니언이면 RangeError를 던집니다.
     */
    public get inversed(): Quat {
        return this.clone.invert();
    }

    /**
     * this를 역원 q* / |q|²로 변경하고 this를 반환합니다.
     * 영쿼터니언은 역원이 없으므로 RangeError를 던지며 this는 변경되지 않습니다.
     * |q|²이 안전한 범위에 있으면 직접 계산해 q*를 한 번만 나눕니다. 그렇지 않으면(|q|²이
     * overflow/underflow할 수 있는 크기) 최대 성분으로 나눈 값으로 계산합니다. 두 경로 모두
     * 유한한 입력의 |q|² overflow/underflow에도 결과가 유지됩니다. 역원 자체가 유한 범위를
     * 넘으면 Infinity가 됩니다. 직접 경로는 성분이 subnormal인 역원도 한 번의 나눗셈으로 구합니다.
     * NaN/Infinity 성분은 정책 밖이며 NaN이 전파됩니다.
     */
    public invert(): this {
        const x = this.values[0], y = this.values[1], z = this.values[2], w = this.values[3];
        const lengthSquared = x * x + y * y + z * z + w * w;
        if (lengthSquared >= 1e-250 && lengthSquared <= 1e300) {
            // 각 제곱이 정확히 유한하고 사라진 항의 영향이 상대 1e-70보다 작은 범위입니다.
            this.values[0] = -x / lengthSquared;
            this.values[1] = -y / lengthSquared;
            this.values[2] = -z / lengthSquared;
            this.values[3] = w / lengthSquared;
            return this;
        }
        const max = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w));
        if (max === 0) {
            throw new RangeError("The zero quaternion has no inverse.");
        }
        const sx = x / max, sy = y / max, sz = z / max, sw = w / max;
        const scaledLengthSquared = sx * sx + sy * sy + sz * sz + sw * sw;
        // q* / |q|² = (q*/max) / (max · |q/max|²). 대입은 모든 성분을 계산한 뒤에 한다.
        this.values[0] = -sx / scaledLengthSquared / max;
        this.values[1] = -sy / scaledLengthSquared / max;
        this.values[2] = -sz / scaledLengthSquared / max;
        this.values[3] = sw / scaledLengthSquared / max;
        return this;
    }

    /**
     * 쿼터니언의 회전 각만 반환합니다.
     */
    public getAngle(): number {
        return 2 * Math.acos(this.w > 1 ? 1 : this.w);
    }

    /**
     * 쿼터니언의 회전 축만 반환합니다.
     */
    public getAxis(): Vec3 {
        const s = Math.sqrt(1 - this.w * this.w);
        if (s < 0.001) {
            return new Vec3(1, 0, 0);
        }
        return new Vec3(this.x / s, this.y / s, this.z / s);
    }
    
    public toString() {
        return `(${this.values[0]}, ${this.values[1]}, ${this.values[2]}, ${this.values[3]})`;
    }
}