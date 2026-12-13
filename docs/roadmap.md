# Roadmap — Consorcio Transparente

> Estado de avance y próximos pasos. El detalle funcional de cada historia está en
> [`especificacion-funcional.md`](./especificacion-funcional.md); el cómo técnico en
> [`arquitectura.md`](./arquitectura.md). Actualizar esta tabla cada vez que una
> historia cambia de estado.

## Estado de las Historias de Usuario

| HU | Nombre | Estado | Pantalla |
|---|---|---|---|
| HU-01 | Auditoría Documental Obligatoria | ✅ Implementada | Facturas |
| HU-02 | Votaciones Vinculantes | ✅ Implementada (por unidad, doble mayoría — v11) | Votar |
| HU-03 | Pago de Expensas (sin alquiler desde la v11) | ✅ Implementada (transferencia + Mercado Pago, sólo el Propietario) | Más → Pagar expensas / Vecinos / Panel de cobros |
| HU-04 | Integración con pasarela de pago (Mercado Pago) | ✅ Implementada (HU-03 y HU-10 Escenario 3) | Más → Pagar / Tickets |
| HU-05 | Muro con moderación previa | ✅ Implementada | Muro |
| HU-06 | Reserva de Espacios Comunes | ✅ Implementada | Más → Reservas |
| HU-07 | Protocolos de emergencia | ✅ Implementada (guía propia, no PDFs oficiales) | Más → Protocolos de emergencia |
| HU-08 | Directorio de Proveedores | ✅ Implementada | Más → Directorio de proveedores |
| HU-09 | Configuración de Cobros y Vencimientos | ✅ Implementada | Más → Configuración del edificio |
| HU-10 | Gestión de Incidentes de Mantenimiento | ✅ Implementada (pago manual + Mercado Pago) | Más → Tickets |

## Segunda plataforma: web para Administradores (`web/`)

No es una HU numerada del TP original (esa numeración es sólo de la app Android) —
es la segunda plataforma que el planteo original mencionaba junto con Android, y que
había quedado explícitamente fuera de alcance hasta terminar las 10 HU.

| Alcance | Estado | Pantalla |
|---|---|---|
| v1 — Liquidación de expensas por alícuota | ⚠️ Implementada y luego eliminada (ver v5) | — |
| v2 — Paridad Encargado/Inquilino | ✅ Implementada | Encargado: mismo panel que Admin. Inquilino: `/facturas`, `/votar`, `/muro`, `/tickets`, `/reservas`, `/proveedores`, `/protocolos`, `/rendicion` |
| v3 — Rediseño "Bento Grid" + panel de gestión Admin | ✅ Implementada | Landing (`/`) y `/registro` públicos; `/votaciones`, `/muro` (moderación), `/tickets` (derivación), `/proveedores` (alta) para Admin |
| v4 — "Mi perfil" + "Cumpleaños" | ✅ Implementada | `/perfil` (foto, teléfono, fecha de nacimiento) y `/cumpleanos` (próximos cumpleaños de los vecinos) para los dos roles |
| v5 — Sacar la alícuota, Admin publica en el Muro, logo → inicio | ✅ Implementada | `/unidades` (piso/letra/monto por inquilino, sin alícuota), `/muro` (Admin), `/perfil` (piso/letra) |
| v6 — Muro: fix de borrado + auto-limpieza a 30 días | ✅ Implementada | `/muro` (web); `deleteOldPosts` en `functions/index.js` |
| v7 — Visor de comprobantes/fotos con zoom (lightbox) | ✅ Implementada | Las dos plataformas: `/muro`, `/tickets`, `/facturas` (web); Muro, Tickets, Cobros, Rendición de cuentas, Historial de pagos (Android) |
| v8 — Coeficiente de copropiedad en Unidades | ✅ Implementada | `/unidades` (columna nueva, sólo Admin), `/perfil` (lectura para el Inquilino) |
| v9 — Alquiler con actualización automática por IPC | ⚠️ Implementada y luego eliminada (ver v11) | `/facturas` (desglose por concepto, las dos plataformas), `/unidades` (historial + carga manual, sólo web) |
| v10 — Expensas dinámicas + imputación de reclamos | ✅ Implementada | `/gastos` (calcular y aplicar, sólo web); confirmar pago de un ticket (Android) |
| v11 — Correcciones del docente: dominio, legal, pruebas y fondo de reserva | ✅ Implementada | Las dos plataformas: roles Propietario/Inquilino + consejo (`/unidades`, Vecinos), voto por unidad con doble mayoría (`/votar`, `/votaciones`, `VoteDetailActivity`), fondo de reserva (`/gastos`, `/facturas`, Pagar), `/consejo`, `/terminos`, `/privacidad`, registro con aceptación |

