---
titulo: Diagrama de clases
subtitulo: Las clases de la app Android (Kotlin) organizadas por capa —modelo, repositorios, ViewModels y vistas— y los módulos equivalentes de la web, con sus atributos, métodos y relaciones.
---

## 1. Alcance y convenciones

Este documento describe las clases del código de Consorcio Transparente en la rama `feature/correcciones-profe` (11/12/2026), después de las correcciones del docente. El centro del análisis es la **app Android** (`app/src/main/java/com/consorciotransparente/app/`), que es donde el sistema está modelado con clases. La web (`web/src/`) está escrita en React con funciones y *hooks*, no con clases; sus tipos y módulos equivalentes se describen en la sección 9 para mostrar que las dos plataformas comparten el mismo modelo.

La arquitectura de la app es **MVVM en tres capas**, sin capa de dominio ni inyección de dependencias (decisión de alcance documentada en `docs/arquitectura.md`): la **vista** (`Activity`/`Fragment`) observa a un **ViewModel**, que pide datos a un **repositorio**, que habla con Firebase. Los modelos son `data class` que se mapean 1 a 1 con documentos de Firestore.

| Elemento | Cantidad | Dónde |
|---|---|---|
| Clases de modelo (`data class`) | 19 | `data/model/` (sección 4) |
| Enumeraciones | 7 | `data/model/` (sección 4) |
| Interfaces de repositorio | 13 | `data/repository/` (sección 5) |
| Implementaciones Firebase | 13 | `data/repository/Firebase*Repository.kt` |
| Implementaciones Mock (datos en memoria) | 13 + `MockDataStore` | `data/repository/mock/` |
| ViewModels | 26 | `ui/<función>/` (sección 6) |
| Activities y Fragments | 30 (25 + 5) | `ui/<función>/` y `MainActivity` (sección 7) |
| Adapters de listas | 12 | `ui/<función>/*Adapter.kt` |
| Utilitarios y clases de soporte | 9 | `util/`, `ui/common/`, `ConsorcioApp` (sección 8) |

### Notación

- Visibilidad: `+` pública, `-` privada, `#` protegida. Los atributos de un `data class` son públicos y de solo lectura (`val`).
- Relaciones: **herencia** (triángulo lleno), **realización** de una interfaz (triángulo con línea punteada), **composición** (rombo lleno), **asociación** (flecha continua) y **dependencia** (flecha punteada).
- Un método `suspend` se marca así porque es una corrutina de Kotlin: se ejecuta sin bloquear el hilo de la interfaz.
- Por legibilidad, los diagramas muestran una selección de miembros; la lista completa está en las tablas.

Fuente: docs/arquitectura.md (secciones 2 y 7) · CLAUDE.md (Stack y convenciones)

## 2. Vista general por capas

```mermaid
classDiagram
    direction TB
    class BaseActivity {
        <<abstract>>
        #attachBaseContext(Context)
        #onCreate(Bundle)
    }
    class VotacionesFragment
    class VoteDetailActivity
    class VoteDetailViewModel {
        +state LiveData~Resource~
        +submitState LiveData~Resource~
        +load(buildingId, voteId)
        +submitVote(buildingId, voteId, optionIndex)
    }
    class VoteRepository {
        <<interface>>
        +listVotes(buildingId) List~VoteTopic~
        +submitVote(buildingId, voteId, uid, optionIndex, coefficient)
        +getResultCounts(buildingId, voteId, optionCount) IntArray
    }
    class FirebaseVoteRepository
    class MockVoteRepository
    class RepositoryProvider {
        <<object>>
        +vote VoteRepository
    }
    class VoteTopic {
        +id String
        +title String
        +options List~String~
        +closesAt Date
        +isClosed Boolean
    }
    class Resource~T~ {
        <<sealed>>
    }
    BaseActivity <|-- VoteDetailActivity
    VoteDetailActivity ..> VoteDetailViewModel : observa
    VotacionesFragment ..> VoteDetailActivity : abre
    VoteDetailViewModel --> VoteRepository : usa
    VoteDetailViewModel ..> Resource~T~ : expone
    VoteRepository <|.. FirebaseVoteRepository
    VoteRepository <|.. MockVoteRepository
    RepositoryProvider --> VoteRepository : elige implementación
    VoteRepository ..> VoteTopic : devuelve
```

