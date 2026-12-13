/**
 * Circuito completo de Mercado Pago (HU-04 / HU-10): preferencia → pago aprobado →
 * webhook firmado → Firestore. Es la parte que emulator-integration.cjs no puede cubrir
 * porque ahí no hay credenciales. Corre el código real de index.js contra el emulador de
 * Firestore, en dos modos:
 *
 * 1) Simulado (por defecto, no necesita cuenta): la API de Mercado Pago es un servidor
 *    local que responde como la real. La firma del webhook se calcula de verdad
 *    (HMAC-SHA256) y la valida el SDK, pero no es requisito: lo que confirma un pago es
 *    la consulta a la API (ver el comentario de mercadoPagoWebhook en index.js).
 *      firebase emulators:exec --only firestore --project demo-consorcio-transparente \
 *        "node functions/test/mercadopago.cjs"
 *
 * 2) Sandbox real (--sandbox): pago de prueba en el checkout de Mercado Pago. Necesita
 *    el Access Token de una CUENTA DE PRUEBA de vendedor en functions/.secret.local
 *    (ignorado por git), una línea: MERCADO_PAGO_ACCESS_TOKEN=APP_USR-...
 *      firebase emulators:exec --only firestore --project demo-consorcio-transparente \
 *        "node functions/test/mercadopago.cjs --sandbox"
 *    Muestra el enlace de pago, espera a que Mercado Pago lo informe aprobado y entrega la
 *    notificación firmada al webhook. El aviso lo manda este script, no Mercado Pago: para
 *    que lo mande Mercado Pago, el webhook tiene que estar publicado (ver README).
 */
const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { createRequire } = require("module");
const req = createRequire(path.join(__dirname, "..", "package.json"));

const PROJECT = "demo-consorcio-transparente";
const SANDBOX = process.argv.includes("--sandbox");
process.env.GCLOUD_PROJECT = PROJECT;
// Nunca contra el proyecto real: sin emulador, no corre.
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error("Falta el emulador de Firestore: correlo con firebase emulators:exec (ver arriba).");
  process.exit(1);
}

const local = path.join(__dirname, "..", ".secret.local");
if (SANDBOX) {
  const line = fs.existsSync(local) && fs.readFileSync(local, "utf8").match(/^MERCADO_PAGO_ACCESS_TOKEN=(\S+)/m);
  if (!line) {
    console.error("Falta functions/.secret.local con la línea MERCADO_PAGO_ACCESS_TOKEN=<token de la cuenta de prueba>.");
    process.exit(1);
  }
  process.env.MERCADO_PAGO_ACCESS_TOKEN = line[1];
} else {
  process.env.MERCADO_PAGO_ACCESS_TOKEN = "token-simulado";
  process.env.MERCADO_PAGO_WEBHOOK_URL = "https://ejemplo.test/mercadoPagoWebhook";
}
const SECRET = crypto.randomBytes(16).toString("hex");
process.env.MERCADO_PAGO_WEBHOOK_SECRET = SECRET;

const functions = require("../index.js");
const express = req("express");
const { getFirestore, Timestamp } = req("firebase-admin/firestore");
const { AppConfig } = require(path.join(__dirname, "../node_modules/mercadopago/dist/utils/config"));
const db = getFirestore();

const results = [];
function check(id, desc, ok, detail = "") {
  results.push(ok);
  console.log(`${ok ? "PASA " : "FALLA"} ${id} — ${desc}${detail ? ` (${detail})` : ""}`);
}
const listen = (handler) => new Promise((resolve) => {
  const s = http.createServer(handler).listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${s.address().port}`));
});

/** Notificación como la manda Mercado Pago: manifiesto id/request-id/ts firmado con HMAC. */
async function notify(hook, id, { secret = SECRET, signedId = id } = {}) {
  const ts = String(Math.floor(Date.now() / 1000));
  const requestId = crypto.randomUUID();
  const v1 = crypto.createHmac("sha256", secret).update(`id:${signedId};request-id:${requestId};ts:${ts};`).digest("hex");
  const r = await fetch(`${hook}/?data.id=${id}&type=payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": requestId },
    body: JSON.stringify({ action: "payment.created", type: "payment", data: { id: String(id) } }),
  });
  return r.status;
}

