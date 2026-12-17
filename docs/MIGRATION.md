# 마이그레이션 안내

vecs-ts 2.0 방향의 호환성 파괴 변경과 이전 방법을 기록한다. 패키지 버전은 아직 1.6.0이며 이 변경은 배포되지 않았다. 버전 확정과 배포는 소유자 결정이다.

## `Mat2`/`Mat3` 역행렬이 `Mat4` 정책으로 바뀌었다 (EXPANSION-02C, ISS-11, ISS-18)

소유자가 A안과 아래 호환성 변경을 2026-12-17 승인했다. 공개 메서드 이름, 타입, `invert`(변경·`this` 반환)/`inversed`(새 객체) 구분, 행 우선·열벡터 규약은 그대로다.

| 항목 | 이전 | 변경 후 |
| --- | --- | --- |
| 비유한 성분(`NaN`, `±Infinity`) | 예외 없이 `NaN` 등 비유한 행렬 반환(`inversed`와 `invert` 불일치 가능) | `RangeError`, 원본 불변 |
| `1e-200 I`, `Mat3.scalar(1e-105)` | 행렬식 underflow로 `Error`, 또는 `inversed`와 `invert`가 다른 값 | 유한한 `1e200 I`, `1e105 I`를 두 경로가 같은 비트로 반환 |
| `1e200 I` | 대각이 `0`(`Mat2`) 또는 `NaN`(`Mat3`) | 유한한 `1e-200 I` |
| 특이성 판정 | `determinant === 0` | 계산된 피벗이 정확히 `0`일 때만 `Error`(기존 메시지). 행렬식을 쓰지 않음 |
| 잔차 | 검사 없음 | `max(maxAbs(A·X − I), maxAbs(X·A − I)) ≤ 1e-6`이 아니면 `RangeError`. 정확히 종속이어도 반올림 때문에 피벗이 `0`이 아니면(예: `Mat3(1..9)`) 이 `RangeError`로 거부됨 |
| 반올림 비트, signed zero | adjugate/행렬식 기반 | 소거 기반이라 결과 비트와 `-0`/`+0`이 다를 수 있음. 정수 행렬의 역행렬이 `-24`가 아니라 `-23.99999999999998`일 수 있음 |
| 서브클래스 override | `determinant`/`adjugate`/`getCofactor` override가 역행렬에 영향 | 역행렬은 이 멤버들을 읽지 않음(직접 호출 동작은 불변) |
| 매우 큰 조건수 | 수반행렬 방식으로 성공 가능 | 잔차 초과 또는 비유한 중간값이면 `RangeError`. 실제 가역 행렬도 거부될 수 있음 |

이전 방법: 비유한 입력이 들어올 수 있는 곳은 `RangeError`를 처리하고, 정확한 정수 결과를 기대하던 비교는 반올림하거나 허용 오차로 바꾼다. `Error`와 `RangeError`를 구분하려면 `error instanceof RangeError`를 쓴다(`RangeError`는 `Error`의 하위 클래스이므로 `Error` 검사를 먼저 하면 둘 다 잡힌다). 새 정책도 모든 특이 행렬의 거부나 모든 유한 가역 행렬의 성공을 보장하지 않는다.

## `Mat2`/`Mat3`의 노름 의미가 바뀌고 잘못된 인덱스는 `RangeError`다 (EXPANSION-01D, ISS-03, ISS-04)

### 노름

| getter | 1.6.0 | 변경 후 |
| --- | --- | --- |
| `frobeniusNorm` | 모든 성분의 제곱합의 제곱근 | 같은 의미(`Math.hypot`으로 계산해 극단적 유한 크기의 불필요한 overflow/underflow 제거) |
| `norm` | 첫 행의 유클리드 길이 | `frobeniusNorm`의 별칭(유도 2-노름이 아님) |
| `norm1` | 모든 성분의 절댓값 합 | 최대 열 절댓값 합 |
| `normInf` | 모든 성분 중 최대 절댓값 | 최대 행 절댓값 합 |

