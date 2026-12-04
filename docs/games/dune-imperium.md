# 듄: 임페리움 (Dune: Imperium)

`docs/game-rules.md`에서 참조하는 게임별 상세 문서다.

## 게임 slug

`dune-imperium`

## 개요

- 덱빌딩 + 워커플레이스먼트 게임
- 게임 종료 시 승점(VP)을 비교해 가장 높은 플레이어가 승리
- 동점 처리, 정확한 종료 조건 등 세부 규칙은 확인 필요

## 확장팩

| 표시명     | slug          | 비고               |
| ---------- | ------------- | ------------------ |
| 봉기       | uprising      | 확장팩이자 스탠드얼론 게임(베이스)으로도 쓸 수 있다. 아래 [베이스 선택](#베이스-선택-확정) 참고 |
| 익스의 부상 | rise-of-ix    | 세부 capability 확인 필요 |
| 불멸       | immortality   | 세부 capability 확인 필요 |
| 혈통       | bloodlines    | 세부 capability 확인 필요 |

slug는 안정적으로 유지하고, 화면 표시명(한글)과 분리해서 관리한다.

## 베이스 선택 (확정)

"듄 임페리움: 봉기"는 확장팩으로도, 스탠드얼론 게임(베이스)으로도 쓸 수
있다(사용자 확정, 2026-12-04). 매치 입력 화면은 먼저 베이스를 선택받는다.

| 베이스           | slug                      | 선택 가능한 확장팩                      |
| ---------------- | ------------------------- | ---------------------------------------- |
| 듄: 임페리움       | dune-imperium             | 봉기, 익스의 부상, 불멸, 혈통 (4종)       |
| 듄 임페리움: 봉기  | dune-imperium-uprising    | 익스의 부상, 불멸, 혈통 (3종, 봉기 자체는 항상 사용된 것으로 간주) |

베이스에 따라 선택 가능한 리더도 달라진다(사용자 확정). "듄: 임페리움"을
베이스로 선택하면 본편 가문 리더(아트레이드/하코넨/소르발드/리체스,
`player_factions.expansion_id`가 null인 리더)를 고를 수 있지만, "듄
임페리움: 봉기"를 베이스로 선택하면 본편 가문 리더가 아니라 봉기 자체
리더 풀을 쓰는 스탠드얼론 게임이라 본편 리더는 선택할 수 없다.

구현은 `lib/domain/capabilities.ts`의 `baseSelection`(게임 공통
메커니즘)으로 처리하고, "봉기 자체가 베이스인지/확장팩인지"를 UI
컴포넌트에서 직접 분기하지 않는다. `BaseSelectionOption.includesBaseFactions`
가 각 베이스에서 본편 리더(expansion_id null)를 선택지에 포함할지
결정한다. 이 제약은 현재 매치 입력 화면(클라이언트)에서만 적용되고,
서버/DB는 "베이스" 자체를 저장하지 않으므로 별도로 다시 검증하지
않는다 — 아래 [알려진 제약](#알려진-제약) 참고.

## 매치 입력 필드 (확정)

- 플레이어 이름
- 색상: 빨강(Red) / 노랑(Yellow) / 파랑(Blue) / 초록(Green)
- 리더 (가문당 2명 중 1명 선택, 확장팩에 따라 선택지 추가 — 아래 [리더
  목록](#리더-목록-확정) 참고)
- 최종 점수 (VP)
- 순위
- 승패

## 리더 목록 (확정)

가문(House)마다 리더 2명이 있고, 매치 입력 시 그중 1명을 선택한다. 한 매치
내에서 같은 리더를 두 플레이어가 선택할 수 없다(리더는 유일).

### 기본판

| 가문 | slug | 리더 (KR) | 리더 (EN) | slug |
| --- | --- | --- | --- | --- |
| 아트레이드 | atreides | 폴 아트레이드 | Paul Atreides | paul-atreides |
| 아트레이드 | atreides | 레토 아트레이드 공작 | Duke Leto Atreides | duke-leto-atreides |
| 하코넨 | harkonnen | 블라디미르 하코넨 남작 | Baron Vladimir Harkonnen | baron-vladimir-harkonnen |
| 하코넨 | harkonnen | 글로서 "더 비스트" 라반 | Glossu "the Beast" Rabban | glossu-rabban |
| 소르발드 | thorvald | 멤논 소르발드 공작 | Earl Memnon Thorvald | earl-memnon-thorvald |
| 소르발드 | thorvald | 아리아나 소르발드 백작부인 | Countess Ariana Thorvald | countess-ariana-thorvald |
| 리체스 | richese | 헬레나 리체스 | Helena Richese | helena-richese |
| 리체스 | richese | 일반 리체스 백작 | Count Ilban Richese | count-ilban-richese |

### 익스의 부상 (rise-of-ix) 확장 추가

| 가문 | slug | 리더 (KR) | 리더 (EN) | slug |
| --- | --- | --- | --- | --- |
| 버니우스 | vernius | 테시아 버니우스 | Tessia Vernius | tessia-vernius |
| 버니우스 | vernius | 롬버 버니우스 대공 | Prince Rhombur Vernius | prince-rhombur-vernius |
| 에카즈 | ecaz | 일레사 에카즈 | Ilesa Ecaz | ilesa-ecaz |
| 에카즈 | ecaz | 아먼드 에카즈 대공 | Archduke Armand Ecaz | archduke-armand-ecaz |
| 모리타니 | moritani | 유나 모리타니 "공주" | "Princess" Yuna Moritani | princess-yuna-moritani |
| 모리타니 | moritani | 헌드로 모리타니 자작 | Viscount Hundro Moritani | viscount-hundro-moritani |

### 봉기 (uprising) 확장 추가 리더

가문 구분이 애매해 house 묶음 없이 추가한다(사용자 확정). 영문 표기는
한글 표기를 바탕으로 한 표기이며 공식 영문 표기 확인이 필요하다.

| 리더 (KR) | 리더 (EN, 확인 필요) | slug |
| --- | --- | --- |
| 무앗딥 | Muad'Dib | muad-dib |
| 페이드 로타 하코넨 | Feyd-Rautha Harkonnen | feyd-rautha-harkonnen |
| 레이디 마고트 펜링 | Lady Margot Fenring | lady-margot-fenring |
| 레이디 제시카 | Lady Jessica | lady-jessica |
| 이룰란 공주 | Princess Irulan | princess-irulan |
| 스타반 튜엑 | Staban Tuek | staban-tuek |
| 거니 할렉 | Gurney Halleck | gurney-halleck |
| 레이디 앰버 메툴리 | Lady Amber Metulli | lady-amber-metulli |

### 초암공사(CHOAM) — 봉기 베이스 전용 체크버튼

베이스로 "듄 임페리움: 봉기"를 선택했을 때만 켤 수 있는 체크버튼(사용자
확정, 하드 모드 성격). 켜면 아래 리더가 선택지에 추가된다.

| 리더 (KR) | 리더 (EN, 확인 필요) | slug |
| --- | --- | --- |
| 샤담 코리노 4세 | Shaddam Corrino IV | shaddam-corrino-iv |

### 혈통 (bloodlines) 확장 추가 리더

가문 구분이 애매해 house 묶음 없이 추가한다(사용자 확정). "코타 오닥스"는
익스 출신 리더라 혈통과 익스의 부상이 모두 선택되어 있어야 고를 수 있다.
영문 표기는 한글 표기를 바탕으로 한 표기이며 공식 영문 표기 확인이
필요하다.

| 리더 (KR) | 리더 (EN, 확인 필요) | slug | 비고 |
| --- | --- | --- | --- |
| 던칸 아이다호 | Duncan Idaho | duncan-idaho | |
| 리에트 카인즈 | Liet-Kynes | liet-kynes | |
| 가이우스 헬렌 모히암 | Gaius Helen Mohiam | gaius-helen-mohiam | |
| 하시미르 펜링 백작 | Count Hasimir Fenring | count-hasimir-fenring | |
| 조타수 이르쿤 | Helmsman Irkun | helmsman-irkun | |
| 에스마르 튜엑 | Esmar Tuek | esmar-tuek | |
| 파이터 드 브리즈 | Piter De Vries | piter-de-vries | |
| 챤니 | Chani | chani | |
| 코타 오닥스 | Cota Odax | cota-odax | 익스의 부상도 함께 선택되어야 함 |

## Capability

- `hasFactions: true`, `factionLabel: "리더"` — 리더는 게임 공통
  `player_factions` 카탈로그 테이블에 저장되고, 매치에서 선택된 확장팩에
  따라 선택 가능한 리더 목록이 늘어난다 (`lib/domain/capabilities.ts` 참고).
- `playerColors`: 빨강/노랑/파랑/초록 4색. 한 매치 내에서 색상은 유일해야
  한다 (`app/dashboard/matches/actions.ts`).
- `baseSelection`: 베이스로 "듄: 임페리움" 또는 "듄 임페리움: 봉기"를
  선택한다. 선택한 베이스의 `impliedExpansionSlug` 확장팩은 "사용 확장팩"
  체크박스 목록에서 숨기고 항상 사용된 것으로 저장한다.
- `promoFactions`(초암공사/CHOAM): `requiresBaseSlug`가 "듄 임페리움: 봉기"
  베이스일 때만 체크버튼을 노출한다. 켜면 샤담 코리노 4세가 선택지에
  추가된다.
- `factionExtraRequirements`: 코타 오닥스처럼 주 확장팩(혈통) 외에 다른
  확장팩(익스의 부상)도 함께 선택되어야 하는 리더에 적용한다.
- `tiebreakerPriority`: 점수가 같을 때 턴 순서 우선권으로 동점을 깨는
  규칙(사용자 확정). 아래 [동점 처리 규칙](#동점-처리-규칙-확정) 참고.

## 동점 처리 규칙 (확정)

듄: 임페리움은 점수가 같으면 턴 순서(선 플레이어와 더 가까운 쪽)로 동점을
깬다. 매치 입력 화면은 플레이어별로 "동점 우선순위" 체크박스를 제공하고,
서버는 점수가 같은 플레이어들 중 체크된 플레이어에게 더 높은(숫자가 작은)
등수를 부여한다 — 체크되지 않은 쪽끼리는 여전히 같은 등수로 묶인다.
구현은 `app/dashboard/matches/actions.ts`의 `isTie`/`assignRanks`가
capability(`tiebreakerPriority`)로 판단하며, 게임 종류를 직접 분기하지
않는다.

## 알려진 제약

"베이스" 자체는 매치 입력 화면(클라이언트)에서만 쓰이는 값이고 DB에는
저장하지 않는다 — 실제로 저장되는 건 선택된 "확장팩" 목록(match_expansions)
뿐이다. 그래서 베이스가 "듄 임페리움: 봉기"일 때 본편 리더를 선택지에서
숨기는 제약은 클라이언트 쪽 UI 필터링으로만 적용되고, 서버 액션/DB
트리거는 이 제약을 다시 검증하지 않는다. 폼을 거치지 않고 직접 API를
호출하는 경우 본편 리더 선택을 막지 못한다 — 추후 필요해지면 베이스 선택
자체를 저장하는 컬럼을 추가해 서버에서도 검증하도록 확장할 수 있다.

## TODO / 확인 필요

- 불멸(immortality) 확장팩이 매치 입력에 추가하는 리더/필드 — 아직 리더가
  하나도 시드되어 있지 않다(기존에 혈통 리더로 잘못 분류했던 9명을
  혈통으로 옮겼다, 2026-12-04 정정)
- 봉기(uprising)/혈통(bloodlines) 리더 영문 표기(name_en) 공식 확인 —
  지금은 한글 표기를 바탕으로 한 추정 표기다
- 5인 플레이, 솔로 모드 지원 여부

게임 규칙이 불확실한 항목은 임의로 추측해서 구현하지 않는다. `CLAUDE.md` 원칙을 따른다.
