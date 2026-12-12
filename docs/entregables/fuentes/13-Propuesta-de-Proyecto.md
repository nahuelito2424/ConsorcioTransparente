---
titulo: Propuesta de Proyecto
subtitulo: Alcance del proyecto y primera planificación de Consorcio Transparente — Escuela Da Vinci, carrera Analista de Sistemas, Seminario de Sistemas, Planificación de Seminario Final.
---

## 1. Introducción

La gestión de los edificios en propiedad horizontal de la Ciudad de Buenos Aires sigue apoyada, en buena medida, en planillas, papeles en el ascensor y grupos de WhatsApp. El vecino recibe una liquidación de expensas con rubros genéricos («Reparaciones varias») y rara vez ve las facturas que la respaldan; las asambleas presenciales no llegan al quórum; los reclamos se pierden en mensajes; y el SUM se reserva preguntando en el grupo. Del otro lado, el administrador arma la liquidación a mano, concilia transferencias una por una y tiene que demostrar que maneja bien los fondos ante vecinos que desconfían.

El contexto agrava el problema. La expensa promedio en CABA superó los $ 380.000 mensuales en octubre de 2026, con una suba interanual del 25,7 %, y entre el 16 % y el 17 % de las unidades funcionales tiene deuda de expensas según los relevamientos de las propias plataformas del sector. Cuanto más pesa la expensa en el bolsillo, más se exige saber en qué se gasta.

Desde agosto de 2024, además, la Ciudad exige a los administradores dar acceso a los comprobantes de los gastos incluidos en la liquidación (por QR o enlace web). La transparencia dejó de ser una buena práctica para volverse una obligación.

**Nota sobre esta versión.** Este documento parte de un MVP ya construido (app Android y web sobre Firebase, rama `develop`, commit `3491656`, más las correcciones de la revisión docente del 11/12/2026: dominio de propiedad horizontal sin alquiler, roles Propietario e Inquilino con consejo, votación por unidad con doble mayoría, fondo de reserva, marco legal y pruebas de las Cloud Functions) y documenta su alcance, su tecnología, la investigación de mercado que lo respalda y la planificación de lo que falta. Los demás entregables (requisitos, casos de uso, diagramas, pruebas, Gantt) amplían cada sección.

### 1.1 Objetivo del documento

Definir la solución a la problemática sobre la que se desarrolla el proyecto del Seminario de Sistemas de la carrera Analista de Sistemas en la Escuela Da Vinci: su alcance (qué entra y qué no), la tecnología elegida, las necesidades que satisface, la investigación de mercado y el benchmarking que la justifican, los requerimientos, el backlog y el prototipo.

### 1.2 Descripción del equipo

**Integrante: Nahuel Martín Ramallo** — desarrollo, análisis y gestión del proyecto (equipo unipersonal).

*Conocimientos aplicados en el proyecto* (evidenciados en el repositorio):

- Desarrollo Android nativo en **Kotlin** con arquitectura MVVM (ViewModel, LiveData, corrutinas, Navigation Component, ViewBinding).
- Desarrollo web con **React 19 + TypeScript**, Vite y Tailwind CSS.
- Backend como servicio con **Firebase**: Authentication, Cloud Firestore, Storage, Cloud Messaging y Cloud Functions en Node.js.
- Integración de pagos con **Mercado Pago Checkout Pro** y webhooks firmados.
- Pruebas automatizadas con Vitest, `@firebase/rules-unit-testing` y Playwright.

*Necesidades de capacitación* para el resto del proyecto:

- Despliegue y operación de Cloud Functions en el plan Blaze (cuotas, secretos, monitoreo de costos).
- Pruebas automatizadas en Android (tests de ViewModels con repositorios simulados).
- Aspectos legales del dominio: Código Civil y Comercial (arts. 2037 a 2072), Ley 941 de CABA y Ley 25.326 de Protección de Datos Personales.

