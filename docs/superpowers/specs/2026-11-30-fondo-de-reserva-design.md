# Fondo de reserva — Diseño

> Historias de referencia: HU-01 (Gastos/Rendición), backlog "Fondo de reserva" en
> `especificacion-funcional.md` sección 5 (art. 2050 CCyC) y sección 6, punto 2.

## Intención y por qué

El Código Civil y Comercial (art. 2050 CCyC) obliga al consorcio a mantener un fondo de
reserva para gastos imprevistos o extraordinarios. Hoy la app no lo modela para nada.
Se agrega como una extensión del motor de expensas que ya existe
(`lib/expensasLiquidacion.ts`, HU "Expensas dinámicas"): cada vez que el Administrador
calcula y aplica las expensas del mes, un % (que el propio Administrador fija) se suma
automáticamente a la expensa de cada unidad y queda registrado como un aporte al fondo.
El Administrador también puede registrar un retiro (con motivo y comprobante) cuando usa
el fondo para algo. El inquilino ve, en Facturas, cuánto de lo que paga va al fondo —
mismo criterio de transparencia que ya se usó para el desglose de alquiler/expensas y
el ajuste por IPC.

## Decisiones ya tomadas por el usuario

- El % se suma automático a la expensa de cada unidad (no es un aporte manual aparte).
- El % lo fija el Administrador (editable, no es un valor fijo de código).
- El fondo tiene un registro completo: aportes automáticos + retiros que registra el
  Administrador.

## Decisiones que tomo yo (el usuario pidió explícitamente "decidí vos"), con la razón

1. **El % se aplica sólo sobre la parte prorrateada** (`gastos comunes × coeficiente`),
   nunca sobre un gasto imputado individualmente a un inquilino por un reclamo propio.
   Razón: el fondo de reserva es un resguardo sobre gastos comunes del edificio: cobrarle
   el recargo también a quien ya está pagando en soledad la reparación de su propio
   problema no tiene sentido ni legal ni de cara al usuario.
2. **El saldo del fondo se calcula sumando un registro de movimientos** (no un contador
   que se actualiza aparte). Razón: mismo patrón ya probado en
   `calcularExpensasLiquidacion` (suma gastos VERIFICADO) — nunca se desincroniza del
   historial real, y el volumen de movimientos por edificio es bajísimo (como mucho
   algunos por mes), así que sumarlos en el momento no tiene costo real.
