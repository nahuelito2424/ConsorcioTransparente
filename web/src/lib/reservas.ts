// HU-06, Escenario 3: el propio usuario sólo puede editar o cancelar una reserva con
// 24 h o más de anticipación. Misma condición que ReservasActivity.canModify
// (Android) y que la regla de reservations en firestore.rules — la regla es la que
// manda; esto sólo evita mostrar un botón que el servidor va a rechazar (DEF-03).

const MS_24H = 24 * 60 * 60 * 1000;

/**
 * Inicio de la franja en milisegundos UTC. date ("yyyy-MM-dd") y timeSlot
 * ("HH:mm-HH:mm") están en hora de Buenos Aires (UTC-3 fijo), igual que en la regla,
 * así que no depende de la zona horaria de la computadora del usuario.
 */
export function reservationStartMs(date: string, timeSlot: string): number | null {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (timeSlot.split("-")[0] ?? "").split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => n === undefined || Number.isNaN(n))) return null;
  return Date.UTC(y, m - 1, d, hh + 3, mm);
}

export function canModifyReservation(date: string, timeSlot: string, now: Date = new Date()): boolean {
  const start = reservationStartMs(date, timeSlot);
  // Mismo criterio que Android: si el formato no se puede leer, no se bloquea en la UI.
  if (start === null) return true;
  return start - now.getTime() >= MS_24H;
}
