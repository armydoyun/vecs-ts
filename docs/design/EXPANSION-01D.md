# EXPANSION-01D 행렬 노름 및 인덱스 접근 정책 (ISS-03, ISS-04)

기준은 PR #16(EXPANSION-01C-FIX)이 병합된 `main`의 `683425d`다. 소유자는 이 프롬프트로 행렬 노름의 의미 변경(호환성 파괴)과 인덱스 `RangeError` 정책을 승인했다. 패키지 버전(1.6.0), 라이선스, 배포는 변경하지 않았다. 변경 파일은 `src/mat2.ts`, `src/mat3.ts`, `tests/matrix-contracts.test.mjs`, 빌드 산출물 `dist/mat2.*`, `dist/mat3.*`와 문서뿐이다.

## 기존 문제와 직접 재현

기존 빌드(`683425d`의 `dist/`)를 Node로 직접 실행했다.

| 입력 | 실제 | 기대 |
| --- | --- | --- |
| `Mat3(0,0,0, 1,2,3, 4,5,6).norm` | `0` | `√91 ≈ 9.5394` |
| `Mat2(0,0, 3,4).norm` | `0` | `5` |
| 같은 `Mat3`의 `norm1` | `21` | `9` (열합 5, 7, 9) |
| 같은 `Mat3`의 `normInf` | `6` | `15` (행합 0, 6, 15) |
| `Mat2(0,0, 3,4)`의 `norm1` / `normInf` | `7` / `4` | `4` / `7` |
| `Mat2`·`Mat3` 모든 성분 `1e200`의 `frobeniusNorm` | `Infinity` | `2e200` / `3e200` |
| 모든 성분 `1e-200`의 `frobeniusNorm` | `0` | `2e-200` / `3e-200` |
| `Mat2(Number.MIN_VALUE,0,0,0).frobeniusNorm` | `0` | `5e-324` |
| `Mat2(1,2,3,4).get(0, 2)` / `Mat3.get(0, 3)` | `3` / `4` (다음 행의 성분) | `RangeError` |
| `set(0, 2, 99)` / `Mat3.set(0, 3, 99)` | 다음 행의 성분을 변경 | `RangeError`, 변경 없음 |
| `get(0.5, 0)`, `set(0.5, 1, 7)` | 선형 인덱스 `1`로 읽고 씀 | `RangeError` |
| `get(1, -1)` | `2` (이전 행의 마지막 성분) | `RangeError` |
| `get(NaN, 0)` | `undefined` | `RangeError` |
| `Mat2.getRow(2)`, `getColumn(5)`, `Mat3.getRow(3)` | `undefined`로 채운 배열 | `RangeError` |
| `Mat3.getColumn(-1)` | `[undefined, 3, 6]` | `RangeError` |
| `Mat3.getMinor(5, 5)`, `getCofactor(-1, 0)`, `getMinor(0.5, 0)`, `getMinor('1', 1)` | 임의의 숫자(`93`, `3`, `-3`, `-291`) | `RangeError` |

## 승인된 계약

`A`는 `n × n` 행렬(`n = 2, 3`), `a_ij`는 성분이다.

| getter | 정의 |
| --- | --- |
| `frobeniusNorm` | `√(Σ a_ij²)` |
| `norm` | `frobeniusNorm`의 별칭. **유도 2-노름(최대 특이값)이 아니다.** |
| `norm1` | `max_j Σ_i |a_ij|` (최대 열 절댓값 합) |
| `normInf` | `max_i Σ_j |a_ij|` (최대 행 절댓값 합) |

