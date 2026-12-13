/**
 * Cloud Functions de Consorcio Transparente.
 *
 * closeExpiredVotes implementa el lado "servidor" de HU-02 Escenario 2 (Cierre
 * Automático): la app ya calcula el cierre en el cliente comparando fechas
 * (ver VoteRepository.isClosed en la app Android), pero eso es sólo una lectura
 * "de prestado" — hasta que esta función corre, el documento sigue con
 * isClosed = false. Esta función es la que de verdad marca isClosed = true y
 * dispara la notificación push, para que el cierre no dependa de que alguien
 * tenga la app abierta en ese momento.
 *
 * sendDueDateReminders implementa HU-09 Escenario 2 (Notificación Anticipada):
 * corre una vez por día y, para cada edificio, compara el día de hoy contra el
 * día de vencimiento de las expensas, avisando cuando falten
 * exactamente `reminderDaysBefore` días. Simplificación consciente para el MVP:
 * compara sólo el número de día del mes, sin ajustar meses de 28-31 días —
 * en un mes más corto que el día de vencimiento configurado, ese mes no
 * dispara el recordatorio (queda anotado como mejora futura).
 *
 * onTicketCreated/onTicketStatusChanged implementan HU-10: avisan al Administrador
 * cuando se reporta un ticket nuevo, y al inquilino que lo reportó cuando cambia de
 * estado. Usan dos tópicos nuevos que la app suscribe en MainActivity.onResume:
 * "building_{buildingId}_staff" (sólo Administrador) y "user_{uid}" (un único
 * usuario) — separados del tópico general "building_{buildingId}" porque estas
 * notificaciones no son para todo el edificio.
 *
 * sendBirthdayReminders (feature "Mi perfil" + "Cumpleaños"): corre una vez por
 * día y, para cada edificio, recorre buildings/{id}/residentProfiles (la copia
 * pública del perfil, sin datos financieros — ver firestore.rules) buscando a
 * quién le toca el cumpleaños hoy (comparando sólo día y mes, el año de
 * nacimiento no importa). Mismo tópico "building_{buildingId}" que
 * sendDueDateReminders, porque es un aviso para todo el edificio.
 *
 * deleteOldPosts (HU-05, Muro): corre una vez por día y borra toda publicación de
 * buildings/{id}/posts con más de 30 días desde createdAt, sin importar su status —
 * evita que el Muro acumule historial para siempre. Sólo Muro: los Tickets (reclamos)
 * quedan afuera a propósito, porque un reclamo resuelto puede estar imputado a una
 * liquidación de expensas y hay que poder rastrearlo.
 *
 * El consorcio no cobra alquiler (corrección de dominio, ver
 * docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md): el
 * alquiler es un contrato privado entre propietario e inquilino. Por eso se
 * eliminaron applyMonthlyRentIpcIncrease/applyManualRentIpcIncrease (ajuste del
 * alquiler por IPC) y el recordatorio de vencimiento del alquiler; los pagos son sólo
 * de expensas y sólo los hace el PROPIETARIO (art. 2048 CCyC).
 *
 * No se despliegan solas: hay que correr `firebase deploy --only functions` una
 * vez configurado el proyecto de Firebase (ver README.md de la raíz).
 */

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { MercadoPagoConfig, Preference, Payment, WebhookSignatureValidator } = require("mercadopago");

initializeApp();

const mercadoPagoAccessToken = defineSecret("MERCADO_PAGO_ACCESS_TOKEN");
const mercadoPagoWebhookSecret = defineSecret("MERCADO_PAGO_WEBHOOK_SECRET");

/**
 * Doble mayoría (art. 2060 CCyC): una opción se aprueba con más de la mitad de las
 * unidades del edificio Y más de la mitad de sus coeficientes. Misma lógica que
 * tallyVote (web/src/lib/votacion.ts) y VoteResult.kt; si cambia una, cambian las tres.
 * Una convocatoria vieja sin totales (totalUnits = 0) nunca queda aprobada.
 */
