// Interfaces espejo de los modelos Kotlin que la web toca (ver
// app/src/main/java/com/consorciotransparente/app/data/model/). No son una copia 1:1
// de toda la app — sólo los campos que esta web lee o escribe.

// El rol ENCARGADO existió hasta esta versión con paridad total de permisos con
// ADMINISTRADOR en todos lados (web y Android) — se eliminó del sistema porque no
// había ningún permiso real que lo distinguiera, y varios edificios de prueba no
// tienen Encargado.
export type Role = "ADMINISTRADOR" | "INQUILINO";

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
 * nombre/foto/fecha de nacimiento de los demás, sin exponer rentAmount/expensesAmount. */
export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: Role;
  buildingId: string;
  unitId: string;
  rentAmount: number;
  expensesAmount: number;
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
  /** Coeficiente de copropiedad de la unidad, en porcentaje (ej. 2.35 = 2,35%) — lo
   * carga sólo el Administrador desde Unidades; el propio inquilino puede verlo pero
   * no editarlo (ver firestore.rules). Todavía no se usa para calcular nada: hoy el
   * monto de expensas sigue siendo el que tipea el Administrador a mano. */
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
  chargesRent: boolean;
  chargesExpenses: boolean;
  amenities: string[];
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
 * dinámicas"): si está cargado, este gasto es individual de ese inquilino — no entra
 * en los gastos comunes a prorratear, se suma completo sólo a su propia liquidación
 * (ver lib/expensasLiquidacion.ts). Vacío/sin cargar = gasto general del edificio,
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

/** buildings/{buildingId}/votes/{voteId} — espejo de VoteTopic.kt (Android, HU-02). */
export interface VoteTopic {
  id: string;
  title: string;
  description: string;
  options: string[];
  closesAt: Date | null;
  isClosed: boolean;
  createdByUid: string;
  createdAt: Date | null;
}

/** buildings/{buildingId}/votes/{voteId}/responses/{uid} — espejo de VoteResponse.kt. */
export interface VoteResponse {
  uid: string;
  optionIndex: number;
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

/** buildings/{buildingId}/rentAdjustments/{uid}_{period} — el "de dónde sale el
 * monto" del alquiler: queda un registro por inquilino y mes con el monto anterior,
 * el % de IPC aplicado (fracción, ej. 0.0217 = 2,17%) y el monto nuevo. Lo escribe
 * sólo el servidor (ver firestore.rules): `applyMonthlyRentIpcIncrease` si la API del
 * INDEC respondió ese mes, o `applyManualRentIpcIncrease` si el Administrador lo
 * cargó a mano porque falló. Nunca lo escribe el cliente directo. */
export interface RentAdjustment {
  id: string;
  uid: string;
  period: string;
  previousAmount: number;
  ipcPercent: number;
  addedAmount: number;
  newAmount: number;
  source: "AUTO" | "MANUAL";
  ipcPeriod: string;
  appliedAt: Date | null;
}
