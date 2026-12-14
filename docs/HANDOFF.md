# vecs-ts 개발 인수인계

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
