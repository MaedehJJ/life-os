import { describe, expect, it } from "vitest";
import { bandLabel, bandOf, bandScore } from "@/lib/bands";
import { measure } from "@/lib/goal-math";
import { dayPlan } from "@/lib/training-plan";
import { currentStage, DUTCH_STAGES } from "@/lib/dutch-plan";

describe("goal bands", () => {
  it("reaching the low end of a range counts as full; the high end is flexibility", () => {
    const gym = { min: 2, max: 3 };
    expect(bandLabel(gym)).toBe("2–3");
    expect(bandScore(2, gym)).toBe(1);
    expect(bandScore(3, gym)).toBe(1);
    expect(bandScore(1, gym)).toBe(0.5);
    expect(bandScore(0, gym)).toBe(0);
  });

  it("reads the band from the goal and falls back when it's missing", () => {
    expect(bandOf({ targetMin: 2, targetMax: 3 }, { min: 9, max: 9 })).toEqual({ min: 2, max: 3 });
    expect(bandOf({ targetMin: 3, targetMax: null }, { min: 9, max: 9 })).toEqual({ min: 3, max: 3 });
    expect(bandOf(undefined, { min: 5, max: 7 })).toEqual({ min: 5, max: 7 });
    expect(bandLabel({ min: 3, max: 3 })).toBe("3");
  });

  it("minute goals sum, everything else counts rows", () => {
    expect(measure({ unit: "min" })).toBe("sum");
    expect(measure({ unit: "runs" })).toBe("count");
    expect(measure({ unit: null })).toBe("count");
  });
});

describe("training plan", () => {
  it("has strength A Mon + B Wed and runs Tue + Fri, every week", () => {
    for (const week of [1, 4, 12]) {
      const days = [1, 2, 3, 4, 5, 6, 7].map((d) => dayPlan(week, d));
      expect(days.map((d) => d.kind)).toEqual(["A", "run", "B", "rest", "run", "rest", "rest"]);
    }
  });
});

describe("Dutch stages", () => {
  it("the current stage is the first one not fully ticked", () => {
    expect(currentStage([])?.key).toBe(DUTCH_STAGES[0].key);
    const first = DUTCH_STAGES[0];
    expect(currentStage([...first.steps.map((s) => s.key), first.task.key])?.key).toBe(DUTCH_STAGES[1].key);
  });
});
