import { describe, expect, it } from "vitest";
import type { GameCapability } from "./capabilities";
import { assignRanks, isTie, type RankablePlayer } from "./ranking";

function player(
  id: string,
  score: number,
  overrides: Partial<RankablePlayer> = {},
): RankablePlayer {
  return { id, score, megacredits: null, tiebreakerPriority: false, ...overrides };
}

const NO_TIEBREAK: GameCapability = { hasFactions: false };
const DUNE_LIKE: GameCapability = { hasFactions: false, tiebreakerPriority: { labelKo: "x" } };

describe("isTie", () => {
  it("다른 점수는 동점이 아니다", () => {
    expect(isTie(player("a", 10), player("b", 9), NO_TIEBREAK)).toBe(false);
  });

  it("MC가 없는 게임은 점수만 같으면 동점이다", () => {
    expect(isTie(player("a", 10), player("b", 10), NO_TIEBREAK)).toBe(true);
  });

  it("MC가 있는 게임은 점수가 같아도 MC가 다르면 동점이 아니다", () => {
    const a = player("a", 10, { megacredits: 5 });
    const b = player("b", 10, { megacredits: 3 });
    expect(isTie(a, b, NO_TIEBREAK)).toBe(false);
  });

  it("tiebreakerPriority capability가 있으면 점수가 같아도 체크 여부가 다르면 동점이 아니다", () => {
    const a = player("a", 10, { tiebreakerPriority: true });
    const b = player("b", 10, { tiebreakerPriority: false });
    expect(isTie(a, b, DUNE_LIKE)).toBe(false);
  });

  it("tiebreakerPriority capability가 있어도 둘 다 체크 안 했으면 동점이다", () => {
    expect(isTie(player("a", 10), player("b", 10), DUNE_LIKE)).toBe(true);
  });

  it("tiebreakerPriority capability가 없는 게임은 체크 필드를 무시한다", () => {
    const a = player("a", 10, { tiebreakerPriority: true });
    const b = player("b", 10, { tiebreakerPriority: false });
    expect(isTie(a, b, NO_TIEBREAK)).toBe(true);
  });
});

describe("assignRanks", () => {
  it("점수 내림차순으로 순위를 매긴다", () => {
    const ranks = assignRanks(
      [player("a", 10), player("b", 30), player("c", 20)],
      NO_TIEBREAK,
    );
    expect(ranks.get("b")).toBe(1);
    expect(ranks.get("c")).toBe(2);
    expect(ranks.get("a")).toBe(3);
  });

  it("동점자는 같은 순위를 받고 다음 순위를 건너뛴다(1224 방식)", () => {
    const ranks = assignRanks(
      [player("a", 10), player("b", 10), player("c", 5)],
      NO_TIEBREAK,
    );
    expect(ranks.get("a")).toBe(1);
    expect(ranks.get("b")).toBe(1);
    expect(ranks.get("c")).toBe(3);
  });

  it("MC 타이브레이커: 점수가 같으면 MC가 높은 쪽이 더 높은 등수를 받는다", () => {
    const ranks = assignRanks(
      [
        player("a", 10, { megacredits: 5 }),
        player("b", 10, { megacredits: 9 }),
      ],
      NO_TIEBREAK,
    );
    expect(ranks.get("b")).toBe(1);
    expect(ranks.get("a")).toBe(2);
  });

  it("듄: 체크한 플레이어가 점수가 같은 상대보다 높은 등수를 받는다", () => {
    const ranks = assignRanks(
      [
        player("a", 10, { tiebreakerPriority: false }),
        player("b", 10, { tiebreakerPriority: true }),
        player("c", 5),
      ],
      DUNE_LIKE,
    );
    expect(ranks.get("b")).toBe(1);
    expect(ranks.get("a")).toBe(2);
    expect(ranks.get("c")).toBe(3);
  });

  it("듄: 둘 다 체크 안 했으면 여전히 같은 등수로 묶인다", () => {
    const ranks = assignRanks(
      [player("a", 10), player("b", 10)],
      DUNE_LIKE,
    );
    expect(ranks.get("a")).toBe(1);
    expect(ranks.get("b")).toBe(1);
  });
});
