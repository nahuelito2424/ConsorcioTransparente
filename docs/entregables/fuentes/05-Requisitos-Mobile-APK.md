---
titulo: Requisitos funcionales — Mobile (APK)
subtitulo: Especificación de la aplicación Android de Consorcio Transparente: alcance frente a la web, plataforma, mapa de pantallas, requisitos por función, generación e instalación del APK.
---

## 1. Objeto, fuentes y convenciones

Este documento especifica la aplicación móvil de Consorcio Transparente para Android, ubicada en `app/` del repositorio. Cada requisito se derivó del código fuente de la rama `feature/correcciones-profe` (11/12/2026, con las correcciones del docente); no se describe ninguna pantalla, permiso ni función que no exista en ese código. Las capturas se tomaron del APK de demostración (`app-mock-debug.apk`) corriendo en un emulador Android 16 (API 36).

### 1.1 Fuentes consultadas

| Fuente | Qué aporta |
|---|---|
| `app/src/main/java/com/consorciotransparente/app/ui/**` | Pantallas, ViewModels y reglas de interfaz por rol. |
| `app/src/main/java/.../data/**` | Modelos, repositorios Firebase y Mock. |
| `app/src/main/AndroidManifest.xml` | Activities, permisos y `FileProvider`. |
| `app/src/main/res/values/strings.xml` | Textos exactos de la interfaz. |
| `app/build.gradle.kts`, `gradle/libs.versions.toml` | Versiones, SDK y *product flavors*. |
| `functions/index.js` | Lógica de servidor que la app invoca o de la que recibe avisos. |
| `firestore.rules`, `storage.rules` | Invariantes que protegen cada escritura de la app. |
| `docs/especificacion-funcional.md`, `docs/roadmap.md` | Historias de usuario HU-01 a HU-10 y su estado. |

### 1.2 Estados de un requisito

| Estado | Significado |
|---|---|
| <span class="b ok">IMPLEMENTADO</span> | El código existe, está conectado a Firebase y funciona en los dos flavors. |
| <span class="b par">PARCIAL</span> | El código existe, pero su funcionamiento de punta a punta depende de configuración que el repositorio no contiene (Cloud Functions desplegadas en plan Blaze, credenciales de Mercado Pago) o tiene un defecto conocido. La fila indica qué falta. |
| <span class="b no">NO IMPLEMENTADO</span> | La historia o la especificación lo pide y la app no lo resuelve. |

