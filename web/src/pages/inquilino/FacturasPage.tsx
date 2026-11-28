import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { useBuilding } from "../../hooks/useBuilding";
import { useMyPayments } from "../../hooks/useMyPayments";
import { useMyRentAdjustment } from "../../hooks/useRentAdjustments";
import { toPeriod } from "../../lib/period";
import { StatusStamp } from "../../components/StatusStamp";
import { Dropzone } from "../../components/Dropzone";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconReceipt } from "../../components/icons";
import { Lightbox } from "../../components/Lightbox";
import type { PaymentStatus } from "../../types";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

function stampFor(status: PaymentStatus) {
  if (status === "PAGADO") return { status: "ok" as const, label: "Pagado" };
  if (status === "A_VERIFICAR") return { status: "pending" as const, label: "A verificar" };
  return { status: "warn" as const, label: "Rechazado" };
}

export function FacturasPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { building, loading: buildingLoading, error: buildingError } = useBuilding(buildingId);
  const {
    payments,
    loading: paymentsLoading,
    error: paymentsError,
    uploadReceipt,
    createMercadoPagoPreference,
  } = useMyPayments(buildingId, user?.uid ?? "");
  const loadError = buildingError ?? paymentsError;
  const currentPeriod = toPeriod(new Date());
  const { adjustment: rentAdjustment, loading: adjustmentLoading } = useMyRentAdjustment(
    buildingId,
    user?.uid ?? "",
    currentPeriod
  );

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const loading = buildingLoading || paymentsLoading || adjustmentLoading;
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
  // Mismo criterio que render() en PagarActivity.kt (Android): se puede iniciar un
  // pago nuevo con Mercado Pago en los mismos casos que la transferencia, más un caso
  // extra — reintentar si quedó A_VERIFICAR por Mercado Pago, porque si el inquilino
  // cerró el checkout sin pagar, ningún webhook lo va a sacar solo de ese estado.
  const canPayMercadoPago =
    total > 0 &&
    (canUpload || (currentPayment?.status === "A_VERIFICAR" && currentPayment?.method === "MERCADO_PAGO"));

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

  async function handlePayMercadoPago() {
    setRedirecting(true);
    setMpError(null);
    // Abrir la pestaña ACÁ (síncrono, todavía dentro del gesto del click) y recién
    // redirigirla cuando llegue la URL — mismo truco que TicketsPage.tsx, para que el
    // navegador no la bloquee como pop-up no disparado por el usuario.
    const tab = window.open("", "_blank");
    try {
      const initPoint = await createMercadoPagoPreference(currentPeriod);
      if (tab) tab.location.href = initPoint;
      else window.location.href = initPoint; // el navegador ya bloqueó la pestaña en blanco
    } catch {
      tab?.close();
      setMpError("No se pudo iniciar el pago con Mercado Pago. Probá de nuevo en un rato.");
    } finally {
      setRedirecting(false);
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
          {total <= 0 ? (
            <Card className="p-6 mb-8 max-w-xl">
              <p className="text-sm text-text-secondary">
                No tenés un monto de alquiler/expensas cargado todavía — consultá con tu administración.
              </p>
            </Card>
          ) : (
            <>
              {/* Se paga todo junto (un solo pago más abajo), pero cada concepto muestra
                  acá, por separado, de dónde sale su monto — pedido explícito del usuario. */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 max-w-2xl">
                {breakdown.alquiler !== undefined && (
                  <Card className="p-5">
                    <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">Alquiler</p>
                    <p className="font-serif text-xl font-bold text-text-primary mb-2">
                      {currency.format(breakdown.alquiler)}
                    </p>
                    {rentAdjustment ? (
                      <p className="text-xs text-text-secondary">
                        {currency.format(rentAdjustment.previousAmount)} + {(rentAdjustment.ipcPercent * 100).toFixed(2)}%
                        {rentAdjustment.source === "AUTO" ? " de IPC (INDEC)" : " de IPC (carga manual)"} ={" "}
                        {currency.format(rentAdjustment.newAmount)}
                      </p>
                    ) : (
                      <p className="text-xs text-text-secondary">
                        Monto base — todavía sin actualización por IPC este mes.
                      </p>
                    )}
                  </Card>
                )}
                {breakdown.expensas !== undefined && (
                  <Card className="p-5">
                    <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">Expensas</p>
                    <p className="font-serif text-xl font-bold text-text-primary mb-2">
                      {currency.format(breakdown.expensas)}
                    </p>
                    <p className="text-xs text-text-secondary">Monto cargado por el Administrador.</p>
                  </Card>
                )}
              </div>

              <Card className="p-6 mb-8 max-w-xl">
                <p className="font-serif text-2xl font-bold mb-1 text-text-primary">{currency.format(total)}</p>
                <p className="text-xs uppercase tracking-wide text-text-secondary mb-4">Total del período</p>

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
                        <button
                          onClick={() => setLightboxSrc(currentPayment.receiptUrl)}
                          className="underline decoration-dashed text-text-secondary"
                        >
                          Ver comprobante subido
                        </button>
                      </p>
                    )}
                  </div>
                )}

                {canPayMercadoPago && (
                  <div className="mt-4">
                    <Button variant="primary" onClick={handlePayMercadoPago} disabled={redirecting}>
                      {redirecting ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
                    </Button>
                    {mpError && <p className="text-tag-red-fg text-sm mt-2">{mpError}</p>}
                  </div>
                )}

                {canUpload && (
                  <div className="mt-4">
                    <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">
                      {currentPayment
                        ? "O volvé a subir el comprobante de transferencia"
                        : "O subí tu comprobante de transferencia"}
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
              </Card>
            </>
          )}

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

      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
}
