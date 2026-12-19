# EXPANSION-04A — 오른손 카메라 view 행렬 (lookAt)

> 상태: 소유자가 2026-12-19 KST에 03D 보류, 04A 공개 API·좌표계 및 수치 정책 A안을 승인. 설계 PR #31 병합·main CI 성공 후 PR #32 구현·독립 검증 PASS·병합 완료.
> 기준: main 7bae3bb84c8f3eac406b38d2daaa84f3cc7d5a1b (03C 구현 PR #30 병합, [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50454809085)). 검증한 PR head와 병합본 파일 차이 없음.

## 1. 03D 필요성 판정과 진행 순서

03C로 local→parent/world, 계층 합성 및 역행렬이 성공하는 경우의 역변환이 이미 가능하다. 현재 실제 사용 요구로 행렬에서 반드시 TRS를 복원해야 한다는 근거는 확인되지 않았다. 03D는 후보였으며 필수 선행 단계가 아니다.

- 비유일성: 2D에서 `R(θ)diag(sx,sy) = R(θ+π)diag(−sx,−sy)`. 3D에서도 두 축의 스케일 부호를 바꾸고 해당 180° 회전을 회전에 합성하면 같은 행렬이 된다. q와 −q 역시 같은 회전이다. 원래 입력 부호나 원래 Euler 순서·각도는 행렬만으로 복원할 수 없다.
- 영 스케일은 해당 방향 정보를 잃는다. 비균일 스케일+회전의 계층 곱은 일반적으로 shear를 만들 수 있어 `R diag(s)`만으로 표현할 수 없다. 임의 입력을 강제로 분해하면 오해를 줄 수 있고, 엄격한 부분집합·허용 오차·실패 정책 설계가 필요하다.
- 회전 추출만 분리하더라도 순수 회전인지 검증하고 반사/스케일/수치 오차/부호 정책을 정해야 한다. view/projection을 만드는 데 필요하지 않다.
- **승인·확정:** 03D 보류(폐기 아님). 실제 imported matrix의 TRS 복원, 애니메이션·에디터 등 구체 요구가 생기면 순수 회전 추출과 TRS 분해를 각각 재검토한다. 현재는 원래 TRS 입력 보존 또는 기존 행렬 연산 사용.

| 단위 | 범위 |
| --- | --- |
| 03D | 회전 추출/TRS 분해 후보 보류 확정 |
| 04A | 이 문서: 카메라 view 행렬 생성 |
| 04B | perspective/orthographic(clip-space, depth range, near/far 및 수치 계약 별도 설계) |
| 04C 후보 | 법선 변환 및 project/unproject 등 필요성 검토(투영 기본 완료 후 결정) |

## 2. 승인된 공개 API와 좌표계

`Mat4.lookAt(eye: Vec3Like, target: Vec3Like, up: Vec3Like): Mat4`

1개 정적 생성 메서드. 함수 이름은 camera view 행렬의 일반적 의미를 따르며 여기서 **world→view**를 반환한다. 카메라의 world pose(지역→월드), 모델 객체 orientation을 만들거나 카메라 이동 상태를 저장하는 것과 다르다. 별칭, Mat3/Mat2의 lookAt, 인스턴스 형태, up 기본값, overload, 새 카메라 클래스·enum·공개 타입은 만들지 않는다.

- 기존 행 우선 저장, 열벡터 Mv, 오른손 회전 규약 유지. 이 API에서 카메라 view 좌표의 +X는 오른쪽, +Y는 위, **−Z는 바라보는 방향**(카메라 앞에 있는 점은 view z<0). up은 실제 화면의 위쪽 방향을 선택하는 세계 좌표 방향 힌트로, 단위화할 필요가 없고 시선과 직교할 필요도 없다. 카메라의 실제 up은 시선에 직교하게 재구성한다.
- 필요한 성분 x/y/z를 성공 경로에서 역할별 한 번씩 읽고, 상위 차원 w 등은 읽지 않는다. 구조 객체, Vec3/Vec4/정수 벡터를 구조적으로 허용한다. 배열/성분 부족/누락된 up은 타입 오류. 입력 불변, 매 호출 새 독립 Mat4 반환. 실패 경로에서 읽기 순서·전체 읽기 횟수는 보장하지 않는다. JS 런타임 타입 위반을 포괄적으로 검사하지는 않는다.
- 기존 Minecraft Bedrock의 카메라 좌표 규약이나 실제 WebGL/WebGPU clip-space, 행 우선→GPU 업로드 방식을 자동 변환하지 않는다. projection/depth range는 이번 단계의 계약이 아니다.

## 3. 수학적 계약

eye=e, target=t, up=u. 카메라 world 축:

~~~text
z = normalize(e − t)         (뒤쪽, view +Z)
u0 = normalize(u)
x0 = normalize(u0 × z)       (오른쪽)
y = normalize(z × x0)        (보정된 위쪽)
x = y × z                    (오른쪽 재구성)
~~~

x, y, z가 오른손 직교 단위 기저를 이루도록 한 번 재구성한다. 수학적으로 x=x0이며, 마지막 외적은 반올림 때문에 근평행 입력에서 생길 수 있는 x0의 비직교 성분을 억제한다. view 행렬의 행은 세계 좌표에 대한 카메라 축이다.

~~~text
V = [ xx xy xz  −dot(x,e)
      yx yy yz  −dot(y,e)
      zx zy zz  −dot(z,e)
      0  0  0    1       ]
V.transformPoint(p) = (dot(x,p−e), dot(y,p−e), dot(z,p−e))
V.transformDirection(d) = (dot(x,d), dot(y,d), dot(z,d))
~~~

수학적 성질: eye는 원점, target은 (0,0,−|t−e|), x/y 방향은 +X/+Y로 보낸다. 3×3 블록은 직교, det≈+1. 카메라 world pose는 수학적으로 `[x y z e; 0 0 0 1]`(축은 열)에 해당하며 view의 역행렬이다. 이 pose를 위한 별도 API는 이번에 만들지 않는다. 실제 `inversed`는 기존 02C 결과 품질 계약에 따라 성공 여부를 판단한다.

손 계산:
- e=(0,0,0), t=(0,0,−1), u=(0,1,0) → 항등 view(부호 있는 0은 달라도 됨).
- e=(0,0,5), t=(0,0,0), u=(0,1,0) → 대각 1, 이동 (0,0,−5).
- e=(1,2,3), t=(2,2,3), u=(0,1,0) → z=(−1,0,0), x=(0,0,1), y=(0,1,0). view 행 [0,0,1,−3; 0,1,0,−2; −1,0,0,1; 0,0,0,1]. e→0, t→(0,0,−1).

## 4. 공통 수치 계약 및 승인된 정책

lookAt은 기존 TRS의 일반 IEEE 합성과 달리 유효한 직교 카메라 프레임 생성이 목적이다. 기존 메서드와 수치 정책을 바꾸지 않고 **새 API에만** 아래 유효성 검사 및 예외를 도입한다.

### 4.1 공통

- eye/target/up의 사용 성분에 NaN/±Infinity가 있으면 RangeError. eye=target(부호 있는 0 포함) 또는 영 up도 RangeError. 실패 시 입력 불변. 유효하지 않은 basis를 항등/임의 fallback up으로 대체하지 않는다.
- e−t를 먼저 성분별 직접 빼고, 유한하면 그대로 사용한다(극단적으로 큰 공통 위치라도 실제 작은 차이를 보존). 유한 원소의 차가 overflow했으면 모든 성분을 동일하게 `e_i*0.5 − t_i*0.5`로 계산한다. 방향만 필요하므로 공통 배율 1/2은 제거된다. 예: eye.x=MAX, target.x=−MAX.
- z, up, 보정 y 및 right 후보는 필요 시 최대 절댓값 성분 m으로 **직접 나눈 뒤** Math.hypot으로 단위화한다. 원래 노름/제곱/역수 선계산 없이 극단 크기에서도 범위를 유지한다. z−up 외적의 최대 성분 또는 norm이 0이면 RangeError. x 재구성은 직교 단위 z,y의 외적이므로 단위 벡터 이론에 따라 추가 단위화가 필수는 아니다.
- `u0×z`의 길이 L=Math.hypot(cx,cy,cz)는 무차원 sin(angle)에 해당한다(근평행/근반평행 모두). 승인된 §4.2 A안으로 거부 경계를 결정한다.
- 이동 성분은 각 단위 축 b에 대해 `−(bx*ex+by*ey+bz*ez)` 직접 계산. 직접 점곱이 비유한 경우에만 eye 최대 성분 m으로 eye를 직접 나누어 `−(bx*(ex/m)+by*(ey/m)+bz*(ez/m))*m`으로 재계산(상쇄 전 중간 overflow 완화, m은 유한 양수). 최종 결과에 비유한 항이 있으면 RangeError. 모든 성공 결과 성분은 유한, 마지막 행은 정확한 [0,0,0,1]. 극단 혼합 크기 소실, 완전한 반올림, 모든 수학적으로 표현 가능한 결과의 성공, 일반 transformPoint에서 극단 계산의 overflow 회피는 보장하지 않는다. 부호 있는 0을 임의 정규화하지 않는다.
- 기존 `Vec3.normalized`/Quat 등을 변경하거나 행렬/벡터/Quat 임시 객체 또는 역행렬을 만들며 계산하지 않는다.

### 4.2 A — 방향 기반 최소 각 분리 (승인·확정)

**계산된 L ≤ 1e−8을 RangeError로 거부한다.** 무차원 상대 각 분리 정책으로 up과 시선이 거의 나란하거나 거의 반대인 경우를 포함하며 좌표 단위/축 길이와 무관하다(대략 1e−8 rad 이내, 실제 판단은 부동소수점 L). 실제 카메라에서 up으로 roll을 안정적으로 결정할 수 없는 근접 특이 영역을 거부한다. 경계값은 이 API의 명시된 설계 선택이며 범용 선형대수 epsilon 또는 정확한 기하학적 평행성 판정이 아니다. 경계에서 계산 반올림에 따라 결과가 달라질 수 있으며, 사용자 지정 epsilon/자동 up 선택은 제공하지 않는다. L>1e−8인 일반 입력은 올바른 프레임을 생성하고, 경계 근처 roll의 상대/완전한 정확성은 보장하지 않는다.

장점: 분리된 방향을 전제로 수치적으로 안정적인 view 및 의미 있는 roll을 유도. 단점: 수학적으로는 정의 가능한 아주 작은 각 분리도 의도적으로 거부.

### 4.3 B — 계산된 정확한 0만 거부 (미채택 대안)

L===0만 거부한다. 유한하고 L>0인 극소 각도도 가능한 한 수용한다. 재구성으로 직교성은 유지할 수 있어도 거의 평행한 up을 기준으로 한 roll 방향은 반올림에 매우 민감하다. 정확한 평행/비평행 판단을 보장하지 않는다. 나머지 유효성·overflow·유한 출력 정책은 A와 동일하다.

소유자는 A안을 승인했다. B안은 채택하지 않으며, 이 상대 각 분리 검사는 신규 카메라 API에만 적용한다. 기존 벡터·회전·TRS의 정책은 변경하지 않는다.

## 5. 구현 범위

- Mat4.lookAt 단일 정적 팩토리만. 고정 3성분 계산과 생성자 직접 호출을 사용한다. 반복되는 최대성분 단위화/점곱 fallback 정도만 작은 파일 내부 순수 스칼라/고정 튜플 helper로 공유 가능. 불필요한 타입·프레임워크·서브클래스·범용 행렬·공유 가변 상태·새 런타임 의존성 금지. 기존 src/rotation-matrix.ts는 회전 팩토리 전용으로 유지.
- 기존 Mat/Vec/Quat, TRS, mul/transform/invert, barrel exports/type, 버전·라이선스 및 배포 불변. 03D, projection, camera pose, frustum, 법선, viewport/screen 좌표 변환은 범위 밖. 성능 주장은 측정 없이 하지 않는다.

## 6. 수용 기준 (A안 확정)

1. 정확한 API 서명 1개, 구조적/정수/상위 차원/동결 입력 허용, 배열/누락 up·성분 부족/반환 타입/인스턴스/Mat3·Mat2 형태 거부(TypeScript). 세 역할 필요 성분 1회씩, w 미읽기(같은 객체 여러 역할은 역할별 읽기), 입력 불변, 독립 새 결과. 기존 API 표면 유지.
2. §3 세 손 계산 예제, 일반 비축 정렬, Y/Z축 등 방향과 비직교 up, up 양의 크기 변경·음의 배율(roll 반전). Mat4의 basis 행/이동 마지막 열/동차 마지막 행 정확성, point vs direction, eye→0, target→음수 z, x/y/z basis의 방향 적용, 일반 finite rigid pose와 view 양방향 곱≈I. 기존 02C 역행렬은 보조 비교.
3. eye=target, 영 up, NaN/±Infinity 각 역할·성분, 평행/반평행 up 및 실패 시 원본 불변. 기준축 z=(1,0,0) 및 up=(1,δ,0), δ=0, 0.5e−8, 1e−8, 2e−8, 반대 방향·스케일 변화. 계산된 L 기준의 경계 포함 여부·거부/성공을 검증. up 임의 대체나 조용한 항등 반환 없음.
4. 극단 finite e/t/up 검증: MAX, MIN, 1e±300, 큰 공통 위치+작은 실제 차이(공통 좌표 선스케일에서 차이를 잃는 문제), 직접 뺄셈 overflow(eye=(MAX,0,0), target=(−MAX,0,0), up=+Y에서 z 행과 이동 유한), up의 극단 크기 및 섞인 크기. 점곱의 중간 overflow 후 상쇄되어 finite인 표본을 독립 참조로 확인(예: eye=(.85MAX,.85MAX,.85MAX), z를 (.64,.64,−√(1−2*.64²)) 방향에 가깝게 정하고 view의 x/y를 eye의 z 직교 사영에 약 45°가 되도록 선택). 최종 이동 표현 범위를 초과하는 eye=(MAX,MAX,MAX), target=0, up=+Y는 RangeError. 정확한 상쇄/반올림 전체를 보장한다는 뜻은 아니다.
5. 고정 시드 수백 회의 일반 finite 입력과 안정적으로 분리된 방향에 대해 독립적인 Gram–Schmidt 정규직교 기저(시선의 수직 평면에 up을 사영한 후 기저 생성)와 `dot(b,p−e)`를 참조로 독립 행렬/점·방향 비교. 일반 규모 벡터·회전 블록 절대+상대 1e−12 수준 또는 분리도에 맞는 합리적 오차를 명시; 직교성·det+1 최대항 오차 ≤1e−12(제품 epsilon 아님). 근경계 roll 정확도까지 과장하지 않고, near-degenerate에서는 계약 거부 판단과 직교성/finite 출력 검증. 극단 이동 직접식은 별도 스케일된 독립 참조·절대/상대 오차로 검증. 구현 lookAt을 참값 생성에 사용하지 않는다.
6. 결함 변형: target−eye 부호 반전, cross 순서 전환, basis 행/열 전치, 이동 열 부호/원점 위치 오류, 마지막 1→0, up 보정 생략, 입력 유한·degenerate 검증 삭제, A안 상대 각 기준 삭제, 극단 overflow fallback 삭제, getter 중복/초과 읽기. 검출 확인 후 원복한다.
7. 신규 테스트를 npm test/verify 양쪽 등록, README 예제 설치 tarball 검증, 소비자 NodeNext/Bundler 타입, deep/barrel import·기존 모듈 초기화·dist JS/선언 재현성. 제품 최초 커밋 및 Draft PR 생성 후 npm ci, npm run typecheck, npm test, npm run verify, npm run test:known, Node.js 22/24 CI. 제품/테스트/문서 커밋 분리. README/CONTRACTS/CURRENT/HANDOFF/ROADMAP/설계 결과 갱신, 이전 항목의 lookAt/view 미제공 설명 정합성 유지. DEVELOPMENT §7 보고, 조율자 독립 검증 및 병합 전 04B 구현 금지.

## 7. 소유자 승인

2026-12-19 KST 소유자: “승인할게” (03D 보류 및 04A 공개 API·좌표계·수치 정책 A안에 대한 승인 요청에 대한 답변).

03D 보류 후 04A 우선 진행, `Mat4.lookAt(eye,target,up)` 이름·서명 및 오른손 world→view/−Z forward 규약, §4.2 A안(계산된 L ≤ 1e−8 거부)을 확정한다. B안은 미채택이다. 기존 API의 호환성 변경과 04B clip-space 계약은 승인 범위 밖이다. PR #31 병합 및 main CI 성공 후 제품 구현.

## 8. 구현 결과

구현 PR #32(설계 PR #31 병합, 기준 main `0f276c5b68b584779adc0d64077cb30e5a2d43dd`의 [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50455794868) 확인 후 시작). 독립 검증 PASS(관련 회귀 252/252 직접 실행, 일반·극단 6,054개 입력 및 근특이 5,000건·독립 수치 assertion 277,188개 불일치 0) 후 PR #32 병합(main `23d198d`, [Node.js 22/24 main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50457284592)).

- 범위: `src/mat4.ts`에 `Mat4.lookAt` 1개와 파일 내부 순수 스칼라 helper 3개(`maxAbs3`, `scaledLength`, `negatedDot`)와 상수 `LOOK_AT_MIN_SINE = 1e-8`. 임시 행렬·벡터 객체, 공유 가변 상태, 새 모듈·의존성·공개 타입 없음. 기존 API·수치 정책 불변.
- 알고리즘: §3·§4와 동일(직접 뺄셈 → 유한 차이 사용, 오버플로 시에만 전 성분 `0.5` 배; 최대 성분으로 나눈 뒤 `Math.hypot` 단위화; `L = hypot(u0 × z) ≤ 1e−8` 거부; `y = normalize(z × x0)`, `x = y × z`; 직접 점곱, 비유한일 때만 `eye`를 최대 성분으로 나눠 재계산; 이동 성분 비유한 시 `RangeError`). 거부는 메시지로 구분한다(비유한/`eye = target`/영 `up`/평행/이동 표현 불가).
- 테스트: [mat4-lookat](../tests/mat4-lookat.test.mjs) 19건(손 계산 3예제, 축 정렬·일반 방향·up 스케일/부호, eye→0·target→−Z·기저·pose 양방향 곱, 구조적 입력·읽기 횟수·불변, 거부 경로, 1e−8 경계(δ = 0, 0.5e−8, 1e−8 거부 / 2e−8 허용, 반대 방향·스케일 변화), 근특이 200개 무작위 방향, `Number.MIN_VALUE`/`MAX_VALUE`/1e±300, 큰 공통 위치+작은 차이, 뺄셈·점곱 오버플로 fallback, 이동 표현 범위 초과, 고정 시드 600개(전부 분리 기준 통과) 입력의 독립 Gram–Schmidt 비교). 소비자 타입(`@ts-expect-error` 포함)과 README 예제는 `verify`의 설치 tarball 검사에 포함했다.
- 결함 변형 19건(target−eye 부호, cross 순서, basis 전치, 이동 부호·원점 위치, 마지막 1→0, up 보정 생략, 입력 유한·`eye = target`·영 `up` 검증 삭제, A안 기준 삭제·1e−9·`>=` 변경, 뺄셈·점곱 fallback 삭제, 이동 유한성 검사 삭제, 스케일링 제거, getter 중복·`w` 읽기)은 모두 검출한 뒤 원복했다. 검증 삭제 변형은 NaN 전파로 같은 `RangeError`가 되므로 거부 메시지까지 비교해서 검출한다.

## 9. 조율자 독립 검증 및 다음 단계

독립 검증 PASS(관련 회귀 252/252 직접 실행, 일반·극단 6,054개 입력 및 근특이 5,000건·독립 수치 assertion 277,188개 불일치 0) 후 PR #32 병합(main `23d198d`, [Node.js 22/24 main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50457284592)). 대상 HEAD `075ef4f425a0e4cda829a11bccbf7610b04ca96c`, 병합본 파일 차이 없음. Node.js 24.24.0에서 tracked dist 및 관련 테스트 252/252 직접 실행. 별도 LCG 고정 시드와 2의 거듭제곱 스케일, 시선 직교 평면의 안정 기저에 up을 사영하는 독립 참조: 일반 3,000 + 극단 지수 3,000 + 뺄셈 overflow 6 + 점곱 상쇄 overflow 48 = 6,054개 입력; 근특이 5,000건(2,000 거부, 3,000 성공); 수치 assertion 277,188개 불일치 0. MAX 공통 위치에서 MIN 차이 보존 6건 성공. 회전 최대 절대 오차 1.56e−15, 스케일 기준 이동 최대 3.78e−15, subnormal 이동 최대 1 MIN_VALUE 차이, 스케일 기준 점·방향 최대 2.67e−15, 직교성·det 최대 오차 7.78e−16. 근특이 성공 표본 roll 성분 최대 1.21e−8(정확성 보장 아님). CI에서 전체 771/771·검증기 36/36·known sentinel·패키지 검증 성공; 변형 19/19는 구현자 보고(독립 재주입하지 않음), 벤치마크 미실행. 추가 발견 제품/병합 차단 결함 없음. [PR 독립 검증](https://github.com/armydoyun/vecs-ts/pull/32#issuecomment-7862729864). 다음은 [04B 투영 행렬 설계](EXPANSION-04B.md) 및 소유자 승인 대기. 03D 보류 유지.
