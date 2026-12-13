/**
 * Prueba de integración de las Cloud Functions EN EJECUCIÓN, contra el Firebase Local
 * Emulator Suite (Auth + Firestore + Functions). Nada está simulado: las funciones
 * leen y escriben en el emulador de Firestore real.
 *
 * Uso (desde la raíz del repo, con Java en el PATH):
 *   firebase emulators:exec --only auth,firestore,functions \
 *     --project demo-consorcio-transparente "node functions/test/emulator-integration.cjs" \
 *     > docs/entregables/fuentes/pruebas/functions-emulador.log
 *   node functions/test/check-logs.cjs docs/entregables/fuentes/pruebas/functions-emulador.log
 *
 * - Callables (HU-04 / HU-10): se invocan por HTTP con un ID token real del emulador de
 *   Auth, igual que lo hacen la web y la app.
 * - Programadas (onSchedule): el emulador de Functions las carga pero no las dispara
 *   solo (en producción las llama Cloud Scheduler; publicar en su tópico de Pub/Sub del
 *   emulador no las ejecuta). Se invoca su handler real con .run(), el mismo código
 *   desplegado, contra el emulador de Firestore.
 * - Triggers de Firestore: se disparan escribiendo el documento.
 * - Mercado Pago: sin credenciales de prueba (secreto MERCADO_PAGO_ACCESS_TOKEN vacío)
 *   la API de MP rechaza la preferencia y la función devuelve "unavailable". Lo que sí
 *   se prueba es todo lo que pasa ANTES (auth, rol, pertenencia, monto calculado en el
 *   servidor, Payment escrito) y que un aviso sin firma válida no confirma nada.
 * - Notificaciones (FCM): no tienen emulador. Cada función que notifica lo hace en
 *   try/catch y deja un console.warn; check-logs.cjs verifica en el log de la corrida
 *   que cada trigger y cada función programada efectivamente se ejecutó.
 */
const path = require("path");
const { createRequire } = require("module");
const req = createRequire(path.join(__dirname, "..", "package.json"));
process.env.GCLOUD_PROJECT = process.env.GCLOUD_PROJECT || "demo-consorcio-transparente";
// index.js ya hace initializeApp(): se carga primero y el test usa esa misma app.
const functions = require("../index.js");
const { getFirestore, Timestamp } = req("firebase-admin/firestore");

const PROJECT = "demo-consorcio-transparente";
const FN = `http://127.0.0.1:5001/${PROJECT}/us-central1`;
const AUTH = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099"}`;
const db = getFirestore();

const results = [];
function check(id, desc, ok, detail = "") {
  results.push({ id, desc, ok });
  console.log(`${ok ? "PASA " : "FALLA"} ${id} — ${desc}${detail ? ` (${detail})` : ""}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function signUp(email) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "test1234", returnSecureToken: true }),
  });
  const j = await r.json();
  return { uid: j.localId, token: j.idToken };
}

/** Llama a una función callable como lo hace el SDK de cliente (protocolo onCall). */
async function callFn(name, data, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${FN}/${name}`, { method: "POST", headers, body: JSON.stringify({ data }) });
  const j = await r.json().catch(() => ({}));
  return { http: r.status, status: j.error?.status, message: j.error?.message, result: j.result };
}

/** Ejecuta una función programada como lo haría Cloud Scheduler: su handler real. */
async function triggerSchedule(fnName) {
  await functions[fnName].run({ scheduleTime: new Date().toISOString(), jobName: fnName });
}

async function waitFor(fn, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(500);
  }
  return null;
}

