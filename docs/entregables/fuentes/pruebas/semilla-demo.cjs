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

// Dominio de propiedad horizontal (corrección del docente, 11/12/2026): el consorcio
// cobra sólo expensas, que paga el PROPIETARIO según su coeficiente (art. 2048 CCyC);
// vota el propietario, un voto por unidad, con doble mayoría (art. 2060); el INQUILINO
// usa muro, reservas, reclamos y proveedores. Inés integra el consejo de propietarios.
const GASTOS_COMUNES = 1450000; // suma de los gastos VERIFICADO del período (abajo)
const RESERVA_PCT = 2.5;
const liq = (coef) => {
  const rawShare = GASTOS_COMUNES * coef / 100;
  const share = Math.round(rawShare);
  const total = Math.round(rawShare * (1 + RESERVA_PCT / 100));
  return { share, reserveContribution: total - share, individual: 0, total };
};

(async () => {
  const admin = await user("admin@test.com");
  // [clave, correo, nombre, piso, letra, rol, coeficiente, días al cumpleaños, consejo]
  const residents = [
    ["P1", "propietario1@test.com", "Inés Robledo", "4", "B", "PROPIETARIO", 3.2, 0, true],
    ["P2", "propietario2@test.com", "Juan Pereyra", "7", "C", "PROPIETARIO", 5.75, 4, false],
    ["P3", "propietario3@test.com", "Carlos Méndez", "5", "D", "PROPIETARIO", 3.9, 12, false],
    ["P4", "propietario4@test.com", "Sofía Acosta", "3", "B", "PROPIETARIO", 4.6, 90, false],
    ["I1", "inquilino1@test.com", "Lucía Fariña", "2", "A", "INQUILINO", 0, 40, false],
    ["I2", "inquilino2@test.com", "Martín Herrera", "6", "A", "INQUILINO", 0, -1, false],
  ];
  const uids = {};
  await db.doc(`users/${admin}`).set({ uid: admin, fullName: "Marta Gómez", email: "admin@test.com", role: "ADMINISTRADOR", buildingId: B, unitId: "", phone: "11-4321-8765", expensesAmount: 0, photoUrl: "", birthDate: ts(new Date(1978, 2, 14)) });
  await db.doc(`buildings/${B}/residentProfiles/${admin}`).set({ uid: admin, fullName: "Marta Gómez", photoUrl: "", birthDate: ts(new Date(1978, 2, 14)) });
  for (const [key, email, name, floor, letter, role, coef, bday, council] of residents) {
    const uid = await user(email);
    uids[key] = uid;
    const b = bday >= 0 ? (() => { const d = daysAhead(bday); return new Date(1988 + (bday % 7), d.getMonth(), d.getDate()); })() : null;
    const owner = role === "PROPIETARIO";
    await db.doc(`users/${uid}`).set({ uid, fullName: name, email, role, buildingId: B, unitId: "", phone: "11-5" + String(100 + bday).slice(-3) + "-2233", expensesAmount: owner ? liq(coef).total : 0, floor, letter, coefficient: coef, councilMember: council, photoUrl: "", birthDate: b ? ts(b) : null });
    await db.doc(`buildings/${B}/residentProfiles/${uid}`).set({ uid, fullName: name, photoUrl: "", birthDate: b ? ts(b) : null });
    if (owner) await db.doc(`buildings/${B}/expensasLiquidaciones/${uid}_${cur}`).set({ uid, period: cur, ...liq(coef), reserveFundPercent: RESERVA_PCT, appliedAt: ts(daysAgo(1)) });
  }
  const T = (k) => uids[k];
  const owners = residents.filter((r) => r[5] === "PROPIETARIO");
  const totalUnits = owners.length;
  const totalCoefficient = Math.round(owners.reduce((a, r) => a + r[6], 0) * 100) / 100;
  const coefOf = (k) => residents.find((r) => r[0] === k)[6];
  await db.doc(`buildings/${B}`).set({ id: B, name: "Consorcio Rivadavia 4520", address: "Av. Rivadavia 4520, CABA", chargesExpenses: true, expensesDueDay: 10, reminderDaysBefore: 5, reserveFundPercent: RESERVA_PCT, hasEncargado: false, amenities: ["SUM", "Parrilla", "Terraza"], adminUid: admin, cbu: "0170099220000067891234", alias: "CONSORCIO.RIVADAVIA" });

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

  const pay = async (k, per, status, method, d) => { const amount = liq(coefOf(k)).total; return db.doc(`buildings/${B}/payments/${T(k)}_${per}`).set({ uid: T(k), period: per, breakdown: { expensas: amount }, amount, method, status, receiptUrl: method === "TRANSFERENCIA" ? rcpt : "", mercadoPagoPaymentId: method === "MERCADO_PAGO" ? "1324567890" : "", rejectionReason: status === "RECHAZADO" ? "El monto del comprobante no coincide" : "", createdAt: ts(daysAgo(d)), verifiedAt: status === "PAGADO" ? ts(daysAgo(d)) : null, verifiedByUid: status === "PAGADO" ? admin : "" }); };
  for (let k = 1; k <= 4; k++) await pay("P1", prev(k), "PAGADO", k % 2 ? "MERCADO_PAGO" : "TRANSFERENCIA", 30 * k);
  await pay("P2", cur, "PAGADO", "MERCADO_PAGO", 2);
  await pay("P4", cur, "A_VERIFICAR", "TRANSFERENCIA", 1);
  await pay("P3", cur, "RECHAZADO", "TRANSFERENCIA", 3);

  // Fondo de reserva (art. 2050 CCyC): aporte del mes pasado y un retiro con comprobante.
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 12);
  await db.doc(`buildings/${B}/reserveFundMovements/${prev(1)}`).set({ type: "CONTRIBUCION", amount: owners.reduce((a, r) => a + liq(r[6]).reserveContribution, 0), period: prev(1), description: `Aporte de las expensas de ${prev(1)} (${RESERVA_PCT} %)`, receiptUrl: "", createdByUid: admin, createdAt: ts(lastMonth) });
  await db.doc(`buildings/${B}/reserveFundMovements/retiro-membrana`).set({ type: "RETIRO", amount: 4000, period: prev(1), description: "Parche de membrana en la terraza (urgente)", receiptUrl: rcpt, createdByUid: admin, createdAt: ts(new Date(now.getFullYear(), now.getMonth() - 1, 20)) });

  await db.doc(`buildings/${B}/votes/vote-pintura`).set({ id: "vote-pintura", title: "Pintura del hall de entrada", description: "Hay tres presupuestos aprobados. Elegí el color para el hall y los palieres.", options: ["Gris claro", "Blanco roto", "Dejarlo como está"], closesAt: ts(daysAhead(7)), isClosed: false, totalUnits, totalCoefficient, createdByUid: admin, createdAt: ts(daysAgo(3)) });
  await db.doc(`buildings/${B}/votes/vote-camaras`).set({ id: "vote-camaras", title: "Instalación de cámaras en cocheras", description: "Costo estimado: $1.200.000, en 3 cuotas de expensas extraordinarias.", options: ["Sí, instalar", "No por ahora"], closesAt: ts(daysAgo(5)), isClosed: true, totalUnits, totalCoefficient, finalCounts: [3, 1], finalCoefficients: [13.55, 3.9], approvedIndex: 0, createdByUid: admin, createdAt: ts(daysAgo(20)) });
  // Un voto por unidad: lo emite el propietario, con su coeficiente.
  for (const [v, k, o] of [["vote-pintura", "P2", 0], ["vote-pintura", "P4", 1], ["vote-pintura", "P3", 0], ["vote-camaras", "P1", 0], ["vote-camaras", "P2", 0], ["vote-camaras", "P3", 1], ["vote-camaras", "P4", 0]])
    await db.doc(`buildings/${B}/votes/${v}/responses/${T(k)}`).set({ uid: T(k), optionIndex: o, coefficient: coefOf(k), votedAt: ts(daysAgo(2)) });

  const posts = [
    ["post-agua", "Corte de agua programado", "El jueves de 10 a 14 h se limpia el tanque. Recomendamos juntar agua la noche anterior.", "APROBADO", admin, "Marta Gómez", 1],
    ["post-reciclaje", "Nuevo punto de reciclaje", "En la planta baja, al lado de la cochera, ya están los cestos verdes para plástico y cartón.", "APROBADO", T("I1"), "Lucía Fariña", 4],
    ["post-bici", "Vendo bicicleta rodado 26", "Poco uso, con luces y candado. Consultas al 5B.", "PENDIENTE", T("P2"), "Juan Pereyra", 0],
    ["post-perdido", "¿Alguien perdió un llavero?", "Encontré un llavero azul en el ascensor. Lo dejé en la administración.", "PENDIENTE", T("P4"), "Sofía Acosta", 0],
  ];
  for (const [id, t, b, s, a, n, d] of posts) await db.doc(`buildings/${B}/posts/${id}`).set({ id, title: t, body: b, imageUrl: "", status: s, authorUid: a, authorName: n, createdAt: ts(daysAgo(d)) });

  const provs = [
    ["prov-plomeria", "Plomería Rodríguez", "Plomería", "11-5555-1234"],
    ["prov-electro", "Electricidad Fernández", "Electricidad", "11-4444-9876"],
    ["prov-gas", "Gasista Matriculado Pérez", "Gas", "11-3333-1122"],
    ["prov-albanil", "Construcciones Ríos", "Albañilería", "11-2222-7788"],
  ];
  for (const [id, n, c, p] of provs) await db.doc(`providers/${id}`).set({ id, name: n, category: c, phone: p, averageRating: 0, ratingCount: 0 });
  const revs = [["prov-plomeria", "P1", 5, "Vino en el día y dejó todo limpio."], ["prov-plomeria", "I1", 4, "Buen trabajo, un poco caro."], ["prov-electro", "P2", 5, "Muy prolijo con el tablero del palier."], ["prov-gas", "P3", 3, "Cumplió, pero llegó tarde."]];
  for (const [p, i, s, c] of revs) await db.doc(`providers/${p}/reviews/rev-${p}-${i}`).set({ id: `rev-${p}-${i}`, authorUid: T(i), comment: c, stars: s, expenseId: "" });

  const tk = (id, cat, desc, st, i, routing, prov, budget, extra = {}) => db.doc(`buildings/${B}/tickets/${id}`).set(Object.assign({ category: cat, description: desc, photoUrl: "", status: st, budgetAmount: budget, purchaseReceiptUrl: "", paymentReceiptUrl: "", mercadoPagoPaymentId: "", reportedByUid: T(i), assignedToUid: admin, routing, routedProviderId: prov ? prov[0] : "", routedProviderName: prov ? prov[1] : "", createdAt: ts(daysAgo(3)) }, extra));
  await tk("tk-perdida", "Plomería", "Pérdida de agua debajo de la bacha del baño.", "REPORTADO", "I1", "PROVEEDOR", ["prov-plomeria", "Plomería Rodríguez"], 0);
  await tk("tk-luz", "Electricidad", "La luz del palier del 3er piso parpadea.", "EN_PRESUPUESTO", "P2", "ADMINISTRACION", null, 45000);
  await tk("tk-humedad", "Albañilería", "Mancha de humedad en el techo del living.", "A_COBRAR", "P1", "PROVEEDOR", ["prov-albanil", "Construcciones Ríos"], 120000, { purchaseReceiptUrl: rcpt });
  await tk("tk-timbre", "Electricidad", "El portero eléctrico no suena en el 5D.", "RESUELTO", "P3", "ADMINISTRACION", null, 30000, { purchaseReceiptUrl: rcpt, paymentReceiptUrl: rcpt });

  // La última empieza en menos de 24 h: no se puede cancelar (DEF-03, E2E-17).
  const pronto = now.getHours() >= 9 ? [1, "09:00-13:00"] : [0, "17:00-21:00"];
  const res = [["SUM", 2, "17:00-21:00", "P1", "Inés Robledo"], ["Parrilla", 3, "13:00-17:00", "P2", "Juan Pereyra"], ["SUM", 6, "09:00-13:00", "P1", "Inés Robledo"], ["Terraza", pronto[0], pronto[1], "P2", "Juan Pereyra"]];
  // Fecha local (no UTC): la regla de 24 h interpreta date + franja en hora argentina.
  const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  for (const [s, d, slot, k, n] of res) { const date = localIso(daysAhead(d)); await db.doc(`buildings/${B}/reservations/${s}_${date}_${slot}`).set({ id: `${s}_${date}_${slot}`, spaceName: s, date, timeSlot: slot, reservedByUid: T(k), reservedByName: n }); }
  console.log("ok");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
