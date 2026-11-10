import { useState } from "react";
import { emergencyContacts, emergencyProtocols, protocolsDisclaimer } from "../../lib/emergencyProtocols";
import { Card } from "../../components/Card";
import { PageHeader } from "../../components/PageHeader";
import type { Tone } from "../../components/Card";

// Tono pastel por tipo de emergencia — sólo envoltorio visual, el contenido
// (steps/disclaimer) es el mismo de lib/emergencyProtocols.
const protocolTone: Record<string, Tone> = {
  incendio: "red",
  sismo: "orange",
  corte_luz: "yellow",
  inundacion: "blue",
};

export function ProtocolosPage() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div>
      <PageHeader title="Protocolos de emergencia" />
      <Card tone="yellow" className="p-4 mb-8 max-w-xl">
        <p className="text-sm text-text-primary">{protocolsDisclaimer}</p>
      </Card>

      <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Teléfonos de emergencia</h2>
      <ul className="flex flex-wrap gap-3 mb-8">
        {emergencyContacts.map((c) => (
          <li key={c.name}>
            <Card className="px-4 py-2 text-sm">
              <span className="font-semibold text-text-primary">{c.name}</span>{" "}
              <span className="text-text-secondary">— {c.phone}</span>
            </Card>
          </li>
        ))}
      </ul>

      <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Guías</h2>
      <ul className="space-y-3 max-w-xl">
        {emergencyProtocols.map((p) => {
          const open = openId === p.id;
          return (
            <li key={p.id}>
              <Card tone={protocolTone[p.id] ?? "neutral"} className="p-5">
                <button
                  onClick={() => setOpenId(open ? null : p.id)}
                  className="w-full text-left font-serif text-lg font-bold text-text-primary"
                >
                  {p.icon} {p.title}
                </button>
                {open && (
                  <ol className="list-decimal list-inside text-sm mt-3 space-y-1.5 text-text-primary">
                    {p.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