async function seed() {
  const B = "edificio-mp";
  await db.doc(`buildings/${B}`).set({ name: "Edificio MP", adminUid: "admin", chargesExpenses: true });
  await db.doc("users/prop").set({ fullName: "Ana Prop", role: "PROPIETARIO", buildingId: B, expensesAmount: 48250.5, coefficient: 5 });
  await db.doc("users/inq").set({ fullName: "Carla Inq", role: "INQUILINO", buildingId: B, expensesAmount: 0 });
  await db.doc(`buildings/${B}/tickets/t1`).set({ category: "Plomería", description: "Pérdida", status: "A_COBRAR", reportedByUid: "inq", budgetAmount: 15000, createdAt: Timestamp.now() });
  return B;
}
const callAs = (fn, uid, data) => functions[fn].run({ auth: { uid, token: {} }, data });

async function simulated(hook) {
  // ---------- Mercado Pago simulado ----------
  const preferences = [];
  const payments = {};
  let down = false;
  const api = express();
  api.use(express.json());
  api.use((q, s, next) => {
    if (down) return s.status(400).json({ message: "caído" });
    if (q.headers.authorization !== "Bearer token-simulado") return s.status(401).json({ message: "invalid token" });
    next();
  });
  api.post("/checkout/preferences", (q, s) => {
    preferences.push(q.body);
    s.status(201).json({ id: `pref-${preferences.length}`, init_point: `https://mp.test/pagar/${preferences.length}` });
  });
  api.get("/v1/payments/:id", (q, s) => (payments[q.params.id] ? s.json(payments[q.params.id]) : s.status(404).json({ message: "not found" })));
  AppConfig.BASE_URL = await listen(api);

  const B = await seed();
  const period = "2026-12";
  const payRef = db.doc(`buildings/${B}/payments/prop_${period}`);
  const pay = async () => (await payRef.get()).data();

  let r = await callAs("createMercadoPagoPreference", "prop", { buildingId: B, period });
  const pref = preferences[0];
  check("CF-23", "Con credenciales, la preferencia lleva el monto del servidor y devuelve el enlace de pago",
    r.initPoint === "https://mp.test/pagar/1" && pref.items[0].unit_price === 48250.5 && pref.external_reference === `${B}_prop_${period}` && !!pref.notification_url,
    `unit_price=${pref.items[0].unit_price}`);

  const base = { external_reference: pref.external_reference, transaction_amount: 48250.5 };
  payments[101] = { id: 101, status: "approved", ...base };
  payments[102] = { id: 102, status: "pending", ...base };
  payments[103] = { id: 103, status: "approved", ...base, transaction_amount: 10 };

  let st = await notify(hook, 999, { secret: "otra-clave" });
  const st2 = await notify(hook, "abc", { secret: "otra-clave" });
  check("CF-24", "Un aviso con firma falsa de un pago que Mercado Pago no tiene, o con un id inválido, no confirma nada",
    st === 500 && st2 === 400 && (await pay()).status === "A_VERIFICAR", `HTTP ${st} y ${st2}`);

  st = await notify(hook, 102);
  check("CF-25", "Un pago pendiente no se da por pagado", st === 200 && (await pay()).status === "A_VERIFICAR", `HTTP ${st}`);

  st = await notify(hook, 103);
  check("CF-26", "Un pago aprobado por un monto distinto no salda las expensas", st === 200 && (await pay()).status === "A_VERIFICAR", `HTTP ${st}`);

  down = true;
  st = await notify(hook, 101);
  check("CF-27", "Si la consulta a Mercado Pago falla, el webhook devuelve 500 para que reintente", st === 500 && (await pay()).status === "A_VERIFICAR", `HTTP ${st}`);
  down = false;

  // Sin la clave correcta, como llegan hoy los avisos reales (el panel de Mercado Pago no
  // deja ver la clave): el pago lo confirma la consulta a la API, no la firma.
  st = await notify(hook, 101, { secret: "otra-clave" });
  let p = await pay();
  check("CF-28", "Aviso de un pago aprobado, aunque la firma no valide: Mercado Pago lo confirma y las expensas quedan PAGADO",
    st === 200 && p.status === "PAGADO" && p.mercadoPagoPaymentId === "101" && !!p.verifiedAt, `HTTP ${st}, status=${p.status}, pago=${p.mercadoPagoPaymentId}`);

  const before = p.verifiedAt.toMillis();
  st = await notify(hook, 101);
  p = await pay();
  check("CF-29", "El mismo aviso repetido no cambia el pago ya confirmado", st === 200 && p.verifiedAt.toMillis() === before, `HTTP ${st}`);

  r = await callAs("createTicketMercadoPagoPreference", "inq", { buildingId: B, ticketId: "t1" });
  payments[201] = { id: 201, status: "approved", external_reference: preferences[1].external_reference, transaction_amount: preferences[1].items[0].unit_price };
  st = await notify(hook, 201);
  const t = (await db.doc(`buildings/${B}/tickets/t1`).get()).data();
  check("CF-30", "Pago de una reparación: el aviso firmado deja el ticket RESUELTO",
    !!r.initPoint && st === 200 && t.status === "RESUELTO" && t.mercadoPagoPaymentId === "201", `HTTP ${st}, status=${t.status}`);
}