3. **El inquilino ve el desglose en Facturas** ("de tu expensa, $X van al fondo de
   reserva"), en las dos plataformas (web y Android) — mismo criterio que ya se usó para
   el desglose de alquiler por IPC. La carga del %, el registro de retiros y el
   historial completo del fondo quedan **sólo en la web**, mismo criterio ya aplicado a
   los otros paneles administrativos nuevos (IPC, "Calcular expensas").
4. **Para mostrarle al inquilino un desglose exacto** (no una aproximación), cada
   cálculo de expensas guarda, además del monto final en `users/{uid}.expensesAmount`,
   una foto de cómo se llegó a ese número por inquilino y por período —
   `buildings/{id}/expensasLiquidaciones/{uid}_{period}`. Sin esto, Facturas no podría
   separar "cuánto es prorrateo + aporte al fondo" de "cuánto es un gasto individual
   imputado" una vez que todo ya está sumado en un solo número. Mismo patrón ya probado
   por `rentAdjustments` (lectura directa por id `{uid}_{period}`), sólo que éste lo
   escribe el cliente (Admin, en el mismo batch que ya actualiza `expensesAmount`), no
   una Cloud Function.
5. **El Administrador puede editar/borrar cualquier movimiento del fondo** (aporte o
   retiro), igual alcance que ya tiene sobre un `Expense` en Gastos. Razón: el usuario
   pidió explícitamente "lo más fácil para el admin" — poder corregir un monto o motivo
   mal cargado sin tener que armar un movimiento compensatorio. Costo si se usa mal: se
   puede borrar un aporte automático y que el saldo deje de reflejar exactamente lo ya
   cobrado ese período — aceptable porque el monto ya cobrado sigue intacto en
   `expensasLiquidaciones` (ver punto 4), que no se toca desde esta pantalla.
6. **El movimiento `CONTRIBUCION` de un período es idempotente, no acumulativo.** El
   Administrador puede tipear "Calcular y aplicar" varias veces para el mismo mes (por
   ejemplo, carga un gasto nuevo a mitad de mes y vuelve a calcular) — igual que
   `expensesAmount` y `expensasLiquidaciones` ya se sobreescriben por id fijo, el
   movimiento `CONTRIBUCION` de ese período usa **`period` como id del documento**
   (ej. `"2026-11"`), no un id autogenerado, y se escribe con `set` (upsert) en el mismo
   batch. Si el monto a aportar da `0` en el recálculo (porque se editó/borró un gasto y
   los gastos comunes bajaron a cero), se borra el documento de ese período en vez de
   dejar un monto viejo que ya no corresponde. Los retiros (`RETIRO`) sí usan id
   autogenerado, porque puede haber varios por período y no tienen una clave natural.
   Esto no necesita ningún cambio de reglas: la regla de `update, delete` para Admin de
   la decisión 5 ya cubre sobreescribir o borrar ese documento.
7. **El desglose por inquilino (`expensasLiquidaciones`) siempre suma exacto al total
   mostrado**, nunca con un desvío de redondeo. `share` e `individual` se redondean cada
   uno por separado (igual que ya hace el cálculo actual); `total` se calcula sobre los
   valores sin redondear y se redondea una sola vez (fórmula sin cambios, así los 5 tests
   existentes siguen pasando igual que antes cuando el % está en `0`); y
   `reserveContribution` se guarda como el resto (`total - share - individual`) en vez
   de redondearse de forma independiente. Razón: si cada parte se redondea aparte, la
   suma de las tres puede no coincidir con el total mostrado — exactamente lo que
   "Consorcio Transparente" no debería mostrarle a un inquilino. El aporte al fondo que
   se escribe en el movimiento `CONTRIBUCION` del edificio es la suma de ese
   `reserveContribution` ya resuelto de cada inquilino (no un cálculo aparte sobre
   `gastosComunes × %`), para que la planilla de Gastos y la pantalla de cada inquilino
   siempre cierren entre sí.

## No-goals

- No hay un "presupuesto" o tope legal de cuánto debe tener el fondo — sólo seguimiento.
- No se generan alertas ni recordatorios sobre el fondo (podría ser una idea futura).
- El retiro no crea un `Expense` en Gastos ni afecta el cálculo de expensas del mes — es
  un movimiento de un libro contable separado, con su propio comprobante.

## Modelo de datos

**`Building` (web `types.ts`, ya existe el documento):**
- `reserveFundPercent?: number` — porcentaje (ej. `2.5` = 2,5%), nuevo campo opcional
  (ausente o `0` = fondo inactivo, no se suma nada). Ya cubierto por la regla existente
  `allow update: if isAdmin() && belongsToBuilding(buildingId);` — sin cambio de reglas.

**`buildings/{id}/reserveFundMovements/{movementId}` (nueva colección — ver decisión 6
sobre el id):**
```
type: "CONTRIBUCION" | "RETIRO"
amount: number
period: string          // "YYYY-MM"
description: string     // automático para CONTRIBUCION, motivo tipeado para RETIRO
receiptUrl: string      // "" para CONTRIBUCION, obligatorio para RETIRO
createdByUid: string
createdAt: Timestamp
```
`movementId` es `period` (ej. `"2026-11"`) cuando `type == "CONTRIBUCION"` — así cada
recálculo del mismo mes lo sobreescribe en vez de duplicarlo — y autogenerado cuando
`type == "RETIRO"`.

**`buildings/{id}/expensasLiquidaciones/{uid}_{period}` (nueva colección, un doc por
inquilino y período, mismo criterio de id que `rentAdjustments`):**
```
uid: string
period: string
share: number                // gastos comunes × coeficiente
reserveContribution: number  // share × reserveFundPercent/100
individual: number           // gastos imputados a este inquilino ese período
total: number                 // = lo que se escribió en users/{uid}.expensesAmount
reserveFundPercent: number    // el % vigente al momento de este cálculo (histórico)
appliedAt: Timestamp
```

**Reglas nuevas (`firestore.rules`, dentro de `match /buildings/{buildingId}`):**
```
match /reserveFundMovements/{movementId} {
  allow read: if belongsToBuilding(buildingId);
  allow create: if isAdmin() && belongsToBuilding(buildingId) &&
    request.resource.data.createdByUid == request.auth.uid &&
    (request.resource.data.type == "CONTRIBUCION" || request.resource.data.type == "RETIRO");
  allow update, delete: if isAdmin() && belongsToBuilding(buildingId);
}

match /expensasLiquidaciones/{docId} {
  allow read: if belongsToBuilding(buildingId) &&
    (resource.data.uid == request.auth.uid || isAdmin());
  allow write: if isAdmin() && belongsToBuilding(buildingId);
}
```

**Storage:** sin cambios — el comprobante de un retiro reutiliza
`receipts/{buildingId}/{fileName}` (mismo path que ya usan los comprobantes de `Expense`).

## Cálculo (extiende `lib/expensasLiquidacion.ts`)

`calcularExpensasLiquidacion` recibe un cuarto parámetro `reserveFundPercent` (default
`0`, así los 5 tests existentes siguen pasando sin cambios). Por cada inquilino:

```
rawShare = gastosComunes × (coeficiente / 100)
rawReserveContribution = rawShare × (reserveFundPercent / 100)
rawIndividual = suma de gastos imputados a este uid ese período

share = round(rawShare)
individual = round(rawIndividual)
total = round(rawShare + rawReserveContribution + rawIndividual)   // fórmula sin cambios: con % en 0 da lo mismo que hoy
reserveContribution = total - share - individual                  // resto, nunca se redondea aparte (ver decisión 7)
```

El resultado pasa de `perTenant: Record<uid, number>` a
`perTenant: Record<uid, { share, reserveContribution, individual, total }>` — un cambio
de forma, no de comportamiento, para que `applyExpensasLiquidacion` tenga todo lo que
necesita para escribir `expensasLiquidaciones` sin recalcular nada. El total a aportar
al fondo ese período (monto del movimiento `CONTRIBUCION`) es la suma de
`reserveContribution` ya resuelto de todos los inquilinos (no un cálculo aparte sobre
`gastosComunes × %`); si da `0` (fondo inactivo o sin gastos comunes ese período), se
borra el documento `reserveFundMovements/{period}` si ya existía, en vez de dejarlo con
un monto viejo (ver decisión 6).

`applyExpensasLiquidacion` (hoy en `useExpenses.ts`) pasa a recibir también `buildingId`,
`period` y `reserveFundPercent`, y en el mismo batch que ya actualiza
`users/{uid}.expensesAmount` agrega: un `set` por inquilino en `expensasLiquidaciones`, y
un `set` (si el monto da `0`, un `delete`) del documento `reserveFundMovements/{period}`
— todo atómico, un solo commit.

## Pantallas

**`GastosPage.tsx` (Administrador, web, única plataforma con esta gestión — mismo
criterio que IPC/"Calcular expensas"):**
- Un campo "% para el fondo de reserva" editable (como el coeficiente en Unidades) con
  su botón de guardar → nueva función `updateReserveFundPercent` en `useBuilding.ts`.
- El preview de "Calcular expensas de {period}" (`ExpensasLiquidacionSection`) suma una
  línea: "+ $X ({Y}%) van al fondo de reserva" cuando el % está activo.
- Nueva sección "Fondo de reserva": saldo actual (suma de movimientos, nuevo hook
  `useReserveFund(buildingId)`), botón "Registrar retiro" (monto + motivo + comprobante,
  mismo patrón `Dropzone` que un gasto), con validación: no se puede retirar más que el
  saldo actual. Debajo, el historial completo (aportes y retiros, con su comprobante
  clickeable vía `Lightbox` para los retiros).

**`FacturasPage.tsx` (web) y `PagarActivity.kt` (Android) — las dos plataformas:**
- La tarjeta de "Expensas" agrega, cuando existe un `expensasLiquidaciones/{uid}_{period}`
  con `reserveContribution > 0`, una línea tipo: "Incluye $X ({Y}%) de aporte al fondo de
  reserva del edificio." Si no existe el doc para ese período (fondo inactivo o todavía
  no se calculó), se mantiene el texto actual ("Monto cargado por el Administrador.").
