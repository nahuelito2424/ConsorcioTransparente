import type { ReactNode } from "react";
import { Card } from "./Card";

/** Mensaje de "todavía no hay nada acá" — cada página lo escribía como un <p>
 * suelto; esto le da el mismo módulo visual que el resto del rediseño. */
export function EmptyState({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-8 flex flex-col items-center text-center gap-3 text-text-secondary">
      {icon && <div className="text-text-secondary/60">{icon}</div>}
      <p className="text-sm max-w-sm">{children}</p>
    </Card>
  );
}
