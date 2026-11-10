import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { useBuilding } from "../../hooks/useBuilding";
import { useMyPayments } from "../../hooks/useMyPayments";
import { toPeriod } from "../../lib/period";
import { StatusStamp } from "../../components/StatusStamp";
import { Dropzone } from "../../components/Dropzone";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconReceipt } from "../../components/icons";
import type { PaymentStatus } from "../../types";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const breakdownLabel: Record<string, string> = { alquiler: "Alquiler", expensas: "Expensas" };

function stampFor(status: PaymentStatus) {
  if (status === "PAGADO") return { status: "ok" as const, label: "Pagado" };
  if (status === "A_VERIFICAR") return { status: "pending" as const, label: "A verificar" };
  return { status: "warn" as const, label: "Rechazado" };
}

export function FacturasPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { building, loading: buildingLoading, error: buildingError } = useBuilding(buildingId);
  const { payments, loading: paymentsLoading, error: paymentsError, uploadReceipt } = useMyPayments(
    buildingId,
    user?.uid ?? ""
  );
  const loadError = buildingError ?? paymentsError;
  const currentPeriod = toPeriod(new Date());

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loading = buildingLoading || paymentsLoading;
  const currentPayment = payments.find((p) => p.period === currentPeriod) ?? null;
  const history = payments.filter((p) => p.period !== currentPeriod);

  // Mismo criterio que PagarViewModel.kt (Android): sólo entra en el breakdown lo que
  // el edificio cobra y el inquilino tiene cargado (>0) — ver CLAUDE.md sobre
  // expensesAmount/rentAmount.
  const breakdown: Record<string, number> = {};
  if (building?.chargesRent && (user?.rentAmount ?? 0) > 0) breakdown.alquiler = user!.rentAmount;
  if (building?.chargesExpenses && (user?.expensesAmount ?? 0) > 0) breakdown.expensas = user!.expensesAmount;
  const total = Object.values(breakdown).reduce((sum, v) => sum + v, 0);

  const canUpload = !currentPayment || currentPayment.status === "RECHAZADO";

  async function handleUpload() {
    if (!file || total <= 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      await uploadReceipt(currentPeriod, breakdown, file);
      setFile(null);
    } catch {
      setUploadError("No se pudo subir el comprobante. Probá de nuevo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <PageHeader title="Mis facturas" subtitle={currentPeriod} />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : loadError ? (
        <p className="text-tag-red-fg text-sm">{loadError}</p>
      ) : (
        <>
          <Card className="p-6 mb-8 max-w-xl">
            {total <= 0 ? (
              <p className="text-sm text-text-secondary">
                No tenés un monto de alquiler/expensas cargado todavía — consultá con tu administración.
              </p>
            ) : (
              <>
                <p className="font-serif text-2xl font-bold mb-1 text-text-primary">{currency.format(total)}</p>
                <p className="text-xs uppercase tracking-wide text-text-secondary mb-4">Total del período</p>

                <ul className="text-sm mb-4 space-y-1">
                  {Object.entries(breakdown).map(([key, amount]) => (
                    <li key={key} className="flex justify-between border-t border-border pt-1">
                      <span>{breakdownLabel[key] ?? key}</span>
                      <span>{currency.format(amount)}</span>
                    </li>
                  ))}
                </ul>

                {currentPayment && (
                  <div className="mb-4">
                    <StatusStamp status={stampFor(currentPayment.status).status}>
                      {stampFor(currentPayment.status).label}
                    </StatusStamp>
                    {currentPayment.status === "RECHAZADO" && currentPayment.rejectionReason && (
                      <p className="text-tag-red-fg text-sm mt-2">Motivo: {currentPayment.rejectionReason}</p>
                    )}
                    {currentPayment.receiptUrl && (
                      <p className="text-sm mt-2">
                        <a
                          href={currentPayment.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-dashed text-text-secondary"
                        >
                          Ver comprobante subido
                        </a>
                      </p>
                    )}
                  </div>
                )}

                {canUpload && (
                  <div className="mt-4">
                    <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">
                      {currentPayment ? "Volver a subir el comprobante" : "Subí tu comprobante de transferencia"}
                    </p>
                    <Dropzone file={file} onChange={setFile} />
                    {uploadError && <p className="text-tag-red-fg text-sm mt-2">{uploadError}</p>}
                    <Button
                      variant="primary"
                      onClick={handleUpload}
                      disabled={!file || uploading}
                      className="mt-4"
                    >
                      {uploading ? "Subiendo…" : "Enviar comprobante"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>

          <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Historial</h2>
          {history.length === 0 ? (
            <EmptyState icon={<IconReceipt />}>Todavía no hay pagos de períodos anteriores.</EmptyState>
          ) : (
            <Card className="p-5 overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                    <th className="pb-2 pr-4">Período</th>
                    <th className="pb-2 pr-4">Monto</th>
                    <th className="pb-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="py-2.5 pr-4">{p.period}</td>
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
        </>
      )}
    </div>
  );
}
