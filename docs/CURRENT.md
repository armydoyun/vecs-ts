# 현재 개발 상태

복구 기준은 npm에서 복구한 vecs-ts 1.6.0이다. RECOVERY-01은 개발용 잠금 파일, 검증 명령, Node.js 22/24 CI를 추가했으며 PR #1에서 병합됐다.

```sh
npm ci
npm run typecheck
npm test
npm run verify
```

`npm run verify`는 임시 경로에서 빌드한다. `npm test`와 `npm run test:known`은 저장소의 `dist/`를 다시 쓰고 공개 선언의 iterator 타입 추론 차이를 생성하므로 배포 파일을 비교할 때는 임시 복사본에서 실행한다. [RECOVERY-01 설계](design/RECOVERY-01.md) · [복구 기준 검증](RECOVERY-01-verification.md)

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
- 다음 단계는 RECOVERY-04B다. 벤치마크를 바탕으로 초기화, 정수 변환, Mat3 역행렬 및 회전의 임시 할당을 검토한다. [로드맵](ROADMAP.md)
