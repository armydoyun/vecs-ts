# vecs-ts

**A modern, intuitive, and high-performance vector and matrix library for TypeScript and JavaScript.**

`vecs-ts`는 2D, 3D, 4D 벡터 및 행렬 연산을 위한 포괄적인 기능을 제공하며, 게임 개발, 컴퓨터 그래픽스, 물리 시뮬레이션 등 수학적 계산이 필요한 모든 프로젝트에 적합하도록 설계되었습니다. TypeScript로 작성되어 타입 안정성을 보장하며, 컴파일된 JavaScript는 모든 최신 환경에서 사용할 수 있습니다.

[![NPM version](https://img.shields.io/npm/v/vecs-ts.svg)](https://www.npmjs.com/package/vecs-ts)
[![License](https://img.shields.io/npm/l/vecs-ts.svg)](#-라이선스-license)

---

## ✨ 특징 (Features)

* **직관적인 API**: `add`, `mul`, `dot`, `cross` 등 명확하고 이해하기 쉬운 메서드 이름을 사용합니다.
* **타입 안전성**: TypeScript로 작성되어 개발 단계에서 오류를 줄이고 자동 완성을 완벽하게 지원합니다.
* **성능 최적화**: 내부적으로 `Float64Array` 및 `Int32Array`를 사용하여 메모리 효율성과 계산 속도를 높였습니다.
* **불변성 및 가변성 지원**: `.clone` 게터(getter)나 정적 메서드(`Vec3.add()`)를 사용하여 불변성을 유지하거나, 인스턴스 메서드(`vec.add()`)를 통해 가변적으로(in-place) 연산하여 성능을 최적화할 수 있습니다.
* **포괄적인 기능**: `Vec2`, `Vec3`, `Vec4`, `Quat`, `Mat2`, `Mat3`, `Mat4` 등 필수적인 모든 타입을 지원하며, 선형 보간(`lerp`), 구면 선형 보간(`slerp`), 정규화, 반사, 회전 등 풍부한 유틸리티를 제공합니다.
* **이터러블(Iterable)**: 모든 벡터와 행렬 클래스는 이터러블 프로토콜을 구현하여 `for...of` 루프나 스프레드 문법(`...`)과 함께 자연스럽게 사용할 수 있습니다.

---

## 🚀 설치 (Installation)

```bash
npm install vecs-ts
```

---

## 💡 사용법 (Usage)

### 기본 가져오기 (Import)

이 패키지는 **ESM 전용**입니다(`"type": "module"`). CommonJS 빌드와 `exports` 필드는 없으며,
`require('vecs-ts')`는 지원하지 않습니다. 기존의 개별 모듈 경로(`vecs-ts/dist/vec3.js` 등)도 그대로 가져올 수 있습니다.

```typescript
import { Vec2, Vec3, Quat, Mat3 } from 'vecs-ts';
import Vec3Direct from 'vecs-ts/dist/vec3.js'; // 같은 클래스 객체
```

### Vec3 사용 예시

```typescript
// 벡터 생성
const v1 = new Vec3(1, 2, 3);
const v2 = new Vec3(4, 5, 6);

// --- 불변 연산 (정적 메서드 사용) ---
// 새로운 Vec3 객체를 반환하며, 원본(v1, v2)은 변경되지 않습니다.
const v3 = Vec3.add(v1, v2);
console.log(v3.toString()); // "(5.00, 7.00, 9.00)"
console.log(v1.toString()); // "(1.00, 2.00, 3.00)" (원본 유지)

// --- 가변 연산 (인스턴스 메서드 사용) ---
// v1.clone을 통해 원본을 복사한 후 연산합니다.
const v4 = v1.clone.add(v2);
console.log(v4.toString()); // "(5.00, 7.00, 9.00)"

// 원본 v1을 직접 변경합니다. (체이닝 가능)
v1.add(v2).mulScalar(2);
console.log(v1.toString()); // "(10.00, 14.00, 18.00)"

// 정규화 및 길이 계산
const normalizedV1 = v1.normalized; // 새로운 정규화된 벡터 반환
const length = v1.length; // 벡터의 크기(길이) 계산

console.log(`Length: ${length}`);
console.log(`Normalized: ${normalizedV1.toString()}`);

// 내적 및 외적
const dotProduct = Vec3.dot(v1, v2);
const crossProduct = Vec3.cross(v1, v2);

console.log(`Dot Product: ${dotProduct}`);
console.log(`Cross Product: ${crossProduct.toString()}`);
```

### Quat (쿼터니언) 및 회전

3D 벡터 회전은 오른손 규약의 능동 회전이며, 라디안과 열벡터를 기준으로 합니다.
양의 `Math.PI / 2` 회전은 +X축에서 +Y를 +Z로, +Y축에서 +X를 −Z로, +Z축에서 +X를 +Y로 보냅니다.

`RotationPriority.XYZ`는 고정 좌표축을 기준으로 X, Y, Z 차례로 적용합니다.
열벡터 행렬 곱은 `Rz * Ry * Rx`이며 쿼터니언 곱은 `qz * qy * qx`입니다.
`Quat.rotateVec3`는 단위 쿼터니언을, 축·각도 API는 단위 축을 전제로 합니다.
Minecraft Bedrock의 좌표·카메라·Euler 규약과의 변환은 해당 환경에서 별도로 검증해야 합니다.

```typescript
import { Vec3, Quat, RotationPriority } from 'vecs-ts';

const point = new Vec3(1, 0, 0);
const axis = new Vec3(0, 1, 0); // Y축을 기준으로 회전
const angle = Math.PI / 2; // 90도

// Y축 기준으로 90도 회전
point.rotationFromQuaternion(axis, angle);

console.log(point.round(5).toString()); // "(0.00, 0.00, -1.00)"

// 오일러 각도를 이용한 회전
const eulerAngles = new Vec3(0, Math.PI / 2, 0);
point.rotationFromEuler(eulerAngles, RotationPriority.YXZ);

console.log(point.round(5).toString()); // "(-1.00, 0.00, 0.00)"
```

**호환성.** RECOVERY-03A에서 `Vec3.rotateY`와 `IntVec3.rotateY`의 방향을 반전했습니다.
이전 방향에 의존하는 호출은 전달하는 각도의 부호를 바꾸면 기존 방향을 얻을 수 있습니다.
`IntVec3`의 회전 결과는 성분별 `Math.floor` 후 Int32에 저장하며, 정수 경계에서는 회전 공식의 반올림 차이가 결과에 반영될 수 있습니다.

`Quat.conjugate()`는 `this`를 켤레로 바꾸고, `Quat.conjugated`는 켤레를 새 객체로 반환합니다. 역원 `q*/|q|²`은 `invert()`(`this` 변경)와 `inversed`(새 객체)이며 영쿼터니언이면 `RangeError`를 던집니다. 이전에 `conjugate()`가 역원을 저장했으므로 [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)를 참고하세요.
[Euler 순서, 입력 전제 및 호환성 상세](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/RECOVERY-03A.md)

### 행렬 (Matrix) 사용 예시

```typescript
import { Mat3 } from 'vecs-ts';

const matrix = new Mat3(
    1, 2, 3,
    0, 1, 4,
    5, 6, 0
);

const product = Mat3.mul(matrix, Mat3.identity);
const inverse = matrix.inversed;
const transpose = matrix.transposed;

console.log(product.toString());
/*
┌ 1 2 3 ┐
│ 0 1 4 │
└ 5 6 0 ┘
*/
console.log([...inverse].map(v => Math.round(v))); // [-24, 18, 5, 20, -15, -4, -5, 4, 1] (반올림 오차 포함 값을 반올림)
console.log([...transpose]); // [1, 0, 5, 2, 1, 6, 3, 4, 0]
```

`Mat2`, `Mat3`, `Mat4`의 생성자와 이터레이터는 행 우선 순서를 사용합니다. 수식에서는
열벡터에 `Mv`를 적용하며, `Mat3.mul(A, B)`는 `B`를 먼저 적용한 뒤 `A`를
적용하는 합성 `A(Bv)`에 해당합니다. `scalar(s)`는 배율 `s`를 대각선에 둔
`sI`입니다.

`frobeniusNorm`은 전체 성분의 제곱합의 제곱근이고 `norm`은 그 별칭입니다(유도
2-노름이 아닙니다). `norm1`은 최대 열 절댓값 합, `normInf`는 최대 행 절댓값 합입니다.
`get`, `set`, `getRow`, `getColumn`(`Mat3`와 `Mat4`는 `getMinor`, `getCofactor`도)은 `0` 이상
차원 미만의 정수가 아닌 인덱스에 `RangeError`를 던집니다. 이전 동작에서 바뀐 변경은
[마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)에 있습니다.
[행렬 규약 및 수치 한계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/RECOVERY-03C.md)

#### Mat4

```typescript
import { Mat4 } from 'vecs-ts';
import type { Mat4Array } from 'vecs-ts/dist/mat.js';

const entries: Mat4Array = [
    1, 0, 0, 2,
    0, 2, 0, 3,
    0, 0, 4, 4,
    0, 0, 0, 1,
];
const m = new Mat4(...entries);

console.log(m.determinant);                       // 8
console.log([...m.inversed]);                     // [1, 0, 0, -2, 0, 0.5, 0, -1.5, 0, 0, 0.25, -1, 0, 0, 0, 1]
console.log(Mat4.mul(m, m.inversed).toString());  // 단위행렬
console.log(m.clone.invert().mul(m).trace);       // 4
```

`Mat2`/`Mat3`/`Mat4`의 `invert`/`inversed`는 같은 수치 정책을 씁니다(아래). `Mat4`는 `Mat3`와 같은 API(정적 `add`/`sub`/`mul`, 인스턴스 `add`/`sub`/`mul`과 스칼라 연산,
`transpose`/`transposed`, 노름, `determinant`, `getMinor`/`getCofactor`, `cofactorMatrix`,
`adjugate`, `invert`/`inversed`)를 4×4로 제공하며 `A.mul(A)`도 변경 전 성분의 `A²`입니다.
`determinant`는 직접 계산식이며 표현 범위를 벗어나면 `Infinity`/`0`이 됩니다(역행렬 판정과 무관). `Mat2`/`Mat3`/`Mat4`의 `invert`/`inversed`는
부분 피벗 Gauss–Jordan 소거로 계산하며 `invert`는 성공 시에만 receiver를 바꾸고 `inversed`와 같은 결과 또는 예외를 냅니다. 계산된 피벗이 정확히 0이면 같은 메시지의
`Error`를, 비유한 입력이나 표현할 수 없는 역행렬이면 `RangeError`를 던지고 행렬은 변경되지 않습니다.
소거 후 역행렬 후보의 두 방향 잔차 `max(maxAbs(A·X − I), maxAbs(X·A − I))`가 비유한 값이거나 `1e-6`을
넘으면 역시 `RangeError`입니다(결과 품질 기준이며 특이성 판정이 아닙니다). 절대 피벗 epsilon은 쓰지 않으므로
정확한 특이성 판정은 보장하지 않고, 조건수가 매우 큰 가역 행렬도 거부될 수 있습니다.
[Mat4 설계와 수치 한계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02A.md)

#### 행렬-벡터 곱 (`multiplyVector`)

```typescript
import { Mat2, Mat3, Mat4, Vec3 } from 'vecs-ts';

// 행 우선으로 저장하고 열벡터에 Mv를 적용합니다. 각 결과 성분은 행렬의 행과 벡터의 내적입니다.
const m3 = new Mat3(
    1, 2, 3,
    0, 1, 4,
    5, 6, 0
);
const v = new Vec3(2, -1, 3);

console.log(Mat3.multiplyVector(m3, v).toArray()); // [9, 11, 4]
console.log(m3.multiplyVector(v).toArray());       // [9, 11, 4] (정적 형태와 같은 결과)
console.log(v.toArray(), [...m3]);                 // 행렬과 입력 벡터는 바뀌지 않습니다

const quarterTurn = new Mat2(
    0, -1,
    1,  0
);
console.log(quarterTurn.multiplyVector({ x: 1, y: 0 }).toArray()); // [0, 1]

const m4 = new Mat4(
    1, 0, 0, 2,
    0, 2, 0, 3,
    0, 0, 4, 4,
    0, 0, 0, 1
);
console.log(m4.multiplyVector({ x: 1, y: 1, z: 1, w: 1 }).toArray()); // [3, 5, 8, 1]
```

`Mat2.multiplyVector(matrix, vector)`와 `matrix.multiplyVector(vector)`는 `Vec2Like`를 받아 새 `Vec2`를,
`Mat3`는 `Vec3Like` → `Vec3`, `Mat4`는 `Vec4Like` → `Vec4`를 반환합니다. 필요한 성분이 모두 있는 구조적
객체만 받으며(선택 성분이 있는 `VecLike`, 낮은 차원의 벡터, 배열은 타입 오류) 상위 차원의 추가 성분은 읽지
않습니다. 인스턴스 형태도 receiver 행렬을 바꾸지 않는 읽기 연산입니다(행렬을 바꾸는 `matrix.mul(other)`와
다릅니다). 입력 검증·epsilon·예외는 없으며 `NaN`/`Infinity`와 overflow/underflow는 JavaScript 산술 규칙을
따릅니다. `Mat4.multiplyVector`는 원시 4성분 곱이며 동차 나눗셈을 하지 않습니다.
[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02B.md)

#### 동차 점·방향 변환 (`transformPoint` / `transformDirection`)

```typescript
import { Mat3, Mat4 } from 'vecs-ts';

// 이동 (5, -2)를 가진 2D affine 행렬: 90° 회전 + 이동
const m = new Mat3(
    0, -1,  5,
    1,  0, -2,
    0,  0,  1
);
console.log(m.transformPoint({ x: 1, y: 0 }).toArray());     // [5, -1] (이동이 적용됩니다)
console.log(m.transformDirection({ x: 1, y: 0 }).toArray()); // [0, 1]  (이동은 무시됩니다)
console.log(Mat3.transformPoint(m, { x: 2, y: 3 }).toArray()); // [2, 0] (정적 형태와 같은 결과)

// 투영 행렬에서는 마지막 성분 wh로 나눕니다: wh = 1 + z
const projective = new Mat4(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 1, 1
);
console.log(projective.transformPoint({ x: 2, y: 4, z: 1 }).toArray()); // [1, 2, 0.5]

// 방향은 정규화되지 않습니다
const scale = new Mat4(
    2, 0, 0, 0,
    0, 3, 0, 0,
    0, 0, 4, 0,
    0, 0, 0, 1
);
console.log(scale.transformDirection({ x: 1, y: 1, z: 1 }).toArray()); // [2, 3, 4]
```

세 연산은 서로 다릅니다.

- `multiplyVector`: 같은 차원의 원시 행렬-벡터 곱입니다. 동차 성분을 붙이지도, 나누지도 않습니다.
- `transformPoint`: 점에 동차 성분 1을 붙여 곱한 뒤 마지막 성분 `wh`로 나눕니다. `Mat3`는 `Vec2Like` → `Vec2`,
  `Mat4`는 `Vec3Like` → `Vec3`이며 affine과 projective 행렬을 모두 지원합니다. `wh`가 `0`/`-0`이어도 예외 없이
  JavaScript 나눗셈 결과(`±Infinity` 또는 `NaN`)를 반환하며 epsilon·클리핑은 없습니다.
- `transformDirection`: affine 행렬의 좌상단 선형 블록(`Mat3` 2×2, `Mat4` 3×3)만 적용합니다. 이동 열과 마지막 행은
  읽지 않고 결과를 정규화하지 않으므로 스케일·반사·shear가 길이와 방향에 그대로 반영됩니다. 마지막 행이
  `[0, 0, 1]`(`Mat3`) 또는 `[0, 0, 0, 1]`(`Mat4`)인 행렬을 전제하지만 런타임에서 검사하지 않으며, projective 방향 변환을
  보장하지 않습니다. 법선 변환(`transformNormal`)은 제공하지 않습니다.

`Mat2`에는 두 메서드가 없습니다. 모든 메서드는 행렬과 입력을 바꾸지 않고 독립된 새 벡터를 반환합니다.
[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02B.md)

#### 변환 행렬 생성 (정적 팩토리)

```typescript
import { Mat2, Mat3, Mat4 } from 'vecs-ts';

// 3D: 먼저 스케일, 다음 Z축 90° 회전, 마지막으로 이동 (T·R·S에서는 오른쪽이 먼저 적용됩니다)
const t = Mat4.fromTranslation({ x: 10, y: 20, z: 30 });
const r = Mat4.fromRotationZ(Math.PI / 2);
const s = Mat4.fromScale({ x: 2, y: 3, z: 4 });
const trs = Mat4.mul(t, Mat4.mul(r, s));
console.log(trs.transformPoint({ x: 1, y: 1, z: 1 }).toArray());     // 약 [7, 22, 34]
console.log(trs.transformDirection({ x: 1, y: 1, z: 1 }).toArray()); // 약 [-3, 2, 4] (이동은 무시)

// 2D 동차: Mat3의 Z축 회전은 2D 동차 회전으로도 쓸 수 있습니다
const m = Mat3.mul(Mat3.fromTranslation2D({ x: 1, y: 0 }), Mat3.fromRotationZ(Math.PI / 2));
console.log(m.transformPoint({ x: 1, y: 0 }).toArray()); // 약 [1, 1]

// 2D 선형: Mat2
console.log(Mat2.fromRotation(Math.PI / 2).multiplyVector({ x: 1, y: 0 }).toArray()); // 약 [0, 1]
```

13개 정적 팩토리가 새 행렬을 반환합니다(인스턴스 형태, 별칭, 오버로드는 없습니다).

| 클래스 | 팩토리 | 의미 |
| --- | --- | --- |
| `Mat2` | `fromScale(Vec2Like)`, `fromRotation(radians)` | 2D 선형 스케일, 2D 능동 회전 |
| `Mat3` | `fromTranslation2D(Vec2Like)`, `fromScale2D(Vec2Like)` | **2D 동차** 이동, 스케일(마지막 성분 1) |
| `Mat3` | `fromScale3D(Vec3Like)`, `fromRotationX/Y/Z(radians)` | **3D 선형** 스케일과 회전. `fromRotationZ`는 2D 동차 회전으로도 쓰입니다 |
| `Mat4` | `fromTranslation(Vec3Like)`, `fromScale(Vec3Like)`, `fromRotationX/Y/Z(radians)` | 3D 동차 변환 |

- 행 우선 저장, 열벡터 `Mv`, 오른손 능동 회전, 라디안입니다. `π/2` 회전에서 X축은 +Y→+Z, Y축은 +X→−Z, Z축과 2D는 +X→+Y입니다.
  이동은 마지막 **열**에 저장되며 점에만 적용되고 방향에서는 무시됩니다. 동차 행렬의 마지막 행은 정확한 상수입니다.
- 이동·스케일 성분은 그대로 저장합니다. 0·음수 스케일(차원 붕괴·반사)도 허용하며 역행렬 가능성을 보장하지 않습니다. 새 검증·epsilon·예외는 없고
  `NaN`/`Infinity`는 일반 IEEE 산술을 따릅니다. 비유한 각도는 삼각함수 항이 `NaN`이 되고 상수 항은 그대로입니다. `cos(π/2)`를
  0으로 보정하지 않으며(약 `6.1e-17`), `Mat2`/`Mat3`/`Mat4.scalar(k)`는 동차 스케일의 대체물이 아닙니다(전체 대각이 `k`).
- 벡터 입력은 구조적 `Vec2Like`/`Vec3Like`이며 필요한 성분만 한 번씩 읽습니다(상위 차원·정수 벡터 허용, 배열은 타입 오류).
  각 회전은 `Math.sin`/`Math.cos`를 한 번씩 계산합니다.

[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03A.md)

#### 3D 회전 행렬 생성 (임의 축·Euler·쿼터니언)

```typescript
import { Mat3, Mat4, RotationPriority } from 'vecs-ts';

// 임의 축: 길이는 무관하며 (1,1,1) 방향 2π/3 회전은 X→Y→Z→X
const diagonal = Mat3.fromAxisAngle({ x: 1, y: 1, z: 1 }, (2 * Math.PI) / 3);
console.log(diagonal.multiplyVector({ x: 1, y: 0, z: 0 }).toArray()); // 약 [0, 1, 0]

// Euler: 기본 순서 XYZ는 X, Y, Z 순으로 적용(고정축). 순서는 RotationPriority로 지정
const e = Mat3.fromEuler(Math.PI / 2, Math.PI / 2, 0);
console.log(e.multiplyVector({ x: 0, y: 1, z: 0 }).toArray()); // 약 [1, 0, 0]
const f = Mat3.fromEuler(Math.PI / 2, Math.PI / 2, 0, RotationPriority.YXZ);
console.log(f.multiplyVector({ x: 0, y: 1, z: 0 }).toArray()); // 약 [0, 0, 1]

// 쿼터니언(x, y, z, w; w는 스칼라부): 비단위도 방향만 사용해 순수 회전이 됩니다
const q = Mat4.fromQuat({ x: 0, y: 0, z: 10 * Math.SQRT1_2, w: 10 * Math.SQRT1_2 });
console.log(q.transformDirection({ x: 1, y: 0, z: 0 }).toArray()); // 약 [0, 1, 0]
```

`Mat3`와 `Mat4`에 각각 `fromAxisAngle(axis: Vec3Like, radians)`, `fromEuler(x, y, z, priority?)`, `fromQuat(quaternion: Vec4Like)`가 있습니다(총 6개 정적 메서드,
`Mat2`에는 없습니다). `Mat3` 결과는 3D 선형용이고 `Mat4` 결과는 같은 회전을 좌상단에 두고 마지막 행·열이 `(0 0 0 1)`인 3D 동차용입니다.

- 행 우선 저장, 열벡터 `Mv`, 오른손 능동 회전, 라디안입니다. `fromEuler`는 기존 `Quat.fromEuler`와 같은 고정축 순서(`RotationPriority`, 기본 `XYZ`)를 쓰며
  잘못된 `priority`는 기존과 같은 `Error("Invalid rotation priority")`입니다.
- **축과 쿼터니언은 길이와 무관하게 방향만 사용합니다.** 최대 성분으로 나눈 뒤 단위화하므로 `Number.MIN_VALUE`·`Number.MAX_VALUE` 크기도 처리하고
  원래 크기의 제곱합은 계산하지 않습니다. 쿼터니언은 `q`와 `-q`, 양의·음의 배수가 같은 회전입니다. 이는 기존 `Vec3`/`Quat` 회전의 단위 전제를 바꾸지 않으며
  이 6개 팩토리에만 적용됩니다.
- **영·비유한 축/쿼터니언**(모든 성분이 `0` 또는 `-0`, `NaN`, `±Infinity` 포함)은 `RangeError`이며 각도가 0이어도 마찬가지입니다. 영 쿼터니언을 항등으로 해석하지 않습니다.
- 각도는 일반 IEEE 산술입니다: 크기 제한·mod·epsilon·스냅이 없고 `cos(π/2)`를 0으로 보정하지 않습니다. 비유한 각도는 예외 없이 회전 블록 전체가 `NaN`이며
  `Mat4`의 나머지 상수 항은 그대로입니다. 부호 있는 0을 정규화하지 않습니다.
- 입력의 필수 성분(`x, y, z` 또는 `x, y, z, w`)을 한 번씩 읽고 바꾸지 않으며(상위 차원·정수 벡터·`Quat` 허용, 배열은 타입 오류) 항상 새 행렬을 반환합니다.

[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03B.md)

#### 2D/3D TRS 합성 (이동·회전·스케일)

```typescript
import { Mat3, Mat4 } from 'vecs-ts';

// 3D: 스케일 → 회전 → 이동 순서(T·R·S). 회전은 scalar-last 쿼터니언 (x, y, z, w)
const world = Mat4.fromTRS(
    { x: 10, y: 20, z: 30 },                                // translation
    { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },        // rotation: Z축 π/2
    { x: 2, y: 3, z: 4 },                                   // scale
);
console.log(world.transformPoint({ x: 1, y: 1, z: 1 }).toArray());     // 약 [7, 22, 34]
console.log(world.transformDirection({ x: 1, y: 1, z: 1 }).toArray()); // 약 [-3, 2, 4] (이동은 무시)

// 2D 동차: 라디안 각도 하나
const m = Mat3.fromTRS2D({ x: 10, y: 20 }, Math.PI / 2, { x: 2, y: -3 });
console.log(m.transformPoint({ x: 1, y: 1 }).toArray());     // 약 [13, 22]
console.log(m.transformDirection({ x: 1, y: 1 }).toArray()); // 약 [3, 2]

// 계층: parent가 마지막에 적용됩니다(local → parent/world). 정적 mul은 입력을 바꾸지 않습니다
const child = Mat4.mul(world, Mat4.fromTRS({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 }));
```

`Mat3.fromTRS2D(translation: Vec2Like, radians: number, scale: Vec2Like)`와 `Mat4.fromTRS(translation: Vec3Like, rotation: Vec4Like, scale: Vec3Like)`
정적 팩토리 2개입니다. 열벡터 `M = T·R·S = [R·diag(s) t; 0 1]`이며 점은 `R·diag(s)·p + t`로 변환됩니다. **스케일은 회전 행렬의 각 열**에 곱해지고
이동은 마지막 열에 그대로 저장됩니다(마지막 행은 정확한 상수). 원점 기준이며 pivot·shear는 지원하지 않습니다.

- 0·음수·비균일 스케일은 허용됩니다(차원 붕괴·반사). 역행렬이 있는지는 보장하지 않으며 `world → local`은 `M.inversed`가 성공할 때만 가능합니다.
- 이동·스케일·2D 각도는 기존 03A와 같은 IEEE 산술입니다(새 검증·epsilon 없음). 쿼터니언은 03B와 같아서 유한 비영이면 크기와 무관하게 순수 회전이고
  영·비유한 쿼터니언은 `RangeError`입니다(모든 스케일이 0이어도 마찬가지). 비유한 각도는 `Mat3`의 좌상단 2×2 전체를 `NaN`으로 만듭니다.
- 직접식으로 계산하므로 일반 행렬 곱(`mul`)과 달리 비유한 값의 전파 범위와 부호 있는 0이 다를 수 있습니다. 예를 들어 `tx = Infinity`는 마지막 열에 그대로 남지만
  조밀 곱은 `0 × Infinity`로 `NaN`을 선형부에 퍼뜨릴 수 있습니다. 유한 일반 입력에서는 `mul(T, mul(R, S))`와 수치 오차 범위에서 같습니다.
- 필수 성분만 역할별로 한 번씩 읽고(상위 차원·정수 벡터·`Quat` 허용, 배열·회전 행렬 입력은 타입 오류) 입력을 바꾸지 않습니다. 회전 추출·TRS 분해는 제공하지 않습니다.

[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03C.md)

#### 카메라 view 행렬 (lookAt)

```typescript
import { Mat4 } from 'vecs-ts';

// 오른손 world → view. 카메라 앞쪽은 view의 -Z, +X는 오른쪽, +Y는 위쪽
const view = Mat4.lookAt(
    { x: 1, y: 2, z: 3 },   // eye
    { x: 2, y: 2, z: 3 },   // target
    { x: 0, y: 1, z: 0 },   // up (필수, 단위·직교일 필요 없음)
);
console.log(view.transformPoint({ x: 1, y: 2, z: 3 }).toArray()); // [0, 0, 0] (eye는 원점)
console.log(view.transformPoint({ x: 2, y: 2, z: 3 }).toArray()); // [0, 0, -1] (target은 -Z)
// 위 view 행(행 우선, 부호 있는 0은 달라질 수 있음): [0, 0, 1, -3,  0, 1, 0, -2,  -1, 0, 0, 1,  0, 0, 0, 1]
```

`Mat4.lookAt(eye: Vec3Like, target: Vec3Like, up: Vec3Like): Mat4` 정적 팩토리 1개입니다. 행 우선·열벡터이며 **world → view** 행렬을 반환합니다
(카메라의 world pose는 이 행렬의 역행렬이며 별도 API는 없습니다). 투영·clip-space·depth range는 이 API의 계약이 아닙니다.

- 카메라 축은 `z = normalize(eye − target)`, `x = normalize(up × z)`, `y = z × x`이고 `x = y × z`로 한 번 더 재구성해 직교 단위 기저를 만듭니다.
  행렬은 `[x −x·eye; y −y·eye; z −z·eye; 0 0 0 1]`입니다(마지막 행은 정확한 `[0, 0, 0, 1]`, 모든 성분은 유한).
- **`RangeError`**: 비유한 성분, `eye`가 `target`과 같음, 영 `up`, 그리고 `up`이 시선과 거의 평행·반평행인 경우(단위 `up`과 뒤쪽 축의 외적 길이 ≤ `1e-8`, 대략 `1e-8` rad 이내).
  임의의 대체 `up`이나 항등행렬로 바꾸지 않습니다. 이 경계는 이 API의 설계 선택이며 범용 선형대수 허용 오차가 아닙니다.
- `eye − target`은 직접 뺄셈(오버플로할 때만 두 값을 절반으로 한 뒤 뺌), 이동 성분은 직접 점곱(오버플로할 때만 `eye`를 최대 성분으로 나눠 재계산)이며
  방향은 최대 성분으로 나눈 뒤 정규화합니다. 표현할 수 없는 이동 성분은 `RangeError`입니다. 극단 크기에서의 완전한 반올림 정확도는 보장하지 않습니다.
- 필수 성분 `x, y, z`만 역할별로 한 번씩 읽고(상위 차원·정수 벡터 허용, 배열·`up` 누락은 타입 오류) 입력을 바꾸지 않으며 항상 새 행렬을 반환합니다.
- Minecraft Bedrock의 카메라 규약이나 WebGL/WebGPU로의 행렬 업로드는 자동 변환하지 않습니다.

[설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-04A.md)

---

## 📖 API 문서 (API Documentation)

생성된 API 문서 사이트는 없습니다. 공개 선언은 `dist/*.d.ts`가 기준이며, 사용자용 계약은
[docs/CONTRACTS.md](docs/CONTRACTS.md)에 요약했습니다.

### 주요 클래스와 타입

* 클래스: `Vec2`, `Vec3`, `Vec4`, `IntVec2`, `IntVec3`, `IntVec4`, `Quat`, `Mat2`, `Mat3`, `Mat4`
* 값: `RotationPriority` (`XYZ`=0 … `ZYX`=5, 숫자와 이름의 양방향 매핑)
* 타입: `Vec2Array`/`Vec3Array`/`Vec4Array`/`VecArray`, 구조적 입력 `Vec2Like`/`Vec3Like`/`Vec4Like`/`VecLike`, `Mat2Array`/`Mat3Array`/`Mat4Array`

### 주요 개념

#### 불변성(Immutability)과 가변성(Mutability)

* **정적 메서드 (`Vec3.add(a, b)`)**: 항상 새로운 인스턴스를 반환합니다. 원본 벡터는 변경되지 않아 예측 가능하고 안전한 코드를 작성할 수 있습니다.
* **인스턴스 메서드 (`vec.add(otherVec)`)**: 원본 벡터의 값을 직접 수정(mutate)하고 자기 자신을 반환하여 메서드 체이닝을 지원합니다. 성능이 중요한 경우나 명시적으로 값을 변경하고자 할 때 유용합니다.
* **`.clone`**: 인스턴스 메서드를 사용하면서 원본을 보존하고 싶을 때는 `.clone` 게터(getter)를 사용하여 복사본을 만든 후 연산을 수행하세요. `vec.clone.add(otherVec)`
* **일반 배열**: `toArray()`는 성분을 담은 새 일반 배열을 반환합니다.

#### 정수 벡터

`IntVec2/3/4`는 `Int32Array`에 저장하며 값을 저장할 때 성분별로 `Math.floor`를 적용한 뒤 Int32로 변환합니다.
음수 소수는 0이 아니라 아래로 내림되고, 회전과 보간은 실수로 계산한 뒤 저장 시점에 내림하므로 정수 경계에서 실수 클래스와 1만큼 다를 수 있습니다.

#### 혼합 차원 연산

`add`, `sub`, `mul`, `div`, `mod`, `dot`의 구조적 입력(`VecLike`)은 `x`, `y`와 선택적 `z`, `w`를 가집니다.
인스턴스 연산에서 자기 차원을 넘는 성분은 무시하고, 누락된 성분은 `add`/`sub`/`dot`에서 0, `mul`/`div`/`mod`에서 1로 취급합니다.

#### Swizzle

`v.yx`, `v.zyx`, `v.wxyz` 같은 getter는 독립된 새 벡터를 반환합니다. setter는 입력 성분을 쓰기 전에 모두 읽으므로
`v.wxyz = v`처럼 자기 자신을 대입해도 호출 시점의 값이 사용되고, 대입 범위 밖의 성분은 유지됩니다.

#### 속성 접근

`x`, `y`, `z`, `w` 속성과 `[0]`, `[1]`, `[2]`, `[3]` 인덱서를 모두 사용하여 벡터의 각 요소에 접근할 수 있습니다.

```typescript
const vec = new Vec3(1, 2, 3);
console.log(vec.x);   // 1
console.log(vec[0]);  // 1
```

### 알려진 한계

* 행렬 `norm`은 Frobenius 노름의 별칭이며 유도 2-노름(최대 특이값)이 아닙니다. 행렬 노름의 비유한 입력은 JavaScript 산술을 따릅니다(`Math.hypot`은 `Infinity`가 `NaN`보다 우선, `Math.max`는 `NaN` 전파).
* 극단적인 크기나 NaN/Infinity 입력의 수치 안정성(`angleTo`와 행렬 `frobeniusNorm`은 예외)은 개편 후보입니다.
* `Vec2/3/4.angleTo(vec)`는 부호 없는 각도를 라디안 `number`로 반환합니다(`[0, π]`, 영벡터는 `0`, 사용 성분의 NaN/Infinity는 `NaN`). 이전 `Vec3/4.angleTo`의 반복 벡터 반환에서 바뀐 호환성 파괴 변경이며 [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)에 있습니다.
* 벡터 비교: `equals(vec)`는 사용하는 모든 성분을 `===`로 비교하는 정확 비교이고(`NaN`은 자기 자신과도 다르며 `+0`과 `-0`은 같음), 오차를 허용하려면 `equalsApprox(vec, epsilon = 1e-6)`를 씁니다. 성분별 절대 오차 `a === b || |a - b| <= epsilon`(경계 포함)이며 `epsilon`이 음수이거나 `NaN`/`±Infinity`이면 `RangeError`입니다. 여섯 벡터 클래스에 같은 규칙이 적용됩니다. 이전 `Vec2/Vec3.equals(vec, epsilon)`에서 바뀐 호환성 파괴 변경이며 [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)에 있습니다.
* `Mat2`/`Mat3`/`Mat4`의 `invert`/`inversed`: 계산된 피벗이 정확히 0이면 `Error`, 비유한 입력·표현 불가능한 역행렬·잔차(`1e-6`) 초과는 `RangeError`이며 모두 행렬을 바꾸지 않습니다. 이 잔차 기준은 결과 품질 기준일 뿐 특이성의 정확한 판정이 아니고, 모든 특이 행렬의 거부나 모든 유한 가역 행렬의 성공을 보장하지 않습니다(조건수가 매우 큰 가역 행렬은 거부될 수 있고 결과 비트는 수반행렬 방식과 다릅니다). 이전 동작에서 바뀐 호환성 변경이며 [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)에 있습니다.

### 지원 환경과 검증 환경

CI에서 Node.js 22와 24의 ESM 실행, 실제 `npm pack` tarball 설치, `NodeNext` 및 `Bundler` 모듈 해석의 strict 타입 검사를 확인합니다.
`Bundler` 검사는 타입 해석만 확인하며 실제 브라우저 번들러(webpack, Vite 등) 실행을 검증하지 않습니다.
Minecraft Bedrock 스크립트 엔진을 포함한 다른 환경과 성능은 검증하지 않았습니다. 성능 수치는 단일 환경(Node.js v22.23.5, Linux x64)에서 측정한 것이며 다른 환경에 일반화할 수 없습니다
([RECOVERY-04B](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/RECOVERY-04B.md)).

---

## 📜 라이선스 (License)

**소유자의 결정 대기 중입니다.** `package.json`의 `license` 필드는 `ISC`이고, 이전 README는 MIT를 표기했으며,
저장소에는 `LICENSE` 파일이 없습니다. 소유자가 결정하기 전에는 이 표기들 중 어느 것도 확정된 라이선스로 간주할 수 없습니다.
