import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useExpenses } from "../hooks/useExpenses";
import { usePayments } from "../hooks/usePayments";
import { useTicketsACobrarCount } from "../hooks/useTickets";
import { useBuildingResidents } from "../hooks/useBuildingResidents";
import { KpiCard } from "../components/KpiCard";
import { StatusStamp } from "../components/StatusStamp";
import { RadioGroup } from "../components/RadioGroup";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { IconExpenses, IconUsers, IconSettlement, IconTicket } from "../components/icons";
import { toPeriod } from "../lib/period";
import { paymentFilterStatus, type PaymentFilterStatus } from "../lib/paymentFilter";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

type Filter = "TODOS" | PaymentFilterStatus;

const filterOptions: { value: Filter; label: string }[] = [
  { value: "TODOS", label: "Todos" },
  { value: "PAGADO", label: "Pagado" },
  { value: "A_VERIFICAR", label: "A verificar" },
  { value: "RECHAZADO", label: "Rechazado" },
  { value: "SIN_PAGO", label: "Pendiente" },
];

export function InicioPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const currentPeriod = toPeriod(new Date());
  const { expenses, loading: expensesLoading, error: expensesError } = useExpenses(buildingId);
  const { payments, loading: paymentsLoading, error: paymentsError } = usePayments(buildingId, currentPeriod);
  const { count: ticketsACobrar, loading: ticketsLoading, error: ticketsError } =
    useTicketsACobrarCount(buildingId);
  const residents = useBuildingResidents(buildingId);
  const loading = expensesLoading || paymentsLoading || ticketsLoading;
  const error = expensesError || paymentsError || ticketsError;
  const [filter, setFilter] = useState<Filter>("TODOS");

  // "Asignado" = tiene un monto de alquiler y/o expensas cargado desde Unidades — ya
  // no hay un documento de unidad aparte (ver types.ts, UserProfile.floor/letter).
  const assignedResidents = residents.filter((r) => r.rentAmount > 0 || r.expensesAmount > 0);
  const paidCount = assignedResidents.filter((r) =>
    payments.some((p) => p.uid === r.uid && p.status === "PAGADO")
  ).length;
  const pctCobrado = assignedResidents.length > 0 ? Math.round((paidCount / assignedResidents.length) * 100) : 0;
  const morosos = assignedResidents.length - paidCount;

  const gastosDelMes = expenses
    .filter((e) => e.status === "VERIFICADO" && e.createdAt && toPeriod(e.createdAt) === currentPeriod)
    .reduce((sum, e) => sum + e.amount, 0);

  function unitLabel(resident: { floor?: string; letter?: string }) {
    const label = `${resident.floor ?? ""}${resident.letter ?? ""}`;
    return label || "—";
  }

  const filteredResidents = assignedResidents.filter((resident) => {
    if (filter === "TODOS") return true;
    const payment = payments.find((p) => p.uid === resident.uid);
    return paymentFilterStatus(payment) === filter;
  });

  return (
    <div>
      <PageHeader title={`Hola, ${user?.fullName}`} subtitle={currentPeriod} />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : (
        <>
          {/* Grid asimétrico: el módulo "hero" (cobrado del mes) en 2 columnas junto a
              morosos con la misma altura, y una segunda fila de dos chicos parejos —
              mismo criterio que fragment_dashboard.xml en Android. */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="sm:col-span-2">
              <KpiCard
                value={`${pctCobrado}%`}
                label="Expensas cobradas este mes"
                tone="blue"
                icon={<IconExpenses />}
              />
            </div>
            <KpiCard value={String(morosos)} label="Inquilinos morosos" tone="yellow" icon={<IconUsers />} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <KpiCard
              value={currency.format(gastosDelMes)}
              label="Gastos verificados del mes"
              tone="teal"
              icon={<IconSettlement />}
            />
            <KpiCard value={String(ticketsACobrar)} label="Tickets a cobrar" tone="purple" icon={<IconTicket />} />
          </div>

          <h2 className="font-serif text-lg font-bold text-text-primary mb-3">
            Estado de pagos — {currentPeriod}
          </h2>

          <div className="mb-4">
            <RadioGroup name="payment-filter" value={filter} onChange={setFilter} options={filterOptions} />
          </div>

          <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Unidad</th>
                <th className="pb-2 pr-4">Inquilino</th>
                <th className="pb-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filteredResidents.map((resident) => {
                const payment = payments.find((p) => p.uid === resident.uid);
                return (
                  <tr key={resident.uid} className="border-t border-border">
                    <td className="py-2.5 pr-4">{unitLabel(resident)}</td>
                    <td className="py-2.5 pr-4">{resident.fullName}</td>
                    <td className="py-2.5">
                      {payment?.status === "PAGADO" && <StatusStamp status="ok">Pagado</StatusStamp>}
                      {payment?.status === "A_VERIFICAR" && (
                        <StatusStamp status="pending">A verificar</StatusStamp>
                      )}
                      {payment?.status === "RECHAZADO" && (
                        <StatusStamp status="warn">Rechazado</StatusStamp>
                      )}
                      {!payment && <StatusStamp status="warn">Pendiente</StatusStamp>}
                    </td>
                  </tr>
                );
              })}
              {assignedResidents.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-text-secondary text-sm">
                    Todavía no le asignaste un monto a ningún inquilino — cargalo en Unidades.
                  </td>
                </tr>
              )}
              {assignedResidents.length > 0 && filteredResidents.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-text-secondary text-sm">
                    Ningún inquilino coincide con este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </Card>
        </>
      )}
    </div>
  );
}
