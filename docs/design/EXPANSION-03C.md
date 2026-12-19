# EXPANSION-03C — 2D·3D TRS 합성 및 좌표계 적용

> 상태: 소유자가 2026-12-19 KST에 두 API 이름·서명 및 A안을 승인. 설계 PR #29 병합 및 main CI 성공 후 PR #30 구현·독립 검증 PASS·병합 완료.
> 기준: main 379a6866f0e9eb49d9c6b315fe25c03018d67963 (03B 구현 PR #28 병합, [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50453003559)). 이전 검증 HEAD와 최종 문서 보완 이후 병합본의 제품 코드 동일.

## 1. 범위 및 승인된 공개 API

03A 기본 이동·스케일·좌표축 회전, 03B 3D 회전 생성, 02B 점·방향 변환을 조합해 객체의 지역 좌표(local)를 부모/world 좌표로 변환할 행렬을 간단히 생성한다. 기존 수학 규약(행 우선, 열벡터, 오른손 능동 회전, 라디안, A·B는 B 먼저 적용)을 유지한다.

| 클래스 | 정적 팩토리 | 의미 |
| --- | --- | --- |
| Mat3 | fromTRS2D(translation: Vec2Like, radians: number, scale: Vec2Like): Mat3 | 2D 동차 이동·회전·스케일 |
| Mat4 | fromTRS(translation: Vec3Like, rotation: Vec4Like, scale: Vec3Like): Mat4 | 3D 동차 이동·쿼터니언 회전·스케일 |

총 2개. Mat3는 2D 동차와 3D 선형의 역할을 이름으로 구분하므로 03A의 fromTranslation2D/fromScale2D와 같은 규칙으로 fromTRS2D로 확정한다. Mat4는 3D 동차 역할만 갖고 fromTranslation/fromScale과 일관되게 fromTRS로 확정한다. 인수 순서는 이름 TRS에 대응하는 translation, rotation, scale. 2D는 라디안 수치 하나, 3D는 scalar-last x,y,z,w 쿼터니언(03B fromQuat과 같은 구조적 Vec4Like)을 사용한다. Mat2나 Mat3의 3D 선형용에는 이동을 표현할 수 없으므로 추가하지 않는다.

3D Euler·임의 축 버전의 TRS 오버로드, fromTRSEuler/compose 등 별칭, options 객체, 기본값·균일 스케일 숫자 오버로드, 인스턴스 형태, matrix rotation 입력은 이번 범위에서 제외한다. 기존 Quat.fromEuler 등으로 유효한 쿼터니언을 만들거나 별도로 기존 T·R·S 행렬을 합성할 수 있다. Euler의 비유한 각도 또는 비단위 축에 대한 Quat의 기존 계약을 fromTRS가 변경하지 않는다는 점에 유의한다.

모든 필수 입력 성분을 성공 경로에서 역할별 한 번만 읽고 추가 성분은 무시한다. Vec2Like/Vec3Like 및 Vec4Like의 구조 객체, 대응 정수 벡터와 상위 차원 벡터를 허용한다. q에는 Quat/Vec4/IntVec4를 허용한다. 요소 부족, 배열, 각도 문자열, 회전 행렬 입력, 스케일 숫자 등은 타입 오류. 기존 타입·barrel export 변경 없음. 입력 불변, 매 호출 독립적인 새 행렬을 반환한다.

## 2. 수학적 계약 (T·R·S)

점 p에 스케일 S를 먼저, 능동 회전 R을 다음, 이동 t를 마지막에 적용한다. 스케일을 회전 전의 지역축에 적용하므로 비균일 스케일은 행이 아니라 **R의 열**을 각각 곱한다. 단순 TRS는 원점 기준이며 pivot 회전·shear를 별도로 지원하지 않는다.

~~~text
p_parent = R diag(s) p_local + t
d_parent = R diag(s) d_local
M = T·R·S = [ R diag(s)  t ; 0  1 ]
~~~

### 2D — Mat3

c=cos θ, h=sin θ, translation=(tx,ty), scale=(sx,sy). 왼쪽부터 행 우선.

~~~text
[ c sx  −h sy  tx
  h sx   c sy  ty
  0      0      1 ]
~~~

예: t=(10,20), θ=π/2, s=(2,−3), p=(1,1) → R(2,−3)+(10,20) = (13,22), 방향 적용은 (3,2). θ=0에서 동차 비균일 스케일·이동이고 t=0, s=(1,1)이면 03A의 Z축 회전과 수학적으로 같다.

### 3D — Mat4

R은 03B fromQuat과 같은 순수 회전 3×3 블록. r_ij는 0부터 시작하는 행/열 인덱스다.

~~~text
[ r00 sx  r01 sy  r02 sz  tx
  r10 sx  r11 sy  r12 sz  ty
  r20 sx  r21 sy  r22 sz  tz
  0       0       0       1 ]
~~~

예: t=(10,20,30), q=(0,0,√(1/2),√(1/2)), s=(2,3,4), p=(1,1,1) → (7,22,34), 방향 적용은 (−3,2,4). 비단위 q의 배율이 스케일에 추가로 섞이지 않는다. 0·음수/비균일 스케일은 차원 붕괴·반사를 포함한 유효한 변환이고 역행렬의 존재는 보장하지 않는다.

## 3. 확정된 수치 정책

### A — 구성 요소별 기존 정책 및 직접 계산 (승인·확정)

- translation/scale은 03A와 동일한 IEEE 수치 정책: 유한·비유한·부호 있는 0을 허용, 이동 성분은 그대로 마지막 열에 저장, 스케일은 각 회전 열에 정해진 곱을 직접 적용한다. 음수·0 허용, 새 최소값/클리핑/epsilon 없음. 2D 각도는 IEEE 산술, sin/cos 한 번씩, 각도 크기 제한·mod·스냅 없음. NaN/±Infinity 각도라면 좌상단 2×2가 모두 NaN(스케일이 0이어도), 이동 열·마지막 행은 그대로다.
- 3D quaternion은 03B A안 그대로: 모든 필수 성분이 유한하고 하나 이상 비영인 q만 허용, 최대 성분 스케일링을 재사용해 크기와 무관하게 순수 회전으로 바꾼다. 영/비유한 q는 기존 fromQuat과 같은 RangeError이며 모든 스케일이 0이어도 예외다. 3D에 별도의 angle 검증은 없다. Quat.fromEuler의 비유한 각도 결과를 rotation으로 전달하면 비유한 q이므로 RangeError다(03B의 직접 Mat4.fromEuler 경로와 다름).
- **수치 연산 순서는 직접식**: 회전 블록의 항에 대응 스케일을 곱하고 이동 성분을 그대로 저장, 마지막 행은 정확한 [0,0,1] 또는 [0,0,0,1]. IEEE 0×Infinity=NaN, NaN 스케일은 해당 열에 전파되며 다른 열/이동/마지막 행에는 불필요한 0곱을 하지 않는다. IEEE -0은 저장/곱의 결과대로 유지(임의로 정규화하지 않음). 예: θ=0, s=(Infinity,2), t=(7,8)의 Mat3에서는 첫 열 [Infinity,NaN,0], 둘째 열 [−0,2,0], 이동 [7,8,1]. q=항등에서 Infinity 스케일도 해당 열만 IEEE 곱 결과가 된다. 비유한 이동(예: tx=NaN)은 선형 블록에 영향을 주지 않는다.
- 유한 일반 입력에서 기존 mul(T,mul(R,S)) 및 순차 S→R→T와 수치 오차 범위에서 동등. 그러나 **일반 조밀 행렬 곱과 비유한 입력·부호 있는 0·반올림 비트까지 동일하다고 보장하지 않는다.** 조밀 곱은 구조상 0×Infinity 등 불필요한 항을 계산해 NaN이 다른 열/행까지 전파될 수 있다. 이 차이는 신규 팩토리의 명세이며 기존 mul 동작은 바꾸지 않는다. 예를 들어 이동 tx=Infinity인 T와 유한 R/S의 조밀 곱은 고정 0항과 곱해 다른 항에 NaN을 만들 수 있으나 새 fromTRS 계열은 tx를 그대로 저장한다.
- 실제 점/방향에 적용하는 기존 02B 메서드는 그대로다. 입력 점·방향 자체가 비유한 경우의 결과 또는 유한 극단 값에서 계산 overflow/underflow·역행렬 성공, 극소 각의 상대 정밀도, 각 표현 사이 비트 동등을 보장하지 않는다. 부동소수점에서 일반 회전 블록 항의 미세 오차 및 곱에 따른 표현 범위를 넘는 값은 IEEE 그대로다.

### B — 이동/스케일/2D 각도도 유한 값으로 제한 (미채택 대안, 구현하지 않음)

3D quaternion은 A와 동일. 두 팩토리의 translation/scale 및 2D radians에 NaN/±Infinity가 있으면 RangeError. 0·음수 스케일은 허용, 유한 값은 같은 직접식. 비유한 입력을 조기에 진단할 수 있으나 03A 및 03B 각도의 IEEE 정책과 조합 API만 달라지고 별도 검사 비용이 생긴다.

신규 TRS는 기존 팩토리의 조합이라는 인식이 자연스럽다. 따라서 소유자가 A안을 승인했다. B안은 미채택이며, 03A/03B 및 현재 mul/transform/invert 동작을 변경하는 결정은 아니다.

## 4. 좌표계 적용 — 기존 연산 재사용

- local→parent/world: `M.transformPoint(p)`, `M.transformDirection(d)` (이동 없는 선형 방향; 정규화하지 않음, 법선 전용 메서드가 아님).
- 계층 합성: `Mat3.mul(parent, local)` 또는 `Mat4.mul(parent, local)`로 새 world 행렬을 얻는다. parent가 마지막 적용이다. 인스턴스 `parent.mul(local)`는 parent를 바꾸므로 원본 보존 시 정적 형태 또는 clone을 사용한다. 비균일 스케일과 회전의 중첩으로 shear 등이 발생할 수 있어 world 행렬을 항상 단순 TRS로 표현할 수 있는 것은 아니다.
- world→local: 역행렬이 02C의 유한성·피벗·양방향 잔차 정책으로 성공할 때만 `M.inversed.transformPoint(world)` (방향도 선형 블록 사용). 0 스케일이면 차원 붕괴; 역변환 성공을 보장하지 않는다. 새로운 역변환 함수, 자동 예외 대체, 행렬 추출/분해, 법선 변환 등은 추가하지 않는다.

## 5. 구현 구조

- Mat3.fromTRS2D: x/y 성분을 각각 한 번 읽고 Math.cos/sin 각 한 번, 고정 3×3 생성자를 직접 호출. 임시 배열·벡터·행렬 불필요.
- Mat4.fromTRS: 내부 모듈의 기존 `quatBlock(rotation)` 재사용하여 검증·정규화·회전 9성분 계산을 공유한다. t/s의 x/y/z 성분을 각각 한 번 읽고 회전 열에 각각 대응 성분을 곱해 고정 생성자 직접 호출. 기존 작은 9성분 튜플 허용, 중간 Mat3/Mat4 또는 임시 Vec/Quat 추가 생성 금지. 일반 mul 및 fromTranslation/fromScale/fromQuat의 연쇄 호출은 사용하지 않는다. 검증 실패 시 입력 불변, getter 호출 순서/전체 읽기 횟수는 실패 경로에서 보장하지 않되 q는 기존 검증 정책을 지킨다.
- 기존 03A/03B 코드·rotation-matrix.ts의 공개 의미·기존 Vec/Quat, mul/transform/invert, 타입·exports는 바꾸지 않는다. 새로운 모듈/추상화/런타임 외부 의존성 불필요. 성능 주장은 측정 후에만. 변경은 호환 추가이며 version/license/publish 금지. ISS-09/10/12/17 해결을 주장하지 않는다.

## 6. 수용 기준 (A안 확정)

1. 공개 API 각 1개, 반환 클래스 및 2D/3D 형태, 구조 객체/동결 객체/정수·상위 차원/Quat/Vec4/IntVec4, 타입 누락·배열·잘못된 회전/스케일/각도/반환 타입/인스턴스 형태 거부. 같은 객체가 여러 역할을 맡아도 각 역할별 필수 성분 한 번만 읽기, 추가 성분 미사용, 입력 불변 및 새 행렬 독립. 기존 03A/03B 표면 테스트가 정확한 **기존 목록을 유지하며** 새 API 2개만 허용하도록 업데이트; 단순 필터 완화 금지.
2. 손 계산 예제(§2), 항등·순수 이동·순수 회전·순수 스케일, 음수/비균일/0 스케일, 비가환 순서 T·R·S, 마지막 행 exact, 이동 마지막 열, 점과 방향(translation 무시), raw homogeneous w=0/1/임의 유한 w 차이 및 w 보존(통상 유한 값). 좌표계 계층에서 parent·local 순서와 정적 mul의 입력 불변, 역변환 성공 가능한 일반 조건의 round-trip. 0 스케일 예제의 역행렬 실패는 기존 정책에 맞춰 확인(모든 수치 특이성 판정 보장 아님).
3. 3D 비단위 q·q/−q·유한 비영 배율(방향이 유지되는 입력), Number.MIN_VALUE·MAX_VALUE의 균일/혼합 크기, 영·비유한 q RangeError(스케일 0에서도), fromQuat 교차 비교, signed zero. 2D 0/±π/2/π/일반·큰 유한 각도. A안에 따라 NaN/±Infinity 각도 및 translation/scale 성분 위치별 전파, 0×Infinity=NaN, direct TRS와 generic mul 차이, 마지막 행/이동 정확성, 비유한 q 거부와 IEEE t/s 허용의 구분까지 Object.is/Number.isNaN으로 독립 확인.
4. 고정 시드 최소 수백 회 일반 입력(다양한 방향, 유한 0·음수·비균일 스케일)에서 성분별 스케일 → 2D 회전/독립 정규화한 q 외적 또는 Hamilton 벡터 회전 → 이동을 순차 적용한 독립 참조와 비교. 2D/3D 전체 행렬은 nested-array T·R·S 독립 곱으로 비교, 기존 팩토리+mul은 보조 비교. 점·방향·원시 동차 적용 및 계층 합성 예제 포함. 유한 일반 값에서 절대+상대 1e−12(제품 epsilon 아님); 극단 값의 IEEE 정책은 직접 성분 검증. q는 원래 크기 제곱을 참조에 사용해 overflow하지 않도록 독립 정규화.
5. 주입 변형: 행/열 스케일 교환, 회전 부호, T·R·S 순서 변경, translation의 회전/스케일 적용, 이동 마지막 행, 동차 1→0, q 정규화/검증 누락, scale 0 또는 음수 거부, 조밀 mul의 NaN 전파 또는 translation 값 대체, 필수 getter 중복/초과 성분 읽기. 해당 정책을 검출하도록 테스트하고 원복한다.
6. 신규 테스트 npm test/verify 양쪽 등록, 소비자 NodeNext/Bundler 타입, deep/barrel import 및 실제 tarball README 예제, dist JS·선언 재현성, 기존 모듈 초기화. 구현 최초 커밋 및 Draft PR 생성 이후 npm ci, npm run typecheck, npm test, npm run verify, npm run test:known 및 Node.js 22/24 CI. 제품/테스트/문서 커밋 분리, 결과·발견 결함 DEVELOPMENT §7로 보고. README/CONTRACTS/CURRENT/HANDOFF/ROADMAP/설계 결과 갱신, 특히 03A/03B 항목의 TRS 미제공 문구가 새 기능과 충돌하지 않게 갱신하며 공식의 좌변 차원·수치 예외를 정확히 기술. 버전/라이선스/배포 변경 금지. 독립 검증 및 병합 전 03D/04 구현 금지.

## 7. 다음 단계와 승인

03C 병합 후 03D(회전 추출/TRS 분해)의 [필요성과 범위를 검토했다](EXPANSION-04A.md). 소유자가 2026-12-19 KST 03D 보류(폐기 아님)·04A 우선 진행과 API/규약/A안을 승인했다(설계 PR #31). 음수·영 스케일, shear, 회전/스케일 비유일성 및 쿼터니언 부호는 별도 계약이다. 분해를 무조건 구현하지 않는다. 카메라/view/투영/법선은 04에서 별도 설계.

2026-12-19 KST 소유자: “승인할게” (두 API 이름·서명과 A안 수치 정책에 대한 승인 요청에 대한 답변).

fromTRS2D/fromTRS 두 API 이름·서명(3D rotation은 Vec4Like) 및 §3 A안을 확정한다. 기존 03A/03B 수치 계약을 구성요소별로 재사용하며 직접식의 부호 있는 0 및 비유한 값 전파는 조밀 mul과 다를 수 있다. B안은 미채택. 기존 API의 호환성 변경은 승인 범위 밖이다. PR #29 병합 및 main CI 성공 후 제품 구현.

## 8. 구현 결과 (PR #30, Draft)

호환 추가. 패키지 버전 1.6.0, 라이선스, 배포, `exports`, 기존 Vec/Quat/Mat 메서드와 수치 정책은 변경하지 않았다. 새 공개 타입·barrel export·모듈·런타임 의존성은 없다. 구현 기준 main `08110a7`(설계 PR #29 병합, main CI 성공 확인 후 시작).

- 변경: `src/mat3.ts`(`fromTRS2D`), `src/mat4.ts`(`fromTRS`), 재빌드된 `dist/mat3,mat4.js/.d.ts`. `fromTRS2D`는 `cos`/`sin`을 한 번씩 계산해 `c·sx, −s·sy, tx / s·sx, c·sy, ty / 0, 0, 1`을 생성자에 직접 전달한다. `fromTRS`는 기존 `quatBlock`(검증·최대 성분 정규화·회전 9성분)을 재사용해 `r_ij·s_j`와 이동을 고정 생성자에 직접 전달한다. 임시 벡터·행렬, `mul` 체인은 없다.
- 테스트: `tests/trs-factories.test.mjs`(22건, `npm test`와 `verify` 양쪽 등록), `tests/package-consumer.mts`(NodeNext/Bundler 소비자 타입: 구조적·정수·상위 차원 입력 허용, 배열·숫자 스케일·Vec3 쿼터니언·회전 행렬·인스턴스 형태·Mat2/교차 클래스 거부), `tests/package-readme.mjs`(실제 tarball README 예제).
- 확인한 항목(§6): 시그니처와 반환 클래스, 구조적 입력, 같은 객체의 여러 역할별 필수 성분 1회 읽기와 추가 성분 미읽기, 입력 불변·새 행렬 독립, 손 계산 예제(2D `(13,22)`/`(3,2)`, 3D `(7,22,34)`/`(−3,2,4)`), T·R·S 비가환 순서, 0·음수·비균일 스케일, 정확한 마지막 행과 이동 열, 점·방향·원시 동차 `w`(0/1/임의 유한), 계층 합성(parent 마지막, 입력 불변), 역변환 round-trip과 0 스케일 실패, q/−q/유한 비영 배율/`MIN_VALUE`·`MAX_VALUE` 크기, 영·비유한 q `RangeError`(스케일 0 포함)와 `Quat.fromEuler` 비유한 결과 거부, 2D 각도(0, ±π/2, ±π, 큰 유한), 비유한 각도의 좌상단 NaN, 스케일·이동 성분 위치별 IEEE 전파(`0×Infinity`, 설계 §3 예제), 직접식과 조밀 `mul`의 차이(`tx = Infinity`, `Infinity` 스케일, 부호 있는 0), `Math.sin`/`cos` 호출 횟수, 고정 시드 500회 2D·500회 3D 입력(독립 nested T·R·S, Hamilton 벡터 회전, 순차 적용, 허용오차 1e−12). 기존 `fromQuat`/03A 팩토리와 `mul`은 보조 비교로만 쓴다.
- 변형 검증(제품 코드에 주입 후 새 테스트 실패 확인, 매번 원복): 열/행 스케일 교환 2, 회전 부호, 이동에 스케일 적용 2D·3D, 이동의 마지막 행 배치, 동차 1→0 2D·3D, q 검증 제거, 0 스케일 거부, 음수 스케일 거부, 쿼터니언 크기의 스케일 혼입, 조밀 `mul` 대체 2D·3D, 필수 getter 중복 읽기, 추가 성분 읽기, `sin`/`cos` 중복 호출, 비유한 이동 보호, 부호 있는 0 정규화, 조밀식의 `0×tx` 항 추가, 모두 21건 검출.
- 기존 테스트 갱신: `tests/transform-factories.test.mjs`의 API 표면 가드는 `Mat3.fromTRS2D`/`Mat4.fromTRS` 2개만 추가 허용하고 존재를 확인한다(03A 13개 정확한 목록과 03B 3개 가드는 그대로, 필터 완화 없음). 새 파일이 이름 전체 표면(`Mat2` 2, `Mat3` 10, `Mat4` 9개 `from*`)을 정확히 다시 고정한다.
- 알려진 한계·비주장: 로컬 검증은 Node.js 22 한 환경이며 Node.js 24는 CI로 확인한다. 성능 주장은 하지 않으며 벤치마크는 실행하지 않았다. 극단 유한 값의 overflow·underflow, 역변환 성공, 각 표현 사이 비트 동등은 보장하지 않는다. ISS-09/10/12/17 해결을 주장하지 않는다. 03D는 시작하지 않았다.

## 9. 독립 검증 및 병합

독립 검증 PASS(관련 회귀 233/233 직접 실행, 4,000 입력·62,000 벡터/성분 묶음 비교 불일치 0, 1,461 IEEE exact 행렬 비교 통과) 후 PR #30 병합(main `7bae3bb`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50454809085)). 대상 HEAD `d588cebfc467bdb01f020bace599691e4da42ee8`, 병합본 파일 차이 없음. Node.js 24.24.0에서 해당 HEAD의 tracked dist 및 관련 테스트 233/233 직접 실행. 별도 고정 시드 4,000 입력(2,000 극단 지수 분포 q), 2의 거듭제곱 스케일 정규화·외적 기반 q 작용·성분별 직접 순차 변환으로 총 62,000 벡터/성분 묶음 비교 불일치 0. 계층 합성, 6,000 역변환 round-trip, 1,461 IEEE exact 행렬 비교 포함. 최대 절대 오차 2.2737367544323206e-13, 역변환 최대 2.842170943040401e-14. Node.js 22/24 CI 및 회귀 752/752·검증기 36/36·known sentinel·패키지 검증은 CI 근거, 변형 21/21은 구현자 보고(독립 재실행하지 않음). 벤치마크 미실행. 추가 발견 제품/병합 차단 결함 없음. [PR 독립 검증](https://github.com/armydoyun/vecs-ts/pull/30#issuecomment-7862386335). 이전 검증에서 언급한 0 스케일 역변환 실패 예외 종류는 CONTRACTS에서 02C 기존 정책에 종속됨을 명확히 한다(제품 변경 없음).
