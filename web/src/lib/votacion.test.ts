import { describe, expect, test } from "vitest";
import { tallyVote } from "./votacion";

// Edificio de prueba: 4 unidades con coeficientes 40 + 30 + 20 + 10 = 100.

describe("tallyVote — doble mayoría (art. 2060 CCyC)", () => {
  test("aprueba cuando la opción supera la mitad de unidades y de coeficientes", () => {
    const r = tallyVote(
      [
        { optionIndex: 0, coefficient: 40 },
        { optionIndex: 0, coefficient: 20 },
        { optionIndex: 0, coefficient: 10 },
        { optionIndex: 1, coefficient: 30 },
      ],
      2,
      4,
      100
    );
    expect(r.options[0]).toMatchObject({ units: 3, coefficient: 70, approved: true });
    expect(r.approvedIndex).toBe(0);
  });

  test("NO aprueba con mayoría de unidades pero no de coeficientes", () => {
    // 3 de 4 unidades, pero sólo 40 de 100 de coeficiente
    const r = tallyVote(
      [
        { optionIndex: 0, coefficient: 20 },
        { optionIndex: 0, coefficient: 10 },
        { optionIndex: 0, coefficient: 10 },
        { optionIndex: 1, coefficient: 60 },
      ],
      2,
      4,
      100
    );
    expect(r.options[0].approved).toBe(false);
    expect(r.options[1].approved).toBe(false);
    expect(r.approvedIndex).toBeNull();
  });

  test("NO aprueba con mayoría de coeficientes pero no de unidades", () => {
    const r = tallyVote([{ optionIndex: 0, coefficient: 70 }], 2, 4, 100);
    expect(r.options[0]).toMatchObject({ units: 1, coefficientPct: 70, approved: false });
  });

  test("la mayoría se mide contra el total del edificio, no contra los votos emitidos", () => {
    // Votaron 2 de 4 unidades y las dos eligieron la opción 0: es el 100 % de lo
    // emitido, pero sólo la mitad justa de las unidades — no alcanza.
    const r = tallyVote(
      [
        { optionIndex: 0, coefficient: 40 },
        { optionIndex: 0, coefficient: 30 },
      ],
      2,
      4,
      100
    );
    expect(r.options[0]).toMatchObject({ unitsPct: 50, approved: false });
  });

  test("exactamente la mitad no alcanza: hace falta más de la mitad", () => {
    const r = tallyVote(
      [
        { optionIndex: 0, coefficient: 30 },
        { optionIndex: 0, coefficient: 20 },
      ],
      2,
      4,
      100
    );
    expect(r.options[0].approved).toBe(false);
  });

  test("ignora índices fuera de rango y votos sin coeficiente no suman peso", () => {
    const r = tallyVote([{ optionIndex: 5, coefficient: 40 }, { optionIndex: 1 }], 2, 4, 100);
    expect(r.votedUnits).toBe(1);
    expect(r.options[1]).toMatchObject({ units: 1, coefficient: 0 });
  });

  test("suma coeficientes decimales sin error de coma flotante", () => {
    const r = tallyVote(
      [
        { optionIndex: 0, coefficient: 2.35 },
        { optionIndex: 0, coefficient: 4.1 },
      ],
      1,
      2,
      6.45
    );
    expect(r.options[0].coefficient).toBe(6.45);
    expect(r.options[0].approved).toBe(true);
  });
});
