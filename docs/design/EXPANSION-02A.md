# EXPANSION-02A Mat4 기본 행렬 시스템

기준은 PR #17(EXPANSION-01D)이 병합된 `main`의 `f2dcd1c`다. 소유자는 이 프롬프트로 신규 `Mat4` API와 수치 정책을 승인했다. 패키지 버전(1.6.0), 라이선스, 배포는 변경하지 않았다. 이번 작업은 **호환 추가**다. 기존 `Mat2`/`Mat3`의 코드와 동작, 기존 import 경로, `exports` 정책은 변경하지 않았다.

변경 파일은 `src/mat4.ts`(신규), `src/mat.ts`(`Mat4` export와 `Mat4Array`), `src/vec.ts`(`Mat4` export 한 줄), `dist/mat4.js`·`dist/mat4.d.ts`(신규)와 이에 따라 다시 생성된 `dist/mat.*`·`dist/vec.*`, 테스트·검증 스크립트(`tests/mat4.test.mjs`, `package.json`의 `test`, `scripts/verify.mjs`, `tests/package-entry.mjs`, `tests/module-initialization.test.mjs`, `tests/package-consumer.mts`, `tests/package-readme.mjs`), README와 문서다.

## 기존 행렬 시스템과의 일관성

`Mat4`는 `Mat2`/`Mat3`를 상속하지 않는 독립 클래스다(`Object.getPrototypeOf(Mat4.prototype) === Object.prototype`을 테스트가 확인한다). 범용 NxN 클래스, 공통 베이스, 동적 차원 시스템, 런타임 의존성은 없다. 기존 클래스에서 공통 코드를 뽑는 리팩토링도 하지 않았다. 계승한 것은 다음이다.

- 저장: `private readonly values = new Float64Array(16)`, 행 우선, 인덱스 `row * 4 + column`. `fill(0)`은 쓰지 않는다. 수학적 벡터 규약은 열벡터이며 `A.mul(B)`는 `AB`이므로 `B`가 먼저 작용한다(합성 `A(Bv)`). 메모리 순서와 적용 방향은 별개의 개념이다([DEVELOPMENT §3](../DEVELOPMENT.md)).
- 정적 연산은 입력을 바꾸지 않고 새 객체를 반환하고, 인스턴스 연산은 receiver를 바꾸고 반환한다. 결과 생성 getter(`clone`, `transposed`, `cofactorMatrix`, `adjugate`, `inversed`)는 독립 객체를 반환한다. 모양(getter 대 메서드)은 `Mat3`와 같다.
- 인덱스는 01D 정책이다. 모듈 수준 비공개 `checkIndex(value, "row" | "column")`가 행과 열을 각각 `Number.isInteger`와 범위 `[0, 4)`로 검사하고 `RangeError`를 던진다(`-0` 유효, 숫자 문자열 거부). `set`은 두 인덱스를 검증한 뒤에만 쓴다.
- 노름은 01D 정의다. `frobeniusNorm`은 16개 성분을 직접 `Math.hypot`에 전달하고 `norm`은 별칭(유도 2-노름 아님), `norm1`은 최대 열 합, `normInf`는 최대 행 합이다. 비유한 입력은 JavaScript 산술을 따른다(`Math.hypot`은 `Infinity`가 `NaN`보다 우선, `Math.max`는 `NaN` 전파).
- `divScalar(0)`/`divScalar(-0)`는 `Error("Division by zero")`이며 원본을 바꾸지 않는다. 새로운 비유한 스칼라 정책은 없다.
- `toString`은 `Mat3`와 같은 모양의 괄호 표기이고(열별 오른쪽 정렬, `┌ │ │ └`) `Symbol.toStringTag`는 `this.constructor.name`(`Mat4`)이다. 파싱 API는 추가하지 않았다.
- 선언 모양: `getRows()`/`getColumns()`는 `Generator<number[], void, unknown>`, `[Symbol.iterator]()`는 `Generator<number>`로 `Mat3`의 기존 선언과 같다(TypeScript 5.8.3 재빌드가 `dist`와 바이트 단위로 일치함을 `npm run verify`가 확인한다).