getter 이름과 반환 타입(`number`)은 같으므로 TypeScript 컴파일 오류가 나지 않는다. **조용히 값이 바뀌므로** `.norm`, `.norm1`, `.normInf`의 사용처를 모두 검색해 의도를 확인한다.

기존 의미가 필요하면 다음과 같이 옮길 수 있다.

```ts
// 기존 norm: 첫 행의 길이
Math.hypot(...matrix.getRow(0));
// 기존 norm1: 모든 성분의 절댓값 합
[...matrix].reduce((sum, value) => sum + Math.abs(value), 0);
// 기존 normInf: 최대 성분 절댓값
Math.max(...[...matrix].map(Math.abs));
```

- 비유한 입력: `frobeniusNorm`/`norm`은 `Math.hypot` 의미라 `Infinity`가 `NaN`보다 우선한다. `norm1`/`normInf`는 `Math.max` 의미라 `NaN`이 전파된다. 새 예외는 없다.
- 유도 2-노름(최대 특이값)은 제공하지 않는다.

### 인덱스

`Mat2`/`Mat3`의 `get(i, j)`, `set(i, j, value)`, `getRow(row)`, `getColumn(col)`과 `Mat3.getMinor(i, j)`, `Mat3.getCofactor(i, j)`는 각 인덱스가 `0` 이상 차원 미만의 정수(`Number.isInteger`)가 아니면 `RangeError`를 던진다. 이전에는 선형 인덱스로 변환되어 다른 행의 성분을 읽거나 쓰고(`get(0, 2)`는 다음 행의 첫 성분), `undefined`를 반환하거나, 쓰기를 조용히 무시하거나, 임의의 부분행렬 결과를 반환했다.

- 음수, 소수, `NaN`, `±Infinity`, 문자열을 포함한 숫자가 아닌 값, 누락된 인수가 모두 `RangeError`다. 숫자 문자열은 변환하지 않는다. `-0`은 유효하다.
- `set`은 검증이 끝난 뒤에만 쓰므로 실패한 호출은 행렬을 바꾸지 않는다. 반환 타입은 그대로 `void`다.
- 범위 밖 인덱스에 의존하던 코드(예: 선형 인덱스로 `get(0, n + k)`)는 `row * n + col`을 직접 계산해 이터레이터(`[...matrix][k]`)로 옮긴다.
- 유효한 인덱스의 동작과 `getRow`/`getColumn`의 독립 배열 반환은 그대로다.

## `equals()`는 정확 비교이고 근사 비교는 `equalsApprox()`다 (EXPANSION-01C, ISS-02)

| | 1.6.0 | 변경 후 |
| --- | --- | --- |
| `Vec2/Vec3.equals(v)` | 성분별 `abs(a - b) < 1e-6` | `===` 정확 비교 |
| `Vec2/Vec3.equals(v, epsilon)` | 성분별 `abs(a - b) < epsilon` | 두 번째 인수 제거(TypeScript 오류) |
| `Vec4.equals(v)`, `IntVec2/3/4.equals(v)` | `===` 정확 비교 | 변경 없음 |
| `equalsApprox(v, epsilon = 1e-6)` | 없음 | 여섯 클래스 모두: 성분별 `a === b \|\| abs(a - b) <= epsilon` |

```ts
// 기존 (근사 비교를 의도한 코드)
a.equals(b);
a.equals(b, epsilon);
// 변경 후
a.equalsApprox(b);
a.equalsApprox(b, epsilon);
```