Figura 1. Las cuatro capas con una función completa (Votaciones, HU-02). Todas las demás funciones repiten exactamente esta estructura.

El patrón se repite en cada función: la vista hereda de `BaseActivity` (o es un `Fragment` del menú inferior), crea su ViewModel con `by viewModels()`, y el ViewModel toma su repositorio como **valor por defecto del constructor**, resuelto por `RepositoryProvider`:

```
class VoteDetailViewModel(
    private val repo: VoteRepository = RepositoryProvider.vote
) : ViewModel()
```

`RepositoryProvider` decide entre la implementación real (`FirebaseVoteRepository`) y la de datos en memoria (`MockVoteRepository`) leyendo `BuildConfig.USE_MOCK_DATA`, que fija el *product flavor* con el que se compiló el APK (`prod` o `mock`).

Fuente: ui/votaciones/*.kt · data/repository/RepositoryProvider.kt · app/build.gradle.kts (productFlavors)

## 3. Diagramas por contexto

### 3.1 Modelo de datos

```mermaid
classDiagram
    direction TB
    class User {
        +uid String
        +fullName String
        +email String
        +role String
        +buildingId String
        +phone String
        +photoUrl String
        +birthDate Date
        +expensesAmount Double
        +coefficient Double
        +councilMember Boolean
        +roleEnum() Role
    }
    class Role {
        <<enumeration>>
        ADMINISTRADOR
        PROPIETARIO
        INQUILINO
        +fromString(value)$ Role
    }
    class Building {
        +id String
        +name String
        +address String
        +chargesExpenses Boolean
        +expensesDueDay Int
        +reminderDaysBefore Int
        +amenities List~String~
        +adminUid String
        +cbu String
        +alias String
    }
    class Expense {
        +id String
        +description String
        +category String
        +amount Double
        +receiptUrl String
        +status String
        +imputedToUid String
        +isVerified Boolean
    }
    class Payment {
        +id String
        +uid String
        +period String
        +breakdown Map
        +amount Double
        +method String
        +status String
        +receiptUrl String
    }
    class ExpensasLiquidacion {
        +uid String
        +period String
        +share Double
        +reserveContribution Double
        +individual Double
        +total Double
        +reserveFundPercent Double
    }
    class ResidentProfile {
        +uid String
        +fullName String
        +photoUrl String
        +birthDate Date
    }
    User ..> Role : roleEnum()
    Building "1" o-- "0..*" User : buildingId
    Building "1" *-- "0..*" Expense
    Building "1" *-- "0..*" Payment
    Building "1" *-- "0..*" ExpensasLiquidacion
    Building "1" *-- "0..*" ResidentProfile
    User "1" --> "0..*" Payment : uid
```

Figura 2. Modelo: usuarios, edificio y finanzas.

```mermaid
classDiagram
    direction TB
    class VoteTopic {
        +id String
        +title String
        +description String
        +options List~String~
        +closesAt Date
        +isClosed Boolean
        +createdByUid String
        +totalUnits Int
        +totalCoefficient Double
    }
    class VoteResponse {
        +uid String
        +optionIndex Int
        +coefficient Double
        +votedAt Date
    }
    class VoteTally {
        +options List~OptionResult~
        +votedUnits Int
        +approvedIndex Int
        +tallyVote(responses, optionCount, totalUnits, totalCoefficient)$ VoteTally
    }
    class Post {
        +id String
        +title String
        +body String
        +imageUrl String
        +status String
        +authorUid String
        +authorName String
    }
    class Reservation {
        +id String
        +spaceName String
        +date String
        +timeSlot String
        +reservedByUid String
        +reservedByName String
    }
    class Ticket {
        +id String
        +category String
        +description String
        +photoUrl String
        +status String
        +budgetAmount Double
        +purchaseReceiptUrl String
        +paymentReceiptUrl String
        +mercadoPagoPaymentId String
        +reportedByUid String
    }
    class Provider {
        +id String
        +name String
        +category String
        +phone String
    }
    class ProviderReview {
        +id String
        +authorUid String
        +comment String
        +stars Int
        +expenseId String
    }
    class TicketStatus {
        <<enumeration>>
        REPORTADO
        EN_PRESUPUESTO
        A_COBRAR
        RESUELTO
    }
    class PostStatus {
        <<enumeration>>
        PENDIENTE
        APROBADO
        RECHAZADO
    }
    VoteTopic "1" *-- "0..*" VoteResponse : responses
    VoteTally ..> VoteResponse : doble mayoría
    Provider "1" *-- "0..*" ProviderReview : reviews
    Ticket ..> TicketStatus
    Post ..> PostStatus
```

Figura 3. Modelo: participación (votaciones, muro) y servicios (reservas, tickets, proveedores).

### 3.2 Repositorios

```mermaid
classDiagram
    direction TB
    class RepositoryProvider {
        <<object>>
        -useMock Boolean
        +auth AuthRepository
        +building BuildingRepository
        +expense ExpenseRepository
        +payment PaymentRepository
        +ticket TicketRepository
        +vote VoteRepository
        +muro MuroRepository
        +reservation ReservationRepository
        +provider ProviderRepository
        +profile ProfileRepository
        +resident ResidentRepository
        +notification NotificationRepository
        +dashboard DashboardRepository
    }
    class PaymentRepository {
        <<interface>>
        +getCurrentPayment(buildingId, uid, period) Payment
        +listPaymentsForBuilding(buildingId, period) List~Payment~
        +listMyPayments(buildingId, uid) List~Payment~
        +uploadReceipt(buildingId, uid, period, breakdown, receipt) Payment
        +approvePayment(buildingId, paymentId, verifiedByUid)
        +rejectPayment(buildingId, paymentId, reason)
        +createMercadoPagoPreference(buildingId, period) String
        +getCurrentExpensasLiquidacion(buildingId, uid, period) ExpensasLiquidacion
    }
    class FirebasePaymentRepository {
        -db FirebaseFirestore
        -storage FirebaseStorage
        -functions FirebaseFunctions
    }
    class MockPaymentRepository {
        -store MockDataStore
    }
    class TicketRepository {
        <<interface>>
        +createTicket(buildingId, category, description, uid, photo) String
        +setBudget(buildingId, ticketId, amount)
        +uploadPurchaseReceipt(buildingId, ticketId, amount, receipt)
        +markPaid(buildingId, ticket, receipt, markedByUid, expenseImputedToUid)
        +createTicketMercadoPagoPreference(buildingId, ticketId) String
    }
    class FirebaseTicketRepository
    class MockTicketRepository
    class MockDataStore {
        <<object>>
        +users MutableList~User~
        +expenses MutableList~Expense~
        +posts MutableList~Post~
        +votes MutableList~VoteTopic~
        +reservations MutableList~Reservation~
    }
    RepositoryProvider --> PaymentRepository
    RepositoryProvider --> TicketRepository
    PaymentRepository <|.. FirebasePaymentRepository
    PaymentRepository <|.. MockPaymentRepository
    TicketRepository <|.. FirebaseTicketRepository
    TicketRepository <|.. MockTicketRepository
    MockPaymentRepository ..> MockDataStore
    MockTicketRepository ..> MockDataStore
```

Figura 4. Patrón repositorio con doble implementación (Firebase y Mock), ilustrado con pagos y tickets. Los otros 11 repositorios siguen la misma forma.

### 3.3 Estado asíncrono y vistas

```mermaid
classDiagram
    direction TB
    class Resource~T~ {
        <<sealed>>
    }
    class Loading {
        <<object>>
    }
    class Success~T~ {
        +data T
    }
    class Error {
        +message String
    }
    Resource~T~ <|-- Loading
    Resource~T~ <|-- Success~T~
    Resource~T~ <|-- Error
    class ViewModel {
        <<androidx>>
    }
    class PagarViewModel {
        +state LiveData~Resource~PagoUiState~~
        +uploadState LiveData~Resource~Unit~~
        +mercadoPagoUrl LiveData~Resource~String~~
        +load()
        +uploadReceipt(receipt)
        +payWithMercadoPago()
    }
    class PagoUiState {
        +period String
        +breakdown Map
        +total Double
        +cbu String
        +alias String
        +payment Payment
        +liquidacion ExpensasLiquidacion
    }
    class AppCompatActivity {
        <<androidx>>
    }
    class BaseActivity {
        <<abstract>>
        #attachBaseContext(newBase)
        #onCreate(savedInstanceState)
    }
    class PagarActivity {
        -binding ActivityPagarBinding
        -viewModel PagarViewModel
    }
    class SimpleModePrefs {
        <<object>>
        +isEnabled(context) Boolean
        +setEnabled(context, enabled)
    }
    ViewModel <|-- PagarViewModel
    PagarViewModel *-- PagoUiState
    PagarViewModel ..> Resource~T~
    AppCompatActivity <|-- BaseActivity
    BaseActivity <|-- PagarActivity
    BaseActivity ..> SimpleModePrefs : modo simple
    PagarActivity --> PagarViewModel : observa
```

Figura 5. `Resource<T>` como único envoltorio de estado, la jerarquía de ViewModels y la jerarquía de vistas con `BaseActivity`.

Fuente: util/Resource.kt · ui/BaseActivity.kt · util/SimpleModePrefs.kt · ui/pagos/PagarViewModel.kt

## 4. Clases del modelo

Todas las clases del modelo son `data class` con valores por defecto en cada atributo (Firestore necesita un constructor sin argumentos para deserializar). Los atributos con `@ServerTimestamp` los completa el servidor al guardar.

| Clase | Archivo | Atributos | Métodos / propiedades calculadas | HU |
|---|---|---|---|---|
| `User` | `User.kt` | `uid`, `fullName`, `email`, `role`, `buildingId`, `unitId`, `floor`, `letter`, `phone`, `photoUrl`, `birthDate`, `expensesAmount`, `coefficient`, `councilMember` | `roleEnum(): Role` | Transversal |
| `Building` | `Building.kt` | `id`, `name`, `address`, `chargesExpenses`, `expensesDueDay`, `reminderDaysBefore`, `hasEncargado`, `amenities`, `adminUid`, `cbu`, `alias` | — | HU-09 |
| `Expense` | `Expense.kt` | `id`, `description`, `category`, `providerName`, `amount`, `receiptUrl`, `status`, `createdByUid`, `imputedToUid`, `createdAt` | `isVerified: Boolean` (= hay comprobante) | HU-01 |
| `Payment` | `Payment.kt` | `id`, `uid`, `period`, `breakdown`, `amount`, `method`, `status`, `receiptUrl`, `mercadoPagoPaymentId`, `rejectionReason`, `createdAt`, `verifiedAt`, `verifiedByUid` | — | HU-03/04 |
| `ExpensasLiquidacion` | `ExpensasLiquidacion.kt` | `uid`, `period`, `share`, `reserveContribution`, `individual`, `total`, `reserveFundPercent`, `appliedAt` | — | HU-01, fondo de reserva |
| `VoteTopic` | `VoteTopic.kt` | `id`, `title`, `description`, `options`, `closesAt`, `isClosed`, `createdByUid`, `createdAt`, `totalUnits`, `totalCoefficient` | — | HU-02 |
| `VoteResponse` | `VoteTopic.kt` | `uid`, `optionIndex`, `coefficient`, `votedAt` | — | HU-02 |
| `OptionResult` | `VoteResult.kt` | `units`, `coefficient`, `unitsPct`, `coefficientPct`, `approved` | — | HU-02 |
| `VoteTally` | `VoteResult.kt` | `options`, `votedUnits`, `approvedIndex` | `tallyVote(…)` (función de nivel superior: doble mayoría, art. 2060 CCyC) | HU-02 |
| `Post` | `Post.kt` | `id`, `title`, `body`, `imageUrl`, `status`, `authorUid`, `authorName`, `createdAt` | — | HU-05 |
| `Reservation` | `Reservation.kt` | `id`, `spaceName`, `date`, `timeSlot`, `reservedByUid`, `reservedByName` | — | HU-06 |
| `Ticket` | `Ticket.kt` | `id`, `category`, `description`, `photoUrl`, `status`, `budgetAmount`, `purchaseReceiptUrl`, `paymentReceiptUrl`, `mercadoPagoPaymentId`, `reportedByUid`, `assignedToUid`, `createdAt` | — | HU-10 |
| `Provider` | `Provider.kt` | `id`, `name`, `category`, `phone`, `averageRating`, `ratingCount` | — | HU-08 |
| `ProviderReview` | `Provider.kt` | `id`, `authorUid`, `comment`, `stars`, `expenseId` | — | HU-08 |
| `ResidentProfile` | `ResidentProfile.kt` | `uid`, `fullName`, `photoUrl`, `birthDate` | — | Perfil |
| `Liquidacion` | `Liquidacion.kt` | `period`, `breakdown`, `emittedAt` | — | Heredada |
| `LiquidacionBreakdownRow` | `Liquidacion.kt` | `tenantUid`, `amount` | — | Heredada |
| `DashboardSummary` | `DashboardRepository.kt` | `building`, `verifiedExpensesCount`, `activeVotesCount` | — | Inicio |
| `EmergencyContact` | `EmergencyProtocols.kt` | `name`, `phone` | — | HU-07 |

### Enumeraciones

| Enumeración | Valores | Miembros |
|---|---|---|
| `Role` | `ADMINISTRADOR`, `PROPIETARIO`, `INQUILINO` | `fromString(value: String?): Role` (estático, devuelve `INQUILINO` si el valor no es válido) |
| `ExpenseCategory` | `REPUESTOS`, `MANO_DE_OBRA`, `PLOMERIA`, `ELECTRICIDAD`, `GAS`, `ALBANILERIA`, `LIMPIEZA`, `OTRO` | — |
| `ExpenseStatus` | `VERIFICADO`, `BLOQUEADO` | — |
| `PaymentMethod` | `TRANSFERENCIA`, `MERCADO_PAGO` | — |
| `PaymentStatus` | `A_VERIFICAR`, `PAGADO`, `RECHAZADO` | — |
| `PostStatus` | `PENDIENTE`, `APROBADO`, `RECHAZADO` | — |
| `TicketStatus` | `REPORTADO`, `EN_PRESUPUESTO`, `A_COBRAR`, `RESUELTO` | — |

Fuente: app/src/main/java/com/consorciotransparente/app/data/model/*.kt

## 5. Repositorios

Cada interfaz tiene dos implementaciones con el mismo nombre de prefijo: `Firebase…` (habla con Firebase Auth, Firestore, Storage, Functions o Messaging) y `Mock…` (lee y escribe en `MockDataStore`, en memoria, para el flavor `mock`). Todos los métodos de acceso a datos son `suspend`.

| Interfaz | Métodos | Servicios de Firebase que usa la implementación real |
|---|---|---|
| `AuthRepository` | `login(email, password)`, `register(fullName, email, password, buildingCode)`, `fetchCurrentUserProfile(): User?`, `logout()` | Auth, Firestore |
| `BuildingRepository` | `getBuilding(buildingId)`, `createBuilding(building, adminUid): String`, `updateBuilding(buildingId, building)`, `getLatestLiquidacionTenants(buildingId)` | Firestore |
| `DashboardRepository` | `loadSummary(buildingId): DashboardSummary` | Firestore |
| `ExpenseRepository` | `listExpenses(buildingId)`, `createExpense(buildingId, description, category, providerName, amount, createdByUid, receiptImage, imputedToUid): Expense` | Firestore, Storage |
| `VoteRepository` | `listVotes`, `getVote`, `getMyResponse`, `countVotes`, `submitVote(buildingId, voteId, uid, optionIndex, coefficient)`, `getResponses(buildingId, voteId)`, `createVote(buildingId, title, description, options, closesAt, createdByUid)`, `isClosed(vote): Boolean` | Firestore |
| `MuroRepository` | `listApprovedPosts`, `listPendingPosts`, `createPost(buildingId, title, body, authorUid, authorName, image)`, `approvePost`, `rejectPost` | Firestore, Storage |
| `ReservationRepository` | `listReservationsForDate(buildingId, spaceName, date)`, `listMyUpcomingReservations(buildingId, uid, todayIso)`, `reserve(…)`, `cancel(buildingId, reservationId)`, `changeSlot(…)` | Firestore |
| `TicketRepository` | `listTickets`, `listMyTickets`, `getTicket`, `createTicket`, `setBudget`, `uploadPurchaseReceipt`, `markPaid(buildingId, ticket, receipt, markedByUid, expenseImputedToUid)`, `createTicketMercadoPagoPreference` | Firestore, Storage, Functions |
| `PaymentRepository` | `getCurrentPayment`, `listPaymentsForBuilding`, `listMyPayments`, `uploadReceipt`, `approvePayment`, `rejectPayment`, `createMercadoPagoPreference`, `getCurrentExpensasLiquidacion` | Firestore, Storage, Functions |
| `ResidentRepository` | `listResidents(buildingId): List<User>`, `updateExpenses(buildingId, uid, expensesAmount)`, `updateRole(buildingId, uid, role)` | Firestore |
| `ProviderRepository` | `listProviders`, `getProvider`, `createProvider`, `updateProvider`, `deleteProvider`, `listReviews`, `addReview` | Firestore |
| `ProfileRepository` | `updateProfile(uid, buildingId, fullName, phone, birthDate, photoUri): String`, `listResidentProfiles(buildingId)` | Firestore, Storage |
| `NotificationRepository` | `subscribeToBuilding` / `unsubscribeFromBuilding`, `subscribeToBuildingStaff` / `unsubscribe…`, `subscribeToUser` / `unsubscribeFromUser` | Cloud Messaging (tópicos) |

`RepositoryProvider` es un `object` (singleton de Kotlin) con una propiedad perezosa (`by lazy`) por repositorio. No es un contenedor de inyección de dependencias: es la única decisión centralizada entre real y mock.

Fuente: data/repository/*Repository.kt · data/repository/RepositoryProvider.kt · data/repository/mock/MockDataStore.kt

## 6. ViewModels

Todos heredan de `androidx.lifecycle.ViewModel`, reciben sus repositorios por constructor con valor por defecto y exponen el estado como `LiveData<Resource<T>>`. Las operaciones se lanzan con `viewModelScope.launch`.

| ViewModel | Estado expuesto | Operaciones públicas | Repositorios |
|---|---|---|---|
| `LoginViewModel` | `state: Resource<Unit>` | `login(email, password)` | Auth |
| `RegisterViewModel` | `state: Resource<Unit>` | `register(fullName, email, password, buildingCode)` | Auth |
| `DashboardViewModel` | `state: Resource<DashboardUiState>` | `load()` | Auth, Dashboard |
| `FacturasViewModel` | `state: Resource<List<Expense>>` | `load()` | Auth, Expense |
| `AddExpenseViewModel` | `state: Resource<Expense>` | `save(…)` | Auth, Expense |
| `VotacionesViewModel` | `state: Resource<VotacionesUiState>` | `load()` | Auth, Vote |
| `VoteDetailViewModel` | `state`, `submitState` | `load(buildingId, voteId)`, `submitVote(…)` | Auth, Vote |
| `CreateVoteViewModel` | `state: Resource<Unit>` | `create(buildingId, title, description, options, closesAt)` | Auth, Vote |
| `MuroViewModel` | `state: Resource<MuroUiState>` | `load()` | Auth, Muro |
| `CreatePostViewModel` | `state: Resource<Unit>` | `publish(buildingId, title, body, authorName, image)` | Auth, Muro |
| `ModerationViewModel` | `state: Resource<List<Post>>` | `load`, `approve`, `reject` | Muro |
| `ReservasViewModel` | `state: Resource<ReservasScreenState>` | `start`, `selectSpace`, `selectDate`, `startEditing`, `cancelEditing`, `refresh`, `confirmSlot`, `cancelReservation`, `todayIso` | Auth, Building, Reservation |
| `BuildingConfigViewModel` | `loadState`, `saveState` | `load()`, `save(building, isNew)` | Auth, Building |
| `TicketsViewModel` | `state: Resource<TicketsUiState>` | `load()` | Auth, Ticket |
| `CreateTicketViewModel` | `state: Resource<Unit>` | `report(category, description, photo)` | Auth, Ticket |
| `TicketDetailViewModel` | `state`, `actionState`, `mercadoPagoUrl` | `load`, `saveBudget`, `confirmPurchase`, `markPaid`, `payWithMercadoPago` | Auth, Ticket |
| `VecinosViewModel` | `state`, `saveState` | `load()`, `changeRole(uid, role)`, `saveExpenses(uid, expensesAmount)` | Auth, Resident, Building |
| `PagarViewModel` | `state`, `uploadState`, `mercadoPagoUrl` | `load()`, `uploadReceipt(receipt)`, `payWithMercadoPago()` | Auth, Building, Payment |
| `CobrosViewModel` | `state`, `actionState` | `load()`, `approve(paymentId)`, `reject(paymentId, reason)` | Auth, Resident, Payment |
| `HistorialPagosViewModel` | `state: Resource<List<HistorialRow>>` | `load(uid)` | Auth, Payment |
| `ProveedoresViewModel` | `state: Resource<ProveedoresUiState>` | `load()` | Auth, Provider |
| `ProviderDetailViewModel` | `state`, `reviewState`, `deleteState` | `load(providerId)`, `addReview(stars, comment)`, `delete()` | Auth, Provider |
| `AddEditProviderViewModel` | `loadState`, `saveState` | `load(providerId)`, `save(provider, isNew)` | Provider |
| `RendicionCuentasViewModel` | `state: Resource<RendicionUiState>` | `load(period)` | Auth, Building, Expense |
| `ProfileViewModel` | `user`, `state` | `load()`, `save(fullName, phone, birthDate, photoUri)` | Auth, Profile |
| `CumpleanosViewModel` | `state: Resource<List<CumpleanosListItem>>` | `load()` | Auth, Profile |

Fuente: app/src/main/java/com/consorciotransparente/app/ui/*/*ViewModel.kt