function tallyDoubleMajority(responses, optionCount, totalUnits, totalCoefficient) {
  const units = new Array(optionCount).fill(0);
  const coefficients = new Array(optionCount).fill(0);
  for (const r of responses) {
    const idx = r.optionIndex;
    if (typeof idx !== "number" || idx < 0 || idx >= optionCount) continue;
    units[idx] += 1;
    coefficients[idx] += typeof r.coefficient === "number" ? r.coefficient : 0;
  }
  const round2 = (n) => Math.round(n * 100) / 100;
  const rounded = coefficients.map(round2);
  const approvedIndex = units.findIndex((u, i) =>
    totalUnits > 0 && totalCoefficient > 0 && u * 2 > totalUnits && rounded[i] * 2 > totalCoefficient);
  return { units, coefficients: rounded, approvedIndex: approvedIndex === -1 ? null : approvedIndex };
}

exports.closeExpiredVotes = onSchedule("every 15 minutes", async () => {
  const db = getFirestore();
  const now = new Date();

  const buildingsSnap = await db.collection("buildings").get();

  for (const buildingDoc of buildingsSnap.docs) {
    const buildingId = buildingDoc.id;
    const votesSnap = await db
      .collection("buildings").doc(buildingId)
      .collection("votes")
      .where("isClosed", "==", false)
      .where("closesAt", "<=", now)
      .get();

    for (const voteDoc of votesSnap.docs) {
      const vote = voteDoc.data();

      // Tabula el resultado antes de cerrar, con la misma regla que los clientes
      // (lib/votacion.ts en la web, VoteResult.kt en Android): un voto por unidad
      // funcional, con el peso de su coeficiente, y doble mayoría absoluta sobre el
      // TOTAL del edificio (art. 2060 CCyC). Queda guardado en el documento para que el
      // resultado oficial no dependa de recalcularlo en cada cliente.
      const responsesSnap = await voteDoc.ref.collection("responses").get();
      const result = tallyDoubleMajority(
        responsesSnap.docs.map((r) => r.data()),
        (vote.options || []).length,
        vote.totalUnits || 0,
        vote.totalCoefficient || 0
      );

      await voteDoc.ref.update({
        isClosed: true,
        finalCounts: result.units,
        finalCoefficients: result.coefficients,
        approvedIndex: result.approvedIndex,
      });

      // Best-effort: notifica al tópico del edificio. Requiere que la app
      // suscriba a cada usuario al tópico `building_{buildingId}` al iniciar
      // sesión (todavía no implementado del lado de la app Android).
      try {
        await getMessaging().send({
          topic: `building_${buildingId}`,
          notification: {
            title: "Votación cerrada",
            body: result.approvedIndex === null
              ? `"${vote.title}" cerró sin que ninguna opción alcanzara la doble mayoría.`
              : `"${vote.title}" cerró: se aprobó "${vote.options[result.approvedIndex]}".`,
          },
        });
      } catch (err) {
        console.warn(`No se pudo notificar el cierre de la votación ${voteDoc.id}:`, err.message);
      }
    }
  }
});

exports.sendDueDateReminders = onSchedule("every day 09:00", async () => {
  const db = getFirestore();
  const today = new Date().getDate();

  const buildingsSnap = await db.collection("buildings").get();

  for (const buildingDoc of buildingsSnap.docs) {
    const building = buildingDoc.data();
    const anticipation = building.reminderDaysBefore ?? 5;

    if (!(building.chargesExpenses && today + anticipation === building.expensesDueDay)) continue;

    try {
      await getMessaging().send({
        topic: `building_${buildingDoc.id}`,
        notification: {
          title: "Vencimiento próximo",
          body: `En ${anticipation} día(s) vencen las expensas. Pagalas desde la app.`,
        },
      });
    } catch (err) {
      console.warn(`No se pudo notificar el vencimiento del edificio ${buildingDoc.id}:`, err.message);
    }
  }
});

