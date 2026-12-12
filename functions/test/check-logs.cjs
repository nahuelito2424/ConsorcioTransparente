/**
 * Segunda mitad de la prueba de integración (ver emulator-integration.cjs): las
 * funciones que sólo mandan notificaciones push no dejan rastro en Firestore, y FCM no
 * tiene emulador. Cada una atrapa el error de FCM y deja un console.warn conocido, así
 * que su presencia en el log de la corrida prueba que la función se ejecutó entera
 * (leyó Firestore, armó el mensaje y llegó al envío).
 *
 * Uso: node functions/test/check-logs.cjs docs/entregables/fuentes/pruebas/functions-emulador.log
 */
const fs = require("fs");

const log = fs.readFileSync(process.argv[2], "utf8");
const expected = [
  ["CF-18", "onTicketCreated se dispara al crear un ticket y notifica a Administración", "No se pudo notificar el ticket nuevo t2"],
  ["CF-19", "onTicketStatusChanged se dispara al cambiar el estado y notifica a quien lo reportó", "No se pudo notificar el cambio de estado del ticket t1"],
  ["CF-20", "closeExpiredVotes notifica el resultado al edificio", "No se pudo notificar el cierre de la votación vA"],
  ["CF-21", "sendDueDateReminders avisa el vencimiento de expensas", "No se pudo notificar el vencimiento del edificio edificio-cf"],
  ["CF-22", "sendBirthdayReminders avisa los cumpleaños del día", "No se pudo notificar los cumpleaños del edificio edificio-cf"],
];

let fails = 0;
for (const [id, desc, needle] of expected) {
  const ok = log.includes(needle);
  if (!ok) fails++;
  console.log(`${ok ? "PASA " : "FALLA"} ${id} — ${desc}`);
}
const summary = log.match(/RESUMEN: (\d+)\/(\d+)/);
console.log(`\nRESUMEN: ${expected.length - fails}/${expected.length} casos del log pasan` +
  (summary ? `; ${summary[1]}/${summary[2]} casos de la corrida.` : "."));
process.exit(fails || !summary || summary[1] !== summary[2] ? 1 : 0);
