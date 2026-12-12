package com.consorciotransparente.app.data.repository

import android.net.Uri
import com.consorciotransparente.app.data.model.Ticket

/**
 * Implementa HU-10 (Gestión de Incidentes de Mantenimiento con Presupuesto y Pago).
 * El ciclo de vida del ticket es REPORTADO -> EN_PRESUPUESTO -> A_COBRAR -> RESUELTO.
 *
 * El Escenario 3 ("generar un cobro a través de Mercado Pago") tiene dos caminos a
 * A_COBRAR -> RESUELTO, no uno: [createTicketMercadoPagoPreference] para quien
 * reportó el ticket, y [markPaid] (pago manual) para el Admin — que sigue existiendo
 * para reparaciones de áreas comunes que no le corresponden a un vecino puntual, y
 * como respaldo para el propio inquilino. No se reemplazó [markPaid] como se había
 * anticipado originalmente acá: se agregó una alternativa.
 *
 * Interfaz para permitir la implementación mock (ver RepositoryProvider).
 */
interface TicketRepository {
    /** Cola completa del edificio (para Administrador). */
    suspend fun listTickets(buildingId: String): List<Ticket>

    /** Sólo mis propios reportes (para el Inquilino). */
    suspend fun listMyTickets(buildingId: String, uid: String): List<Ticket>

    suspend fun getTicket(buildingId: String, ticketId: String): Ticket?

    /** Escenario 1: categoría, descripción y foto opcional del problema. */
    suspend fun createTicket(buildingId: String, category: String, description: String, uid: String, photo: Uri?): String

    /** Escenario 2: presupuesto estimado, o 0 si queda "a cotizar". */
    suspend fun setBudget(buildingId: String, ticketId: String, amount: Double)

    /** Escenario 3: comprobante de compra de materiales y monto real a cobrar. */
    suspend fun uploadPurchaseReceipt(buildingId: String, ticketId: String, amount: Double, receipt: Uri)

    /**
     * Escenario 3/4: comprobante de pago manual y cierre del ticket. Lo puede usar
     * tanto el Admin (reparación real, pagada por el consorcio) como, de respaldo, el
     * propio inquilino que ya pagó por su cuenta — ver el comentario de clase.
     * Backlog "Expensas dinámicas": [expenseImputedToUid] decide si además se deja un
     * gasto —
     *  - null: no crea ningún gasto (el inquilino se pagó a sí mismo con su plata, no
     *    es dinero del consorcio — caso del respaldo del propio inquilino).
     *  - "" (string vacío): gasto general del edificio, se prorratea entre todos.
     *  - un uid (quien reportó): gasto individual de su unidad, sin prorratear. Si es un
     *    inquilino, la liquidación se lo cobra al propietario de esa misma unidad (art.
     *    2048 CCyC) — lo resuelve lib/expensasLiquidacion.ts (web) al calcular.
     * Sólo el Admin puede elegir entre estos tres casos (ver TicketDetailActivity);
     * el inquilino nunca ve esta decisión. Recibe el [Ticket] completo (no sólo su id)
     * porque el gasto necesita su descripción/categoría/monto, y [markedByUid] porque
     * el gasto necesita createdByUid, igual que AddExpenseViewModel.
     */
    suspend fun markPaid(buildingId: String, ticket: Ticket, receipt: Uri, markedByUid: String, expenseImputedToUid: String?)

    /**
     * Escenario 3: Mercado Pago, sólo para quien reportó el ticket. El Admin sigue
     * usando [markPaid] para reparaciones de áreas comunes que no le corresponden a un
     * vecino puntual — ver el comentario de clase.
     */
    suspend fun createTicketMercadoPagoPreference(buildingId: String, ticketId: String): String
}
