/** 고정 좌표축에 대한 능동 회전의 적용 순서입니다. XYZ는 X, Y, Z 순입니다. */
export declare enum RotationPriority {
    XYZ = 0,
    XZY = 1,
    YXZ = 2,
    YZX = 3,
    ZXY = 4,
    ZYX = 5
}
