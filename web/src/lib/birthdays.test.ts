import { describe, expect, test } from "vitest";
import { daysUntilNextBirthday, isBirthdayToday, sortByUpcomingBirthday } from "./birthdays";
import type { ResidentProfile } from "../types";

describe("daysUntilNextBirthday", () => {
  test("es 0 cuando el cumpleaños es hoy", () => {
    const today = new Date(2026, 5, 15); // 15 de junio de 2026
    const birthDate = new Date(1990, 5, 15);
    expect(daysUntilNextBirthday(birthDate, today)).toBe(0);
  });

  test("cuenta los días cuando el cumpleaños todavía no pasó este año", () => {
    const today = new Date(2026, 5, 15);
    const birthDate = new Date(1990, 5, 20); // 5 días después
    expect(daysUntilNextBirthday(birthDate, today)).toBe(5);
  });

  test("salta al año que viene cuando el cumpleaños ya pasó este año", () => {
    const today = new Date(2026, 5, 15); // 15 de junio
    const birthDate = new Date(1990, 0, 10); // 10 de enero — ya pasó
    // Del 15/jun al 10/ene siguiente: 16 (resto de junio) + jul(31)+ago(31)+sep(30)+oct(31)+nov(30)+dic(31) + 10
    expect(daysUntilNextBirthday(birthDate, today)).toBe(209);
  });

  test("funciona para un cumpleaños 29 de febrero contra un año no bisiesto (no debería tirar error)", () => {
    const today = new Date(2026, 0, 1);
    const birthDate = new Date(1992, 1, 29);
    expect(() => daysUntilNextBirthday(birthDate, today)).not.toThrow();
  });
});

describe("isBirthdayToday", () => {
  test("true cuando mes y día coinciden, sin importar el año", () => {
    expect(isBirthdayToday(new Date(1985, 2, 10), new Date(2026, 2, 10))).toBe(true);
  });

  test("false cuando el día no coincide", () => {
    expect(isBirthdayToday(new Date(1985, 2, 10), new Date(2026, 2, 11))).toBe(false);
  });
});

describe("sortByUpcomingBirthday", () => {
  test("ordena por el más próximo primero y descarta los sin fecha", () => {
    const today = new Date(2026, 5, 1); // 1 de junio
    const profiles: ResidentProfile[] = [
      { uid: "a", fullName: "Lejano", photoUrl: "", birthDate: new Date(1990, 11, 25) }, // 25 dic
      { uid: "b", fullName: "Cercano", photoUrl: "", birthDate: new Date(1990, 5, 5) }, // 5 jun
      { uid: "c", fullName: "Sin fecha", photoUrl: "", birthDate: null },
    ];
    const result = sortByUpcomingBirthday(profiles, today);
    expect(result.map((r) => r.profile.fullName)).toEqual(["Cercano", "Lejano"]);
    expect(result[0].daysUntil).toBe(4);
  });
});