- **경계 조건이 다르다.** 기존 `Vec2/Vec3.equals`는 엄격한 `<`라서 오차가 `epsilon`과 정확히 같으면 `false`였고 `equals(a, 0)`은 자기 자신과 비교해도 항상 `false`였다. `equalsApprox`는 `<=`이므로 오차가 `epsilon`과 같으면 `true`이고 `epsilon = 0`은 `equals`와 같다. 경계에 걸리는 값의 결과가 바뀔 수 있다.
- **소리 없는 변경 위험.** TypeScript 소비자는 `equals(vec, epsilon)`에서 컴파일 오류를 받는다. JavaScript 소비자는 초과 인수가 조용히 무시되어 `equals(b, 0.01)`이 정확 비교로 바뀐다. `.equals(` 호출을 모두 검색해 근사 비교 의도였는지 확인한다. 의도가 정확 비교였다면(예: 정수 벡터, `Vec4`) 바꿀 필요가 없다.
- `Vec2/Vec3.equals(v)`를 기본 인수로 부르던 코드는 이제 `1e-6` 이하의 차이를 다르다고 판정한다(`NaN`은 이전과 같이 다르고, 같은 부호의 `Infinity`는 이전 `Vec2/Vec3`에서 `Infinity - Infinity = NaN` 때문에 다르다고 판정했으나 이제 같다).
- `epsilon`은 유한하고 음수가 아닌 `number`여야 하며 `NaN`, `±Infinity`, 음수는 `RangeError`다(결과가 자명해도 던진다). 기존 `equals`는 이런 입력을 검증하지 않고 `false`를 반환했다.
- `equalsApprox`는 최대 성분 오차 기준이다. 유클리드 거리 비교가 필요하면 `a.distance(b) <= epsilon`을 쓴다.
- `Quat`/`Mat2`/`Mat3`에는 비교 API가 없고 이번에 추가하지 않았다.

## `Vec3.angleTo()`와 `Vec4.angleTo()`는 이제 스칼라를 반환한다 (EXPANSION-01B, ISS-01)

| | 1.6.0 | 변경 후 |
| --- | --- | --- |
| `Vec2.angleTo(v)` | `number` | `number` (수치만 개선) |
| `Vec3.angleTo(v)` | 같은 각도를 반복한 `Vec3` | `number` |
| `Vec4.angleTo(v)` | 같은 각도를 반복한 `Vec4` | `number` |

```ts
// 기존
const theta = a.angleTo(b).x;
// 변경 후
const theta = a.angleTo(b);
```

- 반환값은 두 방향 사이의 부호 없는 각도(라디안, `[0, π]`)다. 영벡터가 있으면 `0`, 사용 성분에 `NaN`/`Infinity`가 있으면 `NaN`이다. `Vec3`는 `w`를 무시하고 `Vec4`는 `w`를 쓴다.
- TypeScript 소비자는 `.x`/`.y`/구조 분해/`for...of`에서 컴파일 오류가 난다. JavaScript 소비자는 `.x`가 `undefined`가 되어 `NaN`으로 번질 수 있으므로 `angleTo(` 호출을 검색해 확인한다.
- 반복된 각도 벡터가 정말 필요했다면 스칼라로 직접 만든다: `const t = a.angleTo(b); new Vec3(t, t, t)`. 축별 정보는 원래 없었다.
- `Vec2.angleTo`는 극단적인 크기(`1e±200` 등)에서 `NaN`이던 입력이 올바른 각도를 반환하고, `1e-9` 같은 거의 평행한 입력이 `0`이 아니라 실제 각도를 반환한다. 이 수치 변화는 호환되지 않는 동작을 고친 것이다.

## `Quat.conjugate()`는 이제 켤레다 (EXPANSION-01A, VEC-008)

| | 1.6.0 | 변경 후 |
| --- | --- | --- |
| `q.conjugate()` | `q`를 **역원** `q*/|q|²`으로 변경(영쿼터니언은 그대로) | `q`를 **켤레** `q*`로 변경 |
| `q.conjugated` | 켤레(새 객체) | 변경 없음 |
| `q.invert()` | 없음 | `q`를 역원으로 변경하고 `q` 반환 |
| `q.inversed` | 없음 | 역원(새 객체) |

