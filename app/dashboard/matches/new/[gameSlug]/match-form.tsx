"use client";

import {
  useActionState,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createMatch } from "../../actions";
import type { GameCapability } from "@/lib/domain/capabilities";
import type { Locale } from "@/lib/i18n/config";
import { pickLocalized } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { formatTemplate } from "@/lib/i18n/format";
import { PlayerColorPicker } from "@/components/player-color-picker";

interface GameOption {
  id: string;
  slug: string;
  name_ko: string;
  name_en: string;
}

interface ExpansionOption {
  id: string;
  slug: string;
  name_ko: string;
  name_en: string;
}

interface FactionOption {
  id: string;
  expansion_id: string | null;
  group_slug: string | null;
  group_name_ko: string | null;
  group_name_en: string | null;
  slug: string;
  name_ko: string;
  name_en: string;
}

interface MapOption {
  id: string;
  map_group_slug: string | null;
  slug: string;
  name_ko: string;
  name_en: string;
}

interface ColonyOption {
  id: string;
  slug: string;
  name_ko: string;
  name_en: string;
}

interface PlayerRow {
  id: string;
}

let rowCounter = 0;
function nextRowId() {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

// 매치 하나를 기록하는 데 2~3시간이 걸릴 수 있어, 최초 세팅(확장팩/이름/
// 색깔/순서/맵 등)이 점수 입력 전에 새로고침이나 세션 만료로 날아가지
// 않도록 게임별로 localStorage에 임시 저장한다. 서버에 보내지 않는
// 브라우저 로컬 임시 저장일 뿐이라 민감 정보 취급은 하지 않는다.
const DRAFT_VERSION = 1;

function draftStorageKey(gameSlug: string) {
  return `boarddays:match-draft:v${DRAFT_VERSION}:${gameSlug}`;
}

interface DraftState {
  expansionIds: string[];
  baseSlug: string | null;
  players: PlayerRow[];
  factionByRow: Record<string, string>;
  colorByRow: Record<string, string>;
  mapId: string | null;
  enabledMapGroups: string[];
  promoFactionsOn: boolean;
  drawnColonyIds: string[];
  scoreValuesByRow: Record<string, Record<string, string>>;
  nameByRow: Record<string, string>;
  tricodeByRow: Record<string, string>;
  scoreByRow: Record<string, string>;
  mcByRow: Record<string, string>;
  tiebreakerByRow: Record<string, boolean>;
}

function createDefaultDraft(
  defaultExpansionIds: string[],
  myNames: string[],
  myTricode: string | null,
  defaultBaseSlug: string | null,
): DraftState {
  const initialPlayers: PlayerRow[] = [
    { id: nextRowId() },
    { id: nextRowId() },
    { id: nextRowId() },
  ];
  return {
    expansionIds: defaultExpansionIds,
    baseSlug: defaultBaseSlug,
    players: initialPlayers,
    factionByRow: {},
    colorByRow: {},
    mapId: null,
    enabledMapGroups: [],
    promoFactionsOn: false,
    drawnColonyIds: [],
    scoreValuesByRow: {},
    nameByRow: { [initialPlayers[0].id]: myNames[0] ?? "" },
    tricodeByRow: { [initialPlayers[0].id]: myTricode ?? "" },
    scoreByRow: {},
    mcByRow: {},
    tiebreakerByRow: {},
  };
}

function readDraft(gameSlug: string): DraftState | null {
  try {
    const raw = window.localStorage.getItem(draftStorageKey(gameSlug));
    if (!raw) return null;
    return JSON.parse(raw) as DraftState;
  } catch {
    return null;
  }
}

function writeDraft(gameSlug: string, draft: DraftState) {
  try {
    window.localStorage.setItem(draftStorageKey(gameSlug), JSON.stringify(draft));
  } catch {
    // 저장 실패(프라이빗 모드, 용량 초과 등)는 임시 저장 기능을 잃을 뿐
    // 매치 입력 자체를 막을 이유는 아니라 조용히 무시한다.
  }
}

function clearDraft(gameSlug: string) {
  try {
    window.localStorage.removeItem(draftStorageKey(gameSlug));
  } catch {
    // no-op
  }
}

export function MatchForm({
  game,
  expansions,
  factions,
  maps,
  colonies,
  capability,
  myNames,
  myTricode,
  defaultExpansionIds,
  locale,
  dict,
}: {
  game: GameOption;
  expansions: ExpansionOption[];
  factions: FactionOption[];
  maps: MapOption[];
  colonies: ColonyOption[];
  capability: GameCapability;
  myNames: string[];
  myTricode: string | null;
  defaultExpansionIds: string[];
  locale: Locale;
  dict: Dictionary["matchForm"];
}) {
  const [state, action, pending] = useActionState(createMatch, undefined);
  const formId = useId();
  const nameListId = `${formId}-my-names`;

  const [draft, setDraft] = useState<DraftState>(() =>
    createDefaultDraft(
      defaultExpansionIds,
      myNames,
      myTricode,
      capability.baseSelection?.options[0]?.slug ?? null,
    ),
  );
  const {
    expansionIds,
    baseSlug,
    players,
    factionByRow,
    colorByRow,
    mapId,
    enabledMapGroups,
    promoFactionsOn,
    drawnColonyIds,
    scoreValuesByRow,
    nameByRow,
    tricodeByRow,
    scoreByRow,
    mcByRow,
    tiebreakerByRow,
  } = draft;

  const [colorErrorRowIds, setColorErrorRowIds] = useState<Set<string>>(
    () => new Set(),
  );

  // 복원 완료 전에 초기 상태를 그대로 저장해 버리면 복원해야 할 임시
  // 저장 내용을 덮어써 버리므로, 복원 effect가 끝날 때까지 저장을 미룬다.
  const draftRestored = useRef(false);

  useEffect(() => {
    const stored = readDraft(game.slug);
    if (stored) {
      // 마운트 시 localStorage에 남아 있던 임시 저장을 한 번 복원한다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(stored);

      const maxRestoredId = stored.players.reduce((max, row) => {
        const num = Number(row.id.replace("row-", ""));
        return Number.isFinite(num) ? Math.max(max, num) : max;
      }, 0);
      rowCounter = Math.max(rowCounter, maxRestoredId);
    }
    draftRestored.current = true;
  }, [game.slug]);

  useEffect(() => {
    if (!draftRestored.current) return;
    writeDraft(game.slug, draft);
  }, [game.slug, draft]);

  // 복원된 draft가 이 기능 추가 이전에 저장된 경우 baseSlug가 없을 수
  // 있으므로, 없으면 첫 번째 베이스(기본값)로 취급한다.
  const effectiveBaseSlug =
    baseSlug ?? capability.baseSelection?.options[0]?.slug ?? null;
  const selectedBaseOption = capability.baseSelection?.options.find(
    (o) => o.slug === effectiveBaseSlug,
  );
  // 선택한 베이스가 "스탠드얼론으로도 쓰이는 확장팩"(예: 듄 임페리움: 봉기)인
  // 경우, 그 확장팩은 항상 사용된 것으로 간주해 체크박스 목록에서 숨기고
  // 별도 hidden input으로 항상 제출한다.
  const impliedExpansion = selectedBaseOption?.impliedExpansionSlug
    ? expansions.find((e) => e.slug === selectedBaseOption.impliedExpansionSlug)
    : undefined;
  const selectableExpansions = impliedExpansion
    ? expansions.filter((e) => e.id !== impliedExpansion.id)
    : expansions;

  // 베이스가 암시하는 확장팩(impliedExpansion)은 체크박스 상태
  // (expansionIds)에는 들어있지 않고 별도 hidden input으로만 제출되므로,
  // "선택된 확장팩" 판단에는 항상 이 값까지 합친 집합을 써야 한다. 그렇지
  // 않으면 베이스로 "듄 임페리움: 봉기"를 선택해도 봉기가 추가하는 리더가
  // 선택지에 나타나지 않는다.
  const effectiveExpansionIds = useMemo(() => {
    const ids = new Set(expansionIds);
    if (impliedExpansion) ids.add(impliedExpansion.id);
    return ids;
  }, [expansionIds, impliedExpansion]);

  const selectedExpansionSlugs = useMemo(
    () =>
      new Set(
        expansions
          .filter((e) => effectiveExpansionIds.has(e.id))
          .map((e) => e.slug),
      ),
    [expansions, effectiveExpansionIds],
  );

  const promoFactionsEnabled =
    !capability.promoFactions?.requiresBaseSlug ||
    effectiveBaseSlug === capability.promoFactions.requiresBaseSlug;

  // 베이스가 없는 게임은 항상 본편 리더(expansion_id null)를 선택할 수
  // 있고, 베이스가 있는 게임(듄)은 그 베이스의 includesBaseFactions로
  // 판단한다 — "듄 임페리움: 봉기"는 본편 가문 리더가 아니라 자체 리더
  // 풀을 쓰는 스탠드얼론 게임이라 본편 리더를 선택할 수 없다.
  const baseFactionsEnabled =
    !capability.baseSelection || (selectedBaseOption?.includesBaseFactions ?? true);

  const availableFactions = factions.filter((f) => {
    if (capability.promoFactions && f.group_slug === capability.promoFactions.groupSlug) {
      return promoFactionsEnabled && promoFactionsOn;
    }
    if (f.expansion_id === null) {
      return baseFactionsEnabled;
    }
    if (!effectiveExpansionIds.has(f.expansion_id)) {
      return false;
    }
    const extraRequirement = capability.factionExtraRequirements?.find(
      (r) => r.factionSlug === f.slug,
    );
    if (extraRequirement) {
      return selectedExpansionSlugs.has(extraRequirement.requiresExpansionSlug);
    }
    return true;
  });

  // 확장팩 선택이 바뀌어 더 이상 선택 불가능해진 값은 렌더링 시점에 걸러낸다
  // (effect에서 setState로 동기화하지 않고 파생값으로 계산).
  const effectiveFactionByRow: Record<string, string> = {};
  for (const [rowId, factionId] of Object.entries(factionByRow)) {
    if (availableFactions.some((f) => f.id === factionId)) {
      effectiveFactionByRow[rowId] = factionId;
    }
  }

  const factionsEnabled =
    capability.hasFactions &&
    (!capability.factionsRequireExpansionSlug ||
      selectedExpansionSlugs.has(capability.factionsRequireExpansionSlug));

  const activeScoreComponents = (capability.scoreComponents ?? []).filter(
    (c) => !c.requiresExpansionSlug || selectedExpansionSlugs.has(c.requiresExpansionSlug),
  );

  const availableMaps = maps.filter(
    (m) => m.map_group_slug === null || enabledMapGroups.includes(m.map_group_slug),
  );
  const effectiveMapId = availableMaps.some((m) => m.id === mapId)
    ? mapId
    : null;

  const colonyExpansion = capability.colonyDraw
    ? expansions.find((e) => e.slug === capability.colonyDraw!.expansionSlug)
    : undefined;
  const coloniesEnabled = Boolean(
    colonyExpansion && effectiveExpansionIds.has(colonyExpansion.id),
  );
  const effectiveDrawnColonyIds = coloniesEnabled ? drawnColonyIds : [];
  const colonyById = new Map(colonies.map((c) => [c.id, c]));

  function setBaseSlug(slug: string) {
    setDraft((prev) => {
      // CHOAM 체크버튼처럼 특정 베이스에서만 켤 수 있는 토글은, 그 베이스를
      // 벗어나면 꺼진 상태로 되돌린다(체크박스 UI 자체가 사라지므로 상태만
      // 남아 샤담 코리노 4세 같은 리더가 몰래 선택 가능한 상태로 남는 것을
      // 막는다).
      const requiresBaseSlug = capability.promoFactions?.requiresBaseSlug;
      const resetPromoFactions =
        requiresBaseSlug !== undefined && requiresBaseSlug !== slug;
      return {
        ...prev,
        baseSlug: slug,
        promoFactionsOn: resetPromoFactions ? false : prev.promoFactionsOn,
      };
    });
  }

  function toggleExpansion(id: string) {
    setDraft((prev) => ({
      ...prev,
      expansionIds: prev.expansionIds.includes(id)
        ? prev.expansionIds.filter((x) => x !== id)
        : [...prev.expansionIds, id],
    }));
  }

  function toggleMapGroup(slug: string) {
    setDraft((prev) => ({
      ...prev,
      enabledMapGroups: prev.enabledMapGroups.includes(slug)
        ? prev.enabledMapGroups.filter((x) => x !== slug)
        : [...prev.enabledMapGroups, slug],
    }));
  }

  function addPlayer() {
    setDraft((prev) => ({
      ...prev,
      players: [...prev.players, { id: nextRowId() }],
    }));
  }

  function removePlayer(id: string) {
    setDraft((prev) => {
      const nextPlayers = prev.players.filter((p) => p.id !== id);
      if (nextPlayers.length === 0) return prev;

      const dropId = <T,>(record: Record<string, T>) => {
        if (!(id in record)) return record;
        const next = { ...record };
        delete next[id];
        return next;
      };

      return {
        ...prev,
        players: nextPlayers,
        factionByRow: dropId(prev.factionByRow),
        colorByRow: dropId(prev.colorByRow),
        scoreValuesByRow: dropId(prev.scoreValuesByRow),
        nameByRow: dropId(prev.nameByRow),
        tricodeByRow: dropId(prev.tricodeByRow),
        scoreByRow: dropId(prev.scoreByRow),
        mcByRow: dropId(prev.mcByRow),
        tiebreakerByRow: dropId(prev.tiebreakerByRow),
      };
    });
    setColorErrorRowIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function randomizeOrder() {
    setDraft((prev) => {
      const shuffled = [...prev.players];
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return { ...prev, players: shuffled };
    });
  }

  function updateScoreValue(rowId: string, key: string, value: string) {
    setDraft((prev) => ({
      ...prev,
      scoreValuesByRow: {
        ...prev.scoreValuesByRow,
        [rowId]: { ...prev.scoreValuesByRow[rowId], [key]: value },
      },
    }));
  }

  function rowScoreTotal(rowId: string): number {
    return activeScoreComponents.reduce((sum, component) => {
      const raw = scoreValuesByRow[rowId]?.[component.key];
      const value = Number(raw);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);
  }

  function selectRandomMap() {
    if (availableMaps.length === 0) return;
    const random =
      availableMaps[Math.floor(Math.random() * availableMaps.length)];
    setDraft((prev) => ({ ...prev, mapId: random.id }));
  }

  function drawColonies() {
    if (colonies.length === 0 || !capability.colonyDraw) return;
    const count = Math.min(
      colonies.length,
      players.length + capability.colonyDraw.countOffset,
    );
    const shuffled = [...colonies].sort(() => Math.random() - 0.5);
    setDraft((prev) => ({
      ...prev,
      drawnColonyIds: shuffled.slice(0, count).map((c) => c.id),
    }));
  }

  function factionOptionsForRow(rowId: string) {
    const takenByOthers = new Set(
      Object.entries(effectiveFactionByRow)
        .filter(([otherId]) => otherId !== rowId)
        .map(([, factionId]) => factionId),
    );
    return availableFactions.filter((f) => !takenByOthers.has(f.id));
  }

  function colorOptionsForRow(rowId: string) {
    if (!capability.playerColors) return [];
    const takenByOthers = new Set(
      Object.entries(colorByRow)
        .filter(([otherId]) => otherId !== rowId)
        .map(([, color]) => color),
    );
    return capability.playerColors.filter((c) => !takenByOthers.has(c.value));
  }

  function setPlayerColor(rowId: string, value: string) {
    setDraft((prev) => ({
      ...prev,
      colorByRow: { ...prev.colorByRow, [rowId]: value },
    }));
    setColorErrorRowIds((prev) => {
      if (!prev.has(rowId)) return prev;
      const next = new Set(prev);
      next.delete(rowId);
      return next;
    });
  }

  // 색상 값은 hidden input(type="hidden")으로 제출되는데, hidden 타입은 HTML
  // 명세상 constraint validation 대상에서 제외돼 required가 동작하지 않는다.
  // 그래서 색상 누락 여부만 제출 시점에 별도로 검사해 폼 제출을 막는다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (capability.playerColors) {
      const missing = players.filter((row) => !colorByRow[row.id]);
      if (missing.length > 0) {
        event.preventDefault();
        setColorErrorRowIds(new Set(missing.map((row) => row.id)));
        return;
      }
    }
    // 이 시점부터는 폼이 실제로 제출되어 성공 시 대시보드로 리다이렉트되므로
    // (리다이렉트 후에는 이 컴포넌트가 언마운트돼 별도로 지울 기회가 없다)
    // 임시 저장을 미리 비운다.
    clearDraft(game.slug);
  }

  function renderFactionSelect(rowId: string) {
    const options = factionOptionsForRow(rowId);
    const groups = new Map<string, { label: string; options: FactionOption[] }>();
    const ungrouped: FactionOption[] = [];

    for (const option of options) {
      if (option.group_slug) {
        const key = option.group_slug;
        if (!groups.has(key)) {
          groups.set(key, {
            label: pickLocalized(
              locale,
              option.group_name_ko ?? key,
              option.group_name_en ?? option.group_name_ko ?? key,
            ),
            options: [],
          });
        }
        groups.get(key)!.options.push(option);
      } else {
        ungrouped.push(option);
      }
    }

    return (
      <select
        name={`player_faction_${rowId}`}
        value={effectiveFactionByRow[rowId] ?? ""}
        onChange={(e) =>
          setDraft((prev) => ({
            ...prev,
            factionByRow: { ...prev.factionByRow, [rowId]: e.target.value },
          }))
        }
        required
        className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
      >
        <option value="">{capability.factionLabel ?? "선택"} 선택</option>
        {ungrouped.map((f) => (
          <option key={f.id} value={f.id}>
            {pickLocalized(locale, f.name_ko, f.name_en)}
          </option>
        ))}
        {[...groups.entries()].map(([key, group]) => (
          <optgroup key={key} label={group.label}>
            {group.options.map((f) => (
              <option key={f.id} value={f.id}>
                {pickLocalized(locale, f.name_ko, f.name_en)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    );
  }

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
      className="space-y-8 rounded-xl border border-stone-800 bg-stone-900/60 p-6"
    >
      <input type="hidden" name="game_id" value={game.id} />
      {myNames.length > 0 && (
        <datalist id={nameListId}>
          {myNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      )}

      {capability.baseSelection && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-stone-200">
            {capability.baseSelection.labelKo}
          </legend>
          <div className="flex flex-wrap gap-3">
            {capability.baseSelection.options.map((option) => (
              <label
                key={option.slug}
                className="flex items-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-200"
              >
                <input
                  type="radio"
                  name="base_slug_ui"
                  checked={effectiveBaseSlug === option.slug}
                  onChange={() => setBaseSlug(option.slug)}
                />
                {option.labelKo}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {impliedExpansion && (
        <input type="hidden" name="expansion_ids" value={impliedExpansion.id} />
      )}

      {selectableExpansions.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-stone-200">
            {dict.expansionsUsed}
          </legend>
          <div className="flex flex-wrap gap-3">
            {selectableExpansions.map((expansion) => (
              <label
                key={expansion.id}
                className="flex items-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-200"
              >
                <input
                  type="checkbox"
                  name="expansion_ids"
                  value={expansion.id}
                  checked={expansionIds.includes(expansion.id)}
                  onChange={() => toggleExpansion(expansion.id)}
                />
                {pickLocalized(locale, expansion.name_ko, expansion.name_en)}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {capability.promoFactions && promoFactionsEnabled && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-200">
            <input
              type="checkbox"
              checked={promoFactionsOn}
              onChange={() =>
                setDraft((prev) => ({
                  ...prev,
                  promoFactionsOn: !prev.promoFactionsOn,
                }))
              }
            />
            {capability.promoFactions.labelKo}
          </label>
          <input
            type="hidden"
            name="include_promo_factions"
            value={promoFactionsOn ? "true" : "false"}
          />
        </div>
      )}

      {capability.hasMapSelection && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-stone-200">
            {dict.map}
          </legend>
          {capability.mapGroups && capability.mapGroups.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {capability.mapGroups.map((group) => (
                <label
                  key={group.slug}
                  className="flex items-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-200"
                >
                  <input
                    type="checkbox"
                    checked={enabledMapGroups.includes(group.slug)}
                    onChange={() => toggleMapGroup(group.slug)}
                  />
                  {group.labelKo}
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <select
              name="terraforming_mars_map_id"
              value={effectiveMapId ?? ""}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, mapId: e.target.value }))
              }
              required
              className="rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
            >
              <option value="">{dict.selectMap}</option>
              {availableMaps.map((m) => (
                <option key={m.id} value={m.id}>
                  {pickLocalized(locale, m.name_ko, m.name_en)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={selectRandomMap}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 transition-colors hover:bg-stone-800"
            >
              {dict.randomSelect}
            </button>
          </div>
        </fieldset>
      )}

      {capability.colonyDraw && coloniesEnabled && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-stone-200">
            {dict.colonies}
          </legend>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={drawColonies}
              disabled={colonies.length === 0}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {formatTemplate(dict.drawColoniesTemplate, {
                count: players.length + capability.colonyDraw.countOffset,
              })}
            </button>
            {colonies.length === 0 && (
              <span className="text-xs text-stone-500">
                {dict.noColoniesCatalog}
              </span>
            )}
          </div>
          {effectiveDrawnColonyIds.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {effectiveDrawnColonyIds.map((id) => {
                const colony = colonyById.get(id);
                return (
                  <span
                    key={id}
                    className="rounded-md border border-stone-700 bg-stone-950 px-3 py-1.5 text-xs text-stone-200"
                  >
                    {colony
                      ? pickLocalized(locale, colony.name_ko, colony.name_en)
                      : id}
                  </span>
                );
              })}
            </div>
          )}
          {effectiveDrawnColonyIds.map((id) => (
            <input key={id} type="hidden" name="colony_ids" value={id} />
          ))}
        </fieldset>
      )}

      <fieldset className="space-y-4">
        <div className="flex items-center justify-between">
          <legend className="text-sm font-medium text-stone-200">
            {dict.players}
          </legend>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={randomizeOrder}
              disabled={players.length < 2}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dict.randomizeOrder}
            </button>
            <button
              type="button"
              onClick={addPlayer}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 transition-colors hover:bg-stone-800"
            >
              {dict.addPlayer}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {players.map((row, index) => {
            const mcInScoreSection =
              capability.hasMegacredits && capability.scoreComponents;

            return (
              <div
                key={row.id}
                className="space-y-3 rounded-lg border border-stone-800 p-4"
              >
                <input type="hidden" name="player_ids" value={row.id} />

                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-4 shrink-0 text-center text-xs font-medium text-stone-500">
                    {index + 1}
                  </span>

                  {capability.playerColors && (
                    <div className="shrink-0 space-y-1">
                      <span className="block text-xs text-stone-400">
                        {dict.color}
                      </span>
                      <PlayerColorPicker
                        name={`player_color_${row.id}`}
                        value={colorByRow[row.id]}
                        options={colorOptionsForRow(row.id)}
                        onChange={(value) => setPlayerColor(row.id, value)}
                        triggerLabel={dict.selectColor}
                        invalid={colorErrorRowIds.has(row.id)}
                      />
                    </div>
                  )}

                  <div className="min-w-[9rem] flex-1 space-y-1">
                    <label
                      htmlFor={`${formId}-name-${row.id}`}
                      className="text-xs text-stone-400"
                    >
                      {dict.name}
                    </label>
                    <input
                      id={`${formId}-name-${row.id}`}
                      name={`player_name_${row.id}`}
                      type="text"
                      list={nameListId}
                      required
                      value={nameByRow[row.id] ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          nameByRow: {
                            ...prev.nameByRow,
                            [row.id]: e.target.value,
                          },
                        }))
                      }
                      placeholder={dict.namePlaceholder}
                      className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
                    />
                  </div>

                  <div className="w-24 shrink-0 space-y-1">
                    <label
                      htmlFor={`${formId}-tricode-${row.id}`}
                      className="text-xs text-stone-400"
                    >
                      {dict.tricode}
                    </label>
                    <input
                      id={`${formId}-tricode-${row.id}`}
                      name={`player_tricode_${row.id}`}
                      type="text"
                      maxLength={3}
                      pattern="[A-Za-z0-9]{3}"
                      value={tricodeByRow[row.id] ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          tricodeByRow: {
                            ...prev.tricodeByRow,
                            [row.id]: e.target.value,
                          },
                        }))
                      }
                      placeholder={dict.tricodePlaceholder}
                      className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-center text-sm uppercase tracking-widest text-stone-50 outline-none focus:border-amber-600"
                    />
                  </div>

                  {factionsEnabled && (
                    <div className="min-w-[10rem] flex-1 space-y-1">
                      <label className="text-xs text-stone-400">
                        {capability.factionLabel ?? "진영"}
                      </label>
                      {renderFactionSelect(row.id)}
                    </div>
                  )}

                  {!capability.scoreComponents && (
                    <div className="w-28 space-y-1">
                      <label
                        htmlFor={`${formId}-score-${row.id}`}
                        className="text-xs text-stone-400"
                      >
                        {dict.score}
                      </label>
                      <input
                        id={`${formId}-score-${row.id}`}
                        name={`player_score_${row.id}`}
                        type="number"
                        step="1"
                        required
                        value={scoreByRow[row.id] ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            scoreByRow: {
                              ...prev.scoreByRow,
                              [row.id]: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
                      />
                    </div>
                  )}

                  {capability.hasMegacredits && !mcInScoreSection && (
                    <div className="w-28 space-y-1">
                      <label
                        htmlFor={`${formId}-mc-${row.id}`}
                        className="text-xs text-stone-400"
                      >
                        {capability.megacreditsLabel ?? "메가크레딧"}
                      </label>
                      <input
                        id={`${formId}-mc-${row.id}`}
                        name={`player_mc_${row.id}`}
                        type="number"
                        step="1"
                        required
                        value={mcByRow[row.id] ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            mcByRow: {
                              ...prev.mcByRow,
                              [row.id]: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
                      />
                    </div>
                  )}

                  {capability.tiebreakerPriority && (
                    <label className="flex shrink-0 items-center gap-2 self-end rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-200">
                      <input
                        type="checkbox"
                        checked={tiebreakerByRow[row.id] ?? false}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tiebreakerByRow: {
                              ...prev.tiebreakerByRow,
                              [row.id]: e.target.checked,
                            },
                          }))
                        }
                      />
                      <input
                        type="hidden"
                        name={`player_tiebreaker_${row.id}`}
                        value={tiebreakerByRow[row.id] ? "true" : "false"}
                      />
                      {capability.tiebreakerPriority.labelKo}
                    </label>
                  )}

                  {players.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePlayer(row.id)}
                      className="ml-auto text-xs text-stone-500 hover:text-red-400"
                    >
                      {dict.remove}
                    </button>
                  )}
                </div>

                {capability.scoreComponents && (
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="grid min-w-full grid-cols-2 gap-3 sm:min-w-0 sm:flex-1 sm:grid-cols-4">
                      {activeScoreComponents.map((component) => (
                        <div key={component.key} className="space-y-1">
                          <label
                            htmlFor={`${formId}-${component.key}-${row.id}`}
                            className="text-xs text-stone-400"
                          >
                            {component.labelKo}
                          </label>
                          <input
                            id={`${formId}-${component.key}-${row.id}`}
                            name={`player_score_${component.key}_${row.id}`}
                            type="number"
                            step="1"
                            required
                            value={scoreValuesByRow[row.id]?.[component.key] ?? ""}
                            onChange={(e) =>
                              updateScoreValue(
                                row.id,
                                component.key,
                                e.target.value,
                              )
                            }
                            className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex shrink-0 gap-3">
                      <div className="w-24 space-y-1">
                        <span className="block text-xs text-stone-400">
                          {dict.total}
                        </span>
                        <div className="flex h-[38px] items-center justify-center rounded-md border border-stone-700 bg-stone-800/60 px-3 text-sm font-semibold text-stone-50">
                          {rowScoreTotal(row.id)}
                        </div>
                      </div>

                      {mcInScoreSection && (
                        <div className="w-28 space-y-1">
                          <label
                            htmlFor={`${formId}-mc-${row.id}`}
                            className="text-xs text-stone-400"
                          >
                            {capability.megacreditsLabel ?? "메가크레딧"}
                          </label>
                          <input
                            id={`${formId}-mc-${row.id}`}
                            name={`player_mc_${row.id}`}
                            type="number"
                            step="1"
                            required
                            value={mcByRow[row.id] ?? ""}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                mcByRow: {
                                  ...prev.mcByRow,
                                  [row.id]: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-md border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-50 outline-none focus:border-amber-600"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {colorErrorRowIds.size > 0 && (
        <p className="text-sm text-red-400">{dict.colorRequired}</p>
      )}

      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-amber-100 px-3 py-2 text-sm font-medium text-stone-950 transition-colors hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? dict.saving : dict.save}
      </button>
    </form>
  );
}
