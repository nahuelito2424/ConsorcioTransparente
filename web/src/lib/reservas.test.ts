import { describe, expect, test } from "vitest";
import { canModifyReservation, reservationStartMs } from "./reservas";

describe("reservationStartMs", () => {
  test("interpreta la fecha y la hora de inicio en hora de Buenos Aires (UTC-3)", () => {
    // 10/12/2026 a las 17:00 en CABA = 20:00 UTC
    expect(reservationStartMs("2026-12-10", "17:00-21:00")).toBe(Date.UTC(2026, 11, 10, 20, 0));
  });

  test("la franja nocturna toma la hora de inicio, no la de fin", () => {
    expect(reservationStartMs("2026-12-10", "21:00-01:00")).toBe(Date.UTC(2026, 11, 11, 0, 0));
  });

  test("devuelve null con un formato ilegible", () => {
    expect(reservationStartMs("10/12/2026", "tarde")).toBeNull();
  });
});

describe("canModifyReservation", () => {
  const start = new Date(Date.UTC(2026, 11, 10, 20, 0)); // 10/12 17:00 CABA

  test("permite con exactamente 24 h de anticipación", () => {
    const now = new Date(start.getTime() - 24 * 3600 * 1000);
    expect(canModifyReservation("2026-12-10", "17:00-21:00", now)).toBe(true);
  });

  test("rechaza con menos de 24 h", () => {
    const now = new Date(start.getTime() - 23 * 3600 * 1000);
    expect(canModifyReservation("2026-12-10", "17:00-21:00", now)).toBe(false);
  });

  test("rechaza una reserva que ya empezó", () => {
    const now = new Date(start.getTime() + 3600 * 1000);
    expect(canModifyReservation("2026-12-10", "17:00-21:00", now)).toBe(false);
  });
});
