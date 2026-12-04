export type SupportedGameSlug =
  | "dune-imperium"
  | "seti"
  | "terraforming-mars"
  | "wingspan";

export interface PlayerColorOption {
  value: string;
  labelKo: string;
}

export interface ScoreComponentConfig {
  key: string;
  labelKo: string;
  /**
   * 있으면 이 확장팩 slug가 매치에 선택된 경우에만 이 점수 항목을 입력받는다.
   * 없으면 항상 입력받는다.
   */
  requiresExpansionSlug?: string;
}

export interface ColonyDrawConfig {
  /** 이 확장팩 slug가 매치에 선택된 경우에만 개척기지 뽑기 UI를 켠다. */
  expansionSlug: string;
  /** 뽑는 개수 = 플레이어 명수 + countOffset. */
  countOffset: number;
}

export interface MapGroupOption {
  /**
   * 매치 입력 화면 "맵 추가" 탭의 토글 식별자. `expansions` 테이블과 무관한
   * 독립 slug로, 이 값을 가진 맵 카탈로그 행(예: terraforming_mars_maps의
   * map_group_slug)을 켜고 끈다.
   */
  slug: string;
  labelKo: string;
}

export interface BaseSelectionOption {
  slug: string;
  labelKo: string;
  /**
   * 이 베이스를 선택하면 이 확장팩 slug가 항상 사용된 것으로 간주한다.
   * 매치 입력 화면은 이 확장팩을 "사용 확장팩" 체크박스 목록에서 숨기고
   * expansion_ids에 강제로 포함시킨다 — 스탠드얼론으로도 쓰이는 베이스
   * 자체이므로 선택 해제할 수 없다. null이면 강제로 포함하는 확장팩이
   * 없는 기본 베이스다 (예: 듄: 임페리움).
   */
  impliedExpansionSlug: string | null;
  /**
   * 이 베이스를 선택했을 때 player_factions.expansion_id가 null인(어떤
   * 확장팩에도 속하지 않아 항상 선택 가능한) 리더를 선택지에 포함할지
   * 결정한다. 예: "듄: 임페리움"을 베이스로 선택하면 본편 가문 리더
   * (expansion_id가 null)를 고를 수 있지만, "듄 임페리움: 봉기"를
   * 베이스로 선택하면 본편 리더가 아니라 봉기 자체 리더 풀을 쓰는
   * 스탠드얼론 게임이라 본편 리더는 선택할 수 없다(사용자 확정).
   */
  includesBaseFactions: boolean;
}

export interface BaseSelectionConfig {
  /** 베이스 선택 UI 영역에 표시할 라벨. */
  labelKo: string;
  /** 첫 번째 항목을 매치 입력 화면의 기본 선택값으로 사용한다. */
  options: BaseSelectionOption[];
}

export interface TiebreakerPriorityConfig {
  /**
   * 플레이어별 "동점 우선순위" 체크박스에 표시할 라벨. 점수가 같을 때
   * 체크된 플레이어가 더 높은(숫자가 작은) 등수를 받는다 (예: 듄: 임페리움
   * 턴 순서 기준 동점 처리 규칙).
   */
  labelKo: string;
}

export interface PromoFactionsConfig {
  /** "프로모 기업 추가" 토글 버튼에 표시할 라벨. */
  labelKo: string;
  /**
   * 이 값을 group_slug로 가진 진영(player_factions) 행은 토글이 켜져 있을
   * 때만 선택지에 노출된다. 확장팩이 아니므로 match_expansions에는 반영하지
   * 않고, matches의 별도 boolean 컬럼(예: include_promo_factions)에 온/오프
   * 여부를 저장한다.
   */
  groupSlug: string;
  /**
   * 있으면 baseSelection에서 이 베이스 slug를 선택했을 때만 토글 UI를
   * 보여준다 (예: 듄 임페리움: 봉기 베이스에서만 켤 수 있는 "초암공사"
   * 체크버튼). 없으면 베이스와 무관하게 항상 노출한다 (테라포밍 마스의
   * "프로모 기업 추가"처럼 baseSelection이 없는 게임).
   */
  requiresBaseSlug?: string;
}