## 신규 공개 API

`import { Mat4 } from 'vecs-ts'`, `from 'vecs-ts/dist/mat.js'`(`Mat4`와 타입 `Mat4Array`), `import Mat4 from 'vecs-ts/dist/mat4.js'`. 세 경로의 생성자는 동일하다(`package-entry.mjs`가 identity를 확인).

| 구분 | 멤버 |
| --- | --- |
| 생성 | `new Mat4(16개 number, 행 우선)`, `static get identity/zero/one`, `static scalar(s)`(= `sI`), `get clone` |
| 접근 | `get(i, j)`, `set(i, j, value): void`, `getRow(row)`, `getColumn(col)`, `getRows()`, `getColumns()`, `[Symbol.iterator]`, `get diagonal`, `get antiDiagonal`, `get trace` |
| 정적 산술 | `add(a, b)`, `sub(a, b)`, `mul(a, b)` (새 객체) |
| 인스턴스 산술 | `add(m)`, `sub(m)`, `mul(m)`, `addScalar(s)`, `subScalar(s)`, `mulScalar(s)`, `divScalar(s)` (receiver 반환) |
| 전치 | `transpose()` (receiver), `get transposed` (새 객체) |
| 노름 | `get frobeniusNorm`, `get norm`, `get norm1`, `get normInf` |
| 행렬식 등 | `get determinant`, `getMinor(i, j)`, `getCofactor(i, j)`, `get cofactorMatrix`, `get adjugate` |
| 역행렬 | `invert()` (receiver), `get inversed` (새 객체) |
| 기타 | `toString()`, `get [Symbol.toStringTag]` |

타입: `Mat4Array`(16개 `number` 튜플)는 `src/mat.ts`에서 제공한다. 범위 밖(벡터 적용, column-major 변환, 이동·회전·스케일 생성, TRS, `Quat` 변환, `lookAt`, 투영, 기하학, 기존 역행렬 교체)은 구현하지 않았다.

## 행렬 곱과 자기 참조

`mul`은 모듈 수준 비공개 함수 `multiply(a, b, out)` 한 곳에서 계산한다. 16개 결과를 모듈 수준 작업 버퍼 `Float64Array(16)`에 먼저 만든 뒤 `out`으로 복사하므로 `out`이 `a` 또는 `b`와 같아도(`A.mul(A)`, `A.mul(B)`) 변경 전 성분으로 계산되어 `A.mul(A)`는 원래 `A`의 `A²`와 같다. 합 순서는 `a[i,0]b[0,j] + a[i,1]b[1,j] + a[i,2]b[2,j] + a[i,3]b[3,j]`로 고정이다. 정적 `add/sub/mul`은 `a.clone` 위에서 인스턴스 연산을 수행한다(새 객체 하나).

작업 버퍼는 매 호출에서 전부 덮어쓰고 모듈 밖으로 나가지 않는다. 계산 도중 사용자 코드를 호출하지 않으므로 JavaScript의 실행 모델에서 재진입이 없다. 이 공유 상태는 모듈 인스턴스(`dist/mat4.js`를 로드한 realm)마다 독립이다.

## 행렬식, minor, cofactor

`determinant`는 처음 두 행과 마지막 두 행에서 만든 2×2 소행렬식 12개(`b00…b11`)를 곱해 합하는 행 쌍 Laplace 전개다. 16개의 `Mat3`나 부분행렬 배열을 만들지 않는다.

`det = b00·b11 − b01·b10 + b02·b09 + b03·b08 − b04·b07 + b05·b06`

