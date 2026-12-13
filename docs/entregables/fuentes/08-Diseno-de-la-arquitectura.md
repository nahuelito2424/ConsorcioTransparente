---
titulo: Diseño de la arquitectura
subtitulo: Cómo está construido Consorcio Transparente: contexto, contenedores, capas, tecnologías, seguridad, integraciones y despliegue, tal como están en el código.
---

## 1. Alcance y método

Este documento describe la arquitectura de Consorcio Transparente tal como está construida en la rama `feature/correcciones-profe` (11/12/2026), después de las correcciones del docente. Cada afirmación se obtuvo de un archivo del repositorio, citado al pie de cada sección. Cuando un documento de diseño (`docs/*.md`, `docs/superpowers/specs/*`) y el código no coinciden, prevalece el código; las diferencias encontradas se listan en la sección 14.

Las vistas siguen el modelo **C4** (contexto y contenedores) y se complementan con la vista de capas, un flujo de punta a punta, el stack, la seguridad, las integraciones externas y el despliegue.

| Dato | Valor |
|---|---|
| Aplicaciones cliente | 2: app Android nativa (`app/`) y web (`web/`) |
| Backend | Firebase (sin servidor propio): Auth, Firestore, Storage, Cloud Messaging, Cloud Functions, Hosting |
| Cloud Functions | 11 (5 programadas, 2 disparadores de Firestore, 3 invocables, 1 HTTP pública) |
| Colecciones de Firestore | 13 (ver documento «DER») |
| Pantallas Android | 24 Activities + 5 Fragments |
| Rutas web | 16 (3 de acceso público + 13 con sesión) |
| Commits en el repositorio | 106 (16/09/2026 al 28/11/2026) |

Fuente: git log · app/src/main/AndroidManifest.xml · web/src/App.tsx · functions/index.js

## 2. Contexto del sistema (C4, nivel 1)

Consorcio Transparente es una plataforma de gestión de propiedad horizontal para edificios de CABA. Su propuesta de valor es la **transparencia** en el manejo de fondos comunes: ningún gasto se rinde sin comprobante, las decisiones se votan con un voto por unidad funcional y doble mayoría (art. 2060 CCyC) y la rendición de cuentas está disponible para todos los vecinos.

Hay tres roles: **Administrador** (la administración del consorcio, Ley 941 de CABA), **Propietario** (titular de la unidad funcional: paga las expensas, art. 2048 CCyC, y vota por su unidad; algunos integran el **consejo de propietarios**, art. 2064) e **Inquilino** (ocupante de la unidad: usa los servicios del edificio, pero no paga expensas al consorcio ni vota; el alquiler es un contrato privado con el propietario y el sistema no lo gestiona). Toda cuenta nace Inquilino y el Administrador asigna el rol Propietario. No hay superadministrador: el primer usuario que da de alta un edificio se convierte en su Administrador.

```mermaid
flowchart TB
    V["Visitante<br/>(sin sesión)"]
    P["Propietario<br/>paga expensas, vota por su unidad;<br/>consejo: controla la administración"]
    I["Inquilino<br/>reclama, reserva, publica"]
    A["Administrador<br/>gestiona gastos, cobros, votaciones,<br/>moderación y proveedores"]
    CT(["<b>Consorcio Transparente</b><br/>app Android + web<br/>sobre Firebase"])
    MP["Mercado Pago<br/>Checkout Pro + webhook"]
    FCM["Firebase Cloud Messaging<br/>notificaciones push"]
    V -- "ve la landing, se registra" --> CT
    P -- "usa" --> CT
    I -- "usa" --> CT
    A -- "administra" --> CT
    CT -- "crea preferencias de pago" --> MP
    MP -- "confirma pagos (webhook)" --> CT
    CT -- "envía avisos por tópico" --> FCM
    FCM -- "push" --> P
    FCM -- "push" --> I
    FCM -- "push" --> A
```

