# RECOVERY-01 복구 기준 검증

원격 `main`은 요청받은 `342b70547596e76cd8df6f8690d1930221cf7c2d`와 일치했다. npm 공식 레지스트리에서 `npm pack vecs-ts@1.6.0 --ignore-scripts`로 확보한 tarball의 SHA-1은 `3ba350539e05702ac826d1573f99ae2f09fcddb0`이었다. `diff -qr`로 비교한 결과 `src/`의 11개 파일과 `dist/`의 22개 파일이 복구본과 바이트 단위로 일치했다. 배포본과 복구 기준의 `package.json` 차이는 개발용 스크립트, TypeScript 개발 의존성, 끝 줄바꿈이다.

## 빌드와 모듈 해석

```sh
npm ci
npm run typecheck
npm run verify
./node_modules/.bin/tsc -p tsconfig.json --module NodeNext --noEmit --strict --pretty false
```

NodeNext 소스 검사는 종료 코드 2와 다음 진단을 반환한다.

```text
src/mat3.ts(1,27): error TS2835: Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './mat.js'?
```

`Mat3Array`는 타입 위치에서만 쓰이며 일반 빌드의 `mat3.js`에서는 해당 import가 제거된다. `mat3.d.ts`도 이를 참조하지 않는다. 후속 작업에서 `import type { Mat3Array } from "./mat.js"`와 배포 및 소비자 호환성을 함께 검증할 수 있다.
