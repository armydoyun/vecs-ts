# RECOVERY-05 패키징, 빌드 재현성 및 배포 준비

기준은 RECOVERY-04B가 병합된 `main`의 `db153d398dc783e5d630bfc17169c1611f72fbc2`다. 제품의 런타임 연산 코드, 공개 타입 시그니처, 버전(1.6.0), 라이선스 메타데이터는 바꾸지 않았다. npm 배포, 태그, GitHub Release는 수행하지 않았다.

## 기존 패키징 문제

| 문제 | 확인 방법 | 결과 |
| --- | --- | --- |
| 일곱 클래스(`Vec2/3/4`, `IntVec2/3/4`, `Quat`)의 `Symbol.iterator` 선언이 재빌드마다 `Generator<number, void, undefined>`에서 `Generator<number, void, unknown>`으로 바뀌었다. | 기준 HEAD에서 `npm run build` 후 `git status` | 실행으로 확인(선언 7개 변경) |
| `package.json`에 `files`가 없어 tarball에 `tests/`, `benchmarks/`(원시 측정 JSON 포함), `scripts/`, `.github/`, `AGENTS.md`, `docs/`가 들어갔다. | `npm pack --dry-run --json` | 실행으로 확인 |
| 소비자 검증이 저장소 symlink 위에서만 이루어져 tarball에서 파일이 빠져도 알 수 없었다. | `scripts/verify.mjs` 검토 | 코드 검사 |
| README의 라이선스 배지 링크가 `[YourUsername]/[YourRepo]` 자리표시자였고, 예제 출력 주석(`(5, 7, 9)`)이 실제 출력(`(5.00, 7.00, 9.00)`)과 달랐다. | 설치한 패키지에서 예제 실행 | 실행으로 확인 |

## 선언 파일 재현성

원인은 `*[Symbol.iterator]()`의 반환 타입이 추론에 맡겨져 있던 것이다. 일곱 소스에 기존 공개 반환 타입 `Generator<number, void, undefined>`를 명시하는 한 줄씩의 변경으로 해결했다(`unknown`으로 선언을 바꾸지 않았다). `Mat2`/`Mat3`의 기존 iterator와 행·열 generator 시그니처는 건드리지 않았다. 변경 후 TypeScript 5.8.3 빌드는 추적 중인 `dist/` 전체와 바이트 단위로 일치하며(JavaScript 포함 변경 없음) 선언은 1.6.0 배포본과 같은 형태다.

`scripts/verify.mjs`는 임시 디렉터리에 빌드한 뒤 `dist/`의 파일 목록, JavaScript, `.d.ts`의 내용을 모두 비교한다. CI는 `npm test`와 `npm run test:known` 실행 후 `git diff --exit-code -- dist`와 깨끗한 작업 트리를 확인한다. 이전에 필요했던 "선언 불일치를 수동 복원"하는 절차는 사라졌고 관련 문서를 갱신했다.

## 배포 파일 구성

`package.json`에 `files: ["dist", "src", "tsconfig.json", "README.md", "docs/CONTRACTS.md"]`를 추가했다(`package.json`은 npm이 항상 포함한다). 라이선스 파일이 추가되면 npm이 자동으로 포함한다. 벤치마크 원시 자료는 Git에서 삭제하지 않았고 tarball에서만 제외된다.

| 구성 | 파일 수 | tarball 크기 | 압축 해제 크기 |
| --- | ---: | ---: | ---: |
| npm 1.6.0 (`npm pack vecs-ts@1.6.0`) | 36 | 55,608 B | 506,993 B |
| 기준 HEAD (`files` 없음) | 86 | 333,773 B | 1,345,712 B |
| 이번 변경 | 40 | 66,119 B | 532,860 B |

기준 HEAD 대비 tarball 크기는 80.2%, 압축 해제 크기는 60.4% 줄었다. 1.6.0 대비로는 파일 4개(`dist/rotation-priority.{js,d.ts}`, `src/rotation-priority.ts`, `docs/CONTRACTS.md`)가 늘었고 tarball이 약 10.5 KB 커졌다. 1.6.0 tarball의 `README.md`, `package.json`, `tsconfig.json`, `dist/`(22개), `src/`(11개) 목록은 모두 보존되었다. 이 크기와 목록은 `npm pack`으로 실제 측정했다.

README와 `docs/CONTRACTS.md`의 상대 링크는 tarball 안에서 모두 해석된다. 배포하지 않는 설계 문서(`docs/design/*`)는 GitHub 링크로 연결했고, 검증 스크립트가 패키지된 문서의 깨진 상대 링크를 실패로 처리한다.

## 공개 경로 호환성

