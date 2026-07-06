import { describe, expect, test } from "bun:test";
import { buildPrompt } from "../src/prompt";

describe("buildPrompt", () => {
  test("returns no prompt for the baseline arm", () => {
    expect(buildPrompt("none", {})).toBeUndefined();
  });

  test("adds only supplied context", () => {
    const prompt = buildPrompt("context", { question: "Where do you live?", terms: ["Ha Noi"] });
    expect(prompt).toContain("Where do you live?");
    expect(prompt).toContain("Ha Noi");
    expect(prompt).toContain("Um, I I think");
  });
});
