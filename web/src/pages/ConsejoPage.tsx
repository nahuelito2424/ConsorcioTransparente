import { useAuth } from "../auth/useAuth";
import { usePayments } from "../hooks/usePayments";
import { useExpenses } from "../hooks/useExpenses";
import { useResidentProfiles } from "../hooks/useResidentProfiles";
import { useReserveFund } from "../hooks/useReserveFund";
import { toPeriod } from "../lib/period";
import { Card } from "../components/Card";
import { KpiCard } from "../components/KpiCard";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { StatusStamp } from "../components/StatusStamp";
import { IconUsers } from "../components/icons";
import type { PaymentStatus } from "../types";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

function stampFor(status: PaymentStatus) {
  if (status === "PAGADO") return { status: "ok" as const, label: "Pagado" };
  if (status === "A_VERIFICAR") return { status: "pending" as const, label: "A verificar" };
  return { status: "warn" as const, label: "Rechazado" };
}

/**
 * Consejo de propietarios (art. 2064 CCyC): el propietario que el Administrador marcó
 * como consejero controla los aspectos económicos y financieros del consorcio — acá,
 * de sólo lectura, la recaudación de expensas del período (cada pago y su estado) y
 * los gastos verificados contra los que se liquidaron. El permiso real está en
 * firestore.rules (isCouncilMember en payments), no en esta pantalla: un propietario
 * que no es consejero recibe un "permiso denegado" aunque entre a la URL a mano.
 */
export function ConsejoPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const period = toPeriod(new Date());
  const isCouncil = user?.role === "PROPIETARIO" && user.councilMember === true;
  const { payments, loading: paymentsLoading, error: paymentsError } = usePayments(
    isCouncil ? buildingId : "",
    period
  );
  const { expenses } = useExpenses(isCouncil ? buildingId : "");
  const { profiles } = useResidentProfiles(isCouncil ? buildingId : "");
  const { balance: reserveBalance } = useReserveFund(isCouncil ? buildingId : "");

  if (!isCouncil) {
    return (
      <div>
        <PageHeader title="Consejo de propietarios" />
        <EmptyState icon={<IconUsers />}>
          Esta sección es sólo para los propietarios que integran el consejo. La designación la registra la
          administración.
        </EmptyState>
      </div>
    );
  }

  const nameByUid = new Map(profiles.map((p) => [p.uid, p.fullName]));
  const cobrado = payments.filter((p) => p.status === "PAGADO").reduce((s, p) => s + p.amount, 0);
  const aVerificar = payments.filter((p) => p.status === "A_VERIFICAR").reduce((s, p) => s + p.amount, 0);
  const gastosVerificados = expenses
    .filter((e) => e.status === "VERIFICADO" && e.createdAt && toPeriod(e.createdAt) === period)
    .reduce((s, e) => s + e.amount, 0);

  return (
    <div>
      <PageHeader
        title="Consejo de propietarios"
        subtitle={`Control de la recaudación de expensas — ${period} (art. 2064 CCyC)`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard value={currency.format(cobrado)} label="Cobrado (verificado)" tone="green" />
        <KpiCard value={currency.format(aVerificar)} label="Pagos a verificar" tone="yellow" />
        <KpiCard value={currency.format(gastosVerificados)} label="Gastos verificados del mes" tone="blue" />
        <KpiCard value={currency.format(reserveBalance)} label="Saldo del fondo de reserva" tone="purple" />
      </div>

      <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Pagos del período</h2>
      {paymentsLoading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : paymentsError ? (
        <p className="text-tag-red-fg text-sm">{paymentsError}</p>
      ) : payments.length === 0 ? (
        <EmptyState icon={<IconUsers />}>Todavía no hay pagos registrados en este período.</EmptyState>
      ) : (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Propietario</th>
                <th className="pb-2 pr-4">Medio</th>
                <th className="pb-2 pr-4">Monto</th>
                <th className="pb-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="py-2.5 pr-4">{nameByUid.get(p.uid) ?? "—"}</td>
                  <td className="py-2.5 pr-4">{p.method === "MERCADO_PAGO" ? "Mercado Pago" : "Transferencia"}</td>
                  <td className="py-2.5 pr-4">{currency.format(p.amount)}</td>
                  <td className="py-2.5">
                    <StatusStamp status={stampFor(p.status).status}>{stampFor(p.status).label}</StatusStamp>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
