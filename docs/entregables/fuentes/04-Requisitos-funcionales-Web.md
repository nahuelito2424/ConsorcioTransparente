---
titulo: Requisitos funcionales — Web
subtitulo: Qué debe hacer la aplicación web de Consorcio Transparente, módulo por módulo, con el actor, el estado de cada requisito y su criterio de aceptación, tomados del código.
---

## 1. Alcance y método

Este documento enumera los requisitos funcionales de la **aplicación web** (`web/`), publicada en `consorcio-transparente.web.app`. Cada requisito se derivó del código de la rama `feature/correcciones-profe` (11/12/2026, con las correcciones del docente): las pantallas de `web/src/pages`, el ruteo de `web/src/App.tsx`, los hooks de `web/src/hooks`, los cálculos de `web/src/lib` y las reglas de `firestore.rules`. La especificación funcional (`docs/especificacion-funcional.md`) se usó para confirmar la intención y numerar las historias de usuario; ante una diferencia, prevalece el código.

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
| Propietario | `role = "PROPIETARIO"`. Titular de una unidad funcional: paga las expensas (art. 2048 CCyC) y vota por su unidad. Lo asigna el Administrador. | «Mis expensas», «Votar», «Muro», «Reclamar un problema», «Reservar espacios», «Proveedores», «Cumpleaños», «Protocolos de emergencia», «Rendición de cuentas» y, si integra el consejo, «Consejo de propietarios» |
| Consejo de propietarios | Propietario con `councilMember = true` (art. 2064 CCyC). | Lo mismo que el Propietario, más «Consejo de propietarios» |
| Inquilino | `role = "INQUILINO"`. Ocupante de la unidad; rol por defecto de toda cuenta nueva. No paga expensas al consorcio ni vota. | «Muro», «Reclamar un problema», «Reservar espacios», «Proveedores», «Cumpleaños», «Protocolos de emergencia», «Rendición de cuentas» |
| Administrador | `role = "ADMINISTRADOR"` del edificio (`buildings.adminUid`). | «Inicio», «Unidades», «Gastos», «Votaciones», «Muro», «Reclamos», «Proveedores», «Cumpleaños», «Rendición de cuentas» |

Todos los roles tienen además «Mi perfil» y «Cerrar sesión» al pie del menú, y una campanita con la cantidad de novedades sin ver.

### 2.2 Mapa de rutas

| Ruta | Visitante | Propietario | Inquilino | Administrador |
|---|---|---|---|---|
| `/` | Landing pública | Redirige a `/facturas` | Redirige a `/muro` | Inicio (panel con indicadores) |
| `/login`, `/registro`, `/terminos`, `/privacidad` | Sí | — | — | — |
| `/facturas`, `/votar` | — | Sí | — | — |
| `/consejo` | — | Sí (sólo consejeros ven los datos) | — | — |
| `/reservas`, `/protocolos` | — | Sí | Sí | — |
| `/unidades`, `/gastos`, `/votaciones` | — | — | — | Sí |
| `/muro` | — | Muro (publicar y leer) | Muro (publicar y leer) | Moderación + publicar |
| `/tickets` | — | Reclamar un problema | Reclamar un problema | Bandeja de reclamos |
| `/proveedores` | — | Directorio con reseñas | Directorio con reseñas | Alta, edición y borrado |
| `/rendicion`, `/perfil`, `/cumpleanos` | — | Sí | Sí | Sí |
| Cualquier otra | Redirige a `/` | Redirige a `/` | Redirige a `/` | Redirige a `/` |

Fuente: web/src/App.tsx · web/src/components/Layout.tsx · web/src/auth/RequireRole.tsx

