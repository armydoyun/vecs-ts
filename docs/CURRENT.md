# 현재 개발 상태

복구 기준은 `main`의 `342b70547596e76cd8df6f8690d1930221cf7c2d`이며, npm에서 복구한 vecs-ts 1.6.0이다. RECOVERY-01에서는 이 기준에 개발용 잠금 파일, 검증 명령, Node.js 22/24 CI를 추가한다.

```sh
npm ci
npm run typecheck
npm run verify
```

`npm run verify`는 임시 경로에서 빌드한다. 기존 `npm test`와 `npm run test:known`은 저장소의 `dist/`를 다시 쓰므로, 복구 기준을 조사할 때는 임시 복사본에서 사용한다. 검증 방식은 [RECOVERY-01 설계](design/RECOVERY-01.md), 검증 결과는 [복구 기준 검증](RECOVERY-01-verification.md)을 참고한다.

- [결함 등록부](../scripts/known-defects.mjs)는 접근자, 보간, 회전, 켤레, 자기 참조 Swizzle에서 재현된 실패를 추적한다.
- NodeNext 소스 검사에서 `src/mat3.ts`의 `./mat`에 TS2835가 발생한다. 이 문제는 패키지 소비자 검증과 별도로 추적한다.
- README의 MIT 표기와 패키지의 ISC 메타데이터는 소유자가 결정할 때까지 유지한다.
- RECOVERY-02는 Vec4/IntVec4 접근자와 자기 참조 Swizzle을 먼저 다룬다. 단계별 범위는 [로드맵](ROADMAP.md)을 참고한다.
