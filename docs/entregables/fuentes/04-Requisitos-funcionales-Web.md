---
titulo: Requisitos funcionales — Web
subtitulo: Qué debe hacer la aplicación web de Consorcio Transparente, módulo por módulo, con el actor, el estado de cada requisito y su criterio de aceptación, tomados del código.
---

## 1. Alcance y método

Este documento enumera los requisitos funcionales de la **aplicación web** (`web/`), publicada en `consorcio-transparente.web.app`. Cada requisito se derivó del código del commit `3491656`: las pantallas de `web/src/pages`, el ruteo de `web/src/App.tsx`, los hooks de `web/src/hooks`, los cálculos de `web/src/lib` y las reglas de `firestore.rules`. La especificación funcional (`docs/especificacion-funcional.md`) se usó para confirmar la intención y numerar las historias de usuario; ante una diferencia, prevalece el código.

Cada requisito indica su identificador (`RFW-NN`), la descripción en la forma «El sistema debe…», el actor, el estado y el criterio de aceptación. Los textos entre comillas angulares («») son los rótulos exactos de la interfaz.

### Estados posibles

| Estado | Significado |
|---|---|
| <span class="b ok">IMPLEMENTADO</span> | El código lo resuelve y está conectado a Firebase. |
| <span class="b par">PARCIAL</span> | El código existe pero depende de configuración externa (por ejemplo, credenciales de Mercado Pago y plan Blaze) o cubre sólo una parte de la historia. |
| <span class="b no">NO IMPLEMENTADO</span> | La historia o la especificación lo pide y la web no lo resuelve (puede existir en Android). |

Prioridad: se usa la escala **Alta / Media / Baja** según el impacto en la propuesta de valor (transparencia de fondos y participación). Alta = sin ese requisito el producto no cumple su objetivo; Media = mejora fuerte de la experiencia; Baja = conveniencia.