Detalle completo de v1 (histórico, ver v5 para el reemplazo) en
[`docs/superpowers/specs/2026-10-23-web-admin-liquidacion-design.md`](./superpowers/specs/2026-10-23-web-admin-liquidacion-design.md)
y la sección 8 de [`arquitectura.md`](./arquitectura.md#8-web-web).
El pago de tickets por Mercado Pago (`/tickets`, el mismo callable
`createTicketMercadoPagoPreference` que ya usaba Android) se agregó después de la v2,
cerrando el único hueco que había quedado marcado como "deferido" en la revisión final
de esa feature. La v3 (rediseño visual "Bento Grid", igual criterio que la app Android)
agregó moderación de Muro y alta de proveedores desde la web — dejaban de ser "sólo
Android" — y un panel de seguimiento de votaciones (progreso, quién falta votar,
creación/edición/borrado) y una bandeja de reclamos de sólo lectura (a quién le
corresponde cada uno, elegido por el propio Inquilino al reportarlo — ver
`Ticket.routing`) que no existían en ningún cliente; en esa misma pasada se eliminó el
rol ENCARGADO de toda la app (web y Android), porque nunca tuvo un permiso real que lo
distinguiera de ADMINISTRADOR. La v4 agrega perfil con foto/teléfono/fecha de
nacimiento (`buildings/{id}/residentProfiles` como copia pública sin datos
financieros, ver `firestore.rules`) y la sección Cumpleaños, con un aviso push diario
(`sendBirthdayReminders` en `functions/index.js`) al tópico del edificio. Sigue
deliberadamente fuera de alcance: aprobar/rechazar comprobantes de pago desde la web
(sigue siendo sólo Android), exportar a PDF/Excel, y el flujo completo de
presupuesto/comprobante de un ticket (la derivación nueva decide quién se hace cargo,
no reemplaza ese flujo).

La v5 revirtió la v1: la liquidación automática por alícuota (`/liquidacion`,
`buildings/{id}/units`) se eliminó por completo — el Administrador vuelve a tipear el
monto de alquiler/expensas de cada inquilino a mano, ahora también desde la web
(`UnidadesPage.tsx`, escribe `users/{uid}.rentAmount`/`.expensesAmount` directo, igual
que `VecinosActivity` ya hacía en Android), cerrando de paso el hueco de "gestión de
alquiler desde la web" que quedaba fuera de alcance. `UnidadesPage.tsx` ya no muestra
unidades precreadas por el Administrador: lista a los inquilinos ya registrados del
edificio, con piso y letra (`floor`/`letter`, campos nuevos en `users/{uid}` — el
propio inquilino también los edita desde "Mi perfil") en vez de una unidad con
alícuota. "Quitar asignación"/"Quitar piso y letra" limpia esos campos; nunca borra la
cuenta. La misma pasada agregó, en `ModeracionMuroPage.tsx`, la posibilidad de que el
Administrador publique un aviso propio (mismo formulario que el Inquilino, compartido
vía `src/components/PublishPost.tsx` — Android ya lo permitía, sólo faltaba en la
web) y un logo clickeable que vuelve a `/` en todas las pantallas logueadas y públicas
de la web (`src/components/Layout.tsx` y las pantallas de login/registro/landing) —
deliberadamente sólo en la web, no en Android, que no tiene ningún toolbar persistente
hoy.

