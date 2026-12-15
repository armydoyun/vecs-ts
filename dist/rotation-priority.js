/** 고정 좌표축에 대한 능동 회전의 적용 순서입니다. XYZ는 X, Y, Z 순입니다. */
export var RotationPriority;
(function (RotationPriority) {
    RotationPriority[RotationPriority["XYZ"] = 0] = "XYZ";
    RotationPriority[RotationPriority["XZY"] = 1] = "XZY";
    RotationPriority[RotationPriority["YXZ"] = 2] = "YXZ";
    RotationPriority[RotationPriority["YZX"] = 3] = "YZX";
    RotationPriority[RotationPriority["ZXY"] = 4] = "ZXY";
    RotationPriority[RotationPriority["ZYX"] = 5] = "ZYX";
})(RotationPriority || (RotationPriority = {}));