## 7. Vistas (Activities y Fragments)

| Función | Vistas | Rol que la usa |
|---|---|---|
| Ingreso | `LoginActivity` (lanzadora), `RegisterActivity`, `LegalActivity` (términos y privacidad) | Todos |
| Contenedor | `MainActivity` (menú inferior: Inicio, Facturas, Votar, Muro, Más) | Todos |
| Inicio | `DashboardFragment` (modo normal y modo simple) | Todos |
| Facturas (HU-01) | `FacturasFragment`, `AddExpenseActivity` | Todos ven; carga de gastos |
| Votar (HU-02) | `VotacionesFragment`, `VoteDetailActivity`, `CreateVoteActivity` | Crear: Administrador |
| Muro (HU-05) | `MuroFragment`, `CreatePostActivity`, `ModerationActivity` | Moderar: Administrador |
| Más | `MasFragment` (menú por rol, modo simple, cerrar sesión) | Todos |
| Configuración (HU-09) | `BuildingConfigActivity` | Administrador (o alta de edificio) |
| Vecinos (HU-03) | `VecinosActivity` | Administrador |
| Pagos (HU-03/04) | `PagarActivity`, `CobrosActivity`, `HistorialPagosActivity` | Pagar: Propietario; Cobros: Administrador |
| Reservas (HU-06) | `ReservasActivity` | Todos |
| Tickets (HU-10) | `TicketsActivity`, `CreateTicketActivity`, `TicketDetailActivity` | Gestión: Administrador |
| Proveedores (HU-08) | `ProveedoresActivity`, `ProviderDetailActivity`, `AddEditProviderActivity` | Alta/edición: Administrador |
| Protocolos (HU-07) | `ProtocolosActivity`, `ProtocolDetailActivity` | Todos |
| Rendición de cuentas | `RendicionCuentasActivity` (+ `RendicionPdfGenerator`) | Todos |
| Perfil | `ProfileActivity`, `CumpleanosActivity` | Todos |