- `type: module`, `main: dist/vec.js`, `types: dist/vec.d.ts`를 유지한다. `exports`는 추가하지 않았다(`inspectManifest`가 추가를 실패로 처리). 기존 deep import는 그대로 동작한다. `exports` 도입은 deep import를 막는 변경이므로 별도 API 정책 후보로만 기록한다.
- 1.6.0의 `dist/vec.js`가 직접 정의하던 `RotationPriority`는 RECOVERY-04A 이후 `dist/rotation-priority.js`에 있고 `dist/vec.js`가 다시 내보낸다. 두 경로는 같은 객체이며 숫자 값과 양방향 매핑이 그대로다(설치 검증에서 확인). `dist/rotation-priority.js`는 1.6.0에 없던 새 deep import 경로이며 추가이므로 호환성을 깨지 않는다.
- 공개 클래스 아홉 개, 튜플 타입, `VecLike` 계열 구조 타입은 변경이 없다.
- 새 CommonJS 빌드, dual package, 번들링 체계는 도입하지 않았다.

## 실제 설치 검증

`npm run verify`가 다음을 순서대로 수행하고 성공·실패와 무관하게 임시 디렉터리를 `finally`에서 삭제한다.

1. 임시 디렉터리에 빌드하여 추적 `dist/`의 JavaScript·선언 일치 확인.
2. 기존 검증 유지: 임시 빌드와 추적 `dist/`에 대한 symlink 소비자(Node ESM, NodeNext 타입), 정상 회귀 테스트, 알려진 결함 검증기.
3. `npm pack`으로 실제 tarball 생성. 파일 목록이 필수 파일(전체 `dist/`, `src/*.ts`, `README.md`, `tsconfig.json`, `package.json`, `docs/CONTRACTS.md`)을 모두 포함하고 허용 목록 밖의 파일(특히 `tests/`, `benchmarks/`, `scripts/`, `.github/`, `AGENTS.md`)이 없는지 검사. 상대 링크와 매니페스트 정책(`exports` 금지, 런타임 의존성 금지, 진입점) 검사.
4. 별도 빈 프로젝트(`type: module`)에 `npm install --offline --ignore-scripts --no-package-lock <tarball>`로 설치. 실제 복사본이며 symlink가 아니고 다른 패키지가 설치되지 않았음을 확인. 설치 캐시도 임시 디렉터리를 사용한다.
5. 설치본에서 `tests/package-entry.mjs`(전체 공개 클래스 9개와 `RotationPriority`, `dist/vec.js`·`dist/mat.js`, 개별 클래스 deep import, 모듈 간 객체 동일성, 구조적 벡터 입력, 벡터 산술·쿼터니언 회전·행렬 연산), `tests/package-readme.mjs`(README 예제), 그리고 설치된 선언으로 `tests/package-consumer.mts`를 `--module NodeNext --strict`와 `--module ESNext --moduleResolution Bundler --strict`로 검사.

`tests/package-contract.test.mjs`(6개)가 검증기 자체를 시험한다: 필수 파일 누락, 개발 파일 포함, 목록 밖 파일, 깨진 링크, `exports`·의존성 추가를 각각 실패로 처리하는지 확인한다. Bundler 검사는 타입 해석만 확인하며 webpack·Vite 같은 실제 브라우저 번들러 실행은 검증하지 않는다. 설치 단계는 실행 중 레지스트리를 쓰지 않는다(`--offline`).

## 검증 결과

최종 결과는 PR의 실제 실행 기록을 기준으로 이 문서의 아래 표에 기록한다.

| 항목 | 결과 |
| --- | --- |
| `npm ci`, `npm run typecheck` | 통과 |
| `npm test` | 401개 통과(기존 정상 회귀 395개 + 검증기 시험 6개), 실패 0 |
| `npm run test:known` | 종료 코드 1, VEC-008 assertion 한 건 |
| `npm run verify` | 통과(알려진 결함 검증기 11개 포함) |
| 로컬 실행 환경 | Node.js v22.23.5, npm 10.9.9, TypeScript 5.8.3, Linux x64 |
| Node.js 22/24 CI | PR HEAD 실행 결과는 PR 체크에서 확인(아래 "CI" 참조) |

### CI

PR의 최신 HEAD에서 Node.js 22와 24 매트릭스의 결과를 확인한 뒤 PR 본문에 기록한다. 로컬에서는 Node.js 22만 실행했다. 이 문서는 CI 결과를 대신하지 않는다.

## 남은 소유자 결정

- **라이선스.** `package.json`은 ISC, 이전 README는 MIT, 저장소에 `LICENSE` 파일은 없다. README는 이 충돌을 미결로 표기하도록 바꿨고 임의의 라이선스를 선택하거나 파일을 만들지 않았다. 결정 후 `LICENSE`를 추가하면 `files` 변경 없이 tarball에 포함되며 검증기도 허용한다.
- **버전과 semver.** 1.6.0을 유지했다. 아래 권고는 소유자가 승인하기 전까지 결정이 아니다.

### 출시 전 호환성 검토 대상과 semver 권고

복구 중 수정된 동작은 1.6.0 소비자의 결과를 바꿀 수 있다.