*Conocimiento del dominio*: se construyó durante el proyecto, a partir del relevamiento del marco legal de la propiedad horizontal (Código Civil y Comercial, arts. 2037 a 2072, y Ley 941 de CABA), del análisis de siete plataformas del sector (documento «Benchmarking y competencia») y del mapa de empatía y los buyer personas del administrador, el propietario y el inquilino. Las correcciones del docente sobre el dominio (quién paga las expensas, quién vota y cómo se computa la mayoría) se incorporaron en esta versión.

Fuente: git log · app/build.gradle.kts · web/package.json · functions/package.json

## 2. Descripción del proyecto

### 2.1 Nombre

**Consorcio Transparente**

### 2.2 Alcance

El sistema es una plataforma de gestión de edificios en propiedad horizontal de CABA, con una aplicación Android y una aplicación web que comparten el mismo backend. Las **entradas** principales son: los datos de los usuarios y su edificio, los gastos del consorcio con la foto de su comprobante, los montos y coeficientes de cada unidad, los pagos (por transferencia con comprobante o por Mercado Pago), los votos, las publicaciones del muro, las reservas y los reclamos. Las **salidas** son: la liquidación de expensas calculada por coeficiente, el estado de cobro del mes, la rendición de cuentas mensual descargable, los resultados de las votaciones, el muro moderado, el estado de cada reclamo y las notificaciones push.

| Funcionalidad | Descripción | Tipificación | Web / Mobile |
|---|---|---|---|
| Gestión de usuarios y edificio | Registro con código de edificio; roles Administrador, Propietario e Inquilino, más la marca de Consejo de propietarios; perfil con foto. Alta del edificio y configuración de cobros y vencimientos. | ABM | Ambas (alta de edificio: Mobile) |
| Gastos con comprobante obligatorio (HU-01) | Carga de gastos con foto de la factura; sin comprobante el gasto queda bloqueado y no se cobra. | ABM / Lógica de negocio | Ambas |
| Liquidación de expensas por coeficiente | Expensas = gastos comunes verificados × coeficiente de copropiedad + gastos imputados a la unidad. | Lógica de negocio | Web |
| Fondo de reserva (art. 2050 CCyC) | Porcentaje sobre las expensas que se separa como aporte al fondo; retiros con comprobante obligatorio y saldo visible para todos. | ABM / Lógica de negocio | Web (saldo y aporte: Ambas) |
| Pagos de expensas (HU-03 / HU-04) | El propietario paga las expensas del período (art. 2048 CCyC) por transferencia con comprobante o con Mercado Pago; aprobación del Administrador; historial de 12 meses. | ABM / Lógica de negocio | Ambas (aprobación: Mobile) |
| Votaciones vinculantes (HU-02) | Votaciones con dos o más opciones: vota el propietario, un voto por unidad funcional con el peso de su coeficiente; se aprueba por doble mayoría de unidades y coeficientes (art. 2060 CCyC); cierre automático y resultados. | ABM / Lógica de negocio | Ambas |
| Muro con moderación (HU-05) | Avisos de los vecinos que se publican sólo después de la aprobación del Administrador. | ABM | Ambas |
| Reserva de espacios comunes (HU-06) | Franjas horarias por espacio y día, sin doble reserva. | ABM / Lógica de negocio | Ambas |
| Reclamos de mantenimiento (HU-10) | Ticket con estados Reportado → En presupuesto → A cobrar → Resuelto, con comprobantes y pago. | ABM / Lógica de negocio | Ambas (ciclo completo: Mobile) |
| Directorio de proveedores (HU-08) | Proveedores con rubro, teléfono y reseñas con estrellas de los vecinos. | ABM / Reporte | Ambas |
| Protocolos de emergencia (HU-07) | Guías ante incendio, sismo, corte de luz e inundación, y teléfonos útiles, disponibles sin conexión. | Reporte | Ambas |
| Rendición de cuentas | Desglose mensual de gastos verificados por categoría, exportable a PDF. | Reporte | Ambas |
| Panel del Administrador | Indicadores del mes, estado de pagos, unidades, roles y coeficientes. | Reporte | Web |
| Consejo de propietarios | Vista de sólo lectura de la recaudación del período y del saldo del fondo de reserva para los propietarios del consejo (art. 2064 CCyC). | Reporte | Web |
| Notificaciones | Avisos push de vencimientos, votaciones, reclamos y cumpleaños. | Lógica de negocio | Mobile |