## 3. Acceso y cuenta

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-01 | El sistema debe mostrar una landing pública con la propuesta del producto y una tarjeta por función. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Media | En `/` sin sesión se ve «La gestión de tu consorcio, transparente y sin planillas sueltas», los botones «Soy inquilino nuevo» y «Ya tengo cuenta» y las 8 tarjetas de funciones. |
| RFW-02 | El sistema debe permitir crear una cuenta con nombre, correo, contraseña y código de edificio opcional, previa aceptación de los términos y la política de privacidad. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/registro`, con datos válidos y la casilla tildada se muestra «Cuenta creada» y la cuenta queda en el edificio del código. |
| RFW-03 | El sistema debe validar que el código de edificio corresponda a un edificio existente y avisarlo. | Visitante | <span class="b ok">IMPLEMENTADO</span> | Alta | Con un código inexistente la cuenta queda sin edificio y se muestra «Cuenta creada, sin edificio»: «Tu cuenta se creó, pero no encontramos un edificio con ese código. Pedile el código correcto a tu Administrador para que te asigne.» (E2E-01; defecto DEF-01 corregido). |
| RFW-04 | El sistema debe crear toda cuenta nueva con rol Inquilino. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | El documento `users/{uid}` se crea con `role = "INQUILINO"`; la regla impide auto-asignarse Administrador salvo al crear un edificio. |
| RFW-05 | El sistema debe permitir ingresar con correo y contraseña a los tres roles. | Todos | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/login`, con credenciales válidas el Propietario llega a `/facturas`, el Inquilino a `/muro` y el Administrador a `/`. |
| RFW-06 | El sistema debe impedir el acceso a pantallas de otro rol. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | `RequireRole` redirige si el rol no está permitido para la ruta. |
| RFW-07 | El sistema debe avisar cuando el usuario todavía no tiene edificio asignado. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | Se muestra «Tu usuario todavía no está asignado a un edificio.» |
| RFW-08 | El sistema debe permitir cerrar sesión desde el menú. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «Cerrar sesión» vuelve a la landing. |
| RFW-09 | El sistema debe permitir editar el perfil: foto, nombre, teléfono, fecha de nacimiento, piso y letra. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | En `/perfil`, «Guardar perfil» muestra «Perfil guardado.» y actualiza `users/{uid}` y `residentProfiles/{uid}`. |
| RFW-10 | El sistema debe mostrar el coeficiente de copropiedad al residente sin permitirle editarlo. | Propietario, Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En «Mi perfil» se lee «Coeficiente de copropiedad: X % — lo carga el Administrador, no se puede editar acá.» |
| RFW-11 | El sistema debe mostrar una campanita con la cantidad de novedades sin ver por categoría. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Baja | Administrador: Muro, Reclamos y Cumpleaños; Inquilino: Cumpleaños. Entrar a la sección la marca como vista (`notificationsSeenAt`). |
| RFW-12 | El sistema debe exigir verificación de correo o segundo factor al Administrador. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Media | Sugerido en la especificación (sección 6, ítem 8); no hay código. |

Fuente: pages/LandingPage.tsx · auth/LoginPage.tsx · auth/RegisterPage.tsx · auth/RequireRole.tsx · pages/PerfilPage.tsx · hooks/useNotifications.ts

