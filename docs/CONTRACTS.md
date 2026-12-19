# vecs-ts 소비자 계약 요약

이 문서는 1.6.0 복구 기준에서 코드와 테스트로 확인한 사용자용 계약만 요약한다. 상세한 근거와 재현은 저장소의 설계 문서에 있다: <https://github.com/armydoyun/vecs-ts/tree/main/docs/design>

## 모듈과 공개 경로

- ESM 전용 패키지다(`"type": "module"`). CommonJS 빌드와 `exports` 필드는 없다.
- `main`은 `dist/vec.js`, `types`는 `dist/vec.d.ts`다. `import { Vec3 } from 'vecs-ts'`가 기본 경로다.
- 기존 deep import(`vecs-ts/dist/vec3.js`, `vecs-ts/dist/mat.js` 등)는 `exports`로 막지 않았고 그대로 동작한다.
- 공개 클래스 열 개: `Vec2`, `Vec3`, `Vec4`, `IntVec2`, `IntVec3`, `IntVec4`, `Quat`, `Mat2`, `Mat3`, `Mat4`. 값 `RotationPriority`(`XYZ=0, XZY=1, YXZ=2, YZX=3, ZXY=4, ZYX=5`, 숫자와 이름의 양방향 매핑)도 `dist/vec.js`에서 내보낸다.
- 공개 타입: `Vec2Array`, `Vec3Array`, `Vec4Array`, `VecArray`, `Vec2Like`, `Vec3Like`, `Vec4Like`, `VecLike`(구조적 입력), `Mat2Array`, `Mat3Array`, `Mat4Array`(`dist/mat.js`).
- `RotationPriority`의 구현은 `dist/rotation-priority.js`로 옮겨졌고 `dist/vec.js`가 다시 내보낸다. 두 경로는 같은 객체를 가리킨다. 1.6.0 tarball에는 이 파일이 없었으므로 추가된 deep import 경로다.

## 가변·불변 연산과 반환값

- 정적 메서드(`Vec3.add(a, b)`)는 새 인스턴스를 반환하고 입력을 바꾸지 않는다.
- 인스턴스 메서드(`v.add(o)`)는 `this`를 바꾸고 `this`를 반환한다. 원본을 보존하려면 `v.clone.add(o)`를 쓴다.
- `toArray()`는 일반 배열을 새로 반환한다. 이터레이터는 성분을 순서대로 내놓는다.
- Swizzle(`yx`, `zyx`, `wxyz` 등)의 getter는 독립된 새 벡터를 반환한다. setter는 입력 성분을 쓰기 전에 모두 읽으므로 `v.wxyz = v` 같은 자기 참조도 호출 시점의 값을 쓴다. 대입 범위 밖의 성분은 유지된다.

## 혼합 차원 입력

구조적 `VecLike` 입력은 필수 `x`, `y`와 선택적 `z`, `w`를 받는다. 인스턴스 산술에서 receiver 차원을 넘는 성분은 무시하고 누락된 성분은 `add`·`sub`·`dot`에서 0, `mul`·`div`·`mod`에서 1로 취급한다. 정적 3D/4D 산술은 해당 차원의 필수 성분을 직접 읽는다.

`Vec3`/`Vec4`의 `project`·`reflect`는 `VecLike`를 받습니다. 수신자 차원 범위에서 누락되었거나 `undefined`(런타임 `null` 포함)인 `z`/`w`는 `?? 0`으로 0 취급하며, 명시적 `NaN`은 바꾸지 않고 수신자 차원을 넘는 성분은 읽지 않습니다. 사영은 `n * dot(v, n) / dot(n, n)`(영벡터이면 영벡터), 반사는 `v - 2 * dot(v, n) * n`이며 단위 법선을 전제로 자동 정규화하지 않습니다. 이전에는 JavaScript에서 누락된 성분이 `NaN`을 전파했습니다(EXPANSION-01C-F1).

## 정수 벡터

`IntVec2/3/4`는 `Int32Array`에 저장한다. 값을 저장할 때 성분별로 `Math.floor`를 적용하고 Int32로 변환하므로, 음수 소수는 0 방향이 아니라 아래로 내림된다. Int32 범위를 벗어난 값은 Int32 변환 규칙(2³² 모듈로)을 따른다. 회전·보간은 실수로 계산한 뒤 저장 시점에 내림하므로 정수 경계에서는 실수 클래스와 1만큼 다를 수 있다.

