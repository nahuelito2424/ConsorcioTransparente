# Arquitectura técnica — Consorcio Transparente

> Documentación técnica de cómo está construido el MVP. Para qué hace cada pantalla y
> por qué, ver [`especificacion-funcional.md`](./especificacion-funcional.md). Para qué
> falta, ver [`roadmap.md`](./roadmap.md).

## 1. Stack

- **Cliente**: Android nativo, Kotlin, Views + `ViewBinding` (sin Compose ni data
  binding), `Navigation Component` para el bottom nav, `LiveData` + `ViewModel`
  (`androidx.lifecycle`), corrutinas de Kotlin (`kotlinx-coroutines-play-services` para
  adaptar las `Task` de Firebase con `.await()`).
- **Backend**: Firebase — Authentication (email/contraseña), Firestore (base de datos
  principal), Storage (fotos de comprobantes/tickets/publicaciones), Cloud Messaging
  (push), Cloud Functions Gen 2 (Node.js, `functions/index.js`) para lógica programada
  que no puede depender de que un cliente tenga la app abierta.
- **Imágenes**: Glide.
- **`applicationId` / `namespace`**: `com.consorciotransparente.app`.
- **SDK**: `minSdk 24`, `compileSdk`/`targetSdk 36`, AGP 8.11, Kotlin 2.0.21.
- **Product flavors**: `prod` (Firebase real) y `mock` (datos en memoria, sin Firebase;
  ver sección 2 y el README para cómo instalarlo). Mismo `applicationId` en los dos.

## 2. Patrón de capas

```
ui/<feature>/                Activity o Fragment (View) + ViewModel + (a veces) Adapter
data/repository/             una interfaz por feature (contrato) + su Firebase*Repository
data/repository/mock/        Mock*Repository: misma interfaz, datos en memoria (flavor "mock")
data/model/                  data classes que mapean 1:1 con documentos de Firestore
util/Resource.kt             sealed class Loading/Success/Error para exponer estado async a la UI
```

No hay capa de dominio ni inyección de dependencias (Hilt/Koin). Cada `XRepository` es
una interfaz chica con dos implementaciones: `FirebaseXRepository` (habla con Firebase,
la de siempre) y `MockXRepository` (datos en memoria, para poder probar la app sin un
proyecto Firebase real). `RepositoryProvider` (`data/repository/RepositoryProvider.kt`)
es un objeto con un val perezoso por repo que elige cuál instanciar según
`BuildConfig.USE_MOCK_DATA` — un `product flavor` (`mock`/`prod`, ver
`app/build.gradle.kts`), no un contenedor de DI. Cada `ViewModel` sigue tomando el
repo como default value en su constructor, ahora resuelto vía `RepositoryProvider`
en vez de instanciado directo:

```kotlin
class FooViewModel(private val repo: FooRepository = RepositoryProvider.foo) : ViewModel()
```

Es una decisión consciente de alcance de MVP/tesis, no un olvido — mantenerla así
salvo que el usuario pida explícitamente introducir DI (Hilt/Koin) o una capa de
dominio de verdad.

Cada pantalla sigue el mismo esqueleto: el `ViewModel` expone `LiveData<Resource<T>>`,
la `Activity`/`Fragment` observa y resuelve `Loading` (spinner) / `Success` (pinta datos)
/ `Error` (mensaje). Ver `util/Resource.kt`.

### 2.1 Modo simple (accesibilidad)

Todas las `Activity` heredan de `ui/BaseActivity` (nunca de `AppCompatActivity`
directo). `BaseActivity` lee `util/SimpleModePrefs` (un booleano en
`SharedPreferences`, por dispositivo, prendido/apagado desde un switch en Más) y, si
está prendido:

- Aplica `fontScale = 1.3` vía `Configuration` en `attachBaseContext` — el mecanismo
  nativo de Android para escalar texto, no hay que tocar cada layout.
- Cambia el tema a `Theme.ConsorcioTransparente.Simple` (`setTheme()` antes de
  `super.onCreate()`), que redefine el atributo `?attr/colorTextSecondary` igual a
  `text_primary` (negro pleno) en vez del gris de siempre.

Por eso los layouts usan `android:textColor="?attr/colorTextSecondary"` para texto
secundario, nunca `@color/text_secondary` directo — si un layout nuevo necesita texto
secundario, seguir ese mismo atributo. `DashboardFragment` además switchea entre el
bloque de métricas de siempre (`normalModeContent`) y 3 botones grandes
(`simpleModeContent`) leyendo el mismo flag.

## 3. Modelo de datos (Firestore)