async function sandbox(hook) {
  const mp = async (p) => {
    const r = await fetch(`https://api.mercadopago.com${p}`, { headers: { Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}` } });
    if (!r.ok) throw new Error(`Mercado Pago respondió HTTP ${r.status} en ${p.split("?")[0]}. ¿El token es correcto?`);
    return r.json();
  };
  const me = await mp("/users/me");
  // Con credenciales de una cuenta real el checkout cobraría plata de verdad.
  if (!(me.tags || []).includes("test_user")) {
    throw new Error("Ese token no es de una cuenta de prueba. En Tus integraciones → Cuentas de prueba, creá un vendedor y usá su token.");
  }
  const B = await seed();
  // Período único por corrida: así la búsqueda no encuentra un pago de otra prueba.
  const period = `${3000 + Math.floor(Math.random() * 6000)}-12`;
  await db.doc("users/prop").update({ expensesAmount: 1500 });
  const { initPoint } = await callAs("createMercadoPagoPreference", "prop", { buildingId: B, period });
  check("MP-01", "Mercado Pago crea la preferencia", !!initPoint);
  console.log(`\nAbrí este enlace en una ventana de incógnito y pagá con la cuenta de prueba COMPRADOR:\n\n  ${initPoint}\n\nEspero hasta 15 minutos…`);
  const ref = encodeURIComponent(`${B}_prop_${period}`);
  let paid = null;
  for (const end = Date.now() + 15 * 60e3; !paid && Date.now() < end; ) {
    await new Promise((r) => setTimeout(r, 5000));
    paid = (await mp(`/v1/payments/search?external_reference=${ref}`)).results.find((x) => x.status === "approved");
  }
  check("MP-02", "El pago de prueba figura aprobado en Mercado Pago", !!paid, paid ? `pago ${paid.id}, $ ${paid.transaction_amount}` : "no se pagó a tiempo");
  if (!paid) return;
  const st = await notify(hook, paid.id);
  const p = (await db.doc(`buildings/${B}/payments/prop_${period}`).get()).data();
  check("MP-03", "El webhook consulta ese pago a Mercado Pago y deja las expensas PAGADO",
    st === 200 && p.status === "PAGADO" && p.mercadoPagoPaymentId === String(paid.id), `HTTP ${st}, status=${p.status}`);
}

(async () => {
  const app = express();
  app.use(express.json());
  app.use((q, s) => functions.mercadoPagoWebhook(q, s));
  const hook = await listen(app);
  await (SANDBOX ? sandbox(hook) : simulated(hook));
  const ok = results.filter(Boolean).length;
  console.log(`\nRESUMEN: ${ok}/${results.length} casos pasan.`);
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => {
  console.error(e.message);
  // En Windows, salir con un fetch recién cerrado aborta Node con un assert de libuv.
  setTimeout(() => process.exit(1), 500);
});
