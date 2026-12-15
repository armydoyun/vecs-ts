# 개발 로드맵

단계별로 기존 소비자 동작과 공개 타입에 미치는 영향을 검토한다. 수학적 규약과 복구 배경은 [인수인계](HANDOFF.md)를 참고한다.

| 단계 | 범위 |
| --- | --- |
| RECOVERY-01 | 잠금 파일, 단일 빌드 검증, 기준점 비교, 테스트와 CI 확립 |
| RECOVERY-02A | Vec4/IntVec4 접근자와 자기 참조 Swizzle 수정 및 기본 회귀 테스트 승격 |
| RECOVERY-02B | 4차원 거리 제곱 수정 및 여섯 벡터 클래스의 독립 산술 검증 |
| RECOVERY-02C | Slerp 방향·경계 조건 설계 및 정확성 개선 |
| RECOVERY-02D | `Quat.rotationTo`의 일반·평행·반평행 방향 설계 및 정확성 개선 |
| RECOVERY-03A | 회전 규약 및 쿼터니언 계약. Y축 방향 수정과 고정축 Euler 순서 검증. [설계](design/RECOVERY-03A.md) |
| RECOVERY-03B | 벡터 API 및 정수 연산 계약. 양자화와 오버플로를 포함한 기존 동작 검증. [설계](design/RECOVERY-03B.md) |
| RECOVERY-03C | 행 우선 저장, 열벡터 합성, 산술·역행렬·노름 계약을 독립 참조로 검증. [설계](design/RECOVERY-03C.md) |
| RECOVERY-04 | RECOVERY-03C 병합 후 진행. 내부 타입과 저장소 표현을 맞추고 순환 참조와 Mat3 수반행렬 중복 계산을 검토하며 성능 변경을 측정 |
| RECOVERY-05 | 공개 진입점, NodeNext 및 패키징 호환성 점검, 문서와 배포 절차 정리, 라이선스 표기 결정 |
| EXPANSION | 호환성과 정확성 기준이 정립된 후 Mat4, 좌표 변환 및 기하 모듈을 별도로 설계 |