## 4. Panel del Administrador: Inicio y Unidades

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-13 | El sistema debe mostrar indicadores del mes: expensas cobradas (%), propietarios morosos, gastos verificados del mes y tickets a cobrar. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/` se ven las cuatro tarjetas; la morosidad cuenta sólo a quien tiene expensas asignadas. |
| RFW-14 | El sistema debe listar el estado de pago de cada propietario del período, con filtro. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Tabla «Estado de pagos — AAAA-MM» con Unidad, Propietario y Estado (Pagado, A verificar, Rechazado, Pendiente) y filtro por estado. |
| RFW-15 | El sistema debe listar a los residentes registrados con rol, piso, letra, expensas y coeficiente editables. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/unidades` cada fila guarda en `users/{uid}`; las expensas sólo se editan para propietarios. |
| RFW-16 | El sistema debe permitir quitar la asignación de piso y letra sin borrar la cuenta. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Quitar asignación» pide confirmación («Sí, quitar») y limpia los campos. |
| RFW-17 | El sistema debe impedir que un residente modifique su propio rol, monto, coeficiente o marca de consejo. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | La regla de `users/{uid}` rechaza el cambio (probado en los tests de reglas, ver «Casos de prueba»). |
| RFW-18 | El sistema debe permitir al Administrador asignar el rol Propietario o Inquilino y marcar a los integrantes del consejo de propietarios. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/unidades`, selector de rol y casilla «Consejo» por residente. Toda cuenta nace Inquilino: el Administrador verifica la titularidad antes de hacerla Propietario. |
| RFW-19 | El sistema debe mostrar al consejo de propietarios, de sólo lectura, la recaudación del período y el saldo del fondo de reserva (art. 2064 CCyC). | Consejo de propietarios | <span class="b ok">IMPLEMENTADO</span> | Media | En `/consejo`: «Cobrado (verificado)», «Pagos a verificar», «Gastos verificados del mes», «Saldo del fondo de reserva» y la tabla de pagos. Un propietario que no es consejero ve un aviso. Verificado por E2E-18. |

Fuente: pages/InicioPage.tsx · pages/UnidadesPage.tsx · hooks/useBuildingResidents.ts · hooks/useRentAdjustments.ts

## 5. Gastos y expensas (HU-01)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-20 | El sistema debe permitir cargar un gasto con descripción, categoría, proveedor (opcional), monto y comprobante. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «+ Agregar gasto» en `/gastos`; sin descripción o monto válido: «Revisá la descripción y el monto.» |
| RFW-21 | El sistema debe guardar como «Bloqueado» todo gasto sin comprobante y como «Verificado» sólo el que lo tiene. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | Sin imagen el gasto queda `BLOQUEADO` («sin comprobante queda BLOQUEADO»); la regla rechaza un `VERIFICADO` sin `receiptUrl`. |
| RFW-22 | El sistema debe permitir editar o borrar un gasto y agregarle el comprobante después. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «Editar» y «Borrar» por fila; al agregar el comprobante el estado pasa a «Verificado». |
| RFW-23 | El sistema debe permitir imputar un gasto a un propietario puntual. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «¿Es un gasto individual?»: no se prorratea y se suma completo a la liquidación de esa unidad. Si el reclamo lo hizo un inquilino, lo paga el propietario de su unidad; si no hay propietario registrado, la pantalla lo avisa. |
| RFW-24 | El sistema debe calcular las expensas de cada propietario como gastos comunes verificados × coeficiente + lo imputado + el aporte al fondo de reserva, y aplicarlas. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Panel «Calcular expensas de AAAA-MM» con vista previa y «Calcular y aplicar a N propietario(s)», que escribe `expensesAmount` y el desglose en `expensasLiquidaciones`. |
| RFW-25 | El sistema debe excluir del cálculo los gastos bloqueados. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | «Sólo los gastos VERIFICADO (con comprobante) entran en la liquidación de expensas.» (probado en los tests de `expensasLiquidacion`, ver «Casos de prueba»). |
| RFW-26 | El sistema debe gestionar el fondo de reserva del consorcio (art. 2050 CCyC). | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | En `/gastos`: porcentaje del fondo, aporte automático al liquidar, retiros con comprobante obligatorio (no pueden superar el saldo) y movimientos con saldo. La regla exige comprobante en todo retiro. |

Fuente: pages/GastosPage.tsx · hooks/useExpenses.ts · lib/expensasLiquidacion.ts · firestore.rules (expenses)

## 6. Pagos del Inquilino (HU-03, HU-04)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-27 | El sistema debe mostrar las expensas del período con el aporte al fondo de reserva que incluyen. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/facturas` («Mis expensas»): monto, «Incluye $X (Y %) de aporte al fondo de reserva del edificio» y «Total del período». |
| RFW-28 | El sistema debe permitir pagar las expensas del período con Mercado Pago. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Alta | «Pagar con Mercado Pago» llama a `createMercadoPagoPreference` y abre el checkout; al aprobarse, el webhook deja el pago en «Pagado». Probado en el emulador (CF-01 a CF-08), con la API simulada (CF-23 a CF-30) y en producción con credenciales de prueba (PROD-01 a PROD-03 de «Casos de prueba»). |
| RFW-29 | El sistema debe permitir pagar por transferencia subiendo el comprobante. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Alta | «O subí tu comprobante de transferencia»; el pago queda «A verificar» por el monto exacto del perfil. |
| RFW-30 | El sistema debe permitir reenviar un comprobante rechazado y mostrar el motivo. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Con el pago `RECHAZADO` se muestra el motivo y vuelve a habilitarse el envío. |
| RFW-31 | El sistema debe mostrar el historial de pagos de períodos anteriores. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | Tabla «Historial» con Período, Monto y Estado; «Ver comprobante subido» abre el visor con zoom. |
| RFW-32 | El sistema debe avisar cuando el propietario no tiene expensas asignadas. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Media | Aviso de que no hay monto cargado, con indicación de consultar a la administración. |
| RFW-33 | El sistema debe permitir al Administrador aprobar o rechazar comprobantes de transferencia desde la web. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Alta | Fuera de alcance de la web por decisión explícita (roadmap); se hace desde el Panel de cobros de Android. |