exports.sendBirthdayReminders = onSchedule("every day 09:00", async () => {
  const db = getFirestore();
  const now = new Date();
  const todayMonth = now.getMonth();
  const todayDate = now.getDate();

  const buildingsSnap = await db.collection("buildings").get();

  for (const buildingDoc of buildingsSnap.docs) {
    const buildingId = buildingDoc.id;
    const profilesSnap = await db
      .collection("buildings").doc(buildingId)
      .collection("residentProfiles")
      .get();

    const birthdayNames = [];
    for (const profileDoc of profilesSnap.docs) {
      const birthDate = profileDoc.data().birthDate;
      if (!birthDate || typeof birthDate.toDate !== "function") continue;
      const d = birthDate.toDate();
      if (d.getMonth() === todayMonth && d.getDate() === todayDate) {
        birthdayNames.push(profileDoc.data().fullName || "un vecino");
      }
    }
    if (birthdayNames.length === 0) continue;

    try {
      await getMessaging().send({
        topic: `building_${buildingId}`,
        notification: {
          title: birthdayNames.length === 1 ? "🎉 Hoy es un cumpleaños" : "🎉 Hoy son varios cumpleaños",
          body: `Hoy cumple años ${birthdayNames.join(", ")}. ¡No te olvides de saludar!`,
        },
      });
    } catch (err) {
      console.warn(`No se pudo notificar los cumpleaños del edificio ${buildingId}:`, err.message);
    }
  }
});

exports.deleteOldPosts = onSchedule("every day 03:00", async () => {
  const db = getFirestore();
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const buildingsSnap = await db.collection("buildings").get();

  for (const buildingDoc of buildingsSnap.docs) {
    const oldPostsSnap = await db
      .collection("buildings").doc(buildingDoc.id)
      .collection("posts")
      .where("createdAt", "<=", cutoff)
      .get();
    if (oldPostsSnap.empty) continue;

    const batch = db.batch();
    oldPostsSnap.forEach((postDoc) => batch.delete(postDoc.ref));
    await batch.commit();
  }
});

exports.onTicketCreated = onDocumentCreated(
  "buildings/{buildingId}/tickets/{ticketId}",
  async (event) => {
    const ticket = event.data?.data();
    if (!ticket) return;

    try {
      await getMessaging().send({
        topic: `building_${event.params.buildingId}_staff`,
        notification: {
          title: "Nuevo ticket de mantenimiento",
          body: `${ticket.category || "Incidente"}: ${ticket.description || ""}`.trim(),
        },
      });
    } catch (err) {
      console.warn(`No se pudo notificar el ticket nuevo ${event.params.ticketId}:`, err.message);
    }
  }
);

exports.onTicketStatusChanged = onDocumentUpdated(
  "buildings/{buildingId}/tickets/{ticketId}",
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after || before.status === after.status || !after.reportedByUid) return;

    const statusLabels = {
      REPORTADO: "Reportado",
      EN_PRESUPUESTO: "En presupuesto",
      A_COBRAR: "A cobrar",
      RESUELTO: "Resuelto",
    };

    try {
      await getMessaging().send({
        topic: `user_${after.reportedByUid}`,
        notification: {
          title: "Tu ticket cambió de estado",
          body: `Ahora está "${statusLabels[after.status] || after.status}".`,
        },
      });
    } catch (err) {
      console.warn(`No se pudo notificar el cambio de estado del ticket ${event.params.ticketId}:`, err.message);
    }
  }
);

/**
 * HU-04: genera una preferencia de Checkout Pro para que el inquilino pague por
 * Mercado Pago. El monto se calcula acá (server-side) a partir de lo que el
 * Administrador le asignó al usuario en Firestore — nunca se confía en un monto
 * mandado por el cliente (mismo criterio que "monto congelado" ya usa la
 * transferencia). external_reference = "{buildingId}_{uid}_{period}": es lo único
 * que mercadoPagoWebhook usa después para encontrar este Payment.
 */