export interface FactionExtraRequirement {
  /** 이 진영(player_factions) slug를 선택하면 추가 조건을 요구한다. */
  factionSlug: string;
  /**
   * 이 확장팩 slug도 함께 선택되어야 한다. player_factions.expansion_id가
   * 가리키는 "주" 확장팩 하나만으로는 표현할 수 없는 "두 확장팩을 모두
   * 선택해야 쓸 수 있는 리더"(예: 혈통의 익스 출신 리더는 익스의 부상도
   * 함께 있어야 한다) 같은 경우에 쓴다.
   */
  requiresExpansionSlug: string;
}

export interface GameCapability {
  hasFactions: boolean;
  factionLabel?: string;
  /**
   * 있으면 hasFactions가 true여도 이 확장팩 slug가 매치에 선택된 경우에만
   * 진영 선택 UI를 표시하고 필수값으로 요구한다 (예: SETI의 기관은
   * 우주기관 확장 전용이라 기본판에는 진영 자체가 존재하지 않는다). 없으면
   * hasFactions만으로 항상 켠다 (듄/테라포밍 마스처럼 확장 없이도 선택 가능한
   * 진영이 있는 경우).
   */
  factionsRequireExpansionSlug?: string;
  /** 있으면 플레이어별 색상 선택 UI를 켠다 (예: 테라포밍 마스). */
  playerColors?: PlayerColorOption[];
  /** 있으면 플레이어별 메가크레딧(자원) 입력 필드를 켠다. */
  hasMegacredits?: boolean;
  megacreditsLabel?: string;
  /**
   * 있으면 플레이어별 "최종 점수" 단일 입력 대신 여기 정의된 각 항목을
   * 입력받아 서버에서 합산한 값을 최종 점수로 저장한다.
   */
  scoreComponents?: ScoreComponentConfig[];
  /** 있으면 매치 단위로 맵을 선택(직접 선택 또는 랜덤 선택)하는 UI를 켠다. */
  hasMapSelection?: boolean;
  /**
   * 있으면 hasMapSelection UI를 "맵 추가" 탭으로 표시하고, 여기 정의된 각
   * 항목을 토글로 켜고 끌 수 있게 한다. 토글과 무관한 기본 맵은 항상 풀에
   * 포함되고, 각 토글을 켜면 해당 slug의 맵이 풀에 추가된다. 맵 랜덤 선택은
   * 그 시점에 켜진 토글로 결정된 풀 안에서만 동작한다.
   */
  mapGroups?: MapGroupOption[];
  /** 있으면 조건을 만족하는 확장팩이 선택된 매치에서 개척기지 뽑기 UI를 켠다. */
  colonyDraw?: ColonyDrawConfig;
  /**
   * 있으면 "프로모 기업 추가" 토글 UI를 켠다. hasFactions가 true인 게임에서만
   * 의미가 있다.
   */
  promoFactions?: PromoFactionsConfig;
  /**
   * 있으면 매치 입력 화면에 "베이스" 선택 UI를 켠다 (예: 듄 임페리움은
   * 베이스로 "듄: 임페리움" 또는 스탠드얼론으로도 쓰이는 "듄 임페리움:
   * 봉기"를 선택할 수 있다). 선택한 베이스에 따라 그 베이스의
   * impliedExpansionSlug 확장팩은 "사용 확장팩" 체크박스 목록에서 숨겨지고
   * 항상 사용된 것으로 저장된다.
   */
  baseSelection?: BaseSelectionConfig;
  /**
   * 있으면 특정 진영(리더 등)을 선택했을 때 player_factions.expansion_id
   * (주 확장팩)만으로는 표현되지 않는 추가 확장팩 선택 요구사항을 적용한다.
   */
  factionExtraRequirements?: FactionExtraRequirement[];
  /**
   * 있으면 플레이어별 "동점 우선순위" 체크박스를 켠다. 점수가 같은
   * 플레이어들 중 체크된 플레이어가 더 높은 등수를 받는다.
   */
  tiebreakerPriority?: TiebreakerPriorityConfig;
}

