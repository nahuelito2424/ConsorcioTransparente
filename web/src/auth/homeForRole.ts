import type { Role } from "../types";

/** A dónde mandar a cada rol cuando entra a "/" o cae en una ruta que no le
 * corresponde — ver RequireRole.tsx. El propietario empieza en sus expensas; el
 * inquilino (que no debe expensas al consorcio) en el muro del edificio. */
export function homeForRole(role: Role): string {
  if (role === "PROPIETARIO") return "/facturas";
  if (role === "INQUILINO") return "/muro";
  return "/";
}
