# vecs-ts 개발 인수인계

## 현재 상태 (03D 보류 유지, 04A 완료, 04B 설계·소유자 승인 대기)

**RECOVERY 단계(00–05)는 종료됐다.** 프로젝트는 EXPANSION 단계에 있다. 이 문서의 아래 "복구 기록"은 역사적 맥락이며 현재 작업 지시가 아니다.

| 항목 | 값 |
| --- | --- |
| 기준 | `main` 23d198d(04A 구현 PR #32 병합, main CI Node.js 22/24 성공). 03D 보류 유지, 04B 설계·소유자 승인 대기 |
| 공개 클래스 | 10개(`Vec2/3/4`, `IntVec2/3/4`, `Quat`, `Mat2/3/4`). `Mat4`는 EXPANSION-02A에서 추가([설계](design/EXPANSION-02A.md)) |
| 테스트 | 정상 회귀 `npm test`, 결함 검증기 테스트(`tests/known-defect-verifier.test.mjs`). 개수는 CI 결과 참고 |
| 등록 결함 | 최초 9건 모두 해결(VEC-008은 EXPANSION-01A에서 해결). 등록부는 비어 있음 |
| 런타임 의존성 | 없음. 개발 의존성은 TypeScript 5.8.3 |
| 버전 / 라이선스 | 1.6.0 유지. ISC(package.json) 대 MIT(README) 충돌은 미결. 실제 배포 보류 |

어디를 볼 것인가:

- 필수 규칙: [AGENTS.md](../AGENTS.md)
- 개발 정책(API·수학 규약·호환성·개발 사이클·PR 보고): [DEVELOPMENT.md](DEVELOPMENT.md)
- 남은 문제와 분류: [ISSUES.md](ISSUES.md). 실행 가능한 등록부는 [scripts/known-defects.mjs](../scripts/known-defects.mjs)
- 현재 상태와 단계별 기록: [CURRENT.md](CURRENT.md), 로드맵: [ROADMAP.md](ROADMAP.md)
- 소비자 계약: [CONTRACTS.md](CONTRACTS.md)
- 이번 정책의 근거와 VEC-008 선택지 비교: [EXPANSION-00 설계](design/EXPANSION-00.md)

EXPANSION-02A(`Mat4`)와 EXPANSION-02B 설계는 각각 PR #18과 PR #19로 `main`에 병합됐다. `Mat4.invert`는 정확한 영 피벗과 소거 후 두 방향 잔차 `≤ 1e-6` 검증으로 잘못된 성공 반환을 방지하지만, 정확한 특이성 판정은 보장하지 않는다(ISS-17 부분 완화). [EXPANSION-02B 설계](design/EXPANSION-02B.md)의 02B1(`multiplyVector`)은 PR #21로 병합됐다. 02B2(`transformPoint`, `transformDirection`)도 PR #22로 병합됐고 main CI가 성공했다. [EXPANSION-02C](design/EXPANSION-02C.md)(설계 PR #23 병합)는 구현 PR #24에서 ISS-18과 ISS-11의 재현 범위, F1(`Mat3` 역행렬 두 경로의 차이)을 해결했다. `Mat2`/`Mat3`의 `invert`/`inversed`는 `Mat4`와 같은 부분 피벗 Gauss–Jordan·유한성·양방향 잔차 정책과 하나의 내부 계산을 쓴다(소유자 A안, 2026-12-17 승인). 호환성 변경(비유한 입력 `RangeError`, 반올림 비트, signed zero, determinant/adjugate 비의존, 일부 가역 입력 거부 가능)은 [MIGRATION](MIGRATION.md)에 있다. 이전 계약을 고정하던 `matrix-contracts`/`performance-contracts` assertion은 승인 범위에서만 교체했다. `Mat2.invert`/`inversed`는 2×2 전개형으로 구현했으며 기준 main보다는 측정에서 느리다([설계 §6, §7](design/EXPANSION-02C.md)). 조율자 CONDITIONAL 검증의 테스트 보완은 같은 PR에서 반영했다. 독립 재검증 PASS 후 PR #24가 병합됐다. [EXPANSION-03A](design/EXPANSION-03A.md)(설계 PR #25 병합)는 PR #26에서 정적 팩토리 13개(`Mat2` 2, `Mat3` 6, `Mat4` 5: 이동·스케일·X/Y/Z축 회전)를 구현했다. `Mat3`의 2D 동차(`fromTranslation2D`, `fromScale2D`)와 3D 선형(`fromScale3D`, `fromRotationX/Y/Z`)을 이름으로 구분하며, 소유자가 2026-12-19 승인한 A안(일반 IEEE 산술, 새 검증·epsilon·예외 없음)을 따른다. 독립 검증 PASS(관련 168/168 직접 실행, 2,000 입력·40,000 벡터 결과 독립 비교 불일치 0) 후 PR #26 병합(main `ea534a7`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50450693034)). [EXPANSION-03B 설계](design/EXPANSION-03B.md)(소유자가 2026-12-19 KST에 6개 API 이름·서명 및 A안 승인, 설계 PR #27 병합)에 따라 `Mat3`/`Mat4`의 `fromAxisAngle`/`fromEuler`/`fromQuat`을 PR #28에서 구현했다. 독립 검증 PASS(관련 회귀 211/211 직접 실행, 4,000 입력 및 극단 표본·100,030 벡터 비교 불일치 0), CONTRACTS 문서 보완(03B-F5) 후 재검증 PASS 및 PR #28 병합(main `379a686`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50453003559)). 유한 비영 축·쿼터니언은 크기와 무관하게 순수 회전으로 변환하고 영·비유한 입력은 `RangeError`, 각도는 일반 IEEE 산술이다(내부 모듈 `src/rotation-matrix.ts`, 공개 barrel 미노출). 03B 당시 회전 추출·분해, `lookAt`, 투영, `transformNormal`은 구현하지 않았다. [EXPANSION-03C 설계](design/EXPANSION-03C.md)는 PR #29로 병합됐고 구현 PR #30이 `Mat3.fromTRS2D`/`Mat4.fromTRS`를 추가한다(호환 추가, 직접식 T·R·S, 03A/03B 수치 정책을 구성요소별로 재사용). 설계는 소유자가 2026-12-19 KST에 2D/3D TRS 팩토리 2개 이름·서명 및 구성요소별 A안(03A의 t/s/2D angle IEEE, 03B의 q 검증·정규화, 직접식 계산)을 승인했다. 독립 검증 PASS(관련 회귀 233/233 직접 실행, 4,000 입력·62,000 벡터/성분 묶음 비교 불일치 0, 1,461 IEEE exact 행렬 비교 통과) 후 PR #30 병합(main `7bae3bb`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50454809085)). 소유자가 2026-12-19 KST에 03D(회전 추출/TRS 분해) 보류(폐기 아님)와 [04A 설계](design/EXPANSION-04A.md)의 `Mat4.lookAt` 단일 view 팩토리·오른손 world→view/−Z forward 규약·A안(단위 up과 뒤쪽 축 외적 길이 L ≤ 1e−8 거부)을 승인했다. 설계 PR #31은 병합됐고(main `0f276c5`, CI 성공) 구현 PR #32가 `Mat4.lookAt(eye, target, up)`(오른손 world → view, −Z forward, A안: 외적 길이 ≤ 1e−8 거부, 오버플로 fallback, 호환 추가)을 추가한다. 새 테스트 19건으로 정상 회귀 771건이며 독립 Gram–Schmidt 비교와 주입 변형 19건 검출을 구현자가 직접 실행했다. 독립 검증 PASS(관련 회귀 252/252 직접 실행, 일반·극단 6,054개 입력 및 근특이 5,000건·독립 수치 assertion 277,188개 불일치 0) 후 PR #32 병합(main `23d198d`, [Node.js 22/24 main CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50457284592)). 회전 추출·분해(03D 보류), 투영, `transformNormal`은 아직 구현하지 않았다. 다음은 [04B 설계](design/EXPANSION-04B.md) `Mat4.perspective`/`Mat4.orthographic`(오른손 −Z forward, 명시적 두 NDC depth range, 수치 A안 권장)이며 소유자 승인 대기. 승인·설계 PR 병합·main CI 성공 전 제품 구현하지 않는다.

기본 개발 사이클은 기능 설계 → 구현 및 Draft PR → PR의 결함 보고 → 독립 검증 → 결함 수정(신규 결함은 같은 PR, 기존 별개 결함은 병합 직후 별도 PR) → 다음 기능이다. 마지막에 결함을 일괄 수정하지 않는다. 버전 변경, 라이선스 결정, npm 배포, 호환성 파괴, 새 수치 정책은 소유자 결정이다.

금지 사항은 유지한다: 대규모 재작성, 근거 없는 성능 주장, 자동 npm publish, 자동 merge, 토큰/인증정보 커밋, 테스트 삭제로 실패 은폐. 개발 버전 변경과 공개 API 호환성 변경은 사용자와 합의한다.

---

# 복구 기록 (역사, RECOVERY-00~05 종료)

> 아래는 복구 시작 시점(1.6.0 복구 직후)의 인수인계 원문이다. 우선 수정 후보 중 VEC-008을 제외한 항목은 RECOVERY-02A~05에서 처리됐으며 현재 상태는 위 표와 [CURRENT.md](CURRENT.md)를 따른다. 켤레와 역원, 정수·파싱·인덱스·노름 정책은 [ISSUES.md](ISSUES.md)로 이어진다.

## 복구 기준
- 원본: https://www.npmjs.com/package/vecs-ts (1.6.0 배포 tarball)
- Minecraft Bedrock Edition 스크립트에서 사용하기 위해 개발한 TypeScript 선형대수 라이브러리. Vec2/3/4, IntVec2/3/4, Quat, Mat2/3 제공. ESM, 런타임 의존성 없음.
- GLSL 스타일의 벡터 연산, swizzle, 체이닝, 구조적 VecLike 입력, 가변/비가변 API, Float64Array/Int32Array라는 정체성을 유지한다.
- 초기 복구에서는 src, dist, README, tsconfig 원본을 보존하고 개발 명령, 테스트, 인수인계만 추가했다. 과거 git 이력과 배포되지 않은 파일은 복구하지 못했다. npm 계정이나 배포 권한은 이 저장소 작업과 분리한다.
- package.json은 개발 명령과 TypeScript 5.8.3 개발 의존성만 추가했다. 기존 버전, 라이선스, entry point는 유지했다. README의 MIT와 package.json의 ISC가 충돌하므로 소유자가 선택하기 전 임의로 변경하지 않는다.

## 첫 세션: RECOVERY-01
1. 현재 git HEAD와 파일 구성 확인. `npm install` 후 lockfile 생성, `npm run typecheck`, `npm test`, `npm run test:known` 실행. 원본 dist와 재빌드 결과의 차이 확인(특히 선언 파일).
2. 6개 기본 테스트 및 9개 결함 재현 테스트의 결과를 보고하고, 알려진 실패를 감추지 않는다. 현재는 예비 검증이며 전 API를 다룬 것이 아니다.
3. Node ESM 및 NodeNext 타입 해석 검증, CI 구성 설계, 회귀 테스트 체계 제안. Mat3의 확장자 없는 타입 import 확인. 현재 단계에서는 수학 코드나 API를 수정하지 않는다.
4. 문서 및 필요한 개발 환경 변경을 별도 브랜치/PR로 정리. 사용자의 검토 후 후속 수정 진행.

## 우선 수정 후보 (실행 및 독립 계산으로 재검증)
- Vec4.w getter/setter, IntVec4.w getter 인덱스 참조 오류.
- Vec3 정적 slerp에서 theta에 t가 중복 적용됨. 양 끝점, 평행/반평행/영벡터 정책 검토.
- Vec3/IntVec3.rotateY와 quaternion/Euler 방향 불일치. 오른손/왼손 좌표계와 Bedrock 규약의 관계 문서화 후 수정.
- Quat.rotationTo의 스칼라부 및 단위화, 반평행 축 선택 오류. 비단위 및 영벡터 정책 검토.
- Quat.conjugate가 역원을 계산하고 conjugated는 켤레를 반환함. 호환성 및 semver 검토.
- swizzle 자기 참조 시 읽기/쓰기 순서 문제.
- 정수 벡터 normalize/div/rotate의 floor 및 overflow 정책, Vec3/4.angleTo 반환 타입, norm1/normInf/norm의 수학적 정의, 파싱과 인덱스 범위 처리 등은 별도 검증과 API 설계가 필요하다.

## 후속 방향
- RECOVERY-02: 명백한 접근자 및 수치 오류부터 작은 PR로 수정, 해당 결함 테스트를 기본 회귀 테스트로 편입.
- RECOVERY-03: 회전/보간/정수/행렬 의미와 경계 조건 명세, 속성 기반 테스트(고정 시드, 독립 참조 공식, 절대/상대 오차) 구축.
- RECOVERY-04: 실제 타입과 내부 저장소를 일치시키고, 불필요한 cast/fill, barrel 순환 의존성, 반복된 Mat3.adjugate 계산 등 개선. 최적화는 측정 전후 비교로 검증. Bedrock에서의 성능은 Node 벤치마크로 단정하지 않는다.
- RECOVERY-05: package exports, 빌드 및 패키징 검증, 문서, 라이선스, CI 안정화. 기존 npm 사용자를 고려한 호환성 및 배포 계획 수립.
- 그 이후: Mat4, 좌표 변환, 기하학 모듈은 정확성 및 안정성 확보 후 별도 설계. 범용 엔진으로 확장하지 않는다.

## 금지 사항
대규모 재작성, 근거 없는 성능 주장, 자동 npm publish, 자동 merge, 토큰/인증정보 커밋, 테스트 삭제로 실패 은폐. 개발 버전 변경과 공개 API 호환성 변경은 사용자와 합의한다.