*Por cada funcionalidad se identifica si corresponde a altas, bajas y modificaciones (ABM), lógica de negocio o reportes.*

#### 2.2.1 Delimitación del alcance (incluido / excluido)

**Incluido en el MVP**

- App Android nativa (Kotlin) para Administrador, Propietario e Inquilino, con una variante de demostración que funciona sin conexión a Firebase.
- Web (React) para los tres roles y el consejo, con panel de gestión del Administrador y landing pública.
- Backend en Firebase: autenticación, base Firestore con reglas de seguridad, almacenamiento de comprobantes, notificaciones push y 11 Cloud Functions.
- Las diez historias de usuario HU-01 a HU-10, más rendición de cuentas, historial de pagos, perfil, cumpleaños, coeficiente de copropiedad, expensas por coeficiente y fondo de reserva.
- Integraciones: Mercado Pago Checkout Pro y webhook.
- Marco legal: términos y condiciones, política de privacidad y procedimiento de inscripción de la base de datos ante la AAIP (documento «Marco legal»).

**Fuera del alcance del MVP**

- **Cobro de alquileres**: el alquiler es un contrato privado entre propietario e inquilino; el consorcio no lo cobra ni lo actualiza.
- **Libro de actas digital**: el resultado de la votación tiene valor de asamblea sólo si el reglamento de copropiedad admite el voto a distancia y se transcribe al libro de actas (art. 2062 CCyC).
- **Liquidación de sueldos del personal del edificio** y obligaciones fiscales del consorcio.
- **App para iOS**: la web cubre ese caso desde el navegador del celular.
- **Otras jurisdicciones**: el alcance es CABA por su marco legal específico (Ley 941).
- **Administraciones con varios edificios en una misma cuenta**: el modelo es multi-edificio, pero cada usuario pertenece a un edificio.
- **Registro de huéspedes de alquileres temporarios** (Airbnb y similares): planificado para después del MVP; ver la sección 2.2.2.

#### 2.2.2 Funcionalidad futura: registro de huéspedes de alquileres temporarios

Cada vez más unidades de CABA se alquilan por temporada en plataformas como Airbnb. Para el edificio, eso significa personas que entran y salen sin que la administración ni el encargado sepan quiénes son ni hasta cuándo se quedan. Se propone, como evolución posterior al MVP, que **el propietario de la unidad registre cada estadía** desde la app o la web:

| Aspecto | Propuesta |
|---|---|
| Quién la usa | El propietario (o su inquilino autorizado) de la unidad que se alquila. |
| Qué registra | Nombre de los huéspedes, cantidad de personas, fecha y hora de **llegada** y de **salida**, y plataforma de origen (Airbnb, otra o directo). |
| Quién lo ve | El Administrador ve las estadías de todo el edificio; los demás vecinos no ven datos personales (Ley 25.326). |
| Reglas del sistema | La salida debe ser posterior a la llegada; una unidad no puede tener dos estadías superpuestas; los datos de la estadía se conservan sólo el tiempo que fije el reglamento. |
| Plataformas | App Android y web, con el mismo modelo de datos en Firestore (`buildings/{id}/estadias`). |
| Valor | Seguridad del edificio (saber quién está alojado), control del uso de espacios comunes por huéspedes y respaldo ante reclamos de convivencia. |

Según la información pública relevada, ningún competidor ofrece esta función (ver «Benchmarking y competencia»). Queda fuera del alcance del MVP y se agrega al backlog (sección 3.3).

**Supuestos**

- Firebase y Mercado Pago mantienen sus condiciones y precios durante el desarrollo.
- El reglamento de copropiedad de cada edificio define si las consultas digitales valen como asamblea.
- El integrante dispone de unas 15 a 20 horas semanales compatibles con la cursada.

