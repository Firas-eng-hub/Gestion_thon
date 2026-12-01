import { describe, expect, it } from "vitest";
import { nextChariot } from "./entryForm";

describe("nextChariot", () => {
  it("ajoute 1 au numéro", () => {
    expect(nextChariot("12")).toBe("13");
    expect(nextChariot(" 9 ")).toBe("10");
  });
  it("garde le préfixe et les zéros", () => {
    expect(nextChariot("C-07")).toBe("C-08");
    expect(nextChariot("A099")).toBe("A100");
  });
  it("vide si pas de numéro final", () => {
    expect(nextChariot(undefined)).toBe("");
    expect(nextChariot("")).toBe("");
    expect(nextChariot("bis")).toBe("");
  });
});