```
users/{uid}                                   perfil (rol ADMINISTRADOR/PROPIETARIO/INQUILINO, councilMember, buildingId, expensesAmount, coefficient, floor/letter — web)
buildings/{buildingId}                         config del edificio (HU-09)
buildings/{buildingId}/expenses/{expenseId}    gastos, HU-01
buildings/{buildingId}/votes/{voteId}          votaciones, HU-02
buildings/{buildingId}/votes/{voteId}/responses/{voterUid}   un voto por unidad (id = uid del propietario, con su coeficiente)
buildings/{buildingId}/posts/{postId}          muro, HU-05
buildings/{buildingId}/reservations/{id}       reservas, HU-06; id = "{espacio}_{fecha}_{franja}"
buildings/{buildingId}/tickets/{ticketId}      mantenimiento, HU-10
buildings/{buildingId}/payments/{uid_periodo}  pagos de expensas, HU-03/HU-04 (sólo el propietario)
buildings/{buildingId}/expensasLiquidaciones/{uid_periodo}   desglose de la expensa (prorrateo + fondo + imputado)
buildings/{buildingId}/reserveFundMovements/{id}   fondo de reserva (art. 2050 CCyC): aporte (id = período) y retiros con comprobante
buildings/{buildingId}/residentProfiles/{uid}  copia pública del perfil (cumpleaños)
providers/{providerId}                         directorio global (no por edificio), HU-08
providers/{providerId}/reviews/{reviewId}      reseñas de proveedores
```

Dos trucos de modelado vale la pena recordar porque son la base de invariantes de
negocio (no son solo "cómo se guardan los datos"):

- **Un voto por unidad** (HU-02, art. 2060 CCyC): sólo vota el `PROPIETARIO` (una cuenta
  por unidad) y el id del documento en `responses` es su `uid`, así un segundo `create` sobre el mismo id es rechazado por
  Firestore/las reglas sin necesitar una transacción ni una consulta previa.
- **Sin doble reserva** (HU-06): el id del documento de reserva es la clave compuesta
  `{espacio}_{fecha}_{franja}`. Tomar una franja ya reservada es, literalmente, intentar
  crear un documento que ya existe.
- **Sin alquiler** (corrección del docente, v11 de `roadmap.md`): el consorcio no cobra
  alquiler — es un contrato privado entre propietario e inquilino —, así que el modelo
  ya no tiene `rentAmount`, `chargesRent`/`rentDueDay` ni `rentAdjustments`. Las
  expensas las paga el propietario (art. 2048 CCyC); el inquilino no paga ni vota.

### Bootstrap de Administrador

No hay pantalla de "alta de edificio por un superadmin": el primer usuario que
configura un edificio (pantalla HU-09, `BuildingConfigActivity`) se auto-promueve a
Administrador de ese edificio en el mismo flujo (`BuildingRepository.createBuilding`).
La regla de seguridad en `firestore.rules` (`match /users/{uid}`) permite ese único
caso de auto-cambio de rol: un `INQUILINO` sin `buildingId` puede pasar a
`ADMINISTRADOR` únicamente al mismo tiempo que se le asigna el `buildingId` de un
edificio recién creado por él. Cualquier otro cambio de rol requiere que lo haga un
Administrador existente.

## 4. Seguridad

Regla de oro del proyecto: **ninguna invariante de negocio con consecuencias reales se
apoya solo en la UI**. Todo lo que importa (comprobante obligatorio, un voto por
unidad con el coeficiente del perfil, sólo el propietario paga, nadie se cambia el rol,
moderación previa del muro, no doble reserva, cancelación con 24 h, retiro del fondo con
comprobante, quién puede cambiar el estado de un ticket) está reforzado en `firestore.rules`. Al tocar una pantalla que valida algo
"importante", revisar si `firestore.rules` necesita el mismo cambio — agregar la
validación solo en Kotlin no alcanza.

`storage.rules` protege la subida de imágenes (comprobantes, fotos de tickets/posts) de
forma análoga, scopeada por `buildingId`.

## 5. Cloud Functions (`functions/index.js`)

Firebase Functions Gen 2 (Node.js). Cuatro programadas (`onSchedule`), dos disparadas por
Firestore (`onDocumentCreated`/`onDocumentUpdated`), dos callable (`onCall`) y una HTTP
pública (`onRequest`):

- `closeExpiredVotes` — corre cada 15 minutos, cierra votaciones vencidas
  (`isClosed = true`), computa la doble mayoría (`tallyDoubleMajority`: unidades y
  coeficientes contra `totalUnits`/`totalCoefficient`), guarda `finalCounts`,
  `finalCoefficients` y `approvedIndex`, y notifica el resultado por FCM al tópico
  `building_{buildingId}`.
- `sendBirthdayReminders` (09:00) y `deleteOldPosts` (03:00, borra publicaciones de
  más de 30 días).
- `sendDueDateReminders` — corre una vez por día (09:00), compara el día del mes actual
  contra `expensesDueDay` de cada edificio y notifica cuando falten
  exactamente `reminderDaysBefore` días. Simplificación consciente: compara solo el
  número de día del mes, sin ajustar meses de 28-31 días (ver comentario en el archivo).