**Restricciones**

- Proyecto autofinanciado, con costo de infraestructura cercano a cero en la etapa piloto (ver «Análisis de viabilidad»).
- Equipo unipersonal, que asume también la gestión del proyecto.
- Plazo condicionado por el calendario académico: defensa en diciembre de 2026.

### 2.3 Tecnología

| Aspecto | Elección |
|---|---|
| Lenguaje (Web) | TypeScript |
| Lenguaje (Mobile) | Kotlin (Android nativo) |
| Frameworks | Web: React 19, Vite, Tailwind CSS v4, React Router. Mobile: AndroidX (ViewModel, LiveData, Navigation), Material Components. |
| Arquitectura | Cliente sobre Backend como Servicio; MVVM con patrón Repository en Android; hooks en la web. |
| Base de datos | Cloud Firestore (documental) con reglas de seguridad. |
| Almacenamiento | Cloud Storage (comprobantes y fotos). |
| Lógica de servidor | Cloud Functions Gen 2 en Node.js 22. |
| Sistema operativo | Cliente: Android 7.0 o superior y cualquier navegador moderno. Servidor: administrado por Google (sin servidores propios). |
| Autenticación | Firebase Authentication con correo y contraseña. |
| Otras APIs | Mercado Pago (Checkout Pro y webhooks), Firebase Cloud Messaging. |
| Pruebas | Vitest, `@firebase/rules-unit-testing`, Playwright, emulador de Firebase. |

### 2.4 Necesidades a satisfacer / oportunidad a ofrecer

**Necesidad:** que los vecinos puedan **verificar** en qué se gasta la plata del consorcio y **participar** de las decisiones sin depender de una reunión presencial, y que el administrador pueda **demostrar** su gestión sin armar todo a mano.

**Oportunidad:** una plataforma donde la transparencia no sea opcional sino una **regla del sistema**: un gasto sin comprobante no se cobra, cada vecino vota una sola vez, cada aviso pasa por moderación y la rendición está a la vista de todos. Con la obligación de exhibir comprobantes vigente desde 2024, un producto construido alrededor de esa regla responde a la vez a la demanda de los vecinos y a la exigencia normativa sobre los administradores.

### 2.5 Beneficios esperados

<div class="grid2">
<div class="card c-red">
<h4>Situación actual</h4>
<ul>
<li>Liquidaciones con rubros genéricos y sin facturas a la vista.</li>
<li>Asambleas sin quórum; decisiones trabadas.</li>
<li>Pagos por transferencia avisados por mensaje y conciliados a mano.</li>
<li>Reclamos sin seguimiento; reservas del SUM en conflicto.</li>
<li>Comunicación dispersa en WhatsApp y carteleras de papel.</li>
<li>Expensas calculadas en planillas y fondo de reserva sin control de los propietarios.</li>
</ul>
</div>
<div class="card c-green">
<h4>Situación post implementación</h4>
<ul>
<li>Cada gasto con su comprobante; los gastos sin factura no se cobran.</li>
<li>Votación por unidad desde el celular, con doble mayoría y seguimiento de quién falta votar.</li>
<li>Pago con Mercado Pago conciliado solo, o transferencia aprobada con un toque.</li>
<li>Reclamos con estados y aviso en cada cambio; reservas sin superposición.</li>
<li>Muro moderado y notificaciones push.</li>
<li>Expensas calculadas por coeficiente y fondo de reserva con saldo y comprobantes a la vista.</li>
</ul>
</div>
</div>

### 2.6 Investigación de mercado

#### 2.6.1 Tamaño del mercado

- **Vivienda en departamento**: según el Censo 2022 (INDEC), procesado por la Dirección General de Estadística y Censos de la Ciudad, cerca de tres de cada cuatro viviendas de CABA son departamentos, con comunas que superan el 96 %. Prácticamente toda esa vivienda está bajo el régimen de propiedad horizontal.
- **Escala de las plataformas existentes**: Octavo Piso informa relevamientos sobre un universo de unos 200.000 unidades funcionales y declara más de 500 administraciones usuarias (datos de prensa, no verificados con la empresa).
- **Valor económico del flujo**: con una expensa promedio superior a $ 380.000 mensuales (octubre de 2026), cada edificio de 40 unidades mueve más de $ 15 millones por mes en expensas.