- getter 이름과 반환 타입 `number`는 그대로다. `norm1(A) = normInf(Aᵀ)`이고 `frobeniusNorm`은 전치 불변이다.
- 유도 2-노름, 특이값 분해, 고윳값, 별도의 entrywise 노름 API는 추가하지 않았다.
- `get(i, j)`, `set(i, j, v)`, `getRow(row)`, `getColumn(col)`, `Mat3.getMinor(i, j)`, `Mat3.getCofactor(i, j)`의 각 인덱스는 `Number.isInteger`를 만족하고 `0 ≤ index < n`이어야 하며 아니면 `RangeError`다. 행과 열을 각각 검사한다(선형 인덱스 검사가 아니다). 음수, 소수, `NaN`, `±Infinity`, 문자열·`null`·`undefined`·`boolean`·`bigint`·객체 등 숫자가 아닌 값, 누락된 인수를 거부하며 `-0`은 유효한 `0`이다. 숫자 문자열은 변환하지 않는다.
- `set`은 두 인덱스를 모두 검증한 뒤에만 성분을 쓴다. 실패한 호출은 행렬을 바꾸지 않는다. `set`의 `value`는 검증하지 않는다(기존과 동일). 반환 타입은 `void`다.
- `getRow`/`getColumn`은 이전처럼 매번 독립 배열을 반환한다.

## 수치 안정성과 비유한 입력

- `frobeniusNorm`은 `Math.hypot`에 고정 차원 성분을 직접 전달해 계산한다. 배열, iterator, 임시 행렬을 만들지 않는다. `1e200`, `1e300`, `1e-200`, `1e-300`, `1e-310` 수준의 유한 입력과 `Number.MIN_VALUE`에서 실제 노름이 표현 가능하면 `Infinity`나 `0`이 되지 않는다. `Math.hypot`이 정확히 반올림된 결과를 보장하는 것은 아니며 테스트는 상대 오차 `1e-14` 이내임을 확인한다. 실제 노름이 `Number.MAX_VALUE`를 넘으면 `Infinity`다.
- `norm1`, `normInf`는 직접적인 `Math.abs` 합과 `Math.max`다. 합이 표현 범위를 넘으면 `Infinity`가 된다.
- 비유한 입력은 JavaScript 산술 의미를 따르며 새 예외는 없다. `Math.hypot`은 `Infinity`가 `NaN`보다 우선하므로 `frobeniusNorm`/`norm`은 `NaN`과 `Infinity`가 함께 있으면 `Infinity`, `NaN`만 있으면 `NaN`이다. `Math.max` 기반의 `norm1`/`normInf`는 `NaN`을 전파하므로 `NaN`이 있으면 `Infinity`가 있어도 `NaN`이다(`NaN`이 없는 `±Infinity`는 `Infinity`). 이 불일치는 각 JavaScript 연산의 의미를 그대로 따른 결과다.

## 유효 인덱스 동작의 호환성

- 유효한 `(i, j)`의 `get`/`set`/`getRow`/`getColumn`/`getMinor`/`getCofactor` 결과는 이전과 같다. 두 차원의 모든 유효 좌표를 테스트로 확인했다. `adjugate`, `cofactorMatrix`, `determinant`, `invert`, `inversed`의 기존 회귀 테스트는 변경 없이 통과한다.
- 구현은 모듈 수준 비공개 함수 `checkIndex(value, "row" | "column")` 하나다(클래스 멤버가 아니므로 선언 파일의 클래스 모양이 바뀌지 않는다). 상속, 범용 행렬 클래스, 정책 엔진은 없다.
- `Mat3.getMinor`는 인덱스를 먼저 검증하고 기존처럼 내부에서 공개 메서드 `this.get(row, col)`을 호출한다. 검사를 피하려고 공개 호출을 우회하지 않았다. `get`을 재정의한 하위 클래스는 유효한 `getMinor(1, 1)`에서 이전과 같이 `(0,0), (0,2), (2,0), (2,2)` 순서로 호출받으며, 잘못된 인덱스에서는 `get`이 호출되지 않는다(테스트로 확인).
- `Mat3.invert`의 단일 `adjugate` 계산 구조(RECOVERY-04B)는 그대로다. `invert`/`inversed`/`adjugate`는 `getCofactor` → `getMinor` → `get`을 통해 간접적으로 검사를 지나간다.
- 공개 타입은 변경하지 않았다. 선언 파일의 차이는 노름 getter의 JSDoc뿐이다.

## 테스트 결과

| | 변경 전(`683425d`) | 변경 후 |
| --- | --- | --- |
| `npm test` 정상 회귀 | 552건 통과 | 563건 통과 (기존 548건 보존, 승인된 계약에 맞춰 명시적으로 갱신한 기존 4건(클래스당 2건) 대체, 신규 15건) |
| `npm run verify` 검증기 | 36건 | 36건 |
| 실행 가능한 결함 등록부 | 0건 | 0건 |
| `npm run test:known` | sentinel 1건 통과 | sentinel 1건 통과 |

