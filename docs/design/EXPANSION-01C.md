# EXPANSION-01C 벡터 정확 비교와 근사 비교 (ISS-02)

기준은 EXPANSION-01B가 병합된 `main`의 `dad959f`다. 소유자는 `equals`의 의미 통일, `Vec2/Vec3.equals`의 epsilon 매개변수 제거(호환성 파괴), 신규 `equalsApprox`를 승인했다. 패키지 버전 변경과 배포는 승인하지 않았다(버전은 1.6.0 그대로다).

## 기존 비교 정책의 불일치와 재현

기존 빌드(`dad959f`의 `dist/`)를 직접 실행한 결과다.

| 입력 | 기존 결과 |
| --- | --- |
| `Vec3(1,2,3).equals({x:1+5e-7,y:2,z:3})`, `Vec2`도 같음 | `true` (기본 epsilon 1e-6 근사) |
| `Vec4(1,2,3,4).equals({x:1+5e-7,…})` | `false` (`===`) |
| `IntVec3(1,2,3).equals({x:1+5e-7,…})` | `false` |
| `Vec3(0,0,0).equals({x:0,y:0,z:1e-6})` | `false` (엄격한 `<`) |
| `v = Vec2(1,2)`/`Vec3(1,2,3)`, `v.equals(v, 0)` | `false` (자기 자신도 `0 < 0`이 거짓) |
| `Vec2(Infinity,0).equals({x:Infinity,y:0})`, `Vec3`도 같음 | `false` (`Infinity - Infinity = NaN`) |
| `Vec4(Infinity,0,0,0).equals({x:Infinity,…})` | `true` |
| `Vec3(NaN,0,0).equals(자기 자신)`, `Vec4`도 같음 | `false` |

즉 같은 이름의 `equals`가 클래스에 따라 근사/정확, 경계 포함 여부, `Infinity` 처리가 달랐고 `Vec2/Vec3`만 시그니처에 epsilon이 있었다.

## 최종 API

```ts
equals(vec: Vec2Like | Vec3Like | Vec4Like): boolean              // 클래스마다 기존 입력 타입
equalsApprox(vec: Vec2Like | Vec3Like | Vec4Like, epsilon: number = 1e-6): boolean
```

`Vec2`/`IntVec2`는 `Vec2Like`, `Vec3`/`IntVec3`는 `Vec3Like`, `Vec4`/`IntVec4`는 `Vec4Like`를 받는다. `Vec2/Vec3.equals`의 epsilon 매개변수는 제거했다. `Quat`, `Mat2`, `Mat3`의 비교 API, static 비교, 상대 오차, 별칭은 추가하지 않았다.

## 계약

**정확 비교.** `equals`는 사용하는 모든 성분에 `===`를 적용한다. 같은 유한 값은 같고 `+0`과 `-0`은 같으며, `NaN`은 항상 다르고(객체 동일성으로 비교를 생략하지 않으므로 `NaN` 성분을 가진 객체는 자기 자신과도 다르다), 같은 부호의 `Infinity`는 같고 부호가 다르거나 유한 값과는 다르다. 사용하지 않는 상위 성분은 읽지 않는다. 정수 벡터의 기존 정확 비교는 그대로다(저장된 Int32 성분 대 operand의 실제 숫자 성분, operand를 내림·변환하지 않는다).

**근사 비교.** `equalsApprox`는 사용하는 각 성분이 `a === b || Math.abs(a - b) <= epsilon`일 때만 `true`다.
- 성분별 최대 오차 기준이다. 유클리드 거리 기준이 아니다(`(0.6, 0.6)`은 `epsilon = 0.6`에서 같지만 거리는 `0.6·√2`다).
- 경계는 포함한다. `epsilon = 0`은 `equals`와 같은 결과다(두 유한 값의 차는 subnormal에서도 정확하므로 `a - b === 0`은 `a === b`와 동치).
- `a === b` 검사가 먼저이므로 같은 부호의 `Infinity`는 `Infinity - Infinity = NaN`에 영향받지 않고 같다. 유한 값과 `Infinity`, 서로 다른 부호의 `Infinity`, `NaN`은 `epsilon`이 아무리 커도 다르다.
- 두 유한 값의 차가 overflow하면 `Infinity`가 되어 어떤 유한 `epsilon`에서도 다르다(`MAX_VALUE`와 `-MAX_VALUE`).
- `epsilon`이 `number`가 아니거나 `NaN`, `±Infinity`, 음수이면 `RangeError`다. `-0`은 0이다. 검사는 결과가 자명한 경우(자기 자신, 먼 값, `NaN` operand)에도 비교 전에 항상 수행한다. `undefined`는 기본값 `1e-6`이다.
- 정수 벡터는 1.6.0과 같이 공개 getter(`this.x`, `this.y`, `this.z`, `this.w`)로 receiver 성분을 읽는다(후속 보완 F2). 실수 벡터는 `values`를 직접 읽는다(1.6.0과 같음). getter를 재정의한 하위 클래스에서도 `equals`와 `equalsApprox(vec, 0)`은 같은 성분을 읽어 동치다.
- 입력은 각 성분을 지역 변수에 한 번만 읽는다. 단락 평가를 하므로 앞 성분이 다르면 뒤 성분의 getter를 읽지 않을 수 있다(모든 getter를 호출한다는 계약은 없다). 새 객체나 배열을 만들지 않으며 receiver와 operand를 바꾸지 않는다.