`getMinor(i, j)`는 행 `i`와 열 `j`를 제거한 3×3 행렬식이다. 비공개 함수 `minor(values, i, j)`가 남는 행·열 인덱스를 산술로 구해 9개의 지역 변수로 읽고 `a(ek−fh) − b(dk−fg) + c(dh−eg)`를 계산한다(할당 없음). `getCofactor`는 `(−1)^(i+j)`를 곱하고 `cofactorMatrix`/`adjugate`는 새 `Mat4` 하나에 16개 여인수를 쓴다(`adjugate`는 전치 위치). 두 공개 메서드는 인덱스를 먼저 검증하고, `cofactorMatrix`/`adjugate`는 이미 유효한 내부 루프 인덱스로 비공개 함수를 직접 호출한다.

**수치 한계(범위 설계, 보증 아님).** `determinant`는 성분의 유한 산술만 수행한다.

- 결과가 `Number.MAX_VALUE`를 넘으면 `Infinity`, 표현 가능한 최솟값보다 작으면 `0`이다. 실제로 `Mat4.scalar(1e200).determinant`는 `Infinity`, `Mat4.scalar(1e-200).determinant`는 `0`이다(테스트가 고정). `Infinity`와 `0` 자체는 특이성의 증거가 아니다.
- 중간 곱이 넘치면(`Infinity − Infinity`) 참값이 표현 가능해도 `NaN`일 수 있다.
- 상쇄 오차: 정수 입력은 정확하다(독립 순열 참조와 `assert.equal`). 실수 입력은 성분 최댓값의 4제곱에 비례하는 반올림 오차를 가진다(테스트는 `1e-13 · max|a|⁴`). 정확히 특이한 행렬이 `0`이 아닌 반올림 크기의 값(예: `1e-13`)을 줄 수 있다. 모든 부동소수점 입력에 대한 정확한 반올림이나 특이성 판정을 보장하지 않는다.
- `determinant === 0`과 `invert()`의 특이성 판정은 서로 다른 계산이므로 일치를 보장하지 않는다(아래 역행렬 한계 참고).

## 역행렬: 부분 피벗 Gauss–Jordan

`invert()`(receiver)와 `inversed`(새 객체)는 비공개 함수 `invertInto(source, out)` 하나를 공유한다. 계산 순서는 다음과 같다.

1. 16개 입력 성분이 모두 유한한지 검사한다. 아니면 `RangeError`.
2. 4×8 확장 행렬 `[A | I]`를 모듈 수준 `Float64Array(32)` 작업 버퍼에 만든다.
3. 열마다 남은 행 중 절댓값이 가장 큰 성분을 피벗으로 고른다(동률이면 먼저 나온 행). 피벗이 **정확히 0**이면 `Error("This matrix is singular and cannot be inversed.")`(`Mat2`/`Mat3`와 같은 메시지, `Error` 타입).
4. 필요하면 행을 교환하고, 피벗 행의 8개 성분을 **피벗으로 나눈다**(`1 / pivot`을 먼저 만들지 않는다). 나머지 행에서 `행 −= 계수 × 피벗 행`으로 소거한다(계수가 0이면 건너뜀).
5. 열 하나를 처리할 때마다 작업 버퍼 32개 성분이 유한한지 검사한다. 비유한 값이 생기면 `RangeError`(`Mat4 inverse is not representable with finite components.`).
6. **잔차 검증(후속 보완, ISS-17).** 소거가 끝난 뒤 `out`을 쓰기 전에 역행렬 후보 `X`(작업 버퍼의 오른쪽 4×4)와 원본 `A`로 `R1 = A·X − I`, `R2 = X·A − I`를 직접 계산한다(비공개 함수 `inverseResidual`, 별도 객체·배열 없음, 작업 버퍼 재사용). `residual = max(maxAbs(R1), maxAbs(R2))`가 비유한 값이거나 `1e-6`을 넘으면 `RangeError`(`Mat4 inverse is not usable: …`). 비교는 `!(residual <= 1e-6)`이므로 `NaN`도 거부한다.
7. 모든 단계와 검증이 성공한 뒤에만 오른쪽 4×4를 `out`에 복사한다. 따라서 실패한 `invert()`는 receiver를 바꾸지 않고, `inversed`는 원본을 항상 보존한다. `invert()`는 `source === out`이어도 안전하다(쓰기가 마지막에 한 번이다). `invert`와 `inversed`는 같은 비공개 함수를 지나므로 같은 정책과 같은 비트의 결과를 낸다.