Fuente: pages/inquilino/FacturasPage.tsx · hooks/useMyPayments.ts · hooks/useRentAdjustments.ts · firestore.rules (payments)

## 7. Votaciones (HU-02)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-34 | El sistema debe permitir crear una votación con tema, descripción, dos o más opciones y fecha de cierre. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | «+ Nueva votación»; sin tema: «Poné un tema para la votación.»; con menos de 2 opciones la regla la rechaza. |
| RFW-35 | El sistema debe permitir editar y borrar una votación. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Editar», «Borrar» (con «Sí, borrar»). |
| RFW-36 | El sistema debe mostrar el avance de participación y quién falta votar. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | Barra «N de M votaron» con porcentaje y lista «Falta votar (N)»; si votaron todos: «Todos los vecinos con unidad asignada ya votaron.» |
| RFW-37 | El sistema debe permitir votar sólo al propietario, una vez por unidad y por convocatoria. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/votar`; la regla exige rol Propietario con coeficiente y rechaza un segundo voto. El Inquilino no ve «Votar» (E2E-16). |
| RFW-38 | El sistema debe mostrar los resultados al votar o al cerrarse la votación. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Después de votar, o con la votación «Cerrada», se ven las barras con cantidad y porcentaje por opción. |
| RFW-39 | El sistema debe cerrar automáticamente las votaciones vencidas, guardar el resultado y notificar. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Media | `closeExpiredVotes` cada 15 minutos guarda unidades, coeficientes y opción aprobada; ejecutada en el emulador (CF-14 a CF-16, CF-20). |
| RFW-40 | El sistema debe computar el resultado por unidad funcional con doble mayoría de unidades y coeficientes (art. 2060 CCyC). | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | Cada voto guarda el coeficiente de la unidad; se aprueba con más de la mitad de las unidades y de los coeficientes del edificio (`lib/votacion.ts`, 7 tests). |

Fuente: pages/VotacionesPage.tsx · pages/inquilino/VotarPage.tsx · hooks/useVotes.ts · functions/index.js

## 8. Muro (HU-05)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-41 | El sistema debe permitir publicar un aviso con título, mensaje e imagen opcional. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «Publicar un aviso»: «Tu publicación se va a ver en el muro apenas se apruebe.» |
| RFW-42 | El sistema debe mostrar en el muro sólo las publicaciones aprobadas. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | «Avisos del edificio. Toda publicación pasa primero por la aprobación del Administrador.» |
| RFW-43 | El sistema debe permitir al autor editar o borrar su publicación mientras esté pendiente. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «Editar»/«Borrar» sólo en sus publicaciones `PENDIENTE`; la regla impide editarla aprobada o auto-aprobarse. |
| RFW-44 | El sistema debe permitir al Administrador aprobar o rechazar publicaciones y borrar cualquiera. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/muro`: «Pendientes de revisión (N)» con «Aprobar»/«Rechazar» y la sección «Ya revisadas». |
| RFW-45 | El sistema debe borrar las publicaciones con más de 30 días. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Baja | `deleteOldPosts` diario; ejecutada en el emulador (CF-17). |
| RFW-46 | El sistema debe mostrar las imágenes en un visor con zoom. | Todos | <span class="b ok">IMPLEMENTADO</span> | Baja | Tocar la imagen abre el `Lightbox` (rueda, pellizco y arrastre). |