| 변경 | 소비자 영향 |
| --- | --- |
| `Vec4`·`IntVec4` 접근자(`w`) 수정 | 잘못된 인덱스를 읽던 결과가 바뀐다. |
| 자기 참조 Swizzle 수정 | `v.wxyz = v` 류의 결과가 호출 시점 값 기준이 된다. |
| 4차원 `distanceSquared` 수정 | `w` 성분이 포함되어 값이 커질 수 있다. |
| `Vec3.slerp`, `IntVec3.slerp` 수정 | 보간 방향과 정수 양자화 결과가 바뀐다. |
| `Quat.rotationTo` 수정 | 크기와 무관한 단위 최단 회전, 반평행 축 선택이 바뀐다. |
| `Vec3`·`IntVec3`의 Y축 회전 방향 수정 | 회전 방향이 반대가 된다(호출 각도의 부호를 바꾸면 이전 결과). |
| 사영·반사의 피연산자 읽기 순서 | getter에 부수 효과가 있는 피연산자의 결과가 바뀐다. |
| `Mat3.invert`의 상속 getter 호출 횟수 변경 | 서브클래스의 getter를 오버라이드한 소비자의 호출 횟수가 바뀐다. |

수학적으로 틀린 결과를 바로잡은 수정이라 해도 기존 값에 의존한 소비자에게는 동작 변경이다. 특히 Y축 회전 방향과 `Quat.rotationTo`는 눈에 띄는 변화이므로 **권고: 마이너 이상(1.7.0)으로 변경 내역과 호환성 안내를 함께 게시하고, 소비자 영향을 중요하게 보면 2.0.0도 검토**한다. 이 권고는 결정이 아니며 버전은 변경하지 않았다.

## 남은 공개 API 개편 후보 (이번 단계에서 수정하지 않음)

VEC-008은 결함 등록부에 남겨 두었다.

- `Quat.conjugate()`의 역원 동작과 켤레 API 구분(VEC-008)
- `Vec3/4.angleTo` 반환 타입
- 벡터 비교 정책 차이
- 행렬 `norm`, `norm1`, `normInf`의 의미
- 행렬 인덱스 검증
- 정수 벡터 정규화 및 기타 의미 정책
- 극단적인 수치 입력의 안정성
- `exports` 도입 여부(기존 deep import를 막는 변경이므로 별도 API 정책 후보)

## 알려진 수치·API 한계

README와 `docs/CONTRACTS.md`에 소비자용으로 정리했다. 극단적 크기·반평행 입력, NaN/Infinity, 특이 행렬의 `Error`, 비단위 쿼터니언 입력은 계약 밖이다. 성능 수치는 RECOVERY-04B의 단일 환경(Node.js v22.23.5, Linux x64, 4 vCPU) 측정이며 다른 환경이나 Minecraft Bedrock 엔진으로 일반화하지 않는다. Bedrock 호환성은 검증하지 않았다.

## 출시 전 점검 절차

실제 배포는 이 절차를 모두 마친 뒤 소유자의 명시적 승인으로만 수행한다. 이 저장소에는 자동 publish 워크플로가 없으며 npm 인증정보를 요구하거나 저장하지 않는다.

1. 소유자가 라이선스를 결정하고 `package.json`, README, `LICENSE`를 일치시킨다.
2. 소유자가 semver와 새 버전을 승인한다. 변경 내역과 호환성 안내(위 표)를 작성한다.
3. 작업 트리가 깨끗한지 확인한다(`git status`).
4. `npm ci`
5. `npm run typecheck`
6. `npm test` (정상 회귀 전체)
7. `npm run test:known` — 등록된 결함의 실패만 있어야 한다. 등록부가 비어 있으면(EXPANSION-01A 이후) 통과해야 한다. (RECOVERY-05 시점에는 VEC-008 한 건의 실패, 종료 코드 1)
8. `npm run verify` — JavaScript·선언 재현성, 알려진 결함 검증기, tarball 구성·크기, 설치 소비자 검증.
9. `npm pack --dry-run --json`으로 파일 목록과 크기를 직접 확인한다.
10. 병합 대상 커밋의 Node.js 22/24 CI가 모두 성공했는지 확인한다.
11. npm 계정과 패키지 배포 권한(2FA 포함)을 소유자가 확인한다.
12. 소유자가 최종 배포 승인을 명시적으로 내린다. 그 뒤에만 소유자가 직접 `npm publish`를 수행한다.

## RECOVERY 종료

RECOVERY-05가 병합되면 기술적인 복구 단계(RECOVERY-00~05)는 완료된다. 이것은 출시 승인이 아니다. 라이선스와 버전 결정, 호환성 안내, 배포 권한 확인은 소유자 몫으로 남는다. 다음 단계는 공개 API 발전과 기능 확장 설계(EXPANSION)이며 이번 단계에서는 구현을 시작하지 않았다.