### 알고리즘을 고른 이유

수반행렬 방식 `adj(A)/det(A)`는 `Mat3`가 쓰는 기존 방식이며 확인된 한계(ISS-11)가 있다. `1e-200 I`는 행렬식이 `0`으로 언더플로해 거부되고 `1e200 I`는 행렬식이 `Infinity`가 되어 `NaN`을 낸다. 승인된 요구는 이 입력들이 지원되는 것이므로 행렬식에 의존하지 않는 소거법을 택했다. 피벗을 나누기로 정규화하면 `1e-200 I`에서 `1e200`을 직접 얻어 `1 / pivot`의 불필요한 오버플로를 피한다. 더 단순한 대안(전치 전개, LU 후 대입)은 비교하지 않았고 장시간의 알고리즘 연구도 하지 않았다. 부분 피벗팅이 필요한 이유는 작은 선두 피벗(`1e-14`)에서 오차가 커지는 것이며, 테스트의 `small leading pivot` 사례가 피벗 선택을 제거하면 실패한다(변형 검증, 아래).

### 잔차 검증의 의미

`1e-6`은 **특이성 판정 기준이 아니라 역행렬 후보의 결과 품질 기준**이다. 피벗의 절대 크기나 `determinant === 0`으로 거부하지 않으며 노름·조건수가 크다는 이유로 검증을 생략하거나 임계값을 키우지 않는다(조건수 API도 추가하지 않았다).

- 근거: 정확히 특이한 `A`에서는 어떤 `X`에 대해서도 `A·X`의 계수가 3 이하이므로 `‖I − A·X‖₂ ≥ 1`이고, 성분 최대값으로는 `maxAbs ≥ 1/4`이다. 따라서 소거의 후보가 특이행렬에 대해 `1e-6` 이하의 정확한 잔차를 가질 수는 없다. 다만 계산된 잔차 자체에도 반올림 오차(대략 `ε·|A|·|X|`)가 있어 `|X|`가 `1e15` 수준이면 이 논거는 보증이 되지 못한다. 그러므로 모든 특이행렬의 거부는 보장하지 않으며 실행으로 확인한 범위만 기록한다.
- 반대 방향의 대가: 실제로 가역인 행렬도 잔차가 `1e-6`을 넘으면 거부된다. 잔차는 대략 `조건수 × 기계 엡실론`에 비례하므로 조건수가 `1e9`~`1e10`을 넘는 행렬이 대상이다. 실측: `수열 행렬 + εI`(역행렬 성분 `≈ 0.7/ε`)는 ε = 1e-8까지 수용(독립 계산 잔차 `1.2e-7`)되고 ε = 1e-9 이하는 거부된다. 한쪽 방향만 보면 통과하는 입력이 두 방향 모두에서 존재하므로 양방향 검사가 필요하다(테스트가 고정).
- 이 검증으로 기존의 가역 표본이 새로 거부된 경우는 없었다(기존 테스트 32건 중 옛 한계 테스트 1건만 새 계약으로 교체).
- 잔차 계산에서 `NaN`이 나오려면 유한한 두 값의 곱이 `Infinity`가 되고 부호가 반대인 것이 합쳐져야 하는데 이를 만드는 입력을 구성하지 못했다. `NaN` 거부는 방어적 처리이며 테스트로 고정하지 못했다.

### 수치 계약과 한계