La v6 corrigió un bug real del Muro: la regla vieja de `posts/{postId}` combinaba
`update` y `delete` en una sola condición que comparaba contra `request.resource.data`
— inexistente en un `delete` — así que el propio autor nunca podía borrar su
publicación PENDIENTE (el cliente la sacaba de la vista de forma optimista y volvía a
aparecer cuando Firestore revertía el borrado rechazado). `firestore.rules` ahora separa
`allow update` de `allow delete`. La misma pasada agregó `deleteOldPosts` en
`functions/index.js`, un `onSchedule` diario (mismo patrón que `sendBirthdayReminders`)
que borra toda publicación de `buildings/{id}/posts` con más de 30 días desde
`createdAt`, sin importar su status — sólo Muro, no Tickets: un reclamo resuelto puede
estar imputado a una liquidación de expensas (ver backlog "Expensas dinámicas") y hay
que poder rastrearlo más allá de los 30 días.

La v7 agregó un visor a pantalla completa con zoom para todo comprobante o foto de la
plataforma, en las dos plataformas. En la web, `src/components/Lightbox.tsx` (zoom con
rueda/pellizco y paneo con arrastre, armado a mano con CSS transform — sin librería
nueva) se conectó en `MuroPage.tsx`, `ModeracionMuroPage.tsx`, `TicketsAdminPage.tsx` y
`FacturasPage.tsx` (este último antes abría el comprobante en una pestaña nueva). En
Android, `ui/common/ZoomableImageView.kt` (pinch-zoom y paneo con `Matrix`, mismo
criterio sin librería nueva — `PhotoView`, la más usada para esto, quedó con una
distribución confusa entre JitPack y Maven Central) y `ui/common/ImageLightbox.kt`
(`Context.showImageLightbox(url)`, un `Dialog` a pantalla completa) reemplazan el
`AlertDialog` con una `ImageView` fija que estaba duplicado igual en `CobrosActivity`,
`RendicionCuentasActivity` y `HistorialPagosActivity`, y agregan el tap para
verlas grandes en `TicketDetailActivity` y en el feed del Muro (`PostAdapter`/
`ModerationAdapter`), que antes no lo tenían.

La v8 agregó el coeficiente de copropiedad (`users/{uid}.coefficient`, en porcentaje —
ese mismo concepto es el que la v1/v5 conocían como "alícuota", con su nombre técnico
correcto) a Unidades: sólo lo edita el Administrador, el propio inquilino lo ve de sólo
lectura en "Mi perfil" si ya se lo cargaron. `firestore.rules` agrega la misma
protección que ya tenían `rentAmount`/`expensesAmount` en el self-update de
`users/{uid}` (el inquilino no puede cambiar su propio coeficiente), pero comparando con
`.get("coefficient", 0)` en vez del campo directo — ningún `users/{uid}` real tiene este
campo todavía, y compararlo sin default haría fallar cualquier otra edición propia del
inquilino (mismo tipo de bug de la v6, encontrado y evitado de entrada esta vez). Por
ahora el coeficiente no calcula nada: el Administrador sigue tipeando el monto de
expensas a mano, a la espera de la liquidación automática del backlog "Expensas
dinámicas".

La v11 (11/12/2026) aplica las correcciones del docente:

- **Dominio**: el consorcio no cobra alquiler (contrato privado entre propietario e
  inquilino), así que se eliminaron `users.rentAmount`, `buildings.chargesRent`/
  `rentDueDay`, `rentAdjustments` y las dos funciones de IPC de la v9. Roles
  `ADMINISTRADOR`, `PROPIETARIO` (paga las expensas, art. 2048 CCyC, y vota) e
  `INQUILINO` (ocupante: no paga al consorcio ni vota), más `councilMember` sobre el
  propietario (art. 2064). Toda cuenta nace `INQUILINO`; sólo el Administrador asigna
  Propietario. Voto por unidad con el coeficiente en cada respuesta y resultado por
  doble mayoría (art. 2060): `lib/votacion.ts`, `VoteResult.kt` y `tallyDoubleMajority`
  en `closeExpiredVotes`.