## 회전 규약

- 오른손 능동 회전, 라디안, 열벡터. +Z축으로 `π/2` 회전하면 +X는 +Y로 간다.
- `RotationPriority.XYZ`는 고정 좌표축을 기준으로 X, Y, Z 순서로 적용한다(행렬 `Rz·Ry·Rx`, 쿼터니언 `qz·qy·qx`).
- `Quat.rotateVec3`는 단위 쿼터니언을, 축·각도 API는 단위 축을 전제로 한다. 비단위 입력의 결과는 계약 밖이다.
- 켤레는 벡터부의 부호를 반전하고 스칼라부를 유지한다. `Quat.conjugate()`는 `this`를 켤레로 바꾸고 `this`를 반환하며, `Quat.conjugated`는 켤레를 새 객체로 반환한다.
- 역원은 `q*/|q|²`이다. `Quat.invert()`는 `this`를 역원으로 바꾸고 `this`를 반환하며, `Quat.inversed`는 새 객체를 반환한다. 영쿼터니언은 역원이 없으므로 둘 다 `RangeError`를 던지고 `this`는 바뀌지 않는다. `|q|²`의 overflow/underflow와 subnormal 성분 소실을 피해 극단적인 유한 크기에서도 결과가 유지된다(일반적인 반올림 오차 수준이며 모든 입력의 완전한 반올림은 보장하지 않고, 역원이 유한 범위를 넘으면 `Infinity`). NaN/Infinity 입력의 정책은 없다. 단위 쿼터니언에서는 켤레와 역원이 같다.
- **호환성 파괴:** 1.6.0까지 `conjugate()`는 켤레가 아니라 역원을 저장했다. 비단위 쿼터니언에서 결과가 다르며 타입 오류로 드러나지 않는다. [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)
- Minecraft Bedrock의 좌표·카메라·Euler 규약과의 변환은 검증하지 않았다.

## 벡터 각도

- `Vec2/3/4.angleTo(vec)`는 두 방향 사이의 부호 없는 최소 각도를 라디안 `number`로 반환한다(유한 비영벡터에서 `[0, π]`). 어느 인수도 바꾸지 않고 새 객체를 만들지 않는다. `Vec3`는 `x, y, z`(`w` 무시), `Vec4`는 `x, y, z, w`를 쓴다.
- 유한 입력에서 한쪽이 영벡터면 `+0`, 사용 성분에 `NaN`/`±Infinity`가 있으면 `NaN`이다. 각 벡터를 최대 성분으로 나눈 뒤 `atan2(|a ∧ b|, a · b)`로 계산하므로 `1e±200`, `MAX_VALUE`, `MIN_VALUE` 크기와 거의 평행한 입력도 방향으로만 결정된다. 절대 오차는 약 1e-16~4.4e-16(π 근처 1 ulp)이며 참 각도가 약 1e-16 미만이면 상대 오차는 보장하지 않는다. 근거는 [EXPANSION-01B 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-01B.md).
- **호환성 파괴:** 1.6.0까지 `Vec3/4.angleTo`는 같은 각도를 반복한 벡터를 반환했다. [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md).

## 벡터 비교