#### 2.6.2 Contexto económico

- **Inflación de expensas**: suba interanual del 25,7 % a octubre de 2026 según ConsorcioAbierto.
- **Morosidad**: entre el 16 % y el 17 % de las unidades con deuda de expensas en 2026, con picos de verano más altos.
- **Digitalización de pagos**: Mercado Pago y las transferencias inmediatas son de uso masivo, lo que hace viable el cobro sin efectivo.

#### 2.6.3 Contexto normativo

- **Código Civil y Comercial** (arts. 2037 a 2072): propiedad horizontal, asambleas y expensas.
- **Ley 941 de CABA**: Registro Público de Administradores y obligación de rendir cuentas.
- **Acceso a comprobantes** (Disposición de la Dirección General de Defensa y Protección al Consumidor, vigente desde agosto de 2024): la liquidación debe incluir un acceso (QR o enlace) a los comprobantes escaneados de los gastos.
- **Ley 25.326**: protección de datos personales.

#### 2.6.4 Brecha competitiva detectada

Las plataformas relevadas (ConsorcioAbierto, Octavo Piso, CONSO, Redconar, Consorcios en Red, AdminProp, Octopus) resuelven bien la liquidación, el cobro y la comunicación con vecinos. Ninguna, según su información pública, plantea como **regla del sistema** que un gasto sin comprobante no pueda cobrarse, ni combina en un mismo producto la rendición de cuentas abierta, la votación por unidad con doble mayoría calculada por el sistema, el fondo de reserva con comprobantes, los protocolos de emergencia sin conexión y un modo de accesibilidad para vecinos mayores. El análisis completo está en el documento «Benchmarking y competencia».

#### 2.6.5 Benchmarking de funcionalidades

| Competidor | Funcionalidad en el mercado | Funcionalidad propuesta | Justificación de la diferencia |
|---|---|---|---|
| ConsorcioAbierto | Perfil del vecino con gastos, composición de las expensas y comprobantes cargados por la administración; votaciones online. | Gasto sin comprobante bloqueado por regla del servidor: no entra en la liquidación ni en el total de la rendición. | La carga del comprobante deja de depender de la voluntad del administrador. |
| Octavo Piso | Liquidación automática de expensas y sueldos; reclamos, reservas, accesos con QR. | Expensas por coeficiente con imputación de reparaciones individuales desde el propio reclamo. | Une reclamo, pago y liquidación: lo que cuesta una reparación termina en la expensa correcta. |
| Redconar | Ecosistema con expensas, sueldos, alquileres, proveedores y agentes de inteligencia artificial; comprobantes de gastos visibles para el vecino; ARS 1.673 por UF por mes. | Comprobante obligatorio por regla del servidor, voto por unidad con doble mayoría y rendición descargable; a futuro, registro de huéspedes de alquileres temporarios. | Redconar automatiza la administración; Consorcio Transparente hace que el vecino pueda verificarla. |
| CONSO | Plataforma completa con precio por unidad funcional publicado (ARS 2.950 + IVA por UF por mes). | Infraestructura sin servidores con costo casi nulo en la etapa piloto. | Permite un precio por unidad sensiblemente menor (ver «Análisis de viabilidad»). |
| Consorcios en Red / AdminProp | App para vecinos con expensas, pagos y reservas. | Modo simple de accesibilidad y protocolos de emergencia sin conexión. | Incluye a vecinos mayores y cubre la seguridad del edificio. |

Fuente: ver Anexo III.

## 3. Primera planificación de tareas

### 3.1 Requerimientos funcionales (RF)