async function main() {
  const B = "edificio-cf";
  const OTHER = "otro-edificio";
  const period = "2026-12";
  const today = new Date();

  // ---------- Datos ----------
  const prop = await signUp("prop-cf@test.com");
  const prop2 = await signUp("prop2-cf@test.com");
  const inq = await signUp("inq-cf@test.com");
  const intruso = await signUp("intruso-cf@test.com");

  await db.doc(`buildings/${B}`).set({
    name: "Edificio CF",
    adminUid: "admin-x",
    chargesExpenses: true,
    // sendDueDateReminders compara hoy + reminderDaysBefore == expensesDueDay.
    expensesDueDay: today.getDate() + 5,
    reminderDaysBefore: 5,
  });
  await db.doc(`buildings/${OTHER}`).set({ name: "Otro", adminUid: "admin-y", chargesExpenses: true });
  await db.doc(`users/${prop.uid}`).set({ fullName: "Ana Prop", role: "PROPIETARIO", buildingId: B, expensesAmount: 48250.5, coefficient: 5 });
  await db.doc(`users/${prop2.uid}`).set({ fullName: "Beto Prop", role: "PROPIETARIO", buildingId: B, expensesAmount: 0, coefficient: 3.95 });
  await db.doc(`users/${inq.uid}`).set({ fullName: "Carla Inq", role: "INQUILINO", buildingId: B, expensesAmount: 0 });
  await db.doc(`users/${intruso.uid}`).set({ fullName: "Intruso", role: "PROPIETARIO", buildingId: OTHER, expensesAmount: 1000, coefficient: 1 });

  // ---------- createMercadoPagoPreference (HU-04) ----------
  let r = await callFn("createMercadoPagoPreference", { buildingId: B, period });
  check("CF-01", "Pagar expensas sin sesión es rechazado", r.status === "UNAUTHENTICATED", r.status);

  r = await callFn("createMercadoPagoPreference", { buildingId: B, period: "12-2026" }, prop.token);
  check("CF-02", "Período con formato inválido es rechazado", r.status === "INVALID_ARGUMENT", r.status);

  r = await callFn("createMercadoPagoPreference", { buildingId: B, period }, inq.token);
  check("CF-03", "Un INQUILINO no puede pagar expensas (art. 2048 CCyC)", r.status === "PERMISSION_DENIED", r.status);

  r = await callFn("createMercadoPagoPreference", { buildingId: B, period }, intruso.token);
  check("CF-04", "Un propietario de otro edificio no puede pagar en este", r.status === "PERMISSION_DENIED", r.status);

  r = await callFn("createMercadoPagoPreference", { buildingId: B, period }, prop2.token);
  check("CF-05", "Propietario sin monto asignado es rechazado", r.status === "FAILED_PRECONDITION", r.status);

  r = await callFn("createMercadoPagoPreference", { buildingId: B, period }, prop.token);
  const pay = (await db.doc(`buildings/${B}/payments/${prop.uid}_${period}`).get()).data();
  check(
    "CF-06",
    "Propietario válido: el servidor escribe el Payment con el monto de Firestore",
    pay && pay.amount === 48250.5 && pay.breakdown?.expensas === 48250.5 && pay.method === "MERCADO_PAGO" && pay.status === "A_VERIFICAR",
    pay ? `amount=${pay.amount}, status=${pay.status}` : "sin Payment"
  );
  check(
    "CF-07",
    "Sin credenciales de Mercado Pago la función responde 'unavailable' (no un error interno)",
    r.status === "UNAVAILABLE",
    r.status
  );

  await db.doc(`buildings/${B}/payments/${prop.uid}_${period}`).update({ status: "PAGADO" });
  r = await callFn("createMercadoPagoPreference", { buildingId: B, period }, prop.token);
  check("CF-08", "No se puede volver a pagar un período ya PAGADO", r.status === "FAILED_PRECONDITION", r.status);

  // ---------- createTicketMercadoPagoPreference (HU-10) ----------
  const tRef = db.collection(`buildings/${B}/tickets`).doc("t1");
  await tRef.set({ category: "Plomería", description: "Pérdida en el baño", status: "REPORTADO", reportedByUid: inq.uid, budgetAmount: 15000, createdAt: Timestamp.now() });
  r = await callFn("createTicketMercadoPagoPreference", { buildingId: B, ticketId: "t1" }, prop.token);
  check("CF-09", "Sólo quien reportó el ticket puede pagarlo", r.status === "PERMISSION_DENIED", r.status);
  r = await callFn("createTicketMercadoPagoPreference", { buildingId: B, ticketId: "t1" }, inq.token);
  check("CF-10", "Un ticket que no está A_COBRAR no se puede pagar", r.status === "FAILED_PRECONDITION", r.status);

  // onTicketStatusChanged: este update dispara el trigger (ver check-logs.cjs).
  await tRef.update({ status: "A_COBRAR" });
  r = await callFn("createTicketMercadoPagoPreference", { buildingId: B, ticketId: "t1" }, inq.token);
  check("CF-11", "Ticket A_COBRAR: llega hasta Mercado Pago ('unavailable' sin credenciales)", r.status === "UNAVAILABLE", r.status);

  // ---------- mercadoPagoWebhook ----------
  const wh = await fetch(`${FN}/mercadoPagoWebhook?data.id=123`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "payment", data: { id: "123" } }),
  });
  // Sin firma válida el aviso no se rechaza: se consulta el pago a Mercado Pago, que acá
  // (sin credenciales) falla, y el webhook devuelve 500 sin tocar nada.
  check("CF-12", "Un aviso sin firma válida no confirma nada por sí solo: se consulta el pago a Mercado Pago", wh.status === 500, `HTTP ${wh.status}`);
  const payAfter = (await db.doc(`buildings/${B}/payments/${prop.uid}_${period}`).get()).data();
  check("CF-13", "Ese aviso no modifica ningún pago", payAfter.status === "PAGADO" && !payAfter.mercadoPagoPaymentId);

  // ---------- closeExpiredVotes (HU-02, doble mayoría) ----------
  const past = Timestamp.fromDate(new Date(Date.now() - 60_000));
  // 3 unidades, 12 de coeficiente total.
  const vA = db.doc(`buildings/${B}/votes/vA`);
  await vA.set({ title: "Pintura", options: ["Sí", "No"], isClosed: false, closesAt: past, totalUnits: 3, totalCoefficient: 12 });
  await vA.collection("responses").doc(prop.uid).set({ optionIndex: 0, coefficient: 5 });
  await vA.collection("responses").doc(prop2.uid).set({ optionIndex: 0, coefficient: 3.95 });
  // Gana en coeficiente (7/12) pero no en unidades (1/3): no se aprueba.
  const vB = db.doc(`buildings/${B}/votes/vB`);
  await vB.set({ title: "Ascensor", options: ["Sí", "No"], isClosed: false, closesAt: past, totalUnits: 3, totalCoefficient: 12 });
  await vB.collection("responses").doc(prop.uid).set({ optionIndex: 0, coefficient: 7 });
  // Todavía abierta: no se toca.
  const vC = db.doc(`buildings/${B}/votes/vC`);
  await vC.set({ title: "Futura", options: ["Sí", "No"], isClosed: false, closesAt: Timestamp.fromDate(new Date(Date.now() + 86400000)), totalUnits: 3, totalCoefficient: 12 });

  await triggerSchedule("closeExpiredVotes");
  const a = await waitFor(async () => { const d = (await vA.get()).data(); return d.isClosed ? d : null; });
  check(
    "CF-14",
    "Votación vencida con 2 de 3 unidades y 8,95 de 12 de coeficiente: cierra y queda aprobada",
    a && a.approvedIndex === 0 && a.finalCounts[0] === 2 && a.finalCoefficients[0] === 8.95,
    a ? `approvedIndex=${a.approvedIndex}, unidades=${a.finalCounts}, coef=${a.finalCoefficients}` : "no cerró"
  );
  const b = (await vB.get()).data();
  check(
    "CF-15",
    "Mayoría de coeficiente sin mayoría de unidades: cierra sin aprobar (doble mayoría)",
    b.isClosed === true && b.approvedIndex === null,
    `isClosed=${b.isClosed}, approvedIndex=${b.approvedIndex}`
  );
  check("CF-16", "Una votación que todavía no venció sigue abierta", (await vC.get()).data().isClosed === false);

  // ---------- deleteOldPosts (HU-05) ----------
  await db.doc(`buildings/${B}/posts/viejo`).set({ text: "viejo", status: "APROBADO", createdAt: Timestamp.fromDate(new Date(Date.now() - 31 * 86400000)) });
  await db.doc(`buildings/${B}/posts/nuevo`).set({ text: "nuevo", status: "APROBADO", createdAt: Timestamp.now() });
  await triggerSchedule("deleteOldPosts");
  const gone = await waitFor(async () => !(await db.doc(`buildings/${B}/posts/viejo`).get()).exists);
  const kept = (await db.doc(`buildings/${B}/posts/nuevo`).get()).exists;
  check("CF-17", "Las publicaciones del muro de más de 30 días se borran; las recientes quedan", !!gone && kept);

  // ---------- Funciones que sólo notifican (verificadas en el log) ----------
  await db.doc(`buildings/${B}/residentProfiles/${prop.uid}`).set({ fullName: "Ana Prop", birthDate: Timestamp.fromDate(new Date(1990, today.getMonth(), today.getDate(), 12)) });
  await triggerSchedule("sendDueDateReminders");
  await triggerSchedule("sendBirthdayReminders");
  await tRef.parent.doc("t2").set({ category: "Electricidad", description: "Luz del pasillo", status: "REPORTADO", reportedByUid: inq.uid, createdAt: Timestamp.now() });
  await sleep(8000); // tiempo para que los triggers terminen y escriban su log

  const failed = results.filter((x) => !x.ok);
  console.log(`\nRESUMEN: ${results.length - failed.length}/${results.length} casos pasan.`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
