import type { ButtonHTMLAttributes, ElementType, HTMLAttributes, ReactNode } from "react";

export type Tone = "neutral" | "blue" | "green" | "orange" | "red" | "yellow" | "purple" | "teal";

const toneBg: Record<Tone, string> = {
  neutral: "bg-white",
  blue: "bg-tag-blue-bg",
  green: "bg-tag-green-bg",
  orange: "bg-tag-orange-bg",
  red: "bg-tag-red-bg",
  yellow: "bg-tag-yellow-bg",
  purple: "bg-tag-purple-bg",
  teal: "bg-tag-teal-bg",
};

const toneFg: Record<Tone, string> = {
  neutral: "text-navy",
  blue: "text-tag-blue-fg",
  green: "text-tag-green-fg",
  orange: "text-tag-orange-fg",
  red: "text-tag-red-fg",
  yellow: "text-tag-yellow-fg",
  purple: "text-tag-purple-fg",
  teal: "text-tag-teal-fg",
};

/** El módulo base de todo el rediseño "Bento Grid": tarjeta redondeada, sombra suave
 * y un color de fondo pastel opcional (`tone`) para las tiles que destacan una
 * métrica o acción, igual criterio que BentoTile en Android (ver themes.xml). */
export function Card({
  tone = "neutral",
  as,
  className = "",
  children,
  ...rest
}: {
  tone?: Tone;
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  const Comp = as ?? "div";
  return (
    <Comp
      className={`rounded-2xl shadow-bento ${toneBg[tone]} ${
        tone === "neutral" ? "border border-border" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </Comp>
  );
}

/** Variante clickeable: mismo módulo pero con feedback de hover/press y foco
 * visible — para tiles de navegación tipo "Más" en Android. */
export function CardButton({
  tone = "neutral",
  className = "",
  children,
  ...rest
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`rounded-2xl shadow-bento text-left transition-all duration-150 hover:shadow-bento-hover hover:-translate-y-0.5 active:translate-y-0 active:shadow-bento
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy focus-visible:outline-offset-2
        ${toneBg[tone]} ${tone === "neutral" ? "border border-border" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconBadge({ tone = "blue", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div
      className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${toneBg[tone]} ${toneFg[tone]}`}
    >
      {children}
    </div>
  );
}

export { toneFg };
