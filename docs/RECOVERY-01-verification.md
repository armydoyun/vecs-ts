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

## 파일별 재빌드 결과

Node.js 22.24.0과 24.22.3에서 TypeScript 5.8.3으로 생성한 파일은 서로 바이트 단위로 일치했다. README와 tsconfig도 공식 tarball과 GitHub 복구본 사이에서 바이트 단위로 일치했다. 아래 표는 npm 원본 및 동일한 GitHub 복구본의 `dist/`와 일반 재빌드의 비교 결과다.

| 파일명 | .js | .d.ts |
| --- | --- | --- |
| int-vec2 | 일치 | iterator의 세 번째 타입 인자 변경 |
| int-vec3 | 일치 | iterator의 세 번째 타입 인자 변경 |
| int-vec4 | 일치 | iterator의 세 번째 타입 인자 변경 |
| mat | 일치 | 일치 |
| mat2 | 일치 | 일치 |
| mat3 | 일치 | 일치 |
| quat | 일치 | iterator의 세 번째 타입 인자 변경 |
| vec | 일치 | 일치 |
| vec2 | 일치 | iterator의 세 번째 타입 인자 변경 |
| vec3 | 일치 | iterator의 세 번째 타입 인자 변경 |
| vec4 | 일치 | iterator의 세 번째 타입 인자 변경 |

7개 선언의 유일한 차이는 반환 타입을 명시하지 않은 `*[Symbol.iterator]()`에 대한 선언 추론이다. 배포 선언의 `Generator<number, void, undefined>`는 TypeScript 5.8.3 재빌드에서 `Generator<number, void, unknown>`으로 출력된다. `--strict`를 추가한 선언 빌드에서도 같은 차이를 확인했다. 원래 배포 때 사용한 컴파일러 버전이나 선언 생성 절차는 확인되지 않았다. 줄바꿈만 다른 파일은 없었다. 원본 선언은 그대로 보존했다.

비교는 임시 작업 디렉터리에 복구본을 복사한 다음 `npm run test:known`이 빌드한 `dist/`를 `diff` 및 바이트 비교로 조사했다. npm의 `dist.integrity`와 다운로드한 tarball의 SHA-512가 일치했으며, TypeScript 잠금 파일의 무결성 값도 공식 레지스트리의 값과 일치했다.

## 로컬 검증 결과

| 검증 | Node.js 22.24.0 | Node.js 24.22.3 |
| --- | --- | --- |
| 깨끗한 디렉터리에서 `npm ci` 및 `npm run typecheck` | 성공 | 성공 |
| `npm run verify`의 임시 빌드 및 기본 테스트 | 6/6 통과 | 6/6 통과 |
| 결함 검증기 테스트 | 11/11 통과 | 11/11 통과 |
| 등록된 assertion 개별 대조 | 9/9 일치 | 9/9 일치 |
| `npm run test:known` | 9개 assertion 실패, 종료 1 | 9개 assertion 실패, 종료 1 |
| 배포본 및 재빌드본의 ESM 공개 생성자와 벡터 덧셈 | 성공 | 성공 |
| 배포본 및 재빌드본을 사용하는 NodeNext 소비자 타입 검사 | 성공 | 성공 |
| 소스 자체의 NodeNext 검사 | TS2835 1건, 종료 2 | TS2835 1건, 종료 2 |

두 Node.js 버전에서 관측된 assertion의 값과 재현 입력은 [결함 등록부](../scripts/known-defects.mjs)에 테스트별로 기록했다. VEC-001의 getter에서 assertion이 실패하므로 같은 테스트의 setter 단언까지는 실행되지 않았다.

> RECOVERY-05에서 일곱 클래스의 `Symbol.iterator` 반환 타입을 소스에 명시하여 위 선언 차이를 해결했다. 이 문서의 표는 복구 시점의 기록이다. [RECOVERY-05](design/RECOVERY-05.md)
