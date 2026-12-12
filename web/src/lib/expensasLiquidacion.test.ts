import { describe, expect, test } from "vitest";
import { calcularExpensasLiquidacion } from "./expensasLiquidacion";
import type { Expense, UserProfile } from "../types";
import type { TenantLiquidacion } from "./expensasLiquidacion";

function totals(perTenant: Record<string, TenantLiquidacion>): Record<string, number> {
  return Object.fromEntries(Object.entries(perTenant).map(([uid, t]) => [uid, t.total]));
}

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
    expect(totals(r.perTenant)).toEqual({ u1: 3000, u2: 7000 });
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
    expect(r.perTenant.u1.total).toBe(5500); // 5000 de prorrateo + 500 individual
    expect(r.perTenant.u2.total).toBe(5000); // nada de lo individual de u1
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
    expect(totals(r.perTenant)).toEqual({ u1: 10000 });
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
    expect(totals(result.perTenant)).toEqual({ dueño: 5000 });
  });

  test("un gasto imputado a un INQUILINO se le suma al propietario de su misma unidad", () => {
    const expenses = [expense({ amount: 10000 }), expense({ amount: 500, imputedToUid: "ocupante" })];
    const residents = [
      resident({ uid: "ocupante", role: "INQUILINO", floor: "4", letter: "b " }),
      resident({ uid: "otro", coefficient: 50, floor: "4", letter: "A" }),
      resident({ uid: "dueño", coefficient: 50, floor: "4", letter: "B" }),
    ];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(totals(r.perTenant)).toEqual({ otro: 5000, dueño: 5500 });
    expect(r.perTenant.dueño.individual).toBe(500);
    expect(r.gastosSinPropietario).toEqual([]);
  });

  test("un gasto individual sin propietario a quien cobrarle se informa, no se pierde en silencio", () => {
    const huerfano = expense({ id: "g1", amount: 500, imputedToUid: "ocupante" });
    const sinUnidad = expense({ id: "g2", amount: 300, imputedToUid: "nuevo" });
    const deBaja = expense({ id: "g3", amount: 200, imputedToUid: "ya-no-existe" });
    const residents = [
      resident({ uid: "dueño", coefficient: 100, floor: "4", letter: "B" }),
      resident({ uid: "ocupante", role: "INQUILINO", floor: "5", letter: "C" }),
      resident({ uid: "nuevo", role: "INQUILINO", floor: "", letter: "" }),
    ];
    const r = calcularExpensasLiquidacion([huerfano, sinUnidad, deBaja], residents, "2026-10");
    expect(r.gastosSinPropietario.map((e) => e.id)).toEqual(["g1", "g2", "g3"]);
    expect(totals(r.perTenant)).toEqual({ dueño: 0 });
  });

});

describe("calcularExpensasLiquidacion — fondo de reserva (art. 2050 CCyC)", () => {
  test("suma el % sólo sobre la parte prorrateada, no sobre lo imputado individualmente", () => {
    const expenses = [
      expense({ amount: 10000 }),
      expense({ amount: 1000, imputedToUid: "u1" }),
    ];
    const residents = [resident({ uid: "u1", coefficient: 50 }), resident({ uid: "u2", coefficient: 50 })];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10", 10);
    expect(r.perTenant.u1).toEqual({ share: 5000, reserveContribution: 500, individual: 1000, total: 6500 });
    expect(r.perTenant.u2).toEqual({ share: 5000, reserveContribution: 500, individual: 0, total: 5500 });
    expect(r.reserveFundTotal).toBe(1000);
  });

  test("las tres partes siempre suman exacto el total, aun con redondeo", () => {
    const expenses = [expense({ amount: 10001 })];
    const residents = [resident({ uid: "u1", coefficient: 33.33 }), resident({ uid: "u2", coefficient: 66.67 })];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10", 2.5);
    for (const t of Object.values(r.perTenant)) {
      expect(t.share + t.reserveContribution + t.individual).toBe(t.total);
    }
    expect(r.reserveFundTotal).toBe(r.perTenant.u1.reserveContribution + r.perTenant.u2.reserveContribution);
  });

  test("con el fondo inactivo (0 o ausente) el resultado es el de siempre", () => {
    const expenses = [expense({ amount: 10000 })];
    const residents = [resident({ uid: "u1", coefficient: 30 })];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10");
    expect(r.perTenant.u1).toEqual({ share: 3000, reserveContribution: 0, individual: 0, total: 3000 });
    expect(r.reserveFundTotal).toBe(0);
  });

  test("sin gastos comunes en el período el aporte es 0", () => {
    const expenses = [expense({ amount: 2000, imputedToUid: "u1" })];
    const residents = [resident({ uid: "u1", coefficient: 30 })];
    const r = calcularExpensasLiquidacion(expenses, residents, "2026-10", 5);
    expect(r.perTenant.u1.reserveContribution).toBe(0);
    expect(r.reserveFundTotal).toBe(0);
  });
});
