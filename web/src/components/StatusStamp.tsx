type StampStatus = "ok" | "warn" | "pending";

/** Pill de estado plana — mismo criterio que bg_tag_pill en Android (colores
 * pastel por estado, sin el "sello" rotado de la dirección anterior). API sin
 * cambios (status/children) para no tocar cada página que ya la usa. */
const toneClass: Record<StampStatus, string> = {
  ok: "bg-tag-green-bg text-tag-green-fg",
  warn: "bg-tag-red-bg text-tag-red-fg",
  pending: "bg-tag-yellow-bg text-tag-yellow-fg",
};

export function StatusStamp({
  status,
  children,
}: {
  status: StampStatus;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-full inline-block ${toneClass[status]}`}
    >
      {children}
    </span>
  );
}