exports.createMercadoPagoPreference = onCall(
  { secrets: [mercadoPagoAccessToken] },
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Tenés que iniciar sesión.");
    const { buildingId, period } = request.data || {};
    if (!buildingId || !period || !/^\d{4}-\d{2}$/.test(period)) {
      throw new HttpsError("invalid-argument", "Falta buildingId o period, o period no tiene el formato yyyy-MM.");
    }

    const uid = request.auth.uid;
    const db = getFirestore();

    const [userSnap, buildingSnap] = await Promise.all([
      db.collection("users").doc(uid).get(),
      db.collection("buildings").doc(buildingId).get(),
    ]);
    if (!userSnap.exists || !buildingSnap.exists) {
      throw new HttpsError("failed-precondition", "No se encontró tu perfil o tu edificio.");
    }
    const user = userSnap.data();
    // El usuario tiene que pertenecer a este edificio — si no, un llamado directo a
    // esta función (fuera de la UI) podría escribir un Payment bajo un edificio ajeno.
    if (user.buildingId !== buildingId) {
      throw new HttpsError("permission-denied", "No pertenecés a ese edificio.");
    }
    // Las expensas las debe el propietario de la unidad (art. 2048 CCyC), no el
    // ocupante — mismo criterio que la regla de payments en firestore.rules.
    if (user.role !== "PROPIETARIO") {
      throw new HttpsError("permission-denied", "Sólo el propietario de la unidad paga las expensas.");
    }
    const building = buildingSnap.data();
    const breakdown = {};
    if (building.chargesExpenses && user.expensesAmount > 0) breakdown.expensas = user.expensesAmount;
    const amount = Object.values(breakdown).reduce((a, b) => a + b, 0);
    if (amount <= 0) throw new HttpsError("failed-precondition", "No tenés un monto asignado.");

    const paymentId = `${uid}_${period}`;
    const paymentRef = db.collection("buildings").doc(buildingId)
      .collection("payments").doc(paymentId);

    // No pisar un pago ya resuelto (PAGADO) ni uno de transferencia en curso — sólo se
    // puede crear una preferencia nueva si no hay Payment todavía, o si el que hay es
    // un intento de Mercado Pago anterior que nunca se confirmó (reintento tras cerrar
    // el checkout sin pagar: ver PagarActivity.render()).
    await db.runTransaction(async (tx) => {
      const existingSnap = await tx.get(paymentRef);
      if (existingSnap.exists) {
        const existing = existingSnap.data();
        const canOverwrite = existing.status === "A_VERIFICAR" && existing.method === "MERCADO_PAGO";
        if (!canOverwrite) {
          throw new HttpsError("failed-precondition", "Ya tenés un pago registrado para este período.");
        }
      }
      tx.set(paymentRef, {
        uid,
        period,
        breakdown,
        amount,
        method: "MERCADO_PAGO",
        status: "A_VERIFICAR",
        createdAt: new Date(),
      });
    });

    let preference;
    try {
      const client = new MercadoPagoConfig({ accessToken: mercadoPagoAccessToken.value() });
      preference = await new Preference(client).create({
        body: {
          items: [{ title: `Expensas ${period}`, quantity: 1, unit_price: amount }],
          external_reference: `${buildingId}_${uid}_${period}`,
          notification_url: process.env.MERCADO_PAGO_WEBHOOK_URL || undefined,
        },
      });
    } catch (err) {
      console.error("Error creando la preferencia de Mercado Pago:", err.message);
      throw new HttpsError("unavailable", "No se pudo conectar con Mercado Pago. Probá de nuevo en un rato.");
    }

    // sandbox_init_point sólo viene poblado cuando se usan credenciales de prueba de
    // Mercado Pago; con credenciales de producción, init_point ya es la URL correcta.
    // Nunca preferir sandbox "si existe": con cuenta real, Mercado Pago puede devolver
    // ambos campos y el fallback dejaría a todo el mundo pagando en el ambiente de
    // prueba (ver revisión final del plan de HU-04).
    return { initPoint: preference.init_point };
  }
);

