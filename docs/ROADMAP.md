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
| RECOVERY-04A | TypedArray 저장 타입 정합화, 런타임 배럴 의존성 정리, NodeNext 소스 TS2835 해결. [설계](design/RECOVERY-04A.md) |
| RECOVERY-04B | 벤치마크 도구 추가, `Mat3.invert`의 수반행렬 반복 계산과 중복 `.fill(0)` 제거 채택, 정수 벡터 `Math.floor` 제거는 효과 미확인으로 미채택. [설계](design/RECOVERY-04B.md) |
| RECOVERY-05 | 선언 파일 재현성(iterator 반환 타입 명시), `files` 허용 목록, 실제 tarball 설치 검증, README·계약 문서, 출시 전 점검표. 라이선스와 버전은 소유자 결정으로 보류하고 실제 배포는 하지 않음. 병합으로 기술적 복구가 완료되며 출시 승인과는 별개. [설계](design/RECOVERY-05.md) |
| EXPANSION | 호환성과 정확성 기준이 정립된 후 공개 API 발전(켤레·역원, 비교·각도 정책, 행렬 노름·인덱스, `exports` 정책)과 Mat4, 좌표 변환, 기하 모듈을 별도로 설계. 아직 시작하지 않음 |
