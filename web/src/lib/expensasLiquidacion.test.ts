import { describe, expect, test } from "vitest";
import { calcularExpensasLiquidacion } from "./expensasLiquidacion";
import type { Expense, UserProfile } from "../types";

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: "x",
    description: "Gasto",
    category: "OTRO",
    providerName: "",
    amount: 100,
    receiptUrl: "",
    status: "VERIFICADO",
    createdByUid: "admin",
    createdAt: new Date(2026, 9, 15), // 2026-10-15 en hora local — ver nota en period.ts
    ...overrides,
  };
}

function resident(overrides: Partial<UserProfile>): UserProfile {
  return {
    uid: "u1",
    fullName: "Propietario",
    email: "",
    role: "PROPIETARIO",
    buildingId: "b1",
    unitId: "",
    expensesAmount: 0,
    floor: "1",
    letter: "A",
    coefficient: 10,
    ...overrides,
  };
}

describe("calcularExpensasLiquidacion", () => {
  test("reparte los gastos comunes del período según el coeficiente de cada uno", () => {
    const expenses = [expense({ amount: 10000 })];
    const residents = [
      resident({ uid: "u1", coefficient: 30 }),
      resident({ uid: "u2", coefficient: 70 }),
    ];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.gastosComunes).toBe(10000);
    expect(r.perTenant).toEqual({ u1: 3000, u2: 7000 });
    expect(r.missingCoefficients).toEqual([]);
  });

  test("un gasto imputado a un inquilino no entra en gastosComunes, se le suma completo sólo a él", () => {
    const expenses = [
      expense({ amount: 10000 }),
      expense({ amount: 500, imputedToUid: "u1" }),
    ];
    const residents = [
      resident({ uid: "u1", coefficient: 50 }),
      resident({ uid: "u2", coefficient: 50 }),
    ];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.gastosComunes).toBe(10000);
    expect(r.perTenant.u1).toBe(5500); // 5000 de prorrateo + 500 individual
    expect(r.perTenant.u2).toBe(5000); // nada de lo individual de u1
  });

  test("si falta el coeficiente de algún propietario con unidad asignada, no calcula nada", () => {
    const expenses = [expense({ amount: 10000 })];
    const residents = [
      resident({ uid: "u1", coefficient: 50 }),
      resident({ uid: "u2", coefficient: undefined }),
    ];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.missingCoefficients).toEqual([{ uid: "u2", fullName: "Propietario" }]);
    expect(r.perTenant).toEqual({});
  });

  test("un propietario sin piso/letra (sin unidad asignada todavía) no bloquea ni se calcula", () => {
    const expenses = [expense({ amount: 10000 })];
    const residents = [
      resident({ uid: "u1", coefficient: 100 }),
      resident({ uid: "u2", coefficient: undefined, floor: "", letter: "" }),
    ];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.missingCoefficients).toEqual([]);
    expect(r.perTenant).toEqual({ u1: 10000 });
  });

  test("sólo entran los gastos VERIFICADO del período pedido", () => {
    const expenses = [
      expense({ amount: 10000, status: "VERIFICADO" }),
      expense({ amount: 999, status: "BLOQUEADO" }),
      expense({ amount: 999, createdAt: new Date(2026, 8, 30) }), // otro período
    ];
    const residents = [resident({ uid: "u1", coefficient: 100 })];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.gastosComunes).toBe(10000);
  });

  test("no le liquida expensas a un INQUILINO aunque tenga unidad y coeficiente cargados", () => {
    const expenses = [expense({ amount: 10000 })];
    const residents = [
      resident({ uid: "dueño", coefficient: 50 }),
      resident({ uid: "ocupante", role: "INQUILINO", coefficient: 50 }),
    ];
    const result = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(result.perTenant).toEqual({ dueño: 5000 });
  });
});