Figura 1. Contexto: actores y sistemas externos.

| Actor o sistema | Relación con Consorcio Transparente | Dónde se ve en el código |
|---|---|---|
| Visitante | Ve la landing pública, lee los términos y la política de privacidad y crea una cuenta (nace Inquilino) aceptándolos. | `web/src/pages/LandingPage.tsx`, `RegisterPage.tsx`, `RegisterActivity.kt` |
| Propietario | Paga las expensas, vota por su unidad con su coeficiente, publica, reserva, reclama; si integra el consejo, ve la recaudación y el fondo de reserva. | `web/src/pages/inquilino/*`, `ConsejoPage.tsx`, `ui/*` (Android) |
| Inquilino | Publica, reserva, reclama, consulta proveedores, protocolos y rendición. | `web/src/pages/inquilino/*`, `ui/*` (Android) |
| Administrador | Configura el edificio, asigna roles, coeficientes y montos, administra el fondo de reserva, carga gastos, aprueba pagos, crea votaciones, modera el muro, gestiona tickets y proveedores. | `web/src/pages/*Page.tsx` (panel), `ui/*` (Android) |
| Mercado Pago | Cobra expensas y reparaciones; avisa el resultado por webhook. | `createMercadoPagoPreference`, `createTicketMercadoPagoPreference`, `mercadoPagoWebhook` |
| Firebase Cloud Messaging | Entrega los avisos push a los tópicos del edificio, del staff y de cada usuario. | `NotificationRepository.kt`, `functions/index.js` |

Fuente: docs/especificacion-funcional.md (secciones 1 y 2) · functions/index.js

## 3. Contenedores (C4, nivel 2)

```mermaid
flowchart LR
    AND["<b>App Android</b><br/>Kotlin · Views + ViewBinding<br/>MVVM · flavors prod/mock"]
    WEB["<b>Web SPA</b><br/>React 19 · TypeScript · Vite<br/>Tailwind CSS v4"]
    subgraph Firebase["Proyecto Firebase consorcio-transparente"]
        AUTH["Firebase Authentication<br/>correo y contraseña"]
        FS[("Cloud Firestore<br/>13 colecciones<br/>firestore.rules")]
        ST[("Cloud Storage<br/>comprobantes y fotos<br/>storage.rules")]
        CF["Cloud Functions Gen 2<br/>Node.js 22 · 9 funciones"]
        FCM2["Cloud Messaging"]
        HOST["Firebase Hosting<br/>consorcio-transparente.web.app"]
    end
    MP2["Mercado Pago"]
    AND -- "SDK Android" --> AUTH
    AND --> FS
    AND --> ST
    AND -- "httpsCallable" --> CF
    AND -. "tópicos" .-> FCM2
    WEB -- "Firebase JS SDK" --> AUTH
    WEB --> FS
    WEB --> ST
    WEB -- "httpsCallable" --> CF
    WEB -- "build publicado en" --> HOST
    CF -- "Admin SDK" --> MP2
    MP2 -. "webhook" .-> CF
```

Figura 2. Contenedores: dos clientes sobre el mismo proyecto de Firebase, sin backend propio.

| Contenedor | Tecnología | Responsabilidad |
|---|---|---|
| App Android | Kotlin 2.0.21, AGP 8.11, `minSdk 24`, `targetSdk 36` | Cliente móvil para los tres roles; único cliente con el ciclo completo de tickets y la aprobación de comprobantes. |
| Web | React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7 | Cliente web para los tres roles; único con el panel de Unidades, el cálculo de expensas, el fondo de reserva y el panel del consejo. |
| Firebase Authentication | Correo y contraseña | Identidad de los usuarios; el `uid` es la clave de `users/{uid}`. |
| Cloud Firestore | Base documental | Datos de negocio; las reglas son la capa de autorización. |
| Cloud Storage | Archivos | Imágenes de comprobantes, tickets, publicaciones y perfiles. |
| Cloud Functions | Node.js 22, `firebase-functions` 6, `firebase-admin` 12 | Lógica que no puede depender del cliente: tareas programadas, montos calculados en el servidor y el webhook de pagos. |
| Cloud Messaging | Tópicos FCM | Notificaciones push a la app Android. |
| Firebase Hosting | Estático + reescritura SPA | Publica `web/dist` en `consorcio-transparente.web.app`. |

