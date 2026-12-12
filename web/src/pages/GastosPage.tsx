import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { useExpenses, applyExpensasLiquidacion } from "../hooks/useExpenses";
import { useBuildingOwners, useBuildingResidents } from "../hooks/useBuildingResidents";
import { useBuilding } from "../hooks/useBuilding";
import { ReserveFundSection } from "../components/ReserveFundSection";
import { calcularExpensasLiquidacion } from "../lib/expensasLiquidacion";
import { toPeriod } from "../lib/period";
import { Select } from "../components/Select";
import { Dropzone } from "../components/Dropzone";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { StatusStamp } from "../components/StatusStamp";
import { IconExpenses } from "../components/icons";
import type { Expense, ExpenseCategory } from "../types";

const categories: ExpenseCategory[] = [
  "REPUESTOS",
  "MANO_DE_OBRA",
  "PLOMERIA",
  "ELECTRICIDAD",
  "GAS",
  "ALBANILERIA",
  "LIMPIEZA",
  "OTRO",
];
const categoryOptions = categories.map((c) => ({ value: c, label: c }));

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

function ExpenseFields({
  description,
  setDescription,
  category,
  setCategory,
  providerName,
  setProviderName,
  amount,
  setAmount,
  file,
  setFile,
  receiptHint,
  imputedToUid,
  setImputedToUid,
  residentOptions,
}: {
  description: string;
  setDescription: (v: string) => void;
  category: ExpenseCategory;
  setCategory: (v: ExpenseCategory) => void;
  providerName: string;
  setProviderName: (v: string) => void;
  amount: string;
  setAmount: (v: string) => void;
  file: File | null;
  setFile: (f: File | null) => void;
  receiptHint: string;
  imputedToUid?: string;
  setImputedToUid?: (v: string) => void;
  residentOptions?: { value: string; label: string }[];
}) {
  return (
    <>
      <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Descripción</label>
      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
        required
      />

      <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Categoría</label>
      <div className="mb-3">
        <Select value={category} onChange={(v) => setCategory(v as ExpenseCategory)} options={categoryOptions} className="w-full" />
      </div>

      <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Proveedor (opcional)</label>
      <input
        value={providerName}
        onChange={(e) => setProviderName(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
      />

      <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Monto</label>
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
        required
      />

      <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">{receiptHint}</label>
      <div className="mb-4">
        <Dropzone file={file} onChange={setFile} />
      </div>

      {setImputedToUid && residentOptions && (
        <>
          <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
            ¿Es un gasto individual de una unidad?
          </label>
          <div className="mb-4">
            <Select
              value={imputedToUid ?? ""}
              onChange={setImputedToUid}
              options={[{ value: "", label: "No — gasto general del edificio" }, ...residentOptions]}
              className="w-full"
            />
          </div>
          {imputedToUid && (
            <p className="text-xs text-text-secondary mb-4 -mt-2">
              No se prorratea entre todos: se suma completo sólo a la liquidación de este propietario.
            </p>
          )}
        </>
      )}
    </>
  );
}

function ExpenseRow({
  expense,
  onUpdate,
  onDelete,
}: {
  expense: Expense;
  onUpdate: (id: string, data: { description: string; category: ExpenseCategory; providerName: string; amount: number; file: File | null }, currentReceiptUrl: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState(expense.description);
  const [category, setCategory] = useState(expense.category);
  const [providerName, setProviderName] = useState(expense.providerName);
  const [amount, setAmount] = useState(String(expense.amount));
  const [file, setFile] = useState<File | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const n = Number(amount);
    if (!description.trim() || Number.isNaN(n) || n <= 0) {
      setError("Revisá la descripción y el monto.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdate(
        expense.id,
        { description: description.trim(), category, providerName: providerName.trim(), amount: n, file },
        expense.receiptUrl
      );
      setEditing(false);
      setFile(null);
    } catch {
      setError("No se pudo guardar el cambio. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <tr className="border-t border-border">
        <td colSpan={4} className="py-3">
          <Card className="p-4">
            <ExpenseFields
              description={description}
              setDescription={setDescription}
              category={category}
              setCategory={setCategory}
              providerName={providerName}
              setProviderName={setProviderName}
              amount={amount}
              setAmount={setAmount}
              file={file}
              setFile={setFile}
              receiptHint={
                expense.receiptUrl
                  ? "Reemplazar comprobante (opcional)"
                  : "Agregar comprobante (opcional — sin uno queda BLOQUEADO)"
              }
            />
            {error && <p className="text-tag-red-fg text-sm mb-3">{error}</p>}
            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Guardando…" : "Guardar cambios"}
              </Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </Card>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-t border-border">
      <td className="py-2.5 pr-4">{expense.description}</td>
      <td className="py-2.5 pr-4">{expense.category}</td>
      <td className="py-2.5 pr-4">{currency.format(expense.amount)}</td>
      <td className="py-2.5">
        <div className="flex items-center gap-3">
          {expense.status === "VERIFICADO" ? (
            <StatusStamp status="ok">Verificado</StatusStamp>
          ) : (
            <StatusStamp status="warn">Bloqueado</StatusStamp>
          )}
          {confirmingDelete ? (
            <span className="whitespace-nowrap text-sm">
              ¿Seguro?{" "}
              <button onClick={() => onDelete(expense.id)} className="text-tag-red-fg font-semibold underline">
                Sí
              </button>{" "}
              <button onClick={() => setConfirmingDelete(false)} className="text-text-secondary underline">
                No
              </button>
            </span>
          ) : (
            <>
              <button onClick={() => setEditing(true)} className="text-navy text-sm font-medium">
                Editar
              </button>
              <button onClick={() => setConfirmingDelete(true)} className="text-tag-red-fg text-sm font-medium">
                Borrar
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

/** "Calcular expensas de este mes" (backlog "Expensas dinámicas"): preview en vivo del
 * resultado de calcularExpensasLiquidacion y el botón que lo aplica de una sola vez a
 * todo el edificio — ver applyExpensasLiquidacion en useExpenses.ts. Bloqueado (con el
 * aviso explícito que pidió el usuario) mientras falte el coeficiente de algún
 * inquilino con unidad asignada. */
function ExpensasLiquidacionSection({
  buildingId,
  expenses,
  period,
  reserveFundPercent,
  uid,
}: {
  buildingId: string;
  expenses: Expense[];
  period: string;
  reserveFundPercent: number;
  uid: string;
}) {
  // Todos, no sólo propietarios: un reclamo de un inquilino se le cobra al propietario de
  // su unidad, y para encontrarla hace falta el piso/letra del inquilino.
  const residents = useBuildingResidents(buildingId);
  const [applying, setApplying] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const result = calcularExpensasLiquidacion(expenses, residents, period, reserveFundPercent);
  const tenantCount = Object.keys(result.perTenant).length;

  async function handleApply() {
    setApplying(true);
    setFeedback(null);
    try {
      await applyExpensasLiquidacion({ buildingId, period, reserveFundPercent, result, createdByUid: uid });
      setFeedback({ ok: true, message: `Expensas actualizadas para ${tenantCount} propietario(s).` });
    } catch {
      setFeedback({ ok: false, message: "No se pudo aplicar el cálculo. Probá de nuevo." });
    } finally {
      setApplying(false);
    }
  }

  return (
    <Card className="p-5 mt-8 max-w-xl">
      <h2 className="font-serif text-lg font-bold text-text-primary mb-1">Calcular expensas de {period}</h2>
      <p className="text-sm text-text-secondary mb-3">
        Gastos comunes a prorratear este período: <strong>{currency.format(result.gastosComunes)}</strong>. Cada
        propietario paga ese total multiplicado por su coeficiente de copropiedad (Unidades), más lo que se le haya
        imputado individualmente (si el reclamo lo hizo un inquilino, lo paga el propietario de esa unidad).
      </p>
      {residents.length > 0 && result.gastosSinPropietario.length > 0 && (
        <p className="text-sm text-tag-red-fg mb-3">
          No se le cobran a nadie, porque su unidad no tiene un propietario registrado:{" "}
          {result.gastosSinPropietario.map((e) => `${e.description} (${currency.format(e.amount)})`).join(", ")}.
          Revisá el piso, la letra y el rol en Unidades.
        </p>
      )}
      {reserveFundPercent > 0 && result.missingCoefficients.length === 0 && (
        <p className="text-sm text-text-secondary mb-3">
          + <strong>{currency.format(result.reserveFundTotal)}</strong> ({reserveFundPercent} % de la parte
          prorrateada) van al fondo de reserva.
        </p>
      )}

      {result.missingCoefficients.length > 0 ? (
        <p className="text-sm text-tag-red-fg">
          Falta cargar el coeficiente de copropiedad de:{" "}
          {result.missingCoefficients.map((m) => m.fullName).join(", ")}. Cargalo en Unidades antes de calcular.
        </p>
      ) : (
        <>
          <Button variant="primary" onClick={handleApply} disabled={applying || tenantCount === 0}>
            {applying ? "Aplicando…" : `Calcular y aplicar a ${tenantCount} propietario(s)`}
          </Button>
          {feedback && (
            <p className={`text-sm mt-2 ${feedback.ok ? "text-tag-green-fg" : "text-tag-red-fg"}`}>{feedback.message}</p>
          )}
        </>
      )}
    </Card>
  );
}

export function GastosPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { expenses, loading, error: loadError, createExpense, updateExpense, deleteExpense } = useExpenses(buildingId);
  const residents = useBuildingOwners(buildingId);
  const { building } = useBuilding(buildingId);
  const residentOptions = residents.map((r) => ({ value: r.uid, label: r.fullName || r.email }));
  const currentPeriod = toPeriod(new Date());

  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("OTRO");
  const [providerName, setProviderName] = useState("");
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [imputedToUid, setImputedToUid] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const expensesThisMonth = expenses.filter(
    (e) => e.createdAt && toPeriod(e.createdAt) === currentPeriod
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    if (!description.trim() || Number.isNaN(n) || n <= 0 || !user) return;
    setSubmitting(true);
    setError(null);
    try {
      await createExpense({
        description: description.trim(),
        category,
        providerName: providerName.trim(),
        amount: n,
        createdByUid: user.uid,
        file,
        imputedToUid,
      });
      setDescription("");
      setCategory("OTRO");
      setProviderName("");
      setAmount("");
      setFile(null);
      setImputedToUid("");
      setShowForm(false);
    } catch {
      setError("No se pudo guardar el gasto. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(expenseId: string) {
    setActionError(null);
    try {
      await deleteExpense(expenseId);
    } catch {
      setActionError("No se pudo borrar el gasto. Probá de nuevo.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Gastos del mes"
        subtitle="Sólo los gastos VERIFICADO (con comprobante) entran en la liquidación de expensas."
        actions={
          <Button variant={showForm ? "secondary" : "primary"} onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancelar" : "+ Agregar gasto"}
          </Button>
        }
      />

      {showForm && (
        <Card className="p-6 mb-6 max-w-md">
          <form onSubmit={handleSubmit}>
            <ExpenseFields
              description={description}
              setDescription={setDescription}
              category={category}
              setCategory={setCategory}
              providerName={providerName}
              setProviderName={setProviderName}
              amount={amount}
              setAmount={setAmount}
              file={file}
              setFile={setFile}
              receiptHint="Comprobante (imagen, opcional — sin comprobante queda BLOQUEADO)"
              imputedToUid={imputedToUid}
              setImputedToUid={setImputedToUid}
              residentOptions={residentOptions}
            />

            {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Guardando…" : "Guardar gasto"}
            </Button>
          </form>
        </Card>
      )}

      {loadError && <p className="text-tag-red-fg text-sm mb-4">{loadError}</p>}
      {actionError && <p className="text-tag-red-fg text-sm mb-4">{actionError}</p>}

      {!loading && expensesThisMonth.length === 0 ? (
        <EmptyState icon={<IconExpenses />}>Todavía no hay gastos cargados este mes.</EmptyState>
      ) : (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="pb-2 pr-4">Descripción</th>
                <th className="pb-2 pr-4">Categoría</th>
                <th className="pb-2 pr-4">Monto</th>
                <th className="pb-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {expensesThisMonth.map((expense) => (
                <ExpenseRow key={expense.id} expense={expense} onUpdate={updateExpense} onDelete={handleDelete} />
              ))}
              {loading && (
                <tr>
                  <td colSpan={4} className="py-4 text-text-secondary text-sm">
                    Cargando…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      )}

      <ExpensasLiquidacionSection
        buildingId={buildingId}
        expenses={expenses}
        period={currentPeriod}
        reserveFundPercent={building?.reserveFundPercent ?? 0}
        uid={user?.uid ?? ""}
      />
      {building && (
        <ReserveFundSection
          key={building.reserveFundPercent ?? 0}
          buildingId={buildingId}
          currentPercent={building.reserveFundPercent ?? 0}
          period={currentPeriod}
          uid={user?.uid ?? ""}
        />
      )}
    </div>
  );
}