| ID | Requerimiento funcional |
|---|---|
| RF-01 | El sistema debe permitir registrarse con nombre, correo, contraseña y código de edificio, con rol Inquilino por defecto; el Administrador asigna el rol Propietario después de verificar la titularidad. |
| RF-02 | El sistema debe permitir que el primer usuario dé de alta un edificio y quede como su Administrador. |
| RF-03 | El sistema debe impedir que un gasto sin comprobante se marque como verificado o entre en la liquidación. |
| RF-04 | El sistema debe calcular las expensas de cada unidad por coeficiente de copropiedad, sumando los gastos imputados. |
| RF-05 | El sistema debe separar un porcentaje de las expensas como aporte al fondo de reserva y registrar cada aporte y cada retiro con su comprobante. |
| RF-06 | El sistema debe permitir pagar el período por transferencia con comprobante o con Mercado Pago, con un único pago por persona y mes. |
| RF-07 | El sistema debe permitir crear votaciones de dos o más opciones, aceptar un voto por unidad funcional emitido por su propietario y computar la doble mayoría de unidades y coeficientes. |
| RF-08 | El sistema debe publicar los avisos del muro sólo después de la aprobación del Administrador. |
| RF-09 | El sistema debe impedir dos reservas del mismo espacio en la misma fecha y franja. |
| RF-10 | El sistema debe gestionar los reclamos en cuatro estados con comprobantes de compra y de pago. |
| RF-11 | El sistema debe mostrar a todos los vecinos la rendición de cuentas mensual por categoría y permitir descargarla. |
| RF-12 | El sistema debe notificar por push los vencimientos, cierres de votación, reclamos y cumpleaños. |

El detalle completo (61 requisitos web y 48 móviles, con estado y criterio de aceptación) está en los documentos «Requisitos funcionales — Web» y «— Mobile (APK)».

### 3.2 Requerimientos no funcionales (RNF)

| ID | Atributo | Requerimiento no funcional |
|---|---|---|
| RNF-01 | Seguridad | Ninguna regla de negocio con consecuencias reales puede depender sólo de la interfaz: debe estar en las reglas de Firestore o en una Cloud Function. |
| RNF-02 | Privacidad | Los datos de tarjeta nunca pasan por el sistema (Checkout Pro); los perfiles públicos no incluyen teléfono ni montos (Ley 25.326). |
| RNF-03 | Usabilidad | Pagar, votar y reclamar deben completarse en no más de tres pantallas. |
| RNF-04 | Accesibilidad | La app debe ofrecer un modo de letra grande y la web cumplir contraste AA y navegación por teclado. |
| RNF-05 | Disponibilidad offline | Los protocolos de emergencia deben consultarse sin conexión. |
| RNF-06 | Auditabilidad | Cada pago, cada liquidación de expensas y cada movimiento del fondo de reserva deben quedar registrados con fecha y autor. |
| RNF-07 | Compatibilidad | Android 7.0 (API 24) en adelante; navegadores modernos en escritorio y celular. |
| RNF-08 | Costo | La infraestructura debe operar sin servidores propios y dentro del nivel gratuito de Firebase en la etapa piloto. |

### 3.3 Backlog priorizado e historias de usuario

| Prioridad | Historia | Estado |
|---|---|---|
| Alta | HU-01 Auditoría documental obligatoria | Implementada |
| Alta | HU-03 Pago de expensas | Implementada |
| Alta | HU-04 Integración con Mercado Pago | Implementada (probada en el emulador y contra un Mercado Pago simulado; falta un pago en el sandbox) |
| Alta | HU-02 Votaciones vinculantes | Implementada |
| Alta | HU-09 Configuración de cobros y vencimientos | Implementada |
| Media | HU-10 Gestión de incidentes de mantenimiento | Implementada |
| Media | HU-05 Muro con moderación previa | Implementada |
| Media | HU-06 Reserva de espacios comunes | Implementada |
| Media | HU-08 Directorio de proveedores | Implementada |
| Media | HU-07 Protocolos de emergencia | Implementada (guía propia) |
| Media | Fondo de reserva (art. 2050 CCyC) | Implementado |
| Media | Consejo de propietarios (art. 2064 CCyC) | Implementado |
| Baja | Backlog: registro de huéspedes de alquileres temporarios (Airbnb) | Pendiente (sección 2.2.2) |
| Baja | Backlog: libro de actas digital, iOS | Pendiente |

