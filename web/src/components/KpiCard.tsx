import type { ReactNode } from "react";
import { Card, IconBadge, type Tone } from "./Card";

/** Tile de métrica del dashboard — mismo rol que BentoValue/BentoLabel en Android
 * (fragment_dashboard.xml): número grande + etiqueta, ahora sobre un módulo de
 * color en vez de un simple borde izquierdo. */
export function KpiCard({
  value,
  label,
  tone = "blue",
  icon,
}: {
  value: string;
  label: string;
  tone?: Tone;
  icon?: ReactNode;
}) {
  return (
    <Card tone={tone} className="p-5 flex flex-col gap-3">
      {icon && <IconBadge tone={tone}>{icon}</IconBadge>}
      <div>
        <p className="font-serif text-3xl font-bold leading-none text-text-primary">{value}</p>
        <p className="text-xs uppercase tracking-wide text-text-secondary mt-2">{label}</p>
      </div>
    </Card>
  );
}