- **Fondo de reserva** (art. 2050): porcentaje sobre la parte prorrateada de cada
  expensa, aporte registrado al liquidar (`reserveFundMovements`, id = período), retiros
  con comprobante obligatorio en la regla, desglose por propietario en
  `expensasLiquidaciones`.
- **Legal** (Ley 25.326): términos y política de privacidad en `web/src/legal/`,
  servidos por la web y por la APK, aceptados al registrarse.
- **Pruebas en ejecución**: Cloud Functions en el emulador
  (`functions/test/emulator-integration.cjs`), APK flavor `emulator` contra el Emulator
  Suite (`docs/entregables/fuentes/pruebas/apk-emulador.py`) y DEF-03 (24 h para
  cancelar reservas) llevado a `firestore.rules`. El 12/12/2026 se volvieron a correr
  contra Firebase también los recorridos que sólo se habían hecho en `mock`; apareció y
  se corrigieron DEF-05 (el Panel de cobros listaba a los inquilinos como «Pendiente») y
  DEF-06 (Inicio mostraba «Dto. -» porque leía `unitId` en vez de `floor`/`letter`).
- **Mercado Pago**: circuito completo con webhook firmado contra un Mercado Pago simulado
  (`functions/test/mercadopago.cjs`, CF-23 a CF-30) y modo `--sandbox` para el pago de prueba.
- **Gasto individual de un reclamo de inquilino** (DEF-07): se imputaba al inquilino y no
  se le cobraba a nadie; `calcularExpensasLiquidacion` ahora se lo suma al propietario de la
  misma unidad y «Gastos del mes» avisa si la unidad no tiene propietario registrado.

Histórico — la v9 agregó la actualización automática del alquiler por IPC — sólo alquiler, las
expensas siguen siendo manuales hasta el backlog "Expensas dinámicas". Fuente de
datos: la API de Series de Tiempo de datos.gob.ar (serie `145.3_INGNACUAL_DICI_M_38`,
"IPC. Tasa de variación mensual. Nivel General. Nacional" — pública, sin API key,
redistribuida por el propio Estado), consultada por `applyMonthlyRentIpcIncrease`
(`onSchedule`, día 1 de cada mes) en `functions/index.js`. Deja un registro por
inquilino y mes en `buildings/{id}/rentAdjustments` (monto anterior, % aplicado, monto
nuevo), que es el "de dónde sale el monto" que ahora muestra Facturas — separado por
concepto (Alquiler/Expensas) en las dos plataformas, pero el pago sigue siendo uno
solo combinado, no dos pagos independientes (decisión explícita del usuario). Si la
API del INDEC no respondió ese mes, no se aplica nada automático y queda pendiente de
`applyManualRentIpcIncrease` (`onCall`, sólo Administrador, con su panel sólo en la web
— Unidades — igual criterio que otras pantallas de administración que quedaron sólo
ahí esta sesión). Ambas funciones comparten `applyRentIncreaseToBuilding`, que es
idempotente por período: una doble corrida del mismo mes no aplica el aumento dos
veces.

