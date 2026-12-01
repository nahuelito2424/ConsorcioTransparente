// Semilla de demostración para las capturas del manual (sólo emulador local).
const path = require("path");
const WEB = require("path").resolve(__dirname, "../../../../web/node_modules") + "/";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.GCLOUD_PROJECT = "demo-consorcio-transparente";
const { initializeApp } = require(WEB + "firebase-admin/lib/app");
const { getAuth } = require(WEB + "firebase-admin/lib/auth");
const { getFirestore, Timestamp } = require(WEB + "firebase-admin/lib/firestore");
initializeApp({ projectId: "demo-consorcio-transparente" });
const auth = getAuth();
const db = getFirestore();
const B = "building-demo";
const ts = (d) => Timestamp.fromDate(d);
const now = new Date();
const daysAgo = (n) => new Date(now.getTime() - n * 864e5);
const daysAhead = (n) => new Date(now.getTime() + n * 864e5);
const period = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const cur = period(now);
const prev = (k) => period(new Date(now.getFullYear(), now.getMonth() - k, 5));
const iso = (d) => d.toISOString().slice(0, 10);

async function user(email) {
  const ex = await auth.getUserByEmail(email).catch(() => null);
  return ex ? ex.uid : (await auth.createUser({ email, password: "test1234" })).uid;
}