## 절대 오차를 선택한 이유

- 유클리드 거리나 상대 오차는 성분 차원과 크기에 따라 의미가 달라지고, 이미 있는 `Vec2/Vec3` 근사 비교가 성분별 절대 오차였으므로 가장 단순하고 기존 의도와 가까운 의미를 택했다. 상대 오차, 자동 크기 보정, 옵션 객체, 차원별 epsilon은 정책이 많아져 도입하지 않았다.
- 성분별 비교는 고정 차원에서 분기 몇 개로 끝나고 `sqrt`나 제곱의 overflow/underflow가 없다.
- 크기가 큰 값에는 절대 `epsilon`이 너무 엄격하고(`1e16`의 이웃 두 값은 2 차이) 작은 값에는 느슨하다. 필요하면 소비자가 `epsilon`을 직접 정한다.

## 수치적 한계

뺄셈이 먼저 반올림되므로 정확한 차가 `epsilon`을 아주 조금 넘어도 `true`가 될 수 있다. 예: `Vec2(1, 0).equalsApprox({x: -(2**-60), y: 0}, 1)`은 정확한 차 `1 + 2^-60 > 1`인데 반올림된 차가 `1`이어서 `true`다. 테스트가 이 동작을 고정한다. 완전한 유리수 연산은 제품 코드에 추가하지 않았다. 근사 비교는 일반적으로 추이성을 만족하지 않는다(`a≈b`, `b≈c`여도 `a≈c`가 아닐 수 있다).

## 변경 후 동작

같은 재현 스크립트를 변경 후 빌드로 실행한 결과다: `Vec2/3/4`의 5e-7 차이는 `equals`에서 모두 `false`, `equalsApprox`에서는 `true`. `equals(self, 0)`에 해당하는 `equalsApprox(self, 0)`은 `true`. 오차가 `1e-6`과 정확히 같은 입력은 `equalsApprox`에서 `true`. `Infinity`는 세 실수 클래스 모두 같은 입력에서 `true`. `NaN`은 자기 자신과도 `false`.

## 테스트와 CI

- 새 [vector-equality](../../tests/vector-equality.test.mjs) 101건: 여섯 클래스 각각의 정확 비교(모든 성분 위치, 작은 차이, 자기 자신, 구조적 입력, 상위 성분 무시, `±0`), 근사 비교(기본·사용자 epsilon, 경계 아래·같음·위, `epsilon = 0/-0`, 음수·비유한 epsilon의 `RangeError`, 성분별 대 유클리드, 모든 성분 위치), 특수 숫자(`NaN`, `±Infinity`, `MAX_VALUE`, `MIN_VALUE`, 차의 overflow, subnormal 차이), 정수 receiver와 소수 operand, 정수 벡터 생성자의 비유한 값 저장(0)과 비유한 operand의 구분, 수치 한계, 고정 시드 속성 검증(대칭성, 자기 동일성, `epsilon = 0` 동치, epsilon 단조성, 불변성, 클래스 간 같은 정책). 추이성은 검증하지 않는다.
- [vector-contracts](../../tests/vector-contracts.test.mjs)의 기존 정책 테스트(`Vec2/Vec3` 엄격한 epsilon)는 새 계약으로 명시적으로 갱신했다. `Vec4`·정수 벡터의 기존 정확 비교 단언과 [baseline](../../tests/baseline.test.mjs)의 `w` 비교는 그대로 통과한다.
- [package-consumer.mts](../../tests/package-consumer.mts)가 `equals`/`equalsApprox`의 `boolean` 반환, 선택적 `number` epsilon, 구조적 입력 타입, 그리고 `@ts-expect-error`로 `Vec2/Vec3.equals(vec, epsilon)` 거부를 실제 tarball 설치에서 NodeNext와 Bundler로 검사한다.
- 새 테스트는 `npm test`와 `scripts/verify.mjs`에 연결했다. 실행: `npm test` 547건 통과(기존 446건 + 신규 101건; 비교 정책 테스트 1건은 갱신), `npm run verify`(검증기 36건 포함) 통과, `npm run test:known` 통과(등록부 비어 있음). Node.js 22/24 CI 결과는 PR에서 확인한다.

## 소비자 영향

