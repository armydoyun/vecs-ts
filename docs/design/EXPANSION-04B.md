# EXPANSION-04B — 오른손 투영 행렬 (perspective / orthographic)

> 상태: 제안. 공개 API 이름·서명, 필수 depthRange 및 수치/범위 정책 소유자 승인 대기. 승인·설계 PR 병합·main CI 성공 후 제품 구현.
> 기준: main 23d198d4f065670ea410130db32251cbd7ca9a32 (04A 구현 PR #32 병합, [main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50457284592)). 검증한 PR head와 병합본 파일 차이 없음.

## 1. 목적과 범위

04A의 오른손 world→view 및 카메라 −Z forward 위에서 projection을 생성한다. 대칭 원근 투영과 비대칭 직교 투영 두 가지로 기본 그래픽스 변환을 완료한다. 별도 카메라/렌더러가 아니라 독립 Mat4 팩토리이며 기존 수학 API와 조합한다.

| 단위 | 범위 |
| --- | --- |
| 04A | view(완료, PR #32) |
| 04B | perspective, orthographic(이 문서) |
| 04C 후보 | 법선 및 project/unproject의 실제 요구 검토; 04B 완료 후 별도 결정 |

03D(회전 추출/TRS 분해) 보류 유지. 비대칭 원근 frustum, 무한 far, reverse-Z, 왼손 view, oblique/jittered projection, viewport/screen, frustum 추출·culling 및 GPU 업로드 변환은 이번 범위 밖이다. 새로운 요구가 생기면 독립 설계한다.

## 2. 공개 API 및 depth range 제안

~~~ts
Mat4.perspective(fovYRadians: number, aspect: number, near: number, far: number, depthRange: "negativeOneToOne" | "zeroToOne"): Mat4
Mat4.orthographic(left: number, right: number, bottom: number, top: number, near: number, far: number, depthRange: "negativeOneToOne" | "zeroToOne"): Mat4
~~~

정적 메서드 2개, 각각 새 독립 Mat4 반환. 인스턴스 형태, 별칭, 오버로드, 새 enum/공개 type 이름·barrel export 및 옵션 객체 없음. 문자열 리터럴 union을 선언 파일에 직접 사용한다. fov는 수직 라디안(수평 FOV 아님), aspect는 width/height(비율); 좌우·상하는 view 좌표의 실제 경계. 모든 인자는 필수이다.

**depthRange는 명시적으로 지정하는 것을 권장**한다. 기본값 또는 환경 자동 감지는 제공하지 않는다. 두 환경의 NDC z 범위가 달라 잘못된 기본값을 무심코 사용하는 위험이 있으며, 단일 옵션으로 중복 팩토리 이름을 피한다. 지원 범위는 다음과 같다.

| depthRange | near NDC z | far NDC z | z clip inequality |
| --- | --- | --- | --- |
| negativeOneToOne | −1 | +1 | −w_c ≤ z_c ≤ w_c |
| zeroToOne | 0 | +1 | 0 ≤ z_c ≤ w_c |

[x,y] NDC 범위는 둘 다 [−1,+1], +X 오른쪽, +Y 위쪽. near→far 값이 증가하는 일반 depth 정책만 정의한다. 이 선택은 viewport/window depth 범위 또는 depth buffer 비교, Y 뒤집기, 행 우선→GPU 업로드까지 자동으로 결정하지 않는다. 예를 들어 OpenGL ES의 clip volume은 −w_c≤z_c≤w_c이고 WebGPU의 NDC z는 [0,1]이다([OpenGL ES 2.0, §2.12–2.13](https://registry.khronos.org/OpenGL/specs/es/2.0/es_full_spec_2.0.pdf), [WebGPU §3.3](https://www.w3.org/TR/webgpu/#coordinate-systems)). 두 형식을 모두 지원하되 특정 엔진/GPU에서의 실행은 별도 검증이 필요하다.

런타임에서 depthRange가 누락/지원 외 값이면 두 수치안 모두 RangeError. 문자열 강제 변환·별칭·대소문자 보정 없음. 기존 Mat/Vec/Quat 및 transformPoint/multiplyVector/mul/invert의 규칙을 바꾸지 않는다.

## 3. 수학적 계약

행 우선 저장, 열벡터 Mv, view +X 오른쪽/+Y 위/−Z forward. 동차 view 점 (x,y,z,1)은 P·v로 clip 좌표가 되고, NDC = (x_c/w_c,y_c/w_c,z_c/w_c)이다. a는 near NDC z(−1 또는 0), b=1, c=b−a(2 또는 1), n=near, f=far.

### 3.1 Perspective

0<fovYRadians<π, aspect>0, 0<n<f의 유한 camera frustum. d=−z(카메라 전방 거리), q=cot(fovYRadians/2), H(d)=d·tan(fovYRadians/2), W(d)=aspect·H(d). view에서 z=−d인 점의 경계 ±W(d), ±H(d)가 NDC x/y ±1로 간다.

~~~text
sx = q/aspect, sy = q
A = −1 − c*n/(f−n)
B = −c*n*f/(f−n)

P = [ sx  0   0   0
      0   sy  0   0
      0   0   A   B
      0   0  −1   0 ]

clip(x,y,−d,1) = (sx*x, sy*y, −A*d+B, d)
NDC depth = −A+B/d = a + c * (f/(f−n))*(1−n/d)
~~~

A와 B는 near/far에서 각각 a,1이 되도록 두 식 −A+B/n=a, −A+B/f=1을 풀어 얻는다. NO(negativeOneToOne): A=−(f+n)/(f−n), B=−2fn/(f−n). ZO(zeroToOne): A=−f/(f−n), B=−fn/(f−n). 원근에서 clip w=d로, 마지막 행 [0,0,−1,0] 고정. 깊이는 d의 역수에 대한 선형 관계이며 d∈[n,f]에서 증가한다. 수평/수직 비대칭 원근 투영은 지원하지 않는다.

손 계산: fovY=π/2, aspect=2, n=1, f=3 → sx≈0.5, sy≈1, (A,B)=(−2,−3) 또는 (−1.5,−1.5). view (2,1,−1)은 near의 (+1,+1,a), (−6,−3,−3)은 far의 (−1,−1,1). d=2 중앙축의 z NDC=0.5 또는 0.75. 위 수치는 실수 수학 기준이며 tan 반올림 등을 감안한다.

### 3.2 Orthographic

left<right, bottom<top, n<f. x/y 경계는 view 좌표이며, 두 깊이 평면의 view z는 −n과 −f다. 원근과 달리 w=1이므로 **signed near/far를 허용**한다(예: n=−2, f=3이면 카메라 뒤의 z=+2도 포함, n=0도 허용). 순서를 뒤집거나 동일 경계로 만드는 것은 A안에서 거부하며 반전은 별도 변환으로 명시한다.

~~~text
sx = 2/(right−left),       tx = −(right+left)/(right−left)
sy = 2/(top−bottom),       ty = −(top+bottom)/(top−bottom)
sz = −c/(far−near),        tz = a − c*near/(far−near)
O = [ sx  0   0   tx
      0   sy  0   ty
      0   0   sz  tz
      0   0   0   1 ]
~~~

NO에서 tz=−(f+n)/(f−n), ZO에서 tz=−n/(f−n). x/y 각 축의 lower/upper는 −1/+1, view z=−n과 −f는 각각 a/+1. 크기는 거리에 따라 줄지 않으며 z NDC는 d=−z에 선형이다. 마지막 행 [0,0,0,1] 고정.

손 계산: l=−2,r=6,b=−3,t=1,n=1,f=5 → sx=0.25, tx=−0.5, sy=0.5, ty=0.5. NO(sz,tz)=(−0.5,−1.5), ZO=(−0.25,−0.25). (−2,−3,−1)→(−1,−1,a), (6,1,−5)→(+1,+1,1), (2,−1,−3)→(0,0,0 또는 0.5). signed 예: n=−2,f=2, d=0은 NO 0, ZO 0.5.

### 3.3 기존 변환과 합성

~~~ts
const view = Mat4.lookAt(eye, target, up);
const projection = Mat4.perspective(Math.PI / 3, 16 / 9, 0.1, 100, "negativeOneToOne");
const viewProjection = Mat4.mul(projection, view); // P·V
const ndc = viewProjection.transformPoint(worldPoint); // 동차 나눗셈 포함
// projection.multiplyVector(new Vec4(x, y, z, 1))은 raw clip 좌표 (나눗셈 없음)
~~~

기존 multiplyVector, mul, transformPoint만으로 사용 가능하며 별도 project API는 추가하지 않는다. NDC 밖의 점이나 카메라 뒤의 점도 단순 산술 결과로 반환될 수 있다. perspective transformDirection은 기존 선형 블록만 적용하는 메서드이며, 투영 방향을 기하학적으로 변환하는 것으로 해석하지 않는다. w=0 등의 IEEE 동작/NaN/Infinity, clipping 여부 판단, inverse의 기존 02C 잔차 검사는 변경하지 않는다. GPU column-major 변환·픽셀 좌표·depth testing은 소비자 책임.

## 4. 수치 정책 — A/B 중 소유자가 선택

### A — 유효 projection 생성, 범위 확인 및 안정식 (권장)

1. 모든 수치 입력 유한. 원근은 0<fovYRadians<Math.PI, aspect>0, 0<near<far. 직교는 left<right, bottom<top, near<far(부호 제한 없음). 위배 시 RangeError. −0은 비교식에 따름, 새 epsilon·allowInfinity·자동 clamp·자동 정렬·fallback identity 없음.
2. 유효 범위여도 계산한 필수 계수가 비유한이거나 0으로 소실되면 RangeError. 원근의 필수 비영 계수는 sx,sy,A,B, 직교의 sx,sy,sz. 평행 이동 계수 tx,ty,tz의 0은 유효(비유한만 거부). 기대 부호는 sx,sy>0 및 A,B,sz<0. 성공한 행렬의 모든 항은 유한하고 지정된 상수 항은 정확하다. 저장된 행렬의 실수적 비특이성을 확보하되 Float64 역행렬 성공, 모든 점의 유한 NDC 결과, GPU float32 표현 및 극단 조건의 균일한 정확성을 보장하지 않는다.
3. **Perspective 계산:** sy=1/Math.tan(fovYRadians/2), sx=sy/aspect. Δ=f−n(양수, n>0이므로 finite). qf=f/Δ. NO A=−(1+2*(n/Δ)), ZO A=−qf. B=−((n*qf)*c). n*f, 2*n, f+n을 먼저 계산하지 않는다. fov 반분/탄젠트/역수, aspect 나눗셈에서 필수 계수가 범위를 벗어나면 앞 조건에 따라 거부한다. 예: n=1e150,f=1e200에서 n*f는 overflow하지만 B는 유한. fovY=MIN_VALUE 등 sy overflow 및 매우 큰 aspect로 sx=0이면 RangeError. f=Infinity는 지원하지 않는다.
4. **Orthographic 계산:** 각 축의 lo<hi에 대해 Δ=hi−lo, x/y와 NO 깊이에서 c=2, ZO 깊이에서 c=1. 양의 scale magnitude 및 offset을 다음 순서로 계산한다. z 행의 scale만 부호를 바꾼다.
   - Δ가 유한: scale=c/Δ. x/y 및 NO 깊이 offset=−(hi+lo)/Δ. 합만 비유한이면 offset=−(hi*0.5+lo*0.5)/(Δ*0.5). ZO offset=−lo/Δ(합 계산 없음).
   - Δ가 overflow: h=hi*0.5−lo*0.5, scale=(c*0.5)/h. x/y와 NO 깊이 offset=−(hi*0.5+lo*0.5)/h, ZO offset=−(lo*0.5)/h.
   - 최종 계수 확인 후 생성. −MAX..+MAX에서 폭을 직접 계산하면 Infinity라도 scale은 표현 가능한 subnormal 비영 값이다. large common same-sign bounds의 sum overflow도 offset fallback으로 처리. 직접 Δ를 우선해 반분 시 좁은 간격이 소실되는 것을 피한다. 직접 나눗셈을 사용해 역수 선계산으로 범위를 잃지 않는다.
5. 극단적으로 가까운 평면/큰 공통 좌표에서는 서로 다른 경계도 NDC에서 반올림·상쇄로 정확히 구분되지 않을 수 있다. near/far 비가 지나치게 커질 때 A가 −1로 반올림될 수 있고, subnormal 값과 경계 계산에도 정밀도 제한이 있다. A안은 표현 가능한 필수 계수와 finite 출력의 계약이지 조건수·endpoint residual 등의 추가 검사를 의미하지 않는다. 모든 수학적으로 표현 가능한 결과를 수용한다는 보장이나 정확 반올림 보장 없음. 명시적 epsilon/추가 범위 제한은 도입하지 않는다.

### B — 일반 IEEE 산술 (대안)

depthRange 값 검증만 유지하고 수치 범위/유한성/0 소실을 별도 검사하지 않는다. §3의 일반 직접식(예: −2fn/(f−n), −(hi+lo)/(hi−lo))을 적용하고 NaN/Infinity/특이 행렬 발생을 허용한다. 03A의 단순 팩토리에 더 가까우나 잘못된 투영 조건과 유효한 극단 조건에서 모두 고장 난 카메라를 만들 수 있고 오류 원인이 늦게 드러난다. 무한 far나 역순 near/far의 특별한 기하학적 의미를 지원한다는 뜻은 아니다. A안을 권장한다(04A처럼 유효 투영 생성이 목적). 기존 transformPoint 등에는 어느 안도 소급 적용하지 않는다.

## 5. 범위 및 수용 기준

- Mat4 두 정적 팩토리와 필요한 소수의 파일 내부 고정 스칼라/튜플 helper만 구현한다. 일반 행렬 곱/역행렬·임시 Vec/Mat·새 모듈/공개 타입·런타임 의존성·공유 가변 상태를 추가하지 않는다. 공통 depth 검증·직교 구간 처리처럼 실제 중복이 있는 경우만 작은 helper로 공유한다.
- 기존 메서드/타입/exports/버전·라이선스·배포 불변. 04C/03D/기타 기능 구현 금지.

A안 승인 시 기준:

1. 공개 API 두 개 정확한 서명, 필수 literal depthRange 타입(누락, 숫자, 미지원 문자열, 불필요한 인자, instance 및 Mat2/Mat3 형태는 타입 오류), deep/barrel 및 구조 확인, 매번 독립 Mat4. 런타임 invalid depthRange RangeError.
2. 두 range별 §3 손 계산, row-major 행/열 및 마지막 행, clip raw `multiplyVector`와 `transformPoint` NDC 차이. perspective에서 near/far 모서리·중앙점·중간 d의 비선형 깊이, aspect/fov 변화, 거리가 두 배인 점의 투영 반크기, z=0 및 뒤/밖의 점의 기존 동차 나눗셈 동작. orthographic 비대칭 bounds, signed/zero near 및 signed far(예: n=−5,f=−1), linear depth, 같은 x/y의 거리에 독립적인 투영, x/y/z 중앙.
3. P·V(04A) 및 P·V·M(03C) 순서 검증. 단순 비축 카메라에 대한 수학적 기대값과 비교. 일반 well-conditioned projection에 P·P^{-1}≈I는 보조 확인(일반 역행렬은 02C 계약에 따름).
4. A안 실패: 수치 인자 각각 NaN/±Infinity, 0/-0 및 음수 aspect, 0/음수/π 이상 FOV, near≤0(원근만), near≥far, 좌우/상하 동등·역순(직교), 비유한 필수 계수/0 소실. 아주 작은 양의 FOV(MIN_VALUE), aspect=MIN_VALUE와 sx=0으로 소실되는 aspect=MAX_VALUE/fovY=π 바로 아래의 표본, n=MAX/2,f=MAX(NO depth B overflow, ZO finite), 폭 MIN_VALUE(orthographic scale overflow). 오류 문구 자체는 공개 계약으로 고정하지 않는다.
5. A안 성공 극단: perspective near=MIN_VALUE/far=1, n=1e150,f=1e200(곱 overflow 방지), n=1e−300,f=1e−200(곱 underflow 방지), n=MAX/2,f=MAX에서 f+n overflow지만 계수 표현 가능한 ZO, 큰/작은 aspect의 표현 가능한 필수 계수. 직교 각 축/깊이의 −MAX..+MAX(폭 overflow, subnormal scale 비영), 같은 부호 ±0.6MAX..±0.9MAX(합 overflow), 큰 공통 위치와 작은 실재 간격, tiny finite 폭에서 scale 유한한 경우. 모든 상수/필수 부호 및 finite 확인, 독립 스케일 참조로 계수 비교; 조건이 나쁜 경계에 대한 정확한 NDC 약속은 하지 않는다.
6. 별도 고정 시드 수백 입력, 두 depthRange. perspective 참조는 cross-section H(d),W(d)에서 x/W(d), y/H(d), reciprocal-depth interpolation(near/far 기준)으로 직접 NDC 계산하고 orthographic은 각 독립 interval의 선형 보간. 일반 입력 절대+상대 1e−12 수준 또는 조건수에 맞는 명시적 오차. 참조는 신규 팩토리나 동일 계수 구현을 호출하지 않는다. 극단은 안정적으로 스케일된 별도 참조·유한성·비영 checks 및 손 계산. 표현 가능한 경계/정확 IEEE sign/상수 검증.
7. 결함 변형(검출 후 원복): aspect 곱/나눗셈 반전, half FOV 누락, z sign, w 마지막 행·depth B 또는 translation 위치, near/far/depthRange 혼동, ortho off-center offset·signed near 거부, 역순 허용, validation 및 finite/0 check 제거, 안전한 직접 나눗셈/overflow·underflow 처리 삭제. 메시지 차이만으로 같은 공개 동작을 내는 등가 변형은 그 사실을 따로 기록하며 미검출 실제 결함과 구분한다.
8. 신규 테스트를 npm test 및 verify 양쪽에 등록; README 예제 실제 설치 tarball, 소비자 NodeNext/Bundler 타입, deep/barrel import, 기존 모듈 초기화 및 dist JS/선언 재현성. 제품 최초 커밋·Draft PR 생성 후 npm ci, npm run typecheck, npm test, npm run verify, npm run test:known 및 Node.js 22/24 CI. 제품/테스트/문서 커밋 분리. README/CONTRACTS/CURRENT/HANDOFF/ROADMAP/설계 결과 갱신 및 projection 미제공 문구 정합성. DEVELOPMENT §7 보고 후 조율자 독립 검증·사용자 병합 대기. 04C 선행 금지.

B안 선택 시 수용 기준의 수치 항목을 해당 계약에 맞게 승인 기록에서 확정한 뒤 구현한다.

## 6. 소유자 승인 대기

- Mat4.perspective / Mat4.orthographic 이름·서명, 필수 depthRange에 두 literal 값만 허용하는 방식(기본값 없음), 오른손 −Z forward 및 near→far 증가 깊이 규약.
- 원근 near>0, 직교 signed near/far 허용, ordered bounds 및 §4 A/B 중 선택. A안 권장.
- 기존 API·GPU 세부 규약·무한 far/reverse-Z는 승인 범위 밖이다.