(async () => {
  const admin = await user("admin@test.com");
  const tenants = [
    ["inquilino1@test.com", "Inés Robledo", "4", "B", 3.2, 185000, 0, 0],
    ["inquilino2@test.com", "Juan Pereyra", "7", "C", 5.75, 210000, 0, 4],
    ["inquilino3@test.com", "Lucía Fariña", "2", "A", 4.1, 160000, 0, 40],
    ["inquilino4@test.com", "Carlos Méndez", "5", "D", 3.9, 175000, 0, 12],
    ["inquilino5@test.com", "Sofía Acosta", "3", "B", 4.6, 198000, 0, 90],
    ["inquilino6@test.com", "Martín Herrera", "6", "A", 5.1, 0, 0, -1],
  ];
  const uids = {};
  await db.doc(`users/${admin}`).set({ uid: admin, fullName: "Marta Gómez", email: "admin@test.com", role: "ADMINISTRADOR", buildingId: B, unitId: "", phone: "11-4321-8765", rentAmount: 0, expensesAmount: 0, photoUrl: "", birthDate: ts(new Date(1978, 2, 14)) });
  await db.doc(`buildings/${B}/residentProfiles/${admin}`).set({ uid: admin, fullName: "Marta Gómez", photoUrl: "", birthDate: ts(new Date(1978, 2, 14)) });
  for (const [email, name, floor, letter, coef, rent, , bday] of tenants) {
    const uid = await user(email);
    uids[email] = uid;
    const b = bday >= 0 ? (() => { const d = daysAhead(bday); return new Date(1988 + (bday % 7), d.getMonth(), d.getDate()); })() : null;
    await db.doc(`users/${uid}`).set({ uid, fullName: name, email, role: "INQUILINO", buildingId: B, unitId: "", phone: "11-5" + String(100 + bday).slice(-3) + "-2233", rentAmount: rent, expensesAmount: Math.round(1450000 * coef / 100), floor, letter, coefficient: coef, photoUrl: "", birthDate: b ? ts(b) : null });
    await db.doc(`buildings/${B}/residentProfiles/${uid}`).set({ uid, fullName: name, photoUrl: "", birthDate: b ? ts(b) : null });
  }
  const T = (i) => uids[`inquilino${i}@test.com`];
  await db.doc(`buildings/${B}`).set({ id: B, name: "Consorcio Rivadavia 4520", address: "Av. Rivadavia 4520, CABA", chargesRent: true, chargesExpenses: true, expensesDueDay: 10, rentDueDay: 10, reminderDaysBefore: 5, hasEncargado: false, amenities: ["SUM", "Parrilla", "Terraza"], adminUid: admin, cbu: "0170099220000067891234", alias: "CONSORCIO.RIVADAVIA" });

  const rcpt = "https://example.com/comprobante.jpg";
  const exps = [
    ["exp-limpieza", "Productos de limpieza del mes", "LIMPIEZA", "Distribuidora Clean", 85000, rcpt],
    ["exp-ascensor", "Abono mantenimiento ascensor", "MANO_DE_OBRA", "Ascensores Sur SRL", 420000, rcpt],
    ["exp-bomba", "Repuesto bomba de agua", "REPUESTOS", "Ferretería Boedo", 215000, rcpt],
    ["exp-luz", "Luz espacios comunes", "ELECTRICIDAD", "Edesur", 310000, rcpt],
    ["exp-gas", "Revisión anual de gas", "GAS", "Gasista Matriculado Pérez", 180000, rcpt],
    ["exp-plomeria", "Destape cañería columna B", "PLOMERIA", "Plomería Rodríguez", 240000, rcpt],
    ["exp-porton", "Reparación portón de cochera", "MANO_DE_OBRA", "", 95000, ""],
  ];
  for (const [id, d, c, p, a, r] of exps) await db.doc(`buildings/${B}/expenses/${id}`).set({ description: d, category: c, providerName: p, amount: a, receiptUrl: r, status: r ? "VERIFICADO" : "BLOQUEADO", createdByUid: admin, imputedToUid: "", createdAt: ts(daysAgo(Math.min(now.getDate() - 1, 8))) });

  const pay = async (i, per, status, method, k) => db.doc(`buildings/${B}/payments/${T(i)}_${per}`).set({ uid: T(i), period: per, breakdown: { alquiler: 185000, expensas: 46400 }, amount: 231400, method, status, receiptUrl: method === "TRANSFERENCIA" ? rcpt : "", mercadoPagoPaymentId: method === "MERCADO_PAGO" ? "1324567890" : "", rejectionReason: status === "RECHAZADO" ? "El monto del comprobante no coincide" : "", createdAt: ts(daysAgo(k)), verifiedAt: status === "PAGADO" ? ts(daysAgo(k)) : null, verifiedByUid: status === "PAGADO" ? admin : "" });
  for (let k = 1; k <= 4; k++) await pay(1, prev(k), "PAGADO", k % 2 ? "MERCADO_PAGO" : "TRANSFERENCIA", 30 * k);
  await pay(2, cur, "PAGADO", "MERCADO_PAGO", 2);
  await pay(3, cur, "A_VERIFICAR", "TRANSFERENCIA", 1);
  await pay(4, cur, "RECHAZADO", "TRANSFERENCIA", 3);

  for (const i of [1, 2, 3, 4, 5]) {
    await db.doc(`buildings/${B}/rentAdjustments/${T(i)}_${cur}`).set({ uid: T(i), period: cur, previousAmount: 180000, ipcPercent: 0.0278, addedAmount: 5004, newAmount: 185004, source: "AUTO", ipcPeriod: prev(2), appliedAt: ts(daysAgo(now.getDate() - 1)) });
  }

  await db.doc(`buildings/${B}/votes/vote-pintura`).set({ id: "vote-pintura", title: "Pintura del hall de entrada", description: "Hay tres presupuestos aprobados. Elegí el color para el hall y los palieres.", options: ["Gris claro", "Blanco roto", "Dejarlo como está"], closesAt: ts(daysAhead(7)), isClosed: false, createdByUid: admin, createdAt: ts(daysAgo(3)) });
  await db.doc(`buildings/${B}/votes/vote-camaras`).set({ id: "vote-camaras", title: "Instalación de cámaras en cocheras", description: "Costo estimado: $1.200.000, en 3 cuotas de expensas extraordinarias.", options: ["Sí, instalar", "No por ahora"], closesAt: ts(daysAgo(5)), isClosed: true, createdByUid: admin, createdAt: ts(daysAgo(20)) });
  for (const [v, i, o] of [["vote-pintura", 2, 0], ["vote-pintura", 3, 1], ["vote-pintura", 4, 0], ["vote-camaras", 1, 0], ["vote-camaras", 2, 0], ["vote-camaras", 3, 1], ["vote-camaras", 5, 0]])
    await db.doc(`buildings/${B}/votes/${v}/responses/${T(i)}`).set({ uid: T(i), optionIndex: o, votedAt: ts(daysAgo(2)) });

  const posts = [
    ["post-agua", "Corte de agua programado", "El jueves de 10 a 14 h se limpia el tanque. Recomendamos juntar agua la noche anterior.", "APROBADO", admin, "Marta Gómez", 1],
    ["post-reciclaje", "Nuevo punto de reciclaje", "En la planta baja, al lado de la cochera, ya están los cestos verdes para plástico y cartón.", "APROBADO", T(3), "Lucía Fariña", 4],
    ["post-bici", "Vendo bicicleta rodado 26", "Poco uso, con luces y candado. Consultas al 5B.", "PENDIENTE", T(2), "Juan Pereyra", 0],
    ["post-perdido", "¿Alguien perdió un llavero?", "Encontré un llavero azul en el ascensor. Lo dejé en la administración.", "PENDIENTE", T(5), "Sofía Acosta", 0],
  ];
  for (const [id, t, b, s, a, n, d] of posts) await db.doc(`buildings/${B}/posts/${id}`).set({ id, title: t, body: b, imageUrl: "", status: s, authorUid: a, authorName: n, createdAt: ts(daysAgo(d)) });

  const provs = [
    ["prov-plomeria", "Plomería Rodríguez", "Plomería", "11-5555-1234"],
    ["prov-electro", "Electricidad Fernández", "Electricidad", "11-4444-9876"],
    ["prov-gas", "Gasista Matriculado Pérez", "Gas", "11-3333-1122"],
    ["prov-albanil", "Construcciones Ríos", "Albañilería", "11-2222-7788"],
  ];
  for (const [id, n, c, p] of provs) await db.doc(`providers/${id}`).set({ id, name: n, category: c, phone: p, averageRating: 0, ratingCount: 0 });
  const revs = [["prov-plomeria", 1, 5, "Vino en el día y dejó todo limpio."], ["prov-plomeria", 3, 4, "Buen trabajo, un poco caro."], ["prov-electro", 2, 5, "Muy prolijo con el tablero del palier."], ["prov-gas", 4, 3, "Cumplió, pero llegó tarde."]];
  for (const [p, i, s, c] of revs) await db.doc(`providers/${p}/reviews/rev-${p}-${i}`).set({ id: `rev-${p}-${i}`, authorUid: T(i), comment: c, stars: s, expenseId: "" });

  const tk = (id, cat, desc, st, i, routing, prov, budget, extra = {}) => db.doc(`buildings/${B}/tickets/${id}`).set(Object.assign({ category: cat, description: desc, photoUrl: "", status: st, budgetAmount: budget, purchaseReceiptUrl: "", paymentReceiptUrl: "", mercadoPagoPaymentId: "", reportedByUid: T(i), assignedToUid: admin, routing, routedProviderId: prov ? prov[0] : "", routedProviderName: prov ? prov[1] : "", createdAt: ts(daysAgo(3)) }, extra));
  await tk("tk-perdida", "Plomería", "Pérdida de agua debajo de la bacha del baño.", "REPORTADO", 1, "PROVEEDOR", ["prov-plomeria", "Plomería Rodríguez"], 0);
  await tk("tk-luz", "Electricidad", "La luz del palier del 3er piso parpadea.", "EN_PRESUPUESTO", 2, "ADMINISTRACION", null, 45000);
  await tk("tk-humedad", "Albañilería", "Mancha de humedad en el techo del living.", "A_COBRAR", 1, "PROVEEDOR", ["prov-albanil", "Construcciones Ríos"], 120000, { purchaseReceiptUrl: rcpt });
  await tk("tk-timbre", "Electricidad", "El portero eléctrico no suena en el 5D.", "RESUELTO", 4, "ADMINISTRACION", null, 30000, { purchaseReceiptUrl: rcpt, paymentReceiptUrl: rcpt });

  const res = [["SUM", 2, "17:00-21:00", 1, "Inés Robledo"], ["Parrilla", 3, "13:00-17:00", 2, "Juan Pereyra"], ["SUM", 6, "09:00-13:00", 1, "Inés Robledo"]];
  for (const [s, d, slot, i, n] of res) { const date = iso(daysAhead(d)); await db.doc(`buildings/${B}/reservations/${s}_${date}_${slot}`).set({ id: `${s}_${date}_${slot}`, spaceName: s, date, timeSlot: slot, reservedByUid: T(i), reservedByName: n }); }
  console.log("ok");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
