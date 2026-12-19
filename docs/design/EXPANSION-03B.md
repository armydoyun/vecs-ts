# EXPANSION-03B — 3D 회전 행렬 생성

> 상태: 소유자가 2026-12-19 KST에 6개 API 이름·서명 및 A안을 승인. 설계 PR #27 병합 및 main CI(Node.js 22/24) 성공 후 구현 PR #28에서 구현했다. 문서 후속 보완과 조율자 독립 검증 PASS 후 병합 완료. 구현 및 검증 결과는 §8~9.
> 기준: main ea534a7cc70a5637c1d7bdabc2cf7ee65ce2f7d6 (03A 구현 PR #26 병합, [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50450693034)). 검증된 PR head와 병합본 사이 파일 차이 없음.

## 1. 목표와 범위

03A의 좌표축 회전에서 임의 축·Euler·쿼터니언까지 회전 표현을 연결한다. 03C TRS 생성에 필요한 3D 회전 행렬을 먼저 확보한다. [RECOVERY-03A](RECOVERY-03A.md)·[03A](EXPANSION-03A.md)의 오른손 능동 회전, 라디안, 행 우선 저장, 열벡터 Mv, A·B는 B부터 적용하는 규약을 유지한다. 기존 Vec/Quat 회전은 단위 축·단위 쿼터니언 전제이며 비단위 입력은 계약 밖이다. 이번 신규 팩토리의 입력 정책만 A안으로 확정한다.

| 클래스 | 승인된 정적 API |
| --- | --- |
| Mat3 | fromAxisAngle(axis: Vec3Like, radians: number): Mat3 |
| Mat3 | fromEuler(x: number, y: number, z: number, priority?: RotationPriority): Mat3 |
| Mat3 | fromQuat(quaternion: Vec4Like): Mat3 |
| Mat4 | fromAxisAngle(axis: Vec3Like, radians: number): Mat4 |
| Mat4 | fromEuler(x: number, y: number, z: number, priority?: RotationPriority): Mat4 |
| Mat4 | fromQuat(quaternion: Vec4Like): Mat4 |

총 6개. fromAxisAngle/fromEuler는 기존 Quat 팩토리 명명·인수 형태와 같게, fromQuat은 기존 클래스 Quat의 이름을 사용한다. fromQuat은 구조적 x,y,z,w(스칼라부 w)로 Quat, Vec4, IntVec4, 구조 객체를 모두 허용한다. 일반 Vec4를 회전으로 해석하는 것은 이 메서드 호출자의 의도다. 별도 QuatLike 타입·별칭·배열/벡터 Euler 오버로드·인스턴스 형태는 만들지 않는다. Mat2에는 3D 회전이 없다. Mat3 결과는 3D 선형용이고 Mat4 결과는 3D 동차용이다. 일반 Mat3 3D 회전을 2D affine으로 해석하면 안 된다.

필수 입력 성분을 각각 한 번 읽고(axis의 w 등 추가 성분은 읽지 않음), 입력을 변경하지 않는다. 새 행렬을 독립적으로 반환한다. 배열·누락 성분·잘못된 각/priority 타입은 TypeScript 오류. 런타임 타입 위반을 포괄적으로 검사하는 기능은 범위 밖이다.

## 2. 수학 계약

### 2.1 임의 축 (Rodrigues)

단위 축 u=(a,b,c), C=cos θ, S=sin θ, T=1−C. 오른손 능동 회전은 Rv=Cv+S(u×v)+T u(u·v).

~~~text
R = [ C+a²T    abT−cS    acT+bS
      abT+cS   C+b²T    bcT−aS
      acT−bS   bcT+aS   C+c²T ]
~~~

양의 π/2에서 X: +Y→+Z, Y: +X→−Z, Z: +X→+Y. 축의 부호 반전은 각도 부호 반전과 동등하고, 축 자체는 회전에 고정된다. 03A의 각 좌표축 회전과 수치 오차 범위에서 일치한다.

### 2.2 쿼터니언

q=(x,y,z,w), w는 스칼라부. 단위 q의 벡터 작용 q(v,0)q*를 회전 행렬로 나타낸다. 비단위 q를 지원하는 승인된 A안에서는 q(v,0)q⁻¹에 해당하는 순수 회전이며 |q|² 스케일을 넣지 않는다. 아래 x,y,z,w는 A안의 최대 성분 스케일링 후 값이며 k=2/(x²+y²+z²+w²)이다.

~~~text
R = [ 1−k(y²+z²)    k(xy−zw)      k(xz+yw)
      k(xy+zw)      1−k(x²+z²)    k(yz−xw)
      k(xz−yw)      k(yz+xw)      1−k(x²+y²) ]
~~~

q와 −q는 수학적으로 같은 회전. 항등 q=(0,0,0,1), q=(1,0,0,0)은 X축 π 회전. 단위 입력에서 기존 Quat.rotateVec3와 일치하되 기존 메서드는 그대로 유지한다. 부호 동등성·직교성·행렬식 +1은 유한한 계약 입력의 성질이며 반올림 비트까지 동일하다는 뜻은 아니다.

### 2.3 Euler

기존 RotationPriority enum, 기본 XYZ를 그대로 사용. x/y/z는 회전 순서와 무관하게 각 축 각도다. 고정축(외재적) 회전이며 기존 Quat.fromEuler와 같다. 올바르지 않은 priority는 기존과 같이 Error("Invalid rotation priority")로 거부한다. enum 값 재정의/확장 없음.

| priority | 적용 순서 | 행렬 곱 |
| --- | --- | --- |
| XYZ(0) | X→Y→Z | Rz·Ry·Rx |
| XZY(1) | X→Z→Y | Ry·Rz·Rx |
| YXZ(2) | Y→X→Z | Rz·Rx·Ry |
| YZX(3) | Y→Z→X | Rx·Rz·Ry |
| ZXY(4) | Z→X→Y | Ry·Rx·Rz |
| ZYX(5) | Z→Y→X | Rx·Ry·Rz |

생성 방향만 다루므로 gimbal lock에서 Euler 추출/역변환을 정의할 필요가 없다. 두 축 이상이 0이 아닌 비가환 예제에서 순서를 검증한다.

### 2.4 Mat4 동차 행렬

Mat3와 동일한 R을 좌상단 3×3에 배치하고 마지막 열과 행은 정확한 상수로 생성한다.

~~~text
[ R00 R01 R02 0
  R10 R11 R12 0
  R20 R21 R22 0
  0   0   0   1 ]
~~~

translation 없음. 유한한 점·방향에 적용하면 같은 선형 회전. Mat3.multiplyVector와 Mat4.transformPoint/Direction 일치 및 Mat4.multiplyVector에서 w 보존을 비교한다.

## 3. 확정된 수치 정책

03A의 A안(일반 IEEE 각도, 보정 없음)은 각도에 그대로 적용하되 신규 축·쿼터니언 입력은 정규화하는 A안을 채택한다.

### A — 유한 비영 방향/쿼터니언 지원 (승인·확정)

- axis: 모든 x,y,z가 유한하고 최소 한 성분이 0이 아니면 크기와 무관하게 단위화해 순수 회전을 만든다. m=max(|x|,|y|,|z|). m===0 또는 !Number.isFinite(m)이면 RangeError. 먼저 각 성분을 m으로 **직접 나눈 뒤** Math.hypot으로 그 결과를 단위화한다. 원래 값의 제곱합/길이 또는 1/m을 선계산하지 않는다. 극소·극대에서도 원래 전체 크기의 제곱/노름 계산에 따른 overflow 및 영으로의 underflow를 피한다(극단적 혼합 크기의 개별 성분은 반올림될 수 있음).
- quaternion: 모든 x,y,z,w가 유한하고 하나 이상 비영이면 q의 방향만 사용한다. m=max(|x|,|y|,|z|,|w|); 영/비유한 m이면 RangeError. 원래 각 성분을 m으로 직접 나눈 뒤 §2.2의 k를 계산(스케일된 제곱합은 [1,4])한다. sqrt, 원래 노름, 임의 epsilon, 일반 Quat.normalized 호출이 필요 없다. q와 임의 비영 실수 배수 λq(성분이 표현 가능하고 방향이 유지되는 경우)는 같은 회전이다.
- axis/quaternion에 NaN/±Infinity가 하나라도 있으면 RangeError. 모든 성분 ±0도 RangeError. 유효한 axis에서도 0각은 항등 회전이나, 영/비유한 axis는 0각에도 예외(검증 우선). 영쿼터니언을 항등으로 해석하지 않는다. 오류는 입력을 변경하지 않는다.
- 각도는 03A와 동일하게 일반 IEEE: 유한 각도에 대해 크기 제한·mod·epsilon·clipping·snapping 없음. 유효한 축의 비유한 각도 또는 유효한 priority의 Euler에 비유한 각도가 있으면 3×3 회전 블록 전 성분 NaN, Mat4의 나머지 상수는 그대로. Euler에서 이러한 내부 NaN 쿼터니언은 공개 fromQuat의 비유한 입력 거부와 구분한다. invalid priority는 기존 Error.
- 별도 signed zero 정규화 없음. 극소 각/성분의 상대 정확도, 스케일링 전후 완전한 비트 일치, 임의 극단 벡터를 실제 행렬로 변환할 때의 overflow/underflow 회피는 보장하지 않는다. 비교는 회전 블록/통상적 유한 벡터에 대한 수치 오차 범위로 한다.

A의 장점: 축 길이에 따른 잘못된 회전, 비단위 쿼터니언의 스케일 혼입 방지. 호출자에게 단위화 책임을 넘기지 않고 03C에도 안전하게 재사용 가능. 신규 6개 팩토리에만 적용되어 기존 API 호환성 변경 없음. 기존 단위 전제 API와 비단위 입력 결과를 동일하다고 설명하지 않는다. 비용은 명시적 검증·스케일링 및 축 길이 계산.

### B — 기존 단위 입력 전제 유지 (미채택 대안, 구현하지 않음)

axis 및 quaternion은 유한 단위 값만 지원. 호출자가 단위화하며 새 런타임 검증·정규화 없이 Rodrigues 및 단위 쿼터니언(k=2) 공식을 사용한다. 영/비단위/비유한 방향 입력은 계약 밖이고 결과를 회전으로 보장하지 않는다. 각도/priority 정책은 A와 동일. 기존 단위 전제와 일관되고 계산은 적지만 일반 비단위 방향·극단 크기가 순수 회전을 구성하는 용도로 안전하지 않다.

소유자는 A안만 승인했다. 03A의 동명 A안은 별개 결정이며 이 문서에서 기존 13개 팩토리의 정책을 변경하지 않는다.

## 4. 구현 구조 (A안)

- 중복된 3D 공식을 두 클래스에 구현하지 않는다. 작은 내부 고정 차원 모듈(예: src/rotation-matrix.ts)에서 Rodrigues와 쿼터니언 9성분 계산을 공유하고, Mat3/Mat4 생성자에서 반환·동차 임베딩한다. 기존 Mat3Array를 type-only로 사용 가능. 내부 함수는 공개 barrel에 노출하지 않고 지원 API로 문서화하지 않는다. 새 런타임 외부 의존성·클래스 계층·범용 N×N 행렬·공유 mutable scratch 없음.
- axis는 검증/정규화 이후 sin/cos 한 번씩으로 Rodrigues. 공개 fromQuat은 성분을 한 번씩 읽어 검사한 뒤 스칼라 계산을 공유한다. Euler는 기존 Quat.fromEuler를 재사용해 여섯 순서를 중복 구현하지 않는다. Euler 내부 쿼터니언을 공개 fromQuat 검증 경로로 통과시켜 비유한 각도가 예외가 되지 않도록, 내부 순수 회전 블록 계산을 분리한다. 유한 Euler에도 동일한 스케일 방식으로 반올림된 단위성을 보정한다. 새로운 순환 초기화 의존성 없이 direct ESM import, 타입 import는 type-only.
- Mat3/Mat4는 한 번 계산된 9성분을 생성자에 전달. 작은 내부 튜플 임시값 하나와 기존 Euler의 Quat 임시값은 허용한다(검증 단순성과 공식 단일화 우선). 불필요한 추가 Mat3/Mat4·Vec3·배열, 클로저 생성, 곱셈 연쇄로 대체하지 않는다. 최적화 주장이 필요하면 측정 후 별도 작업이다.
- 기존 Quat/Vec, 03A 팩토리, Mat.mul, 변환/역행렬, 타입 및 exports 불변. 새 공개 타입·새 barrel export·버전/라이선스 변경·배포 금지. ISS-09/10/12/17 해결을 주장하지 않는다. 기존 회전 수치 한계를 이번 신규 팩토리의 근거로 숨기거나 기존 API를 수정하지 않는다.

## 5. 수용 기준 (A안 확정)

1. 6 API의 정확한 정적 서명, 구조 객체·정수·상위 차원(축) 허용, fromQuat의 Quat/Vec4/IntVec4, 타입 부족·배열·잘못된 angle/priority·반환/인스턴스 형태 거부. getter spy로 필요한 x/y/z/w 각각 한 번, 추가 성분은 읽지 않음, 입력 불변(동결 객체), 새 행렬 독립, Mat4 마지막 행/열 exact.
2. 손 계산: 항등·±π/2·π와 비축 정렬 예제 (1,1,1)축 +2π/3가 X→Y→Z→X; q=(0,0,√(1/2),√(1/2))에서 X→Y; q=(1,0,0,0)에서 Y→−Y, Z→−Z. 좌표축 03A 및 Vec3/Quat 단위 회전 교차 검증은 보조 참조. Mat3/Mat4 상단 동일 및 점/방향/원시 동차 w 보존.
3. Euler는 여섯 순서 및 기본 XYZ, 잘못된 enum(-1,6,NaN 등) Error. 독립 배열 행렬 곱과 순차 고정축 벡터 회전으로 기대값 산출하고 기존 Quat.fromEuler/Vec3.rotationFromEuler는 보조 비교. 0각 하나/둘, 비가환 세 축, π/2 등. 실측결과를 참값으로 사용 금지.
4. 비단위 축·q, 양의 축 배율 및 q의 음의 배율, ±0 혼합, Number.MIN_VALUE·1e−300·1e300·Number.MAX_VALUE(각 성분이 유한)·극단 혼합 크기. 축 예시 (MAX,MAX,0), (MIN,MIN,0); q=(MAX,0,0,MAX),(MIN,0,0,MIN)은 X축 π/2. 동일 방향의 정상 크기 기준 및 수식 독립 검증. 영/±0/NaN/±Infinity(혼합 포함) RangeError 및 입력 불변, 축 검사 0각에도 적용.
5. 유한 일반/극대 각도·부호 있는 0·비유한 각도 정책; Mat4 동차 상수 확인. 유한 각도에 대한 축 회전은 03A 및 독립 Rodrigues/쿼터니언 벡터 작용과 근사 비교. Euler 전 3×3 비유한 각도 NaN, 직접 fromQuat 비유한 입력과의 정책 차이. 각도 0/π/2를 임의 보정하지 않음.
6. 고정 시드 최소 수백 회 일반 및 비축 성분에 대한 독립 Rodrigues 벡터 공식, 정규화한 q(v,0)q* 또는 외적 벡터 작용, Euler 기준 곱; |RᵀR−I| 최대항과 det R≈+1, 길이/내적, 역회전·합성·q/−q 비교. 정상 크기 회전 블록에 절대 1e−12, 벡터 성분은 절대+상대 1e−12 범위(제품 epsilon 아님). 참값 생성 시 같은 구현 함수를 호출하지 않는다.
7. 결함 변형 검출: Rodrigues 외적 부호, 축 정규화 제거/원래 크기 제곱, quaternion xy/zw 등 부호·w 위치 변경·비단위 처리 삭제, Euler 두 순서 교환·기본값 오류, Mat4 동차 1/전치. 모두 검출하고 원복.
8. 신규 테스트를 npm test 및 verify에 등록. 실제 tarball 설치 후 Node ESM, deep/barrel import, 소비자 NodeNext/Bundler 및 README 실행, 기존 모듈 초기화 테스트, dist JS·선언 재현성. 최초 커밋 및 Draft PR 생성 이후 npm ci, npm run typecheck, npm test, npm run verify, npm run test:known, Node.js 22/24 CI. 제품/테스트/문서 커밋 분리. README, CONTRACTS, CURRENT, HANDOFF, ROADMAP 및 설계 결과 갱신, DEVELOPMENT §7 결과/발견 결함 보고. 성능은 별도 측정 전 주장하지 않는다.

## 6. 후속 작업

03B 검증·병합 및 신규 발견 결함 해결 후 [03C의 2D/3D TRS 팩토리와 적용 방식 설계](EXPANSION-03C.md)(API·A안 승인, 설계 PR #29 병합, 구현 PR #30 Draft). 03D 회전 추출/분해는 필요성, 반사·shear·음수/영 스케일, 쿼터니언 부호 등 별도 수치 계약을 검토한다. view/camera/projection/normal은 04에서 설계한다.

## 7. 승인 기록

2026-12-19 KST 소유자: “너의 추천대로 진행할게” (6개 API의 이름·서명과 A안 승인 요청에 대한 답변).

Mat3/Mat4 각각의 fromAxisAngle, fromEuler, fromQuat 및 §3 A안(유한 비영 축/q 크기 무관 지원, 영·비유한 축/q의 RangeError, 각도 IEEE 정책)을 확정한다. B안은 미채택. 기존 API의 계약·호환성 변경은 승인 범위 밖이다. 설계 PR #27 병합 및 main CI 성공 전 제품 구현 금지.

## 8. 구현 결과 (PR #28, Draft)

호환 추가. 패키지 버전 1.6.0, 라이선스, 배포, `exports`, 기존 Vec/Quat/Mat 메서드와 수치 정책은 변경하지 않았다. 새 공개 타입·barrel export·런타임 의존성은 없다. 구현 기준 main `9c53033`(설계 PR #27 병합, 당시 main CI Node.js 22/24 성공).

- 변경: 내부 모듈 `src/rotation-matrix.ts`(새 파일, barrel 미노출), `src/mat3.ts`·`src/mat4.ts`(정적 메서드 각 3개), 재빌드된 `dist/`(`rotation-matrix.js/.d.ts` 추가, `mat3/mat4` 갱신). `axisAngleBlock`은 입력 성분을 한 번씩 읽어 `max(|x|,|y|,|z|)`로 **직접 나눈 뒤** `Math.hypot`으로 단위화하고 `Math.sin`/`Math.cos` 한 번씩으로 Rodrigues 9성분을 반환한다. `quatBlock`은 성분을 한 번씩 읽고 검증한 뒤 `scaledQuatBlock`(최대 성분으로 나눈 뒤 `k = 2 / Σ(스케일된 성분)²`)을 호출한다. `eulerBlock`은 기존 `Quat.fromEuler`를 호출하고 같은 `scaledQuatBlock`을 검증 없이 적용하므로 비유한 각도는 예외 없이 3×3 전체 NaN이다. 반환은 길이 9의 새 튜플이며 공유 scratch는 없다. `Mat3`는 9성분을, `Mat4`는 같은 9성분을 좌상단에 두고 나머지를 상수 `0 0 0 / 0 0 0 / 0 0 0 1`로 생성자에 전달한다. 원래 크기의 제곱합·길이·역수는 계산하지 않는다.
- 테스트: `tests/rotation-factories.test.mjs`(16건, `npm test`와 `verify` 양쪽에 등록), `tests/package-consumer.mts`(NodeNext/Bundler 소비자 타입: 구조적·정수·상위 차원 입력 허용, Vec2 축·배열·문자열 각도·Vec3 쿼터니언·배열 Euler·잘못된 priority·인스턴스 형태·`Mat2` 부재 거부), `tests/package-readme.mjs`(README 예제를 실제 tarball에서 실행), `tests/module-initialization.test.mjs`(`rotation-matrix.js` 단독 최초 로드). 기대값은 손 계산 상수, 독립 Rodrigues 벡터 공식, 명시적 Hamilton 곱 `q(v,0)q*`, 축별 행렬 곱, 순차 고정축 벡터 회전이다. `Quat.fromEuler`·`Vec3.rotationFromEuler`·`Quat.rotateVec3`·03A 팩토리는 보조 비교에만 쓴다. 제품 구현 함수를 참값 생성에 호출하지 않는다.
- 확인한 항목(§5): 시그니처·구조적 입력(Vec4/IntVec3/IntVec4/Quat/동결 객체/상위 차원 축), 필수 성분 1회 읽기(검증 실패 시에도)·추가 성분(`w`) 미읽기·입력 불변, 새 행렬 독립, Mat4 마지막 행/열 exact와 Mat3 상단 일치, 점/방향/동차 `w` 보존; 항등·±π/2·π·`(1,1,1)` 2π/3(X→Y→Z→X)·`q=(0,0,√½,√½)`·`q=(1,0,0,0)`; 여섯 순서·기본 XYZ·0각 하나/둘·비가환 세 축·잘못된 priority(`-1`, `6`, `NaN`, `0.5`, `Infinity` → 기존 `Error`); 축/쿼터니언 `MIN_VALUE`·`1e±300`·`MAX_VALUE`·`(MAX,MAX,0)`·`(MIN,MIN,0)`·`q=(MAX,0,0,MAX)`/`(MIN,0,0,MIN)`·±0 혼합·극단 혼합 크기, 영/±0/`NaN`/`±Infinity` 및 혼합의 `RangeError`(각도 0·`NaN` 포함); 큰 유한·부호 있는 0·비유한 각도(전 3×3 NaN, Mat4 상수 유지); 고정 시드 400(축)+400(쿼터니언)+300×6(Euler) 입력에서 독립 참조 비교(절대+상대 1e−12), `RᵀR=I`·`det=+1`·길이·역회전·합성·`q/−q`·양의 배수.
- 변형 검증(제품 코드에 주입 후 새 테스트 실패 확인, 임시 사본에서 수행): Rodrigues 부호 2종, 축 정규화 제거, 원래 크기로 단위화, 축 영/비유한 검사 제거 각 1건, 축 `w` 추가 읽기, 쿼터니언 `xy/zw` 부호, `w` 위치 변경, 비단위 처리 삭제, 스케일링 삭제, 영 검사 삭제, Euler 기본 순서 오류, Euler `x/z` 교환, Euler 두 순서 교환, Mat4 동차 `1→0`, Mat4 이동 슬롯 비영, Mat4/Mat3 전치. 19/19 검출.
- 기존 테스트 갱신: `tests/transform-factories.test.mjs`의 "정확히 13개 정적 팩토리" 가드는 03B의 `from*` 3개를 허용하도록 바꿨다(03A의 13개는 정확한 목록 그대로 요구하고, 03B 3개가 Mat3/Mat4에 있고 Mat2에는 없음을 추가 확인). 의도된 API 확장에 따른 갱신이며 03A 계약은 약해지지 않았다.
- 알려진 한계·비주장: 로컬 검증은 Node.js v22.23.5 한 환경이며 Node.js 24는 CI로 확인한다. 성능 주장은 하지 않으며 벤치마크는 실행하지 않았다. `fromEuler`는 쿼터니언 경로이므로 `π/2` 같은 각도에서 같은 회전을 `fromAxisAngle`로 만든 행렬과 마지막 비트가 다를 수 있다(예: `fromEuler(π/2,0,0)`의 `[1][1]`은 정확히 0일 수 있고 `fromRotationX(π/2)`는 `6.1e-17`). 설계 §2.2/§3이 허용하는 수치 오차 범위이며 임의 보정은 없다.

## 9. 독립 검증 및 병합

독립 검증 PASS(관련 회귀 211/211 직접 실행, 4,000 입력 및 극단 표본·100,030 벡터 비교 불일치 0), CONTRACTS 문서 보완(03B-F5) 후 재검증 PASS 및 PR #28 병합(main `379a686`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50453003559)). 검증한 제품 HEAD `348f1705719f4a8a6f5ed6d55f65ad3902cf06ef`. Node.js 24.24.0에서 관련 회귀 211/211 직접 실행. 고정 시드 4,000 입력(2,000 극단 지수 분포, 추가 명시적 MIN/MAX 표본 10개), 2의 거듭제곱 스케일의 별도 단위화·외적 기반 단위 쿼터니언 작용·고정축 순차 회전으로 Mat3/4 결과 100,030개 비교 불일치 0. 최대 벡터 성분 절대 오차 1.2434497875801753e-14, 직교성 잔차 1.5543122344752192e-15, det−1 최대 절대 오차 1.3322676295501878e-15. Node.js 22/24 CI, 회귀 730건·검증기 36건·known sentinel·패키지 확인(CI 근거), 변형 19/19는 구현자 보고. 벤치마크 미실행. 추가 제품 결함 없음.

03B-F5: 배포용 CONTRACTS에서 03A/03B 기능 설명 상충과 Rodrigues 좌변 R 대신 Rv 표기 문제를 확인하여 같은 PR의 `0aa329d965586fd765dd4c18633cf4e7f8afee4e`에서 문서 2줄만 보완했다. 제품 소스·dist·테스트 불변, 최신 CI 성공, 재검증 PASS. [최종 판정](https://github.com/armydoyun/vecs-ts/pull/28#issuecomment-7862131610). 병합본과 최종 검증 HEAD 사이 파일 차이 없음.