- `Vec2/3/4`와 `IntVec2/3/4`의 `equals(vec)`는 사용하는 모든 성분을 JavaScript `===`로 비교한다. `+0`과 `-0`은 같고, `NaN`은 자기 자신과 비교해도 다르며(객체 동일성으로 생략하지 않는다), 같은 부호의 `Infinity`는 같고, 유한 값과 `Infinity`는 다르다. 사용하지 않는 상위 성분은 무시한다. 정수 벡터는 저장된 Int32 성분과 operand의 실제 숫자 성분을 비교하며 operand를 내림하거나 변환하지 않는다.
- `equalsApprox(vec, epsilon = 1e-6)`는 사용하는 각 성분이 `a === b || Math.abs(a - b) <= epsilon`일 때만 `true`다. 최대 성분 오차 기준이며 유클리드 거리 기준이 아니고 상대 오차나 크기 보정은 없다. 경계는 포함하고 `epsilon = 0`은 `equals`와 같다. `epsilon`은 유한하고 음수가 아닌 `number`여야 하며(`-0`은 0) 그 밖에는 결과가 자명해도 `RangeError`를 던진다. `NaN` 성분은 항상 다르다.
- 뺄셈의 반올림 때문에 정확한 차가 `epsilon`을 아주 조금 넘어도 `true`일 수 있고(예: 차 `1 + 2^-60`, `epsilon = 1`), 두 유한 값의 차가 overflow하면 `Infinity`로 보아 같지 않다. 근사 비교는 일반적으로 추이성을 만족하지 않는다.
- **호환성 파괴:** 1.6.0까지 `Vec2/Vec3.equals(vec, epsilon = 1e-6)`는 엄격한 `<` 근사 비교였다. 이제 정확 비교이며 두 번째 인수는 TypeScript에서 오류이고 JavaScript에서는 조용히 무시된다. [마이그레이션 안내](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)
- `Quat`, `Mat2`, `Mat3`에는 비교 API를 추가하지 않았다. 근거는 [EXPANSION-01C 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-01C.md).

## 행렬

