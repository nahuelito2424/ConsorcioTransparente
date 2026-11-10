import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { useExpenses } from "../hooks/useExpenses";
import { toPeriod } from "../lib/period";
import { Select } from "../components/Select";
import { Dropzone } from "../components/Dropzone";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { StatusStamp } from "../components/StatusStamp";
import { IconExpenses } from "../components/icons";
import type { ExpenseCategory } from "../types";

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

export function GastosPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { expenses, loading, error: loadError, createExpense } = useExpenses(buildingId);
  const currentPeriod = toPeriod(new Date());

  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("OTRO");
  const [providerName, setProviderName] = useState("");
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      });
      setDescription("");
      setCategory("OTRO");
      setProviderName("");
      setAmount("");
      setFile(null);
      setShowForm(false);
    } catch {
      setError("No se pudo guardar el gasto. Probá de nuevo.");
    } finally {
      setSubmitting(false);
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
            <label
              htmlFor="gasto-descripcion"
              className="block text-xs uppercase tracking-wide text-text-secondary mb-1"
            >
              Descripción
            </label>
            <input
              id="gasto-descripcion"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
              required
            />

            <label
              htmlFor="gasto-categoria"
              className="block text-xs uppercase tracking-wide text-text-secondary mb-1"
            >
              Categoría
            </label>
            <div className="mb-3">
              <Select
                id="gasto-categoria"
                value={category}
                onChange={(v) => setCategory(v as ExpenseCategory)}
                options={categoryOptions}
                className="w-full"
              />
            </div>

            <label
              htmlFor="gasto-proveedor"
              className="block text-xs uppercase tracking-wide text-text-secondary mb-1"
            >
              Proveedor (opcional)
            </label>
            <input
              id="gasto-proveedor"
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
            />

            <label htmlFor="gasto-monto" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
              Monto
            </label>
            <input
              id="gasto-monto"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 mb-3"
              required
            />

            <label
              htmlFor="gasto-comprobante"
              className="block text-xs uppercase tracking-wide text-text-secondary mb-1"
            >
              Comprobante (imagen, opcional — sin comprobante queda BLOQUEADO)
            </label>
            <div className="mb-4">
              <Dropzone id="gasto-comprobante" file={file} onChange={setFile} />
            </div>

            {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Guardando…" : "Guardar gasto"}
            </Button>
          </form>
        </Card>
      )}

      {loadError && <p className="text-tag-red-fg text-sm mb-4">{loadError}</p>}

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
                <tr key={expense.id} className="border-t border-border">
                  <td className="py-2.5 pr-4">{expense.description}</td>
                  <td className="py-2.5 pr-4">{expense.category}</td>
                  <td className="py-2.5 pr-4">{currency.format(expense.amount)}</td>
                  <td className="py-2.5">
                    {expense.status === "VERIFICADO" ? (
                      <StatusStamp status="ok">Verificado</StatusStamp>
                    ) : (
                      <StatusStamp status="warn">Bloqueado</StatusStamp>
                    )}
                  </td>
                </tr>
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
    </div>
  );
}
