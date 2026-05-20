import { describe, expect, it } from "vitest";
import { createDeterministicBotPlan, parseBotPlan } from "./bots";

describe("bot setup planning", () => {
  it("creates a deterministic legal plan when AI is unavailable", () => {
    const plan = createDeterministicBotPlan({ budget: 12 });

    expect(plan.purchases).toEqual(["queen", "bishop"]);
    expect(plan.placements).toEqual([
      { type: "king", localSquare: "e1" },
      { type: "queen", localSquare: "d1" },
      { type: "bishop", localSquare: "c1" },
    ]);
  });

  it("rejects malformed AI bot plans so callers can fall back safely", () => {
    expect(parseBotPlan('{"purchases":["dragon"],"placements":[]}')).toBeNull();
    expect(
      parseBotPlan(
        '{"purchases":["rook"],"placements":[{"type":"king","localSquare":"e1"},{"type":"rook","localSquare":"a1"}]}',
      ),
    ).toEqual({
      purchases: ["rook"],
      placements: [
        { type: "king", localSquare: "e1" },
        { type: "rook", localSquare: "a1" },
      ],
    });
  });
});
