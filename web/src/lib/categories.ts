/**
 * Mismas categorías para el reclamo del Inquilino (TicketsPage.tsx) y el rubro del
 * proveedor (ProveedoresAdminPage.tsx) — comparten la lista para que el filtro "qué
 * proveedores atienden esta categoría" (TicketsPage.tsx, al reportar un problema)
 * funcione por igualdad exacta de texto, no por coincidencia parcial.
 */
export const TICKET_CATEGORIES = ["Plomería", "Electricidad", "Gas", "Albañilería", "Otro"] as const;

export const ticketCategoryOptions = TICKET_CATEGORIES.map((c) => ({ value: c, label: c }));