분류: **호환성 파괴**(소유자 승인).
- `Vec2/Vec3.equals(v)`: 근사에서 정확 비교로 바뀐다. `1e-6` 미만의 차이가 이전에는 같음이었지만 이제 다름이다.
- `Vec2/Vec3.equals(v, epsilon)`: TypeScript는 컴파일 오류다. JavaScript는 두 번째 인수가 조용히 무시되어 정확 비교가 된다. 이 소리 없는 위험은 [MIGRATION](../MIGRATION.md)에 `equalsApprox`로의 이전 방법과 함께 기록했다.
- 경계: 기존 엄격한 `<` 대신 `equalsApprox`는 `<=`다.
- `Vec4`, 정수 벡터의 `equals`는 변하지 않는다. `equalsApprox`는 호환 추가다.
- 생성된 `dist/`가 바뀌며 새 런타임 의존성은 없다. 성능은 측정하지 않았고 주장하지 않는다.

## 개발 중 발견한 결함

**EXPANSION-01C-F1 `Vec3.reflect`/`Vec4.reflect`가 선택 성분이 없는 법선에서 NaN을 만든다 (기존 결함, 이번 PR에서 수정하지 않음).**
- 위치: `src/vec3.ts`와 `src/vec4.ts`의 `reflect`. 발견 경위: 비교 구현 중 `equals` 인근의 코드를 읽다가 발견.
- 재현(직접 실행): `new Vec3(1,2,3).reflect({x:0,y:1})`은 `[1, -2, NaN]`, `new Vec4(1,2,3,4).reflect({x:0,y:1})`은 `[1, -2, NaN, NaN]`.
- 기대: 누락된 성분을 0으로 취급하는 내적(`z ?? 0`)과 일관되게 `[1, -2, 3]`, `[1, -2, 3, 4]`. 원인(코드 분석): 내적에는 `?? 0`을 쓰지만 이후 갱신식에서 `2 * dot * z`는 `undefined`를 그대로 쓴다.
- 근거 수준: 직접 실행. 영향: 타입상 `Vec3Like`/`Vec4Like`가 `z`/`w`를 요구하므로 타입이 맞는 입력에서는 발생하지 않고 JavaScript 소비자나 `VecLike`를 넘기는 경우에 한한다. 심각도 낮음. 수정 방향: `?? 0`을 일관 적용하거나 입력 타입을 엄격히 함. 호환성 위험: 이전 NaN 결과가 바뀐다(결함 수정). 후속 수정 필요.

**EXPANSION-01C-F1 보충(조율자 확인): `Vec3.project`/`Vec4.project`도 같은 종류의 NaN을 만든다 (기존 결함, 수정하지 않음).** `new Vec3(1,2,3).project({x:0,y:1})`은 `[NaN, NaN, NaN]`, `new Vec4(1,2,3,4).project({x:0,y:1})`은 `[NaN, NaN, NaN, NaN]`(직접 실행). 내적은 `z ?? 0`을 쓰지만 `lengthSquared`가 누락된 `z`를 그대로 곱한다(코드 분석). 구분: 공개 타입 `Vec3Like|Vec4Like`/`Vec4Like`는 `z`, `w`를 필수로 요구하므로 **타입 계약 안의 입력에서는 발생하지 않고**, 누락 성분을 허용하는 혼합 차원 입력 정책(`VecLike`의 선택 성분, [CONTRACTS](../CONTRACTS.md))이 `reflect`/`project`에는 적용되지 않는 JavaScript 또는 타입 우회 입력에서만 발생한다. `reflect`와 `project`의 수정은 병합 후 별도 PR에서 하며 어느 쪽 계약(타입 엄격화 대 누락 성분 0 취급)을 따를지는 그 PR에서 정한다.

**EXPANSION-01C-F2 정수 벡터 `equals`가 공개 getter 대신 `values`를 직접 읽었다 (이번 변경으로 생긴 회귀, 이 PR에서 수정).** 1.6.0의 `IntVec2/3/4.equals`는 `this.x` 등 공개 getter를 썼으나 초기 구현은 `this.values[i]`를 읽어 getter를 재정의한 하위 클래스의 비교 결과가 달라졌다(일반 객체에서는 같음). `equals`와 `equalsApprox` 모두 `this.x`/`y`/`z`/`w`를 한 번씩 읽도록 복원했다. 근거 수준: 코드 분석 후 하위 클래스 테스트로 직접 실행(이전 구현에서 실패, 수정 후 통과). 호환성 위험 없음(1.6.0 동작 복원).

그 밖의 추가 발견 결함은 없다. 검사 범위: 여섯 클래스의 `equals`와 이를 호출하는 저장소 전체 검색(`src`, `tests`, `scripts`, `docs`, `README`: 소스 외 호출처는 테스트뿐이며 `scripts/verify.mjs`의 `equals`는 Node `Buffer.equals`), 변경 전후 직접 실행, 새 테스트와 기존 테스트 전체 실행.
