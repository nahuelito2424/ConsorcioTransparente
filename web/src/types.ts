// Interfaces espejo de los modelos Kotlin que la web toca (ver
// app/src/main/java/com/consorciotransparente/app/data/model/). No son una copia 1:1
// de toda la app — sólo los campos que esta web lee o escribe.

// Roles del régimen de propiedad horizontal (CCyC, arts. 2037 a 2072 — ver
// docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md):
// - ADMINISTRADOR: representante legal del consorcio (art. 2065).
// - PROPIETARIO: titular de la unidad funcional; se le liquidan las expensas en
//   proporción a su coeficiente (art. 2048), las paga y vota (art. 2060). Sólo el
//   Administrador asigna este rol, después de verificar la titularidad.
// - INQUILINO: ocupante; usa el edificio pero no debe expensas al consorcio ni
//   integra la asamblea. Toda cuenta nueva nace con este rol.
// El rol ENCARGADO existió en versiones anteriores y se eliminó del sistema.
export type Role = "ADMINISTRADOR" | "PROPIETARIO" | "INQUILINO";

/** Marca de "última vez que vi esta sección" por categoría — usada para la campanita
 * de notificaciones (ver useNotifications.ts). Opcional porque los perfiles creados
 * antes de esta feature no lo tienen todavía (undefined = nunca visto, se trata
 * igual que "hace mucho"). */
export interface NotificationsSeenAt {
  muro?: Date | null;
  tickets?: Date | null;
  cumpleanos?: Date | null;
}

/** users/{uid} — photoUrl/birthDate/phone son del perfil ("Mi perfil"); se
 * duplican (salvo phone) en buildings/{buildingId}/residentProfiles/{uid} porque
 * este documento sólo lo puede leer su propio dueño o el Administrador (ver
 * firestore.rules) y la sección "Cumpleaños" necesita que cualquier vecino vea el
 * nombre/foto/fecha de nacimiento de los demás, sin exponer expensesAmount. */
export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: Role;
  buildingId: string;
  unitId: string;
  /** Expensas del período — sólo tiene sentido para un PROPIETARIO (el consorcio no
   * cobra alquiler: ese campo, rentAmount, se eliminó del sistema). */
  expensesAmount: number;
  /** Integra el consejo de propietarios (art. 2064 CCyC). Sólo lo pone el
   * Administrador, y sólo vale para un PROPIETARIO (ver isCouncilMember en
   * firestore.rules). */
  councilMember?: boolean;
  phone?: string;
  photoUrl?: string;
  birthDate?: Date | null;
  /** Piso y letra de la unidad (ej. "4" y "B") — reemplaza al viejo modelo de
   * `buildings/{id}/units` con alícuota (sacado del todo: la liquidación de
   * expensas volvió a ser un monto manual por inquilino, no prorrateado). Lo edita
   * el propio inquilino en "Mi perfil", o el Administrador desde Unidades — ambos
   * sobre el mismo `users/{uid}`, sin un documento de unidad aparte. */
  floor?: string;
  letter?: string;
  /** Coeficiente de copropiedad de la unidad (porcentual indiviso), en porcentaje
   * (ej. 2.35 = 2,35%) — lo carga sólo el Administrador desde Unidades, sólo para un
   * PROPIETARIO. Se usa para prorratear las expensas (lib/expensasLiquidacion.ts) y
   * para la doble mayoría de las votaciones (lib/votacion.ts). */
  coefficient?: number;
  notificationsSeenAt?: NotificationsSeenAt;
}

/** buildings/{buildingId}/residentProfiles/{uid} — copia pública (dentro del
 * edificio) de los datos no sensibles del perfil, para la sección "Cumpleaños" y
 * cualquier lista que quiera mostrar nombre/foto de un vecino. Ver firestore.rules. */
export interface ResidentProfile {
  uid: string;
  fullName: string;
  photoUrl: string;
  birthDate: Date | null;
}

/** buildings/{buildingId} */
export interface Building {
  id: string;
  name: string;
  address: string;
  chargesExpenses: boolean;
  amenities: string[];
  /** % de la parte prorrateada de cada expensa que va al fondo de reserva (art. 2050
   * CCyC), ej. 2.5 = 2,5 %. Lo fija el Administrador en Gastos. Ausente o 0 = fondo
   * inactivo. */
  reserveFundPercent?: number;
}

export type ExpenseCategory =
  | "REPUESTOS"
  | "MANO_DE_OBRA"
  | "PLOMERIA"
  | "ELECTRICIDAD"
  | "GAS"
  | "ALBANILERIA"
  | "LIMPIEZA"
  | "OTRO";

export type ExpenseStatus = "VERIFICADO" | "BLOQUEADO";

/** buildings/{buildingId}/expenses/{expenseId}. `imputedToUid` (backlog "Expensas
 * dinámicas"): si está cargado, este gasto es individual de la unidad de ese residente —
 * no entra en los gastos comunes a prorratear, se suma completo a la liquidación del
 * propietario de esa unidad (ver lib/expensasLiquidacion.ts). Vacío/sin cargar = gasto general del edificio,
 * como siempre. */
export interface Expense {
  id: string;
  description: string;
  category: ExpenseCategory;
  providerName: string;
  amount: number;
  receiptUrl: string;
  status: ExpenseStatus;
  createdByUid: string;
  createdAt: Date | null;
  imputedToUid?: string;
}