- 갱신한 기존 테스트: Mat2/Mat3 각각의 "unchecked numeric index behavior" 스냅샷 테스트(새 `RangeError` 계약과 유효 좌표 호환 테스트 2개로 교체)와 "norms preserve the Frobenius, first-row and entrywise definitions"(새 노름 테스트 4개로 교체). 나머지 기존 테스트는 수정하지 않았다.
- 신규 테스트(`tests/matrix-contracts.test.mjs`, 독립 배열 참조 사용): 영·항등·비대칭·음수·첫 행 0 행렬의 세 노름과 별칭, 전치 관계 `norm1(A) = normInf(Aᵀ)`와 Frobenius 전치 불변, 고정 시드(`0x03c5eed`) 24개 표본의 동차성·삼각 부등식·준곱셈성(상대 `1e-12` 여유), 극단 크기와 subnormal(상대 오차 기준이라 `0`이나 `Infinity`는 통과하지 못함), `NaN`/`Infinity` 정책, 모든 유효 좌표와 `-0`, 두 축 각각의 잘못된 인덱스(`(0, n)`, `(1, -1)`, `(1/n, 0)`, 음수, 소수, `NaN`, `±Infinity`, 런타임 비숫자), 실패한 `set`의 원본 보존, `Mat3.getMinor`/`getCofactor` 거부와 하위 클래스 `get` 호출 순서.
- 새 테스트가 기존 구현에서 실패함을 직접 확인했다: 변경 전 `src`로 빌드해 `matrix-contracts` 34건 중 13건 실패(노름 10, 인덱스 2, minor 1), 유효 좌표 호환 테스트와 나머지는 통과했다.

## 성능 영향

`npm run bench` 연구는 하지 않았다. 제한적인 비교로 기존 `main`의 `dist/mat{2,3}.js`와 새 빌드를 같은 스크립트로 한 프로세스에서 측정했다(Node.js 22 계열 한 환경, 30만 회 × 7번의 중앙값, 두 번 실행). 이는 통계적 검정이 아니다.

| 작업 | 변경 전 | 변경 후 | 비고 |
| --- | --- | --- | --- |
| `Mat3.get` 9회 | 18–20 ns | 26–27 ns | 두 실행 모두 1.4배 |
| `Mat2.get` 4회 | 9 ns | 14–19 ns | 1.6–2.0배 |
| `Mat3.getMinor` 9회 | 229–235 ns | 248–291 ns | 1.05–1.27배 |
| `Mat3.adjugate` | 1.2–1.4 µs | 1.0–1.6 µs | 실행 간 차이가 방향을 바꿈 |
| `Mat3.invert`(`clone` 포함) | 1.7–2.4 µs | 1.9–2.4 µs | 마찬가지 |

`get`은 검사 때문에 호출당 수 ns 느려졌다. `getMinor`/`adjugate`/`invert` 경로는 이 측정의 잡음(실행 간 ±30% 이상)보다 큰 차이를 확인하지 못했다. 이 결과로 어느 방향의 성능 주장도 하지 않는다.

## 추가 발견 결함

새로운 결함은 발견하지 못했다(`no additional defects found`). 검사 범위: `src/mat2.ts`, `src/mat3.ts` 전체를 읽었고 `get`/`set`/`getRow`/`getColumn`/`getMinor`/`getCofactor`/노름과 이 경로를 쓰는 `adjugate`/`cofactorMatrix`/`invert`/`inversed`를 실행으로 확인했다. 범위 밖(Mat4, 벡터·쿼터니언 연산)은 검사하지 않았다.

관찰(결함 아님, 변경하지 않음):
- `set`은 `value`를 검증하지 않아 `NaN`/`Infinity`를 저장한다. 생성자와 같은 정책(ISS-08)이다.
- 극단 스케일 역행렬(ISS-11)은 이번 변경이 만든 회귀가 아니며 범위를 확장하지 않았다.