Los `Fragment` del menú inferior heredan de `androidx.fragment.app.Fragment`; todas las `Activity` heredan de `BaseActivity`. Las listas usan `RecyclerView` con un adapter propio por pantalla: `ExpenseAdapter`, `VoteAdapter`, `PostAdapter`, `ModerationAdapter`, `TicketAdapter`, `CobroAdapter`, `HistorialPagosAdapter`, `ProviderAdapter`, `ProviderReviewAdapter`, `VecinoAdapter`, `RendicionCuentasAdapter` y `CumpleanosAdapter`.

Fuente: app/src/main/AndroidManifest.xml · res/navigation/nav_graph.xml · res/menu/bottom_nav_menu.xml

## 8. Utilitarios y clases de soporte

| Clase | Tipo | Responsabilidad |
|---|---|---|
| `ConsorcioApp` | `Application` | Punto de entrada; en el flavor `prod` habilita la caché persistente de Firestore (`persistentCacheSettings`). |
| `BaseActivity` | `abstract class` | Aplica el modo simple: `fontScale = 1.3` en `attachBaseContext` y el tema `Theme.ConsorcioTransparente.Simple`. |
| `Resource<T>` | `sealed class` | `Loading`, `Success(data)`, `Error(message)`: único envoltorio de estado asíncrono. |
| `SimpleModePrefs` | `object` | Guarda el modo simple en `SharedPreferences` (`isEnabled`, `setEnabled`). |
| `Period.kt` | funciones | `currentPeriod()` y `shiftPeriod(period, delta)` para períodos `AAAA-MM`. |
| `Birthdays.kt` | funciones | `isBirthdayToday(…)`, `daysUntilNextBirthday(…)`. |
| `ZoomableImageView` | `ImageView` | Zoom con pellizco y paneo con `Matrix`, sin librería externa. |
| `ImageLightbox` | extensión | `Context.showImageLightbox(url)`: visor a pantalla completa de comprobantes. |
| `EmergencyProtocols` | `object` | Contenido fijo de los protocolos (incendio, sismo, corte de luz, inundación) y teléfonos. |
| `RendicionPdfGenerator` | clase | Arma el PDF de rendición con `android.graphics.pdf.PdfDocument` y lo comparte por `FileProvider`. |

