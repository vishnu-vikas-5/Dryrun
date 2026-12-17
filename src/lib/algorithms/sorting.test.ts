import { describe, expect, it } from "vitest";
import { SORTS, SORT_ORDER, randomArray } from "./sorting";

describe("sorting step recorders", () => {
  for (const id of SORT_ORDER) {
    it(`${id} ends with a sorted array and every index marked sorted`, () => {
      for (let t = 0; t < 20; t++) {
        const input = randomArray(1 + Math.floor(Math.random() * 30));
        const steps = SORTS[id].run(input);
        const last = steps[steps.length - 1];
        expect(last.array).toEqual([...input].sort((a, b) => a - b));
        expect(new Set(last.sorted).size).toBe(input.length);
        // every step points at a real line of the shown code
        const lines = SORTS[id].code.split("\n").length;
        for (const s of steps) {
          expect(s.line).toBeGreaterThan(0);
          expect(s.line).toBeLessThanOrEqual(lines);
        }
      }
    });
  }

  it("does not mutate its input", () => {
    const input = [3, 1, 2];
    SORTS.quick.run(input);
    expect(input).toEqual([3, 1, 2]);
  });
});
