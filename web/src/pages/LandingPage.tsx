import { Link } from "react-router-dom";
import { Card, IconBadge } from "../components/Card";
import { Button } from "../components/Button";
import {
  IconExpenses,
  IconVote,
  IconWall,
  IconTicket,
  IconReserve,
  IconProvider,
  IconSettlement,
  IconProtocol,
  IconArrowRight,
} from "../components/icons";

const features = [
  {
    icon: IconExpenses,
    tone: "blue" as const,
    title: "Expensas al día",
    text: "Pagá tu expensa del mes y mirá el historial completo de pagos, todo en un solo lugar.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento">
        <div className="h-2 w-16 rounded bg-tag-blue-bg mb-2" />
        <div className="text-lg font-bold text-navy">$25.000</div>
        <div className="h-1.5 w-full rounded bg-background mt-2" />
      </div>
    ),
  },
  {
    icon: IconSettlement,
    tone: "teal" as const,
    title: "Expensas por coeficiente",
    text: "El Administrador emite las expensas del mes según el coeficiente de cada unidad, con el aporte al fondo de reserva.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento space-y-1.5">
        <div className="flex justify-between text-[11px] text-text-secondary">
          <span>Unidad 4B</span>
          <span>3,2 %</span>
        </div>
        <div className="flex justify-between text-[11px] text-text-secondary">
          <span>Unidad 7C</span>
          <span>5,75 %</span>
        </div>
      </div>
    ),
  },
  {
    icon: IconVote,
    tone: "purple" as const,
    title: "Votaciones por unidad",
    text: "Cada propietario vota por su unidad con el peso de su coeficiente, y el resultado se calcula por doble mayoría.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento">
        <div className="h-2 w-full rounded-full bg-background overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-tag-purple-fg" />
        </div>
        <div className="text-[11px] text-text-secondary mt-1">66% de las unidades ya votó</div>
      </div>
    ),
  },
  {
    icon: IconWall,
    tone: "orange" as const,
    title: "Muro del edificio",
    text: "Publicá avisos para tus vecinos, moderados antes de publicarse.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento space-y-1">
        <div className="h-2 w-5/6 rounded bg-background" />
        <div className="h-2 w-3/5 rounded bg-background" />
      </div>
    ),
  },
  {
    icon: IconTicket,
    tone: "red" as const,
    title: "Reclamos con foto",
    text: "Reportá un problema con una foto y seguí el estado hasta que se resuelve.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-tag-red-bg" />
        <div className="h-2 flex-1 rounded bg-background" />
      </div>
    ),
  },
  {
    icon: IconReserve,
    tone: "green" as const,
    title: "Reserva de espacios",
    text: "Mirá el calendario de SUM, parrilla y demás espacios comunes y reservá tu horario.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento grid grid-cols-7 gap-0.5">
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-sm ${
              [2, 5, 9].includes(i) ? "bg-tag-green-fg" : "bg-background"
            }`}
          />
        ))}
      </div>
    ),
  },
  {
    icon: IconProvider,
    tone: "yellow" as const,
    title: "Proveedores de confianza",
    text: "Directorio de proveedores del edificio con teléfono y reseñas de otros vecinos.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-tag-yellow-bg" />
        <div className="space-y-1">
          <div className="h-1.5 w-16 rounded bg-background" />
          <div className="h-1.5 w-10 rounded bg-background" />
        </div>
      </div>
    ),
  },
  {
    icon: IconProtocol,
    tone: "blue" as const,
    title: "Protocolos de emergencia",
    text: "Guías claras para incendios, cortes de luz y otras emergencias del edificio.",
    preview: (
      <div className="rounded-xl bg-white p-3 shadow-bento space-y-1">
        <div className="h-2 w-4/5 rounded bg-background" />
        <div className="h-2 w-2/5 rounded bg-background" />
      </div>
    ),
  },
];

const roles = [
  { name: "Administrador", text: "Gestiona expensas, gastos, liquidaciones y el día a día del consorcio." },
  { name: "Propietario", text: "Paga las expensas de su unidad, vota con su coeficiente y controla en qué se gasta." },
  { name: "Inquilino", text: "Reclama, reserva espacios y participa del muro del edificio desde un solo lugar." },
];

/** Landing pública — lo primero que ve cualquiera que entra sin sesión iniciada
 * (ver RootRoute en App.tsx). Los tres roles entran por el mismo botón "Iniciar
 * sesión"; quién ve qué pantalla lo decide el rol del perfil, no esta página. */
export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="w-10 h-10 rounded-xl object-cover" />
          <span className="font-serif font-bold text-lg text-navy">Consorcio Transparente</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost">Iniciar sesión</Button>
          </Link>
          <Link to="/registro">
            <Button variant="primary">Crear cuenta</Button>
          </Link>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-10 pb-16 text-center">
        <h1 className="font-serif text-4xl md:text-5xl font-bold text-text-primary max-w-3xl mx-auto leading-tight">
          La gestión de tu consorcio, transparente y sin planillas sueltas
        </h1>
        <p className="text-text-secondary text-lg max-w-xl mx-auto mt-5">
          Expensas, votaciones, reclamos, reservas y rendición de cuentas de tu edificio en una sola
          app, pensada para administradores, propietarios e inquilinos.
        </p>
        <div className="flex items-center justify-center gap-3 mt-8">
          <Link to="/registro">
            <Button variant="primary" className="px-6 py-3 text-base">
              Soy vecino nuevo <IconArrowRight width={18} height={18} />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary" className="px-6 py-3 text-base">
              Ya tengo cuenta
            </Button>
          </Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="font-serif text-2xl font-bold text-text-primary text-center mb-2">
          Así se ve cada función
        </h2>
        <p className="text-text-secondary text-center mb-10">
          Una tile por historia de usuario — el mismo criterio "Bento Grid" que la app
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => (
            <Card key={f.title} tone="neutral" className="p-5 flex flex-col gap-4 bento-rise">
              <IconBadge tone={f.tone}>
                <f.icon width={20} height={20} />
              </IconBadge>
              {f.preview}
              <div>
                <h3 className="font-semibold text-text-primary">{f.title}</h3>
                <p className="text-sm text-text-secondary mt-1">{f.text}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <h2 className="font-serif text-2xl font-bold text-text-primary text-center mb-10">
          Un mismo edificio, tres formas de verlo
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 max-w-4xl mx-auto gap-5">
          {roles.map((r) => (
            <Card key={r.name} tone="neutral" className="p-6 text-center">
              <h3 className="font-serif text-lg font-bold text-navy">{r.name}</h3>
              <p className="text-sm text-text-secondary mt-2">{r.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-text-secondary">
        Consorcio Transparente — MVP de tesis para la gestión de consorcios en CABA.
        <div className="mt-2 flex justify-center gap-4">
          <Link to="/terminos" className="underline hover:text-navy">
            Términos y condiciones
          </Link>
          <Link to="/privacidad" className="underline hover:text-navy">
            Política de privacidad
          </Link>
        </div>
      </footer>
    </div>
  );
}
