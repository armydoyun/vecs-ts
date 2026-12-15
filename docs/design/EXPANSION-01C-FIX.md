# EXPANSION-01C-FIX 혼합 차원 반사·사영 (VEC-010, VEC-011)

기준은 EXPANSION-01C가 병합된 `main`의 `7ad3250`이다. 소유자는 `Vec3/Vec4.project/reflect`의 입력 타입을 `VecLike`로 넓히고 누락된 상위 성분을 0으로 처리하는 계약을 승인했다. 패키지 버전(1.6.0)과 배포는 변경하지 않았다.

## 결함 식별

EXPANSION-01C가 보고한 `EXPANSION-01C-F1`과 조율자가 추가 확인한 사영 문제를 다음 번호로 추적한다. 기존 VEC 번호(001~009)는 재사용하지 않는다. 두 항목은 해결되어 정상 회귀 테스트에 포함되며 실행 가능한 실패 등록부(`scripts/known-defects.mjs`)에는 남기지 않는다. 등록부는 비어 있고 `test:known`은 sentinel 1건으로 통과한다.

| ID | 원래 이름 | 문제 | 상태 |
| --- | --- | --- | --- |
| VEC-010 | EXPANSION-01C-F1 | `Vec3/Vec4.reflect`가 내적에서만 `?? 0`을 쓰고 갱신에서는 누락된 `z`/`w`를 그대로 곱해 `NaN`이 된다. | 해결 |
| VEC-011 | (조율자 확인) | `Vec3/Vec4.project`가 길이 제곱과 갱신에서 누락된 `z`/`w`를 그대로 사용해 모든 성분이 `NaN`이 된다. | 해결 |

## 최초 재현 (기존 빌드 `7ad3250`)

| 입력 | 실제 | 기대 |
| --- | --- | --- |
| `new Vec3(1,2,3).reflect({x:0,y:1})` | `[1,-2,NaN]` | `[1,-2,3]` |
| `new Vec4(1,2,3,4).reflect({x:0,y:1})` | `[1,-2,NaN,NaN]` | `[1,-2,3,4]` |
| `new Vec3(1,2,3).project({x:0,y:1})` | `[NaN,NaN,NaN]` | `[0,2,0]` |
| `new Vec4(1,2,3,4).project({x:0,y:1})` | `[NaN,NaN,NaN,NaN]` | `[0,2,0,0]` |

공개 타입이 `z`/`w`를 필수로 요구했으므로 정상적인 TypeScript 입력에서는 발생하지 않았고, JavaScript 호출과 `VecLike` 값에서만 나타났다.

## 수정 내용

`src/vec3.ts`, `src/vec4.ts`의 네 메서드만 변경했다. 성분을 연산 시작 시 지역 변수에 한 번 읽고 선택적 `z`/`w`는 `?? 0`으로 확정한 뒤 내적, 길이 제곱, 갱신에 같은 값을 쓴다. 공식, 계산 순서, 영벡터 처리, 반환값(`this`)은 그대로다. `Vec2`는 이미 `VecLike`를 받으므로 변경하지 않았다.

## 공개 계약

- `Vec3.project(vec: VecLike): Vec3`, `Vec3.reflect(normal: VecLike): Vec3`, `Vec4.project(vec: VecLike): Vec4`, `Vec4.reflect(normal: VecLike): Vec4`.
- `x`/`y`는 필수다. receiver 차원 범위에서 누락되거나 `undefined`인 `z`/`w`는 `?? 0`으로 0 취급한다(런타임 `null`도 같다. 공개 타입에 `null`은 허용하지 않는다). 각 성분은 독립적으로 처리하므로 `z`만 누락되고 `w`가 있는 입력도 지원한다.
- 명시적 `NaN`은 0으로 바꾸지 않는다. receiver 차원을 넘는 성분은 읽지 않는다.
- 사영 `n * dot(v, n) / dot(n, n)`(영벡터이면 receiver를 영벡터로), 반사 `v - 2 * dot(v, n) * n`. 반사는 단위 법선을 전제로 하며 자동 정규화나 예외는 없다. 누락된 성분은 명시적 0과 같은 결과를 낸다. 극단 크기의 overflow/underflow 안정성은 이번 범위가 아니다.

## 기존 소비자 영향

- TypeScript: 입력 타입이 넓어졌을 뿐이라 기존 호출은 모두 컴파일된다. 반환 타입은 같다.
- JavaScript/`VecLike`: 이전에 `NaN`이던 누락 성분 입력이 유한한 값을 반환한다. 완전 차원 입력의 결과는 비트 단위로 바뀌지 않는다(계산식 동일).
- 버전, 라이선스, 배포 정책은 변경하지 않았다.

## 테스트

- [vector-contracts](../../tests/vector-contracts.test.mjs): 지정한 네 재현 사례와 `z`만 누락된 `w` 입력, `undefined`/`null`, `NaN` 유지, 영벡터, 차원 초과 성분 비읽기(getter가 던짐)를 고정한다. 고정 시드(`0x01c0f1`)의 유한 입력으로 Vec3/Vec4 × project/reflect × 네 가지 입력 형태(`xy`, `xyz`, `xyw`, `xyzw`)에서 혼합 차원 결과, 누락 성분을 명시적 0으로 채운 결과, 독립 배열 참조를 비교한다.
- [package-consumer](../../tests/package-consumer.mts): `Vec2Like`/`Vec3Like`/`VecLike`/완전 차원 입력 허용, 반환 타입 유지, 필수 `x`/`y` 누락 거부(`@ts-expect-error`).
- 수정 전 소스에서 새 회귀 테스트가 실패함을 확인했다.

## 해결 상태

VEC-010, VEC-011 해결. 이 범위에서 추가 결함은 찾지 못했다.