| 입력 | 결과 | 근거 |
| --- | --- | --- |
| 정상 유한 비특이 행렬 | 역행렬(무작위 24표본 정규 오차 `3.8e-15`, 잔차 `3.6e-15`) | 실행 |
| `1e200 I`, `1e-200 I`, `diag(1e200, 1e-200, 2, 0.5)`, `MAX_VALUE I`, 밀집 행렬의 `1e±200` 배 | 성공(행렬식은 `Infinity`/`0`) | 실행(테스트) |
| `NaN`/`±Infinity` 성분 | `RangeError`, 원본 불변 | 실행(테스트) |
| `MIN_VALUE I` | `RangeError`(`1/MIN_VALUE`가 표현 불가), 원본 불변 | 실행(테스트) |
| 중간 연산 오버플로(`[[1e-200, 1e200, …]]`) | `RangeError`, 원본 불변 | 실행(테스트) |
| 영행, 영열, 중복 행·열, 영행렬, 전부 1, `1..16` 수열, 영 대각 | `Error`(정확히 0인 피벗) | 실행(테스트) |
| `row2 = row0 + row1`인 `[[1,2,3,4],[5,6,7,8],[6,8,10,12],[9,1,2,3]]`(마지막 피벗 `≈4.4e-16`) | **`RangeError`**(잔차: 이전 후보 성분 `≈4.5e15`, `maxAbs(A·X−I)` = 3, `maxAbs(X·A−I)` ≈ 8.34) | 실행(테스트) |
| 정확히 종속인 작은 정수 행렬(고정 시드, 테스트 60표본. 탐색 시 2만 표본) | 모두 거부: 영 피벗 `Error` 또는 잔차 `RangeError`. 반환된 사례 0건 | 실행 |
| 근접 특이(`수열 + εI`, ε = 1e-3, 1e-6, 1e-8) | 성공, 역행렬은 `≈ 0.7/ε`, 잔차 `≈ 3e-15/ε`(ε = 1e-8에서 `1.2e-7`) | 실행(테스트) |
| `수열 + εI`, ε ≤ 1e-9 (가역) | `RangeError`(잔차), 원본 불변 | 실행(테스트) |
| `1e-9 · H`(`H`는 ±1 Hadamard)처럼 작은 피벗이지만 정확한 역행렬 | 성공 | 실행(테스트) |

**알려진 한계.**

1. **특이성의 정확한 판정은 보장하지 않는다.** 정확히 0인 피벗만 `Error`로 거부하고, 소거 중 반올림으로 정확한 0이 만들어지지 않는 특이행렬(`row2 = row0 + row1` 예)은 후보를 만든 뒤 잔차 검증이 `RangeError`로 거부한다. 이는 잘못된 성공 반환에 대한 보호 장치이며 모든 특이행렬의 거부를 보장하지는 않는다(위 논거의 한계). 이전 보완 전에는 이 사례가 `4.5e15` 성분의 후보를 성공으로 반환했다.
2. 유한한 작은 피벗은 피벗 크기만으로 거부하지 않는다(`diag(1,1,1,1e-12)`는 `1e12`를 반환). 결과 품질만 잔차로 판단한다.
3. 매우 나쁜 조건수의 가역 행렬은 잔차가 `1e-6`을 넘으면 거부될 수 있다(위 실측).
4. 입력은 비특이이지만 정확한 역행렬은 표현 불가능한 극단적 혼합 스케일(`[[1e-200,0,0,0],[0,1,0,0],[0,0,1,0],[1e200,0,0,1]]`, 참 역행렬에 `−1e400`)에서는 `1e200`이 피벗으로 선택되고 갱신 `−1e-200 · 1e-200`이 `0`으로 언더플로해 `RangeError`가 아니라 영 피벗 `Error`가 발생할 수 있다. 어느 쪽이든 명시적 예외이며 원본은 불변이다.
5. 근접 특이 및 극단적 혼합 스케일에서는 정확한 결과를 항상 얻는다고 보장하지 않는다.

한계 1~4는 [ISSUES.md](../ISSUES.md)의 ISS-17로 기록했다. ISS-17은 **완전히 해결된 것이 아니라 잘못된 성공 반환에 대한 보호 장치가 도입된 상태**다. `determinant === 0`은 거부 조건이 아니며(독립 계산), 절대 피벗 epsilon, SVD, LU, 조건수 API는 도입하지 않았다.