- Nuevo hook `useMyExpensasLiquidacion(buildingId, uid, period)` (web, lectura directa
  por id, igual que `useMyRentAdjustment`) y `getCurrentExpensasLiquidacion` en
  `PaymentRepository`/`FirebasePaymentRepository`/`MockPaymentRepository` (Android, mismo
  criterio que `getCurrentRentAdjustment`; el mock devuelve `null` siempre, no hay panel
  de carga en el flavor mock, mismo criterio ya usado con `rentAdjustments`).

**Android — `data/model/ExpensasLiquidacion.kt` (nuevo):** mismos campos que el tipo web,
`@ServerTimestamp` en `appliedAt`, documentado igual que `RentAdjustment.kt` (quién lo
escribe y por qué el cliente, no una Cloud Function, a diferencia de `rentAdjustments`).

## Tests

- `lib/expensasLiquidacion.test.ts`: casos nuevos con `reserveFundPercent` > 0 (aporte
  correcto, excluye lo imputado individualmente), con `reserveFundPercent` ausente/`0`
  (compatibilidad con el comportamiento actual).
- `web/tests/firestore-rules.test.ts`: `reserveFundMovements` (Admin crea
  CONTRIBUCION/RETIRO, Admin sobreescribe/borra el `CONTRIBUCION` de un período ya
  existente, no-admin no puede crear ni tocar nada, cualquiera del edificio lee);
  `expensasLiquidaciones` (el propio inquilino lee su doc, no el de otro; Admin lee
  cualquiera; un no-admin no puede escribir).