La v10 cerró el círculo de la v8 (coeficiente): expensas dejó de ser un monto manual
y pasa a calcularse — `expensa_unidad = gastos comunes a prorratear × coeficiente de
copropiedad + lo imputado individualmente`, fórmula explícita del usuario.
"Gastos comunes a prorratear" reutiliza directamente lo que ya existía (HU-01,
`GastosPage.tsx`/`lib/rendicion.ts`): la suma de los gastos `VERIFICADO` del período —
no se inventó una colección nueva de "ítems". `lib/expensasLiquidacion.ts` (función
pura, con tests) hace el cálculo y bloquea con un aviso explícito si falta el
coeficiente de algún inquilino con unidad asignada (piso o letra cargado); el botón
"Calcular y aplicar" de `GastosPage.tsx` lo escribe en `users/{uid}.expensesAmount` —
mismo campo y misma regla que ya usaba la carga manual de Unidades, que sigue
disponible para corregir un caso puntual a mano. Un gasto puede imputarse a un
inquilino puntual (`Expense.imputedToUid`) desde el propio formulario de "Agregar
gasto" (web) o, backlog "imputación de reclamos", desde Android: al confirmar el pago
manual de un ticket (`TicketDetailActivity`, sólo si lo confirma el Administrador — el
respaldo del propio inquilino pagando con su plata no genera gasto, ver comentario de
`markPaid` en `TicketRepository.kt`), un diálogo nuevo pregunta si es un gasto general
del edificio o individual de la unidad de quien reportó el ticket (lo paga su propietario). Esto también corrigió un hueco
real: un ticket pagado nunca había entrado en "gastos comunes" ni general ni individual
— ahora cualquier ticket que el Admin marca pagado (general o individual) crea el
`Expense` correspondiente, con la categoría del ticket mapeada a `ExpenseCategory`.
Deliberadamente sólo en Android: el flujo completo de presupuesto/comprobante de un
ticket (HU-10) no existe en la web (`TicketsAdminPage.tsx` sigue siendo de sólo
lectura); y deliberadamente sólo en la web: el panel de "Calcular expensas" — mismo
criterio que el historial de IPC de la v9, sin pantalla equivalente en
`VecinosActivity`.

## Próximos pasos (orden sugerido)

Las 10 Historias de Usuario del TP ya están implementadas (incluida la mejora que
había quedado pendiente, Mercado Pago para reparaciones), y también la v1 y v2 de la
segunda plataforma (web: liquidación de expensas, y paridad Encargado/Inquilino con la
app). No queda ningún ítem priorizado — lo que sigue es el backlog de abajo y lo que
el usuario deje para el final (canal WhatsApp/PWA, una integración de IA gratuita).

✅ **Rendición de cuentas descargable** (backlog, ítem 1) resuelta: pantalla nueva
`RendicionCuentasActivity`, de solo lectura para los dos roles, con desglose por
categoría de los gastos `VERIFICADO` del período (mes a mes, igual que `/liquidacion`
en la web), detalle por gasto al tocar una categoría (con vista del comprobante, mismo
patrón que `CobrosActivity`), y un aviso aparte cuando hay gastos `BLOQUEADO` que por
eso no entran en el total. Accesible desde "Más" y desde un link nuevo en "Pagar
expensas". Exporta a PDF con `android.graphics.pdf.PdfDocument` nativo (sin librería
nueva) y lo comparte vía `FileProvider` + `Intent.ACTION_SEND` — nuevo `<provider>` en
el Manifest. De paso, la categoría de un gasto pasó de texto libre a un menú fijo en
`AddExpenseActivity` (mismas 8 categorías que ya usa la web), para que el desglose
agrupe bien. Ver
`docs/superpowers/specs/2026-10-24-rendicion-cuentas-design.md` y
`docs/superpowers/plans/2026-10-24-rendicion-cuentas.md`. Probado a mano en el
emulador (mock): desglose, aviso de bloqueados, mes vacío, expandir/colapsar
categoría, ver comprobante, y descargar el PDF (inspeccionado el archivo generado)
para un mes con gastos y para uno vacío.

