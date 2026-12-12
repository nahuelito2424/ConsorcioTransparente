---
titulo: DER — Modelo de datos
subtitulo: Las colecciones de Cloud Firestore que comparten la app Android y la web, con sus campos, claves, relaciones y las reglas de seguridad que protegen cada una.
---

## 1. Alcance y convenciones

Este documento describe el modelo de datos de Consorcio Transparente tal como existe en el código de la rama `feature/correcciones-profe` (11/12/2026), después de las correcciones del docente: sin alquiler, con roles Propietario e Inquilino, voto por unidad y fondo de reserva. La base de datos es **Cloud Firestore**, una base documental: no hay tablas ni claves foráneas declaradas, sino **colecciones** de **documentos** que se referencian entre sí guardando el identificador del otro documento. El DER que sigue es la representación lógica de ese modelo, para leerlo con la misma notación que un modelo relacional.

Las dos aplicaciones cliente (la app Android en Kotlin y la web en React) leen y escriben **las mismas colecciones**, con la misma forma de documento; no hay un backend propio en el medio. La integridad que en una base relacional darían las claves foráneas y las restricciones la dan aquí las **reglas de seguridad** (`firestore.rules`) y, para lo que corre del lado del servidor, las **Cloud Functions** (`functions/index.js`).

| Elemento | Cantidad |
|---|---|
| Colecciones y subcolecciones en uso | 14 |
| Campos documentados (suma de todas las entidades) | 139 |
| Enumeraciones | 8 (31 valores) |
| Referencias por identificador entre colecciones | 20 |
| Claves compuestas usadas como invariante de negocio | 5 |
| Rutas de archivos en Cloud Storage | 5 |

### Convenciones del modelo

- **Base de datos**: Cloud Firestore (modo nativo) del proyecto de Firebase `consorcio-transparente`. En desarrollo, el mismo modelo corre en el Firebase Local Emulator Suite con el proyecto `demo-consorcio-transparente`.
- **Multi-edificio (multi-tenant)**: casi todo cuelga de `buildings/{buildingId}/…`. Un usuario sólo ve los datos del edificio que figura en su propio `users/{uid}.buildingId` (función `belongsToBuilding` de las reglas).
- **Identificadores**: los documentos usan un id automático de Firestore, salvo los casos donde **el id es la regla de negocio** (un voto por unidad funcional, una reserva por franja, un pago por propietario y mes, una liquidación por propietario y mes, un aporte al fondo por mes). Se señalan con la marca **PK compuesta**.
- **Dinero**: los montos se guardan como número (`Double` en Kotlin, `number` en TypeScript), en pesos argentinos.
- **Fechas**: `Timestamp` de Firestore. Las fechas de alta usan `@ServerTimestamp` / `serverTimestamp()`, así que las fija el servidor y no el reloj del teléfono. Los períodos de facturación son texto `AAAA-MM` y las fechas de reserva texto `AAAA-MM-DD`.
- **Estados como texto**: los estados (de gasto, pago, ticket, publicación) se guardan como el nombre del valor de la enumeración (`"VERIFICADO"`, `"A_COBRAR"`), que las reglas comparan directamente.
- **Desnormalización deliberada**: algunos datos se copian para que un vecino pueda verlos sin leer el perfil privado de otro (por ejemplo `posts.authorName` o la colección `residentProfiles`).

### Notación de los diagramas

Los diagramas usan la notación de pata de gallo: `||` exactamente uno, `o|` cero o uno, `o{` cero o muchos, `|{` uno o muchos. La línea continua es una relación de **contención** (subcolección dentro de su documento padre); la línea punteada es una **referencia lógica** por identificador guardado en un campo. En los atributos, **PK** es el identificador del documento, **FK** un campo que guarda el id de otro documento y **UK** un valor único por construcción.