/**
 * HU-10 Escenario 3: genera una preferencia de Checkout Pro para que el inquilino que
 * reportó el ticket pague el costo de la reparación. A diferencia de
 * createMercadoPagoPreference, no escribe nada en Firestore acá — el Ticket ya existe
 * en A_COBRAR, y no hay estado especulativo que crear: cerrar el checkout sin pagar y
 * reintentar más tarde es seguro porque el ticket nunca sale de A_COBRAR hasta que el
 * webhook confirma. external_reference = "ticket_{buildingId}_{ticketId}" (prefijo
 * "ticket_" para que mercadoPagoWebhook lo distinga de un pago de expensas).
 */
exports.createTicketMercadoPagoPreference = onCall(
  { secrets: [mercadoPagoAccessToken] },
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Tenés que iniciar sesión.");
    const { buildingId, ticketId } = request.data || {};
    if (!buildingId || !ticketId) throw new HttpsError("invalid-argument", "Falta buildingId o ticketId.");

    const ticketRef = getFirestore()
      .collection("buildings").doc(buildingId)
      .collection("tickets").doc(ticketId);
    const ticketSnap = await ticketRef.get();
    if (!ticketSnap.exists) throw new HttpsError("not-found", "No se encontró el ticket.");
    const ticket = ticketSnap.data();

    // Sólo quien reportó el ticket puede pagarlo (decisión de producto: el
    // Admin/Encargado sigue usando el pago manual, ver TicketRepository.kt) — nunca se
    // confía en qué botón muestra la UI, se valida de nuevo acá. Chequea también el rol:
    // un Encargado/Administrador que reportó su propio ticket no debe poder pagarlo por
    // Mercado Pago (Review Focus del plan), no sólo no ver el botón.
    if (ticket.reportedByUid !== request.auth.uid) {
      throw new HttpsError("permission-denied", "Sólo quien reportó el ticket puede pagarlo.");
    }
    const userSnap = await getFirestore().collection("users").doc(request.auth.uid).get();
    const userRole = userSnap.exists ? userSnap.data().role : "";
    if (userRole === "ADMINISTRADOR" || userRole === "ENCARGADO") {
      throw new HttpsError("permission-denied", "El Encargado/Administrador paga con el comprobante manual.");
    }
    if (ticket.status !== "A_COBRAR") {
      throw new HttpsError("failed-precondition", "Este ticket no está listo para cobrar.");
    }
    const amount = ticket.budgetAmount;
    if (!(amount > 0)) throw new HttpsError("failed-precondition", "El ticket no tiene un monto a cobrar.");

    let preference;
    try {
      const client = new MercadoPagoConfig({ accessToken: mercadoPagoAccessToken.value() });
      preference = await new Preference(client).create({
        body: {
          items: [{ title: `Reparación: ${ticket.category || "Ticket"}`, quantity: 1, unit_price: amount }],
          external_reference: `ticket_${buildingId}_${ticketId}`,
          notification_url: process.env.MERCADO_PAGO_WEBHOOK_URL || undefined,
        },
      });
    } catch (err) {
      console.error("Error creando la preferencia de Mercado Pago para el ticket:", err.message);
      throw new HttpsError("unavailable", "No se pudo conectar con Mercado Pago. Probá de nuevo en un rato.");
    }

    // Ver el comentario de createMercadoPagoPreference: nunca sandbox_init_point.
    return { initPoint: preference.init_point };
  }
);