/** buildings/{buildingId}/votes/{voteId} — espejo de VoteTopic.kt (Android, HU-02).
 * `totalUnits`/`totalCoefficient` son la base del cómputo de la doble mayoría (art.
 * 2060 CCyC: mayoría sobre la TOTALIDAD de las unidades y de los coeficientes, no
 * sobre los votos emitidos). Los fija el Administrador al crear la convocatoria, con
 * las unidades que en ese momento tienen propietario y coeficiente. Opcionales sólo
 * por las votaciones creadas antes de esta corrección. */
export interface VoteTopic {
  id: string;
  title: string;
  description: string;
  options: string[];
  closesAt: Date | null;
  isClosed: boolean;
  createdByUid: string;
  createdAt: Date | null;
  totalUnits?: number;
  totalCoefficient?: number;
}

/** buildings/{buildingId}/votes/{voteId}/responses/{uid} — espejo de VoteResponse.kt.
 * Un voto por unidad funcional: lo emite su PROPIETARIO, y guarda su coeficiente
 * (la regla exige que coincida con el del perfil). */
export interface VoteResponse {
  uid: string;
  optionIndex: number;
  coefficient?: number;
}

/** providers/{providerId} — espejo de Provider.kt (Android, HU-08, directorio global). */
export interface Provider {
  id: string;
  name: string;
  category: string;
  phone: string;
  averageRating: number;
  ratingCount: number;
}

/** providers/{providerId}/reviews/{reviewId} — espejo de ProviderReview.kt. */
export interface ProviderReview {
  id: string;
  authorUid: string;
  comment: string;
  stars: number;
  expenseId: string;
}

/** buildings/{buildingId}/reservations/{id} — espejo de Reservation.kt (Android, HU-06). */
export interface Reservation {
  id: string;
  spaceName: string;
  date: string; // yyyy-MM-dd
  timeSlot: string;
  reservedByUid: string;
  reservedByName: string;
}

export type TicketStatus = "REPORTADO" | "EN_PRESUPUESTO" | "A_COBRAR" | "RESUELTO";

/** A quién deriva el propio Inquilino su reclamo al reportarlo — nuevo campo sólo de
 * la web (sin equivalente en Android todavía): o elige un proveedor puntual del
 * directorio (`routedProviderId`/`routedProviderName`, filtrado por categoría), o lo
 * deja para que lo resuelva la Administración del edificio. `null` sólo puede darse en
 * tickets creados antes de esta feature (los nuevos siempre traen uno de los dos). */
export type TicketRouting = "PROVEEDOR" | "ADMINISTRACION" | null;

/** buildings/{buildingId}/tickets/{ticketId} — espejo de Ticket.kt (Android, HU-10). */
export interface Ticket {
  id: string;
  category: string;
  description: string;
  photoUrl: string;
  status: TicketStatus;
  budgetAmount: number;
  purchaseReceiptUrl: string;
  paymentReceiptUrl: string;
  mercadoPagoPaymentId: string;
  reportedByUid: string;
  assignedToUid: string;
  routing: TicketRouting;
  routedProviderId: string;
  routedProviderName: string;
  createdAt: Date | null;
}

export type PostStatus = "PENDIENTE" | "APROBADO" | "RECHAZADO";

/** buildings/{buildingId}/posts/{postId} — espejo de Post.kt (Android, HU-05). */
export interface Post {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  status: PostStatus;
  authorUid: string;
  authorName: string;
  createdAt: Date | null;
}

export type PaymentStatus = "A_VERIFICAR" | "PAGADO" | "RECHAZADO";

/** buildings/{buildingId}/payments/{uid}_{period} — espejo de Payment.kt (Android).
 * El Administrador sólo la lee y la verifica/rechaza; el propio Inquilino además la
 * crea al subir su comprobante (ver useMyPayments.ts). */
export interface Payment {
  id: string;
  uid: string;
  period: string;
  breakdown: Record<string, number>;
  amount: number;
  method: string;
  status: PaymentStatus;
  receiptUrl: string;
  rejectionReason: string;
  createdAt: Date | null;
}

/** buildings/{buildingId}/reserveFundMovements/{id} — libro del fondo de reserva (art.
 * 2050 CCyC). CONTRIBUCION: el aporte del período, con id = period (cada recálculo lo
 * sobreescribe, nunca lo duplica); RETIRO: el Administrador usa el fondo, con motivo y
 * comprobante obligatorio, id autogenerado. El saldo es la suma de los movimientos. */
export interface ReserveFundMovement {
  id: string;
  type: "CONTRIBUCION" | "RETIRO";
  amount: number;
  period: string;
  description: string;
  receiptUrl: string;
  createdByUid: string;
  createdAt: Date | null;
}

/** buildings/{buildingId}/expensasLiquidaciones/{uid}_{period} — cómo se llegó a la
 * expensa de un propietario en un período (prorrateo + aporte al fondo + imputado
 * individual), para que Facturas muestre el desglose exacto. Lo escribe el Administrador
 * en el mismo batch que actualiza users/{uid}.expensesAmount. */
export interface ExpensasLiquidacion {
  uid: string;
  period: string;
  share: number;
  reserveContribution: number;
  individual: number;
  total: number;
  reserveFundPercent: number;
  appliedAt: Date | null;
}