Fuente: app/src/main/java/com/consorciotransparente/app/data/model/*.kt · web/src/types.ts · firestore.rules · docs/arquitectura.md (sección 3)

## 2. Vista general

Las 14 colecciones y cómo se relacionan, sin atributos. `buildings` es el centro del modelo: contiene gastos, votaciones, publicaciones, reservas, reclamos, pagos, liquidaciones de expensas, movimientos del fondo de reserva y perfiles públicos. `users` vive fuera del edificio y se une a él por `buildingId`. `providers` es un directorio **global**, compartido por todos los edificios.

```mermaid
erDiagram
    USERS }o--o| BUILDINGS : "buildingId"
    BUILDINGS ||--o{ EXPENSES : "contiene"
    BUILDINGS ||--o{ VOTES : "contiene"
    VOTES ||--o{ RESPONSES : "contiene"
    BUILDINGS ||--o{ POSTS : "contiene"
    BUILDINGS ||--o{ RESERVATIONS : "contiene"
    BUILDINGS ||--o{ TICKETS : "contiene"
    BUILDINGS ||--o{ PAYMENTS : "contiene"
    BUILDINGS ||--o{ EXPENSAS_LIQUIDACIONES : "contiene"
    BUILDINGS ||--o{ RESERVE_FUND_MOVEMENTS : "contiene"
    BUILDINGS ||--o{ RESIDENT_PROFILES : "contiene"
    PROVIDERS ||--o{ REVIEWS : "contiene"
    USERS ||--o{ PAYMENTS : "uid"
    USERS ||--o{ EXPENSAS_LIQUIDACIONES : "uid"
    USERS ||--o{ TICKETS : "reportedByUid"
    USERS ||--o{ RESPONSES : "id = uid"
    USERS ||--o| RESIDENT_PROFILES : "id = uid"
    TICKETS }o--o| PROVIDERS : "routedProviderId"
```

Figura 1. Vista general de las colecciones de Firestore y sus relaciones principales.

| Colección (ruta) | Entidad de dominio | Historia de usuario | Quién escribe |
|---|---|---|---|
| `users/{uid}` | Usuario (perfil privado) | Transversal | El propio usuario (sin tocar rol, expensas, coeficiente ni consejo), el Administrador de su edificio |
| `buildings/{buildingId}` | Edificio / consorcio | HU-09 | Quien lo crea (se vuelve Administrador), luego sólo el Administrador |
| `…/expenses/{expenseId}` | Gasto del edificio | HU-01 | Cualquier miembro crea; sólo el Administrador edita o borra |
| `…/votes/{voteId}` | Votación | HU-02 | Administrador; Cloud Function `closeExpiredVotes` la cierra |
| `…/votes/{voteId}/responses/{uid}` | Voto emitido | HU-02 | El Propietario de la unidad, una sola vez, con su coeficiente |
| `…/posts/{postId}` | Publicación del muro | HU-05 | Cualquier miembro (nace `PENDIENTE`); Administrador modera |
| `…/reservations/{espacio_fecha_franja}` | Reserva de espacio común | HU-06 | Quien reserva; Administrador puede cancelar |
| `…/tickets/{ticketId}` | Reclamo de mantenimiento | HU-10 | Quien reporta; Administrador gestiona el ciclo |
| `…/payments/{uid_periodo}` | Pago de expensas | HU-03 / HU-04 | El Propietario (transferencia), la Cloud Function de Mercado Pago, el Administrador (aprobar/rechazar) |
| `…/expensasLiquidaciones/{uid_periodo}` | Desglose de la expensa de un propietario | HU-01 / fondo de reserva | Sólo el Administrador («Calcular y aplicar») |
| `…/reserveFundMovements/{id}` | Movimiento del fondo de reserva | Fondo de reserva (art. 2050 CCyC) | Sólo el Administrador; el retiro exige comprobante |
| `…/residentProfiles/{uid}` | Perfil público del vecino | Mi perfil / Cumpleaños | El propio usuario |
| `providers/{providerId}` | Proveedor de servicios | HU-08 | Sólo Administrador |
| `providers/{providerId}/reviews/{reviewId}` | Reseña de un proveedor | HU-08 | Cualquier usuario con sesión (la suya) |

Fuente: firestore.rules · data/repository/Firebase*Repository.kt · web/src/hooks/*.ts

## 3. Diagramas por contexto

### 3.1 Usuarios y edificio

```mermaid
erDiagram
    USERS {
        string uid PK "id del documento = uid de Firebase Auth"
        string fullName
        string email UK
        string role "ADMINISTRADOR, PROPIETARIO o INQUILINO"
        string buildingId FK "vacío hasta que se asigna"
        string unitId "heredado, sin uso"
        string phone
        string photoUrl
        timestamp birthDate
        number expensesAmount "sólo Admin; sólo propietarios"
        string floor
        string letter
        number coefficient "porcentaje, sólo Admin"
        boolean councilMember "consejo, sólo Admin"
        string acceptedLegalVersion "términos aceptados"
        timestamp acceptedLegalAt
        map notificationsSeenAt "muro, tickets, cumpleanos"
    }
    BUILDINGS {
        string id PK
        string name
        string address
        boolean chargesExpenses
        number expensesDueDay "1 a 28"
        number reminderDaysBefore
        boolean hasEncargado "heredado"
        array amenities "SUM, Parrilla, ..."
        string adminUid FK
        string cbu
        string alias
        number reserveFundPercent "fondo de reserva, %"
    }
    RESIDENT_PROFILES {
        string uid PK "mismo id que users"
        string fullName
        string photoUrl
        timestamp birthDate
    }
    USERS }o--o| BUILDINGS : "buildingId"
    BUILDINGS ||--|| USERS : "adminUid"
    BUILDINGS ||--o{ RESIDENT_PROFILES : "contiene"
    USERS ||--o| RESIDENT_PROFILES : "copia pública"
```

Figura 2. Usuarios, edificio y perfil público.

### 3.2 Finanzas: gastos y pagos

```mermaid
erDiagram
    EXPENSES {
        string id PK
        string description
        string category "ExpenseCategory"
        string providerName
        number amount
        string receiptUrl "Storage receipts/"
        string status "VERIFICADO o BLOQUEADO"
        string createdByUid FK
        string imputedToUid FK "vacío = gasto común"
        timestamp createdAt
    }
    PAYMENTS {
        string id PK "uid_periodo"
        string uid FK
        string period "AAAA-MM"
        map breakdown "expensas"
        number amount
        string method "TRANSFERENCIA o MERCADO_PAGO"
        string status "A_VERIFICAR, PAGADO, RECHAZADO"
        string receiptUrl "Storage payments/"
        string mercadoPagoPaymentId
        string rejectionReason
        timestamp createdAt
        timestamp verifiedAt
        string verifiedByUid FK
    }
    EXPENSAS_LIQUIDACIONES {
        string id PK "uid_periodo"
        string uid FK
        string period "AAAA-MM"
        number share "gastos comunes × coeficiente"
        number reserveContribution "aporte al fondo"
        number individual "gastos imputados"
        number total "= users.expensesAmount"
        number reserveFundPercent
        timestamp appliedAt
    }
    RESERVE_FUND_MOVEMENTS {
        string id PK "período (aporte) o automático (retiro)"
        string type "CONTRIBUCION o RETIRO"
        number amount
        string period "AAAA-MM"
        string description
        string receiptUrl "obligatorio en RETIRO"
        string createdByUid FK
        timestamp createdAt
    }
    USERS ||--o{ PAYMENTS : "uid"
    USERS ||--o{ EXPENSAS_LIQUIDACIONES : "uid"
    BUILDINGS ||--o{ EXPENSAS_LIQUIDACIONES : "contiene"
    BUILDINGS ||--o{ RESERVE_FUND_MOVEMENTS : "contiene"
    USERS ||--o{ RESERVE_FUND_MOVEMENTS : "createdByUid"
    USERS ||--o{ EXPENSES : "createdByUid"
    USERS |o--o{ EXPENSES : "imputedToUid"
    USERS |o--o{ PAYMENTS : "verifiedByUid"
    BUILDINGS ||--o{ EXPENSES : "contiene"
    BUILDINGS ||--o{ PAYMENTS : "contiene"
```

Figura 3. Gastos del edificio (HU-01), liquidación de expensas con el fondo de reserva y pagos de expensas (HU-03, HU-04).

### 3.3 Participación: votaciones y muro

```mermaid
erDiagram
    VOTES {
        string id PK
        string title
        string description
        array options "mínimo 2"
        timestamp closesAt
        boolean isClosed
        string createdByUid FK
        timestamp createdAt
        number totalUnits "unidades del edificio al crear"
        number totalCoefficient "suma de coeficientes"
        array finalCounts "unidades por opción, al cierre"
        array finalCoefficients "coeficientes por opción"
        number approvedIndex "doble mayoría o null"
    }
    RESPONSES {
        string uid PK "id = uid del votante"
        number optionIndex
        number coefficient "el del perfil del propietario"
        timestamp votedAt
    }
    POSTS {
        string id PK
        string title
        string body
        string imageUrl "Storage posts/"
        string status "PENDIENTE, APROBADO, RECHAZADO"
        string authorUid FK
        string authorName "copia desnormalizada"
        timestamp createdAt
    }
    BUILDINGS ||--o{ VOTES : "contiene"
    VOTES ||--o{ RESPONSES : "contiene"
    USERS ||--o{ RESPONSES : "un voto por unidad"
    BUILDINGS ||--o{ POSTS : "contiene"
    USERS ||--o{ POSTS : "authorUid"
```

Figura 4. Votaciones vinculantes (HU-02) y muro con moderación previa (HU-05).

### 3.4 Servicios: reservas, reclamos y proveedores

```mermaid
erDiagram
    RESERVATIONS {
        string id PK "espacio_fecha_franja"
        string spaceName
        string date "AAAA-MM-DD"
        string timeSlot "09:00-13:00 ..."
        string reservedByUid FK
        string reservedByName
    }
    TICKETS {
        string id PK
        string category
        string description
        string photoUrl "Storage tickets/"
        string status "REPORTADO ... RESUELTO"
        number budgetAmount "0 = a cotizar"
        string purchaseReceiptUrl
        string paymentReceiptUrl
        string mercadoPagoPaymentId
        string reportedByUid FK
        string assignedToUid FK
        string routing "PROVEEDOR o ADMINISTRACION"
        string routedProviderId FK
        string routedProviderName
        timestamp createdAt
    }
    PROVIDERS {
        string id PK
        string name
        string category
        string phone
        number averageRating "no se usa, se calcula"
        number ratingCount "no se usa, se calcula"
    }
    REVIEWS {
        string id PK
        string authorUid FK
        string comment
        number stars "1 a 5"
        string expenseId FK "opcional"
    }
    BUILDINGS ||--o{ RESERVATIONS : "contiene"
    USERS ||--o{ RESERVATIONS : "reservedByUid"
    BUILDINGS ||--o{ TICKETS : "contiene"
    USERS ||--o{ TICKETS : "reportedByUid"
    TICKETS }o--o| PROVIDERS : "routedProviderId"
    PROVIDERS ||--o{ REVIEWS : "contiene"
    USERS ||--o{ REVIEWS : "authorUid"
```

Figura 5. Reservas de espacios comunes (HU-06), reclamos (HU-10) y directorio de proveedores (HU-08).

## 4. Relaciones e integridad referencial

Firestore no tiene claves foráneas: ninguna escritura falla porque el id guardado en un campo no exista. La integridad se sostiene con tres mecanismos, que este apartado detalla relación por relación.

1. **Contención**: un documento de una subcolección sólo existe dentro de su padre (`buildings/{id}/tickets/…`). Borrar el padre **no** borra sus subcolecciones (comportamiento de Firestore); el sistema nunca borra un edificio.
2. **Reglas de seguridad**: validan en cada escritura que el id guardado sea el del usuario autenticado (`request.auth.uid`) y que pertenezca al mismo edificio.
3. **Ids con significado**: cuando el id del documento es una clave compuesta, una segunda escritura con la misma clave choca contra el documento existente.

| # | Origen (campo) | Destino | Cardinalidad | Tipo | Cómo se protege |
|---|---|---|---|---|---|
| 1 | `users.buildingId` | `buildings` | N : 0..1 | Referencia | Se valida al registrarse con código de edificio (`AuthRepository.register`); vacío = sin edificio |
| 2 | `buildings.adminUid` | `users` | 1 : 1 | Referencia | Regla `create`: `adminUid == request.auth.uid` |
| 3 | `buildings/{id}/*` | `buildings` | 1 : N | Contención | `belongsToBuilding(buildingId)` en todas las subcolecciones |
| 4 | `expenses.createdByUid` | `users` | N : 1 | Referencia | La escribe el cliente con el uid de la sesión |
| 5 | `expenses.imputedToUid` | `users` | N : 0..1 | Referencia | Lo elige el Administrador (web) o se completa al pagar un ticket (Android) |
| 6 | `votes/{id}/responses/{uid}` | `users` | N : 1 | **PK compuesta** | Regla: `request.auth.uid == voterUid`; `update`/`delete` prohibidos |
| 7 | `votes.createdByUid` | `users` | N : 1 | Referencia | Sólo Administrador puede crear |
| 8 | `posts.authorUid` | `users` | N : 1 | Referencia | Sólo el autor edita/borra mientras está `PENDIENTE` |
| 9 | `reservations.reservedByUid` | `users` | N : 1 | Referencia | Regla `create`: `reservedByUid == request.auth.uid` |
| 10 | `reservations` (id) | — | único por franja | **PK compuesta** | id `{espacio}_{fecha}_{franja}`: no puede haber dos reservas en la misma franja |
| 11 | `tickets.reportedByUid` | `users` | N : 1 | Referencia | Regla `create`: `reportedByUid == request.auth.uid` |
| 12 | `tickets.assignedToUid` | `users` | N : 0..1 | Referencia | Lo completa el Administrador |
| 13 | `tickets.routedProviderId` | `providers` | N : 0..1 | Referencia | Lo elige el residente al reportar (web) |
| 14 | `payments.uid` | `users` | N : 1 | Referencia | Regla `create`: `uid == request.auth.uid` |
| 15 | `payments` (id) | — | único por propietario y mes | **PK compuesta** | id `{uid}_{AAAA-MM}` validado en la regla |
| 16 | `payments.verifiedByUid` | `users` | N : 0..1 | Referencia | Sólo el Administrador cambia a `PAGADO`/`RECHAZADO` |
| 17 | `expensasLiquidaciones.uid` y id | `users` | N : 1 | **PK compuesta** | id `{uid}_{AAAA-MM}`; sólo el Administrador escribe; recalcular el mes lo sobrescribe |
| 18 | `residentProfiles/{uid}` | `users` | 1 : 0..1 | Mismo id | Regla `write`: `request.auth.uid == uid` |
| 20 | `reserveFundMovements.createdByUid` | `users` | N : 1 | Referencia (+ PK compuesta del aporte) | Regla `create`: `createdByUid == request.auth.uid`; el aporte usa id = período, así recalcular no lo duplica |
| 19 | `reviews.authorUid` / `expenseId` | `users` / `expenses` | N : 1 / N : 0..1 | Referencia | Regla `create`: `authorUid == request.auth.uid` |

Fuente: firestore.rules · data/repository/FirebaseReservationRepository.kt · data/repository/FirebasePaymentRepository.kt · functions/index.js (closeExpiredVotes)

## 5. Diccionario de datos

Cada tabla lista los campos del documento con su tipo en Firestore, si es obligatorio al crear, su valor por defecto en el modelo Kotlin y su significado. «Sí\*» indica que lo exige una regla de seguridad.

### 5.1 `users/{uid}` — Usuario

| Campo | Tipo | Oblig. | Defecto | Descripción |
|---|---|---|---|---|
| `uid` | string | Sí | — | Id de Firebase Authentication; es también el id del documento. |
| `fullName` | string | Sí | `""` | Nombre y apellido (registro o «Mi perfil»). |
| `email` | string | Sí | `""` | Correo de ingreso. Único por Firebase Auth. |
| `role` | string | Sí | `INQUILINO` | `ADMINISTRADOR`, `PROPIETARIO` o `INQUILINO`. Toda cuenta nace `INQUILINO`; el Administrador asigna `PROPIETARIO` tras verificar la titularidad. El usuario no puede cambiarlo, salvo el *bootstrap* de edificio. |
| `buildingId` | string | No | `""` | Edificio al que pertenece. Vacío = todavía sin edificio. |
| `unitId` | string | No | `""` | Heredado del modelo de unidades eliminado; no se usa. |
| `phone` | string | No | `""` | Teléfono de contacto (privado). |
| `photoUrl` | string | No | `""` | URL de la foto de perfil (Storage `profile_photos/{uid}/`). |
| `birthDate` | timestamp | No | `null` | Fecha de nacimiento; en Cumpleaños sólo se muestran día y mes. |
| `expensesAmount` | number | No | `0` | Monto de expensas del propietario (art. 2048 CCyC). A mano (Unidades) o por «Calcular y aplicar» (Gastos). |
| `floor` | string | No | — | Piso de la unidad (texto libre). Se edita en la web; la app lo muestra en Inicio. |
| `letter` | string | No | — | Letra/departamento (texto libre). Se edita en la web; la app lo muestra en Inicio. |
| `coefficient` | number | No | `0` | Coeficiente de copropiedad en porcentaje (ej. 3,2). Sólo lo edita el Administrador. Pesa en el voto (doble mayoría). |
| `councilMember` | boolean | No | `false` | Integra el consejo de propietarios (art. 2064 CCyC). Sólo lo marca el Administrador. |
| `acceptedLegalVersion` | string | No | — | Versión de los términos y la política de privacidad aceptada al registrarse (Ley 25.326). |
| `acceptedLegalAt` | timestamp | No | — | Momento de esa aceptación. |
| `notificationsSeenAt` | map | No | — | Última vez que el usuario vio `muro`, `tickets` y `cumpleanos` (campanita de la web). |

### 5.2 `buildings/{buildingId}` — Edificio

| Campo | Tipo | Oblig. | Defecto | Descripción |
|---|---|---|---|---|
| `id` | string | Sí | `""` | Id del edificio; es el «código para invitar vecinos». |
| `name` | string | Sí | `""` | Nombre del consorcio. |
| `address` | string | Sí | `""` | Dirección. |
| `chargesExpenses` | boolean | Sí | `true` | Si el edificio cobra expensas. El consorcio no cobra alquiler (contrato privado entre propietario e inquilino). |
| `expensesDueDay` | number | Sí | `10` | Día de vencimiento de expensas (1 a 28). |
| `reminderDaysBefore` | number | Sí | `5` | Días de anticipación del recordatorio push. |
| `hasEncargado` | boolean | No | `false` | Heredado del rol Encargado, eliminado del sistema. |
| `amenities` | array&lt;string&gt; | No | `[]` | Espacios comunes reservables (SUM, Parrilla, Pileta…). |
| `adminUid` | string | Sí\* | `""` | Uid de quien creó el edificio (su Administrador). |
| `cbu` | string | No | `""` | CBU para transferencias. |
| `alias` | string | No | `""` | Alias para transferencias. |
| `reserveFundPercent` | number | No | `0` | Porcentaje de las expensas que va al fondo de reserva (art. 2050 CCyC). Lo fija el Administrador. |

### 5.3 `buildings/{id}/expenses/{expenseId}` — Gasto

| Campo | Tipo | Oblig. | Defecto | Descripción |
|---|---|---|---|---|
| `description` | string | Sí | `""` | Concepto del gasto. |
| `category` | string | Sí | `OTRO` | Valor de `ExpenseCategory` (ver sección 6). |
| `providerName` | string | No | `""` | Proveedor o responsable. |
| `amount` | number | Sí | `0` | Importe en pesos. |
| `receiptUrl` | string | Sí\* si `VERIFICADO` | `""` | Foto del comprobante (Storage `receipts/{buildingId}/`). |
| `status` | string | Sí | `BLOQUEADO` | `VERIFICADO` sólo si hay comprobante (regla HU-01). |
| `createdByUid` | string | Sí | `""` | Quién lo cargó. |
| `imputedToUid` | string | No | `""` | Si tiene valor, es un gasto individual de la unidad de ese residente y no se prorratea: lo paga su propietario, aunque el uid sea del inquilino que reportó. |
| `createdAt` | timestamp | Sí | servidor | Fecha de carga; define el período del gasto. |

### 5.4 `buildings/{id}/payments/{uid}_{periodo}` — Pago

| Campo | Tipo | Oblig. | Defecto | Descripción |
|---|---|---|---|---|
| `uid` | string | Sí\* | `""` | Propietario que paga (la regla exige rol `PROPIETARIO`). |
| `period` | string | Sí\* | `""` | Período `AAAA-MM`. Forma parte del id. |
| `breakdown` | map | Sí | `{}` | Desglose por concepto (`expensas`). |
| `amount` | number | Sí\* | `0` | Total. La regla exige que sea `expensesAmount` del perfil. |
| `method` | string | Sí | `TRANSFERENCIA` | `TRANSFERENCIA` o `MERCADO_PAGO`. |
| `status` | string | Sí | `A_VERIFICAR` | `A_VERIFICAR`, `PAGADO` o `RECHAZADO`. |
| `receiptUrl` | string | No | `""` | Comprobante de transferencia (Storage `payments/`). |
| `mercadoPagoPaymentId` | string | No | `""` | Id del pago en Mercado Pago (lo escribe el webhook). |
| `rejectionReason` | string | No | `""` | Motivo de rechazo cargado por el Administrador. |
| `createdAt` | timestamp | Sí | servidor | Alta del pago. |
| `verifiedAt` | timestamp | No | `null` | Fecha de aprobación. |
| `verifiedByUid` | string | No | `""` | Administrador que aprobó. |

### 5.5 `buildings/{id}/expensasLiquidaciones/{uid}_{periodo}` y `reserveFundMovements/{id}` — Liquidación y fondo de reserva

| Campo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| `expensasLiquidaciones.uid` | string | Sí | Propietario liquidado. |
| `expensasLiquidaciones.period` | string | Sí | Período `AAAA-MM`. |
| `expensasLiquidaciones.share` | number | Sí | Gastos comunes verificados del período × coeficiente. |
| `expensasLiquidaciones.reserveContribution` | number | Sí | Aporte al fondo de reserva (porcentaje sobre `share`). |
| `expensasLiquidaciones.individual` | number | Sí | Gastos imputados a la unidad (no llevan aporte). |
| `expensasLiquidaciones.total` | number | Sí | Suma exacta de las tres partes; se copia a `users.expensesAmount`. |
| `expensasLiquidaciones.reserveFundPercent` | number | Sí | Porcentaje vigente al liquidar. |
| `expensasLiquidaciones.appliedAt` | timestamp | Sí | Momento del cálculo (servidor). |
| `reserveFundMovements.type` | string | Sí\* | `CONTRIBUCION` (aporte del período, id = período) o `RETIRO`. |
| `reserveFundMovements.amount` | number | Sí\* | Importe positivo; el saldo es aportes − retiros. |
| `reserveFundMovements.period` | string | Sí | Período `AAAA-MM`. |
| `reserveFundMovements.description` | string | No | Motivo del retiro. |
| `reserveFundMovements.receiptUrl` | string | Sí\* en `RETIRO` | Comprobante del uso del fondo. |
| `reserveFundMovements.createdByUid` | string | Sí\* | Administrador que lo registró. |
| `reserveFundMovements.createdAt` | timestamp | Sí | Alta (servidor). |

### 5.6 `buildings/{id}/votes/{voteId}` y `responses/{uid}` — Votación y voto

| Campo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| `title` | string | Sí | Tema a votar. |
| `description` | string | No | Contexto de la propuesta. |
| `options` | array&lt;string&gt; | Sí\* | Opciones; la regla exige 2 o más. |
| `closesAt` | timestamp | No | Fecha de cierre; vencida, la Cloud Function la cierra. |
| `isClosed` | boolean | Sí | `true` cuando cerró. |
| `createdByUid` | string | Sí | Administrador que la creó. |
| `createdAt` | timestamp | Sí | Alta (servidor). |
| `totalUnits` | number | No | Unidades funcionales con propietario al crear la votación (base de la mayoría de unidades). |
| `totalCoefficient` | number | No | Suma de coeficientes al crear (base de la mayoría de porcentuales). |
| `finalCounts` | array&lt;number&gt; | No | Unidades por opción al cierre (`closeExpiredVotes`). |
| `finalCoefficients` | array&lt;number&gt; | No | Coeficientes por opción al cierre. |
| `approvedIndex` | number | No | Opción aprobada por doble mayoría (art. 2060 CCyC), o `null`. |
| `responses/{uid}.uid` | string | Sí | Propietario votante; el id del documento es su uid (una cuenta por unidad). |
| `responses/{uid}.optionIndex` | number | Sí | Índice de la opción elegida. |
| `responses/{uid}.coefficient` | number | Sí\* | Coeficiente de la unidad; la regla exige que sea el del perfil. |
| `responses/{uid}.votedAt` | timestamp | Sí | Momento del voto (servidor). |

### 5.7 `buildings/{id}/posts/{postId}` — Publicación del muro

| Campo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| `title` | string | Sí | Título del aviso. |
| `body` | string | Sí | Texto. |
| `imageUrl` | string | No | Imagen opcional (Storage `posts/`). |
| `status` | string | Sí\* | Nace `PENDIENTE` (regla); el Administrador la pasa a `APROBADO` o `RECHAZADO`. |
| `authorUid` | string | Sí | Autor. |
| `authorName` | string | Sí | Nombre del autor copiado al publicar. |
| `createdAt` | timestamp | Sí | Alta; a los 30 días la borra `deleteOldPosts`. |

### 5.8 `buildings/{id}/reservations/{espacio}_{fecha}_{franja}` — Reserva

| Campo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| `spaceName` | string | Sí | Espacio común (uno de `buildings.amenities`). |
| `date` | string | Sí | Fecha `AAAA-MM-DD`. |
| `timeSlot` | string | Sí | Franja fija: `09:00-13:00`, `13:00-17:00`, `17:00-21:00` o `21:00-01:00`. |
| `reservedByUid` | string | Sí\* | Quién reservó (debe ser el usuario de la sesión). |
| `reservedByName` | string | Sí | Nombre copiado para mostrar «Ocupado por…». |

### 5.9 `buildings/{id}/tickets/{ticketId}` — Reclamo de mantenimiento

| Campo | Tipo | Oblig. | Descripción |
|---|---|---|---|
| `category` | string | Sí | Plomería, Electricidad, Gas, Albañilería u Otro. |
| `description` | string | Sí | Descripción del problema. |
| `photoUrl` | string | No | Foto opcional del problema (Storage `tickets/`). |
| `status` | string | Sí | `REPORTADO` → `EN_PRESUPUESTO` → `A_COBRAR` → `RESUELTO`. |
| `budgetAmount` | number | No | Presupuesto; `0` significa «a cotizar». |
| `purchaseReceiptUrl` | string | No | Comprobante de compra de materiales. |
| `paymentReceiptUrl` | string | No | Comprobante de pago manual. |
| `mercadoPagoPaymentId` | string | No | Id del pago si se pagó con Mercado Pago. |
| `reportedByUid` | string | Sí\* | Residente que reportó. |
| `assignedToUid` | string | No | Administrador a cargo. |
| `routing` | string | No | `PROVEEDOR` o `ADMINISTRACION` (sólo web). |
| `routedProviderId` | string | No | Proveedor elegido por el residente. |
| `routedProviderName` | string | No | Nombre del proveedor copiado. |
| `createdAt` | timestamp | Sí | Alta (servidor). |

### 5.10 `residentProfiles/{uid}`, `providers/{id}` y `reviews/{id}`

| Colección | Campo | Tipo | Descripción |
|---|---|---|---|
| `residentProfiles` | `uid`, `fullName`, `photoUrl`, `birthDate` | string / timestamp | Copia pública del perfil, sin datos financieros ni piso/letra. |
| `providers` | `name` | string | Nombre, apellido o razón social. |
| `providers` | `category` | string | Rubro (Plomería, Electricidad, Gas, Albañilería). |
| `providers` | `phone` | string | Teléfono de contacto. |
| `providers` | `averageRating`, `ratingCount` | number | Existen en el modelo pero el promedio se calcula al leer las reseñas. |
| `reviews` | `authorUid` | string | Autor de la reseña. |
| `reviews` | `comment` | string | Comentario (obligatorio en la UI). |
| `reviews` | `stars` | number | Calificación de 1 a 5. |
| `reviews` | `expenseId` | string | Vínculo opcional con el gasto o trabajo reseñado. |

Fuente: data/model/User.kt · Building.kt · Expense.kt · Payment.kt · ExpensasLiquidacion.kt · VoteTopic.kt · VoteResult.kt · Post.kt · Reservation.kt · Ticket.kt · ResidentProfile.kt · Provider.kt · web/src/types.ts · functions/index.js

## 6. Enumeraciones

| Enumeración | Valores | Dónde se usa |
|---|---|---|
| `Role` | `ADMINISTRADOR`, `PROPIETARIO`, `INQUILINO` | `users.role` |
| `ExpenseStatus` | `VERIFICADO`, `BLOQUEADO` | `expenses.status` |
| `ExpenseCategory` | `REPUESTOS`, `MANO_DE_OBRA`, `PLOMERIA`, `ELECTRICIDAD`, `GAS`, `ALBANILERIA`, `LIMPIEZA`, `OTRO` | `expenses.category` |
| `PaymentMethod` | `TRANSFERENCIA`, `MERCADO_PAGO` | `payments.method` |
| `PaymentStatus` | `A_VERIFICAR`, `PAGADO`, `RECHAZADO` | `payments.status` |
| `PostStatus` | `PENDIENTE`, `APROBADO`, `RECHAZADO` | `posts.status` |
| `TicketStatus` | `REPORTADO`, `EN_PRESUPUESTO`, `A_COBRAR`, `RESUELTO` | `tickets.status` |
| `ReserveFundMovementType` | `CONTRIBUCION`, `RETIRO` | `reserveFundMovements.type` (unión de tipos en `types.ts`) |

Además hay dos conjuntos de valores fijos que no son enumeraciones en el código: `TicketRouting` (`PROVEEDOR`, `ADMINISTRACION`, sólo en la web) y las franjas horarias de reserva (`TIME_SLOTS`, idénticas en `ReservasViewModel.kt` y `ReservasPage.tsx`).

### 6.1 Ciclos de vida

```mermaid
stateDiagram-v2
    direction LR
    state "Ticket (HU-10)" as T {
        [*] --> REPORTADO
        REPORTADO --> EN_PRESUPUESTO : Admin carga monto
        EN_PRESUPUESTO --> A_COBRAR : comprobante de compra
        A_COBRAR --> RESUELTO : pago manual o Mercado Pago
    }
    state "Pago (HU-03)" as P {
        [*] --> A_VERIFICAR
        A_VERIFICAR --> PAGADO : Admin aprueba o webhook MP
        A_VERIFICAR --> RECHAZADO : Admin rechaza
        RECHAZADO --> A_VERIFICAR : propietario reenvía
    }
```

Figura 6. Estados de un ticket y de un pago, con el evento que provoca cada transición.

```mermaid
stateDiagram-v2
    direction LR
    state "Publicación (HU-05)" as M {
        [*] --> PENDIENTE
        PENDIENTE --> APROBADO : Admin aprueba
        PENDIENTE --> RECHAZADO : Admin rechaza
        APROBADO --> [*] : 30 días (deleteOldPosts)
    }
    state "Gasto (HU-01)" as G {
        [*] --> BLOQUEADO : sin comprobante
        [*] --> VERIFICADO : con comprobante
        BLOQUEADO --> VERIFICADO : se adjunta comprobante
    }
```

Figura 7. Estados de una publicación del muro y de un gasto.

Fuente: data/model/*.kt (enum class) · web/src/types.ts · functions/index.js

## 7. Archivos en Cloud Storage

Las imágenes no se guardan en Firestore: se suben a Cloud Storage y el documento guarda su URL de descarga. `storage.rules` exige sesión iniciada, tamaño menor a 8 MB y tipo `image/*` en todas las rutas.

| Ruta | Qué guarda | Lo referencia | Restricción adicional |
|---|---|---|---|
| `receipts/{buildingId}/{uuid}.jpg` | Comprobantes de gastos | `expenses.receiptUrl` | — |
| `tickets/{buildingId}/{tipo}_{uuid}.jpg` | Foto del problema, comprobante de compra y de pago | `tickets.photoUrl`, `purchaseReceiptUrl`, `paymentReceiptUrl` | — |
| `posts/{buildingId}/{uuid}.jpg` | Imagen de una publicación | `posts.imageUrl` | — |
| `payments/{buildingId}/{uid}_{periodo}_{uuid}.jpg` | Comprobante de transferencia | `payments.receiptUrl` | — |
| `profile_photos/{uid}/{uuid}.jpg` | Foto de perfil | `users.photoUrl`, `residentProfiles.photoUrl` | Sólo el propio usuario escribe |

Fuente: storage.rules · data/repository/Firebase*Repository.kt

## 8. Observaciones

1. **Liquidaciones heredadas.** `Liquidacion.kt` y `BuildingRepository.getLatestLiquidacionTenants` todavía leen `buildings/{id}/liquidaciones`, colección de la v1 de la web que se eliminó (v5 del roadmap). Como `firestore.rules` ya no tiene un bloque `match` para ella, la lectura es rechazada y la pantalla Vecinos simplemente no muestra el aviso «Calculado por liquidación». Conviene borrar ese código.
2. **Campos heredados sin uso**: `users.unitId` y `buildings.hasEncargado` quedaron del modelo de unidades y del rol Encargado, ambos eliminados.
3. **Promedio de proveedores**: `averageRating` y `ratingCount` existen en el documento pero no se actualizan; el promedio se calcula al leer las reseñas (`ProviderDetailViewModel`), para no tener que mantener un contador consistente desde el cliente.
4. **Piso y letra se editan sólo en la web**: la app los lee para mostrar la unidad en Inicio. `routing` no está en los modelos Kotlin: Android lo ignora al leer y, como escribe con `update` de campos puntuales, no pisa ninguno.
5. **Corrección de dominio (11/12/2026)**: se quitaron `users.rentAmount`, `buildings.chargesRent`/`rentDueDay` y la colección `rentAdjustments` (el consorcio no cobra alquiler); se agregaron el rol `PROPIETARIO`, `councilMember`, el coeficiente en cada voto y las colecciones del fondo de reserva y de liquidaciones. Los documentos viejos que todavía tengan `rentAmount` no se leen.