/**
 * 게임 slug별로 매치 입력 화면이 어떤 기능을 켜야 하는지 판단한다.
 * 컴포넌트/서버 액션은 `game === "dune-imperium"` 같은 분기 대신 이 함수만
 * 참조한다. null이면 아직 매치 입력을 지원하지 않는 게임이다.
 */
export function getGameCapability(slug: string): GameCapability | null {
  switch (slug as SupportedGameSlug) {
    case "dune-imperium":
      return {
        hasFactions: true,
        factionLabel: "리더",
        playerColors: [
          { value: "red", labelKo: "빨강" },
          { value: "yellow", labelKo: "노랑" },
          { value: "blue", labelKo: "파랑" },
          { value: "green", labelKo: "초록" },
        ],
        // "듄 임페리움: 봉기"는 확장팩으로도, 스탠드얼론 게임(베이스)으로도
        // 쓸 수 있다(사용자 확정). 베이스로 "듄: 임페리움"을 선택하면 봉기가
        // 다른 확장팩과 동등한 선택지로 노출되고(4종: 봉기/익스의 부상/
        // 불멸/혈통), 베이스로 "듄 임페리움: 봉기"를 선택하면 봉기 자체는
        // 항상 사용된 것으로 간주해 선택지에서 빠지고 나머지 3종만 남는다.
        baseSelection: {
          labelKo: "베이스",
          options: [
            {
              slug: "dune-imperium",
              labelKo: "듄: 임페리움",
              impliedExpansionSlug: null,
              includesBaseFactions: true,
            },
            {
              slug: "dune-imperium-uprising",
              labelKo: "듄 임페리움: 봉기",
              impliedExpansionSlug: "uprising",
              // 봉기는 본편 가문 리더가 아니라 자체 리더 풀을 쓰는
              // 스탠드얼론 게임이다(사용자 확정) — 본편 리더(expansion_id
              // null)는 이 베이스에서 선택할 수 없다.
              includesBaseFactions: false,
            },
          ],
        },
        // "초암공사(CHOAM)"는 봉기를 베이스로 선택했을 때만 켤 수 있는
        // 하드 모드 성격의 체크버튼이다(사용자 확정). 켜면 샤담 코리노 4세
        // 리더가 선택지에 추가된다. group_slug는
        // player_factions.group_slug='choam'과 일치해야 한다.
        promoFactions: {
          labelKo: "초암공사(CHOAM) 추가",
          groupSlug: "choam",
          requiresBaseSlug: "dune-imperium-uprising",
        },
        // 혈통 확장의 "코타 오닥스"는 익스 출신 리더라 혈통과 익스의 부상이
        // 모두 선택되어 있어야 고를 수 있다(사용자 확정). player_factions
        // 행의 expansion_id는 혈통으로 두고, 여기서 익스의 부상 요구사항을
        // 추가로 건다.
        factionExtraRequirements: [
          { factionSlug: "cota-odax", requiresExpansionSlug: "rise-of-ix" },
        ],
        // 듄: 임페리움은 점수가 같을 때 턴 순서(선 플레이어와 가까운 쪽)로
        // 동점을 깨는 우선순위 규칙이 있다(사용자 확정). 매치 입력 화면에서
        // 어느 플레이어가 그 우선순위를 가졌는지 체크하면, 점수가 같은
        // 플레이어들 중 체크된 쪽이 더 높은 등수를 받는다.
        tiebreakerPriority: { labelKo: "동점 우선순위" },
      };
    case "seti":
      return {
        hasFactions: true,
        factionLabel: "기관",
        factionsRequireExpansionSlug: "space-agencies",
        playerColors: [
          { value: "beige", labelKo: "베이지" },
          { value: "brown", labelKo: "갈색" },
          { value: "green", labelKo: "초록색" },
          { value: "purple", labelKo: "보라색" },
        ],
      };
    case "terraforming-mars":
      return {
        hasFactions: true,
        factionLabel: "기업",
        playerColors: [
          { value: "red", labelKo: "빨강" },
          { value: "blue", labelKo: "파랑" },
          { value: "yellow", labelKo: "노랑" },
          { value: "green", labelKo: "초록" },
          { value: "black", labelKo: "검정" },
        ],
        hasMegacredits: true,
        megacreditsLabel: "메가크레딧(MC)",
        scoreComponents: [
          { key: "tr_score", labelKo: "TR" },
          { key: "milestones_score", labelKo: "업적" },
          { key: "awards_score", labelKo: "기업상" },
          // "드루이드": 카드 위 자원 점수를 가리키는 하우스룰 명칭. 정식 룰
          // 용어가 아니라 내부 키 이름(card_resource_score)은 확정된 것이
          // 아니다 — 확인 필요 (docs/games/terraforming-mars.md 참고).
          { key: "card_resource_score", labelKo: "드루이드" },
          { key: "forest_score", labelKo: "숲" },
          { key: "city_score", labelKo: "도시" },
          { key: "card_points_score", labelKo: "카드 점수" },
          {
            key: "council_score",
            labelKo: "의회",
            requiresExpansionSlug: "turmoil",
          },
        ],
        hasMapSelection: true,
        // 헬라스&엘리시움/아마조니스&보레알리스/유토피아&킴메리아는 확장팩
        // 엔티티가 아니라 맵 추가 탭의 토글이다(사용자 확정,
        // docs/games/terraforming-mars.md "맵 옵션(확장과 무관)" 참고). slug는
        // terraforming_mars_maps.map_group_slug와 일치해야 한다.
        mapGroups: [
          { slug: "hellas-elysium", labelKo: "헬라스 & 엘리시움" },
          { slug: "amazonis-borealis", labelKo: "아마조니스 & 보레알리스" },
          { slug: "utopia-kimmeria", labelKo: "유토피아 & 킴메리아" },
        ],
        colonyDraw: { expansionSlug: "colonies", countOffset: 2 },
        // 프로모 기업 10종은 확장팩이 아니다(사용자 확정). groupSlug는
        // player_factions.group_slug='promo'와 일치해야 한다.
        promoFactions: { labelKo: "프로모 기업 추가", groupSlug: "promo" },
      };
    case "wingspan":
      return {
        // 윙스팬은 진영/리더 같은 비대칭 플레이어 구성이 없다 — 모든
        // 플레이어가 동일한 조건으로 새를 모은다(docs/games/wingspan.md
        // 참고).
        hasFactions: false,
        // 공식 룰의 최종 점수 = 새 카드 + 보너스 카드 + 라운드 목표 + 알
        // 1점/개 + 저장한 먹이 1점/개 + 숨긴 카드 1점/개 (사용자 확정 요청에
        // 따라 공식 룰 확인 후 반영, docs/games/wingspan.md 참고). 확장팩
        // (유럽/오세아니아/아시아)이 추가해도 이 6개 항목 구성 자체는
        // 바뀌지 않아 확장팩별로 분기하지 않는다.
        scoreComponents: [
          { key: "bird_score", labelKo: "새 카드" },
          { key: "bonus_card_score", labelKo: "보너스 카드" },
          { key: "round_goal_score", labelKo: "라운드 목표" },
          { key: "egg_score", labelKo: "알" },
          { key: "cached_food_score", labelKo: "저장한 먹이" },
          { key: "tucked_card_score", labelKo: "숨긴 카드" },
        ],
        // hasMegacredits/megacreditsLabel은 이름과 달리 "최종 점수에는
        // 합산되지 않고 동점일 때만 비교하는 플레이어별 숫자 자원" 입력
        // 필드를 켜는 범용 capability다(테라포밍 마스의 MC와 동일한
        // 메커니즘을 재사용). 윙스팬 공식 동점 처리 규칙이 "남은(사용하지
        // 않은) 먹이 토큰이 많은 쪽이 승리"이므로 그 값을 여기 입력받는다.
        hasMegacredits: true,
        megacreditsLabel: "남은 먹이 토큰 (동점 타이브레이커)",
      };
    default:
      return null;
  }
}