켤레는 벡터부의 부호를 반전하고 스칼라부를 유지한다. 역원은 `q*/|q|²`이며 영쿼터니언은 역원이 없어 `invert()`/`inversed`가 `RangeError`를 던지고 원본은 바뀌지 않는다.

### 영향을 받는 코드

- **단위 쿼터니언**(`fromAxisAngle`, `fromEuler`, `rotationTo`, 정규화한 값)에 `conjugate()`를 쓰던 코드는 결과가 같으므로 바꿀 필요가 없다. 켤레와 역원이 일치한다.
- **비단위 쿼터니언**에 `conjugate()`를 써서 **역원**을 얻던 코드는 결과가 `|q|²`배 다르다. 같은 시그니처이므로 타입 오류가 나지 않고 **소리 없이 결과가 달라진다.** 아래 방법으로 찾아 바꿔야 한다.
- 영쿼터니언에 `conjugate()`를 호출하던 코드: 1.6.0은 값을 그대로 두었지만 이제는 켤레이므로 성분이 `-0`이 될 수 있다(수학적으로 같은 값). `invert()`로 옮기면 `RangeError`가 발생한다.

### 바꾸는 방법

| 의도 | 이전 | 이후 |
| --- | --- | --- |
| 켤레가 필요했다 | `q.clone.conjugate()` 또는 `q.conjugated` | 같은 코드가 그대로 켤레다 |
| 역원이 필요했다(제자리) | `q.conjugate()` | `q.invert()` |
| 역원이 필요했다(새 객체) | `q.clone.conjugate()` | `q.inversed` |

1. 저장소에서 `.conjugate(` 호출을 검색한다. `conjugated` 사용처는 바꿀 필요가 없다.
2. 각 호출이 비단위 쿼터니언에 쓰였는지 판단한다. 입력이 항상 단위이면 그대로 둔다. 확신할 수 없으면 의도(켤레/역원)를 확인해 위 표대로 바꾼다.
3. 영쿼터니언이 들어올 수 있는 곳에서 `invert()`/`inversed`를 쓰면 `RangeError`를 처리한다. 이전에는 영쿼터니언이 조용히 유지되었다.
4. 이전의 일반적인 동작(영쿼터니언은 그대로 두고 그 밖은 역원)을 보존하려면 다음처럼 쓸 수 있다. 영 판정은 `length`가 아니라 성분으로 한다(`length`는 매우 작은 비영 입력에서 0으로 underflow할 수 있다).
   ```ts
   const isZero = q.x === 0 && q.y === 0 && q.z === 0 && q.w === 0;
   if (!isZero) q.invert();
   ```
   이 코드는 **이전 구현의 수치 오류까지 재현하지 않는다.** 이전 `conjugate()`는 극단적 크기에서 틀린 값을 냈고(아래 참고) `invert()`는 그런 입력에서 더 정확하다. 이전과 비트 단위로 같은 결과는 보장하지 않는다.

### 극단적 크기

`invert()`/`inversed`는 `|q|²`이 `1e-250`~`1e300`이면 직접 계산해 한 번 나누고, 그 밖의 크기에서는 최대 성분으로 나눈 값을 사용한다. 그래서 `|q|²`이 overflow(`1e200` 수준 성분)하거나 underflow(`1e-200`)해도 결과가 유한하고, subnormal 성분도 소실되지 않는다. 이는 일반적인 부동소수점 반올림 오차 수준의 정확도이며 모든 유한 입력에 대해 완전히 반올림된 결과를 보장하지는 않는다. 역원 자체가 유한 범위를 넘으면(예: 성분 `1e-310`) `Infinity`가 된다. 이전 `conjugate()`는 이런 입력에서 `|q|²`이 `Infinity`이면 0, 0이면 변경 없음으로 잘못된 결과를 냈다. NaN/Infinity 입력은 정책 밖이며 NaN이 전파된다.
