# 문제 목록

RECOVERY 종료 시점(기준 `main` 31286f4)에 남은 문제를 현재 코드, 공개 타입, 기존 테스트, 설계 문서를 근거로 분류한다. 분류 기준은 [DEVELOPMENT.md §5](DEVELOPMENT.md#5-변경-분류와-이슈-구분)다. 새로운 전수 연구는 하지 않았다.

- **실행 가능한 결함 등록부는 [scripts/known-defects.mjs](../scripts/known-defects.mjs)와 [tests/known-bugs.test.mjs](../tests/known-bugs.test.mjs)이며 이 문서로 대체되지 않는다.** 이 문서는 등록부 밖의 정책·수치·개선 항목까지 포함한 사람이 읽는 목록이다.
- 근거 수준: **실행**(이번 작업에서 빌드된 `dist/`로 직접 실행), **기록**(기존 설계 문서가 실행으로 확인한 것을 인용), **코드**(소스를 읽어 확인), **가설**(재현 못함).
- 이번 PR은 이 항목 중 어느 것도 수정하지 않는다. 라벨 `ISS-nn`은 이 목록 안의 참조용이며 결함으로 확정되면 `VEC-nnn`을 부여해 등록부에 추가한다.

## 1. 확인된 결함

| ID | 문제 | 근거 | 상태 |
| --- | --- | --- | --- |
| VEC-008 | `Quat.conjugate()`는 켤레가 아니라 역원 `q*/|q|²`을 `this`에 저장하고, `Quat.conjugated`는 켤레를 반환한다. `Quat(1,2,3,4)`에서 x 성분이 `-0.0333…`와 `-1`로 다르다. 단위 쿼터니언에서만 일치한다. | 실행: `npm run test:known` 실패(11건 검증기 통과). 소스 `src/quat.ts`의 주석이 "기존 동작"임을 명시. [RECOVERY-03A](design/RECOVERY-03A.md) | **해결(EXPANSION-01A, B안).** [설계](design/EXPANSION-01A.md) · [마이그레이션](MIGRATION.md) |

| VEC-010 | `Vec3/Vec4.reflect`가 누락된(`undefined`) `z`/`w`에서 갱신 시 `NaN`을 만든다. `Vec3(1,2,3).reflect({x:0,y:1})`은 `[1,-2,NaN]`. 원래 `EXPANSION-01C-F1`. | 실행: 기존 빌드 `7ad3250` 재현. [EXPANSION-01C-FIX](design/EXPANSION-01C-FIX.md) | **해결(EXPANSION-01C-FIX).** 입력을 `VecLike`로 확장하고 `?? 0` 적용 |
| VEC-011 | `Vec3/Vec4.project`가 누락된 `z`/`w`에서 모든 성분이 `NaN`이 된다. `Vec4(1,2,3,4).project({x:0,y:1})`은 `[NaN,NaN,NaN,NaN]`. | 실행: 기존 빌드 `7ad3250` 재현. [EXPANSION-01C-FIX](design/EXPANSION-01C-FIX.md) | **해결(EXPANSION-01C-FIX).** 같은 수정 |

RECOVERY-02A~03A에서 VEC-001~007, VEC-009는 해결되어 정상 회귀 테스트에 포함되어 있다. 최초 등록 9건 중 8건 해결이다. EXPANSION-01A에서 VEC-008도 해결되어 등록부는 비어 있다(최초 등록 9건 모두 해결). VEC-010, VEC-011은 EXPANSION-01C-FIX에서 확인·해결되어 정상 회귀 테스트로 검증하며 실행 가능한 등록부에는 남기지 않았다.

## 2. API 정책 문제

동작은 문서화되고 테스트로 고정되어 있으나 이름·반환 타입·정책이 불합리하거나 클래스 간에 일관되지 않는 항목이다. 모두 변경에 소유자 결정이 필요하다.

| ID | 문제 | 근거 | 선택지(요약) |
| --- | --- | --- | --- |
| ISS-01 | **해결(EXPANSION-01B, 소유자 승인 호환성 파괴).** `Vec3.angleTo`/`Vec4.angleTo`가 같은 각을 3·4개 성분에 반복한 벡터를 반환했다. 이제 `Vec2/3/4.angleTo`는 모두 부호 없는 각도(라디안 `number`)이며 계산은 스케일링한 `atan2(|a ∧ b|, a · b)`다. 기존 `acos` 구현의 거의 평행 입력의 0 반올림과 극단적 크기의 `NaN`도 같이 해결됐다. | 실행 / [EXPANSION-01B](design/EXPANSION-01B.md), [마이그레이션](MIGRATION.md) | 해결: 선택지 (b) |
| ISS-02 | **해결(EXPANSION-01C, 소유자 승인 호환성 파괴).** `equals` 정책이 클래스마다 달랐다(`Vec2`/`Vec3`는 `epsilon` 기본 1e-6의 엄격한 `<` 근사 비교, `Vec4`와 정수 벡터는 `===`). 이제 여섯 클래스 모두 `equals(vec)`는 `===` 정확 비교이고 `equalsApprox(vec, epsilon = 1e-6)`가 포함 경계의 성분별 절대 오차 비교다. | 실행 / [EXPANSION-01C](design/EXPANSION-01C.md), [마이그레이션](MIGRATION.md) | 해결: 별도 이름으로 분리하고 기존 `equals`를 정확 비교로 변경 |
| ISS-03 | **해결(EXPANSION-01D, 소유자 승인 호환성 파괴).** 행렬 `norm`은 첫 행의 길이, `norm1`은 모든 성분 절댓값 합, `normInf`는 최대 절댓값이었다. 이제 `norm`은 `frobeniusNorm`의 별칭, `norm1`은 최대 열 절댓값 합, `normInf`는 최대 행 절댓값 합이며 `frobeniusNorm`은 `Math.hypot`으로 극단적 유한 크기에서도 유지된다. | 실행 / [EXPANSION-01D](design/EXPANSION-01D.md), [마이그레이션](MIGRATION.md) | 해결: 선택지 (b) |
| ISS-04 | **해결(EXPANSION-01D, 소유자 승인 새 예외 정책).** `Mat2/Mat3`의 `get`/`set`/`getRow`/`getColumn`과 `Mat3.getMinor`/`getCofactor`가 범위 밖 인덱스를 검증하지 않아 다른 행을 읽고 쓰거나 `undefined`·임의의 값을 반환했다. 이제 각 인덱스가 `0 ≤ index < 차원`인 정수가 아니면 `RangeError`이며 `set`은 검증 후에만 쓴다. | 실행 / [EXPANSION-01D](design/EXPANSION-01D.md), [마이그레이션](MIGRATION.md) | 해결: `RangeError` |
| ISS-05 | 정적 Manhattan 거리 이름이 일관되지 않는다. `Vec2`/`IntVec2`는 `manhattanDistance`, `Vec3/4`와 `IntVec3/4`는 `distanceManhattan`(+`distanceTaxicab`)이다. 인스턴스는 `manhattanDistance` 계열이다. | 코드: `grep` 결과 `src/*.ts` | 별칭을 추가해 일관성 확보(호환 추가). 기존 이름 제거는 호환성 파괴 |
| ISS-06 | 정수 벡터의 `normalize`/`normalized`는 정규화 후 floor를 적용하므로 거의 모든 입력이 영벡터가 된다. 실행: `IntVec3(3,4,0).normalized`와 `IntVec3(1,1,1).normalized`가 모두 `(0,0,0)`이다. | 실행 / 코드 `src/int-vec3.ts:287` / 기록 [RECOVERY-03B](design/RECOVERY-03B.md) | 의미 정의(축 정렬 입력만 유효 등), 반환 제거, 실수 변환 안내. 정수 정규화의 새 정책은 소유자 승인 필요 |
| ISS-07 | 정수 연산·혼합 차원 정책: 정수 벡터는 저장 시 floor와 Int32 2³² 모듈로 변환을 하고, 회전·보간은 실수로 계산 후 저장해 실수 클래스와 1 차이가 날 수 있다. 혼합 차원의 누락 성분은 `add/sub/dot`에서 0, `mul/div/mod`에서 1이다. | 기록 [RECOVERY-03B](design/RECOVERY-03B.md), [CONTRACTS](CONTRACTS.md) | 현재 정책을 승인된 정책으로 유지하는 것이 기본. 변경은 별도 설계와 승인 |
| ISS-08 | 파싱·수치 입력 정책: `fromString`은 정확히 `"(x, y, z)"` 형식(쉼표 뒤 공백)을 가정한다. 실행: `Vec3.fromString("(1,2,3)")`은 `(1, NaN, NaN)`, `"1, 2, 3"`은 `(NaN, 2, NaN)`을 오류 없이 반환한다. 생성자의 NaN/Infinity 입력 정책도 없다. | 실행 / 코드 `src/vec3.ts:27` 외 6곳 | 엄격한 오류 vs 관대한 파서 vs 현재 유지. 예외 정책이므로 소유자 승인 필요 |
| ISS-18 | **해결(EXPANSION-02C, 정책 정렬).** 클래스 간 비유한 역행렬 정책 불일치였다. `Mat2`/`Mat3`의 `inversed`/`invert`는 비유한 성분에서 `NaN` 행렬을 반환했다. 소유자가 A안을 승인해 두 클래스를 `Mat4`와 같은 정책(`RangeError`, 정확히 0 피벗은 기존 `Error`, 실패 시 원본 불변)으로 정렬했다. 호환성 파괴 변경이며 [MIGRATION](MIGRATION.md#mat2mat3-역행렬이-mat4-정책으로-바뀌었다-expansion-02c-iss-11-iss-18)에 있다. | 실행(수정 전 재현, 수정 후 `tests/matrix-inverse-stability.test.mjs`) / [EXPANSION-02C](design/EXPANSION-02C.md) |

## 3. 수치 안정성 문제

모두 극단적 입력의 경계 정책이 없는 항목이다. 일반 입력은 회귀 테스트가 독립 공식으로 검증한다.

| ID | 문제 | 근거 |
| --- | --- | --- |
| ISS-09 | `Vec3.slerp`의 극단적 반평행(거의 180°) 입력에서 외적 상쇄로 접선 방향 오차가 생길 수 있다. 02C는 최대 성분 스케일링과 subnormal 처리를 적용했으나 극한 경계의 공통 정책은 없다. | 기록 [RECOVERY-02C](design/RECOVERY-02C.md), [RECOVERY-02D](design/RECOVERY-02D.md) |
| ISS-10 | `Quat.rotateVec3`가 subnormal 벡터 입력에서 상대 오차가 크다(극소 크기 `qvq*` 계산). | 기록 [RECOVERY-03A](design/RECOVERY-03A.md), [RECOVERY-02D](design/RECOVERY-02D.md). 이번 작업에서는 재실행하지 않음 |
| ISS-11 | **재현 범위 해결(EXPANSION-02C), 극단 수치 한계는 남음.** 해결: `Mat2`/`Mat3`의 `1e-200 I`(예외), `1e200 I`(0/NaN 대각), `Mat3.scalar(1e-105)`(F1: getter는 Infinity/NaN, `invert`는 다른 값)가 모두 유한한 해석적 역행렬(`1e200 I`, `1e-200 I`, `1e105 I`)을 같은 값으로 반환한다. 특이성을 `determinant === 0`으로 판정하지 않는다. 남은 한계: 모든 특이 행렬을 정확히 판별하지 않고(epsilon 없음, 잔차 `1e-6`은 결과 품질 기준), 모든 유한 가역 행렬의 성공을 보장하지 않는다(역원이 표현 불가능한 `Number.MIN_VALUE I`, 중간 overflow, 매우 큰 조건수는 `RangeError`). 결과 비트는 이전과 다르다. ISS-17(`Mat4`)은 별도로 유지한다. | 기록 [RECOVERY-03C](design/RECOVERY-03C.md#표본과-수치-한계) / 실행 [EXPANSION-02C](design/EXPANSION-02C.md) |
| ISS-12 | `Quat.slerp`가 비단위 입력을 어떻게 다루는지의 계약이 없다. 코드는 `dot < 0`이면 끝 쿼터니언 부호를 바꿔 짧은 경로를 택한다. 실행: `slerp((0,0,0,2),(0,0,0,4),0.5)`는 `(0,0,0,1)`로 크기가 보간되지 않고 단위화된다. `q`와 `-q`의 동등성, 비단위·영 쿼터니언, 극단 각 정책이 명세되지 않았다. | 실행 / 코드 `src/quat.ts:144` / 기록 [RECOVERY-03A](design/RECOVERY-03A.md) |
| ISS-17 | **부분 완화(EXPANSION-02A 후속 보완).** `Mat4.invert`/`inversed`는 epsilon 없이 정확히 `0`인 피벗만 특이로 판정한다. 그 결과 `Mat4(1,2,3,4, 5,6,7,8, 6,8,10,12, 9,1,2,3)`(`determinant === 0`)이 성분 최대 `≈4.5e15`, `maxAbs(A·X−I)` = 3, `maxAbs(X·A−I)` ≈ 8.34인 잘못된 역행렬을 성공으로 반환했다. 이제 소거 후 두 방향 잔차가 비유한 값이거나 `1e-6`을 넘으면 `RangeError`로 거부하고 원본을 보존한다(결과 품질 기준이며 특이성 판정이 아니다). **남은 한계:** 모든 특이행렬의 거부는 보장하지 않고(잔차 계산의 반올림), 조건수가 대략 `1e9`~`1e10`을 넘는 가역 행렬도 거부될 수 있으며, 극단 혼합 스케일 `Mat4(1e-200,0,0,0, 0,1,0,0, 0,0,1,0, 1e200,0,0,1).inversed`는 `RangeError`가 아니라 영 피벗 `Error`다. | 실행 / [EXPANSION-02A-F1](design/EXPANSION-02A.md). 추가 선택지(소유자 결정): 상대 피벗 임계값(새 수치 정책), `condition`/`rank` 질의 추가 |

## 4. 개선 후보

| ID | 항목 | 근거 |
| --- | --- | --- |
| ISS-13 | 남은 성능 후보: Quat 임시 할당, Mat3 저장소, `getMinor` 반복 계산. 효과가 측정되기 전에는 채택하지 않는다. 이전 측정에서 정수 벡터의 중복 `Math.floor` 제거는 효과가 검출되지 않아 미채택이다. | 기록 [RECOVERY-04B](design/RECOVERY-04B.md). 측정은 Node.js 한 환경 |
| ISS-14 | `exports` 정책: 현재 `exports` 필드가 없고 deep import가 열려 있다. 도입하면 deep import가 막히므로 호환성 파괴다. | 기록 [RECOVERY-05](design/RECOVERY-05.md#공개-경로-호환성) |

## 5. 미검증 범위

| ID | 항목 | 상태 |
| --- | --- | --- |
| ISS-15 | Minecraft Bedrock 런타임의 실제 동작, 좌표·카메라·Euler 규약과의 변환, Bedrock에서의 성능은 검증하지 않았다. Node.js 22/24에서의 결과로 단정하지 않는다. | 미검증 |
| ISS-16 | 실제 브라우저 번들러(webpack/Vite/esbuild 등)와 CommonJS 소비자는 검증하지 않았다. 검증된 것은 Node ESM과 TypeScript의 NodeNext·Bundler 해석뿐이다. | 미검증 |

미결 소유자 사항(결함·정책이 아님): 라이선스(README MIT 대 package.json ISC, LICENSE 파일 없음), 버전, 실제 npm 배포. [DEVELOPMENT §4](DEVELOPMENT.md#4-호환성과-버전-정책).

## 6. EXPANSION-01 첫 작업 후보와 수정 순서

확정된 결함의 수정 예정 순서(확정된 것은 현재 한 건)와 미결 사항을 구분한다.

| 순서 | 항목 | 상태 |
| --- | --- | --- |
| 1 | VEC-008 | **완료(EXPANSION-01A).** 선택지 비교는 [EXPANSION-00 §5](design/EXPANSION-00.md#5-vec-008-해결-방향-비교), 구현은 [EXPANSION-01A](design/EXPANSION-01A.md). |
| 1 | ISS-01 | **완료(EXPANSION-01B).** [설계](design/EXPANSION-01B.md). |
| 1 | ISS-02 | **완료(EXPANSION-01C).** [설계](design/EXPANSION-01C.md). |
| 1 | VEC-010, VEC-011 | **완료(EXPANSION-01C-FIX).** [설계](design/EXPANSION-01C-FIX.md). |
| 1 | ISS-03, ISS-04 | **완료(EXPANSION-01D).** [설계](design/EXPANSION-01D.md). |
| 이후 | ISS-05~08 | 소유자 결정이 필요한 API 정책. 결정되면 EXPANSION-01 안에서 기능 단위로 분리해 설계하고, 결정 전에는 결함으로 등록하지 않는다. |
| 이후 | ISS-09, ISS-10, ISS-12, ISS-17 | 연산별 수치 계약 설계 후 처리. ISS-11은 EXPANSION-02C에서 재현 범위를 해결했다. |
| 완료 | ISS-18, ISS-11(재현 범위) | **EXPANSION-02C.** [설계](design/EXPANSION-02C.md). |
| 측정 후 | ISS-13 | 측정으로 효과가 확인될 때만. |

이 순서는 제안이다. 새 결함이 확인되면 [개발 사이클](DEVELOPMENT.md#6-기능-및-결함-개발-사이클)에 따라 다음 기능보다 먼저 처리한다.