- `onTicketCreated` — notifica al tópico `building_{buildingId}_staff` (sólo
  Administrador) cuando se reporta un ticket nuevo (HU-10).
- `onTicketStatusChanged` — notifica al tópico `user_{uid}` (quien lo
  reportó) cuando cambia el `status` de su ticket.
- `createMercadoPagoPreference` (HU-04, callable) — el cliente (Android y web) la invoca para
  pagar las expensas con Mercado Pago. Exige rol `PROPIETARIO` del edificio y calcula el
  monto server-side desde `expensesAmount` (nunca confía
  en un monto mandado por el cliente), crea el `Payment` (`method: MERCADO_PAGO`,
  `status: A_VERIFICAR`) y devuelve la URL de Checkout Pro. `external_reference =
  "{buildingId}_{uid}_{period}"`.
- `createTicketMercadoPagoPreference` (HU-10 Escenario 3, callable) — mismo propósito
  que la anterior pero para que el inquilino que reportó un ticket pague el costo de
  la reparación; sólo él puede invocarla para ese ticket (`reportedByUid ==
  request.auth.uid`), y sólo si está en `A_COBRAR`. A diferencia de
  `createMercadoPagoPreference`, no escribe nada en Firestore al generar la
  preferencia — el `Ticket` ya existe, así que no hay estado especulativo que crear ni
  limpiar si se cierra el checkout sin pagar. `external_reference =
  "ticket_{buildingId}_{ticketId}"` (el prefijo `ticket_` es lo que usa el webhook para
  rutear).
- `mercadoPagoWebhook` (HU-04/HU-10, HTTP pública) — recibe la confirmación de pago de
  Mercado Pago, consulta ese pago a la API con el access token y rutea por el prefijo
  de `external_reference` hacia `resolveRentPayment` (marca el `Payment` `PAGADO`) o
  `resolveTicketPayment` (marca el `Ticket` `RESUELTO`). La firma
  (`WebhookSignatureValidator` del SDK `mercadopago`) se valida y se registra, pero no
  es requisito: el panel de Mercado Pago no deja ver la clave secreta, y un aviso falso
  no puede confirmar nada porque lo que decide es la consulta a la API (que sólo
  devuelve pagos cobrados por esta cuenta), cruzada con método, monto y estado. El id
  del pago tiene que ser numérico (si no, 400). Es la primera función HTTP pública del
  proyecto; requiere los secrets `MERCADO_PAGO_ACCESS_TOKEN` y
  `MERCADO_PAGO_WEBHOOK_SECRET`, y la URL propia en `MERCADO_PAGO_WEBHOOK_URL`
  (`functions/.env.<proyecto>`, se manda como `notification_url` en cada preferencia;
  ver README).

Los clientes Android se suscriben a los tópicos de notificación en
`MainActivity.onResume` (ver `NotificationRepository`), según buildingId/rol/uid del
usuario, y se desuscriben en el logout (`MasFragment`).

Requieren plan Blaze en el proyecto de Firebase para desplegarse; el resto de la app
funciona sin ellas (sin cierre automático de votación, recordatorio de vencimiento,
notificación de tickets, ni pago por Mercado Pago — queda sólo transferencia).

## 6. Setup de un proyecto de Firebase nuevo