Las historias en formato «Como [usuario], quiero [acción], para [beneficio]», con sus criterios de aceptación, están en `docs/especificacion-funcional.md`; su trazabilidad con casos de uso y requisitos, en el documento «Casos de uso» (matriz de trazabilidad).

## 4. Confección de prototipo

A diferencia de un prototipo de baja o media fidelidad, este proyecto llega a la planificación con un **prototipo funcional**: la web publicada y la APK, sobre datos de demostración.

### 4.1 Criterio de diseño

- **Identidad «Bento Grid»**: tarjetas modulares redondeadas con paleta navy y pasteles, igual en web y Android, construida sin librería de componentes.
- **Una tarjeta por función**: la landing muestra cada historia de usuario como una tarjeta con su vista previa.
- **Menú por rol**: la misma URL muestra una pantalla distinta según el rol (por ejemplo, el muro del vecino y la moderación del Administrador).
- **Accesibilidad**: modo simple en la app, contraste AA y foco visible en la web.

### 4.2 Pantallas incluidas por flujo

| Flujo | Pantallas principales |
|---|---|
| Visitante | Landing → Crear cuenta → Ingresar |
| Propietario | Mis expensas (pagar, historial) → Votar → Muro → Reclamar un problema → Reservar espacios → Proveedores → Protocolos → Rendición de cuentas → Cumpleaños → Mi perfil (y Consejo, si es consejero) |
| Inquilino | Muro → Reclamar un problema → Reservar espacios → Proveedores → Protocolos → Rendición de cuentas → Cumpleaños → Mi perfil |
| Administrador | Inicio (indicadores y estado de pagos) → Unidades y roles → Gastos, cálculo de expensas y fondo de reserva → Votaciones → Moderación del muro → Reclamos → Proveedores |
| App Android | Inicio → Facturas → Votar → Muro → Más (pagos, tickets, reservas, proveedores, protocolos, rendición, configuración, vecinos, panel de cobros, modo simple) |

<div class="phones2">

![Figura 1. Landing pública de la web.](capturas/web_landing.png)

![Figura 2. Inicio de la app Android (Propietario, contra Firebase).](capturas/apk_emu_prop_inicio.png "phone")

</div>

### 4.3 Acceso al prototipo

- Web: `https://consorcio-transparente.web.app`.
- APK de demostración: `./gradlew assembleMockDebug` (usuarios `admin@mock.com`, `propietario@mock.com` e `inquilino@mock.com`, cualquier contraseña).
- Recorrido completo con capturas: documento «Manual de usuario».

## 5. Anexo I — Profundización de herramientas de exploración de ideas

### 5.1 Seis sombreros para pensar — desarrollo y trazabilidad

La técnica se aplicó sobre el problema y sobre las decisiones del MVP. Cada sombrero muestra qué se analizó y qué decisión concreta del producto produjo.

| Sombrero | Desarrollo | Impacto en el proyecto |
|---|---|---|
| **Blanco** (datos) | Expensa promedio de CABA, morosidad del 16-17 %, obligación de exhibir comprobantes desde 2024, predominio de departamentos en la Ciudad. | Enfocar el alcance en CABA y en la transparencia de gastos (HU-01) como primera historia. |
| **Rojo** (emociones) | La sensación del vecino es «pago y no sé en qué se gasta»; la del administrador, «hago las cosas bien y nadie me cree». | El comprobante obligatorio y la rendición abierta sirven a los dos: el vecino verifica y el administrador demuestra. |
| **Negro** (riesgos) | Riesgo legal de que una votación digital se tome como asamblea; riesgo de inventar contenido de emergencia; riesgo de depender del cliente para la seguridad. | La votación se presenta como consulta y registro; los protocolos son una guía general con aviso explícito; toda regla crítica vive en `firestore.rules`. |
| **Amarillo** (beneficios) | Cobro sin efectivo, decisiones sin reuniones, menos conflictos por el SUM. | Integración con Mercado Pago, votaciones y reservas con unicidad garantizada por la base. |
| **Verde** (alternativas) | Ideas: liquidación por alícuota, rol Encargado, PDFs oficiales de Defensa Civil, cálculo del alquiler por IPC, modo para vecinos mayores. | Se implementó el modo simple. El IPC del alquiler llegó a implementarse y se quitó al corregir el dominio (el consorcio no cobra alquileres); el rol Encargado y la alícuota se eliminaron por no aportar valor, y la alícuota volvió como coeficiente con cálculo real. |
| **Azul** (organización) | Ordenar el trabajo por el impacto en la confianza: primero gastos y pagos, después participación, después comunidad. | Es el orden del backlog (sección 3.3) y del cronograma (documento «Gantt»). |

