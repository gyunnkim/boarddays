import type { GameCapability } from "./capabilities";

export interface ExpansionLike {
  id: string;
  slug: string;
}

export interface FactionLike {
  id: string;
  slug: string;
  expansion_id: string | null;
  group_slug: string | null;
}

export interface MatchSelectionInput<TExpansion extends ExpansionLike> {
  capability: GameCapability;
  expansions: TExpansion[];
  /** 베이스 선택 UI의 현재 선택값. baseSelection이 없는 게임에서는 무시된다. */
  baseSlug: string | null;
  /** "사용 확장팩" 체크박스로 직접 선택한 확장팩 id 목록. */
  expansionIds: string[];
}

export interface MatchSelectionResult<TExpansion extends ExpansionLike> {
  effectiveBaseSlug: string | null;
  /** 베이스가 암시하는 확장팩. 체크박스 목록에서 숨기고 항상 포함시킨다. */
  impliedExpansion: TExpansion | undefined;
  /** 체크박스로 노출할 확장팩 목록(impliedExpansion은 제외). */
  selectableExpansions: TExpansion[];
  /** 체크박스 선택 + impliedExpansion을 합친 "실제 선택된 확장팩 id" 집합. */
  effectiveExpansionIds: Set<string>;
  selectedExpansionSlugs: Set<string>;
  promoFactionsEnabled: boolean;
  /** 현재 베이스에서 expansion_id가 null인(본편) 진영을 선택할 수 있는지. */
  baseFactionsEnabled: boolean;
}

/**
 * 베이스/확장팩/프로모 토글 선택 상태로부터 매치 입력 화면이 필요한 모든
 * 파생값을 계산하는 순수 함수. React 컴포넌트는 이 함수를 감싸기만 하고,
 * 실제 분기 로직은 여기 모아서 유닛 테스트로 검증한다(듄의 베이스 선택
 * 기능 개발 중 이 로직에서 여러 번 회귀가 발생해 분리했다).
 */
export function resolveMatchSelection<TExpansion extends ExpansionLike>({
  capability,
  expansions,
  baseSlug,
  expansionIds,
}: MatchSelectionInput<TExpansion>): MatchSelectionResult<TExpansion> {
  const effectiveBaseSlug =
    baseSlug ?? capability.baseSelection?.options[0]?.slug ?? null;
  const selectedBaseOption = capability.baseSelection?.options.find(
    (o) => o.slug === effectiveBaseSlug,
  );

  const impliedExpansion = selectedBaseOption?.impliedExpansionSlug
    ? expansions.find((e) => e.slug === selectedBaseOption.impliedExpansionSlug)
    : undefined;
  const selectableExpansions = impliedExpansion
    ? expansions.filter((e) => e.id !== impliedExpansion.id)
    : expansions;

  const effectiveExpansionIds = new Set(expansionIds);
  if (impliedExpansion) effectiveExpansionIds.add(impliedExpansion.id);

  const selectedExpansionSlugs = new Set(
    expansions.filter((e) => effectiveExpansionIds.has(e.id)).map((e) => e.slug),
  );

  const promoFactionsEnabled =
    !capability.promoFactions?.requiresBaseSlug ||
    effectiveBaseSlug === capability.promoFactions.requiresBaseSlug;

  const baseFactionsEnabled =
    !capability.baseSelection || (selectedBaseOption?.includesBaseFactions ?? true);

  return {
    effectiveBaseSlug,
    impliedExpansion,
    selectableExpansions,
    effectiveExpansionIds,
    selectedExpansionSlugs,
    promoFactionsEnabled,
    baseFactionsEnabled,
  };
}

/**
 * 현재 선택 상태에서 실제로 고를 수 있는 진영(리더/기관/기업) 목록을
 * 계산한다. 게임 종류를 직접 분기하지 않고 capability와 위
 * resolveMatchSelection의 결과만으로 판단한다.
 */
export function computeAvailableFactions<TFaction extends FactionLike>(
  factions: TFaction[],
  capability: GameCapability,
  selection: Pick<
    MatchSelectionResult<ExpansionLike>,
    "effectiveExpansionIds" | "selectedExpansionSlugs" | "promoFactionsEnabled" | "baseFactionsEnabled"
  >,
  promoFactionsOn: boolean,
): TFaction[] {
  return factions.filter((f) => {
    if (capability.promoFactions && f.group_slug === capability.promoFactions.groupSlug) {
      return selection.promoFactionsEnabled && promoFactionsOn;
    }
    if (f.expansion_id === null) {
      return selection.baseFactionsEnabled;
    }
    if (!selection.effectiveExpansionIds.has(f.expansion_id)) {
      return false;
    }
    const extraRequirement = capability.factionExtraRequirements?.find(
      (r) => r.factionSlug === f.slug,
    );
    if (extraRequirement) {
      return selection.selectedExpansionSlugs.has(extraRequirement.requiresExpansionSlug);
    }
    return true;
  });
}