Fuente: app/build.gradle.kts · gradle/libs.versions.toml · web/package.json · functions/package.json · firebase.json

## 4. Estilo arquitectónico

**Cliente grueso sobre Backend as a Service (BaaS).** No hay un servidor de aplicación propio: los clientes leen y escriben directamente en Firestore y Storage con los SDK oficiales. Esto obliga a que la seguridad no dependa del cliente: **toda regla de negocio con consecuencias reales está reforzada en `firestore.rules` o en una Cloud Function**, nunca solamente en la pantalla. Es la «regla de oro» declarada en `docs/arquitectura.md`.

Dentro de la app Android, el estilo es **MVVM en capas** (vista → ViewModel → repositorio → Firebase) con el patrón **Repository** e implementaciones intercambiables (real/mock). La web usa **componentes funcionales y hooks**, sin capa de repositorio.

### 4.1 Decisiones que definen el estilo

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Firebase como backend único | Servidor propio (Node + base relacional) | Una sola persona desarrolla; Firebase da autenticación, base, archivos, push y funciones sin operar servidores. |
| Seguridad en `firestore.rules` | Validar sólo en el cliente | Un cliente modificado o una llamada directa a la API no puede saltear las reglas. |
| Montos de pago calculados en el servidor | Confiar en el monto que manda la app | `createMercadoPagoPreference` lee `expensesAmount` del perfil y exige rol Propietario; el cliente no envía el importe. |
| Ids con significado (`uid_periodo`, `espacio_fecha_franja`, `responses/{uid}`) | Transacciones o consultas previas | La unicidad la garantiza Firestore al rechazar un documento que ya existe. |
| Sin capa de dominio ni DI en Android | Clean Architecture + Hilt/Koin | Alcance de MVP; `RepositoryProvider` alcanza para elegir real o mock. |
| Web sin librería de componentes | Material UI, Bootstrap | Identidad visual propia («Bento Grid») compartida con Android. |

Fuente: docs/arquitectura.md (secciones 2, 3 y 4) · CLAUDE.md

## 5. Capas y responsabilidades

```mermaid
flowchart TB
    subgraph Android["App Android"]
        direction TB
        V1["Vista<br/>Activity / Fragment + ViewBinding"]
        VM["ViewModel<br/>LiveData&lt;Resource&lt;T&gt;&gt; · viewModelScope"]
        RP["Repositorio<br/>interfaz + Firebase/Mock"]
        V1 --> VM --> RP
    end
    subgraph Web["Web"]
        direction TB
        PG["Página<br/>componente React + RequireRole"]
        HK["Hook<br/>useX() con onSnapshot"]
        LB["lib/<br/>cálculos puros con tests"]
        PG --> HK
        PG --> LB
    end
    subgraph Servidor["Firebase"]
        direction TB
        RU["firestore.rules / storage.rules<br/>autorización e invariantes"]
        DB[("Firestore + Storage")]
        FN["Cloud Functions<br/>tareas programadas, pagos, cierre de votaciones"]
        RU --> DB
        FN --> DB
    end
    RP --> RU
    HK --> RU
    RP --> FN
    HK --> FN
```

Figura 3. Capas de cada cliente y de la plataforma.

