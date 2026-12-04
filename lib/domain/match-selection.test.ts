import { describe, expect, it } from "vitest";
import type { GameCapability } from "./capabilities";
import { computeAvailableFactions, resolveMatchSelection } from "./match-selection";

const UPRISING_EXPANSION = { id: "exp-uprising", slug: "uprising" };
const RISE_OF_IX_EXPANSION = { id: "exp-rise-of-ix", slug: "rise-of-ix" };
const BLOODLINES_EXPANSION = { id: "exp-bloodlines", slug: "bloodlines" };
const EXPANSIONS = [UPRISING_EXPANSION, RISE_OF_IX_EXPANSION, BLOODLINES_EXPANSION];

const PAUL_ATREIDES = {
  id: "paul-atreides",
  slug: "paul-atreides",
  expansion_id: null,
  group_slug: null,
};
const TESSIA_VERNIUS = {
  id: "tessia-vernius",
  slug: "tessia-vernius",
  expansion_id: RISE_OF_IX_EXPANSION.id,
  group_slug: null,
};
const MUAD_DIB = {
  id: "muad-dib",
  slug: "muad-dib",
  expansion_id: UPRISING_EXPANSION.id,
  group_slug: null,
};
const SHADDAM = {
  id: "shaddam-corrino-iv",
  slug: "shaddam-corrino-iv",
  expansion_id: UPRISING_EXPANSION.id,
  group_slug: "choam",
};
const COTA_ODAX = {
  id: "cota-odax",
  slug: "cota-odax",
  expansion_id: BLOODLINES_EXPANSION.id,
  group_slug: null,
};
const FACTIONS = [PAUL_ATREIDES, TESSIA_VERNIUS, MUAD_DIB, SHADDAM, COTA_ODAX];

const DUNE_CAPABILITY: GameCapability = {
  hasFactions: true,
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
        includesBaseFactions: false,
      },
    ],
  },
  promoFactions: {
    labelKo: "초암공사(CHOAM) 추가",
    groupSlug: "choam",
    requiresBaseSlug: "dune-imperium-uprising",
  },
  factionExtraRequirements: [
    { factionSlug: "cota-odax", requiresExpansionSlug: "rise-of-ix" },
  ],
};

function availableFactionIds(
  baseSlug: string | null,
  expansionIds: string[],
  promoFactionsOn = false,
) {
  const selection = resolveMatchSelection({
    capability: DUNE_CAPABILITY,
    expansions: EXPANSIONS,
    baseSlug,
    expansionIds,
  });
  return computeAvailableFactions(FACTIONS, DUNE_CAPABILITY, selection, promoFactionsOn).map(
    (f) => f.id,
  );
}

describe("resolveMatchSelection", () => {
  it("베이스가 기본값(듄: 임페리움)이면 봉기가 암시 확장팩이 아니다", () => {
    const selection = resolveMatchSelection({
      capability: DUNE_CAPABILITY,
      expansions: EXPANSIONS,
      baseSlug: "dune-imperium",
      expansionIds: [],
    });
    expect(selection.impliedExpansion).toBeUndefined();
    expect(selection.selectableExpansions).toEqual(EXPANSIONS);
  });

  it("베이스가 봉기면 봉기를 체크박스 목록에서 숨기고 effectiveExpansionIds에 강제 포함한다", () => {
    const selection = resolveMatchSelection({
      capability: DUNE_CAPABILITY,
      expansions: EXPANSIONS,
      baseSlug: "dune-imperium-uprising",
      expansionIds: [],
    });
    expect(selection.impliedExpansion?.id).toBe(UPRISING_EXPANSION.id);
    expect(selection.selectableExpansions).not.toContainEqual(UPRISING_EXPANSION);
    expect(selection.effectiveExpansionIds.has(UPRISING_EXPANSION.id)).toBe(true);
  });

  it("baseSlug가 null이면(복원 전 draft) 첫 번째 베이스를 기본값으로 쓴다", () => {
    const selection = resolveMatchSelection({
      capability: DUNE_CAPABILITY,
      expansions: EXPANSIONS,
      baseSlug: null,
      expansionIds: [],
    });
    expect(selection.effectiveBaseSlug).toBe("dune-imperium");
  });
});

describe("computeAvailableFactions", () => {
  it("확장팩을 하나도 선택하지 않으면 본편 리더만 보인다", () => {
    expect(availableFactionIds("dune-imperium", [])).toEqual([PAUL_ATREIDES.id]);
  });

  it("익스의 부상을 체크하면 그 확장팩 리더가 추가된다", () => {
    const ids = availableFactionIds("dune-imperium", [RISE_OF_IX_EXPANSION.id]);
    expect(ids).toContain(PAUL_ATREIDES.id);
    expect(ids).toContain(TESSIA_VERNIUS.id);
    expect(ids).not.toContain(MUAD_DIB.id);
  });

  it("베이스=봉기면 본편 리더는 빠지고 봉기 자체 리더는 (암시 확장팩으로) 보인다", () => {
    const ids = availableFactionIds("dune-imperium-uprising", []);
    expect(ids).not.toContain(PAUL_ATREIDES.id);
    expect(ids).toContain(MUAD_DIB.id);
  });

  it("샤담(CHOAM)은 베이스=봉기 + 토글 on일 때만 보인다", () => {
    expect(availableFactionIds("dune-imperium-uprising", [], false)).not.toContain(SHADDAM.id);
    expect(availableFactionIds("dune-imperium-uprising", [], true)).toContain(SHADDAM.id);
    // 베이스가 봉기가 아니면 토글을 켜도 보이지 않는다(토글 자체가 그 베이스에서만 노출됨).
    expect(availableFactionIds("dune-imperium", [], true)).not.toContain(SHADDAM.id);
  });

  it("코타 오닥스는 혈통과 익스의 부상이 모두 선택되어야 보인다", () => {
    expect(availableFactionIds("dune-imperium", [BLOODLINES_EXPANSION.id])).not.toContain(
      COTA_ODAX.id,
    );
    expect(
      availableFactionIds("dune-imperium", [
        BLOODLINES_EXPANSION.id,
        RISE_OF_IX_EXPANSION.id,
      ]),
    ).toContain(COTA_ODAX.id);
  });
});