Fuente: ConsorcioApp.kt · ui/BaseActivity.kt · util/*.kt · ui/common/*.kt · ui/protocolos/EmergencyProtocols.kt · ui/rendicion/RendicionPdfGenerator.kt

## 9. Equivalencias en la web

La web no tiene clases, pero replica el mismo modelo con **interfaces de TypeScript** (`web/src/types.ts`) y reemplaza la capa repositorio + ViewModel por **hooks** de React que hablan directo con el SDK de Firebase.

```mermaid
classDiagram
    direction TB
    class UserProfile {
        <<interface>>
        +uid string
        +role Role
        +buildingId string
        +expensesAmount number
        +floor string
        +letter string
        +coefficient number
        +councilMember boolean
        +notificationsSeenAt NotificationsSeenAt
    }
    class Ticket {
        <<interface>>
        +status TicketStatus
        +routing TicketRouting
        +routedProviderId string
        +routedProviderName string
    }
    class useTickets {
        <<hook>>
        +tickets Ticket[]
        +loading boolean
        +error string
    }
    class GastosPage {
        <<component>>
    }
    class calcularExpensasLiquidacion {
        <<función pura>>
    }
    class useExpenses {
        <<hook>>
    }
    useTickets ..> Ticket
    GastosPage ..> useExpenses
    GastosPage ..> calcularExpensasLiquidacion
```

Figura 6. En la web, los tipos espejan los modelos Kotlin y los hooks cumplen el papel de repositorio y ViewModel.

| Android (Kotlin) | Web (TypeScript) | Diferencia |
|---|---|---|
| `data/model/*.kt` | `src/types.ts` | La web agrega `notificationsSeenAt`, `Ticket.routing` y `ReserveFundMovement`. |
| `XRepository` + `FirebaseXRepository` | `src/hooks/useX.ts` | Sin interfaz ni mock: la web desarrolla contra el emulador de Firebase. |
| `XViewModel` + `Resource<T>` | estado de React (`useState`) dentro del hook | Cada hook devuelve `{ datos, loading, error }`. |
| `util/Period.kt`, `util/Birthdays.kt` | `src/lib/period.ts`, `src/lib/birthdays.ts` | Mismas funciones; en la web tienen tests. |
| — | `src/lib/expensasLiquidacion.ts`, `src/lib/rendicion.ts` | Cálculo de expensas por coeficiente con fondo de reserva y rendición, sólo en la web. |
| `data/model/VoteResult.kt` | `src/lib/votacion.ts` | Mismo cómputo de doble mayoría; en la web tiene tests (y en el servidor, `tallyDoubleMajority`). |
| `RequireRole` por pantalla en `MasFragment` | `src/auth/RequireRole.tsx` | Qué ve cada rol lo decide el ruteo. |

Fuente: web/src/types.ts · web/src/hooks/*.ts · web/src/lib/*.ts · web/src/App.tsx

## 10. Observaciones

1. **Sin capa de dominio**: las reglas de negocio viven repartidas entre los ViewModels, los repositorios y, sobre todo, `firestore.rules`. Es una decisión consciente de alcance (MVP de tesis) registrada en `docs/arquitectura.md`.
2. **Clases heredadas**: `Liquidacion` y `LiquidacionBreakdownRow` corresponden a una colección eliminada; su lectura falla en silencio (ver DER, sección 8).
3. **Mock como segunda implementación real**: el flavor `mock` no es un test, es una variante instalable del APK con datos en memoria (`admin@mock.com`, `propietario@mock.com`, `inquilino@mock.com`), útil para demostraciones sin conexión.
