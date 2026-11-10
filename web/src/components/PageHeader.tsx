import type { ReactNode } from "react";

/** Encabezado de pantalla estándar — título + bajada opcional + acciones a la
 * derecha (botón "Crear X", filtro, etc.). Unifica el `<h1 className="font-serif...">`
 * que cada página repetía con su propio tamaño/margen. */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-text-primary">{title}</h1>
        {subtitle && <p className="text-sm text-text-secondary mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
