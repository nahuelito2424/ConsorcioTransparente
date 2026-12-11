import { useState } from "react";
import { updateReserveFundPercent } from "../hooks/useBuilding";
import { useReserveFund } from "../hooks/useReserveFund";
import { Card } from "./Card";
import { Button } from "./Button";
import { Dropzone } from "./Dropzone";
import { Lightbox } from "./Lightbox";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const dateFmt = new Intl.DateTimeFormat("es-AR", { dateStyle: "short" });

/**
 * Fondo de reserva (art. 2050 CCyC) — sólo Administrador, en Gastos: el % que se suma
 * a la parte prorrateada de cada expensa (lo aplica "Calcular y aplicar"), el saldo,
 * el registro de retiros (motivo + comprobante, nunca más que el saldo) y el libro
 * completo. Ver docs/superpowers/specs/2026-11-30-fondo-de-reserva-design.md.
 */
export function ReserveFundSection({
  buildingId,
  currentPercent,
  period,
  uid,
}: {
  buildingId: string;
  currentPercent: number;
  period: string;
  uid: string;
}) {
  const { movements, balance, loading, error, addWithdrawal, deleteMovement } = useReserveFund(buildingId);
  const [percent, setPercent] = useState(String(currentPercent || ""));
  const [savingPercent, setSavingPercent] = useState(false);
  const [percentMsg, setPercentMsg] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  async function handleSavePercent() {
    const n = Number(percent.replace(",", "."));
    if (Number.isNaN(n) || n < 0 || n > 100) {
      setPercentMsg("Ingresá un porcentaje entre 0 y 100.");
      return;
    }
    setSavingPercent(true);
    setPercentMsg(null);
    try {
      await updateReserveFundPercent(buildingId, n);
      setPercentMsg("Guardado. Se aplica la próxima vez que calcules las expensas.");
    } catch {
      setPercentMsg("No se pudo guardar. Probá de nuevo.");
    } finally {
      setSavingPercent(false);
    }
  }

  async function handleWithdraw() {
    if (!file) {
      setFormError("Adjuntá el comprobante del retiro.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await addWithdrawal({ amount: Number(amount), description, file, period, createdByUid: uid });
      setAmount("");
      setDescription("");
      setFile(null);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "No se pudo registrar el retiro.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8">
      <h2 className="font-serif text-lg font-bold text-text-primary mb-1">Fondo de reserva</h2>
      <p className="text-sm text-text-secondary mb-3 max-w-2xl">
        Lo exige el art. 2050 del Código Civil y Comercial para gastos imprevistos o extraordinarios. Cada vez que
        calculás las expensas, el porcentaje se suma a la parte prorrateada de cada propietario y queda registrado
        como aporte.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">Saldo actual</p>
          <p className="font-serif text-2xl font-bold text-text-primary mb-4">
            {loading ? "…" : currency.format(balance)}
          </p>
          <label htmlFor="fondo-pct" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
            % de aporte sobre las expensas
          </label>
          <div className="flex gap-2">
            <input
              id="fondo-pct"
              type="number"
              step="0.1"
              min="0"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              placeholder="2.5"
              className="border border-border rounded-xl px-3 py-2 w-28"
            />
            <Button variant="primary" onClick={handleSavePercent} disabled={savingPercent}>
              {savingPercent ? "Guardando…" : "Guardar"}
            </Button>
          </div>
          {percentMsg && <p className="text-xs text-text-secondary mt-2">{percentMsg}</p>}
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2">Registrar retiro</p>
          <input
            type="number"
            aria-label="Monto del retiro"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Monto"
            className="w-full border border-border rounded-xl px-3 py-2 mb-2"
          />
          <input
            aria-label="Motivo del retiro"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Motivo (ej. reparación de la bomba de agua)"
            className="w-full border border-border rounded-xl px-3 py-2 mb-2"
          />
          <Dropzone file={file} onChange={setFile} id="fondo-comprobante" />
          {formError && <p className="text-tag-red-fg text-sm mt-2">{formError}</p>}
          <Button
            variant="primary"
            className="mt-3"
            onClick={handleWithdraw}
            disabled={submitting || !amount || !description.trim()}
          >
            {submitting ? "Registrando…" : "Registrar retiro"}
          </Button>
        </Card>
      </div>

      {error && <p className="text-tag-red-fg text-sm mb-2">{error}</p>}
      {movements.length > 0 && (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Fecha</th>
                <th className="pb-2 pr-4">Movimiento</th>
                <th className="pb-2 pr-4">Detalle</th>
                <th className="pb-2 pr-4">Monto</th>
                <th className="pb-2"></th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="py-2.5 pr-4">{m.createdAt ? dateFmt.format(m.createdAt) : m.period}</td>
                  <td className="py-2.5 pr-4">{m.type === "CONTRIBUCION" ? "Aporte" : "Retiro"}</td>
                  <td className="py-2.5 pr-4">
                    {m.description}
                    {m.receiptUrl && (
                      <button
                        onClick={() => setLightboxSrc(m.receiptUrl)}
                        className="ml-2 underline decoration-dashed text-text-secondary"
                      >
                        comprobante
                      </button>
                    )}
                  </td>
                  <td className={`py-2.5 pr-4 ${m.type === "RETIRO" ? "text-tag-red-fg" : "text-tag-green-fg"}`}>
                    {m.type === "RETIRO" ? "−" : "+"}
                    {currency.format(m.amount)}
                  </td>
                  <td className="py-2.5">
                    <button onClick={() => deleteMovement(m.id)} className="text-tag-red-fg text-xs">
                      Borrar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
}