Ver los pasos detallados en el [`README.md`](../README.md#antes-de-compilar-crear-el-proyecto-de-firebase)
de la raíz — no se duplican acá para no tener dos fuentes desactualizables por
separado. Resumen: crear proyecto en la consola, agregar app Android con el paquete
`com.consorciotransparente.app`, reemplazar el `google-services.json` de plantilla,
habilitar Auth/Firestore/Storage (y opcionalmente Functions con plan Blaze), desplegar
reglas e índices con el Firebase CLI.

## 7. Convenciones

- **Idioma**: comentarios de código, mensajes de UI y strings en **español**
  (rioplatense/Argentina); nombres de clases, variables y funciones en inglés siguiendo
  convención Kotlin estándar.
- **Comentarios**: cada modelo/repositorio lleva un comentario corto que dice **qué
  Historia de Usuario implementa y por qué está modelado así** (no qué hace la
  operación, eso ya lo dice el nombre). Mantener ese estilo al agregar código nuevo.
- **Un Repository por feature**, sin lógica de negocio compartida entre repositorios;
  cada uno recibe sus dependencias de Firebase con valor por defecto en el constructor.
- **`Resource<T>`** es el único envoltorio de estado async — no introducir uno nuevo
  (ni Flow/StateFlow) sin que lo pida el usuario explícitamente.

## 8. Web (`web/`)

Segunda plataforma del TP (mencionada en el planteo original junto con Android), sobre
el mismo proyecto de Firebase — comparte Auth/Firestore/Storage con la app, sin backend
propio. Diseño original de la v1 (histórico — la liquidación automática que describe
se eliminó después, ver más abajo):
[`docs/superpowers/specs/2026-10-23-web-admin-liquidacion-design.md`](./superpowers/specs/2026-10-23-web-admin-liquidacion-design.md).

- **Stack**: React 19 + TypeScript + Vite, Tailwind CSS v4 (plugin oficial de Vite,
  `@theme` en CSS — no `tailwind.config.js`, esa es la API de v3), `react-router-dom`,
  Firebase JS SDK. Sin librería de componentes (Material/Bootstrap/etc.) a propósito:
  son las que hacen que este tipo de producto se vea siempre igual.
- **Sin capa Repository/Mock**: a diferencia de Android (pensado para convivir con un
  flavor sin red), acá no hay flavor mock — cada pantalla usa un hook (`useExpenses`,
  `useMyPayments`, `useBuildingResidents`, etc. en `web/src/hooks/`) que habla directo al
  SDK de Firebase contra el emulador o el proyecto real. Portar el patrón de Android
  sería ingeniería de más.
- **Los tres roles**: `useAuth()` (`web/src/auth/`) deja pasar a `ADMINISTRADOR`,
  `PROPIETARIO` e `INQUILINO` — sólo desloguea un perfil sin rol válido (el rol `ENCARGADO` existió
  hasta cierta versión con paridad total de permisos con `ADMINISTRADOR`, y se eliminó
  del sistema entero —web y Android— porque nunca hubo un permiso real que lo
  distinguiera). Qué pantallas ve cada uno lo decide el ruteo (`App.tsx`,
  `auth/RequireRole.tsx`, `auth/homeForRole.ts`), no el login. Los residentes tienen su
  propio set de pantallas con paridad de funciones con la app (Mis expensas y Votar sólo
  para el Propietario; Consejo para el propietario consejero; Muro, Tickets, Reservas, Proveedores, Protocolos, Rendición de cuentas, Mi perfil,
  Cumpleaños) — cada una construida leyendo el repositorio Kotlin equivalente y
  replicando su misma colección/forma de documento/ruta de Storage.
- **Unidades (panel Admin), sin alícuota**: la v1 activó `buildings/{id}/units`
  (alícuota) para prorratear expensas automáticamente desde `/liquidacion`; se eliminó
  del todo más adelante (v5 de `roadmap.md`) porque el Administrador prefería seguir
  tipeando el monto a mano, como ya hacía en Android. Hoy `UnidadesPage.tsx` no tiene
  ningún documento de unidad aparte: lista a los residentes ya registrados del
  edificio (`useBuildingResidents.ts`) y edita directo `users/{uid}.role`/`.councilMember`/
  `.floor`/`.letter`/`.expensesAmount`/`.coefficient` (`updateResident`, mismo archivo). "Mi perfil"
  (`PerfilPage.tsx`) deja que el propio residente edite su `floor`/`letter`; el monto
  sigue siendo sólo del Administrador.
- **Coordinación con Android**: la web escribe
  `users/{uid}.expensesAmount` — el mismo campo que ya lee
  `createMercadoPagoPreference`/`uploadReceipt` del lado Android (ver sección 5) y que
  ya podía tipear a mano `VecinosActivity`. Cero cambios en el modelo de pagos de
  Android ni en esa pantalla: las dos vías siempre escribieron el mismo campo, ahora
  las dos a mano.
- **`firestore.rules`**: no hizo falta ninguna regla nueva para `floor`/`letter` — la
  rama de autoedición de `users/{uid}` ya dejaba que cualquiera escriba sus propios
  campos salvo `role`/`expensesAmount`/`coefficient`/`councilMember`, y la rama de Administrador
  (`isAdmin() && belongsToBuilding(resource.data.buildingId)`) ya cubría editar
  cualquier campo de un vecino de su edificio. Eliminar `units`/`liquidaciones` fue
  sólo borrar sus dos bloques `match`.
- **Desarrollo sin proyecto de Firebase real**: Firebase Local Emulator Suite
  (Auth+Firestore+Storage) con un script de semilla
  (`web/scripts/seed-emulator.ts`, `firebase-admin`) — ver `web/README.md`. Requiere
  Java en el PATH para los emuladores (en esta máquina, ninguno de los `java` del PATH
  por defecto funciona; usar el JBR de Android Studio,
  `C:\Program Files\Android\Android Studio\jbr\bin`).
- **Tests**: a diferencia de Android, acá sí hay — varios módulos de cálculo puro en
  `web/src/lib/` (Vitest) y `web/tests/firestore-rules.test.ts`
  (`@firebase/rules-unit-testing` contra el emulador real, no sólo lectura del archivo
  de reglas; incluye las reglas nuevas de `floor`/`letter`).
