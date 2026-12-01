---
titulo: Diagrama de componentes
subtitulo: Los componentes de software de Consorcio Transparente —app Android, web y servicios de Firebase—, las interfaces que proveen y requieren y cómo se conectan.
---

## 1. Alcance y notación

Este documento describe los componentes de Consorcio Transparente en el commit `3491656`. Un componente es una unidad desplegable o reemplazable con interfaces bien definidas: una aplicación, un módulo dentro de ella o un servicio de la plataforma. Todos los componentes de este documento existen en el código; ninguno está sólo en la documentación.

Los diagramas usan la notación de componentes de UML expresada como diagramas de flujo:

- Un **recuadro agrupador** es un componente o paquete; los recuadros internos son sus partes.
- Un **hexágono** es una interfaz que un componente provee (por ejemplo, un repositorio o una función invocable).
- Una **flecha continua** indica que el origen requiere o usa al destino; su etiqueta nombra la interfaz o el protocolo.
- Una **flecha punteada** indica que el origen implementa (provee) la interfaz de destino.

Fuente: app/src/main/java/** · web/src/** · functions/index.js · firebase.json

## 2. Vista global

```mermaid
flowchart LR
    subgraph APK["App Android · com.consorciotransparente.app"]
        UIA["ui/ (Activities, Fragments,<br/>ViewModels, Adapters)"]
        REPOA{{"Interfaces de repositorio"}}
        FBA["Firebase*Repository"]
        MKA["Mock*Repository + MockDataStore"]
        UIA --> REPOA
        FBA -.-> REPOA
        MKA -.-> REPOA
    end
    subgraph WEB["Web · React + Vite"]
        PAG["pages/ + auth/"]
        HOOK["hooks/ (useX)"]
        LIB["lib/ (cálculos puros)"]
        CMP["components/ (Bento Grid)"]
        PAG --> HOOK
        PAG --> LIB
        PAG --> CMP
    end
    subgraph FB["Firebase"]
        AUTH["Authentication"]
        FS[("Firestore<br/>+ firestore.rules")]
        ST[("Storage<br/>+ storage.rules")]
        FCM["Cloud Messaging"]
        FN["Cloud Functions<br/>functions/index.js"]
        HOST["Hosting"]
    end
    MP["Mercado Pago"]
    GOB["datos.gob.ar"]
    FBA -- "SDK Android" --> AUTH
    FBA -- "SDK Android" --> FS
    FBA -- "SDK Android" --> ST
    FBA -- "httpsCallable" --> FN
    FBA -- "subscribeToTopic" --> FCM
    HOOK -- "Firebase JS SDK" --> AUTH
    HOOK -- "onSnapshot / setDoc" --> FS
    HOOK -- "uploadBytes" --> ST
    HOOK -- "httpsCallable" --> FN
    HOST -- "sirve" --> WEB
    FN -- "Admin SDK" --> FS
    FN -- "Admin SDK" --> FCM
    FN -- "REST" --> MP
    FN -- "REST" --> GOB
```

Figura 1. Componentes de las dos aplicaciones, la plataforma y los servicios externos.

| Componente | Ruta | Responsabilidad | Provee | Requiere | Tecnología |
|---|---|---|---|---|---|
| App Android | `app/` | Cliente móvil para Administrador e Inquilino | APK `com.consorciotransparente.app` (flavors `prod`/`mock`) | Firebase Auth, Firestore, Storage, Functions, FCM | Kotlin, MVVM |
| Web | `web/` | Cliente web para los dos roles, panel de gestión | SPA en `consorcio-transparente.web.app` | Firebase Auth, Firestore, Storage, Functions | React 19, Vite, Tailwind 4 |
| Reglas de Firestore | `firestore.rules` | Autorización e invariantes de negocio | Política de acceso por colección | Perfil del usuario en `users/{uid}` | Reglas v2 |
| Reglas de Storage | `storage.rules` | Control de subida de imágenes | Política por ruta | Sesión de Firebase Auth | Reglas v2 |
| Cloud Functions | `functions/` | Tareas programadas, pagos, IPC, avisos | 11 funciones (tabla de la sección 6) | Firestore, FCM, Mercado Pago, datos.gob.ar | Node.js 20 |
| Índices | `firestore.indexes.json` | Consultas compuestas | Índices de votaciones y pagos | — | JSON |
| Semilla del emulador | `web/scripts/seed-emulator.ts` | Datos de prueba para desarrollo | Edificio y usuarios de prueba | Emulador local | TypeScript + Admin SDK |

Fuente: firebase.json · app/build.gradle.kts · web/package.json · functions/package.json

## 3. Componentes de la app Android

```mermaid
flowchart TB
    subgraph PRES["Presentación (ui/)"]
        P1["Ingreso y navegación<br/>auth/ · MainActivity · dashboard/ · mas/"]
        P2["Gestión económica<br/>facturas/ HU-01 · pagos/ HU-03/04<br/>vecinos/ HU-03 · rendicion/"]
        P3["Participación<br/>votaciones/ HU-02 · muro/ HU-05<br/>perfil/ · cumpleanos/"]
        P4["Servicios del edificio<br/>reservas/ HU-06 · tickets/ HU-10<br/>proveedores/ HU-08 · protocolos/ HU-07<br/>building/ HU-09"]
        P5["common/<br/>ZoomableImageView · ImageLightbox"]
    end
    subgraph DATA["Datos (data/)"]
        RPV["RepositoryProvider<br/>(elige según USE_MOCK_DATA)"]
        IREP{{"13 interfaces XRepository"}}
        FIRE["13 FirebaseXRepository"]
        MOCK["13 MockXRepository<br/>+ MockDataStore"]
        MOD["model/<br/>17 data classes + 8 enums"]
    end
    subgraph UTIL["util/ y base"]
        RESO["Resource&lt;T&gt;"]
        BASE["BaseActivity + SimpleModePrefs"]
        PER2["Period · Birthdays"]
    end
    PRES -- "ViewModel(repo = RepositoryProvider.x)" --> RPV
    RPV --> IREP
    FIRE -.-> IREP
    MOCK -.-> IREP
    IREP --> MOD
    PRES --> UTIL
```

Figura 2. Paquetes de la app Android y sus dependencias.

| Componente | Paquete | Provee | Requiere |
|---|---|---|---|
| Autenticación | `ui/auth` | Ingreso y registro con código de edificio | `AuthRepository` |
| Contenedor principal | `MainActivity` | Menú inferior (Inicio, Facturas, Votar, Muro, Más); suscripción a tópicos | `NotificationRepository`, `AuthRepository` |
| Inicio | `ui/dashboard` | Saludo, estado «Al día», métricas o botones grandes (modo simple) | `DashboardRepository` |
| Facturas | `ui/facturas` | Lista de gastos y alta con foto obligatoria | `ExpenseRepository` |
| Votaciones | `ui/votaciones` | Lista, voto, resultados y alta de votaciones | `VoteRepository` |
| Muro | `ui/muro` | Muro aprobado, publicar, cola de moderación | `MuroRepository` |
| Reservas | `ui/reservas` | Franjas por espacio y día; reservar, editar, cancelar | `ReservationRepository`, `BuildingRepository` |
| Tickets | `ui/tickets` | Reportar y gestionar el ciclo completo; pago por Mercado Pago | `TicketRepository` |
| Pagos | `ui/pagos` | Pagar, Panel de cobros, Historial de pagos | `PaymentRepository`, `ResidentRepository` |
| Vecinos | `ui/vecinos` | Asignar montos de alquiler y expensas | `ResidentRepository` |
| Edificio | `ui/building` | Alta de edificio y configuración de cobros | `BuildingRepository` |
| Proveedores | `ui/proveedores` | Directorio, ficha con reseñas y alta | `ProviderRepository` |
| Protocolos | `ui/protocolos` | Guías de emergencia y teléfonos (contenido fijo, funciona sin conexión) | — |
| Rendición | `ui/rendicion` | Desglose mensual por categoría y exportación a PDF | `ExpenseRepository`, `FileProvider` |
| Perfil y cumpleaños | `ui/perfil`, `ui/cumpleanos` | Datos personales, foto y próximos cumpleaños | `ProfileRepository` |
| Visor de imágenes | `ui/common` | `showImageLightbox(url)` con zoom | Glide |
| Proveedor de repositorios | `data/repository/RepositoryProvider.kt` | Instancias reales o mock según el flavor | `BuildConfig.USE_MOCK_DATA` |

Fuente: app/src/main/java/com/consorciotransparente/app/** · AndroidManifest.xml

## 4. Puertos y adaptadores de datos (Android)

Cada interfaz de repositorio es un **puerto**: la capa de presentación sólo conoce la interfaz. Hay dos **adaptadores** por puerto, intercambiables sin tocar las pantallas.

```mermaid
flowchart LR
    VM["ViewModels"] --> P1{{"AuthRepository"}}
    VM --> P2{{"PaymentRepository"}}
    VM --> P3{{"TicketRepository"}}
    VM --> P4{{"… 10 más"}}
    F1["FirebaseAuthRepository"] -.-> P1
    M1["MockAuthRepository"] -.-> P1
    F2["FirebasePaymentRepository"] -.-> P2
    M2["MockPaymentRepository"] -.-> P2
    F3["FirebaseTicketRepository"] -.-> P3
    M3["MockTicketRepository"] -.-> P3
    F1 --> AUTH["Firebase Auth"]
    F2 --> FS[("Firestore")]
    F2 --> STO[("Storage")]
    F2 --> FN["Functions"]
    F3 --> FS
    F3 --> STO
    F3 --> FN
    M1 --> MDS["MockDataStore (memoria)"]
    M2 --> MDS
    M3 --> MDS
```

Figura 3. Puertos (interfaces) y adaptadores Firebase/Mock.

| Puerto | Adaptador Firebase usa | Adaptador Mock | Usado por |
|---|---|---|---|
| `AuthRepository` | Auth + `users` | Usuarios fijos `admin@mock.com`, `inquilino@mock.com` | Casi todos los ViewModels |
| `BuildingRepository` | `buildings` | Edificio «Edificio de prueba (mock)» | Configuración, Reservas, Pagar, Vecinos, Rendición |
| `DashboardRepository` | `buildings`, `expenses`, `votes` | Contadores en memoria | Inicio |
| `ExpenseRepository` | `expenses` + Storage `receipts/` | Lista en memoria | Facturas, Rendición |
| `VoteRepository` | `votes`, `responses` | Mapa de respuestas en memoria | Votaciones |
| `MuroRepository` | `posts` + Storage `posts/` | Lista en memoria | Muro, Moderación |
| `ReservationRepository` | `reservations` | Lista en memoria | Reservas |
| `TicketRepository` | `tickets` + Storage `tickets/` + `createTicketMercadoPagoPreference` | Pago inmediato simulado | Tickets |
| `PaymentRepository` | `payments`, `rentAdjustments` + Storage `payments/` + `createMercadoPagoPreference` | Marca `PAGADO` al instante | Pagar, Cobros, Historial |
| `ResidentRepository` | `users` del edificio | Lista en memoria | Vecinos, Cobros |
| `ProviderRepository` | `providers`, `reviews` | Lista en memoria | Proveedores |
| `ProfileRepository` | `users`, `residentProfiles` + Storage `profile_photos/` | Lista en memoria | Perfil, Cumpleaños |
| `NotificationRepository` | FCM `subscribeToTopic` | Sin operación | `MainActivity`, `MasFragment` |

Fuente: data/repository/*.kt · data/repository/mock/*.kt

## 5. Componentes de la web

```mermaid
flowchart LR
    subgraph ENTRY["Entrada"]
        MAINW["main.tsx"] --> APP["App.tsx<br/>BrowserRouter + rutas"]
    end
    subgraph AUTHW["auth/"]
        UA["useAuth"]
        RR["RequireRole"]
        HR["homeForRole"]
        LP["LoginPage"]
        RP["RegisterPage"]
    end
    subgraph PAGES["pages/"]
        ADM["Admin: Inicio, Unidades, Gastos,<br/>Votaciones, ModeracionMuro,<br/>TicketsAdmin, ProveedoresAdmin"]
        INQ["inquilino/: Facturas, Votar, Muro,<br/>Tickets, Reservas, Proveedores, Protocolos"]
        BOTH["Ambos: Rendicion, Perfil,<br/>Cumpleanos, Landing"]
    end
    subgraph HOOKS["hooks/ (14)"]
        H1["useBuilding · useBuildingResidents<br/>useExpenses · usePayments · useMyPayments<br/>useRentAdjustments · useVotes · usePosts<br/>useTickets · useReservations · useProviders<br/>useProfile · useResidentProfiles · useNotifications"]
    end
    subgraph LIBW["lib/"]
        L1["expensasLiquidacion · rendicion<br/>period · paymentFilter · birthdays<br/>categories · emergencyProtocols"]
    end
    subgraph COMPW["components/ (Bento Grid)"]
        C1["Layout · Card · Button · KpiCard<br/>StatusStamp · PageHeader · EmptyState<br/>Select · RadioGroup · Checkbox · Dropzone<br/>PeriodPicker · PublishPost · Lightbox · icons"]
    end
    FIREW["firebase.ts<br/>(conexión al emulador opcional)"]
    APP --> AUTHW
    APP --> PAGES
    PAGES --> HOOKS
    PAGES --> LIBW
    PAGES --> COMPW
    HOOKS --> FIREW
    UA --> FIREW
```

Figura 4. Módulos de la web.

| Componente | Archivos | Responsabilidad |
|---|---|---|
| Ruteo | `App.tsx` | 16 rutas; `MuroRoute`, `TicketsRoute` y `ProveedoresRoute` muestran una pantalla distinta según el rol en la misma URL. |
| Autenticación | `auth/useAuth.ts`, `RequireRole.tsx`, `homeForRole.ts`, `LoginPage.tsx`, `RegisterPage.tsx` | Sesión, perfil y guardas por rol; sin edificio asignado muestra un aviso. |
| Páginas de Administrador | `InicioPage`, `UnidadesPage`, `GastosPage`, `VotacionesPage`, `ModeracionMuroPage`, `TicketsAdminPage`, `ProveedoresAdminPage` | Panel de gestión. |
| Páginas de Inquilino | `pages/inquilino/*` (7) | Paridad de funciones con la app. |
| Páginas comunes | `RendicionPage`, `PerfilPage`, `CumpleanosPage`, `LandingPage` | Para los dos roles o para visitantes. |
| Hooks de datos | `hooks/*.ts` (14) | Suscripción en tiempo real (`onSnapshot`) y escrituras; devuelven `{ datos, loading, error }`. |
| Cálculos | `lib/*.ts` | Funciones puras: expensas por coeficiente, rendición por categoría, períodos, filtros de pago, cumpleaños. |
| Sistema de diseño | `components/*.tsx`, `styles/index.css` | Tarjetas modulares, paleta navy/pastel, controles accesibles a medida. |
| Conexión | `firebase.ts` | Inicializa el SDK; con `VITE_USE_EMULATOR=true` se conecta al emulador local. |

Fuente: web/src/App.tsx · web/src/** · web/README.md

## 6. Componentes de servidor (Cloud Functions)

```mermaid
flowchart LR
    subgraph SCH["Programadas (onSchedule)"]
        S1["closeExpiredVotes · cada 15 min"]
        S2["sendDueDateReminders · 09:00"]
        S3["sendBirthdayReminders · 09:00"]
        S4["deleteOldPosts · 03:00"]
        S5["applyMonthlyRentIpcIncrease · día 1"]
    end
    subgraph TRG["Disparadores de Firestore"]
        T1["onTicketCreated"]
        T2["onTicketStatusChanged"]
    end
    subgraph CALL["Invocables (onCall)"]
        C1{{"createMercadoPagoPreference"}}
        C2{{"createTicketMercadoPagoPreference"}}
        C3{{"applyManualRentIpcIncrease"}}
    end
    subgraph HTTP["HTTP pública (onRequest)"]
        W1{{"mercadoPagoWebhook"}}
    end
    SH["applyRentIncreaseToBuilding<br/>(idempotente por período)"]
    S5 --> SH
    C3 --> SH
    S5 --> GOB["datos.gob.ar"]
    C1 --> MP["Mercado Pago"]
    C2 --> MP
    W1 --> MP
    SCH --> FCM["FCM"]
    TRG --> FCM
    SCH --> FS[("Firestore")]
    CALL --> FS
    W1 --> FS
```

Figura 5. Las 11 Cloud Functions agrupadas por tipo de disparador.

| Función | Interfaz que provee | Quién la invoca | Requiere |
|---|---|---|---|
| `createMercadoPagoPreference` | `{ buildingId, period } → url` | `PaymentRepository` (Android), `useMyPayments` (web) | Secret `MERCADO_PAGO_ACCESS_TOKEN` |
| `createTicketMercadoPagoPreference` | `{ buildingId, ticketId } → url` | `TicketRepository` (Android), `TicketsPage` (web) | Mismo secret; ticket en `A_COBRAR` y del invocante |
| `applyManualRentIpcIncrease` | `{ percent } → resumen` | `UnidadesPage` (web, Administrador) | Rol Administrador |
| `mercadoPagoWebhook` | `POST /mercadoPagoWebhook` | Mercado Pago | Secrets de token y de firma |
| Programadas y disparadores | — | Cloud Scheduler / eventos de Firestore | Admin SDK, FCM |

Fuente: functions/index.js

## 7. Integraciones externas

| Sistema | Protocolo | Componente que integra | Datos intercambiados |
|---|---|---|---|
| Mercado Pago Checkout Pro | REST (SDK `mercadopago`) | `createMercadoPagoPreference`, `createTicketMercadoPagoPreference` | Ítem, monto calculado en el servidor, `external_reference`, URLs de retorno |
| Mercado Pago Webhooks | HTTPS POST con firma | `mercadoPagoWebhook` | Id del pago; se consulta el pago y se valida la firma |
| API Series de Tiempo (datos.gob.ar) | REST JSON, sin clave | `applyMonthlyRentIpcIncrease` | Serie `145.3_INGNACUAL_DICI_M_38`, último valor mensual |
| Firebase Cloud Messaging | Tópicos | Functions (envío) y `NotificationRepository` (suscripción) | Título y texto del aviso |
| Custom Tabs del navegador | Intent de Android | `PagarActivity`, `TicketDetailActivity` | URL de checkout |
| FileProvider + `ACTION_SEND` | Intent de Android | `RendicionCuentasActivity` | PDF de rendición de cuentas |

Fuente: functions/index.js · ui/pagos/PagarActivity.kt · ui/tickets/TicketDetailActivity.kt · AndroidManifest.xml

## 8. Componentes compartidos entre plataformas

Las dos aplicaciones no comparten código (Kotlin y TypeScript), pero sí **contratos**: la forma de cada documento de Firestore, las rutas de Storage, las franjas horarias, las categorías y los textos de estado. La regla de trabajo del proyecto es construir cada pantalla web leyendo el repositorio Kotlin equivalente y replicando colección, forma de documento y ruta de archivo, para que las dos cumplan las mismas reglas.

| Contrato | Android | Web |
|---|---|---|
| Forma de los documentos | `data/model/*.kt` | `src/types.ts` |
| Franjas de reserva | `TIME_SLOTS` en `ReservasViewModel.kt` | `TIME_SLOTS` en `ReservasPage.tsx` |
| Categorías de gasto | `ExpenseCategory` + `expense_categories` | `ExpenseCategory` + `lib/categories.ts` |
| Protocolos de emergencia | `EmergencyProtocols.kt` | `lib/emergencyProtocols.ts` |
| Visor de comprobantes | `ImageLightbox.kt` | `components/Lightbox.tsx` |
| Identidad visual | `res/values/themes.xml` («Bento Grid») | `styles/index.css` («Bento Grid») |

## 9. Diferencias entre la documentación y el código

1. El `README.md` de la raíz describe una versión anterior (HU-03, HU-04, HU-07 y HU-08 «sin pantalla»); el código las tiene implementadas.
2. `docs/arquitectura.md` menciona «dos callable»; el código tiene tres (`applyManualRentIpcIncrease` se agregó con el IPC).
3. La landing de la web habla de «administradores, encargados e inquilinos»; el rol Encargado se eliminó en la v3.
