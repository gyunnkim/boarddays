"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Badge } from "@/components/badge";
import type { Locale } from "@/lib/i18n/config";
import { pickLocalized } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { formatTemplate } from "@/lib/i18n/format";
import type { MatchHistoryEntry } from "@/lib/domain/match-history";
import { deleteMatch } from "@/app/dashboard/matches/actions";

const PAGE_SIZE = 20;

function formatDate(playedAt: string) {
  return playedAt.replaceAll("-", ".");
}

/**
 * 매치 하나를 삭제하는 버튼. 목록 항목마다 독립된 컴포넌트 인스턴스로
 * 렌더링해야 useActionState를 map 콜백 안에서 직접 호출하지 않을 수 있다
 * (훅은 각 컴포넌트의 최상위에서만 호출해야 한다).
 */
function DeleteMatchButton({
  matchId,
  dict,
}: {
  matchId: string;
  dict: Dictionary;
}) {
  const [state, action, pending] = useActionState(deleteMatch, undefined);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(dict.dashboard.deleteConfirm)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="match_id" value={matchId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs text-stone-500 transition-colors hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? dict.dashboard.deleting : dict.dashboard.delete}
      </button>
      {state?.error && <p className="mt-1 text-xs text-red-400">{state.error}</p>}
    </form>
  );
}

export function MatchHistoryList({
  entries,
  locale,
  dict,
}: {
  entries: MatchHistoryEntry[];
  locale: Locale;
  dict: Dictionary;
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleEntries = entries.slice(0, visibleCount);
  const hasMore = visibleCount < entries.length;

  return (
    <>
      <ul className="mt-4 space-y-3">
        {visibleEntries.map((entry) => {
          const lastRank =
            entry.players[entry.players.length - 1]?.rank ?? entry.myRank;
          const cardTone =
            entry.myRank === 1
              ? "border-l-4 border-l-blue-500 border-y border-r border-stone-800 bg-blue-500/10"
              : entry.myRank === lastRank
                ? "border-l-4 border-l-red-500 border-y border-r border-stone-800 bg-red-500/10"
                : "border-l-4 border-l-yellow-500 border-y border-r border-stone-800 bg-yellow-500/10";

          return (
            <li key={entry.matchId} className={`rounded-xl p-4 sm:p-5 ${cardTone}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>
                    {pickLocalized(locale, entry.game.nameKo, entry.game.nameEn)}
                  </Badge>
                  {entry.expansions.map((expansion) => (
                    <Badge key={expansion.id}>
                      {pickLocalized(locale, expansion.nameKo, expansion.nameEn)}
                    </Badge>
                  ))}
                  {entry.map && (
                    <Badge tone="map">
                      {pickLocalized(locale, entry.map.nameKo, entry.map.nameEn)}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-stone-500">
                    {formatDate(entry.playedAt)}
                  </span>
                  {entry.isOwner && (
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/dashboard/matches/${entry.matchId}/edit`}
                        className="text-xs text-stone-500 transition-colors hover:text-stone-200"
                      >
                        {dict.dashboard.edit}
                      </Link>
                      <DeleteMatchButton matchId={entry.matchId} dict={dict} />
                    </div>
                  )}
                </div>
              </div>
              <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                {entry.players.map((player, index) => (
                  <li
                    key={`${entry.matchId}-${index}-${player.name}`}
                    className={
                      player.isMe
                        ? "flex items-center gap-1.5 font-medium text-stone-50"
                        : "flex items-center gap-1.5 text-stone-400"
                    }
                  >
                    <span
                      className={
                        player.isWin ? "text-emerald-400" : "text-stone-500"
                      }
                    >
                      {formatTemplate(dict.dashboard.rankTemplate, {
                        n: player.rank,
                      })}
                    </span>
                    <span>{player.name}</span>
                    {player.faction && (
                      <span className="text-xs text-stone-500">
                        (
                        {pickLocalized(
                          locale,
                          player.faction.nameKo,
                          player.faction.nameEn,
                        )}
                        )
                      </span>
                    )}
                    <span>
                      {formatTemplate(dict.dashboard.scoreTemplate, {
                        n: player.score,
                      })}
                    </span>
                    {player.isMe && <Badge>{dict.dashboard.you}</Badge>}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className="rounded-md border border-stone-800 px-4 py-2 text-sm font-medium text-stone-300 transition-colors hover:border-stone-700 hover:text-stone-50"
          >
            {dict.dashboard.loadMore}
          </button>
        </div>
      )}
    </>
  );
}
