# RECOVERY-04A 내부 저장 타입 및 모듈 구조

기준은 RECOVERY-03C가 병합된 `main`의 `5427a05385b2e2cedbe47d40586ae71ed4f3f524`다.

## 내부 저장과 공개 배열

기존 `values`는 TypedArray를 생성한 뒤 `as unknown as`로 일반 배열 튜플이라고 선언했다. 이 타입은 저장소가 지원하는 연산을 정확히 표현하지 못하며, `Vec3`의 `slerpInto`에도 실제와 다른 출력 버퍼 타입이 전달됐다.

| 클래스 | 변경 전 소스 타입 | 변경 후 소스 타입 |
| --- | --- | --- |
| Vec2, Vec3, Vec4 | 각각 Vec2Array, Vec3Array, Vec4Array | Float64Array |
| Quat | Vec4Array | Float64Array |
| Mat2, Mat3 | 각각 Mat2Array, Mat3Array | Float64Array |
| IntVec2, IntVec3, IntVec4 | 각각 Vec2Array, Vec3Array, Vec4Array | Int32Array |

아홉 필드의 타입을 생성식에서 추론하고 `slerpInto`의 출력 매개변수를 `Float64Array`로 선언했다. TypedArray 생성, 길이, `.fill(0)`, 성분 쓰기 및 정수 양자화는 기존과 동일하다. `Vec2Array`, `Vec3Array`, `Vec4Array`, `VecArray`, `Mat2Array`, `Mat3Array`는 기존 경로의 공개 튜플이며, `toArray` 등 공개 메서드의 일반 배열 반환 계약을 유지한다.

## 런타임 모듈 의존 관계

아래 표는 배포 JavaScript의 직접 import 및 re-export를 나타낸다. 모듈 이름에서는 `.js`를 생략했다.

| 모듈 | 변경 전 | 변경 후 |
| --- | --- | --- |
| vec (패키지 진입점) | quat, vec2, vec3, vec4, int-vec2, int-vec3, int-vec4, mat | 기존 대상과 rotation-priority |
| mat | mat2, mat3 | mat2, mat3 |
| vec3 | quat, vec | quat, vec2, rotation-priority |
| quat | vec | vec3, rotation-priority |
| vec4 | vec | vec2, vec3 |
| int-vec3 | quat, vec | quat, rotation-priority |
| vec2, int-vec2, int-vec4, mat2, mat3 | 없음 | 없음 |
| rotation-priority | — | 없음 |

`Vec3`, `Quat`, `Vec4`, `IntVec3`에서 공개 `vec` 배럴로 향하던 런타임 참조를 제거했다. 벡터와 쿼터니언의 `vec` 참조 중 튜플과 구조적 Like 타입은 원래도 JavaScript에서 소거됐다. 이제 소스에서 `import type`으로 명시한다. Mat2와 Mat3의 `mat` 참조는 저장 필드에만 쓰던 타입 import였으므로 제거했다.

기존 그래프에서는 `vec`, `vec3`, `quat`, `vec4`, `int-vec3`가 하나의 강결합 요소를 이뤘다. 이제 남은 순환은 `vec3 ↔ quat`이다. `Vec3`의 회전 메서드가 `Quat`를 생성하고 `Quat.getAxis`가 `Vec3`를 생성한다. 두 바인딩은 메서드가 호출될 때 읽으며, 모듈 평가 시 접근하는 최상위 코드나 정적 필드 초기화는 없다. 클래스는 직접 import를 사용하며 `RotationPriority`는 의존성이 없는 단일 모듈이 정의한다. 패키지 진입점은 그 객체를 재수출하며, enum의 이름과 정방향·역방향 매핑을 유지한다.

## NodeNext와 모듈 초기화 검증

기준 소스의 NodeNext strict 검사는 `src/mat3.ts(1,27)`의 확장자 없는 `./mat`에서 TS2835를 재현했다. 해당 타입 import를 제거한 뒤 동일한 검사 옵션으로 성공했다. `verify`의 정확한 예상 실패 검사를 정상 성공 검사로 승격했다. RECOVERY-05에서는 이 오류를 중복 처리하지 않는다.

`npm test`와 `npm run verify`는 `dist/vec.js`, `dist/mat.js`, 아홉 클래스의 기존 경로를 각각 첫 라이브러리 모듈로 불러오는 독립 프로세스 테스트 11건을 실행한다. `Vec3`와 `Quat`를 각각 먼저 불러온 프로세스에서 직접 모듈을 통해 회전, Slerp, Swizzle, 회전축 조회 및 행렬 곱을 호출한다. 이후 배럴을 불러와 아홉 생성자와 enum 객체의 동일성 및 enum의 0–5 양방향 매핑을 확인한다. `verify`는 별도의 패키지 소비자 프로세스에서 bare import `vecs-ts`도 첫 라이브러리 import로 실행한다. [초기화 테스트](../../tests/module-initialization.test.mjs) · [패키지 실행 검증](../../tests/package-entry.mjs)

## 배포 및 공개 선언 비교

TypeScript 5.8.3의 빌드로 변경된 다섯 기존 JavaScript와 새 enum 모듈을 생성했다. `verify`에서 배포 JavaScript 12개의 파일 목록과 내용을 임시 빌드와 대조한다. 패키지 진입점과 deep import는 기존 경로를 사용한다. 소비자 ESM·NodeNext strict 검사는 임시 빌드와 Git에 포함된 배포 파일 양쪽을 대상으로 실행한다. 소비자 fixture는 구조적 벡터 입력, 공개 벡터 및 행렬 튜플, 공개·직접 경로의 클래스와 enum 타입 간 할당을 확인한다. [소비자 fixture](../../tests/package-consumer.mts)

| 비교 대상 | 기준 HEAD 대비 차이 |
| --- | --- |
| 선언 import 및 re-export | 벡터와 쿼터니언의 타입 전용 import 명시, 클래스 참조의 직접 경로 지정, enum 선언 이동 및 기존 `vec.d.ts` 재수출 |
| 주석 | enum의 JSDoc이 기존 텍스트를 유지하며 `rotation-priority.d.ts`로 이동 |
| 공개 타입 시그니처 | 아홉 클래스의 멤버, 튜플과 Like 타입, enum 멤버 및 숫자 값 유지 |
| 기존 컴파일러 추론 | 일곱 iterator는 기준 HEAD에서도 TypeScript 5.8.3 재생성 시 `Generator<number, void, unknown>`으로 출력된다. 추적하는 선언에는 기존 `Generator<number, void, undefined>`를 유지했다. |

기존 정상 회귀 297건과 알려진 결함 검증기 11건을 유지한다. `test:known`의 VEC-008 켤레·역원 assertion은 기존 실패로 추적한다. [결함 등록부](../../scripts/known-defects.mjs)

## 후속 최적화 후보

RECOVERY-04B에서 벤치마크 기준을 만든 뒤 생성 시 `.fill(0)`, 정수 변환 과정의 중복 `floor`, `Mat3.invert`의 수반행렬 반복 계산, 회전 함수의 임시 객체 할당을 각각 측정한다. 성능 비교는 동일한 입력과 환경에서 수행한다.
