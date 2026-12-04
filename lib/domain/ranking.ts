import type { GameCapability } from "./capabilities";

/**
 * 순위를 매기는 데 필요한 최소 플레이어 정보. actions.ts의 ParsedPlayer가
 * 이 모양을 포함하므로 그대로 넘길 수 있다.
 */
export interface RankablePlayer {
  id: string;
  score: number;
  megacredits: number | null;
  tiebreakerPriority: boolean;
}

/**
 * 두 플레이어가 같은 순위를 받아야 하는지(완전히 동점인지) 판단한다.
 * 점수가 다르면 항상 동점이 아니다. 점수가 같을 때, 둘 다 megacredits(MC)
 * 값을 가진 게임(테라포밍 마스, 윙스팬의 "남은 먹이 토큰")이면 MC까지
 * 같아야 동점으로 본다. MC가 없는 게임(듄/SETI)은 megacredits가 항상
 * null이라 이 비교가 적용되지 않는다.
 * 게임이 tiebreakerPriority capability를 가지면(듄: 임페리움), 점수(와
 * 필요 시 MC)가 같아도 동점 우선순위 체크 여부가 서로 다르면 동점으로
 * 보지 않는다 — 체크된 쪽이 더 높은 등수를 받는다
 * (docs/games/dune-imperium.md 참고).
 */
export function isTie(
  a: RankablePlayer,
  b: RankablePlayer,
  capability: GameCapability,
): boolean {
  if (a.score !== b.score) return false;
  if (a.megacredits !== null && b.megacredits !== null) {
    if (a.megacredits !== b.megacredits) return false;
  }
  if (capability.tiebreakerPriority && a.tiebreakerPriority !== b.tiebreakerPriority) {
    return false;
  }
  return true;
}

/**
 * 점수(그리고 필요 시 megacredits/동점 우선순위) 내림차순 표준 경쟁
 * 순위(1224 방식): 동점자는 같은 순위를 받고, 다음 순위는 동점자 수만큼
 * 건너뛴다.
 */
export function assignRanks<T extends RankablePlayer>(
  players: T[],
  capability: GameCapability,
): Map<string, number> {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.megacredits !== null && b.megacredits !== null && a.megacredits !== b.megacredits) {
      return b.megacredits - a.megacredits;
    }
    if (capability.tiebreakerPriority && a.tiebreakerPriority !== b.tiebreakerPriority) {
      return a.tiebreakerPriority ? -1 : 1;
    }
    return 0;
  });
  const ranks = new Map<string, number>();

  sorted.forEach((player, index) => {
    if (index > 0 && isTie(sorted[index - 1], player, capability)) {
      ranks.set(player.id, ranks.get(sorted[index - 1].id)!);
    } else {
      ranks.set(player.id, index + 1);
    }
  });

  return ranks;
}