### 5.2 Técnica Fresh Eyes

La técnica busca puntos de fricción que el equipo ya no ve. En este proyecto se aplicó con dos «ojos frescos»: las **pruebas de punta a punta**, que recorren la web como lo haría un usuario nuevo, y la **revisión de las pantallas por rol**. El hallazgo principal fue que, al registrarse con un código de edificio inexistente, el usuario quedaba sin edificio sin ningún aviso. Derivó en una decisión de UX concreta: una pantalla «Cuenta creada, sin edificio» que explica qué pasó y qué hacer (pedirle el código correcto al Administrador). Se recomienda repetir la técnica con vecinos reales antes de la defensa.

El documento «SCAMPER y exploración de ideas» amplía este anexo.

## 6. Anexo II — Evidencia del repositorio y prototipo

El repositorio registra 106 commits de código entre el 16/09/2026 y el 28/11/2026, más las correcciones y entregables de diciembre, organizados por historia de usuario (diseño, plan, implementación, revisión final). Contiene la app Android (`app/`), la web (`web/`), las Cloud Functions (`functions/`), las reglas de seguridad y la documentación (`docs/`). La web se publica en Firebase Hosting y la APK se genera con Gradle. Los doce entregables y sus fuentes están en `docs/entregables/`.

## 7. Anexo III — Referencias y fuentes consultadas

- Material de cátedra — Seminario de Sistemas, Escuela Da Vinci.
- Código Civil y Comercial de la Nación, arts. 2037 a 2072 (Propiedad Horizontal).
- Ley 941 de la Ciudad de Buenos Aires (Registro Público de Administradores de Consorcios): buenosaires.gob.ar/defensaconsumidor/administradores-de-consorcios.
- Ley 25.326 de Protección de Datos Personales.
- iProfesional — «Administradores de consorcios deberán mandar comprobantes de los gastos junto con expensas»: iprofesional.com/economia/410806.
- iProfesional — «Expensas en CABA aumentaron 25,7 % en un año…» (datos de ConsorcioAbierto, octubre de 2026): iprofesional.com/realestate/469355.
- DolarHoy — «La morosidad en expensas alcanza el 17 % en departamentos de CABA…» (2026).
- Dirección General de Estadística y Censos (GCBA) — informe sobre vivienda, Censo 2022: estadisticaciudad.gob.ar/eyc/wp-content/uploads/2024/07/ir_2024_1877.pdf.
- Infonegocios — nota sobre Octavo Piso y su cantidad de administraciones usuarias.
- Capterra — ficha de CONSO con precio publicado por unidad funcional.
- Fichas de App Store de ConsorcioAbierto, Octavo Piso, Consorcios en Red y AdminProp.
- Redconar — sitio oficial y página de precios: redconar.net.
- Documentación oficial de Firebase (precios y cuotas): firebase.google.com/pricing.
- API de Series de Tiempo — datos.gob.ar (serie 145.3_INGNACUAL_DICI_M_38).
- Mercado Pago Developers — Checkout Pro.

Las cifras de prensa se tomaron en diciembre de 2026; varias provienen de relevamientos de las propias plataformas del sector y conviene citarlas como orientativas.
