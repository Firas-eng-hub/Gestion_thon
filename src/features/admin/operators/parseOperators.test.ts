import { describe, expect, test } from "vitest";
import { asMatricule, parseOperators } from "./parseOperators";

describe("import des opérants", () => {
  test("formats courants d'Excel", () => {
    const text = [
      "N°\tMatricule\tNom\tPrénom\tSite",
      "1\t6083\tDhahri\tFathia\t2",
      "2\t6 501\tJlassi\tLamia\t1",
      "3\t6502.0\tBen Ali\tSonia\t1",
      "",
      "4\t\tSans\tMatricule\t1",
      "5\t6083\tDhahri\tFathia B.\t2",
    ].join("\r\n");
    const r = parseOperators(text);
    expect(r.rows).toEqual([
      { matricule: "6083", fullName: "Dhahri Fathia B." },
      { matricule: "6501", fullName: "Jlassi Lamia" },
      { matricule: "6502", fullName: "Ben Ali Sonia" },
    ]);
    expect(r.duplicates).toBe(1);
    expect(r.rejected).toHaveLength(1);
  });

  test("sans en-tête : nom avant le matricule, point-virgule, espaces", () => {
    const r = parseOperators("Fathia Dhahri\t6083\n6501;Lamia Jlassi\n7001 Sonia Ben Ali\n12\t7002\tMona Trabelsi");
    expect(r.rows.map((x) => x.matricule)).toEqual(["6083", "6501", "7001", "7002"]);
    expect(r.rows[0].fullName).toBe("Fathia Dhahri");
    expect(r.rows[3].fullName).toBe("Mona Trabelsi");
    expect(r.rejected).toEqual([]);
  });

  test("matricule", () => {
    expect(asMatricule("MAT 6083")).toBe("6083");
    expect(asMatricule("6 083")).toBe("6083");
    expect(asMatricule("T001")).toBeNull();
  });
});