Fuente: web/src/** · firestore.rules · docs/especificacion-funcional.md · docs/roadmap.md

## 2. Actores, rutas y estados

### 2.1 Actores

| Actor | Definición en el código | Menú lateral |
|---|---|---|
| Visitante | Sin sesión. Ve la landing, ingresa o se registra. | «Iniciar sesión», «Crear cuenta» |
| Inquilino | `role = "INQUILINO"`. Rol por defecto de toda cuenta nueva. | «Mis facturas», «Votar», «Muro», «Reclamar un problema», «Reservar espacios», «Proveedores», «Cumpleaños», «Protocolos de emergencia», «Rendición de cuentas» |
| Administrador | `role = "ADMINISTRADOR"` del edificio (`buildings.adminUid`). | «Inicio», «Unidades», «Gastos», «Votaciones», «Muro», «Reclamos», «Proveedores», «Cumpleaños», «Rendición de cuentas» |

Los dos roles tienen además «Mi perfil» y «Cerrar sesión» al pie del menú, y una campanita con la cantidad de novedades sin ver.

### 2.2 Mapa de rutas

| Ruta | Visitante | Inquilino | Administrador |
|---|---|---|---|
| `/` | Landing pública | Redirige a `/facturas` | Inicio (panel con indicadores) |
| `/login`, `/registro` | Sí | — | — |
| `/facturas`, `/votar`, `/reservas`, `/protocolos` | — | Sí | — |
| `/unidades`, `/gastos`, `/votaciones` | — | — | Sí |
| `/muro` | — | Muro (publicar y leer) | Moderación + publicar |
| `/tickets` | — | Reclamar un problema | Bandeja de reclamos |
| `/proveedores` | — | Directorio con reseñas | Alta, edición y borrado |
| `/rendicion`, `/perfil`, `/cumpleanos` | — | Sí | Sí |
| Cualquier otra | Redirige a `/` | Redirige a `/` | Redirige a `/` |

Fuente: web/src/App.tsx · web/src/components/Layout.tsx · web/src/auth/RequireRole.tsx

## 3. Acceso y cuenta

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-01 | El sistema debe mostrar una landing pública con la propuesta del producto y una tarjeta por función. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Media | En `/` sin sesión se ve «La gestión de tu consorcio, transparente y sin planillas sueltas», los botones «Soy inquilino nuevo» y «Ya tengo cuenta» y las 8 tarjetas de funciones. |
| RFW-02 | El sistema debe permitir crear una cuenta de Inquilino con nombre, correo, contraseña y código de edificio opcional. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/registro`, con datos válidos se muestra «Cuenta creada» y «Entrar» lleva a «Mis facturas» (E2E-03). Campos obligatorios y contraseña de 6 caracteres como mínimo: el navegador bloquea el envío (E2E-02) y la app tiene además el mensaje «Completá tu nombre, correo y una contraseña de al menos 6 caracteres.» |
| RFW-03 | El sistema debe validar que el código de edificio corresponda a un edificio existente y avisarlo. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Alta | Con un código inexistente la cuenta queda sin edificio y se muestra «Cuenta creada, sin edificio»: «Tu cuenta se creó, pero no encontramos un edificio con ese código. Pedile el código correcto a tu Administrador para que te asigne.» (E2E-01; defecto DEF-01 corregido). |
| RFW-04 | El sistema debe crear toda cuenta nueva con rol Inquilino. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | El documento `users/{uid}` se crea con `role = "INQUILINO"`; la regla impide auto-asignarse Administrador salvo al crear un edificio. |
| RFW-05 | El sistema debe permitir ingresar con correo y contraseña a los dos roles. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/login` («Ingresá con tu cuenta de Administrador o Inquilino»), con credenciales válidas el Inquilino llega a `/facturas` y el Administrador a `/`. |
| RFW-06 | El sistema debe impedir el acceso a pantallas de otro rol. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | `RequireRole` redirige si el rol no está permitido para la ruta. |
| RFW-07 | El sistema debe avisar cuando el usuario todavía no tiene edificio asignado. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | Se muestra «Tu usuario todavía no está asignado a un edificio.» |
| RFW-08 | El sistema debe permitir cerrar sesión desde el menú. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «Cerrar sesión» vuelve a la landing. |
| RFW-09 | El sistema debe permitir editar el perfil: foto, nombre, teléfono, fecha de nacimiento, piso y letra. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | En `/perfil`, «Guardar perfil» muestra «Perfil guardado.» y actualiza `users/{uid}` y `residentProfiles/{uid}`. |
| RFW-10 | El sistema debe mostrar el coeficiente de copropiedad al Inquilino sin permitirle editarlo. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En «Mi perfil» se lee «Coeficiente de copropiedad: X % — lo carga el Administrador, no se puede editar acá.» |
| RFW-11 | El sistema debe mostrar una campanita con la cantidad de novedades sin ver por categoría. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Baja | Administrador: Muro, Reclamos y Cumpleaños; Inquilino: Cumpleaños. Entrar a la sección la marca como vista (`notificationsSeenAt`). |
| RFW-12 | El sistema debe exigir verificación de correo o segundo factor al Administrador. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Media | Sugerido en la especificación (sección 6, ítem 8); no hay código. |

Fuente: pages/LandingPage.tsx · auth/LoginPage.tsx · auth/RegisterPage.tsx · auth/RequireRole.tsx · pages/PerfilPage.tsx · hooks/useNotifications.ts

## 4. Panel del Administrador: Inicio y Unidades

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-13 | El sistema debe mostrar indicadores del mes: expensas cobradas (%), inquilinos morosos, gastos verificados del mes y tickets a cobrar. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/` se ven las cuatro tarjetas «Expensas cobradas este mes», «Inquilinos morosos», «Gastos verificados del mes» y «Tickets a cobrar». |
| RFW-14 | El sistema debe listar el estado de pago de cada inquilino del período, con filtro. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Tabla «Estado de pagos — AAAA-MM» con Unidad, Inquilino y Estado (Pagado, A verificar, Rechazado, Pendiente) y filtro por estado. |
| RFW-15 | El sistema debe listar a los inquilinos registrados con piso, letra, alquiler, expensas y coeficiente editables. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/unidades` cada fila guarda en `users/{uid}`; las columnas de alquiler o expensas aparecen sólo si el edificio cobra ese concepto. |
| RFW-16 | El sistema debe permitir quitar la asignación de piso y letra sin borrar la cuenta. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Quitar asignación» pide confirmación («Sí, quitar») y limpia los campos. |
| RFW-17 | El sistema debe impedir que un Inquilino modifique su propio monto o coeficiente. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | La regla de `users/{uid}` rechaza el cambio (probado en los tests de reglas, ver «Casos de prueba»). |
| RFW-18 | El sistema debe mostrar el historial de ajustes de alquiler por IPC. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | Panel «Alquiler — historial de IPC» con Período, Inquilino, Antes, % IPC, Ahora y Vía (INDEC o manual). |
| RFW-19 | El sistema debe permitir cargar el % de IPC a mano cuando la API del INDEC no respondió. | Administrador | <span class="b par">PARCIAL</span> | Media | «% de IPC de este mes (carga manual)» llama a `applyManualRentIpcIncrease`. Requiere Cloud Functions desplegadas (plan Blaze). |

Fuente: pages/InicioPage.tsx · pages/UnidadesPage.tsx · hooks/useBuildingResidents.ts · hooks/useRentAdjustments.ts

## 5. Gastos y expensas (HU-01)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-20 | El sistema debe permitir cargar un gasto con descripción, categoría, proveedor (opcional), monto y comprobante. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «+ Agregar gasto» en `/gastos`; sin descripción o monto válido: «Revisá la descripción y el monto.» |
| RFW-21 | El sistema debe guardar como «Bloqueado» todo gasto sin comprobante y como «Verificado» sólo el que lo tiene. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | Sin imagen el gasto queda `BLOQUEADO` («sin comprobante queda BLOQUEADO»); la regla rechaza un `VERIFICADO` sin `receiptUrl`. |
| RFW-22 | El sistema debe permitir editar o borrar un gasto y agregarle el comprobante después. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «Editar» y «Borrar» por fila; al agregar el comprobante el estado pasa a «Verificado». |
| RFW-23 | El sistema debe permitir imputar un gasto a un inquilino puntual. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «¿Es un gasto individual de un inquilino?»: no se prorratea, se suma completo sólo a su liquidación (`imputedToUid`). |
| RFW-24 | El sistema debe calcular las expensas de cada inquilino como gastos comunes verificados × coeficiente + lo imputado, y aplicarlas. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Panel «Calcular expensas de AAAA-MM» con vista previa y «Calcular y aplicar a N inquilino(s)», que escribe `expensesAmount`. Si falta el coeficiente de un inquilino con unidad, se bloquea con aviso. |
| RFW-25 | El sistema debe excluir del cálculo los gastos bloqueados. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | «Sólo los gastos VERIFICADO (con comprobante) entran en la liquidación de expensas.» (probado en los tests de `expensasLiquidacion`, ver «Casos de prueba»). |
| RFW-26 | El sistema debe gestionar el fondo de reserva del consorcio (art. 2050 CCyC). | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Media | Diseño en `docs/superpowers/specs/2026-11-30-fondo-de-reserva-design.md`, sin código. |

Fuente: pages/GastosPage.tsx · hooks/useExpenses.ts · lib/expensasLiquidacion.ts · firestore.rules (expenses)

## 6. Pagos del Inquilino (HU-03, HU-04)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-27 | El sistema debe mostrar el alquiler y las expensas del período por separado, con su origen. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/facturas`: «Alquiler» con el desglose del IPC (o «Monto base — todavía sin actualización por IPC este mes.») y «Expensas» («Monto cargado por el Administrador.»), más «Total del período». |
| RFW-28 | El sistema debe permitir pagar el total del período con Mercado Pago. | Inquilino | <span class="b par">PARCIAL</span> | Alta | «Pagar con Mercado Pago» abre el checkout; si falla: «No se pudo iniciar el pago con Mercado Pago. Probá de nuevo en un rato.» Requiere funciones desplegadas y credenciales. |
| RFW-29 | El sistema debe permitir pagar por transferencia subiendo el comprobante. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | «O subí el comprobante de una transferencia manual» + «Enviar comprobante» crea el pago `A_VERIFICAR` por el total exacto. |
| RFW-30 | El sistema debe permitir reenviar un comprobante rechazado y mostrar el motivo. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Con el pago `RECHAZADO` se muestra el motivo y vuelve a habilitarse el envío. |
| RFW-31 | El sistema debe mostrar el historial de pagos de períodos anteriores. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | Tabla «Historial» con Período, Monto y Estado; «Ver comprobante subido» abre el visor con zoom. |
| RFW-32 | El sistema debe avisar cuando el inquilino no tiene montos asignados. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «No tenés un monto de alquiler/expensas cargado todavía — consultá con tu administración.» |
| RFW-33 | El sistema debe permitir al Administrador aprobar o rechazar comprobantes de transferencia desde la web. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Alta | Fuera de alcance de la web por decisión explícita (roadmap); se hace desde el Panel de cobros de Android. |

Fuente: pages/inquilino/FacturasPage.tsx · hooks/useMyPayments.ts · hooks/useRentAdjustments.ts · firestore.rules (payments)

## 7. Votaciones (HU-02)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-34 | El sistema debe permitir crear una votación con tema, descripción, dos o más opciones y fecha de cierre. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «+ Nueva votación»; sin tema: «Poné un tema para la votación.»; con menos de 2 opciones la regla la rechaza. |
| RFW-35 | El sistema debe permitir editar y borrar una votación. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Editar», «Borrar» (con «Sí, borrar»). |
| RFW-36 | El sistema debe mostrar el avance de participación y quién falta votar. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Barra «N de M votaron» con porcentaje y lista «Falta votar (N)»; si votaron todos: «Todos los vecinos con unidad asignada ya votaron.» |
| RFW-37 | El sistema debe permitir votar una sola vez por convocatoria. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/votar`, «Un voto por convocatoria — no se puede cambiar una vez emitido.»; la regla rechaza un segundo voto. |
| RFW-38 | El sistema debe mostrar los resultados al votar o al cerrarse la votación. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Después de votar, o con la votación «Cerrada», se ven las barras con cantidad y porcentaje por opción. |
| RFW-39 | El sistema debe cerrar automáticamente las votaciones vencidas y notificar. | Sistema | <span class="b par">PARCIAL</span> | Media | `closeExpiredVotes` corre cada 15 minutos. Requiere funciones desplegadas; la web ya muestra «Cerrada» comparando la fecha. |
| RFW-40 | El sistema debe ponderar el voto por coeficiente de copropiedad. | Sistema | <span class="b no">NO IMPLEMENTADO</span> | Baja | Un voto vale uno; el coeficiente no se usa en votaciones. |

Fuente: pages/VotacionesPage.tsx · pages/inquilino/VotarPage.tsx · hooks/useVotes.ts · functions/index.js

## 8. Muro (HU-05)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-41 | El sistema debe permitir publicar un aviso con título, mensaje e imagen opcional. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Publicar un aviso»: «Tu publicación se va a ver en el muro apenas se apruebe.» |
| RFW-42 | El sistema debe mostrar en el muro sólo las publicaciones aprobadas. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | «Avisos del edificio. Toda publicación pasa primero por la aprobación del Administrador.» |
| RFW-43 | El sistema debe permitir al autor editar o borrar su publicación mientras esté pendiente. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «Editar»/«Borrar» sólo en sus publicaciones `PENDIENTE`; la regla impide editarla aprobada o auto-aprobarse. |
| RFW-44 | El sistema debe permitir al Administrador aprobar o rechazar publicaciones y borrar cualquiera. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/muro`: «Pendientes de revisión (N)» con «Aprobar»/«Rechazar» y la sección «Ya revisadas». |
| RFW-45 | El sistema debe borrar las publicaciones con más de 30 días. | Sistema | <span class="b par">PARCIAL</span> | Baja | `deleteOldPosts` diario; requiere funciones desplegadas. |
| RFW-46 | El sistema debe mostrar las imágenes en un visor con zoom. | Todos | <span class="b ok">IMPLEMENTADO</span> | Baja | Tocar la imagen abre el `Lightbox` (rueda, pellizco y arrastre). |

Fuente: pages/inquilino/MuroPage.tsx · pages/ModeracionMuroPage.tsx · components/PublishPost.tsx · components/Lightbox.tsx

## 9. Reclamos de mantenimiento (HU-10)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-47 | El sistema debe permitir reportar un problema con categoría, descripción y foto opcional. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | «Reportar un problema» en `/tickets`; si falla: «No se pudo reportar el problema. Probá de nuevo.» |
| RFW-48 | El sistema debe permitir al Inquilino derivar el reclamo a un proveedor del directorio o a Administración. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «¿Quién lo resuelve?»: proveedor filtrado por categoría o «Lo ve Administración»; sin elegir: «Elegí un proveedor de la lista, o dejalo para Administración.» |
| RFW-49 | El sistema debe mostrar al Inquilino sus reclamos con estado, presupuesto y derivación. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Cada tarjeta muestra Reportado / En presupuesto / A cobrar / Resuelto y el presupuesto. |
| RFW-50 | El sistema debe permitir pagar un reclamo «A cobrar» con Mercado Pago o con comprobante de transferencia. | Inquilino | <span class="b par">PARCIAL</span> | Alta | «Pagar con Mercado Pago» o «O subí el comprobante de una transferencia manual»; resuelto muestra «Pagado por Mercado Pago.» Mercado Pago requiere configuración. |
| RFW-51 | El sistema debe mostrar al Administrador una bandeja de reclamos con su derivación. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/tickets`: «Le corresponde a Administración.», «Le corresponde a {proveedor}» o «Sin derivar todavía.» |
| RFW-52 | El sistema debe permitir al Administrador presupuestar y adjuntar comprobantes de un reclamo desde la web. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Media | La bandeja web es de sólo lectura; el ciclo completo se hace en Android. |

Fuente: pages/inquilino/TicketsPage.tsx · pages/TicketsAdminPage.tsx · hooks/useTickets.ts

## 10. Reservas, proveedores, protocolos y comunidad

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-53 | El sistema debe mostrar las franjas libres y ocupadas por espacio y fecha. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/reservas`: Espacio, Fecha (desde hoy) y las franjas 09:00-13:00, 13:00-17:00, 17:00-21:00 y 21:00-01:00 con «Libre» u ocupada. |
| RFW-54 | El sistema debe impedir reservar una franja ya tomada. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | «Ese horario ya está reservado, o no se pudo guardar. Probá con otro.» (id compuesto en Firestore). |
| RFW-55 | El sistema debe listar y permitir cancelar las propias reservas futuras. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «Mis próximas reservas» con «Cancelar»; vacío: «No tenés reservas próximas.» |
| RFW-56 | El sistema debe exigir 24 horas de anticipación para cancelar una reserva. | Sistema | <span class="b no">NO IMPLEMENTADO</span> | Baja | La web permite cancelar en cualquier momento; el margen existe sólo en Android y no está en las reglas. |
| RFW-57 | El sistema debe mostrar el directorio de proveedores con promedio de estrellas y reseñas. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En `/proveedores` cada ficha muestra rubro, teléfono, reseñas; «Contá tu experiencia con este proveedor» agrega una. |
| RFW-58 | El sistema debe permitir al Administrador dar de alta, editar y borrar proveedores. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «+ Agregar proveedor»; sin nombre o teléfono: «Completá al menos el nombre y el teléfono.»; borrar con «Sí, borrar». |
| RFW-59 | El sistema debe mostrar protocolos de emergencia y teléfonos útiles. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En `/protocolos`: aviso de que no reemplaza a Defensa Civil, «Teléfonos de emergencia» (Bomberos 100, SAME 107, Policía 911, Defensa Civil 103) y guías de Incendio, Sismo, Corte de luz e Inundación. |
| RFW-60 | El sistema debe mostrar la rendición de cuentas mensual por categoría, con descarga. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/rendicion`: «Total gastado», desglose por categoría con proveedor, aviso de gastos pendientes de comprobante y «Descargar / Imprimir». |
| RFW-61 | El sistema debe mostrar los próximos cumpleaños de los vecinos sin revelar el año. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Baja | En `/cumpleanos`: secciones «Hoy» y «Próximos» con día y mes. |

Fuente: pages/inquilino/ReservasPage.tsx · ProveedoresPage.tsx · ProveedoresAdminPage.tsx · ProtocolosPage.tsx · RendicionPage.tsx · CumpleanosPage.tsx · lib/emergencyProtocols.ts

## 11. Reglas de negocio

| ID | Regla | Dónde se hace cumplir |
|---|---|---|
| RN-01 | Un gasto sólo puede ser «Verificado» si tiene comprobante. | `firestore.rules` (expenses) + `GastosPage.tsx` |
| RN-02 | Un usuario vota una sola vez por votación y no puede cambiar su voto. | `firestore.rules` (responses/{uid}) |
| RN-03 | Una votación necesita al menos dos opciones. | `firestore.rules` (votes) |
| RN-04 | Toda publicación nace pendiente y sólo el Administrador la aprueba. | `firestore.rules` (posts) |
| RN-05 | No puede haber dos reservas en el mismo espacio, fecha y franja. | Id `{espacio}_{fecha}_{franja}` |
| RN-06 | El pago por transferencia debe ser exactamente alquiler + expensas del perfil y uno por período. | `firestore.rules` (payments) |
| RN-07 | Expensas = gastos comunes verificados del período × coeficiente + gastos imputados. | `lib/expensasLiquidacion.ts` |
| RN-08 | El alquiler se actualiza el día 1 de cada mes por el IPC del INDEC; nunca dos veces el mismo período. | `functions/index.js` |
| RN-09 | Ningún usuario ve datos de otro edificio. | `belongsToBuilding` en `firestore.rules` |
| RN-10 | El Inquilino no puede cambiar su rol, montos ni coeficiente. | `firestore.rules` (users) |

## 12. Requisitos no funcionales

| ID | Requisito | Cómo se cumple |
|---|---|---|
| RNFW-01 | Seguridad: la autorización no depende del cliente. | Reglas de Firestore y Storage; 37 tests de reglas contra el emulador. |
| RNFW-02 | Diseño adaptable a celular, tableta y escritorio. | Menú lateral que se colapsa en un botón «Abrir menú» en pantallas chicas; tablas con desplazamiento horizontal propio. |
| RNFW-03 | Accesibilidad. | Contraste AA, foco visible, `<label>` asociados, navegación por teclado en los selects (patrón combobox ARIA). |
| RNFW-04 | Rendimiento de carga. | División de código: cada página se carga de forma perezosa (`lazy`) y el código de terceros va en un archivo aparte. |
| RNFW-05 | Tiempo real. | Los hooks usan `onSnapshot`: un cambio de otro usuario aparece sin recargar. |
| RNFW-06 | Mantenibilidad. | Componentes compartidos («Bento Grid»), cálculos puros en `lib/` con 28 tests unitarios. |
| RNFW-07 | Privacidad (Ley 25.326). | Perfiles públicos sin datos financieros; los pagos con tarjeta los procesa Mercado Pago. |
| RNFW-08 | Idioma. | Toda la interfaz en español rioplatense; montos en pesos con formato `es-AR`. |

## 13. Resumen por módulo

| Módulo | Requisitos | Implementados | Parciales | No implementados |
|---|---|---|---|---|
| Acceso y cuenta | 12 | 11 | 0 | 1 |
| Inicio y Unidades | 7 | 6 | 1 | 0 |
| Gastos y expensas | 7 | 6 | 0 | 1 |
| Pagos | 7 | 5 | 1 | 1 |
| Votaciones | 7 | 5 | 1 | 1 |
| Muro | 6 | 5 | 1 | 0 |
| Reclamos | 6 | 4 | 1 | 1 |
| Reservas, proveedores, protocolos y comunidad | 9 | 8 | 0 | 1 |
| **Total** | **61** | **50** | **5** | **6** |

## 14. Observaciones

1. Los cinco requisitos **parciales** dependen de las Cloud Functions desplegadas en el plan Blaze y, para Mercado Pago, de credenciales reales; el código está completo. RFW-03 estuvo parcial por un defecto de la pantalla de registro (DEF-01) que encontraron las pruebas de punta a punta y que ya se corrigió.
2. Hay asimetrías deliberadas con Android: la web no aprueba comprobantes ni gestiona el ciclo completo de tickets; a cambio, sólo la web tiene Unidades, el cálculo de expensas, el historial de IPC y la derivación de reclamos.
3. El margen de 24 horas para cancelar reservas (HU-06) sólo existe en la interfaz de Android; conviene llevarlo a `firestore.rules`.
4. La landing todavía menciona «encargados», rol eliminado.