- `Mat2`/`Mat3`/`Mat4`는 생성자와 이터레이터가 **행 우선**이다. 벡터는 열벡터로 보고 `Mv`를 적용한다. `Mat3.mul(A, B)`는 `A(Bv)`, 즉 `B`를 먼저 적용한다.
- `frobeniusNorm`은 모든 성분의 제곱합의 제곱근이며 `Math.hypot`으로 계산해 극단적 유한 크기에서 불필요하게 `Infinity`나 `0`이 되지 않는다. `norm`은 `frobeniusNorm`의 별칭이며 유도 2-노름이 아니다. `norm1`은 최대 열 절댓값 합, `normInf`는 최대 행 절댓값 합이다. 비유한 입력은 JavaScript 산술을 따른다: `Math.hypot` 기반 노름은 `Infinity`가 `NaN`보다 우선하고 `Math.max` 기반 `norm1`/`normInf`는 `NaN`을 전파하며 새 예외는 없다(EXPANSION-01D, 이전 `norm`/`norm1`/`normInf` 의미에서 바뀐 호환성 파괴 변경, [마이그레이션](https://github.com/armydoyun/vecs-ts/blob/main/docs/MIGRATION.md)).
- `get(i, j)`, `set(i, j, v)`, `getRow`, `getColumn`, `Mat3.getMinor`, `Mat3.getCofactor`의 각 인덱스는 `0 ≤ index < 차원`인 정수여야 하며(`-0` 허용) 음수·소수·`NaN`·`±Infinity`·숫자가 아닌 값은 `RangeError`다. `set`은 검증 후에만 쓴다. 근거는 [EXPANSION-01D 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-01D.md).
- `Mat4`(EXPANSION-02A, 호환 추가)는 `Mat3`와 같은 API를 4×4로 제공한다: 정적·인스턴스 `add`/`sub`/`mul`, 스칼라 연산(`divScalar(0)`/`(-0)`은 `Error`), `transpose`/`transposed`, 01D와 같은 노름과 인덱스 정책(`getMinor`/`getCofactor` 포함), `determinant`, `cofactorMatrix`, `adjugate`, `invert`/`inversed`. `A.mul(A)`는 변경 전 성분의 `A²`이고 `Mat4Array`는 `vecs-ts/dist/mat.js`의 16개 `number` 튜플이다.
- 행렬-벡터 곱(EXPANSION-02B1, 호환 추가): `Mat2.multiplyVector(matrix, vector)`/`matrix.multiplyVector(vector)`는 `Vec2Like`를 받아 새 `Vec2`, `Mat3`는 `Vec3Like` → `Vec3`, `Mat4`는 `Vec4Like` → `Vec4`를 반환한다. 결과의 `i`번째 성분은 `i`번째 행과 벡터의 내적 `Σⱼ mᵢⱼ vⱼ`(열벡터에 `Mv`)이며 정적·인스턴스 형태는 같은 값을 낸다. 행렬(receiver 포함)과 입력 벡터는 바뀌지 않고, 결과는 입력과 독립된 새 객체다(단위행렬이어도 새 객체). 필수 성분이 모두 있는 구조적 입력만 타입에서 허용하고(`VecLike`, 낮은 차원 벡터, 배열은 타입 오류) 상위 차원의 추가 성분은 읽지 않는다. 입력 검증·epsilon·예외는 없으며 `NaN`/`Infinity`, overflow/underflow, 부호 있는 0은 성분별 곱을 왼쪽부터 더하는 JavaScript 산술을 따른다(예: `0 * Infinity`는 `NaN`, `-0 + 0`은 `+0`). `Mat4.multiplyVector`는 원시 4성분 곱이며 동차 나눗셈을 하지 않는다. 행렬-행렬 `mul`은 그대로다. 근거는 [EXPANSION-02B 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02B.md).
- 동차 점·방향 변환(EXPANSION-02B2, 호환 추가): `Mat3.transformPoint(matrix, point)`/`matrix.transformPoint(point)`는 `Vec2Like`를 받아 새 `Vec2`를, `Mat4`는 `Vec3Like` → `Vec3`를 반환한다(`Mat2`에는 없다). 점에 동차 성분 1을 붙여 `xh = m00x + m01y + m02`, `yh = m10x + m11y + m12`, `wh = m20x + m21y + m22`(`Mat4`는 `zh`, `wh = m30x + m31y + m32z + m33`까지)를 계산하고 `xh / wh` 등으로 **직접 나눈다**(역수를 먼저 곱하지 않음). affine·projective 행렬을 모두 지원하며 `wh = 0`/`-0`은 예외 없이 JavaScript 나눗셈 결과(`±Infinity`/`NaN`)이고 epsilon·clipping·`RangeError`는 없다. `transformDirection`은 좌상단 선형 블록(`Mat3` 2×2: `x' = m00x + m01y`, `y' = m10x + m11y`; `Mat4` 3×3)만 적용한다. 이동 열과 마지막 행은 읽지 않으므로 그 성분의 `NaN`/`Infinity`가 전파되지 않고, 결과를 정규화하지 않아 스케일·반사·shear가 길이와 방향에 반영된다. 마지막 행이 `[0, 0, 1]`/`[0, 0, 0, 1]`인 affine 행렬을 전제하지만 런타임에서 검사하지 않으며 projective 방향 변환을 보장하지 않는다. 법선 변환은 없다. 두 연산 모두 필수 성분만 한 번씩 읽고(정수·상위 차원 벡터는 허용, 배열과 성분 부족은 타입 오류) 행렬과 입력을 바꾸지 않으며 독립된 새 벡터를 반환한다. `multiplyVector`는 동차 성분 없이 나누지 않는 원시 곱으로 그대로다. 근거는 [EXPANSION-02B 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02B.md).
- 변환 행렬 정적 팩토리(EXPANSION-03A, 호환 추가): 13개이며 모두 독립된 새 행렬을 반환한다. `Mat2.fromScale(Vec2Like)`, `Mat2.fromRotation(radians)`, `Mat3.fromTranslation2D(Vec2Like)`, `Mat3.fromScale2D(Vec2Like)`(2D 동차, 마지막 성분 1), `Mat3.fromScale3D(Vec3Like)`(3D 선형, 2D affine이 아님), `Mat3.fromRotationX/Y/Z(radians)`(3D 선형, `fromRotationZ`는 2D 동차 회전으로도 쓴다), `Mat4.fromTranslation(Vec3Like)`, `Mat4.fromScale(Vec3Like)`, `Mat4.fromRotationX/Y/Z(radians)`. 행 우선 저장, 열벡터 `Mv`, 오른손 능동 회전, 라디안이며 `c = cos θ`, `s = sin θ`에서 `Rx = [1 0 0; 0 c −s; 0 s c]`, `Ry = [c 0 s; 0 1 0; −s 0 c]`, `Rz = [c −s 0; s c 0; 0 0 1]`(`Mat2.fromRotation`과 `Mat3.fromRotationZ`의 좌상단은 같은 2D 회전)이다. `π/2`에서 X축은 +Y→+Z, Y축은 +X→−Z, Z축과 2D는 +X→+Y다. 이동은 마지막 열에 저장되어 `transformPoint`에서만 적용되고 `transformDirection`에서는 무시된다. `Mat3`의 2D 동차 팩토리와 `Mat4` 팩토리의 마지막 행은 정확한 상수(`[0, 0, 1]`, `[0, 0, 0, 1]`)다. 수치 정책(소유자 A안): 이동·스케일 성분을 그대로 저장하고(0·음수·비유한 값과 부호 있는 0 포함, 0·음수 스케일은 차원 붕괴·반사로 유효하며 역행렬 가능성을 보장하지 않는다) 새 유한성 검사·epsilon·각도 보정·예외는 없다. 비유한 각도는 삼각함수 항이 `NaN`이고 상수 항은 그대로다. `cos(π/2)`는 정확한 0으로 보정하지 않으며 각도 `0`의 `−s` 성분은 `−0`이다(부호 있는 0을 정규화하지 않는다). 각 회전은 `Math.sin`/`Math.cos`를 한 번씩 계산한다. 벡터 입력은 구조적(`Vec2Like`/`Vec3Like`, 정수·상위 차원 벡터 허용, 배열·성분 부족은 타입 오류)이며 필수 성분만 한 번씩 읽고 입력을 바꾸지 않는다. `scalar(k)`는 전체 대각을 `k`로 만드는 기존 연산이며 동차 스케일의 대체물이 아니다. 03A 자체는 인스턴스 형태·별칭·오버로드를 제공하지 않으며, 임의 축·Euler·`Quat` 변환 회전 행렬은 아래 03B 항목의 6개 팩토리가 제공한다. 2D/3D TRS 합성은 아래 03C 항목의 팩토리 2개가 제공하고, 회전 추출·TRS 분해, 카메라·투영은 제공하지 않는다. 근거는 [EXPANSION-03A 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03A.md).
- 3D 회전 행렬 정적 팩토리(EXPANSION-03B, 호환 추가): `Mat3`와 `Mat4` 각각에 `fromAxisAngle(axis: Vec3Like, radians: number)`, `fromEuler(x, y, z, priority?: RotationPriority)`, `fromQuat(quaternion: Vec4Like)`, 총 6개이며 독립된 새 행렬을 반환한다(`Mat2`에는 없고 인스턴스 형태·별칭·배열 오버로드도 없다). 행 우선 저장, 열벡터 `Mv`, 오른손 능동 회전, 라디안이다. `Mat3`는 3D 선형, `Mat4`는 같은 3×3을 좌상단에 두고 마지막 행·열이 정확한 상수(`0 0 0 1`, 이동 없음)인 3D 동차다. 단위 축 `u=(a,b,c)`, `C=cos θ`, `S=sin θ`, `T=1−C`에서 `Rv = Cv + S(u×v) + T u(u·v)`(Rodrigues, 벡터 작용; 행렬 `R`은 이 작용의 행렬 표현). 쿼터니언 `(x,y,z,w)`(w는 스칼라부)는 `q(v,0)q⁻¹`의 순수 회전으로 `k=2/(x²+y²+z²+w²)`, `R = [1−k(y²+z²), k(xy−zw), k(xz+yw); k(xy+zw), 1−k(x²+z²), k(yz−xw); k(xz−yw), k(yz+xw), 1−k(x²+y²)]`이다. Euler는 기존 `Quat.fromEuler`와 같은 고정축 순서(기본 `XYZ` = `Rz·Ry·Rx`)이며 잘못된 `priority`는 기존 `Error("Invalid rotation priority")`다. 수치 정책(소유자 A안): 축과 쿼터니언은 **유한 비영이면 크기와 무관하게** 최대 성분으로 직접 나눈 뒤 단위화(축)·`k` 계산(쿼터니언)하여 순수 회전을 만들고 원래 크기의 제곱합·노름은 계산하지 않는다(`q`와 `−q`, 양의·음의 배수는 같은 회전). 모든 성분이 `0`/`−0`이거나 `NaN`/`±Infinity`가 하나라도 있으면 `RangeError`이며 각도가 0이어도 검증이 우선한다(영 쿼터니언을 항등으로 해석하지 않는다). 각도는 일반 IEEE 산술로 크기 제한·mod·epsilon·스냅이 없고, 비유한 각도는 예외 없이 회전 블록 전 성분이 `NaN`이며 `Mat4`의 상수 항은 그대로다(`Euler`의 내부 `NaN` 쿼터니언은 공개 `fromQuat`의 비유한 입력 거부와 구분). 부호 있는 0은 정규화하지 않는다. 입력의 필수 성분을 한 번씩만 읽고(`axis.w` 등 추가 성분은 읽지 않음) 입력을 바꾸지 않으며 구조적 타입(`Quat`/`Vec4`/`IntVec4`/상위 차원 축 포함)을 허용한다. 기존 `Vec`/`Quat` 회전의 단위 전제와 수치 정책은 바뀌지 않으며 극소 각의 상대 정확도·스케일링 전후 비트 일치는 보장하지 않는다. [설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03B.md)
- 2D/3D TRS 정적 팩토리(EXPANSION-03C, 호환 추가): `Mat3.fromTRS2D(translation: Vec2Like, radians: number, scale: Vec2Like)`(2D 동차)와 `Mat4.fromTRS(translation: Vec3Like, rotation: Vec4Like, scale: Vec3Like)`(3D 동차), 총 2개이며 독립된 새 행렬을 반환한다(인스턴스 형태·별칭·오버로드·options 객체 없음, `Mat2`에는 없다). 열벡터 `M = T·R·S = [R·diag(s) t; 0 1]`로 점은 스케일 → 능동 회전 → 이동 순서로 변환된다(`p' = R·diag(s)·p + t`, 방향은 `R·diag(s)·d`). 스케일은 회전의 **열**에 곱한다: `Mat3`는 `[c·sx −s·sy tx; s·sx c·sy ty; 0 0 1]`(`c = cos θ`, `s = sin θ`, 각각 한 번 계산), `Mat4`는 03B `fromQuat`과 같은 회전 블록의 `r_ij`에 대해 `[r_ij·s_j t_i; 0 0 0 1]`이다. 이동은 마지막 열에 그대로 저장하고 마지막 행은 정확한 `[0, 0, 1]`/`[0, 0, 0, 1]`이다. 수치 정책(소유자 A안): 이동·스케일·2D 각도는 03A와 같은 일반 IEEE 산술(0·음수 스케일 허용, 새 검증·epsilon·예외 없음, 비유한 각도는 `Mat3` 좌상단 2×2 전체가 스케일이 0이어도 `NaN`이고 이동 열·마지막 행은 그대로), 3D 쿼터니언은 03B와 같아서 모든 성분이 유한하고 하나 이상 비영이면 크기와 무관하게 순수 회전이며 영·비유한 쿼터니언은 모든 스케일이 0이어도 `RangeError`다(`Quat.fromEuler`의 비유한 결과도 비유한 쿼터니언이므로 거부된다). 직접식이므로 `0 × Infinity = NaN`은 해당 스케일 열에만 전파되고 이동·마지막 행에는 불필요한 0곱이 없으며 부호 있는 0은 정규화하지 않는다. 일반 조밀 행렬 곱과는 유한 일반 입력에서 수치 오차 범위로만 같고 비유한 값의 전파와 부호 있는 0, 반올림 비트까지 같다고 보장하지 않는다(예: `tx = Infinity`는 TRS에서는 마지막 열에 남지만 조밀 곱은 선형부에 `NaN`을 만들 수 있다). 필수 성분만 역할별로 한 번씩 읽고 추가 성분은 읽지 않으며(구조적 `Vec2Like`/`Vec3Like`/`Vec4Like`, 정수·상위 차원 벡터와 `Quat` 허용, 배열·회전 행렬·숫자 스케일·성분 부족은 타입 오류) 입력을 바꾸지 않는다. 계층 합성은 `Mat3.mul(parent, local)`/`Mat4.mul(parent, local)`(parent가 마지막 적용, 정적 형태는 입력 불변)이며 비균일 스케일과 회전의 중첩은 shear를 만들 수 있어 결과가 항상 단순 TRS는 아니다. `world → local`은 02C 정책으로 `inversed`가 성공할 때만 가능하고 0 스케일은 수학적으로 차원 붕괴라 역변환이 정의되지 않는다. 일반 유한 예제에서는 영 피벗 `Error`로 실패하고, 비유한 성분·극단 소거/잔차 실패 등은 기존 02C 정책에 따른 `RangeError`가 될 수 있다(정확한 특이성 판정 보장 없음). 회전 추출, TRS 분해, pivot, shear, 법선 변환은 제공하지 않는다. 근거는 [EXPANSION-03C 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-03C.md).
- `Mat2.invert()`/`inversed`와 `Mat3.invert()`/`inversed`(EXPANSION-02C)는 `Mat4`와 같은 계약이다: 부분 피벗(절댓값 최대, 동률은 첫 행) Gauss–Jordan으로 `[A | I]`를 소거하고 피벗으로 직접 나눈다(`1 / pivot` 선계산 없음). 입력과 각 단계의 작업 버퍼가 유한해야 하며(아니면 `RangeError`), 계산된 피벗이 정확히 `±0`이면 `Error("This matrix is singular and cannot be inversed.")`, 후보 `X`의 `max(maxAbs(A·X − I), maxAbs(X·A − I)) ≤ 1e-6`이 아니면 `RangeError`다. `invert()`는 성공 시에만 receiver를 바꾸고 receiver를 반환하며 `inversed`는 독립된 새 객체를 반환하고 원본을 바꾸지 않는다. 두 경로는 같은 내부 계산을 쓰므로 같은 입력에 같은 비트 또는 같은 예외를 낸다. 역행렬은 `determinant`, `adjugate`, `cofactorMatrix`, `getMinor`/`getCofactor`, `get`을 읽지 않으므로 서브클래스 override의 영향을 받지 않는다(이 멤버들의 직접 호출 동작은 변경 없음). `1e-200 I`, `1e200 I`, `Mat3.scalar(1e-105)`는 유한한 해석적 역행렬을 반환하고 `Number.MIN_VALUE I`(역원 표현 불가)는 `RangeError`다.
- `Mat4.determinant`는 행 쌍 전개의 직접 계산이다. 결과가 표현 범위를 벗어나면 `Infinity`/`0`이고 중간 곱의 overflow는 `NaN`을 낼 수 있으며 `0`이 특이성의 증거는 아니다.
- `Mat4.invert()`/`inversed`는 부분 피벗 Gauss–Jordan이다. 계산된 피벗이 정확히 `0`이면 `Mat2`/`Mat3`와 같은 메시지의 `Error`, 비유한 입력이나 표현할 수 없는 역행렬이면 `RangeError`이며 실패한 `invert()`는 행렬을 바꾸지 않는다. 소거 후 역행렬 후보 `X`의 잔차 `max(maxAbs(A·X − I), maxAbs(X·A − I))`가 비유한 값이거나 `1e-6`을 넘으면 결과를 쓰지 않고 `RangeError`를 던진다(`invert`와 `inversed` 동일). `1e200 I`, `1e-200 I`처럼 행렬식이 표현 범위를 벗어나도 역행렬이 표현 가능하면 성공한다. 이 `1e-6`은 특이성 판정이 아니라 결과 품질 기준이다. 절대 피벗 epsilon은 쓰지 않으므로 정확한 특이성 판정은 보장하지 않으며, 반대로 조건수가 대략 `1e9`~`1e10`을 넘는 실제 가역 행렬도 잔차 때문에 거부될 수 있다. 작은 피벗이라도 잔차가 기준 이내이면 성공한다. 근거와 한계는 [EXPANSION-02A 설계](https://github.com/armydoyun/vecs-ts/blob/main/docs/design/EXPANSION-02A.md).

## 알려진 한계

- `Mat2`/`Mat3`/`Mat4`의 역행렬은 같은 정책이다(EXPANSION-02C): 정확히 0인 피벗은 `Error`, 비유한 입력·비유한 중간값·잔차 초과는 `RangeError`다. 잔차 기준과 부분 피벗 소거는 특이성의 정확한 판정이나 모든 유한 가역 행렬의 성공을 보장하지 않는다(ISS-11의 남은 극단 수치 한계).
- 극단적인 크기·반평행 입력, NaN/Infinity에 대한 수치 안정성 정책은 정하지 않았다(쿼터니언 역원의 극단적 유한 크기는 예외로 계약에 포함).
- 정수 벡터 정규화 의미는 개편 후보다.
- 성능과 동작은 Node.js 22/24 환경의 테스트로만 확인했다. 다른 JavaScript 엔진(Bedrock 포함)과 브라우저 번들러는 검증하지 않았다.