| Capa | Android | Web | Qué no hace |
|---|---|---|---|
| Presentación | `ui/<función>/*Activity.kt`, `*Fragment.kt`, adapters, layouts XML | `src/pages/*.tsx`, `src/components/*.tsx` | No habla con Firebase. |
| Estado / orquestación | `*ViewModel.kt` con `Resource<T>` | Estado de React dentro de cada hook | No guarda datos persistentes. |
| Acceso a datos | `data/repository/*Repository.kt` | `src/hooks/use*.ts` | No decide permisos (eso lo hacen las reglas). |
| Cálculo puro | `util/Period.kt`, `util/Birthdays.kt` | `src/lib/*.ts` (expensas, rendición, períodos, cumpleaños) | No accede a la red. |
| Autorización | — | — | Vive en `firestore.rules` y `storage.rules`. |
| Lógica de servidor | — | — | Vive en `functions/index.js`. |

Fuente: docs/arquitectura.md · web/src/** · app/src/main/java/**

## 6. Flujo de una petición: pagar expensas con Mercado Pago

Este es el flujo más completo del sistema porque cruza los dos clientes, las reglas, una función invocable, un sistema externo y el webhook.

```mermaid
sequenceDiagram
    autonumber
    actor I as Propietario
    participant C as App / Web
    participant F as createMercadoPagoPreference
    participant DB as Firestore
    participant MP as Mercado Pago
    participant W as mercadoPagoWebhook
    I->>C: «Pagar con Mercado Pago»
    C->>F: httpsCallable({ buildingId, period })
    F->>DB: lee users/{uid} (rol PROPIETARIO, expensesAmount)
    F->>DB: crea payments/{uid}_{period} (MERCADO_PAGO, A_VERIFICAR)
    F->>MP: crea preferencia (external_reference = buildingId_uid_period)
    MP-->>F: init_point (URL de checkout)
    F-->>C: URL
    C->>MP: abre Checkout Pro (Custom Tab / pestaña)
    I->>MP: paga
    MP->>W: POST notificación de pago
    W->>W: valida la firma (WebhookSignatureValidator), sólo se registra
    W->>MP: consulta el pago
    W->>DB: payments/{id}.status = PAGADO
    C->>DB: al volver, recarga el estado
    DB-->>C: «Pagado el … por …»
```

Figura 4. Pago de expensas con Mercado Pago (HU-03 + HU-04).

Puntos de diseño del flujo:

- **El monto nunca viaja desde el cliente.** La función lo calcula con los datos del perfil, que el propio usuario no puede modificar (la regla de `users/{uid}` le prohíbe cambiar `role`, `expensesAmount`, `coefficient` y `councilMember`). Ejecutado en el emulador: CF-01 a CF-08 del documento «Casos de prueba».
- **Un pago por propietario y período.** El id `{uid}_{period}` impide duplicados; si se cierra el checkout sin pagar, reintentar reutiliza el mismo documento.
- **El webhook es la única fuente de verdad del «PAGADO»** por Mercado Pago; el Administrador no interviene. Por transferencia, en cambio, el Administrador aprueba o rechaza el comprobante desde el Panel de cobros (Android).
- El mismo webhook atiende los pagos de reparaciones: rutea por el prefijo de `external_reference` (`ticket_…`) hacia `resolveTicketPayment`, que marca el ticket como `RESUELTO`.

Fuente: functions/index.js (createMercadoPagoPreference, mercadoPagoWebhook, resolveRentPayment, resolveTicketPayment) · ui/pagos/PagarViewModel.kt · web/src/hooks/useMyPayments.ts

## 7. Stack tecnológico

### 7.1 App Android

| Componente | Versión | Uso |
|---|---|---|
| Kotlin | 2.0.21 | Lenguaje |
| Android Gradle Plugin | 8.11.0 | Build; requiere Java 17 (JBR de Android Studio) |
| SDK | `minSdk 24`, `compileSdk`/`targetSdk 36` | Android 7.0 en adelante |
| AndroidX AppCompat / Material | 1.7.1 / 1.12.0 | Componentes de interfaz |
| Lifecycle (ViewModel, LiveData) | 2.8.7 | MVVM |
| Navigation Component | 2.8.5 | Menú inferior |
| Firebase BoM | 33.7.0 | Auth, Firestore, Storage, Messaging, Functions |
| Kotlin Coroutines (play-services) | 1.9.0 | `.await()` sobre las `Task` de Firebase |
| Glide | 4.16.0 | Carga de imágenes |
| AndroidX Browser | 1.8.0 | Custom Tabs para el checkout de Mercado Pago |
| `android.graphics.pdf.PdfDocument` | nativo | PDF de rendición de cuentas |

### 7.2 Web

| Componente | Versión | Uso |
|---|---|---|
| React / React DOM | 19.3 | Interfaz |
| TypeScript | 6.0 | Tipado |
| Vite | 8.3 | Servidor de desarrollo y build |
| Tailwind CSS | 4.3 (`@tailwindcss/vite`) | Estilos; tokens en `src/styles/index.css` |
| React Router DOM | 7.18 | Ruteo y guardas por rol |
| Firebase JS SDK | 13.1 | Auth, Firestore, Storage, Functions |
| Vitest | 5.0 | Tests unitarios |
| `@firebase/rules-unit-testing` | 6.0 | Tests de reglas contra el emulador |
| oxlint | 1.88 | Linter |

### 7.3 Servidor (Cloud Functions)

| Componente | Versión | Uso |
|---|---|---|
| Node.js | 20 | Entorno de ejecución |
| `firebase-functions` | 6.x (Gen 2) | `onSchedule`, `onDocumentCreated/Updated`, `onCall`, `onRequest` |
| `firebase-admin` | 12.x | Acceso privilegiado a Firestore y FCM |
| `mercadopago` | 3.x | Preferencias, consulta de pagos y validación de firma del webhook |

Fuente: gradle/libs.versions.toml · app/build.gradle.kts · web/package.json · functions/package.json

## 8. Seguridad

### 8.1 Autenticación

Firebase Authentication con correo y contraseña en los dos clientes. La sesión la mantiene el SDK. El rol **no** está en el token: se lee de `users/{uid}.role` en cada regla (`myProfile().role`).

### 8.2 Autorización (reglas de Firestore)

Las reglas definen siete funciones auxiliares (`isSignedIn`, `myProfile`, `myRole`, `isAdmin`, `belongsToBuilding`, `isOwner`, `isCouncilMember`) y aplican estas invariantes:

| Invariante | Regla |
|---|---|
| Aislamiento entre edificios | Toda subcolección de `buildings/{id}` exige `belongsToBuilding(id)`. |
| Un vecino no ve datos financieros ajenos | `users/{uid}`: sólo lo lee el propio usuario o el Administrador de su edificio. |
| Nadie se cambia el rol ni el monto | El propio usuario no puede modificar `role`, `expensesAmount`, `coefficient` ni `councilMember`; toda cuenta se crea `INQUILINO`. |
| *Bootstrap* del Administrador | Un `INQUILINO` sin edificio puede pasar a `ADMINISTRADOR` sólo al asignarse el edificio que acaba de crear. |
| Gasto verificado con comprobante (HU-01) | `create` de `expenses` con `status == "VERIFICADO"` exige `receiptUrl` no vacío. |
| Un voto por unidad (HU-02, art. 2060 CCyC) | `responses/{voterUid}` exige `voterUid == request.auth.uid`, rol `PROPIETARIO` con coeficiente y que el coeficiente del voto sea el del perfil; no se puede editar ni borrar. |
| Votación con 2+ opciones | `options.size() >= 2`, sólo Administrador. |
| Moderación previa (HU-05) | Una publicación sólo se crea `PENDIENTE`; el autor no puede aprobarla. |
| Sin doble reserva (HU-06) | El id `{espacio}_{fecha}_{franja}` hace que la segunda reserva choque. |
| Cancelación con 24 h (HU-06) | El autor sólo borra su reserva si `request.time + 24 h` es anterior al inicio de la franja (DEF-03). |
| Pago por transferencia íntegro | Sólo el `PROPIETARIO` paga; el monto debe ser `expensesAmount` del propio perfil y el id `{uid}_{periodo}`. |
| Fondo de reserva auditable (art. 2050 CCyC) | `reserveFundMovements`: sólo el Administrador escribe y todo `RETIRO` exige comprobante; lo lee todo el edificio. |
| Consejo de propietarios | `isCouncilMember()` permite leer los pagos del edificio, sin escribir. |
| Proveedores | Lectura para cualquier usuario con sesión; escritura sólo Administrador. |

### 8.3 Archivos y datos personales

- `storage.rules`: sesión obligatoria, menos de 8 MB, sólo `image/*`; la foto de perfil sólo la escribe su dueño.
- Ley 25.326: los datos de pago nunca pasan por los servidores propios; el cobro se delega al Checkout Pro de Mercado Pago.
- Los perfiles públicos (`residentProfiles`) no incluyen teléfono, montos ni piso/letra; el año de nacimiento no se muestra en Cumpleaños.
- Los secretos de Mercado Pago (`MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET`) se guardan con `firebase functions:secrets:set`, fuera del repositorio.
- `app/google-services.json` y `web/.env` con credenciales reales no se versionan con valores productivos (plantillas en el repo).

### 8.4 Verificación de las reglas

`web/tests/firestore-rules.test.ts` prueba 55 casos de las reglas contra el emulador real de Firestore; la última corrida (11/12/2026) pasó completa. Ver el documento «Casos de prueba».

Fuente: firestore.rules · storage.rules · web/tests/firestore-rules.test.ts · README.md (secrets)

## 9. Persistencia

- **Firestore** como base principal, con el modelo documentado en el DER. Índices compuestos en `firestore.indexes.json` para la consulta de votaciones vencidas y el historial de pagos.
- **Caché offline**: la app Android habilita la caché persistente de Firestore en `ConsorcioApp` (flavor `prod`), así que las pantallas ya visitadas se pueden consultar sin conexión.
- **Tiempo real**: la web usa `onSnapshot` en sus hooks, así que los cambios (un pago aprobado, una publicación moderada) aparecen sin recargar.
- **Datos en memoria**: el flavor `mock` reemplaza Firestore por `MockDataStore`, que se reinicia al cerrar la app.
- **Emulador**: en desarrollo, la web corre contra el Firebase Local Emulator Suite (Auth 9099, Firestore 8080, Storage 9199, Functions 5001) con un script de semilla.

Fuente: firestore.indexes.json · ConsorcioApp.kt · web/src/hooks/*.ts · firebase.json (emulators) · web/scripts/seed-emulator.ts

## 10. Integraciones y procesos de servidor

| Función | Tipo | Disparador | Qué hace |
|---|---|---|---|
| `closeExpiredVotes` | `onSchedule` | Cada 15 minutos | Cierra votaciones vencidas, computa la doble mayoría (`tallyDoubleMajority`), guarda `finalCounts`, `finalCoefficients` y `approvedIndex` y avisa el resultado al tópico del edificio. |
| `sendDueDateReminders` | `onSchedule` | Todos los días 09:00 | Avisa cuando faltan `reminderDaysBefore` días para el vencimiento de las expensas. |
| `sendBirthdayReminders` | `onSchedule` | Todos los días 09:00 | Avisa al edificio quién cumple años hoy. |
| `deleteOldPosts` | `onSchedule` | Todos los días 03:00 | Borra publicaciones del muro con más de 30 días. |
| `onTicketCreated` | `onDocumentCreated` | Alta de un ticket | Avisa al tópico `building_{id}_staff`. |
| `onTicketStatusChanged` | `onDocumentUpdated` | Cambio de `status` de un ticket | Avisa al tópico `user_{uid}` de quien reportó. |
| `createMercadoPagoPreference` | `onCall` | Botón «Pagar con Mercado Pago» | Crea el pago `A_VERIFICAR` y la preferencia de Checkout Pro. |
| `createTicketMercadoPagoPreference` | `onCall` | Botón de pago en un ticket `A_COBRAR` | Crea la preferencia para que pague quien reportó. |
| `mercadoPagoWebhook` | `onRequest` (HTTP pública) | Notificación de Mercado Pago | Consulta el pago a Mercado Pago (la firma se valida y se registra) y marca el pago o el ticket como resuelto. |

### Tópicos de notificación

| Tópico | Quién se suscribe | Mensajes |
|---|---|---|
| `building_{buildingId}` | Todos los miembros del edificio | Cierre de votaciones, vencimientos, cumpleaños |
| `building_{buildingId}_staff` | Sólo el Administrador | Ticket nuevo |
| `user_{uid}` | Cada usuario | Cambio de estado de su ticket |

La app se suscribe en `MainActivity.onResume` (pide el permiso `POST_NOTIFICATIONS` en Android 13+) y se desuscribe al cerrar sesión desde `MasFragment`.

Fuente: functions/index.js · data/repository/NotificationRepository.kt · MainActivity.kt

## 11. Despliegue

```mermaid
flowchart LR
    DEV["Repositorio git<br/>main / develop"] --> B1["./gradlew assembleProdDebug<br/>o assembleMockDebug"]
    DEV --> B2["npm run build<br/>(tsc -b && vite build)"]
    DEV --> B3["firebase deploy --only<br/>firestore:rules,firestore:indexes,storage"]
    DEV --> B4["firebase deploy --only functions<br/>(plan Blaze + secrets)"]
    B1 --> APK["APK Android<br/>com.consorciotransparente.app<br/>versión 0.1.0"]
    B2 --> DIST["web/dist"] --> H["firebase deploy --only hosting<br/>consorcio-transparente.web.app"]
    B3 --> P["Proyecto Firebase"]
    B4 --> P
    H --> P
```

Figura 5. Artefactos y comandos de despliegue.

| Artefacto | Comando | Destino |
|---|---|---|
| APK de producción | `./gradlew assembleProdDebug` | Instalación directa (`app-prod-debug.apk`) |
| APK de demostración | `./gradlew assembleMockDebug` | Sin Firebase; usuarios `admin@mock.com` / `inquilino@mock.com` |
| Web | `npm run build` + `firebase deploy --only hosting` | Firebase Hosting (reescritura de todas las rutas a `index.html`) |
| Reglas e índices | `firebase deploy --only firestore:rules,firestore:indexes,storage` | Proyecto Firebase |
| Cloud Functions | `firebase deploy --only functions` | Requiere plan Blaze y los dos secretos de Mercado Pago |

Ramas: `main` (producción) y `develop` (integración); el trabajo diario se hace en `develop` o en ramas de función.

Fuente: README.md · CLAUDE.md · firebase.json · web/package.json

## 12. Configuración por entorno

| Parámetro | Dónde | Efecto |
|---|---|---|
| `USE_MOCK_DATA` | `app/build.gradle.kts` (product flavor) | `true` en `mock`: repositorios en memoria; `false` en `prod`: Firebase real. |
| `google-services.json` | `app/` | Conecta la app con el proyecto de Firebase. |
| `VITE_FIREBASE_*` | `web/.env` | Configuración del SDK web. |
| `VITE_USE_EMULATOR` | `web/.env` | `true` conecta Auth, Firestore, Storage y Functions al emulador local. |
| `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` | Secret Manager (Firebase) | Credenciales de Mercado Pago para las funciones. |
| Modo simple | `SharedPreferences` del dispositivo | Letra 1,3× y texto secundario en negro (accesibilidad). |

Fuente: app/build.gradle.kts · web/.env.example · web/src/firebase.ts · util/SimpleModePrefs.kt

## 13. Decisiones de arquitectura

| # | Decisión | Fecha | Consecuencia |
|---|---|---|---|
| ADR-01 | Firebase como backend sin servidor propio | 16/09/2026 | Desarrollo rápido; la seguridad depende de reglas bien escritas y probadas. |
| ADR-02 | Flavor `mock` con repositorios en memoria | 19/10/2026 | Se puede demostrar la app sin proyecto de Firebase. |
| ADR-03 | Mercado Pago Checkout Pro + webhook | 21/10/2026 | Ningún dato de tarjeta toca el sistema; el monto se calcula en el servidor. |
| ADR-04 | Web sobre el mismo proyecto de Firebase | 22/10/2026 | Paridad de funciones sin duplicar backend; cada pantalla web replica la forma de documento de Android. |
| ADR-05 | Eliminar el rol Encargado | 10/11/2026 | No había permisos que lo distinguieran del Administrador. |
| ADR-06 | Sacar la alícuota y volver a montos manuales | 11/11/2026 | Se borraron `units` y `liquidaciones`; luego el coeficiente volvió en `users`. |
| ADR-07 | Alquiler actualizado por IPC en el servidor | 28/11/2026 | **Revertida** por ADR-09. |
| ADR-08 | Expensas = gastos verificados × coeficiente + imputados | 28/11/2026 | Cálculo puro con tests (`lib/expensasLiquidacion.ts`); sólo gastos con comprobante entran. |
| ADR-09 | Dominio de propiedad horizontal: sin alquiler, roles Propietario e Inquilino, voto por unidad con doble mayoría | 11/12/2026 | Corrección del docente. El consorcio no cobra alquiler (se quitaron `rentAmount`, `rentAdjustments` y las funciones de IPC); paga y vota el propietario (arts. 2048 y 2060 CCyC); consejo como marca sobre el propietario. |
| ADR-10 | Fondo de reserva como porcentaje de la expensa | 11/12/2026 | El aporte se calcula con la expensa y se registra en `reserveFundMovements` con id = período (recalcular no duplica); retiros con comprobante. |
| ADR-11 | Términos y política de privacidad en un solo origen | 11/12/2026 | Los markdown de `web/src/legal/` los sirven la web y la APK (como assets); la aceptación queda en el perfil con versión y fecha. |

Fuente: git log · docs/roadmap.md

## 14. Limitaciones y diferencias entre la documentación y el código

1. **Sin tests unitarios en Android**: las carpetas `test`/`androidTest` están vacías; la app se verifica con recorridos automatizados por adb, con datos en memoria y contra el Emulator Suite (`pruebas/apk-emulador.py`).
2. **Mercado Pago en producción, con alcance acotado**: el pago de expensas se probó de punta a punta sobre lo publicado, con credenciales de prueba de Mercado Pago (checkout real, pago aprobado, aviso al webhook y expensas en «Pagado»; documento «Casos de prueba», sección 5.6). Esa prueba encontró DEF-08: el panel de Mercado Pago no deja ver la clave secreta del webhook, así que el webhook confirma cada pago consultándolo a la API en lugar de exigir la firma (sección 6). No se probaron en producción el pago de un reclamo ni el pago iniciado desde la APK.
3. **Recordatorio de vencimiento simplificado**: compara sólo el número de día; en un mes con menos días que el día configurado no se dispara.
4. **Asimetrías entre plataformas** (decididas, no olvidos): el ciclo completo de tickets y la aprobación de comprobantes están sólo en Android; Unidades, el cálculo de expensas, el fondo de reserva, el panel del consejo y la derivación de reclamos sólo en la web.
5. **Documentación**: las diferencias de la versión 1.0 (README y landing) se corrigieron.
6. **Código heredado**: `Liquidacion.kt` y `getLatestLiquidacionTenants` leen una colección eliminada.
7. **Inscripción de la base de datos** (Ley 25.326): los términos y la política están publicados, pero la inscripción ante la AAIP es un trámite del responsable, previo a operar con datos reales (documento «Marco legal»).
