# EXPANSION-03A — 기본 공간 변환 행렬 생성

> 상태: 소유자가 제안 API 명명 및 수치 경계 A안을 명시적으로 승인(2026-12-19 KST). 설계 PR #25 병합 완료. 구현 PR #26 독립 검증 PASS 후 병합. 결과는 §8~9.
> 설계 기준: main f846ae99c3f16310c2d3136ed82194387419c5aa (EXPANSION-02C PR #24 병합, [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50078538187)). 구현 기준: main a8ff792(PR #25 병합, main CI Node.js 22/24 성공).

## 1. 목표와 순서

02A~02C에서 행렬 구조, 곱, 동차 점·방향 변환과 역행렬 정책을 확립했다. 이제 행렬 성분을 직접 쓰지 않고 공간 변환을 구성할 수 있도록 한다.

| 단위 | 기능 | 상태 |
| --- | --- | --- |
| 03A | 이동, 스케일, 2D 및 좌표축 회전 행렬 팩토리 | 이 문서에서 설계, 구현 PR 하나 |
| 03B | 임의 축 회전, Euler, Quat → Mat3/Mat4 등 3D 회전 생성 | [03B 별도 설계](EXPANSION-03B.md), API·A안 승인, PR #27 병합 대기 |
| 03C | 2D/3D TRS 합성 및 좌표계 적용 | 03B 병합 후 설계. 곱 순서 및 입력·반환 타입 결정 |
| 03D 후보 | 회전 추출, TRS 분해 | 필요성 및 음수/영 스케일, shear, 비직교 행렬, 쿼터니언 부호 정책 별도 검토. 무조건 구현하지 않음 |
| 04 | view/camera, lookAt, projection 및 필요 시 법선 변환 | handedness, clip-space, depth range, 역전치 등에 대한 별도 계약 |

ISS-09/10/12/17은 기존 수치·정책 한계로 남고 03A는 그 연산에 의존하지 않는다. 신규 확인 결함은 DEVELOPMENT §6에 따라 처리한다. 03A부터 순차 진행하고 다른 기능을 동시에 구현하지 않는다.

## 2. 승인된 공개 API (정적 팩토리 13개)

모든 팩토리는 새 행렬을 반환한다. 합성은 기존 mul을 사용한다. 인스턴스 생성 메서드, 축약 별칭, 배열/숫자 오버로드는 추가하지 않는다.

| 클래스 | API | 의미 |
| --- | --- | --- |
| Mat2 | fromScale(scale: Vec2Like): Mat2 | 2D 선형 스케일 |
| Mat2 | fromRotation(radians: number): Mat2 | 2D 능동 회전 |
| Mat3 | fromTranslation2D(translation: Vec2Like): Mat3 | 2D 동차 이동 |
| Mat3 | fromScale2D(scale: Vec2Like): Mat3 | 2D 동차 스케일 |
| Mat3 | fromScale3D(scale: Vec3Like): Mat3 | 3D 선형 스케일 |
| Mat3 | fromRotationX(radians: number): Mat3 | 3D X축 능동 회전 |
| Mat3 | fromRotationY(radians: number): Mat3 | 3D Y축 능동 회전 |
| Mat3 | fromRotationZ(radians: number): Mat3 | 3D Z축 능동 회전 및 2D 동차 회전 |
| Mat4 | fromTranslation(translation: Vec3Like): Mat4 | 3D 동차 이동 |
| Mat4 | fromScale(scale: Vec3Like): Mat4 | 3D 동차 스케일 |
| Mat4 | fromRotationX(radians: number): Mat4 | 3D X축 동차 회전 |
| Mat4 | fromRotationY(radians: number): Mat4 | 3D Y축 동차 회전 |
| Mat4 | fromRotationZ(radians: number): Mat4 | 3D Z축 동차 회전 |

명명 근거: 기존 Quat.fromAxisAngle/fromEuler처럼 from*으로 생성 API임을 드러낸다. Mat3는 2D 동차/3D 선형이라는 두 역할을 갖는다. 같은 fromScale에 Vec2Like/Vec3Like 오버로드를 만든 뒤 z 성분 유무로 런타임 의미를 바꾸면 기존 구조적 타입(상위 차원 입력 허용)과 충돌한다. Mat3에 차원을 명시하고 동일 행렬인 fromRotationZ와 fromRotation2D 중 하나만 제공하는 것을 권장한다. Mat2에서 이동은 표현 불가. Mat3의 fromRotationX/Y 및 fromScale3D는 3D 선형용이며 2D affine으로 해석하지 않는다. Mat4 팩토리는 3D 동차용이다.

## 3. 수학적 계약

행 우선 저장, 열벡터 Mv, 오른손 능동 회전, 라디안([RECOVERY-03A](RECOVERY-03A.md)). A·B는 B를 먼저 적용한다. c = cos(θ), s = sin(θ).

2D:

~~~text
Mat2.fromScale(k) = diag(k.x, k.y)
Mat2.fromRotation(θ) = [c -s; s c]
Mat3.fromTranslation2D(t) = [1 0 tx; 0 1 ty; 0 0 1]
Mat3.fromScale2D(k) = diag(k.x, k.y, 1)
Mat3.fromRotationZ(θ) = [c -s 0; s c 0; 0 0 1]
~~~

3D 선형:

~~~text
Mat3.fromScale3D(k) = diag(k.x, k.y, k.z)
Rx(θ) = [1 0 0; 0 c -s; 0 s c]
Ry(θ) = [c 0 s; 0 1 0; -s 0 c]
Rz(θ) = [c -s 0; s c 0; 0 0 1]
~~~

3D 동차:

~~~text
Mat4.fromTranslation(t) = [1 0 0 tx; 0 1 0 ty; 0 0 1 tz; 0 0 0 1]
Mat4.fromScale(k) = diag(k.x, k.y, k.z, 1)
Mat4.fromRotationX/Y/Z(θ) = [R 0; 0 1] (좌상단 3×3은 위 식)
~~~

+π/2의 X축 회전은 +Y→+Z, Y축 회전은 +X→−Z, Z축 회전은 +X→+Y. 2D도 +X→+Y. Mat3.fromRotationZ의 2D 동차 적용과 Mat2의 2D 선형 적용은 같은 수학적 변환이다. 이동 열은 점에 적용되고 방향에서는 무시한다. 동차 마지막 행은 정확한 상수로 쓴다. 부동소수점 비교는 삼각함수 오차를 고려하며 cos(π/2)를 정확한 0으로 보정하지 않는다.

## 4. 입력 및 승인된 수치 정책

**A (승인·확정): 일반 IEEE 산술.** 기존 생성자·회전 패턴처럼 이동 및 스케일 성분을 직접 저장하고 Math.cos/sin을 사용한다. 추가 유한성 검사, epsilon, 각도 보정, 스케일 최소값, 자동 정규화, clipping, 예외는 없다. NaN/±Infinity 이동·스케일은 해당 성분에 저장되고, 비유한 각도는 삼각함수 항이 NaN(고정 상수 항은 그대로)이 된다. 실제 적용 시 IEEE 산술 때문에 비유한 값이 추가로 전파될 수 있다. 0 및 음수 스케일은 유효한 변환(차원 붕괴/반사)이며 역행렬 가능성을 보장하지 않는다. signed zero를 임의로 정규화하지 않는다.

**B (미채택):** 신규 팩토리만 비유한 입력을 RangeError로 거부(0·음수 스케일은 여전히 허용). 조기 진단 장점이 있으나 기존 생성자·일반 회전 정책과 다르고 새 검증 기준이 필요하다.

모든 벡터 입력은 구조적 Vec2Like 또는 Vec3Like(필수 x,y[,z]). 필수 성분만 한 번씩 읽고 상위 차원·정수 벡터 인스턴스를 구조적으로 허용하며 추가 성분은 읽지 않는다. 배열·성분 부족은 타입 오류. JS 런타임 타입 위반을 특별 처리하지 않는다. 입력 불변, 각 결과 독립. 균일 스케일은 같은 성분을 전달한다. 기존 scalar는 그대로이며 특히 Mat3/Mat4.scalar(k)는 전체 대각을 k로 만드는 연산이므로 동차 스케일의 대체물이 아니다.

소유자가 2026-12-19 제안 API 명명 및 A안을 명시적으로 승인했으므로 설계 PR 병합 후 구현한다. 호환 추가이며 기존 수치 정책 변경 없음.

## 5. 구현 범위

- 정적 팩토리만 추가. 각 고정 차원 생성자 직접 호출, 회전당 sin/cos 한 번씩, 반환 행렬 외 임시 배열/행렬/벡터 없음. shape import는 type-only, 런타임 의존성 0.
- 기존 mul, multiplyVector, transformPoint/Direction, scalar, determinant/역행렬, Quat/Vec 회전, 저장/exports 및 타입은 변경 금지.
- 임의 축, Euler, Quat 변환, 회전 추출, TRS 생성/분해, shear, pivot rotation, 카메라, 투영, 법선은 이번 범위 밖.

## 6. 수용 기준

1. 13개 API 각각 성분, 새 객체/입력 불변, 성분 1회 읽기 및 초과 성분 미사용. 각도 0, ±π/2, π, 일반 및 유한 큰 값, 양·음·0·비균일·극소·극대 스케일. 승인한 비유한 입력 정책과 signed zero를 직접 확인한다.
2. 기저 방향 손 계산, 이동의 점/방향 구분, 비균일 스케일·반사·0 스케일. Mat2는 Vec2.rotate, Mat3/4는 Vec3.rotateX/Y/Z와 유한 범위에서 비교하되 유일한 참조로 사용하지 않는다. 독립 배열 공식·기저 기대값, 고정 시드, 유한 일반 범위에서 길이/내적·합성·역회전 검증.
3. Mat3.fromRotationZ를 2D transformPoint/Direction과 3D multiplyVector로 각각 검증. Mat4 상단 3×3과 Mat3 회전/스케일 비교, 동차 마지막 행 정확성. Mat3.fromScale3D를 2D affine으로 문서화하지 않는다. T·R·S를 기존 mul로 구성한 비가환 예제로 적용 순서(먼저 S) 확인(새 TRS API는 없음).
4. 소비자 타입(NodeNext/Bundler): 구조 객체, 정수·상위 차원 입력 허용, 누락 성분/배열/잘못된 각도 타입/반환 타입 대입 거부. deep/barrel import, README 예제 실제 tarball 검증. 신규 회귀 테스트를 npm test와 verify 양쪽에 등록. 축 부호/이동 열/동차 1 등의 변형을 검출하는지 확인하고 원복.
5. 최초 커밋과 구현 Draft PR 생성 후 전체 검증: npm ci, npm run typecheck, npm test, npm run verify, npm run test:known, Node.js 22/24 CI. dist 재현, 실제 tarball, 소비자 타입, 모듈 초기화. 제품/테스트/문서 커밋 분리. 근거 없는 성능 주장 금지.
6. README, CONTRACTS, CURRENT, HANDOFF, ROADMAP, 설계 결과 갱신. 버전/라이선스/배포 미변경. DEVELOPMENT §7 보고 및 조율자 독립 검증 후 병합. 완료 전 03B 구현 금지.

## 7. 소유자 승인

2026-12-19 KST 소유자: “제안한 API 명명과 A안의 수치 정책을 승인할게.”

제안된 13개 정적 API 이름 및 §4 A안이 확정됐다. 설계 PR #25 병합 후 구현을 시작했다.

## 8. 구현 결과 (PR #26)

호환 추가. 패키지 버전 1.6.0, 라이선스, 배포, `exports`는 변경하지 않았다. 기존 메서드의 의미와 `dist/` 선언의 기존 항목은 바뀌지 않았다(정적 메서드 13개 추가만).

- 변경: `src/mat2.ts`(2), `src/mat3.ts`(6), `src/mat4.ts`(5), 재빌드된 `dist/mat2|3|4.js/.d.ts`. 각 팩토리는 고정 차원 생성자를 직접 호출하고 입력 성분을 지역 변수로 한 번씩 읽으며 회전은 `Math.sin`/`Math.cos`를 한 번씩 계산한다. 임시 배열·행렬·벡터와 새 import는 없다.
- 테스트: `tests/transform-factories.test.mjs`(30건, `npm test`와 `verify` 양쪽에 등록), `tests/package-consumer.mts`(NodeNext/Bundler 소비자 타입: 구조적 입력 허용, 누락 성분·배열·잘못된 각도 타입·잘못된 반환 대입·부재 API 거부), `tests/package-readme.mjs`(README 예제를 실제 tarball에서 실행). 기대값은 손 계산 상수, `cos(π/2)`·`sin(π)`의 손으로 쓴 이진 상수, 중첩 배열 기준 공식이며 `Vec2.rotate`/`Vec3.rotateX/Y/Z`는 보조 비교에만 쓴다.
- 확인한 항목: 13개 성분 표(각도 14종, 스케일·이동 14종×4종 조합의 부호 있는 0·비유한), 성분 1회 읽기와 추가 성분 미읽기(읽으면 던지는 getter), 동결 입력, 반환 독립성, 기저 방향, 점/방향 이동 차이, `Mat2`↔`Mat3` 2D 회전 일치, `Mat3`↔`Mat4` 상단 3×3 일치, 2D `transformPoint`/`transformDirection`과 3D `multiplyVector`로의 `Mat3.fromRotationZ` 적용, T·R·S 적용 순서(S 먼저)와 역순 불일치, 고정 시드 200회 합성·길이·내적·역회전·행렬식, `Math.sin/cos` 호출 횟수, API 표면(정확히 13개).
- 변형 검증(제품 코드에 주입 후 새 테스트 실패 확인, 모두 원복): Ry/Rx/Rz/2D 부호 반전, 이동의 마지막 행 배치(Mat3·Mat4), Mat4 동차 1→0, Mat3 `fromScale2D` 모서리, 입력 중복 읽기, `x`/`y` 교환, `cos(π/2)` 보정, 삼각함수 중복 호출, `fromScale3D`의 z 누락, 각도 부호 반전. 14/14 검출.
- 알려진 한계: 로컬 검증은 Node.js v22.23.5 한 환경이며 Node.js 24는 CI로 확인한다. 성능 주장은 하지 않으며 벤치마크는 실행하지 않았다.

## 9. 독립 검증 및 병합

독립 검증 PASS(관련 168/168 직접 실행, 2,000 입력·40,000 벡터 결과 독립 비교 불일치 0) 후 PR #26 병합(main `ea534a7`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50450693034)). 검증 대상 HEAD `80f2e2706a6aab6609bf5c37f97a2d551ef4aede`, 병합본 파일 차이 없음. 13개 서명/공식/정책 및 기존 코드 불변 확인, Node.js 24.24.0에서 관련 168건 직접 재실행. 별도 고정 시드 2,000 입력, 단위 쿼터니언 외적 공식 및 성분별 이동/스케일로 40,000 벡터 결과 비교, 불일치 0, 최대 절대 오차 4.263256414560601e-14. 전체 713건·검증기 36건·known sentinel 및 설치 패키지 검증은 CI 근거. 변형 14/14는 구현자 보고(독립 재실행하지 않음). 추가 발견 제품 결함 없음. 커밋 분리 미준수는 결과물 결함이 아니며 이력 재작성 없음. 별도 보완 없음. [PR 검증 댓글](https://github.com/armydoyun/vecs-ts/pull/26#issuecomment-7861750490).
