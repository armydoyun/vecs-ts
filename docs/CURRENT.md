# 현재 개발 상태

복구 기준은 npm에서 복구한 vecs-ts 1.6.0이다. RECOVERY-01은 개발용 잠금 파일, 검증 명령, Node.js 22/24 CI를 추가했으며 PR #1에서 병합됐다.

## 현재 상태 (03C 완료, 03D 보류 확정 및 04A 설계·소유자 승인 완료)

RECOVERY는 종료됐다. EXPANSION-02A(PR #18)와 EXPANSION-02B 설계(PR #19)가 `main`에 병합됐고 문서 보완 PR #20, 02B1(PR #21), 02B2(PR #22)가 병합됐다. 설계 PR #23과 구현 PR #24도 병합됐다. PR #24 병합 후 Node 22/24 CI가 성공했고 현재 기준 main은 03C 구현 PR #30을 병합한 `7bae3bb`이다. `Mat4` 기본 행렬 시스템이 추가됐고 ISS-17은 역행렬 양방향 잔차 검사로 부분 완화됐다. ISS-11 재현 범위, ISS-18 및 02C-F1은 PR #24에서 해결됐다. 극단 수치 한계는 유지된다. 패키지 버전 1.6.0, ISC/MIT 라이선스 충돌, 실제 npm 배포 보류는 그대로다.

**EXPANSION-02B2**(PR #22)는 독립 검증 후 병합됐다. `Mat3`/`Mat4`의 동차 점·방향 변환이 완료됐다. [EXPANSION-02C 설계](design/EXPANSION-02C.md)(PR #23 병합, 기준 main `f6cb2bc`)는 구현 PR #24에서 ISS-11/18과 F1을 해결했다. `Mat2`/`Mat3`의 `invert`/`inversed`는 `Mat4`와 같은 부분 피벗 Gauss–Jordan, 유한성, 양방향 잔차(`≤ 1e-6`) 정책을 쓰고 두 경로가 하나의 내부 계산을 공유한다. 소유자는 A안 및 호환성 변경을 2026-12-17 승인했다. 후속 독립 검증 PASS 및 PR #24 병합 완료(관련 88/88 직접 검증, 6/6 변형 검출, 180,321개 반복문/전개형 독립 비교 불일치 0, 전체 회귀 683 및 CI 성공). [EXPANSION-03A 기본 공간 변환 팩토리](design/EXPANSION-03A.md)는 소유자가 2026-12-19 API 명명과 A안(일반 IEEE 산술)을 승인했고 설계 PR #25 병합 후 구현했다. 독립 검증 PASS(관련 168/168 직접 실행, 2,000 입력·40,000 벡터 결과 독립 비교 불일치 0) 후 PR #26 병합(main `ea534a7`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50450693034)). [EXPANSION-03B 설계](design/EXPANSION-03B.md)는 소유자가 2026-12-19 KST에 6개 API 이름·서명 및 A안(유한 비영 축/q 정규화, 영·비유한 축/q RangeError, 각도의 IEEE 정책)을 승인했고 설계 PR #27이 병합됐다(main `9c53033`, Node.js 22/24 CI 성공). 독립 검증 PASS(관련 회귀 211/211 직접 실행, 4,000 입력 및 극단 표본·100,030 벡터 비교 불일치 0), CONTRACTS 문서 보완(03B-F5) 후 재검증 PASS 및 PR #28 병합(main `379a686`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50453003559)). 다음은 [EXPANSION-03C 설계](design/EXPANSION-03C.md)이며 소유자가 2026-12-19 KST에 2D/3D TRS 팩토리 2개 이름·서명 및 구성요소별 A안(03A의 t/s/2D angle IEEE, 03B의 q 검증·정규화, 직접식 계산)을 승인했다. 설계 PR #29는 병합됐고(main `08110a7`, CI 성공) 구현 PR #30이 `Mat3.fromTRS2D`/`Mat4.fromTRS`를 추가했다. 독립 검증 PASS(관련 회귀 233/233 직접 실행, 4,000 입력·62,000 벡터/성분 묶음 비교 불일치 0, 1,461 IEEE exact 행렬 비교 통과) 후 PR #30 병합(main `7bae3bb`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50454809085)). 소유자가 2026-12-19 KST에 03D(회전 추출/TRS 분해) 보류(폐기 아님)와 [04A 설계](design/EXPANSION-04A.md)의 `Mat4.lookAt` 단일 view 팩토리·오른손 world→view/−Z forward 규약·A안(단위 up과 뒤쪽 축 외적 길이 L ≤ 1e−8 거부)을 승인했다. 설계 PR #31 병합·main CI 성공 전 제품 구현하지 않는다. 이전에 고정된 역행렬 계약(비트, `NaN` 반환, adjugate 호출 횟수)은 승인된 범위에서 새 계약으로 교체했고 `Mat2.invert`/`inversed`는 2×2 전개형으로 구현했으며 기준 main보다는 측정에서 느리다(설계 문서 §6, §7).


```sh
npm ci
npm run typecheck
npm test
npm run verify
npm run bench -- --baseline-ref <git 리비전>
```

`npm run verify`는 임시 경로에서 빌드하여 추적 `dist/`의 JavaScript와 선언이 일치하는지 확인하고, 실제 `npm pack` tarball을 빈 프로젝트에 설치해 검증한다. RECOVERY-05 이후 `npm test`와 `npm run test:known`의 재빌드는 추적 `dist/`를 바꾸지 않는다. [RECOVERY-01 설계](design/RECOVERY-01.md) · [복구 기준 검증](RECOVERY-01-verification.md)

- PR #2에서 병합된 RECOVERY-02A는 `Vec4.w`, `IntVec4.w`, Swizzle 자기 참조를 수정하고 VEC-001, VEC-002, VEC-009를 기본 회귀 테스트로 승격했다. [RECOVERY-02A 설계](design/RECOVERY-02A.md)
- README의 MIT 표기와 패키지의 ISC 메타데이터는 소유자가 결정할 때까지 유지한다.
- RECOVERY-02B는 `Vec4`와 `IntVec4`의 인스턴스 `distanceSquared`에 네 번째 성분을 포함한다. 별도 연산 테스트가 여섯 벡터 클래스의 정적·인스턴스 API를 독립 공식과 고정 시드로 검증하고, `verify`에서 배포 JavaScript를 임시 빌드와 대조한다. [RECOVERY-02B 설계](design/RECOVERY-02B.md)
- RECOVERY-02C는 `Vec3.slerp`의 정적·인스턴스 계산을 통합하고, 단위 방향 보간과 평행·반평행·영벡터 처리를 검증한다. VEC-003과 VEC-004는 정상 회귀 테스트로 승격했다. [RECOVERY-02C 설계](design/RECOVERY-02C.md)
- RECOVERY-02D는 `Quat.rotationTo`에서 입력 크기와 무관한 단위 최단 회전을 계산하고, 정확한 반평행에 RECOVERY-02C의 좌표축 선택 규칙을 적용한다. VEC-006과 VEC-007은 정상 회귀 테스트로 승격했다. [RECOVERY-02D 설계](design/RECOVERY-02D.md)
- RECOVERY-03A는 3D 회전과 단위 쿼터니언의 계약을 명세하고 `Vec3.rotateY`와 `IntVec3.rotateY`를 오른손 규약에 맞춘다. VEC-005는 정상 회귀 테스트로 승격했다. [RECOVERY-03A 설계](design/RECOVERY-03A.md)
- 등록부는 켤레와 역원의 차이를 다루는 VEC-008을 추적한다. `npm run test:known`은 이 assertion 실패 한 건으로 종료 코드 1을 반환한다. [결함 등록부](../scripts/known-defects.mjs)
- RECOVERY-03B는 벡터 API와 정수 연산 계약을 명세한다. `Vec2.angleTo`의 acos 정의역, `IntVec3.slerp`의 중간 양자화, 실수 벡터의 사영·반사 피연산자 읽기 순서를 수정한다. [RECOVERY-03B 설계](design/RECOVERY-03B.md)
- RECOVERY-03C는 Mat2/Mat3의 행 우선 저장, 열벡터 적용과 합성, 산술·역행렬·노름 규약을 독립 배열 기준으로 검증하고 README의 특이행렬 예제를 교체한다. [RECOVERY-03C 설계](design/RECOVERY-03C.md)
- RECOVERY-03A~03C 병합으로 회전, 벡터·정수 연산, 행렬 규약 검증을 마친다. 켤레·역원, 벡터 비교·각도 반환값, 행렬 인덱스·노름은 공개 API 개편 후보이며 극단적 입력의 수치 안정성도 후속 과제로 남는다. [RECOVERY-03A](design/RECOVERY-03A.md) · [RECOVERY-03B](design/RECOVERY-03B.md) · [RECOVERY-03C](design/RECOVERY-03C.md)
- RECOVERY-04A는 아홉 클래스의 내부 저장 타입을 실제 TypedArray와 일치시키고 내부 런타임 배럴 참조를 제거한다. `Mat3`의 불필요한 타입 import를 제거해 NodeNext 소스 오류 TS2835를 해결했으며 `verify`에서 정상 성공을 검사한다. 이 오류는 RECOVERY-05에서 중복 처리하지 않는다. [RECOVERY-04A 설계](design/RECOVERY-04A.md)
- RECOVERY-04B는 `npm run bench`의 재현 가능한 벤치마크(외부 의존성 없음, 기준과 후보를 교대 측정, A/A 대조 포함)로 세 후보를 평가했다. `Mat3.invert`가 수반행렬을 한 번만 계산해 10.8 µs에서 1.18 µs가 됐고, 아홉 클래스의 중복 `.fill(0)` 제거로 64바이트 이하 객체의 생성이 약 27% 줄었다. 정수 벡터의 중복 `Math.floor` 제거는 효과가 측정되지 않아 채택하지 않았다. 공개 API와 저장 타입은 그대로이며 측정은 Node.js v22.23.5 한 환경이다. 원시 표본은 `benchmarks/results/recovery-04b/`에 보존했고 `node benchmarks/report.mjs <파일>`로 통계를 다시 계산한다. 케이스별 판정은 다중 비교 보정을 거치지 않은 선별 표지이며 '차이 미검출'은 동등성의 증명이 아니다(`Mat3.new`의 회귀 가능성 포함). 이 보완으로 RECOVERY-04를 종료한다. [RECOVERY-04B 설계](design/RECOVERY-04B.md)
- RECOVERY-05는 일곱 클래스의 `Symbol.iterator` 반환 타입을 명시해 선언 파일 재빌드를 재현 가능하게 했고, `files` 허용 목록으로 tarball을 86개/333,773 B에서 40개/66,119 B로 줄였다(npm 1.6.0은 36개/55,608 B). `verify`가 실제 tarball을 설치해 Node ESM과 NodeNext·Bundler 타입 해석을 검사한다. 버전(1.6.0)과 라이선스(ISC/MIT 충돌, LICENSE 없음)는 변경하지 않았고 소유자 결정으로 남는다. [RECOVERY-05 설계](design/RECOVERY-05.md)

- EXPANSION-01B는 `Vec2/3/4.angleTo`를 부호 없는 스칼라 라디안으로 통일한다(ISS-01 해결, 소유자 승인 호환성 파괴, 패키지 버전은 1.6.0 그대로). 계산은 최대 성분 스케일링 후 `atan2(|a ∧ b|, a · b)`이며 거의 평행한 입력과 `1e±200` 크기에서 올바르다. 새 테스트 [vector-angle](../tests/vector-angle.test.mjs)로 정상 회귀 446건, 검증기 36건, 등록부는 비어 있다. [EXPANSION-01B 설계](design/EXPANSION-01B.md), [마이그레이션](MIGRATION.md)

- EXPANSION-01C는 여섯 벡터 클래스의 `equals(vec)`를 `===` 정확 비교로 통일하고 `equalsApprox(vec, epsilon = 1e-6)`(성분별 절대 오차, 포함 경계, 잘못된 epsilon은 `RangeError`)를 추가한다(ISS-02 해결, 소유자 승인 호환성 파괴, 패키지 버전은 1.6.0 그대로). `Vec2/Vec3.equals`의 epsilon 매개변수는 제거했다. 새 테스트 [vector-equality](../tests/vector-equality.test.mjs)를 더해 정상 회귀 547건(기존 446건 보존, 비교 정책 테스트 1건은 새 계약으로 갱신), 검증기 36건, 등록부는 비어 있다. [EXPANSION-01C 설계](design/EXPANSION-01C.md), [마이그레이션](MIGRATION.md)

- EXPANSION-01C-FIX는 `Vec3/Vec4.project/reflect`의 입력 타입을 `VecLike`로 넓히고 누락된 `z`/`w`를 `?? 0`으로 처리한다(VEC-010, VEC-011 해결, 패키지 버전은 1.6.0 그대로). 이전에는 누락 성분이 `NaN`을 전파했다. 정상 회귀 테스트로 승격했고 등록부는 비어 있으며 `test:known`은 sentinel 1건으로 통과한다. [EXPANSION-01C-FIX 설계](design/EXPANSION-01C-FIX.md)

- EXPANSION-01D는 `Mat2/Mat3`의 노름을 표준 정의로 바꾸고(`norm`은 `frobeniusNorm`의 별칭, `norm1`은 최대 열 합, `normInf`는 최대 행 합, `frobeniusNorm`은 `Math.hypot`) `get`/`set`/`getRow`/`getColumn`과 `Mat3.getMinor`/`getCofactor`의 잘못된 인덱스를 `RangeError`로 거부한다(ISS-03, ISS-04 해결, 소유자 승인 호환성 파괴, 패키지 버전은 1.6.0 그대로). 정상 회귀 563건(기존 548건 보존, 갱신 4건 대체, 신규 15건), 검증기 36건, 등록부는 비어 있다. [EXPANSION-01D 설계](design/EXPANSION-01D.md), [마이그레이션](MIGRATION.md)

- EXPANSION-02A는 독립 클래스 `Mat4`(행 우선 `Float64Array(16)`, 열벡터 규약)를 추가한다(호환 추가, 패키지 버전은 1.6.0 그대로). `Mat3`와 같은 API(산술, `A.mul(A)` 안전한 곱, 전치, 01D 노름·인덱스 정책, `determinant`, `getMinor`/`getCofactor`, `cofactorMatrix`, `adjugate`)와 부분 피벗 Gauss–Jordan `invert`/`inversed`(정확히 0인 피벗은 `Error`, 비유한 입력·표현 불가능한 결과는 `RangeError`, 실패 시 원본 불변, `1e±200 I` 지원)를 제공하고 `mat.ts`에 `Mat4Array`를 추가했다. 정상 회귀 563건에서 602건(Mat4 38건, 모듈 초기화 1건), 검증기 36건, 등록부 0건, sentinel 1건 통과. 역행렬은 소거 후 두 방향 잔차 `≤ 1e-6` 검증을 통과해야 반환한다(후속 보완, ISS-17 부분 완화: 잘못된 성공 반환 방지이며 정확한 특이성 판정의 보장은 아니다). ISS-18(Mat2/Mat3의 비유한 역행렬 `NaN`)을 기록했다. 벡터 적용, 변환 생성, 투영, `Quat` 변환은 구현하지 않았다. [EXPANSION-02A 설계](design/EXPANSION-02A.md)

- EXPANSION-02B1(PR #21 병합)은 `Mat2/Mat3/Mat4.multiplyVector(matrix, vector)`와 `matrix.multiplyVector(vector)`를 추가한다(호환 추가, 패키지 버전은 1.6.0 그대로). 행 우선 저장·열벡터 `Mv`, 입력은 `Vec2Like`/`Vec3Like`/`Vec4Like`, 반환은 새 `Vec2`/`Vec3`/`Vec4`이며 행렬과 입력은 바뀌지 않는다. 새 입력 검증·epsilon·예외는 없다. 새 테스트 [matrix-vector](../tests/matrix-vector.test.mjs)(38건)와 NodeNext/Bundler 소비자 타입 검사를 더해 정상 회귀 602건에서 640건, 검증기 36건, 등록부 0건, sentinel 1건 통과(로컬 Node.js 22). 동차 점·방향 변환(02B2)과 변환 행렬 생성은 구현하지 않았다. [EXPANSION-02B 설계](design/EXPANSION-02B.md)
- EXPANSION-02B2(PR #22 병합)는 `Mat3.transformPoint/transformDirection`(`Vec2Like` → `Vec2`)과 `Mat4.transformPoint/transformDirection`(`Vec3Like` → `Vec3`)의 정적·인스턴스 API를 추가한다(호환 추가, 패키지 버전 1.6.0 그대로, 런타임 의존성 0). `multiplyVector`는 원시 동일 차원 곱, `transformPoint`는 동차 성분 1과 `wh`로의 직접 나눗셈, `transformDirection`은 이동을 무시하고 정규화하지 않는 선형 블록 적용이다. 새 테스트 [matrix-transform](../tests/matrix-transform.test.mjs) 12건으로 정상 회귀 640건에서 652건, 검증기 36건, 등록부 0건, sentinel 1건 통과(로컬 Node.js 22). 새 입력 검증·epsilon·예외는 없다. [EXPANSION-02B 설계](design/EXPANSION-02B.md) §9

- EXPANSION-03A(PR #26 병합)는 정적 변환 팩토리 13개를 추가한다(호환 추가, 패키지 버전 1.6.0 그대로, 런타임 의존성 0): `Mat2.fromScale/fromRotation`, `Mat3.fromTranslation2D/fromScale2D/fromScale3D/fromRotationX/Y/Z`, `Mat4.fromTranslation/fromScale/fromRotationX/Y/Z`. 행 우선·열벡터·오른손 능동 회전·라디안, 소유자 A안(일반 IEEE 산술, 새 검증·epsilon·예외 없음). 새 테스트 [transform-factories](../tests/transform-factories.test.mjs) 30건으로 정상 회귀 683건에서 713건, 검증기 36건, 등록부 0건, sentinel 1건 통과(로컬 Node.js 22, `verify`의 실제 tarball 설치·NodeNext/Bundler 소비자 타입·README 예제 포함). 구현자가 주입한 변형 14건을 모두 검출했다고 보고했다. 독립 검증 PASS(관련 168/168 직접 실행, 2,000 입력·40,000 벡터 결과 독립 비교 불일치 0) 후 PR #26 병합(main `ea534a7`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50450693034)). [EXPANSION-03A 설계](design/EXPANSION-03A.md) §8

- EXPANSION-03B(PR #28 병합)는 `Mat3`/`Mat4`에 `fromAxisAngle(axis, radians)`, `fromEuler(x, y, z, priority?)`, `fromQuat(quaternion)` 정적 팩토리 6개를 추가한다(호환 추가, 패키지 버전 1.6.0 그대로, 런타임 의존성 0, 새 공개 타입·barrel export 없음). 소유자 A안: 유한 비영 축·쿼터니언은 크기와 무관하게 최대 성분 스케일링 후 순수 회전으로 변환하고 영·비유한 입력은 `RangeError`, 각도는 일반 IEEE 산술(비유한 각도는 회전 블록 전체 `NaN`)이다. Euler는 기존 `Quat.fromEuler`를 재사용하고 두 클래스는 내부 모듈 `src/rotation-matrix.ts`의 고정 차원 계산을 공유한다. 새 테스트 [rotation-factories](../tests/rotation-factories.test.mjs) 16건과 모듈 초기화 1건으로 정상 회귀 713건에서 730건, 검증기 36건, 등록부 0건, sentinel 1건 통과(로컬 Node.js 22, `verify`의 실제 tarball 설치·NodeNext/Bundler 소비자 타입·README 예제·`dist/` 재현성 포함). 구현자가 주입한 변형 19건을 모두 검출했다고 보고했다. TRS는 03C에서 추가됐고 회전 추출/분해, `lookAt`, 투영은 아직 구현하지 않았다. 독립 검증 PASS(관련 회귀 211/211 직접 실행, 4,000 입력 및 극단 표본·100,030 벡터 비교 불일치 0), CONTRACTS 문서 보완(03B-F5) 후 재검증 PASS 및 PR #28 병합(main `379a686`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50453003559)). 03C 설계·정책 승인 완료, PR #29 병합. [EXPANSION-03B 설계](design/EXPANSION-03B.md) §8

- EXPANSION-03C(구현 PR #30 병합)는 `Mat3.fromTRS2D(translation, radians, scale)`와 `Mat4.fromTRS(translation, rotation, scale)` 정적 팩토리 2개를 추가한다(호환 추가, 패키지 버전 1.6.0 그대로, 런타임 의존성 0, 새 공개 타입·barrel export 없음, 새 모듈 없음). 열벡터 `T·R·S`(스케일 → 회전 → 이동)이며 회전 블록의 각 열에 대응 스케일을 곱하고 이동은 마지막 열, 마지막 행은 정확한 상수다. 소유자 A안: 이동·스케일·2D 각도는 03A의 IEEE 정책, 쿼터니언은 03B 정책(유한 비영은 크기 무관 순수 회전, 영·비유한은 `RangeError`), 직접식 계산이므로 비유한 전파와 부호 있는 0은 일반 조밀 곱과 다를 수 있다. `Mat4.fromTRS`는 기존 `quatBlock`을 재사용하고 `Mat3.fromTRS2D`는 `sin`/`cos`를 한 번씩 계산한다. 새 테스트 [trs-factories](../tests/trs-factories.test.mjs) 22건(`npm test`/`verify` 양쪽 등록)으로 정상 회귀 730건에서 752건, 검증기 36건, 등록부 0건, sentinel 1건 통과(로컬 Node.js 22, `verify`의 실제 tarball 설치·NodeNext/Bundler 소비자 타입·README 예제·`dist/` 재현성 포함). 구현자가 주입 변형 21건을 모두 검출했다고 보고했다. 독립 검증 PASS(관련 회귀 233/233 직접 실행, 4,000 입력·62,000 벡터/성분 묶음 비교 불일치 0, 1,461 IEEE exact 행렬 비교 통과) 후 PR #30 병합(main `7bae3bb`, [Node.js 22/24 CI 성공](https://github.com/armydoyun/vecs-ts/actions/runs/50454809085)). 소유자가 2026-12-19 KST에 03D(회전 추출/TRS 분해) 보류(폐기 아님)와 [04A 설계](design/EXPANSION-04A.md)의 `Mat4.lookAt` 단일 view 팩토리·오른손 world→view/−Z forward 규약·A안(단위 up과 뒤쪽 축 외적 길이 L ≤ 1e−8 거부)을 승인했다. 설계 PR #31 병합·main CI 성공 전 제품 구현하지 않는다. [EXPANSION-03C 설계](design/EXPANSION-03C.md) §8

## RECOVERY 요약

| 단계 | 성과 | 보류 |
| --- | --- | --- |
| 00–01 | 1.6.0 복구, 잠금 파일, 검증 명령, Node.js 22/24 CI | 과거 git 이력과 비배포 파일은 복구하지 못함 |
| 02A–02D | 접근자·Swizzle·4차원 거리·`Vec3.slerp`·`Quat.rotationTo` 수정 | |
| 03A–03C | 회전, 벡터·정수, 행렬 규약 명세와 독립 참조 검증 | VEC-008, 벡터 비교, `angleTo`, 행렬 노름·인덱스, 수치 안정성 |
| 04A–04B | 저장 타입 정합, TS2835 해결, 측정 기반 최적화(`Mat3.invert`, `.fill(0)`) | 후속 성능 후보(Quat 임시 할당, Mat3 저장소, `getMinor`) |
| 05 | 선언 재현성, 배포 파일 구성, 실제 tarball 설치 검증, 출시 전 점검표 | 라이선스·버전 결정, 실제 배포, `exports` 정책 |

RECOVERY-05가 병합되면 기술적인 복구 단계는 완료된다. 이는 출시 승인이 아니다. 라이선스와 버전, 호환성 안내, 배포 권한 확인, 최종 배포 승인은 소유자의 결정이며 [출시 전 점검 절차](design/RECOVERY-05.md#출시-전-점검-절차)를 따른다. RECOVERY-05 병합으로 RECOVERY는 종료됐고, 다음 단계인 EXPANSION의 정책은 EXPANSION-00에서 정립했다. 기능 개발은 아직 시작하지 않았다.