Fuente: pages/inquilino/MuroPage.tsx · pages/ModeracionMuroPage.tsx · components/PublishPost.tsx · components/Lightbox.tsx

## 9. Reclamos de mantenimiento (HU-10)

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-47 | El sistema debe permitir reportar un problema con categoría, descripción y foto opcional. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | «Reportar un problema» en `/tickets`; si falla: «No se pudo reportar el problema. Probá de nuevo.» |
| RFW-48 | El sistema debe permitir al Inquilino derivar el reclamo a un proveedor del directorio o a Administración. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «¿Quién lo resuelve?»: proveedor filtrado por categoría o «Lo ve Administración»; sin elegir: «Elegí un proveedor de la lista, o dejalo para Administración.» |
| RFW-49 | El sistema debe mostrar al Inquilino sus reclamos con estado, presupuesto y derivación. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | Cada tarjeta muestra Reportado / En presupuesto / A cobrar / Resuelto y el presupuesto. |
| RFW-50 | El sistema debe permitir pagar un reclamo «A cobrar» con Mercado Pago o con comprobante de transferencia. | Inquilino | <span class="b par">PARCIAL</span> | Alta | «Pagar con Mercado Pago» o «O subí el comprobante de una transferencia manual»; resuelto muestra «Pagado por Mercado Pago.» Usa el mismo webhook que las expensas, probado en producción; el pago de un reclamo se probó con la API simulada (CF-30), no en producción. |
| RFW-51 | El sistema debe mostrar al Administrador una bandeja de reclamos con su derivación. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/tickets`: «Le corresponde a Administración.», «Le corresponde a {proveedor}» o «Sin derivar todavía.» |
| RFW-52 | El sistema debe permitir al Administrador presupuestar y adjuntar comprobantes de un reclamo desde la web. | Administrador | <span class="b no">NO IMPLEMENTADO</span> | Media | La bandeja web es de sólo lectura; el ciclo completo se hace en Android. |

Fuente: pages/inquilino/TicketsPage.tsx · pages/TicketsAdminPage.tsx · hooks/useTickets.ts

## 10. Reservas, proveedores, protocolos y comunidad

| ID | Requisito | Actor | Estado | Prioridad | Criterio de aceptación |
|---|---|---|---|---|---|
| RFW-53 | El sistema debe mostrar las franjas libres y ocupadas por espacio y fecha. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/reservas`: Espacio, Fecha (desde hoy) y las franjas 09:00-13:00, 13:00-17:00, 17:00-21:00 y 21:00-01:00 con «Libre» u ocupada. |
| RFW-54 | El sistema debe impedir reservar una franja ya tomada. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Alta | «Ese horario ya está reservado, o no se pudo guardar. Probá con otro.» (id compuesto en Firestore). |
| RFW-55 | El sistema debe listar y permitir cancelar las propias reservas futuras. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | «Mis próximas reservas» con «Cancelar»; vacío: «No tenés reservas próximas.» |
| RFW-56 | El sistema debe exigir 24 horas de anticipación para cancelar una reserva. | Sistema | <span class="b ok">IMPLEMENTADO</span> | Baja | La regla de `reservations` lo exige al autor; la web muestra «Sólo podés cancelar con al menos 24 horas de anticipación.» (E2E-17; antes DEF-03). |
| RFW-57 | El sistema debe mostrar el directorio de proveedores con promedio de estrellas y reseñas. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En `/proveedores` cada ficha muestra rubro, teléfono, reseñas; «Contá tu experiencia con este proveedor» agrega una. |
| RFW-58 | El sistema debe permitir al Administrador dar de alta, editar y borrar proveedores. | Administrador | <span class="b ok">IMPLEMENTADO</span> | Media | «+ Agregar proveedor»; sin nombre o teléfono: «Completá al menos el nombre y el teléfono.»; borrar con «Sí, borrar». |
| RFW-59 | El sistema debe mostrar protocolos de emergencia y teléfonos útiles. | Inquilino | <span class="b ok">IMPLEMENTADO</span> | Media | En `/protocolos`: aviso de que no reemplaza a Defensa Civil, «Teléfonos de emergencia» (Bomberos 100, SAME 107, Policía 911, Defensa Civil 103) y guías de Incendio, Sismo, Corte de luz e Inundación. |
| RFW-60 | El sistema debe mostrar la rendición de cuentas mensual por categoría, con descarga. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Alta | En `/rendicion`: «Total gastado», desglose por categoría con proveedor, aviso de gastos pendientes de comprobante y «Descargar / Imprimir». |
| RFW-61 | El sistema debe mostrar los próximos cumpleaños de los vecinos sin revelar el año. | Inquilino, Administrador | <span class="b ok">IMPLEMENTADO</span> | Baja | En `/cumpleanos`: secciones «Hoy» y «Próximos» con día y mes. |
| RFW-62 | El sistema debe publicar los términos y condiciones y la política de privacidad, y exigir su aceptación al registrarse (Ley 25.326). | Visitante | <span class="b ok">IMPLEMENTADO</span> | Alta | Páginas públicas `/terminos` y `/privacidad`; sin tildar la casilla no se crea la cuenta (E2E-15); se guarda versión y fecha aceptadas. |

