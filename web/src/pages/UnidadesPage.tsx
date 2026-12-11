import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useBuilding } from "../hooks/useBuilding";
import { updateResident, useBuildingResidents } from "../hooks/useBuildingResidents";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconUsers } from "../components/icons";
import { Select } from "../components/Select";
import type { UserProfile } from "../types";

type ResidentUpdate = Partial<
  Pick<UserProfile, "role" | "councilMember" | "floor" | "letter" | "expensesAmount" | "coefficient">
>;

const roleOptions = [
  { value: "INQUILINO", label: "Inquilino" },
  { value: "PROPIETARIO", label: "Propietario" },
];

function ResidentRow({
  resident,
  showExpenses,
  onUpdate,
  confirmingDelete,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  resident: UserProfile;
  showExpenses: boolean;
  onUpdate: (uid: string, data: ResidentUpdate) => void;
  confirmingDelete: boolean;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  const [floor, setFloor] = useState(resident.floor ?? "");
  const [letter, setLetter] = useState(resident.letter ?? "");
  const [expensesAmount, setExpensesAmount] = useState(String(resident.expensesAmount || ""));
  const [coefficient, setCoefficient] = useState(String(resident.coefficient || ""));

  const isOwner = resident.role === "PROPIETARIO";

  return (
    <tr className="border-t border-border">
      <td className="py-2.5 pr-4">{resident.fullName || resident.email}</td>
      <td className="py-2.5 pr-4">
        <Select
          id={`rol-${resident.uid}`}
          value={resident.role}
          options={roleOptions}
          onChange={(role) => {
            if (role === resident.role) return;
            // Un inquilino no integra el consejo ni debe expensas: al bajarlo de
            // propietario se limpian esos datos para que no queden colgados.
            onUpdate(
              resident.uid,
              role === "PROPIETARIO"
                ? { role: "PROPIETARIO" }
                : { role: "INQUILINO", councilMember: false, expensesAmount: 0, coefficient: 0 }
            );
          }}
        />
      </td>
      <td className="py-2.5 pr-4 text-center">
        {isOwner ? (
          <input
            type="checkbox"
            aria-label={`Integra el consejo de propietarios: ${resident.fullName || resident.email}`}
            checked={resident.councilMember ?? false}
            onChange={(e) => onUpdate(resident.uid, { councilMember: e.target.checked })}
            className="w-4 h-4 accent-navy"
          />
        ) : (
          <span className="text-text-secondary">—</span>
        )}
      </td>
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
      {showExpenses && (
        isOwner ? <td className="py-2.5 pr-4">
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
        </td> : <td className="py-2.5 pr-4 text-text-secondary">—</td>
      )}
      {showExpenses && (
        isOwner ? <td className="py-2.5 pr-4">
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
        </td> : <td className="py-2.5 pr-4 text-text-secondary">—</td>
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
 * Unidades (sólo Administrador): rol, consejo, piso, letra, expensas y coeficiente
 * de copropiedad de cada residente YA REGISTRADO en el edificio, sin un documento de
 * unidad aparte. Toda cuenta nueva nace INQUILINO; acá el Administrador la pasa a
 * PROPIETARIO una vez verificada la titularidad de la unidad (escritura), y marca
 * quién integra el consejo de propietarios (art. 2064 CCyC). Expensas y coeficiente
 * sólo valen para el propietario: el inquilino no debe expensas al consorcio (art.
 * 2048). El consorcio no cobra alquiler, así que ese campo ya no existe. El residente
 * puede ver su coeficiente (Mi perfil) pero no editarlo (ver firestore.rules).
 * "Quitar asignación" no borra la cuenta: sólo limpia piso/letra/expensas/coeficiente.
 */
export function UnidadesPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { building, loading: buildingLoading, error: buildingError } = useBuilding(buildingId);
  const residents = useBuildingResidents(buildingId);

  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingDeleteUid, setConfirmingDeleteUid] = useState<string | null>(null);

  const showExpenses = building?.chargesExpenses ?? false;

  async function handleUpdate(uid: string, data: ResidentUpdate) {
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
      await updateResident(uid, { floor: "", letter: "", expensesAmount: 0, coefficient: 0 });
    } catch {
      setActionError("No se pudo quitar la asignación. Probá de nuevo.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Unidades"
        subtitle="Rol, consejo, piso, letra, expensas y coeficiente de cada residente registrado. Pasá a Propietario sólo a quien acreditó la titularidad de la unidad."
      />

      {buildingError && <p className="text-tag-red-fg text-sm mb-4">{buildingError}</p>}
      {actionError && <p className="text-tag-red-fg text-sm mb-4">{actionError}</p>}

      {buildingLoading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : residents.length === 0 ? (
        <EmptyState icon={<IconUsers />}>
          Todavía no se registró ningún residente en este edificio.
        </EmptyState>
      ) : (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Residente</th>
                <th className="pb-2 pr-4">Rol</th>
                <th className="pb-2 pr-4">Consejo</th>
                <th className="pb-2 pr-4">Piso</th>
                <th className="pb-2 pr-4">Letra</th>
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

    </div>
  );
}
