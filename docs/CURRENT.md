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
- 등록부는 회전과 켤레에서 재현된 VEC-005~VEC-008을 추적한다. `npm run test:known`은 이 네 assertion 실패로 종료 코드 1을 반환한다. [결함 등록부](../scripts/known-defects.mjs)
- NodeNext 소스 검사에서 `src/mat3.ts`의 `./mat`에 TS2835가 발생한다. 이 문제는 패키지 소비자 검증과 별도로 추적한다.
- README의 MIT 표기와 패키지의 ISC 메타데이터는 소유자가 결정할 때까지 유지한다.
- RECOVERY-02B는 `Vec4`와 `IntVec4`의 인스턴스 `distanceSquared`에 네 번째 성분을 포함한다. 별도 연산 테스트가 여섯 벡터 클래스의 정적·인스턴스 API를 독립 공식과 고정 시드로 검증하고, `verify`에서 배포 JavaScript를 임시 빌드와 대조한다. [RECOVERY-02B 설계](design/RECOVERY-02B.md)
- RECOVERY-02C는 `Vec3.slerp`의 정적·인스턴스 계산을 통합하고, 단위 방향 보간과 평행·반평행·영벡터 처리를 검증한다. VEC-003과 VEC-004는 정상 회귀 테스트로 승격했다. [RECOVERY-02C 설계](design/RECOVERY-02C.md)
- 다음 RECOVERY-02D는 `Quat.rotationTo`를 다룬다. [로드맵](ROADMAP.md)