/**
 * HU-04/HU-10: recibe la notificación de Mercado Pago cuando un pago se confirma.
 * Público (Mercado Pago lo llama directo, sin pasar por Firebase Auth).
 *
 * Por qué una firma inválida no corta el aviso: el aviso en sí no decide nada. Sólo
 * trae el id de un pago, y lo que marca algo como pagado es la consulta de ese pago a
 * la API de Mercado Pago con nuestro Access Token (que sólo devuelve pagos cobrados por
 * esta cuenta), cruzada después contra el Payment o el Ticket (método, monto, estado).
 * Un aviso falso, entonces, a lo sumo dispara una consulta que no confirma nada. La
 * firma se sigue validando con el validador del propio SDK y queda en el log, pero no
 * es requisito: el panel de Mercado Pago no deja ver la clave secreta del webhook
 * (sólo restablecerla, siempre tapada), así que exigirla dejaba sin confirmar los pagos
 * reales. El id tiene que ser numérico, como todo id de pago de Mercado Pago, para no
 * consultar a la API con cualquier cosa.
 *
 * Resuelve dos tipos de recurso según el prefijo de external_reference: un pago de
 * expensas (HU-04, resolveRentPayment) o un pago de reparación de ticket
 * (HU-10 Escenario 3, resolveTicketPayment). Responde 200 salvo un id inválido (400) o
 * un error nuestro (500): la escritura de cada resolve* es idempotente, así que
 * Mercado Pago reintentando ante un 500 es seguro, y evita que un pago ya hecho quede
 * sin confirmar para siempre por un error transitorio de nuestro lado.
 */
exports.mercadoPagoWebhook = onRequest(
  { secrets: [mercadoPagoAccessToken, mercadoPagoWebhookSecret] },
  async (req, res) => {
    const dataId = String(req.query["data.id"] || req.body?.data?.id || "");
    try {
      WebhookSignatureValidator.validate({
        xSignature: req.headers["x-signature"],
        xRequestId: req.headers["x-request-id"],
        dataId,
        secret: mercadoPagoWebhookSecret.value(),
      });
    } catch (err) {
      console.warn("Webhook de Mercado Pago sin firma válida; se confirma consultando el pago:", err.message);
    }

    if (req.body?.type !== "payment" || !dataId) {
      res.status(200).send("ignored");
      return;
    }
    if (!/^\d{1,20}$/.test(dataId)) {
      res.status(400).send("invalid payment id");
      return;
    }

    try {
      const client = new MercadoPagoConfig({ accessToken: mercadoPagoAccessToken.value() });
      const mpPayment = await new Payment(client).get({ id: dataId });

      if (mpPayment.status !== "approved") {
        res.status(200).send("not approved yet");
        return;
      }

      const externalReference = mpPayment.external_reference || "";
      if (externalReference.startsWith("ticket_")) {
        await resolveTicketPayment(externalReference, mpPayment);
      } else {
        await resolveRentPayment(externalReference, mpPayment);
      }
      res.status(200).send("ok");
    } catch (err) {
      // 500 (no 200): las escrituras de resolveRentPayment/resolveTicketPayment son
      // idempotentes, así que un reintento de Mercado Pago ante un error transitorio
      // (timeout de su propia API, un hiccup de Firestore) es seguro. Si devolviéramos
      // 200 acá, un pago ya hecho podría quedar sin confirmar para siempre sin que nada
      // lo reintente.
      console.error("Error procesando webhook de Mercado Pago:", err.message);
      res.status(500).send("error logged");
    }
  }
);

/**
 * HU-04: resuelve un pago de expensas. external_reference =
 * "{buildingId}_{uid}_{period}" (ver createMercadoPagoPreference) — uid y period nunca
 * se infieren de otra forma; si no matchea este formato o el documento no existe, se
 * loguea y no se escribe nada. Cruza el pago de Mercado Pago contra el Payment antes de
 * marcarlo PAGADO: una preferencia vieja que se paga tarde, o una notificación para un
 * pago que ya se resolvió por otro medio, no debe pisar nada.
 */
