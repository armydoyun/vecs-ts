# EXPANSION-02C — Mat2/Mat3 역행렬 수치 안정성 및 정책 정렬

> 상태: 소유자 A안 및 설계에 명시된 호환성 변경 명시적 승인(2026-12-17). 설계 PR #23 병합(기준 main `f6cb2bc`, Node.js 22/24 CI 성공). 구현은 PR #24(Draft)이며 조율자 독립 검증 대기. 결과는 §6.
> 기준: main `d5d1cd885dba75a13ddebf33ee942ace0280b25e` (EXPANSION-02B2 PR #22 병합, main Node.js 22/24 CI [성공](https://github.com/armydoyun/vecs-ts/actions/runs/49989309358)).
> 대상: [ISS-11, ISS-18](../ISSUES.md), 추가 발견 EXPANSION-02C-F1. ISS-17(Mat4)은 부분 완화된 수치 한계로 별도 유지.

## 1. 현재 문제와 직접 재현

조율자는 PR #22의 추적 dist를 가져와 Node.js v24.24.0에서 실행했다. PR #22의 head와 main의 비교에서 파일 차이가 없음을 확인했다. 전체 테스트를 다시 실행한 것은 아니며 아래는 실제 재현 결과다.

| 입력 | Mat2 | Mat3 | Mat4 |
| --- | --- | --- | --- |
| `scalar(1e-200)` | Error (행렬식 underflow) | Error | 유한한 역행렬 |
| `scalar(1e200)` | 0 행렬 | NaN 대각 | 유한한 역행렬 |
| `scalar(NaN)` / `scalar(Infinity)` | 비유한 결과 반환 | 비유한 결과 반환 | RangeError |
| `scalar(Number.MIN_VALUE)` | Error | Error | RangeError |

`invert()`는 실패한 수치 후보를 실제로 receiver에 써 버리는 경우가 있다. 위 결과는 두 경로(`invert()`, `inversed`)를 직접 비교했다.

**EXPANSION-02C-F1 (ISS-11에 포함)**: `Mat3.scalar(1e-105)`의 행렬식은 약 `1e-315`로 0은 아니지만 `1 / det`는 Infinity다. `inversed`는 Infinity 대각과 NaN 비대각을 반환하고 `clone.invert()`는 약 `1.000000001518316e105`의 유한 대각을 반환한다. 기대되는 역행렬은 약 `1e105 I`. 원인은 getter가 역수 곱, 가변 경로가 직접 나눗셈을 쓰기 때문이며 둘 다 행렬식에 의존한다. 근거: 직접 실행 / `src/mat3.ts` 판독. 신규 API 결함이 아니라 기존 수치 문제. 영향: 극소 스케일의 합성·역변환 등에서 잘못된 성공과 서로 다른 경로 결과. 본 설계에서는 수정하지 않는다.

## 2. 선택지와 소유자 승인

| 선택 | 정책 | 장단점 |
| --- | --- | --- |
| **A (승인·확정)** | Mat2/Mat3를 Mat4의 부분 피벗 Gauss–Jordan + 유한성·양방향 잔차 검사 정책으로 정렬. 두 역행렬 경로를 같은 내부 계산으로 통합 | 클래스 간 일관성, 극단 스케일 개선, 잘못된 결과 반환 방지 우선. 기존 NaN 반환/반올림 비트/서브클래스 훅이 바뀌고 일부 가역 입력도 거부할 수 있음. |
| B | 기존 수반행렬 계산을 평상시 그대로 유지하고 극단 입력에만 검증·대체 경로 적용. 비유한 반환 정책도 기존처럼 유지하거나 개별 결정 | 통상 입력의 비트 호환·속도 보존 가능성이 있으나 두 산술 경로를 관리해야 하고 실패 정의와 클래스 간 예외 정책의 불일치가 남는다. |
| C | 기존 동작을 유지하고 한계를 명시, 수정 보류 | 완전한 기존 호환. 알려진 역변환 문제를 둔 채 공간 변환 기능을 시작하는 위험을 소유자가 명시적으로 수용해야 한다. |

소유자는 2026-12-17 “A안으로 진행하자. 설계에 명시된 호환성 변경을 승인할게.”라고 명시적으로 승인했다. A는 **호환성 파괴를 포함하는 결함 수정**이다. 승인 범위는 (1) 비유한 입력·수치 실패·잔차 초과에서 RangeError, (2) 정확히 0인 계산 피벗에서 기존 Error, (3) 기존 반올림·signed zero·adjugate/코팩터 및 determinant override 호출 경로를 더 이상 보장하지 않음, (4) 매우 나쁜 조건수 또는 표현 범위의 문제로 실제 가역행렬의 거부 가능성이다. 공개 메서드 이름과 타입, 가변/불변 반환 계약, 행 우선·열벡터 규약은 보존한다. 새 버전·배포는 별도 소유자 결정이다. 단순 문서 병합 자체는 위 정책의 자동 승인으로 간주하지 않는다.

## 3. 승인된 구현 계약 (A)

- `Mat2.invert()` / `Mat3.invert()`: receiver를 성공 시에만 역행렬로 바꾸고 자기 자신 반환. `inversed`: 원본 불변, 독립된 새 객체 반환. 양쪽은 차원별 하나의 비공개 계산을 사용하여 같은 입력에 동일한 결과 또는 예외를 낸다.
- 유한 입력을 먼저 검사한다. NaN 또는 ±Infinity가 있으면 `RangeError`. 계산된 피벗이 정확히 0(±0 포함)이면 기존 메시지 `Error("This matrix is singular and cannot be inversed.")`. 절대/상대 epsilon 피벗 판정과 determinant 기반 거부를 도입하지 않는다.
- 확장 행렬 [A | I]에서 열마다 남은 행 중 절댓값 최대를 피벗으로 선택(동률은 첫 행), 행 교환, 피벗으로 직접 나누기, 다른 행 소거. `1 / pivot` 선계산 금지. 각 열 후 작업 버퍼 성분 유한성 확인. 비유한 중간값/후보는 RangeError(유한한 참 역행렬을 갖더라도 계산 실패 가능).
- 후보 X의 잔차는 원본 A로부터 직접 `r = max(maxAbs(A·X − I), maxAbs(X·A − I))`를 계산한다. Mat4의 기존 품질 한계와 동일한 `r <= 1e-6`인 경우만 수락하며 NaN 및 Infinity를 거부한다. 양방향 검사 완료 전 원본에 기록하지 않는다. 이 값은 특이성 판정 및 전방 오차의 보증이 아니다. 반올림·중간 overflow·underflow·ill-conditioning 때문에 오판/거부 가능성이 남는다. 모든 유한 가역행렬 성공 및 모든 특이행렬 거부를 약속하지 않는다.
- 각 차원의 고정 크기 버퍼(2×4, 3×6) 및 고정 상한을 사용한 단순 내부 구현을 우선한다. Mat4의 구현 구조/실패 계약을 참조하되 Mat4 자체는 변경하지 않는다. 임의 NxN 공개 클래스, 상속, 동적 추상화, 외부 의존성, 조건수·rank·SVD API는 추가 금지. 작업 버퍼를 재사용한다면 모든 성분을 매 호출 초기화하고 실패 후 재호출을 검증한다.
- `determinant`, `adjugate`, `cofactorMatrix`, `getMinor/getCofactor`, 노름, 산술, 좌표 변환 및 나머지 API는 변경 금지. 특히 determinant의 overflow/underflow는 그대로 자연스러운 표현 범위 한계이며 역행렬 판정과 분리한다. 행렬 저장 레이아웃과 package exports 유지.

## 4. 검증 및 기존 계약의 승인된 갱신

1. **먼저 실패 테스트 작성/실행**: ISS-11의 양극단, F1의 getter/in-place 불일치, ISS-18의 비유한 입력. 각 경로 모두 검사. 기존 회귀 테스트의 실패를 숨기지 말고 기준과 실패 이유 기록.
2. `tests/matrix-contracts.test.mjs`는 현재 underflow 예외와 overflow의 0/NaN을 의도적으로 고정한다. 승인 A에서 역행렬 기대값만 유한한 역행렬로 교체하고 determinant 0/Infinity 관찰은 유지한다. 기존 일반 산술·정상 역행렬·near singular·노름·인덱스 테스트를 보존.
3. `tests/performance-contracts.test.mjs`는 Mat3의 adjugate 직접 나눗셈/역수 곱의 비트, NaN 무예외, override 읽기 횟수를 기존 보호 계약으로 못박았다. 승인 A에서만 해당 계약을 새 수치 일치·예외·원본 불변 및 역행렬 내부 계산이 override에 의존하지 않음으로 대체한다. 조정한 각 assertion과 사유를 PR에 표기한다. 직접 호출한 adjugate/minor/cofactor 및 서브클래스 공개 동작, 저장 타입 테스트는 유지한다. 테스트 삭제나 무관한 허용 오차 완화로 실패를 은폐하지 않는다.
4. 정상 입력: identity, 비대칭 손 계산 사례, 순열/행 교환(작은 첫 피벗 포함), 고정 시드 잘 조건화된 행렬. 독립적인 해석적 또는 별도 참조(예: 작은 정수행렬의 정확한 정수/유리수 역원)와 양방향 잔차, receiver/결과 독립성을 확인한다. 참조 구현이 제품의 메서드를 재사용하지 않도록 한다.
5. 극단 입력: 1e±200 I, 1e-105 I(Mat3), 극소 유한 피벗(작다는 이유만으로 거부하지 않음), 혼합 크기의 해석적 대각 역원 등. 기대값이 1e-200인 경우 절대 오차 1e-6 같은 비교로 0을 통과시키지 말고 성분별 상대 오차와 비영·유한성을 확인한다.
6. 실패 입력: 영행렬, 중복 행/열, 정확한 정수 종속 행렬, 비유한 각 위치, MIN_VALUE I(역원 표현 불가), 중간 연산 비유한, 잔차 초과 후보. 가능한 경우 한쪽 잔차만 통과하는 사례로 양방향 검사를 구분한다. 작은 피벗 또는 높은 조건수 자체를 오류 조건으로 쓰지 않는다. 일관된 두 호출 형태와 실패 전후의 비트 단위 원본 불변, 실패 뒤 정상 호출을 확인한다.
7. 기존 near-singular 테스트의 성공 조건을 검토하되 실제 잔차와 참조 결과를 기록하고 허용 오차를 유리하게 늘리지 않는다. 정확한 특이성이나 모든 가역행렬의 수용을 증명했다고 보고하지 않는다.
8. `npm ci`, `npm run typecheck`, `npm test`, `npm run verify`, `npm run test:known`, Node 22/24 CI. dist 재현성, tarball, 소비자 타입 및 모듈 초기화. 기존 벤치마크로 Mat2/Mat3 invert/inversed를 기준 main과 비교(동일 환경·교대 측정, 방법·원시 결과와 불확실성 기록). 성능 감소가 유의미하면 검토하되 정확성 조건 제거로 속도를 맞추지 않는다. 측정 전에 성능 주장 금지.
9. README, CONTRACTS, ISSUES, CURRENT, HANDOFF, ROADMAP, MIGRATION 및 설계 결과 갱신(기존 호환성 변경의 마이그레이션 안내 포함). ISS-11은 재현 범위 수정과 남은 극단 수치 한계를 구분하고, ISS-18은 승인한 정책 정렬 이후 해결로 기록한다. ISS-17은 변경하지 않는다. 기존 등록된 결함 assertion은 건드리지 않는다.

## 5. 실행 절차

설계 PR은 문서만 변경한다. 소유자는 A 및 호환성 범위를 명시적으로 승인했다. 설계 PR #23 병합 후 최신 main에서 별도의 구현 Draft PR 하나를 만든다. Mat2/Mat3의 계산 정책이 같고 테스트·문서가 공통이므로 승인된 A는 한 작업 단위로 구현한다. 최초 커밋과 Draft PR을 full test 전에 올리고 테스트 순서 및 실제 결과를 보고한다. 모든 발견 문제는 DEVELOPMENT.md §7 형식으로 기록한다. 조율자 독립 검증과 수정·병합 이후 EXPANSION-03 설계를 시작한다.

## 6. 구현 결과 (PR #24)

**구현.** `src/mat2.ts`(2×4)와 `src/mat3.ts`(3×6)에 비공개 모듈 함수 `invertInto(source, out)`와 `inverseResidual`을 추가했다. `Mat4`와 같은 구조이며 `Mat4`는 변경하지 않았다. `invert()`와 `inversed`는 이 함수만 호출한다(`out`이 receiver이거나 새 객체). 작업 버퍼는 모듈 수준 `Float64Array`이며 호출마다 모든 성분을 다시 쓴다. 후보는 검사가 끝난 뒤에만 `out`에 쓰므로 실패 시 원본은 비트 단위로 같다. `determinant`, `adjugate`, `cofactorMatrix`, `getMinor`, `getCofactor`와 나머지 API는 바꾸지 않았다.

**수정 전 재현.** 새 파일 `tests/matrix-inverse-stability.test.mjs`(27개, `npm test`와 `verify` 목록에 등록)를 구현 전에 `f6cb2bc` 위에서 실행했고 15개가 실패했다: `1e-200 I`/`1e200 I`, 비유한 입력 모든 위치, `Number.MIN_VALUE I`, `Mat3`의 두 경로 불일치(F1 `Mat3.scalar(1e-105)` 포함), 혼합 크기 대각, 실패 후 원본 불변과 재호출, 반환 객체 독립성, determinant/adjugate override 비의존. 구현 후 27개 모두 통과했다. 참조는 제품 코드를 쓰지 않는다: BigInt 유리수 Gauss–Jordan(작은 정수 행렬), 해석적 대각 역원, 원본 행렬로 직접 계산한 잔차. 극소 기댓값은 성분별 상대 오차와 유한·비영 여부로 비교한다.

**기존 계약 갱신(승인 A 범위에서만).**

| 파일 | 교체한 assertion | 사유 |
| --- | --- | --- |
| `matrix-contracts.test.mjs` | `1e-200 I`의 역행렬이 `Error`, `1e200 I`의 역행렬이 0(Mat2)/`NaN`(Mat3) | 유한한 해석적 역행렬(`1e200 I`, `1e-200 I`)로 교체. determinant `0`/`Infinity` 관찰과 원본 불변 assertion은 유지 |
| `performance-contracts.test.mjs` | Mat3 역행렬의 나눗셈/역수 곱 비트 | 두 경로가 같은 비트라는 계약으로 교체 |
| 같은 파일 | `NaN` 행렬식에서 예외 없음 | `NaN` 성분은 `RangeError`, 원본 불변 |
| 같은 파일 | 특이 행렬은 adjugate를 읽지 않음 | override 읽기 0회로 유지. `1e-200 I`는 이제 성공이므로 특이 목록에서 제외하고 성공 assertion 추가 |
| 같은 파일 | adjugate 1회/cofactor 9회 읽기 | 역행렬은 adjugate/cofactor를 읽지 않음(0회). 정수 결과 비교는 반올림 오차 때문에 `Math.round` 후 비교 |
| `tests/package-readme.mjs`, README | `[...inversed]`의 정확한 정수 | 반올림 후 비교로 변경(`-23.99999999999998` 등). 허용 오차 완화가 아니라 출력 방식의 정직한 표기 |

일반 산술, 정상 역행렬(`1e-12` 허용 오차 비교), near-singular(`2⁻³⁰`), 노름, 인덱스, 직접 호출한 `adjugate`/minor/cofactor와 서브클래스 `get` 호출 테스트, 저장 타입 테스트는 그대로 통과한다. `tests/known-bugs.test.mjs`와 등록부는 건드리지 않았다.

**검증 순서와 결과(Node.js v22.23.5, 로컬).** 최초 커밋(재현 테스트)과 제품 코드 커밋 후 Draft PR을 먼저 열었다. 이후 `npm ci`, `npm run typecheck`, `npm test`(679 통과, 0 실패), `npm run verify`(dist 재현성, tarball 설치, 소비자 타입·모듈 초기화, README 예제 포함 모두 성공), `npm run test:known`(통과)을 실행했다. 첫 `verify`는 README 예제의 정확한 정수 기대 때문에 실패했고 위 표대로 고쳤다. Node 22/24 CI 결과는 PR에 기록한다.

**벤치마크.** `node benchmarks/run.mjs --baseline-ref f6cb2bc177fe8aef53db5a5633fb908e1851d939 --filter '^Mat[23]\.(invert|inversed)$|Mat3\.clone \+ invert' --rounds 7 --samples 9`. 4코어 Xeon 2.1GHz, Node v22.23.5, 기준/후보를 라운드별 교대로 프로세스 분리 측정. 원시 JSON은 영구 보관하지 않았다(요약만 기록).

| case | base ns/op | cand ns/op | cand/base | 라운드 비 | 판정 |
| --- | --- | --- | --- | --- | --- |
| Mat2.invert | 7.0 | 112 | 16.0 | 13.7–17.0 | 느려짐 |
| Mat2.inversed | 39.8 | 141 | 3.54 | 2.98–4.02 | 느려짐 |
| Mat3.invert | 1154 | 252 | 0.218 | 0.200–0.241 | 빨라짐 |
| Mat3.inversed | 1176 | 956 | 0.813 | 0.695–0.943 | 빨라짐 |
| Mat3.clone + invert | 2069 | 958 | 0.463 | 0.405–0.487 | 빨라짐 |

결과 다이제스트가 모두 다르며(`run.mjs`는 종료 코드 2) 승인된 비트 변경 때문이다. 이 값은 이 환경과 이 벤치마크 입력에 대한 측정이며 일반 성능 주장이 아니다. `Mat2`는 두 성분 곱으로 끝나던 연산이 버퍼 소거와 두 방향 잔차 검사를 하므로 절대 약 100 ns 느려졌다. 정확성 검사는 줄이지 않았다. `Mat2`를 풀어 쓴 전개 구현으로 되돌릴 수 있지만 범위 밖 판단이므로 소유자/조율자의 결정이 필요하다.

**남은 한계.** 잔차 `1e-6`은 품질 기준이며 특이성 판정이 아니다. 모든 특이 행렬의 거부(정확히 종속이어도 `Mat3(1..9)`는 반올림 피벗 때문에 `Error`가 아닌 `RangeError`), 모든 유한 가역 행렬의 성공(표현 불가능한 역원, 중간 overflow, 큰 조건수)을 보장하지 않는다. 양방향 잔차 중 한쪽만 통과하는 입력은 공개 API만으로 구성하지 못해 양방향 검사의 단독 구분 테스트는 없다(코드 경로는 `Mat4`와 동일). ISS-17은 변경하지 않았다.