Fuente: app/** · docs/especificacion-funcional.md · docs/roadmap.md

## 2. Alcance de la aplicación frente a la web

La app Android fue la **primera plataforma** del proyecto y cubre las diez historias de usuario para los tres roles (Administrador, Propietario e Inquilino). La web llegó después con paridad de funciones para los residentes y un panel de gestión ampliado para el Administrador. Las dos comparten el mismo proyecto de Firebase, así que lo que se hace en una se ve en la otra.

### 2.1 Funciones que sólo están en la app

| Función | Pantalla | Motivo |
|---|---|---|
| Aprobar o rechazar comprobantes de transferencia | Más → Panel de cobros | Decisión del proyecto: la web no aprueba pagos. |
| Ciclo completo de un ticket (presupuesto, comprobante de compra, pago manual) | Más → Tickets → detalle | La bandeja web es de sólo lectura. |
| Elegir si el pago de un ticket es gasto general o individual | Detalle del ticket | Backlog «Expensas dinámicas». |
| Alta del edificio y configuración de cobros y vencimientos (HU-09) | Más → Configuración del edificio | La web no tiene esta pantalla. |
| Exportar la rendición de cuentas a PDF y compartirla | Más → Rendición de cuentas | PDF nativo con `PdfDocument`. |
| Notificaciones push | Sistema | FCM sólo está integrado en Android. |
| Modo simple (letra grande) | Más → Modo simple | Accesibilidad para personas mayores. |
| Datos en memoria sin conexión a Firebase | Flavor `mock` | Demostraciones. |

### 2.2 Funciones que sólo están en la web

| Función | Comportamiento en la app |
|---|---|
| Unidades: piso, letra y coeficiente de copropiedad | La app asigna el rol (propietario o inquilino) y el monto de expensas (Más → Vecinos). |
| Calcular expensas por coeficiente | El monto calculado en la web se ve en la app, pero no se calcula desde ella. |
| Fondo de reserva (porcentaje, retiros, movimientos) y panel del consejo | La app muestra en Pagar cuánto de la expensa va al fondo. |
| Derivar un reclamo a un proveedor | La app reporta sin derivación. |
| Panel de seguimiento de votaciones (quién falta votar) | La app muestra el total de votos emitidos. |

Fuente: docs/roadmap.md (v2 a v10) · CLAUDE.md (sección Web)

## 3. Plataforma y requisitos técnicos

| Parámetro | Valor |
|---|---|
| Paquete (`applicationId`) | `com.consorciotransparente.app` |
| Versión | `versionName 0.1.0`, `versionCode 1` |
| Android mínimo | API 24 (Android 7.0) |
| Android objetivo | API 36 (`compileSdk` y `targetSdk`) |
| Lenguaje | Kotlin 2.0.21, Java 11 de bytecode |
| Interfaz | Views + ViewBinding, Material Components 1.12, Navigation Component 2.8.5 |
| Arquitectura | MVVM: Activity/Fragment → ViewModel (`LiveData<Resource<T>>`) → Repositorio |
| Backend | Firebase BoM 33.7.0: Auth, Firestore, Storage, Messaging, Functions |
| Imágenes | Glide 4.16 |
| Pagos | Custom Tabs (`androidx.browser` 1.8.0) para abrir Mercado Pago |
| Permisos | `INTERNET`, `POST_NOTIFICATIONS` (se pide en tiempo de ejecución en Android 13+) |
| Flavors | `prod` (Firebase real) y `mock` (datos en memoria, `USE_MOCK_DATA = true`) |
| Tamaño del APK de demostración | 14,1 MB |

Fuente: app/build.gradle.kts · gradle/libs.versions.toml · AndroidManifest.xml

## 4. Mapa de pantallas

```mermaid
flowchart LR
    L["LoginActivity"] --> R["RegisterActivity"]
    L --> M["MainActivity<br/>menú inferior"]
    M --> D["Inicio<br/>DashboardFragment"]
    M --> F["Facturas<br/>FacturasFragment"]
    M --> V["Votar<br/>VotacionesFragment"]
    M --> MU["Muro<br/>MuroFragment"]
    M --> MA["Más<br/>MasFragment"]
    F --> AE["AddExpenseActivity"]
    V --> VD["VoteDetailActivity"]
    V --> CV["CreateVoteActivity<br/>(Admin)"]
    MU --> CP["CreatePostActivity"]
    MU --> MO["ModerationActivity<br/>(Admin)"]
    MA --> BC["BuildingConfigActivity<br/>(Admin o sin edificio)"]
    MA --> VE["VecinosActivity (Admin)"]
    MA --> CO["CobrosActivity (Admin)"]
    MA --> TK["TicketsActivity"]
    MA --> RS["ReservasActivity"]
    MA --> PA["PagarActivity"]
    MA --> PR["ProveedoresActivity"]
    MA --> PT["ProtocolosActivity"]
    MA --> RC["RendicionCuentasActivity"]
    MA --> PF["ProfileActivity"]
    MA --> CU["CumpleanosActivity"]
    TK --> CT["CreateTicketActivity"]
    TK --> TD["TicketDetailActivity"]
    PA --> HP["HistorialPagosActivity"]
    CO --> HP
    PR --> PD["ProviderDetailActivity"]
    PR --> AP["AddEditProviderActivity (Admin)"]
    PT --> PDT["ProtocolDetailActivity"]
```

Figura 1. Navegación entre las 24 Activities y los 5 Fragments del menú inferior.

<div class="phones">

![Figura 2. Ingreso.](capturas/apk_login.png "phone")

![Figura 3. Inicio del Propietario (unidad 4B), contra Firebase.](capturas/apk_emu_prop_inicio.png "phone")

![Figura 4. Menú «Más» del Administrador.](capturas/apk_adm_mas.png "phone")

</div>

Fuente: AndroidManifest.xml · res/navigation/nav_graph.xml · res/menu/bottom_nav_menu.xml · ui/mas/MasFragment.kt

## 5. Requisitos funcionales

### 5.1 Acceso, sesión y navegación

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-01 | La app debe permitir ingresar con correo y contraseña. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Iniciá sesión para ver el estado de tu edificio»; campos «Correo electrónico» y «Contraseña»; botón «Ingresar». Sin datos: «Completá tu correo y contraseña». |
| RFM-02 | La app debe permitir registrarse con nombre, correo, contraseña y código de edificio opcional, aceptando los términos y la política de privacidad. | Visitante | <span class="b ok">IMPLEMENTADO</span> | «Crear cuenta» con «Código del edificio (opcional, te lo pasa tu Administrador)» y la casilla «Leí y acepto los términos y condiciones y la política de privacidad.», cuyos textos se abren en la app. Sin tildarla: «Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.» (CP-A-20). Toda cuenta nace Inquilino. |
| RFM-03 | La app debe mantener la sesión y abrir directo el menú principal. | Todos | <span class="b ok">IMPLEMENTADO</span> | Con sesión activa, `LoginActivity` pasa a `MainActivity`. |
| RFM-04 | La app debe ofrecer un menú inferior con Inicio, Facturas, Votar, Muro y Más. | Todos | <span class="b ok">IMPLEMENTADO</span> | `bottom_nav_menu.xml` con cinco destinos. |
| RFM-05 | La app debe mostrar en «Más» las opciones según el rol. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Configuración del edificio» sólo para el Administrador o un usuario sin edificio; «Vecinos» y «Panel de cobros» sólo para el Administrador. |
| RFM-06 | La app debe permitir cerrar sesión y dejar de recibir avisos. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Cerrar sesión» desuscribe de los tópicos FCM y vuelve al ingreso. |
| RFM-07 | La app debe ofrecer un modo simple con letra más grande y botones grandes en Inicio. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Modo simple (letra más grande)»: texto ×1,3 y en Inicio «Ver mis facturas», «Reclamar un problema» y «Ver avisos». |

### 5.2 Inicio

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-08 | La app debe saludar al usuario y mostrar su edificio y unidad. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Hola, {nombre}», nombre del edificio y departamento, etiqueta «Al día». |
| RFM-09 | La app debe mostrar el monto de expensas del mes, el día de vencimiento, las votaciones activas y los gastos auditados. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Expensas del mes» muestra `expensesAmount` del propietario (por ejemplo, $ 47.560,00 para la unidad 4B de la semilla, CP-A-15); al inquilino le muestra «No aplica», porque no paga expensas al consorcio (CP-A-18). |
| RFM-10 | La app debe mostrar las novedades del edificio. | Todos | <span class="b ok">IMPLEMENTADO</span> | Bloque «Novedades del edificio». |

### 5.3 Facturas y gastos (HU-01)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-11 | La app debe listar los gastos del mes con su estado Verificado o Bloqueado. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Facturas del mes» con etiqueta por gasto, total verificado y pendiente de facturas. |
| RFM-12 | La app debe permitir cargar un gasto con descripción, categoría, proveedor, monto y foto de la factura. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Cargar gasto» → «Nuevo gasto» con las 8 categorías fijas y «Adjuntar foto de la factura». |
| RFM-13 | La app debe impedir guardar un gasto como verificado sin comprobante. | Sistema | <span class="b ok">IMPLEMENTADO</span> | «El comprobante es obligatorio: no se puede guardar un gasto sin foto de la factura.»; la regla de Firestore también lo rechaza. |

### 5.4 Votaciones (HU-02)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-14 | La app debe listar las votaciones con su estado y unidades que votaron. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Activa»/«Cerrada», «Cierra en N días · N votos emitidos», «Ya votaste». |
| RFM-15 | La app debe permitir votar sólo al propietario, una vez por unidad, con el coeficiente de su unidad. | Propietario | <span class="b ok">IMPLEMENTADO</span> | Elegir una opción y «Emitir voto»; el voto guarda el coeficiente. Al inquilino: «Vota el propietario de cada unidad funcional. Podés ver el resultado cuando cierre.» La regla rechaza un segundo voto o un voto de inquilino (CP-A-16, CP-A-18). |
| RFM-16 | La app debe mostrar los resultados por unidades y por coeficientes, e indicar si hay doble mayoría (art. 2060 CCyC). | Todos | <span class="b ok">IMPLEMENTADO</span> | Barras por opción con unidades y suma de coeficientes; el cálculo está en `VoteResult.kt`. |
| RFM-17 | La app debe permitir al Administrador crear votaciones con 2 o más opciones y fecha de cierre. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Nueva votación»: «Tema de la votación», «Descripción / contexto», «Opción 1», «Opción 2», «+ Agregar opción», «Elegir fecha de cierre», «Crear votación». |
| RFM-18 | La app debe recibir un aviso cuando cierra una votación, con el resultado. | Todos | <span class="b ok">IMPLEMENTADO</span> | `closeExpiredVotes` guarda el resultado y notifica al tópico del edificio; ejecutada en el emulador (CF-14 a CF-16, CF-20). La llegada al teléfono no se puede verificar sin FCM real. |

### 5.5 Muro (HU-05)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-19 | La app debe mostrar sólo las publicaciones aprobadas. | Todos | <span class="b ok">IMPLEMENTADO</span> | Vacío: «Todavía no hay publicaciones aprobadas en el muro.» |
| RFM-20 | La app debe permitir proponer una publicación con imagen opcional. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Publicar» → «Enviar a moderación»: «Tu publicación se envió al Administrador y va a aparecer en el muro apenas la apruebe.» |
| RFM-21 | La app debe avisar al Administrador cuántas publicaciones esperan aprobación y permitir aprobarlas o rechazarlas. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «N publicación(es) esperando tu aprobación» → «Moderación del muro» con «Aprobar»/«Rechazar». |

### 5.6 Pagos (HU-03, HU-04)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-22 | La app debe mostrar las expensas del mes, el aporte al fondo de reserva que incluyen, el total y los datos para transferir. | Propietario | <span class="b ok">IMPLEMENTADO</span> | «Pagar este mes»: «Expensas», «Incluye $X (Y %) de aporte al fondo de reserva del edificio (art. 2050 CCyC).», «Total a pagar», CBU y alias con «Copiar CBU»/«Copiar alias». Sólo el propietario ve «Pagar expensas» en Más. |
| RFM-23 | La app debe permitir subir el comprobante de una transferencia. | Propietario | <span class="b ok">IMPLEMENTADO</span> | «Adjuntar comprobante de transferencia» → «Tu comprobante está en revisión por el Administrador.» |
| RFM-24 | La app debe permitir pagar con Mercado Pago. | Propietario | <span class="b par">PARCIAL</span> | «Pagar con Mercado Pago» llama a `createMercadoPagoPreference` y abre el checkout en una Custom Tab; probado contra el emulador de Functions (CP-A-17), donde la función registra el pago y, sin credenciales, la app muestra «No se pudo conectar con Mercado Pago. Probá de nuevo en un rato.» La función, el checkout y la confirmación por webhook se probaron en producción desde la web (PROD-01 a PROD-03); falta el mismo pago iniciado desde la APK. |
| RFM-25 | La app debe mostrar el estado del pago del mes. | Propietario | <span class="b ok">IMPLEMENTADO</span> | «Pagado el {fecha} por {monto}. Método: …» o «Tu comprobante fue rechazado: {motivo}. Subí uno nuevo.» |
| RFM-26 | La app debe mostrar el historial de pagos de los últimos 12 meses. | Propietario, Administrador | <span class="b ok">IMPLEMENTADO</span> | «Mi historial de pagos»: Pagado, A verificar, Rechazado (con motivo) o «Sin pago registrado» en gris; «Ver comprobante». |
| RFM-27 | La app debe permitir al Administrador asignar el rol de cada residente y el monto de expensas de cada propietario. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Vecinos y montos»: «Propietario · …», «Propietario (consejo) · …» o «Inquilino · …», botones «Pasar a propietario»/«Pasar a inquilino», «Monto de expensas» y «Guardar» → «Monto actualizado.» (CP-A-19). |
| RFM-28 | La app debe permitir al Administrador aprobar o rechazar comprobantes del mes. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Cobros de este mes» lista a los propietarios con estados Pagado, A verificar, Rechazado, Pendiente, Mercado Pago (pendiente); «Aprobar» o «Rechazar» con «Motivo del rechazo». |

### 5.7 Reservas (HU-06)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-29 | La app debe mostrar las franjas de un espacio en una fecha como Libre, Ocupado o Tu reserva. | Todos | <span class="b ok">IMPLEMENTADO</span> | Selector de espacio (de `amenities`, o SUM por defecto), «Elegir fecha» y las 4 franjas fijas. |
| RFM-30 | La app debe pedir confirmación antes de reservar. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Confirmar reserva»: «{espacio} el {fecha} de {franja}. ¿Confirmás?» |
| RFM-31 | La app debe permitir editar o cancelar la propia reserva con 24 horas de anticipación. | Todos | <span class="b ok">IMPLEMENTADO</span> | Fuera de plazo: «Sólo podés cancelar o editar con al menos 24 horas de anticipación.»; desde la corrección de DEF-03 la regla de `reservations` también lo exige. |

### 5.8 Tickets de mantenimiento (HU-10)

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-32 | La app debe permitir reportar un problema con categoría, descripción y foto opcional. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Reportar problema» → «Reportar». |
| RFM-33 | La app debe permitir al Administrador cargar un presupuesto o dejarlo «a cotizar». | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Monto estimado (dejalo en 0 para "a cotizar")» → «Guardar presupuesto»: pasa a «En presupuesto». |
| RFM-34 | La app debe permitir confirmar la compra con el comprobante y pasar a cobrar. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Monto real de la compra», «Adjuntar comprobante de compra», «Confirmar compra y pasar a cobrar»: pasa a «A cobrar». |
| RFM-35 | La app debe permitir saldar el ticket con un comprobante de pago manual e imputarlo. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Adjuntar comprobante de pago» y el diálogo de imputación (gasto general o de una unidad, que paga su propietario); crea el gasto correspondiente y pasa a «Resuelto». |
| RFM-36 | La app debe permitir a quien reportó pagar el ticket con Mercado Pago. | Inquilino | <span class="b par">PARCIAL</span> | Botón visible sólo para quien reportó y en «A cobrar»; usa `createTicketMercadoPagoPreference` y el mismo webhook que las expensas. Probado con la API simulada (CF-30); no se probó en producción. |
| RFM-37 | La app debe notificar al Administrador de un ticket nuevo y al residente de cada cambio de estado. | Sistema | <span class="b ok">IMPLEMENTADO</span> | `onTicketCreated` y `onTicketStatusChanged`, ejecutadas en el emulador (CF-18, CF-19). |

### 5.9 Edificio, proveedores, protocolos y comunidad

| ID | Requisito | Actor | Estado | Criterio de aceptación |
|---|---|---|---|---|
| RFM-38 | La app debe permitir crear el edificio y convertir a su creador en Administrador. | Usuario sin edificio | <span class="b ok">IMPLEMENTADO</span> | «Creá tu edificio» → «Crear edificio». |
| RFM-39 | La app debe permitir configurar las expensas, los días de vencimiento, la anticipación del aviso, los espacios comunes y los datos bancarios. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Cobra expensas», días 1-28, «Días de anticipación para la notificación», espacios separados por coma, CBU y alias. El consorcio no cobra alquiler: es un contrato privado entre propietario e inquilino. |
| RFM-40 | La app debe mostrar el código del edificio para invitar vecinos. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «Código para invitar vecinos: {id}» con «Copiar código». |
| RFM-41 | La app debe enviar un recordatorio antes del vencimiento. | Sistema | <span class="b ok">IMPLEMENTADO</span> | `sendDueDateReminders` a las 09:00, ejecutada en el emulador (CF-21). Compara sólo el número de día. |
| RFM-42 | La app debe mostrar el directorio de proveedores con promedio de estrellas y reseñas. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Directorio de proveedores»; ficha con «Reseñas» y «Dejar una reseña» (comentario obligatorio). |
| RFM-43 | La app debe permitir al Administrador dar de alta, editar y eliminar proveedores. | Administrador | <span class="b ok">IMPLEMENTADO</span> | «+ Agregar proveedor»; «Completá nombre, categoría y teléfono.»; «¿Eliminar este proveedor? También se pierden sus reseñas.» |
| RFM-44 | La app debe mostrar protocolos de emergencia que funcionen sin conexión. | Todos | <span class="b ok">IMPLEMENTADO</span> | Incendio, Sismo, Corte de luz, Inundación y teléfonos con botón «Llamar»; contenido incluido en la app. |
| RFM-45 | La app debe mostrar la rendición de cuentas mensual y exportarla a PDF. | Todos | <span class="b ok">IMPLEMENTADO</span> | «Mes anterior»/«Mes siguiente», desglose por categoría, aviso de gastos pendientes de comprobante, «⬇ Descargar PDF» y compartir. |
| RFM-46 | La app debe permitir editar el perfil (foto, nombre, teléfono, nacimiento). | Todos | <span class="b ok">IMPLEMENTADO</span> | «Mi perfil» → «Guardar» → «Perfil actualizado.» |
| RFM-47 | La app debe mostrar los cumpleaños de hoy y los próximos. | Todos | <span class="b ok">IMPLEMENTADO</span> | Secciones «Hoy» y «Próximos» con «Mañana» o «En N días». |
| RFM-48 | La app debe permitir ver comprobantes y fotos con zoom. | Todos | <span class="b ok">IMPLEMENTADO</span> | Tocar una imagen abre el visor a pantalla completa con pellizco y paneo. |

Fuente: ui/** · res/values/strings.xml · functions/index.js

## 6. Requisitos no funcionales

| ID | Requisito | Cómo se cumple | Estado |
|---|---|---|---|
| RNFM-01 | Seguridad: ninguna regla de negocio importante vive sólo en la app. | `firestore.rules` y `storage.rules` repiten cada validación crítica. | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-02 | Funcionamiento con conectividad intermitente. | Caché persistente de Firestore (`ConsorcioApp`); protocolos incluidos en el APK. | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-03 | Accesibilidad. | Modo simple, contraste del texto secundario, objetivos táctiles grandes del diseño «Bento Grid». | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-04 | Compatibilidad. | Android 7.0 (API 24) a Android 16 (API 36). | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-05 | Demostrable sin infraestructura. | Flavor `mock`; flavor `emulator` contra el Firebase Local Emulator Suite. | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-06 | Privacidad de pagos. | El pago con tarjeta ocurre en Mercado Pago; la app sólo abre la URL de checkout. | <span class="b ok">IMPLEMENTADO</span> |
| RNFM-07 | Pruebas automatizadas. | No hay tests unitarios en `app/src/test` ni `androidTest`; la APK se prueba con recorridos automatizados por adb contra Firebase (`pruebas/apk-emulador.py`, 20 casos). | <span class="b par">PARCIAL</span> |
| RNFM-08 | Idioma. | Interfaz en español rioplatense desde `strings.xml`. | <span class="b ok">IMPLEMENTADO</span> |

## 7. Interfaz con el backend

La app no llama a una API REST propia: usa los SDK de Firebase.

| Operación | Servicio | Colección / función |
|---|---|---|
| Ingreso, registro, sesión | Firebase Auth | — |
| Perfil y rol | Firestore | `users/{uid}` |
| Datos del edificio | Firestore | `buildings/{id}` y subcolecciones |
| Subida de imágenes | Storage | `receipts/`, `tickets/`, `posts/`, `payments/`, `profile_photos/` |
| Pago de expensas con Mercado Pago | Functions (`httpsCallable`) | `createMercadoPagoPreference` |
| Pago de un ticket con Mercado Pago | Functions (`httpsCallable`) | `createTicketMercadoPagoPreference` |
| Avisos push | Cloud Messaging | Tópicos `building_{id}`, `building_{id}_staff`, `user_{uid}` |

Fuente: data/repository/Firebase*Repository.kt · data/repository/NotificationRepository.kt

## 8. Generación e instalación del APK

### 8.1 Variantes

| Variante | Comando | Uso |
|---|---|---|
| `prodDebug` | `./gradlew assembleProdDebug` | Contra el proyecto de Firebase real (necesita `google-services.json` válido). |
| `mockDebug` | `./gradlew assembleMockDebug` | Demostración sin Firebase: `admin@mock.com`, `propietario@mock.com` o `inquilino@mock.com` con cualquier contraseña. |
| `emulatorDebug` | `./gradlew assembleEmulatorDebug` | Contra el Firebase Local Emulator Suite de la PC (`10.0.2.2`); usuarios de la semilla (`admin@test.com`, `propietario1@test.com`, `inquilino1@test.com`, contraseña `test1234`). |
| Instalación directa | `./gradlew installMockDebug` | Instala en el dispositivo o emulador conectado. |

El APK queda en `app/build/outputs/apk/<flavor>/debug/app-<flavor>-debug.apk`. `gradle.properties` apunta `org.gradle.java.home` al JBR de Android Studio (AGP 8.11 necesita Java 17 o superior).

### 8.2 Instalación en un teléfono

1. Copiar el APK al teléfono (cable, correo o Drive).
2. Abrirlo y aceptar «Instalar apps de origen desconocido» para la aplicación desde la que se abre.
3. Instalar y abrir «Consorcio Transparente».
4. En Android 13 o superior, aceptar el permiso de notificaciones.

<div class="phones">

![Figura 5. Pagar expensas (Propietario), con el aporte al fondo de reserva.](capturas/apk_emu_prop_pagar.png "phone")

![Figura 6. Panel de cobros (Administrador).](capturas/apk_adm_cobros.png "phone")

![Figura 7. Detalle de ticket (Administrador).](capturas/apk_adm_ticket_detalle.png "phone")

</div>

Fuente: README.md · CLAUDE.md · app/build.gradle.kts

## 9. Verificación

Las capturas de este documento y del manual se tomaron el 12/12/2026 con `app-emulator-debug.apk` (rama `feature/correcciones-profe`) en un emulador «Medium Phone» con Android 16 (API 36), contra el Firebase Emulator Suite con Cloud Functions y con usuarios de los tres roles.

El mismo recorrido ejecuta 20 casos (CP-A-01 a CP-A-20 en «Casos de prueba», `pruebas/apk-emulador.py`): ingreso, menú por rol, muro y moderación, gastos, cobros, tickets, protocolo sin conexión y modo simple; además del voto por unidad con coeficiente, el pago con Mercado Pago llegando a la Cloud Function, la inquilina sin pago ni voto, los roles y el registro sin aceptar términos. Los 20 pasaron. Reemplazan a la primera corrida del 01/12/2026, hecha con la variante `mock` y antes de la corrección de dominio. En el camino se encontraron y corrigieron DEF-02 (Expensas del mes en $ 0 en Inicio) , DEF-04 (clave de API ficticia sin formato válido), DEF-05 (el Panel de cobros listaba inquilinos) y DEF-06 (la unidad se veía como «Dto. -»).

## 10. Pendiente

1. Agregar tests de ViewModels con los repositorios Mock (RNFM-07).
2. Agregar a la app la derivación de reclamos, la edición de piso/letra, el fondo de reserva y el panel del consejo que ya tiene la web.
