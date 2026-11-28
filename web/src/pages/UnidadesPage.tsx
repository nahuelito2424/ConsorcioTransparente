import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useBuilding } from "../hooks/useBuilding";
import { updateResident, useBuildingResidents } from "../hooks/useBuildingResidents";
import { applyManualRentIpcIncrease, useBuildingRentAdjustments } from "../hooks/useRentAdjustments";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconUsers } from "../components/icons";
import type { UserProfile } from "../types";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

/** Historial de aumentos de alquiler por IPC + carga manual del % para todo el
 * edificio de una sola vez, por si applyMonthlyRentIpcIncrease no pudo traer el dato
 * del INDEC ese mes (ver functions/index.js). Sólo tiene sentido si el edificio cobra
 * alquiler. */
function RentIpcSection({ buildingId, residents }: { buildingId: string; residents: UserProfile[] }) {
  const { adjustments, loading } = useBuildingRentAdjustments(buildingId);
  const [percent, setPercent] = useState("");
  const [applying, setApplying] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const nameByUid = new Map(residents.map((r) => [r.uid, r.fullName || r.email]));

  async function handleApply() {
    const n = Number(percent);
    if (!n && n !== 0) return;
    setApplying(true);
    setFeedback(null);
    try {
      const applied = await applyManualRentIpcIncrease(buildingId, n);
      setFeedback({ ok: true, message: `Aplicado a ${applied} inquilino(s).` });
      setPercent("");
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "No se pudo aplicar el aumento. Probá de nuevo.",
      });
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="mt-8">
      <h2 className="font-serif text-lg font-bold text-text-primary mb-1">Alquiler — historial de IPC</h2>
      <p className="text-sm text-text-secondary mb-3">
        El día 1 de cada mes el sistema trae el IPC del INDEC y actualiza el alquiler de todo el edificio solo. Si
        ese mes no pudo (la API no respondió), cargá el % a mano acá para que se aplique igual.
      </p>

      <Card className="p-5 mb-4 max-w-md">
        <label htmlFor="ipc-manual" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          % de IPC de este mes (carga manual)
        </label>
        <div className="flex gap-2">
          <input
            id="ipc-manual"
            type="number"
            step="0.01"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            placeholder="2.17"
            className="border border-border rounded-xl px-3 py-2 w-32"
          />
          <Button variant="primary" disabled={!percent || applying} onClick={handleApply}>
            {applying ? "Aplicando…" : "Aplicar a todo el edificio"}
          </Button>
        </div>
        {feedback && (
          <p className={`text-sm mt-2 ${feedback.ok ? "text-tag-green-fg" : "text-tag-red-fg"}`}>{feedback.message}</p>
        )}
      </Card>

      {!loading && adjustments.length > 0 && (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Período</th>
                <th className="pb-2 pr-4">Inquilino</th>
                <th className="pb-2 pr-4">Antes</th>
                <th className="pb-2 pr-4">% IPC</th>
                <th className="pb-2 pr-4">Ahora</th>
                <th className="pb-2">Vía</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((a) => (
                <tr key={a.id} className="border-t border-border">
                  <td className="py-2.5 pr-4">{a.period}</td>
                  <td className="py-2.5 pr-4">{nameByUid.get(a.uid) ?? a.uid}</td>
                  <td className="py-2.5 pr-4">{currency.format(a.previousAmount)}</td>
                  <td className="py-2.5 pr-4">{(a.ipcPercent * 100).toFixed(2)}%</td>
                  <td className="py-2.5 pr-4">{currency.format(a.newAmount)}</td>
                  <td className="py-2.5">{a.source === "AUTO" ? "INDEC" : "Manual"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function ResidentRow({
  resident,
  showRent,
  showExpenses,
  onUpdate,
  confirmingDelete,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  resident: UserProfile;
  showRent: boolean;
  showExpenses: boolean;
  onUpdate: (
    uid: string,
    data: Partial<Pick<UserProfile, "floor" | "letter" | "rentAmount" | "expensesAmount" | "coefficient">>
  ) => void;
  confirmingDelete: boolean;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  const [floor, setFloor] = useState(resident.floor ?? "");
  const [letter, setLetter] = useState(resident.letter ?? "");
  const [rentAmount, setRentAmount] = useState(String(resident.rentAmount || ""));
  const [expensesAmount, setExpensesAmount] = useState(String(resident.expensesAmount || ""));
  const [coefficient, setCoefficient] = useState(String(resident.coefficient || ""));

  return (
    <tr className="border-t border-border">
      <td className="py-2.5 pr-4">{resident.fullName || resident.email}</td>
      <td className="py-2.5 pr-4">
        <input
          value={floor}
          onChange={(e) => setFloor(e.target.value)}
          onBlur={() => floor !== (resident.floor ?? "") && onUpdate(resident.uid, { floor })}
          placeholder="4"
          className="border border-border rounded-xl px-2 py-1.5 w-16"
        />
      </td>
      <td className="py-2.5 pr-4">
        <input
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          onBlur={() => letter !== (resident.letter ?? "") && onUpdate(resident.uid, { letter })}
          placeholder="B"
          className="border border-border rounded-xl px-2 py-1.5 w-16"
        />
      </td>
      {showRent && (
        <td className="py-2.5 pr-4">
          <input
            type="number"
            value={rentAmount}
            onChange={(e) => setRentAmount(e.target.value)}
            onBlur={() => {
              const n = Number(rentAmount) || 0;
              if (n !== resident.rentAmount) onUpdate(resident.uid, { rentAmount: n });
            }}
            className="border border-border rounded-xl px-2 py-1.5 w-28"
          />
        </td>
      )}
      {showExpenses && (
        <td className="py-2.5 pr-4">
          <input
            type="number"
            value={expensesAmount}
            onChange={(e) => setExpensesAmount(e.target.value)}
            onBlur={() => {
              const n = Number(expensesAmount) || 0;
              if (n !== resident.expensesAmount) onUpdate(resident.uid, { expensesAmount: n });
            }}
            className="border border-border rounded-xl px-2 py-1.5 w-28"
          />
        </td>
      )}
      {showExpenses && (
        <td className="py-2.5 pr-4">
          <input
            type="number"
            step="0.01"
            value={coefficient}
            onChange={(e) => setCoefficient(e.target.value)}
            onBlur={() => {
              const n = Number(coefficient) || 0;
              if (n !== (resident.coefficient ?? 0)) onUpdate(resident.uid, { coefficient: n });
            }}
            placeholder="2.35"
            className="border border-border rounded-xl px-2 py-1.5 w-24"
          />
        </td>
      )}
      <td className="py-2.5">
        {confirmingDelete ? (
          <span className="whitespace-nowrap text-sm">
            ¿Seguro?{" "}
            <button onClick={onConfirmDelete} className="text-tag-red-fg font-semibold underline">
              Sí, quitar
            </button>{" "}
            <button onClick={onCancelDelete} className="text-text-secondary underline">
              Cancelar
            </button>
          </span>
        ) : (
          <button onClick={onRequestDelete} className="text-tag-red-fg text-sm whitespace-nowrap">
            Quitar asignación
          </button>
        )}
      </td>
    </tr>
  );
}

/**
 * Unidades (sólo Administrador): piso, letra, monto y coeficiente de
 * copropiedad de cada inquilino YA REGISTRADO en el edificio — ya no hay un
 * documento de "unidad" aparte (buildings/{id}/units con alícuota se eliminó
 * junto con la liquidación automática por prorrateo; el coeficiente de
 * copropiedad es ese mismo concepto, con su nombre técnico correcto, que
 * vuelve acá para una futura liquidación automática de expensas — todavía no
 * calcula nada). El inquilino puede ver su propio coeficiente (Mi perfil) pero
 * no editarlo: sólo lo escribe el Administrador (ver firestore.rules).
 * "Quitar asignación" no borra la cuenta del inquilino: sólo limpia
 * piso/letra/monto/coeficiente, igual que si nunca se le hubiera asignado
 * nada — ver conversación de diseño.
 */
export function UnidadesPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { building, loading: buildingLoading, error: buildingError } = useBuilding(buildingId);
  const residents = useBuildingResidents(buildingId);

  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingDeleteUid, setConfirmingDeleteUid] = useState<string | null>(null);

  const showRent = building?.chargesRent ?? false;
  const showExpenses = building?.chargesExpenses ?? false;

  async function handleUpdate(
    uid: string,
    data: Partial<Pick<UserProfile, "floor" | "letter" | "rentAmount" | "expensesAmount" | "coefficient">>
  ) {
    setActionError(null);
    try {
      await updateResident(uid, data);
    } catch {
      setActionError("No se pudo guardar el cambio. Probá de nuevo.");
    }
  }

  async function handleClear(uid: string) {
    setActionError(null);
    setConfirmingDeleteUid(null);
    try {
      await updateResident(uid, { floor: "", letter: "", rentAmount: 0, expensesAmount: 0, coefficient: 0 });
    } catch {
      setActionError("No se pudo quitar la asignación. Probá de nuevo.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Unidades"
        subtitle="Piso, letra, monto y coeficiente de cada inquilino registrado en el edificio."
      />

      {buildingError && <p className="text-tag-red-fg text-sm mb-4">{buildingError}</p>}
      {actionError && <p className="text-tag-red-fg text-sm mb-4">{actionError}</p>}

      {buildingLoading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : residents.length === 0 ? (
        <EmptyState icon={<IconUsers />}>
          Todavía no se registró ningún inquilino en este edificio.
        </EmptyState>
      ) : (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Inquilino</th>
                <th className="pb-2 pr-4">Piso</th>
                <th className="pb-2 pr-4">Letra</th>
                {showRent && <th className="pb-2 pr-4">Alquiler</th>}
                {showExpenses && <th className="pb-2 pr-4">Expensas</th>}
                {showExpenses && <th className="pb-2 pr-4">Coeficiente (%)</th>}
                <th className="pb-2"></th>
              </tr>
            </thead>
            <tbody>
              {residents.map((resident) => (
                <ResidentRow
                  key={resident.uid}
                  resident={resident}
                  showRent={showRent}
                  showExpenses={showExpenses}
                  onUpdate={handleUpdate}
                  confirmingDelete={confirmingDeleteUid === resident.uid}
                  onRequestDelete={() => setConfirmingDeleteUid(resident.uid)}
                  onCancelDelete={() => setConfirmingDeleteUid(null)}
                  onConfirmDelete={() => handleClear(resident.uid)}
                />
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {showRent && <RentIpcSection buildingId={buildingId} residents={residents} />}
    </div>
  );
}