✅ **Estado de cuenta por unidad** (backlog, ítem 6) resuelta, por inquilino en vez de
por unidad funcional (Android no modela la unidad como entidad propia, a diferencia de
`buildings/{id}/units` en la web): pantalla única `HistorialPagosActivity`,
parametrizada por `uid`, con los últimos 12 meses — los períodos sin `Payment` se
muestran como "Sin pago registrado" en gris neutro (no rojo, para no insinuar
morosidad sin confirmar), y "Ver comprobante" queda disponible aun para pagos ya
resueltos (Pagado/Rechazado). Reemplaza el diálogo viejo de historial en "Pagar"
(ahora muestra el propio historial del inquilino) y agrega un link "Ver historial" en
cada fila del Panel de cobros (cualquier vecino, para Administrador) — sin
cambios en `PaymentRepository`, `firestore.rules` ni `storage.rules`, que ya
alcanzaban. Ver `docs/superpowers/specs/2026-10-26-historial-pagos-design.md` y
`docs/superpowers/plans/2026-10-26-historial-pagos.md`. Probado a mano en el emulador
(mock): historial propio desde "Pagar" con un mes pagado (comprobante), uno rechazado
(motivo) y meses sin pago intercalados; y el mismo historial desde el Panel de cobros
para un vecino, con el link sin interferir en el flujo de aprobar/rechazar.

✅ **HU-04 — Mercado Pago para reparaciones (HU-10 Escenario 3)** resuelta:
`createTicketMercadoPagoPreference` (callable nueva) genera la preferencia para quien
reportó el ticket; `mercadoPagoWebhook` (ya existía para HU-03) ahora rutea por el
prefijo de `external_reference` entre `resolveRentPayment` y la `resolveTicketPayment`
nueva. A diferencia del flujo de alquiler/expensas, acá no hace falta escribir ningún
estado especulativo al generar la preferencia (el ticket ya existe en `A_COBRAR`), así
que cerrar el checkout sin pagar y reintentar es seguro sin la lógica de transacción
que hizo falta para HU-03. El Administrador sigue con el pago manual de siempre
(`markPaid`) — no se le agregó el botón de Mercado Pago, sólo al inquilino que
reportó el ticket. Probado a mano en el emulador (mock): el Administrador confirma la
compra (pasa a A_COBRAR), no ve el botón de Mercado Pago; el inquilino que reportó sí
lo ve, lo usa, y el ticket pasa a "Resuelto" mostrando "Pagado por Mercado Pago." Las
Cloud Functions, como en HU-04 original, sólo se validaron con `node --check` +
`require` local — sin proyecto de Firebase real ni credenciales de Mercado Pago en
este entorno. Ver `docs/superpowers/plans/2026-10-22-mercado-pago-tickets.md`.

✅ **HU-07 — Protocolos de emergencia** resuelta: `ProtocolosActivity` (listado) +
`ProtocolDetailActivity` (pasos), con contenido fijo en `EmergencyProtocols.kt`
(incendio, sismo, corte de luz, inundación) más teléfonos de emergencia nacionales
(Bomberos, SAME, Policía, Defensa Civil). **No son los PDFs oficiales** de Defensa
Civil GCBA/SAME que pedía originalmente la historia — no hay forma de descargarlos y
verificarlos desde este entorno, y el contenido de un protocolo de emergencia no es
algo para inventar. Decisión tomada con el usuario: en su lugar, una guía general
redactada a partir de lineamientos de seguridad reconocidos, con el disclaimer
explícito en la pantalla de que no reemplaza las instrucciones oficiales. Sin
Repository/Firestore porque es contenido 100% estático, bundleado con la app (funciona
sin conexión por definición, no por caché). Probado a mano en el emulador (mock):
listado, detalle de un protocolo, volver.

✅ **Pantalla de alta/invitación de vecinos** resuelta: en Registrarse hay un campo
"Código del edificio" opcional (el id del edificio, sin un código corto propio), y
`BuildingConfigActivity` se lo muestra al Administrador con un botón de copiar para
pasárselo a cada vecino. `AuthRepository.register` valida que el código corresponda a
un edificio existente (y si no, deja al usuario sin edificio asignado, igual que
antes). La pantalla "Vecinos" de HU-03 sigue siendo sólo para asignar montos, no para
el alta en sí.

