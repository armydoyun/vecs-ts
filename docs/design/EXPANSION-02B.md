# EXPANSION-02B 행렬-벡터 곱 및 동차 좌표 변환

> 상태: 설계 승인 및 PR #19 병합. 02B1(`multiplyVector`)은 PR #21로 병합됐다. 02B2(`transformPoint`/`transformDirection`)는 소유자가 `w = 0`·affine 방향 정책을 승인했고 PR #22에서 독립 검증 후 병합됐다(main CI 성공).  
> 기준: 설계는 `main` `63a69a5`(EXPANSION-02A PR #18 병합), 02B2 구현은 `main` `51d970d`(PR #21 병합).

## 1. 목표와 범위

EXPANSION-02A에서 `Mat4`의 기본 행렬 시스템이 완성됐다. 다음은 `Mat2`/`Mat3`/`Mat4`를 실제 벡터에 적용할 수 있도록 행렬-벡터 곱을 추가하고, 2D·3D 동차 좌표에서 점과 방향을 명시적으로 변환하는 API를 제공한다.

이번 단계는 기존 행렬 곱 `MatN.mul(MatN, MatN)` 및 인스턴스 `matrix.mul(otherMatrix)`와 구분되는 벡터 적용 API다. 모든 행렬은 행 우선 저장을 유지하고, 수학적으로는 열벡터에 `Mv`를 적용한다.

범위는 두 개의 독립 구현 단위로 나눈다.

- **EXPANSION-02B1:** `Mat2`/`Mat3`/`Mat4`의 동일 차원 행렬-벡터 곱.
- **EXPANSION-02B2:** `Mat3`의 2D 동차 점·방향 변환, `Mat4`의 3D 동차 점·방향 변환.

각 단위는 별도 구현 PR, 독립 검증, 결함 보완, 병합 순서로 진행한다. 02B1이 병합되기 전 02B2를 병렬 구현하지 않는다.

## 2. EXPANSION-02B1 — 동일 차원 행렬-벡터 곱

### 2.1 공개 API

| 클래스 | 정적 API | 인스턴스 API | 입력 | 반환 |
| --- | --- | --- | --- | --- |
| `Mat2` | `Mat2.multiplyVector(matrix, vector)` | `matrix.multiplyVector(vector)` | `Vec2Like` | 새 `Vec2` |
| `Mat3` | `Mat3.multiplyVector(matrix, vector)` | `matrix.multiplyVector(vector)` | `Vec3Like` | 새 `Vec3` |
| `Mat4` | `Mat4.multiplyVector(matrix, vector)` | `matrix.multiplyVector(vector)` | `Vec4Like` | 새 `Vec4` |

정적 메서드는 행렬과 벡터를 인수로 받는다. 인스턴스 메서드는 receiver 행렬에 벡터를 적용한다. 두 형태는 같은 계산을 수행하며 행렬이나 입력 벡터를 변경하지 않고 독립된 새 벡터를 반환한다.

`multiplyVector`를 선택한다. `mulVec`보다 길지만 약어 해석 없이 행렬이 벡터를 곱한다는 의미를 바로 전달한다. 기존 `mul`이 행렬-행렬 곱을 뜻하므로 `mul`을 벡터까지 받도록 넓히거나 유니언 타입으로 만들지 않는다. 벡터 클래스에 `applyMatrix` 계열 메서드를 추가하지 않는다. 행렬 측 API로 통일하면 정적·인스턴스 연산의 기존 배치를 유지하면서 여섯 벡터 클래스의 공개 API를 불필요하게 늘리지 않는다.

### 2.2 수학적 정의

행렬은 열벡터에 왼쪽에서 적용한다. 성분은 다음과 같다.

```text
Mat2: (x', y') = (
    m00*x + m01*y,
    m10*x + m11*y
)

Mat3: (x', y', z') = (
    m00*x + m01*y + m02*z,
    m10*x + m11*y + m12*z,
    m20*x + m21*y + m22*z
)

Mat4: (x', y', z', w') = (
    m00*x + m01*y + m02*z + m03*w,
    m10*x + m11*y + m12*z + m13*w,
    m20*x + m21*y + m22*z + m23*w,
    m30*x + m31*y + m32*z + m33*w
)
```

이는 저장 순서와 별개인 수학적 규약이다. 비대칭 행렬을 이용한 테스트로 행·열을 뒤집거나 행벡터로 적용하는 구현을 검출한다.

### 2.3 입력·수치·변경 계약

- 차원별 필수 구조 타입을 사용한다: `Vec2Like`, `Vec3Like`, `Vec4Like`. 선택 성분이 있는 `VecLike`나 배열 입력은 받지 않는다.
- 반환은 실수 벡터 `Vec2`/`Vec3`/`Vec4`다. 정수 벡터 입력을 위한 별도 오버로드는 추가하지 않는다.
- 행렬과 입력 벡터는 변경하지 않는다. 결과는 입력과 독립된 객체다.
- 입력 검증, epsilon, 정규화, 예외를 새로 도입하지 않는다. 계산은 기존 `Float64Array` 및 JavaScript 숫자 연산을 따르며 `NaN`/Infinity, overflow/underflow는 일반 산술 규칙에 따라 전파된다.
- `matrix.multiplyVector(vector)`는 행렬 receiver를 변경하지 않는 읽기 연산이다. 기존의 가변 인스턴스 산술(`matrix.mul(otherMatrix)`)과 혼동하지 않도록 문서와 JSDoc에 명시한다.

## 3. EXPANSION-02B2 — 동차 점·방향 변환

02B1의 원시 `MatN × VecN`과 구분하여, 2D 점은 `Mat3`, 3D 점은 `Mat4`로 적용하는 편의 API다. 이 API는 동차 좌표의 마지막 성분을 명시적으로 처리한다.

### 3.1 공개 API

| 클래스 | 정적 API | 인스턴스 API | 입력 | 반환 |
| --- | --- | --- | --- | --- |
| `Mat3` | `Mat3.transformPoint(matrix, point)` | `matrix.transformPoint(point)` | `Vec2Like` | 새 `Vec2` |
| `Mat3` | `Mat3.transformDirection(matrix, direction)` | `matrix.transformDirection(direction)` | `Vec2Like` | 새 `Vec2` |
| `Mat4` | `Mat4.transformPoint(matrix, point)` | `matrix.transformPoint(point)` | `Vec3Like` | 새 `Vec3` |
| `Mat4` | `Mat4.transformDirection(matrix, direction)` | `matrix.transformDirection(direction)` | `Vec3Like` | 새 `Vec3` |

모든 메서드는 입력 행렬과 벡터를 변경하지 않는다. 결과는 독립된 새 벡터다. `Mat2`에는 별도 point/direction API를 만들지 않는다. `Mat2 × Vec2`는 이미 2D 선형 변환을 완전히 표현한다.

### 3.2 점 변환

`transformPoint`는 점에 동차 성분 1을 붙여 곱하고, 결과의 마지막 성분으로 나눈다.

```text
Mat3:
xh = m00*x + m01*y + m02
yh = m10*x + m11*y + m12
wh = m20*x + m21*y + m22
result = Vec2(xh / wh, yh / wh)

Mat4:
xh = m00*x + m01*y + m02*z + m03
yh = m10*x + m11*y + m12*z + m13
zh = m20*x + m21*y + m22*z + m23
wh = m30*x + m31*y + m32*z + m33
result = Vec3(xh / wh, yh / wh, zh / wh)
```

- affine 행렬에서는 `wh = 1`이므로 일반적인 이동·회전·스케일 적용과 같다.
- projective 행렬에서는 동차 나눗셈을 수행한다.
- `wh === 0`을 특별히 거부하지 않는다. 직접 나눗셈을 수행해 JavaScript IEEE-754 결과(`±Infinity` 또는 `NaN`)를 반환한다. 새 `RangeError`나 epsilon은 도입하지 않는다.
- 입력 및 행렬의 비유한 성분도 일반 산술 규칙을 따른다.

### 3.3 방향 변환

`transformDirection`은 이동 성분을 제외한 선형 부분만 적용한다.

- `Mat3`: 좌상단 2×2 블록으로 `Vec2`를 변환한다.
- `Mat4`: 좌상단 3×3 블록으로 `Vec3`를 변환한다.
- 결과를 자동 정규화하지 않는다. 스케일이 포함된 행렬이면 방향 벡터의 길이도 그에 따라 바뀐다.
- **전제 조건:** 입력 행렬은 affine이어야 한다. 즉 `Mat3`의 마지막 행은 `[0, 0, 1]`, `Mat4`의 마지막 행은 `[0, 0, 0, 1]`이어야 한다. 이 전제는 런타임 epsilon 검사로 확인하지 않는다. projective 변환에서 위치에 따른 방향 변화는 단순한 좌상단 선형 블록만으로 표현되지 않기 때문이다.
- 법선 변환(`transformNormal`, 역전치 적용)은 이 단계에 포함하지 않는다.

## 4. 의존성 및 구현 구조

- 각 행렬 파일은 해당 벡터 클래스(`vec2.js`, `vec3.js`, `vec4.js`)를 직접 가져와 결과 객체를 생성한다. 벡터 shape 타입은 `vec.js`에서 type-only import한다.
- `vec.ts` 배럴은 행렬과 벡터를 함께 재수출하지만, 벡터 구현 파일의 `vec.js` 참조는 type-only다. 따라서 행렬에서 벡터 클래스를 직접 가져와도 런타임 순환 의존성이 생기지 않아야 한다. 이 점은 Node ESM 모듈 초기화 및 모든 공개 진입점 테스트로 확인한다.
- NxN 범용 행렬 클래스, 상속, 공통 행렬 베이스, 동적 차원 루프 추상화는 만들지 않는다. 현재 고정 차원 클래스 구조에 맞춰 각 차원의 산술을 명시적으로 구현한다.
- `multiplyVector`는 결과 벡터 외에 임시 배열이나 임시 벡터를 만들지 않는다. `transformPoint`도 중간 동차 벡터를 생성하지 않고 성분을 직접 계산한다.
- 기존 `Mat2Array`/`Mat3Array`/`Mat4Array`, 패키지 진입점, `exports` 정책은 바꾸지 않는다. 공개 타입 선언은 빌드 결과와 일치해야 한다.

## 5. 구현에서 제외하는 항목

이번 02B에 포함하지 않는다.

- 이동·회전·스케일 행렬의 생성 팩토리
- `Quat` ↔ `Mat3`/`Mat4` 변환
- TRS 합성 및 분해
- Euler 회전 행렬 팩토리
- `lookAt`, view/camera 행렬
- 원근·직교 투영 행렬 생성
- 법선 변환, 역전치 행렬, 좌표계 변환 편의 API
- 정수 행렬·정수 벡터 연산
- 성능 최적화 또는 벤치마크 추가

이 항목들은 후속 기능에서 각자의 좌표계·회전·수치 계약을 별도로 설계한다. 특히 TRS의 곱 순서, quaternion 정규화 전제, 카메라 handedness/up 벡터, projection depth range 및 clip-space convention을 이번 행렬-벡터 연산과 한꺼번에 결정하지 않는다.

## 6. 테스트 및 수용 기준

### 6.1 02B1 테스트

- 각 차원에서 identity, zero, 비대칭 일반 행렬, 영벡터, 단위축 벡터를 검증한다.
- 행 우선/열벡터 규약을 확인하는 비대칭 고정 예제를 둔다.
- 고정 시드의 유한한 중간 크기 행렬·벡터 표본을 독립적인 중첩 배열 참조 계산과 비교한다. 제품의 `mul` 또는 `dot`을 기대값 생성에 재사용하지 않는다.
- 정적·인스턴스 결과가 일치하고 행렬·입력 벡터가 그대로이며 반환 객체가 독립적인지 확인한다.
- `NaN`, Infinity, overflow가 새 예외나 별도 정책 없이 JavaScript 산술을 따르는지 확인한다.
- `Vec2Like`/`Vec3Like`/`Vec4Like`의 NodeNext 및 Bundler 소비자 타입 검증을 추가한다.

### 6.2 02B2 테스트

- affine translation/rotation/scale에 대한 점 변환과 이동 무시 방향 변환을 각각 고정 예제로 검증한다.
- `wh ≠ 1`인 projective 행렬로 perspective divide가 수행되는지 확인한다.
- `wh = 0`에서 예외 없이 IEEE-754 결과가 반환되는지 확인한다.
- `transformDirection`이 마지막 행을 검사하거나 결과를 정규화하지 않는지, translation 열을 무시하고 길이를 보존하려고 하지 않는지 확인한다.
- 정적·인스턴스 일치, 입력 불변, 결과 독립성, 비유한 성분의 전파를 확인한다.
- 테스트 참조는 별도 배열 기반 공식 및 손으로 계산한 고정값을 사용한다.

### 6.3 전체 검증

각 구현 PR은 아래를 실제 실행하고 결과를 보고한다.

```sh
npm ci
npm run typecheck
npm test
npm run verify
npm run test:known
```

Node.js 22/24 CI, `dist/` 재현성, 실제 tarball 설치, README 예제, NodeNext/Bundler 소비자 타입, 모든 공개 진입점의 모듈 초기화를 확인한다. 구현 중 발견한 모든 문제는 [DEVELOPMENT.md §7](../DEVELOPMENT.md#7-pr-보고-형식)에 따라 PR에 보고한다. 실행하지 않은 검증을 성공으로 보고하지 않는다. 성능 주장은 측정 전에는 하지 않는다.

## 7. 호환성 및 문서

- 분류: **호환 추가**. 기존 API, 타입, import 경로 및 동작을 바꾸지 않는다.
- 패키지 버전은 소유자 승인 없이 변경하지 않는다(현재 1.6.0).
- 런타임 의존성은 추가하지 않는다.
- 구현 완료 후 `docs/CONTRACTS.md`, README 예제, `docs/CURRENT.md`, `docs/HANDOFF.md`를 갱신한다(02B1은 PR #21에서, 02B2는 PR #22에서 갱신).

## 8. 결정 상태 및 소유자 검토

### 확정된 결정

1. **API 이름과 배치:** `Mat2`/`Mat3`/`Mat4`에 `multiplyVector` 정적·인스턴스 API를 제공한다. `Mat3`/`Mat4`에는 `transformPoint`, `transformDirection` 정적·인스턴스 API를 제공한다. `multiplyVector`는 약어보다 의미가 직접 드러나는 이름으로 확정했다.

2. **점 변환의 `wh = 0`(소유자 승인):** 예외를 던지지 않고 IEEE-754 나눗셈 결과(`±Infinity` 또는 `NaN`)를 반환한다. 새 `RangeError`, epsilon, clipping, `w` 보정을 도입하지 않는다.
3. **방향 변환 전제(소유자 승인):** affine 행렬만 전제하고 런타임 affine 검사와 자동 정규화를 하지 않는다. projective 방향은 점 위치에 따른 미분(Jacobian) 문제이므로 단순 API로 가장하지 않는다.
4. **독립 객체(소유자 승인):** 두 연산 모두 입력을 바꾸지 않고 독립된 새 벡터를 반환한다.

## 9. EXPANSION-02B2 구현 결과

상태: PR #22(`expansion/02b2-homogeneous-transforms`) 병합 완료. 조율자 신규 테스트 12/12, 추가 극단 수치 10,000 사례, PR 및 main CI 성공 확인. 다음은 [EXPANSION-02C 설계](EXPANSION-02C.md).

- **구현:** `Mat3.transformPoint/transformDirection`(`Vec2Like` → 새 `Vec2`), `Mat4.transformPoint/transformDirection`(`Vec3Like` → 새 `Vec3`)의 정적·인스턴스 형태. 정적 메서드는 인스턴스에 위임한다. `Mat2`에는 추가하지 않았다. `multiplyVector`와 `mul`은 바뀌지 않았다.
- **점 변환:** 성분을 직접 계산해 `wh`로 **직접 나눈다**(`1 / wh`를 곱하지 않음). 역수는 `wh`가 극소일 때 불필요하게 overflow하기 때문이다(예: 분자와 `wh`가 모두 `Number.MIN_VALUE`면 결과는 1이지만 `1 / MIN_VALUE`는 `Infinity`). 임시 벡터·배열은 만들지 않는다. `wh = +0/-0`이면 `±Infinity` 또는 `NaN`이다. 합은 왼쪽부터 `m00x + m01y + m02`처럼 더하므로 부호 있는 0도 이 순서를 따른다(모든 항이 `-0`이어야 `wh = -0`).
- **방향 변환:** 좌상단 선형 블록만 읽는다. 이동 열과 마지막 행은 0과 곱하지 않고 아예 읽지 않으므로 그 성분의 `NaN`/`Infinity`는 결과에 전파되지 않는다. 비affine 행렬에서도 같은 선형 블록을 계산하지만 이는 projective 방향 변환의 보장이 아니다.
- **입력:** 필수 구조 타입 `Vec2Like`/`Vec3Like`만 받는다. 정수·상위 차원 벡터는 허용되고 초과 성분은 읽지 않으며 각 필수 성분은 한 번만 읽는다. 배열과 성분 부족 입력은 타입 오류다. 브랜드 타입·`never`·추가 오버로드는 없다.
- **테스트:** 신규 [matrix-transform](../../tests/matrix-transform.test.mjs) 12건(정상 회귀 640 → 652). 고정 예제, 동차 나눗셈(`wh` = 1, 2, -2, 좌표 의존, `±0`, 극소, 역수 overflow), 비유한·무관 성분, 고정 시드(200회) 배열 기반 참조 비교, affine 합성 순서, `Lp + t`, `T(p+d) - T(p) ≈ D(d)`, 정적·인스턴스 일치, 입력 불변·결과 독립, getter 1회 읽기. 소비자 타입(`@ts-expect-error` 포함)과 README 예제를 NodeNext/Bundler 소비자 및 실제 tarball 설치 검증에 연결했다.
- **한계:** `transformDirection`은 비affine 입력을 거부하거나 정규화하지 않는다. `transformNormal`(역전치)은 제공하지 않는다. `wh`가 0에 가까운 점의 결과는 큰 값 또는 `±Infinity`가 될 수 있고 호출자가 처리한다.