Fuente: pages/inquilino/ReservasPage.tsx · ProveedoresPage.tsx · ProveedoresAdminPage.tsx · ProtocolosPage.tsx · RendicionPage.tsx · CumpleanosPage.tsx · lib/emergencyProtocols.ts

## 11. Reglas de negocio

| ID | Regla | Dónde se hace cumplir |
|---|---|---|
| RN-01 | Un gasto sólo puede ser «Verificado» si tiene comprobante. | `firestore.rules` (expenses) + `GastosPage.tsx` |
| RN-02 | Vota sólo el propietario, una vez por unidad y por votación, con el coeficiente de su perfil; no puede cambiar su voto. | `firestore.rules` (responses/{uid}) |
| RN-03 | Una votación necesita al menos dos opciones. | `firestore.rules` (votes) |
| RN-04 | Toda publicación nace pendiente y sólo el Administrador la aprueba. | `firestore.rules` (posts) |
| RN-05 | No puede haber dos reservas en el mismo espacio, fecha y franja. | Id `{espacio}_{fecha}_{franja}` |
| RN-06 | Sólo el propietario paga; el pago por transferencia debe ser exactamente las expensas del perfil y uno por período. | `firestore.rules` (payments) |
| RN-07 | Expensas = (gastos comunes verificados del período × coeficiente + gastos imputados) × (1 + % del fondo de reserva). | `lib/expensasLiquidacion.ts` |
| RN-08 | Una opción se aprueba con más de la mitad de las unidades y de los coeficientes del edificio (doble mayoría, art. 2060 CCyC). | `lib/votacion.ts`, `VoteResult.kt`, `closeExpiredVotes` |
| RN-09 | Ningún usuario ve datos de otro edificio. | `belongsToBuilding` en `firestore.rules` |
| RN-10 | Ningún residente puede cambiar su rol, montos, coeficiente ni marca de consejo; toda cuenta nueva nace Inquilino. | `firestore.rules` (users) |
| RN-11 | Todo retiro del fondo de reserva lleva comprobante. | `firestore.rules` (reserveFundMovements) |
| RN-12 | Una reserva sólo la cancela su autor con al menos 24 h de anticipación (el Administrador, siempre). | `firestore.rules` (reservations) |