✅ **Notificaciones de tickets** resuelta: `functions/index.js` suma
`onTicketCreated` (avisa a `building_{buildingId}_staff`, tópico sólo para
Administrador) y `onTicketStatusChanged` (avisa a `user_{uid}`, tópico
personal del inquilino que reportó el ticket) cuando cambia `status`. La app se
suscribe a ambos tópicos (además del general `building_{buildingId}`) en
`MainActivity.onResume`, según el rol del usuario, y se desuscribe en el logout de
`MasFragment`. Sin un proyecto de Firebase real no hay forma de desplegar ni probar
estas dos funciones nuevas — sólo se validó que `index.js` tiene sintaxis válida y que
sus imports resuelven (`node --check` + `require` local).

✅ **Suscripción a tópicos FCM** (`building_{buildingId}`) resuelta: `MainActivity`
suscribe al tópico del edificio del usuario en cada `onResume` (así cubre también el
caso de recién crear el edificio), pide el permiso `POST_NOTIFICATIONS` en tiempo de
ejecución (API 33+), y `MasFragment` desuscribe antes del logout. El flavor mock usa un
`MockNotificationRepository` sin operación — no hay forma de probar la llegada real de
la notificación sin un proyecto de Firebase real.

✅ **HU-08 — Directorio de Proveedores** resuelta: pantalla de listado (`ProveedoresActivity`),
ficha con promedio de estrellas y reseñas (`ProviderDetailActivity`) y alta/edición
(`AddEditProviderActivity`, sólo Administrador). El promedio se calcula en el momento a
partir de las reseñas (`ProviderDetailViewModel`), no se denormaliza en
`Provider.averageRating`/`ratingCount` — ver el comentario de `ProviderRepository` por
qué. Probado a mano en el emulador (mock): alta, edición, borrado, y dejar una reseña
como Admin e Inquilino.

✅ **HU-04 — Mercado Pago (sólo HU-03)** resuelta: `createMercadoPagoPreference`
(callable) calcula el monto server-side y genera la preferencia de Checkout Pro;
`mercadoPagoWebhook` (HTTP pública, primera del proyecto) consulta el pago a la API de
Mercado Pago y lo marca `PAGADO` sin intervención del Administrador (la firma se valida
con el validador del SDK `mercadopago` y queda en el log, pero no es requisito desde que
el panel de Mercado Pago dejó de mostrar la clave secreta — ver `docs/arquitectura.md`).
Probado de punta a punta en producción el 12/12/2026: pago de prueba aprobado en el
checkout real, aviso de Mercado Pago recibido y expensas en `PAGADO`. El cliente abre la URL de checkout en una Custom Tab
(`androidx.browser`), sin SDK nativo de pagos. El flavor mock marca el pago `PAGADO`
al instante (sin red) para poder demostrar el flujo sin cuenta real. Sin un proyecto de
Firebase real ni credenciales de Mercado Pago en este entorno, las dos Cloud Functions
nuevas sólo se validaron con `node --check` + `require` local — el webhook en sí
(firma inválida, `external_reference` desconocida) se verificó leyendo el código, no
en runtime. Ver `docs/superpowers/plans/2026-10-21-mercado-pago.md` para el detalle.

## Backlog / ideas a más largo plazo

Ver la sección "Sugerencias para versiones futuras" en
[`especificacion-funcional.md`](./especificacion-funcional.md#6-sugerencias-para-versiones-futuras)
para el detalle de cada una (rendición de cuentas descargable, fondo de reserva —ya
implementado en la v11—, libro de actas digital, prorrateo por alícuota, estado de cuenta por unidad, etc.).

Más allá de eso, y ya fuera del alcance del MVP Android:

- **Web app** para Administradores (mencionada en el planteo original del TP como
  segunda plataforma, junto con Android).
- **iOS** — explícitamente pospuesto hasta después de validar el MVP Android.
- Tests automatizados (hoy el proyecto no tiene tests de UI ni de `Repository`; el
  `androidTest`/`test` del template de Android Studio sigue vacío).