## 복잡도와 객체 할당

고정 4×4이므로 단위 상수 연산이다. 곱셈 수는 `mul` 64, `determinant` 30(소행렬식 24와 곱 6), `getMinor` 9, `cofactorMatrix`/`adjugate` 144(16개 minor), `invert`는 열 4개 × (정규화 8 나눗셈 + 소거 3행 × 8 곱셈)에 잔차 검증 128 곱셈(`A·X`와 `X·A` 각 64)이 더해진다. 아래는 코드 분석이다(측정하지 않았다).

| 연산 | 새 `Mat4` | 임시 배열·객체 |
| --- | --- | --- |
| 인스턴스 `add/sub/mul/…Scalar/transpose/invert` | 0 | 0 (`mul`, `invert`는 모듈 작업 버퍼 사용) |
| 정적 `add/sub/mul`, `transposed` | 1(`clone`) | 0 |
| `determinant`, `getMinor`, `getCofactor`, 노름, `trace` | 0 | 0 |
| `cofactorMatrix`, `adjugate`, `inversed` | 1 | 0 (`Mat3` 객체 없음) |
| `getRow`/`getColumn`/`diagonal`/`antiDiagonal` | 0 | 반환 배열 1 |
| `getRows`/`getColumns` | 0 | 행·열마다 배열 1 |
| `toString` | 0 | 문자열 처리용 임시 배열 |

성능 측정(`npm run bench`)은 수행하지 않았고 성능 우위를 주장하지 않는다. 새 벤치마크 케이스도 추가하지 않았다.

## 테스트와 독립 참조

`tests/mat4.test.mjs`(38건)는 제품 알고리즘을 복제하지 않는 참조를 쓴다.

- 행렬식·minor·cofactor·수반행렬: 모든 순열의 부호 곱을 합하는 Leibniz 공식(재귀 전개가 아님). 수반 `adj(A)ᵢⱼ = cofactor(A)ⱼᵢ`와 `A⁻¹ = adj(A)/det(A)`를 참조 역행렬로 쓴다.
- 곱: 전치 후 열 내적. `(AB)v = A(Bv)`는 참조 `apply`로 확인한다.
- 역행렬: 정수 행렬은 해석적으로 아는 역원(단위 상삼각 `[[1,2,3,4],[0,1,5,6],[0,0,1,7],[0,0,0,1]]`의 역원은 `[[1,-2,7,-41],…]`이며 곱이 정확히 `I`임을 먼저 확인), 순열 행렬(역원은 전치), `diag`, `det = 58`인 비대칭 행렬(수반/58), 선두·중간 피벗이 0이거나 작은 행렬. 고정 시드(`0x02a4a7`) 선형 합동 난수의 24개 표본은 `|det| > 1`, 1-노름 조건수 `< 100`인 것만 채택한다(최대 조건수 `72.9`).
- 허용 오차는 상대·절대 항을 명시한다. 역행렬 비교는 참조 최대 성분 대비 상대 오차(`1e-12`, 실측 `3.8e-15`)이고 잔차는 절대 `1e-12`다. 극소 결과는 성분별 상대 오차(`1e-15`)로 비교하므로 `0`이나 `Infinity`는 통과하지 못한다.
- 범위: 구조·인덱스(모든 유효 좌표, 두 축 각각 16가지 잘못된 값, 실패한 `set`), 독립성, 산술과 `A.mul(A)`, 비가환 곱, 스칼라와 `0`/`-0` 나눗셈, 전치 항등식, 노름(첫 행이 0인 행렬, `1e±300`, subnormal, 비유한), 행렬식 항등식(`det(Aᵀ)`, `det(AB)`, `det(sA) = s⁴ det(A)`, 행 교환 부호), 16개 minor/cofactor, 특이행렬에서도 `A·adj(A) = adj(A)·A = det(A)I`(정수는 정확), 역행렬 전반, `toString`, 모듈 경계.

