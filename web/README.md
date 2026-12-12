# Consorcio Transparente — Web

Plataforma web para los tres roles de la app (Administrador, Propietario, Inquilino — ver
`src/auth/useAuth.ts` y `src/auth/RequireRole.tsx`). El Administrador tiene su panel:
Unidades (rol, consejo, piso, letra, expensas y coeficiente de cada residente),
carga de gastos del mes con el fondo de reserva y el cálculo de expensas, seguimiento de votaciones, moderación del muro (y publicar
un aviso propio, igual que el Inquilino), reclamos derivados y alta de proveedores.
Los residentes tienen su propio set de pantallas con paridad de funciones
con la app: Mis expensas y Votar (sólo el Propietario, que paga y vota por su unidad),
Consejo de propietarios (sólo consejeros), Muro, Reclamar un problema (tickets, con pago manual
o Mercado Pago), Reservar espacios, Proveedores, Protocolos de emergencia y Rendición
de cuentas (visible para todos). Landing pública (`/`), términos (`/terminos`),
política de privacidad (`/privacidad`) y alta de cuenta (`/registro`, nace Inquilino y
exige aceptar los dos documentos).

Habla contra el **mismo proyecto de Firebase** que la app Android (Auth, Firestore,
Storage, Cloud Functions) — no tiene backend propio.

## Stack

React 19 + TypeScript + Vite, Tailwind CSS v4 (sin librería de componentes),
`react-router-dom`, Firebase JS SDK. Hostea en Firebase Hosting, al lado de las
Cloud Functions existentes (`firebase deploy --only hosting`).

## Antes de arrancar

### Opción A — Firebase Local Emulator Suite (recomendado para desarrollar)

No hace falta un proyecto de Firebase real. Desde la raíz del repo:

```bash
firebase emulators:start --project demo-consorcio-transparente
```

(El `--project` tiene que ser `demo-consorcio-transparente` — es el que usa
`scripts/seed-emulator.ts` para sembrar datos; el emulador separa los datos por
project id, así que uno distinto arranca vacío). Levanta Auth (puerto 9099),
Firestore (8080), Storage (9199), Functions (5001, necesita `cd functions && npm
install` una vez antes de la primera vez que se levanta la suite) y una UI en
http://localhost:4000. En otra terminal, sembrá datos de prueba:

```bash
cd web
npm run seed
```

Usuarios de la semilla (contraseña `test1234`): `admin@test.com` (Administrador),
`propietario1@test.com` (Propietario, integra el consejo), `propietario2@test.com`
(Propietario) e `inquilino@test.com` (Inquilino). La semilla de las capturas y pruebas
de los entregables es otra, más completa:
`node docs/entregables/fuentes/pruebas/semilla-demo.cjs`.

Copiá `.env.example` a `.env`. Con el emulador, `VITE_FIREBASE_PROJECT_ID` tiene
que ser también `demo-consorcio-transparente` (mismo motivo); los demás valores
`VITE_FIREBASE_*` pueden ser cualquier texto no vacío — el emulador no los valida,
pero el SDK necesita que estén presentes para inicializar.

### Opción B — Proyecto de Firebase real

Copiá `.env.example` a `.env` y completá los 5 valores `VITE_FIREBASE_*` con la
config web de tu proyecto (consola de Firebase → ⚙️ Configuración del proyecto →
pestaña General → "Tus apps" → agregar app Web si no existe una todavía). Dejá
`VITE_USE_EMULATOR=false`. Mismo espíritu que `app/google-services.json`: nunca se
commitea un `.env` con credenciales reales.

## Desarrollo

```bash
cd web
npm install
npm run dev        # servidor de desarrollo
npm run build       # build de producción a web/dist
npm test             # Vitest (cálculos puros + reglas de Firestore)
```

Los tests de reglas de Firestore (`tests/firestore-rules.test.ts`) necesitan el
emulador de Firestore corriendo — se pueden correr con:

```bash
firebase emulators:exec --only firestore "cd web && npm test"
```

## Desplegar

```bash
cd web && npm run build
cd ..
firebase deploy --only hosting
```