## 12. Requisitos no funcionales

| ID | Requisito | Cómo se cumple |
|---|---|---|
| RNFW-01 | Seguridad: la autorización no depende del cliente. | Reglas de Firestore y Storage; 55 tests de reglas contra el emulador. |
| RNFW-02 | Diseño adaptable a celular, tableta y escritorio. | Menú lateral que se colapsa en un botón «Abrir menú» en pantallas chicas; tablas con desplazamiento horizontal propio. |
| RNFW-03 | Accesibilidad. | Contraste AA, foco visible, `<label>` asociados, navegación por teclado en los selects (patrón combobox ARIA). |
| RNFW-04 | Rendimiento de carga. | División de código: cada página se carga de forma perezosa (`lazy`) y el código de terceros va en un archivo aparte. |
| RNFW-05 | Tiempo real. | Los hooks usan `onSnapshot`: un cambio de otro usuario aparece sin recargar. |
| RNFW-06 | Mantenibilidad. | Componentes compartidos («Bento Grid»), cálculos puros en `lib/` con 46 tests unitarios. |
| RNFW-07 | Privacidad (Ley 25.326). | Términos y política de privacidad aceptados al registrarse; perfiles públicos sin datos financieros; los pagos con tarjeta los procesa Mercado Pago (documento «Marco legal»). |
| RNFW-08 | Idioma. | Toda la interfaz en español rioplatense; montos en pesos con formato `es-AR`. |

## 13. Resumen por módulo

| Módulo | Requisitos | Implementados | Parciales | No implementados |
|---|---|---|---|---|
| Acceso y cuenta | 13 | 12 | 0 | 1 |
| Inicio, Unidades y Consejo | 7 | 7 | 0 | 0 |
| Gastos, expensas y fondo de reserva | 7 | 7 | 0 | 0 |
| Pagos | 7 | 6 | 0 | 1 |
| Votaciones | 7 | 7 | 0 | 0 |
| Muro | 6 | 6 | 0 | 0 |
| Reclamos | 6 | 4 | 1 | 1 |
| Reservas, proveedores, protocolos y comunidad | 9 | 9 | 0 | 0 |
| **Total** | **62** | **58** | **1** | **3** |

## 14. Observaciones

1. **Versión 1.1 (corrección del docente).** El consorcio ya no cobra alquiler: se eliminaron los requisitos de alquiler e IPC (RFW-18 y RFW-19 pasan a roles y consejo), las expensas las paga el Propietario y la votación es por unidad con doble mayoría (RFW-40, antes no implementado). El fondo de reserva (RFW-26) y el margen de 24 h de reservas (RFW-56, DEF-03) quedaron implementados.
2. El pago de expensas con Mercado Pago (RFW-28) se probó en producción el 12 y 13/12/2026 con credenciales de prueba: checkout real, pago aprobado y expensas en «Pagado» (documento «Casos de prueba», sección 5.6). El único requisito **parcial** es el pago de un reclamo con Mercado Pago (RFW-50): usa el mismo webhook, pero se probó contra la API simulada y no en producción.
3. Hay asimetrías deliberadas con Android: la web no aprueba comprobantes ni gestiona el ciclo completo de tickets; a cambio, sólo la web tiene el cálculo de expensas, el fondo de reserva, el panel del consejo y la derivación de reclamos.
4. La landing todavía menciona «encargados», rol eliminado.
