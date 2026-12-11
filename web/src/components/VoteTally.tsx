import type { VoteResponse, VoteTopic } from "../types";
import { tallyVote } from "../lib/votacion";

/**
 * Resultado de una votación por unidad funcional con doble mayoría (art. 2060 CCyC):
 * por opción, unidades y coeficiente sobre el TOTAL del edificio, y si alguna opción
 * alcanzó las dos mayorías a la vez. Compartido entre Votar (propietario) y
 * Votaciones (Administrador). Una votación creada antes de esta corrección no tiene
 * totalUnits/totalCoefficient: en ese caso se toma como base lo emitido y se avisa.
 */
export function VoteTally({
  vote,
  responses,
  myOption,
}: {
  vote: VoteTopic;
  responses: VoteResponse[];
  myOption?: number | null;
}) {
  const legacy = !vote.totalUnits || !vote.totalCoefficient;
  const votedCoef = responses.reduce((s, r) => s + (r.coefficient ?? 0), 0);
  const totalUnits = legacy ? responses.length : vote.totalUnits!;
  const totalCoefficient = legacy ? votedCoef : vote.totalCoefficient!;
  const tally = tallyVote(responses, vote.options.length, totalUnits, totalCoefficient);
  const pct = (n: number) => `${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })} %`;

  return (
    <div>
      <ul className="space-y-3">
        {vote.options.map((opt, i) => {
          const o = tally.options[i];
          return (
            <li key={i} className="text-sm">
              <div className="flex justify-between gap-2">
                <span className={myOption === i ? "font-semibold text-text-primary" : "text-text-primary"}>
                  {opt}
                  {myOption === i && " (tu voto)"}
                </span>
                <span className="text-text-secondary text-right">
                  {o.units} UF ({pct(o.unitsPct)}) · coef. {pct(o.coefficientPct)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-background overflow-hidden mt-1" title="Unidades">
                <div className="h-full rounded-full bg-tag-purple-fg" style={{ width: `${Math.min(o.unitsPct, 100)}%` }} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-background overflow-hidden mt-0.5" title="Coeficientes">
                <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(o.coefficientPct, 100)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p
        className={`text-sm font-semibold mt-3 ${
          tally.approvedIndex !== null ? "text-tag-green-fg" : "text-text-secondary"
        }`}
      >
        {tally.approvedIndex !== null
          ? `Aprobada por doble mayoría: «${vote.options[tally.approvedIndex]}».`
          : "Ninguna opción alcanzó la doble mayoría (más de la mitad de las unidades y de los coeficientes)."}
      </p>
      <p className="text-xs text-text-secondary mt-1">
        {legacy
          ? "Convocatoria anterior al cómputo por unidad: los porcentajes son sobre lo emitido."
          : `Base: ${vote.totalUnits} unidades funcionales y ${pct(vote.totalCoefficient!)} de coeficientes. Barras: unidades (violeta) y coeficientes (azul).`}
      </p>
    </div>
  );
}
