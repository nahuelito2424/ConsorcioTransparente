import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variantClass: Record<Variant, string> = {
  primary: "bg-navy text-white hover:brightness-110 disabled:opacity-50",
  secondary: "bg-white text-navy border border-border hover:bg-background disabled:opacity-50",
  ghost: "text-navy hover:bg-background disabled:opacity-50",
  danger: "bg-tag-red-bg text-tag-red-fg hover:brightness-95 disabled:opacity-50",
};

/** Botón único para toda la web — reemplaza las clases `bg-terracota ...` repetidas
 * a mano en cada página. Radio y tipografía consistentes con las tiles de Card. */
export function Button({
  variant = "primary",
  className = "",
  ...rest
}: { variant?: Variant } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-[filter,background-color] duration-150
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy focus-visible:outline-offset-2
        ${variantClass[variant]} ${className}`}
      {...rest}
    />
  );
}
