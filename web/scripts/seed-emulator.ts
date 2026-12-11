// Siembra datos de prueba en el Firebase Local Emulator Suite (Auth + Firestore) para
// desarrollar y probar la web sin un proyecto de Firebase real. Ver web/README.md.
//
// Uso: firebase emulators:exec --only auth,firestore "cd web && npm run seed"

const PROJECT_ID = "demo-consorcio-transparente";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.GCLOUD_PROJECT = PROJECT_ID;

import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";

initializeApp({ projectId: PROJECT_ID });

const auth = getAuth();
const db = getFirestore();

async function createAuthUser(email: string, password: string): Promise<string> {
  const existing = await auth.getUserByEmail(email).catch(() => null);
  if (existing) return existing.uid;
  const user = await auth.createUser({ email, password });
  return user.uid;
}

async function seed() {
  const buildingId = "building-demo";

  const adminUid = await createAuthUser("admin@test.com", "test1234");
  // Dos propietarios (titulares de unidad: pagan expensas y votan) y un inquilino
  // (ocupante: no debe expensas ni vota) — ver
  // docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md.
  const tenant1Uid = await createAuthUser("propietario1@test.com", "test1234");
  const tenant2Uid = await createAuthUser("propietario2@test.com", "test1234");
  const tenant3Uid = await createAuthUser("inquilino@test.com", "test1234");

  await db.doc(`users/${adminUid}`).set({
    uid: adminUid,
    fullName: "Marta Gómez (Admin)",
    email: "admin@test.com",
    role: "ADMINISTRADOR",
    buildingId,
    unitId: "",
    phone: "",
    expensesAmount: 0,
    photoUrl: "",
    birthDate: null,
  });
  await db.doc(`buildings/${buildingId}/residentProfiles/${adminUid}`).set({
    uid: adminUid,
    fullName: "Marta Gómez (Admin)",
    photoUrl: "",
    birthDate: null,
  });

  // propietario1 con expensesAmount > 0 (y un pago ya PAGADO el mes pasado) para poder
  // probar Mis expensas/Pagar de punta a punta sin tener que asignarle un monto
  // primero desde Unidades; además integra el consejo de propietarios. propietario1 cumple años
  // HOY (calculado en el momento de sembrar, no un valor fijo) para que la sección
  // "Cumpleaños" tenga algo que mostrar en "Hoy" apenas se siembra; inquilino2
  // cumple en unos días, para ver la lista de "Próximos"; inquilino3 no tiene
  // fecha cargada, para ver el caso "todavía no la completó".
  const today = new Date();
  const todaysBirthday = new Date(1990, today.getMonth(), today.getDate());
  const inFewDays = new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000);
  const upcomingBirthday = new Date(1992, inFewDays.getMonth(), inFewDays.getDate());

  const tenants = [
    {
      uid: tenant1Uid,
      fullName: "Inés Robledo (4B)",
      email: "propietario1@test.com",
      role: "PROPIETARIO",
      councilMember: true,
      expensesAmount: 25000,
      birthDate: todaysBirthday,
      floor: "4",
      letter: "B",
      coefficient: 3.2,
    },
    {
      uid: tenant2Uid,
      fullName: "Juan Pereyra (7C)",
      email: "propietario2@test.com",
      role: "PROPIETARIO",
      councilMember: false,
      expensesAmount: 0,
      birthDate: upcomingBirthday,
      floor: "7",
      letter: "C",
      coefficient: 5.75,
    },
    {
      uid: tenant3Uid,
      fullName: "Lucía Fariña (inquilina del 2A)",
      email: "inquilino@test.com",
      role: "INQUILINO",
      councilMember: false,
      expensesAmount: 0,
      birthDate: null,
      floor: "2",
      letter: "A",
      coefficient: 0,
    },
  ];
  for (const t of tenants) {
    await db.doc(`users/${t.uid}`).set({
      uid: t.uid,
      fullName: t.fullName,
      email: t.email,
      role: t.role,
      councilMember: t.councilMember,
      buildingId,
      unitId: "",
      phone: "",
      expensesAmount: t.expensesAmount,
      floor: t.floor,
      letter: t.letter,
      coefficient: t.coefficient,
      photoUrl: "",
      birthDate: t.birthDate ? Timestamp.fromDate(t.birthDate) : null,
    });
    // Copia pública en residentProfiles (ver firestore.rules): lo que puede leer
    // cualquier vecino del edificio, sin expensesAmount.
    await db.doc(`buildings/${buildingId}/residentProfiles/${t.uid}`).set({
      uid: t.uid,
      fullName: t.fullName,
      photoUrl: "",
      birthDate: t.birthDate ? Timestamp.fromDate(t.birthDate) : null,
    });
  }

  await db.doc(`buildings/${buildingId}`).set({
    id: buildingId,
    name: "Edificio de prueba (seed)",
    address: "Av. Libertador 1420",
    chargesExpenses: true,
    expensesDueDay: 10,
    // Fondo de reserva (art. 2050 CCyC): 2,5 % sobre la parte prorrateada.
    reserveFundPercent: 2.5,
    reminderDaysBefore: 5,
    hasEncargado: true,
    amenities: [],
    adminUid,
    cbu: "",
    alias: "",
  });

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastPeriod = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;
  // Aporte del mes pasado al fondo de reserva, para que el saldo no arranque en 0.
  await db.doc(`buildings/${buildingId}/reserveFundMovements/${lastPeriod}`).set({
    type: "CONTRIBUCION",
    amount: 12000,
    period: lastPeriod,
    description: `Aporte de las expensas de ${lastPeriod} (2.5 %)`,
    receiptUrl: "",
    createdByUid: adminUid,
    createdAt: Timestamp.fromDate(lastMonth),
  });
  await db.doc(`buildings/${buildingId}/payments/${tenant1Uid}_${lastPeriod}`).set({
    uid: tenant1Uid,
    period: lastPeriod,
    breakdown: { expensas: 25000 },
    amount: 25000,
    method: "TRANSFERENCIA",
    status: "PAGADO",
    receiptUrl: "https://example.com/comprobante-fake.jpg",
    mercadoPagoPaymentId: "",
    rejectionReason: "",
    createdAt: Timestamp.fromDate(lastMonth),
    verifiedAt: Timestamp.fromDate(lastMonth),
    verifiedByUid: adminUid,
  });

  // Ids explícitos (no .add()) para que correr la semilla dos veces no duplique gastos.
  await db.doc(`buildings/${buildingId}/expenses/expense-sueldo`).set({
    description: "Sueldo encargado - octubre",
    category: "OTRO",
    providerName: "",
    amount: 50000,
    receiptUrl: "https://example.com/comprobante-fake.jpg",
    status: "VERIFICADO",
    createdByUid: adminUid,
    createdAt: FieldValue.serverTimestamp(),
  });
  await db.doc(`buildings/${buildingId}/expenses/expense-porton`).set({
    description: "Reparación portón (sin comprobante todavía)",
    category: "MANO_DE_OBRA",
    providerName: "",
    amount: 12000,
    receiptUrl: "",
    status: "BLOQUEADO",
    createdByUid: adminUid,
    createdAt: FieldValue.serverTimestamp(),
  });

  const closesIn7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  await db.doc(`buildings/${buildingId}/votes/vote-pintura`).set({
    id: "vote-pintura",
    title: "¿Pintamos el palier este mes?",
    description: "Presupuesto ya aprobado por Gastos — falta definir el color.",
    options: ["Gris claro", "Blanco roto", "Dejarlo como está"],
    closesAt: Timestamp.fromDate(closesIn7Days),
    isClosed: false,
    createdByUid: adminUid,
    createdAt: FieldValue.serverTimestamp(),
    // Base de la doble mayoría (art. 2060 CCyC): los dos propietarios con coeficiente.
    totalUnits: 2,
    totalCoefficient: 8.95,
  });

  await db.doc(`buildings/${buildingId}/posts/post-corte-agua`).set({
    id: "post-corte-agua",
    title: "Corte de agua programado",
    body: "El jueves de 10 a 14hs por mantenimiento del tanque. Disculpen las molestias.",
    imageUrl: "",
    status: "APROBADO",
    authorUid: adminUid,
    authorName: "Marta Gómez (Admin)",
    createdAt: FieldValue.serverTimestamp(),
  });
  // PENDIENTE a propósito: no debería aparecer en el muro de un Inquilino todavía.
  await db.doc(`buildings/${buildingId}/posts/post-pendiente`).set({
    id: "post-pendiente",
    title: "Venta de bicicleta usada",
    body: "Alguien dejó esto sin moderar todavía.",
    imageUrl: "",
    status: "PENDIENTE",
    authorUid: tenant2Uid,
    authorName: "Juan Pereyra (7C)",
    createdAt: FieldValue.serverTimestamp(),
  });

  await db.doc("providers/provider-plomero").set({
    id: "provider-plomero",
    name: "Plomería Rodríguez",
    category: "Plomería",
    phone: "11-5555-1234",
    averageRating: 4.5,
    ratingCount: 2,
  });

  // Un ticket ya derivado a ese mismo proveedor (ver TicketsPage.tsx: el Inquilino
  // elige esto al reportar) y otro que quedó para Administración, para probar
  // TicketsAdminPage.tsx de punta a punta sin tener que reportar uno a mano primero.
  await db.doc(`buildings/${buildingId}/tickets/ticket-perdida-agua`).set({
    category: "Plomería",
    description: "Pérdida de agua en el baño de la unidad 4B.",
    photoUrl: "",
    status: "REPORTADO",
    budgetAmount: 0,
    purchaseReceiptUrl: "",
    paymentReceiptUrl: "",
    mercadoPagoPaymentId: "",
    reportedByUid: tenant1Uid,
    assignedToUid: "",
    routing: "PROVEEDOR",
    routedProviderId: "provider-plomero",
    routedProviderName: "Plomería Rodríguez",
    createdAt: FieldValue.serverTimestamp(),
  });
  await db.doc(`buildings/${buildingId}/tickets/ticket-luz-palier`).set({
    category: "Electricidad",
    description: "La luz del palier del 3er piso parpadea.",
    photoUrl: "",
    status: "REPORTADO",
    budgetAmount: 0,
    purchaseReceiptUrl: "",
    paymentReceiptUrl: "",
    mercadoPagoPaymentId: "",
    reportedByUid: tenant2Uid,
    assignedToUid: "",
    routing: "ADMINISTRACION",
    routedProviderId: "",
    routedProviderName: "",
    createdAt: FieldValue.serverTimestamp(),
  });

  console.log("Semilla cargada:");
  console.log(`  Edificio: ${buildingId}`);
  console.log(`  Admin: admin@test.com / test1234`);
  console.log(`  Propietarios: propietario1@test.com (4B, expensas $25.000, pago PAGADO el mes pasado, integra el consejo), propietario2@test.com (7C) / test1234`);
  console.log(`  Inquilino: inquilino@test.com (2A, no paga expensas ni vota) / test1234`);
  console.log(`  Unidades: inquilino1 en 4B (coeficiente 3.2%), inquilino2 en 7C (coeficiente 5.75%), inquilino3 sin piso/letra/coeficiente todavía`);
  console.log(`  Gastos: 1 VERIFICADO ($50.000), 1 BLOQUEADO ($12.000)`);
  console.log(`  Cumpleaños: inquilino1 hoy, inquilino2 en 4 días, inquilino3 sin fecha cargada`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error sembrando datos:", err);
    process.exit(1);
  });