async function resolveRentPayment(externalReference, mpPayment) {
  const parts = externalReference.split("_");
  if (parts.length < 3) {
    console.warn("external_reference con formato inesperado:", externalReference);
    return;
  }
  const [buildingId, uid, period] = [parts[0], parts[1], parts.slice(2).join("_")];
  const paymentRef = getFirestore()
    .collection("buildings").doc(buildingId)
    .collection("payments").doc(`${uid}_${period}`);
  const paymentSnap = await paymentRef.get();
  if (!paymentSnap.exists) {
    console.warn(`Webhook de Mercado Pago sin Payment existente: ${buildingId}_${uid}_${period}`);
    return;
  }

  const existing = paymentSnap.data();
  if (existing.status === "PAGADO") return;
  if (existing.method !== "MERCADO_PAGO") {
    console.warn(`Webhook de Mercado Pago para un Payment de otro método: ${buildingId}_${uid}_${period}`);
    return;
  }
  if (
    typeof mpPayment.transaction_amount === "number" &&
    Math.abs(mpPayment.transaction_amount - existing.amount) > 0.01
  ) {
    console.warn(`Monto del pago de Mercado Pago no coincide con el Payment: ${buildingId}_${uid}_${period}`);
    return;
  }

  await paymentRef.update({
    status: "PAGADO",
    mercadoPagoPaymentId: String(mpPayment.id),
    verifiedAt: new Date(),
  });
}

/**
 * HU-10 Escenario 3: resuelve un pago de reparación de ticket. external_reference =
 * "ticket_{buildingId}_{ticketId}" (ver createTicketMercadoPagoPreference). Mismo
 * criterio que resolveRentPayment: nunca sobrescribe un ticket que ya no está
 * A_COBRAR, ni uno cuyo monto no coincide con lo que pagó el inquilino.
 */
async function resolveTicketPayment(externalReference, mpPayment) {
  const rest = externalReference.slice("ticket_".length);
  const parts = rest.split("_");
  if (parts.length < 2) {
    console.warn("external_reference de ticket con formato inesperado:", externalReference);
    return;
  }
  const buildingId = parts[0];
  const ticketId = parts.slice(1).join("_");
  const ticketRef = getFirestore()
    .collection("buildings").doc(buildingId)
    .collection("tickets").doc(ticketId);
  const ticketSnap = await ticketRef.get();
  if (!ticketSnap.exists) {
    console.warn(`Webhook de Mercado Pago sin Ticket existente: ${buildingId}/${ticketId}`);
    return;
  }

  const ticket = ticketSnap.data();
  if (ticket.status === "RESUELTO") {
    // Reintento idempotente del mismo pago (p.ej. Mercado Pago reenvía el webhook):
    // silencioso. Un pago aprobado DISTINTO en un ticket ya resuelto es un cobro
    // duplicado real (el Admin lo marcó pagado a mano mientras el inquilino estaba en
    // el checkout, o el inquilino pagó dos preferencias) — hay que poder detectarlo.
    if (ticket.mercadoPagoPaymentId !== String(mpPayment.id)) {
      console.warn(
        `Webhook de Mercado Pago: pago aprobado distinto para un ticket ya RESUELTO (posible cobro duplicado): ${buildingId}/${ticketId}, mercadoPagoPaymentId=${mpPayment.id}`
      );
    }
    return;
  }
  if (ticket.status !== "A_COBRAR") {
    console.warn(`Webhook de Mercado Pago para un ticket que no está A_COBRAR: ${buildingId}/${ticketId}`);
    return;
  }
  if (
    typeof mpPayment.transaction_amount === "number" &&
    Math.abs(mpPayment.transaction_amount - ticket.budgetAmount) > 0.01
  ) {
    console.warn(`Monto del pago de Mercado Pago no coincide con el ticket: ${buildingId}/${ticketId}`);
    return;
  }

  await ticketRef.update({
    status: "RESUELTO",
    mercadoPagoPaymentId: String(mpPayment.id),
  });
}