- Android: compilar los dos flavors (`assembleProdDebug`/`assembleMockDebug`) — sin
  tests automatizados, mismo criterio que el resto del proyecto.

## Review Focus (casos a no pasar por alto)

1. % cambiado por el Admin después de un cálculo ya aplicado: el histórico de cada
   `expensasLiquidaciones` guarda el % vigente en ese momento, no debe recalcularse solo.
2. Intento de retiro por más del saldo actual: debe bloquearse con un mensaje claro, no
   dejar el saldo en negativo.
3. Período sin gastos comunes VERIFICADO (gastosComunes = 0): el aporte también debe ser
   0; si ya existía un `CONTRIBUCION` de ese período con un monto viejo (porque se editó
   o borró un gasto después de calcular), el recálculo debe borrarlo, no dejarlo.
4. Inquilino con coeficiente cargado pero sin gastos ese período: total y aporte al fondo
   en 0, sin romper el cálculo para el resto del edificio.
5. Fondo con `reserveFundPercent` ausente (edificios existentes, sin tocar nunca este
   campo): debe comportarse exactamente como si fuera `0` (fondo inactivo), no como error.
6. El Administrador recalcula el mismo período dos veces en el mismo mes (por ejemplo,
   carga un gasto nuevo y vuelve a aplicar): el movimiento `CONTRIBUCION` de ese período
   se sobreescribe (mismo monto final, sin duplicarse ni acumularse).
