import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getGameCapability } from "@/lib/domain/capabilities";
import { MatchForm, type DraftState, type PlayerRow } from "../../new/[gameSlug]/match-form";
import { updateMatch } from "../../actions";
import { getLocale } from "@/lib/i18n/get-locale";
import { getDictionary } from "@/lib/i18n/dictionary";
import { pickLocalized } from "@/lib/i18n/config";

export default async function EditMatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const supabase = await createClient();
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select(
      "id, user_id, game_id, include_promo_factions, terraforming_mars_map_id",
    )
    .eq("id", matchId)
    .maybeSingle();

  // RLS상 소유자가 아닌 매치는 아예 조회되지 않는다(null). 이름+트라이코드로만
  // 열람 가능한 남의 매치를 수정하려는 시도도 여기서 걸러진다 — 수정/삭제는
  // 매치를 기록한 계정만 가능하다(README 원칙).
  if (matchError || !match || match.user_id !== user.id) {
    redirect("/dashboard");
  }

  const { data: game, error: gameError } = await supabase
    .from("games")
    .select("id, slug, name_ko, name_en")
    .eq("id", match.game_id)
    .single();

  const capability = game ? getGameCapability(game.slug) : null;
  if (gameError || !game || !capability) {
    redirect("/dashboard");
  }

  const [
    { data: expansions, error: expansionsError },
    factionsResult,
    { data: profile, error: profileError },
    mapsResult,
    coloniesResult,
    { data: matchPlayers, error: matchPlayersError },
    { data: matchExpansions, error: matchExpansionsError },
    matchColoniesResult,
  ] = await Promise.all([
    supabase
      .from("expansions")
      .select("id, slug, name_ko, name_en")
      .eq("game_id", game.id)
      .order("sort_order", { ascending: true, nullsFirst: false })
      .order("slug"),
    capability.hasFactions
      ? supabase
          .from("player_factions")
          .select(
            "id, expansion_id, group_slug, group_name_ko, group_name_en, slug, name_ko, name_en",
          )
          .eq("game_id", game.id)
          .order("group_slug")
          .order("name_en")
      : Promise.resolve({ data: [], error: null }),
    supabase.from("profiles").select("display_name, tricode").maybeSingle(),
    capability.hasMapSelection
      ? supabase
          .from("terraforming_mars_maps")
          .select("id, map_group_slug, slug, name_ko, name_en")
          .order("slug")
      : Promise.resolve({ data: [], error: null }),
    capability.colonyDraw
      ? supabase
          .from("terraforming_mars_colonies")
          .select("id, slug, name_ko, name_en")
          .order("slug")
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("match_players")
      .select("id, name, tricode, score, score_breakdown, faction_id, color, megacredits")
      .eq("match_id", matchId),
    supabase.from("match_expansions").select("expansion_id").eq("match_id", matchId),
    capability.colonyDraw
      ? supabase
          .from("match_terraforming_mars_colonies")
          .select("colony_id")
          .eq("match_id", matchId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (
    expansionsError ||
    factionsResult.error ||
    profileError ||
    mapsResult.error ||
    coloniesResult.error ||
    matchPlayersError ||
    matchExpansionsError ||
    matchColoniesResult.error
  ) {
    throw new Error("매치 정보를 불러오지 못했습니다.");
  }

  const myNames = profile?.display_name ? [profile.display_name] : [];
  const myTricode = profile?.tricode ?? null;

  const maps = mapsResult.data ?? [];
  const selectedMap = match.terraforming_mars_map_id
    ? maps.find((m) => m.id === match.terraforming_mars_map_id)
    : undefined;

  const players: PlayerRow[] = (matchPlayers ?? []).map((p) => ({ id: p.id }));

  const scoreValuesByRow: Record<string, Record<string, string>> = {};
  const scoreByRow: Record<string, string> = {};
  const mcByRow: Record<string, string> = {};
  const nameByRow: Record<string, string> = {};
  const tricodeByRow: Record<string, string> = {};
  const factionByRow: Record<string, string> = {};
  const colorByRow: Record<string, string> = {};

  for (const p of matchPlayers ?? []) {
    nameByRow[p.id] = p.name;
    tricodeByRow[p.id] = p.tricode ?? "";
    if (p.faction_id) factionByRow[p.id] = p.faction_id;
    if (p.color) colorByRow[p.id] = p.color;
    if (p.megacredits !== null) mcByRow[p.id] = String(p.megacredits);

    if (capability.scoreComponents) {
      const breakdown = (p.score_breakdown ?? {}) as Record<string, number>;
      scoreValuesByRow[p.id] = Object.fromEntries(
        Object.entries(breakdown).map(([key, value]) => [key, String(value)]),
      );
    } else {
      scoreByRow[p.id] = String(p.score);
    }
  }

  // 베이스 선택(듄의 "듄: 임페리움"/"듄 임페리움: 봉기")은 DB에 저장하지
  // 않으므로 원래 어떤 베이스로 기록했는지 복원할 수 없다 — 기본 베이스로
  // 되돌리고, 그 베이스에서 쓰던 확장팩은 체크박스에 그대로 남아 있다
  // (docs/games/dune-imperium.md "알려진 제약" 참고).
  const initialDraft: DraftState = {
    expansionIds: (matchExpansions ?? []).map((e) => e.expansion_id),
    baseSlug: capability.baseSelection?.options[0]?.slug ?? null,
    players,
    factionByRow,
    colorByRow,
    mapId: match.terraforming_mars_map_id,
    enabledMapGroups: selectedMap?.map_group_slug ? [selectedMap.map_group_slug] : [],
    promoFactionsOn: match.include_promo_factions,
    drawnColonyIds: (matchColoniesResult.data ?? []).map((c) => c.colony_id),
    scoreValuesByRow,
    nameByRow,
    tricodeByRow,
    scoreByRow,
    mcByRow,
    tiebreakerByRow: {},
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-stone-50">
          {dict.editMatch.title} · {pickLocalized(locale, game.name_ko, game.name_en)}
        </h1>
        <p className="mt-1 text-sm text-stone-400">{dict.editMatch.fillHint}</p>
      </div>

      <MatchForm
        game={game}
        expansions={expansions ?? []}
        factions={factionsResult.data ?? []}
        maps={maps}
        colonies={coloniesResult.data ?? []}
        capability={capability}
        myNames={myNames}
        myTricode={myTricode}
        defaultExpansionIds={[]}
        locale={locale}
        dict={dict.matchForm}
        action={updateMatch.bind(null, matchId)}
        mode="edit"
        initialDraft={initialDraft}
      />
    </div>
  );
}