**변형 검증(실행).** 제품 `dist/mat4.js`를 임시로 바꿔 테스트가 실패함을 확인했다: 곱을 제자리에 쓰기(9건 실패), 여인수 부호 반전(3), 피벗 선택 제거(1), `1/pivot` 곱 정규화(1), `norm1`을 행 합으로(1), 인덱스 상한 `>`(1), 성공 전에 `out`을 쓰기(2), 행렬식 부호 오류(5). 잔차 보완 후에는 잔차 검사 제거(5건 실패), `A·X`만 검사(1), `X·A`만 검사(1), 임계값 `1e-3`(1)과 `1e-9`(3), 검증 전에 `out` 쓰기(8)를 확인했다. `NaN`을 통과시키는 비교(`> limit`)는 어떤 테스트로도 구분되지 않았다(위 방어적 처리). 이후 다시 빌드해 원상 복구했다.

## 패키지 영향

- `npm pack`에 `src/mat4.ts`, `dist/mat4.js`, `dist/mat4.d.ts`가 포함된다(실행으로 목록 확인). 검사기(`scripts/package-contract.mjs`)는 추적된 `dist/`와 `src/` 목록에서 필요한 파일을 도출하므로 변경 없이 새 파일을 요구하고 검사한다. 허용 조건은 완화하지 않았다.
- `package.json`은 `test` 스크립트에 새 테스트 파일만 추가했다(버전, 라이선스, `main`, `types`, `files`, `exports` 부재 불변).
- README 예제는 `tests/package-readme.mjs`가 설치된 패키지에서 실행하며 패키지에 포함되는 README와 `docs/CONTRACTS.md`에는 미포함 문서로의 상대 링크가 없다(GitHub 절대 URL).
- 모듈 초기화: `dist/mat4.js`가 첫 모듈인 새 프로세스 검사를 추가했다.

## 테스트 결과

| | 변경 전(`f2dcd1c`) | 변경 후 |
| --- | --- | --- |
| `npm test` 정상 회귀 | 563건 | 602건 (기존 563건 보존, `mat4.test.mjs` 38건, 모듈 초기화 1건. 최초 PR 596건에서 잔차 보완으로 +6) |
| `npm run verify` 검증기 | 36건 | 36건 |
| 실행 가능한 결함 등록부 | 0건 | 0건 |
| `npm run test:known` | sentinel 1건 통과 | sentinel 1건 통과 |

## 추가 발견 결함

개발 형식은 [DEVELOPMENT §7.2](../DEVELOPMENT.md)다.

### EXPANSION-02A-F1 — Mat4 역행렬이 사용 불가능한 후보를 성공으로 반환했다 (ISS-17, 잔차 검증으로 보호 장치 도입)

- 분류: 수치 안정성 문제. 처음에는 승인된 "임의의 절대 epsilon을 쓰지 않는다" 정책의 한계로 기록했으나 조율자가 **잘못된 성공 반환**으로 판정했다(CONDITIONAL). 이번 보완으로 신규 Mat4의 결함으로 수정했다.
- 관련: `Mat4.invert`, `Mat4.inversed`.
- 최소 재현(직접 실행, 보완 전 `0b160f1`): `new Mat4(1,2,3,4, 5,6,7,8, 6,8,10,12, 9,1,2,3)`. `determinant === 0`이지만 `inversed`가 예외 없이 반환. 후보 성분 최대 `4503599627370492.5`, `maxAbs(A·X − I)` = 3, `maxAbs(X·A − I)` ≈ 8.338541666666668.
- 기대와 실제: 사용 불가능한 역행렬 후보는 성공으로 반환하지 않는다. 보완 후 `invert`와 `inversed` 모두 `RangeError`이며 원본은 불변이다.
- 수정: 소거 후 `out`을 쓰기 전에 `max(maxAbs(A·X − I), maxAbs(X·A − I)) ≤ 1e-6`(비유한이면 거부)을 확인한다. 소비자 영향: 이전에는 성공(잘못된 큰 행렬)이던 정확히 종속인 행렬이 예외가 되고, 조건수가 대략 `1e9`~`1e10`을 넘는 가역 행렬도 예외가 될 수 있다(Mat4는 미병합 신규 API라 기존 소비자는 없다).
- **남은 한계(ISS-17):** 모든 특이행렬의 거부를 보장하지 않고(잔차 계산의 반올림, 위 논거), 극단 혼합 스케일 `new Mat4(1e-200,0,0,0, 0,1,0,0, 0,0,1,0, 1e200,0,0,1).inversed`는 `RangeError`가 아닌 영 피벗 `Error`다(명시적 예외이므로 허용). 절대 피벗 epsilon, `determinant === 0` 거부, 조건수 API는 도입하지 않았다. 추가 선택지는 상대 피벗 임계값(새 수치 정책)과 `condition`/`rank` 질의이며 소유자 결정 사항이다.

