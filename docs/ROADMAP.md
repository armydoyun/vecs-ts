# 개발 로드맵

RECOVERY(00–05)는 종료됐다. 현재는 EXPANSION 단계이며 아래 EXPANSION 로드맵은 **제안된 기본 방향**이다. 각 단계는 구체적인 기능 단위로 별도 설계하고 세부 API는 확정하지 않았다. 규칙은 [개발 정책](DEVELOPMENT.md), 문제 목록은 [ISSUES](ISSUES.md)를 따른다.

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

## EXPANSION (제안)

| 단계 | 범위 |
| --- | --- |
| EXPANSION-00 | 개발 정책 및 API 철학. 문서만 변경. [설계](design/EXPANSION-00.md) |
| EXPANSION-01 | 기존 API 정확성 및 일관성 개선. 첫 작업 EXPANSION-01A(VEC-008 켤레·역원, B안·2.0 방향). [설계](design/EXPANSION-01A.md). 이어서 EXPANSION-01B(ISS-01 `angleTo` 스칼라 통일과 수치 안정성). [설계](design/EXPANSION-01B.md). 이어서 EXPANSION-01C(ISS-02 `equals` 정확 비교와 `equalsApprox` 분리). [설계](design/EXPANSION-01C.md). 이어서 EXPANSION-01C-FIX(VEC-010/011 혼합 차원 `project`/`reflect`). [설계](design/EXPANSION-01C-FIX.md). 이어서 EXPANSION-01D(ISS-03/04 행렬 노름과 인덱스 `RangeError`). [설계](design/EXPANSION-01D.md) |
| EXPANSION-02 | Mat4 및 행렬·벡터 연산 확장. 02A(`Mat4` 기본 행렬 시스템과 `Mat4Array`, 부분 피벗 Gauss–Jordan 역행렬) 완료. [설계](design/EXPANSION-02A.md). 02B는 동일 차원 행렬-벡터 곱(02B1, PR #21 병합)과 2D/3D 동차 점·방향 변환(02B2, PR #22 병합)이며 별도 PR로 진행한다. [설계](design/EXPANSION-02B.md). 02C는 Mat2/Mat3 역행렬 수치 안정성·정책 정렬(ISS-11/18/F1 해결, 소유자 A안 승인, 설계 PR #23 병합, 구현 PR #24 병합). [설계](design/EXPANSION-02C.md). 이동·회전·스케일 행렬 팩토리, TRS, `Quat` 변환은 03A–03C, `lookAt`은 04A에서 다뤘고 투영은 04B에서 별도 설계한다. |
| EXPANSION-03 | 공간 변환 및 좌표계. 03A 기본 이동/스케일/좌표축 회전 팩토리(명명·A안 승인, 설계 PR #25 병합, 구현 PR #26 독립 검증 PASS·병합, main CI 성공). [설계](design/EXPANSION-03A.md). 03B 고급 3D 회전 생성(임의 축·Euler·Quat 변환, 6개 정적 API 및 수치 정책 A안 소유자 승인, 설계 PR #27 병합, 구현 PR #28 독립 검증 PASS·병합, main CI 성공). [설계](design/EXPANSION-03B.md). 03C TRS 합성 및 좌표계 적용(2개 정적 팩토리 및 A안 소유자 승인, 설계 PR #29 병합, 구현 PR #30 독립 검증 PASS·병합, main CI 성공). [설계](design/EXPANSION-03C.md). 03D 후보 회전 추출/TRS 분해는 사용 필요성 검토 후 소유자 승인으로 보류 확정(폐기 아님)([04A 설계 §1](design/EXPANSION-04A.md)). |
| EXPANSION-04 | 그래픽스 수학 및 투영. 04A 오른손 world→view, −Z forward 및 `Mat4.lookAt` 1개 API·수치 정책 A안(계산된 L ≤ 1e−8 거부) 소유자 승인, 설계 PR #31 병합, 구현 PR #32 독립 검증 PASS·병합, main CI 성공. [설계](design/EXPANSION-04A.md). 04B `Mat4.perspective`/`Mat4.orthographic`, 오른손 −Z forward, 명시적 두 NDC depth range 및 수치 정책 A안 권장·소유자 승인 대기. [설계](design/EXPANSION-04B.md). 04C 후보 법선 및 project/unproject 필요성 검토. |
| EXPANSION-05 | 기하학적 연산 |
| EXPANSION-06 | GLSL 스타일 수학 유틸리티 |
| 이후 | 실제 활용성 및 필요성에 따른 확장 |

모든 단계에서 발견한 결함은 해당 기능 직후에 처리한다. 별도의 마지막 결함 수정 단계는 없다. 범용 게임·렌더링·물리·텐서 엔진으로는 확장하지 않는다. 메이저 버전(2.0.0 등)은 후보일 뿐 확정되지 않았다.