### EXPANSION-02A-F2 — Mat2/Mat3의 역행렬은 비유한 입력에서 조용히 NaN을 반환한다 (ISS-18)

- 분류: API 정책 불일치(**기존 클래스**, Mat4의 승인된 정책과 다름). 이번 PR에서 수정하지 않았다.
- 관련: `Mat2.invert/inversed`, `Mat3.invert/inversed`.
- 최소 재현(직접 실행): `new Mat3(NaN,0,0, 0,1,0, 0,0,1).inversed`는 모든 성분이 `NaN`, `new Mat3(Infinity,0,0, 0,1,0, 0,0,1).inversed`는 `[0,0,0, 0,NaN,NaN, 0,NaN,NaN]`, `Mat2(NaN,0,0,1).inversed`는 `NaN` 행렬이며 예외가 없다. 같은 입력에서 `Mat4.inversed`는 `RangeError`다. `Mat3.scalar(1e200).inversed`도 `NaN` 대각이다(이미 ISS-11에 기록된 극단 스케일 한계).
- 근거: 직접 실행과 `src/mat3.ts`의 `det === 0`만을 검사하는 코드. 영향: 클래스 간 일관성. 심각도: 낮음.
- 수정 방향: Mat2/Mat3도 `RangeError`로 정렬하거나(호환성 파괴: 이전에 `NaN`을 반환하던 코드가 예외를 받음) 현재 동작을 문서화하고 유지. ISS-11(극단 크기 역행렬)과 함께 설계하는 것이 자연스럽다. 소유자 결정이 필요하다.

### 관찰(결함 아님, 변경하지 않음)

- `Mat3.identity.inversed`/`Mat3.identity.cofactorMatrix`의 성분에 `-0`이 섞인다(`Mat4.cofactorMatrix`도 같은 부호 규칙으로 `-0`을 낸다. `Mat4.identity.inversed`에는 없다). `-0 === 0`이므로 수치 의미는 같고 `Object.is`로만 구분된다. 01D의 "`-0`은 유효" 정책과 같은 계열이며 테스트는 `+ 0`으로 정규화해 비교한다.
- ISS-11(`Mat2`/`Mat3` 극단 크기 역행렬)은 이번 변경과 무관한 기존 한계이며 범위를 확장하지 않았다.

검사 범위: `src/mat2.ts`, `src/mat3.ts`, `src/mat.ts`, `src/vec.ts`의 행렬 export 전체를 읽었고, `Mat4`의 모든 공개 멤버와 `Mat2`/`Mat3`의 비유한·극단 입력 경로를 직접 실행했다. 벡터·쿼터니언 코드는 검사하지 않았다. 새 `Mat4`에서 확인된 결함은 없다(위 F1은 승인된 정책의 한계다). 실행하지 못한 검증은 없다. 단, 실제 브라우저 번들러는 검증하지 않았다(ISS-16).
