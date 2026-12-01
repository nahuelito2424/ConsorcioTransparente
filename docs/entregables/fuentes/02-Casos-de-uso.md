---
titulo: Casos de uso
subtitulo: Los 49 casos de uso de Consorcio Transparente en la web, la app Android y el servidor, con sus actores, flujos, mensajes de error textuales y la historia de usuario que cubre cada uno.
---

## 1. Introducción

Este documento describe los casos de uso del sistema tal como están construidos en el código del commit `3491656`. Cada ficha se escribió leyendo la pantalla que lo dispara (web y Android), el repositorio o hook que guarda los datos, la regla de Firestore que lo protege y, cuando corresponde, la Cloud Function que lo completa en el servidor. Los mensajes entre comillas angulares («») son los textos exactos que muestra la interfaz.

Las fichas siguen la plantilla PL04 de la cátedra: identificador, nombre, actores, precondiciones, disparador, flujo principal, flujos alternativos y postcondiciones. Se agregan la plataforma donde está disponible, la historia de usuario (HU-01 a HU-10 o el ítem del backlog) y los archivos fuente.

| Dato | Valor |
|---|---|
| Casos de uso documentados | 49 |
| Subsistemas | 7 |
| Disponibles en la web | 35 |
| Disponibles en la app Android | 34 |
| Ejecutados por el servidor (tareas programadas o webhook) | 5 |
| Historias de usuario cubiertas | 10 de 10 |

Fuente: web/src/pages/** · app/src/main/java/**/ui/** · firestore.rules · functions/index.js

## 2. Actores

| Actor | Descripción | Cómo se identifica en el código |
|---|---|---|
| Visitante | Persona sin sesión. Ve la landing y se registra. | Rutas `/`, `/login`, `/registro`; `LoginActivity`, `RegisterActivity`. |
| Inquilino | Vecino del edificio (incluye propietarios que habitan). Paga, vota, publica, reserva y reclama. | `users/{uid}.role = "INQUILINO"` |
| Administrador | Administración del consorcio (Ley 941). Gestiona el edificio, los fondos y la comunidad. | `role = "ADMINISTRADOR"`; función `isAdmin()` de las reglas. |
| Usuario | Cualquiera de los dos roles anteriores, cuando el caso es igual para ambos. | Sesión de Firebase Auth. |
| Tarea programada | Cloud Function con `onSchedule` que corre sin intervención humana. | `functions/index.js` |
| Mercado Pago (webhook) | Sistema externo que avisa el resultado de un pago. | `mercadoPagoWebhook` |

### Sistemas externos

| Sistema | Casos que lo usan |
|---|---|
| Firebase Authentication | CU-01, CU-02, CU-03 |
| Cloud Storage | CU-04, CU-11, CU-12, CU-17, CU-31, CU-37, CU-39, CU-40 |
| Cloud Functions | CU-18, CU-19, CU-22, CU-23, CU-30, CU-34, CU-41, CU-48 |
| Cloud Messaging | CU-03, CU-30, CU-37, CU-38, CU-47, CU-48 |
| Mercado Pago | CU-18, CU-19, CU-41 |
| API Series de Tiempo (datos.gob.ar) | CU-22 |

## 3. Diagramas generales por subsistema

Cada diagrama muestra a la izquierda el actor principal de cada caso y, dentro del recuadro, los casos de uso del subsistema.

### 3.1 Cuenta y acceso

```mermaid
flowchart LR
    A0(["👤 Visitante"])
    A1(["👤 Usuario (Inquilino o Administrador)"])
    A2(["👤 Usuario"])
    subgraph S["Cuenta y acceso"]
        CU01("CU-01 · Registrarse")
        CU02("CU-02 · Iniciar sesión")
        CU03("CU-03 · Cerrar sesión")
        CU04("CU-04 · Editar mi perfil")
        CU05("CU-05 · Activar el modo simple")
    end
    A0 --- CU01
    A1 --- CU02
    A2 --- CU03
    A2 --- CU04
    A2 --- CU05
```

Figura 1. Cuenta y acceso: CU-01 a CU-05.

### 3.2 Edificio y unidades

```mermaid
flowchart LR
    A0(["👤 Usuario sin edificio"])
    A1(["👤 Administrador"])
    subgraph S["Edificio y unidades"]
        CU06("CU-06 · Crear un edificio")
        CU07("CU-07 · Configurar cobros y vencimientos")
        CU08("CU-08 · Invitar vecinos")
        CU09("CU-09 · Asignar piso, letra y coeficiente")
        CU10("CU-10 · Asignar montos de alquiler y expensas")
    end
    A0 --- CU06
    A1 --- CU07
    A1 --- CU08
    A1 --- CU09
    A1 --- CU10
```

Figura 2. Edificio y unidades: CU-06 a CU-10.

### 3.3 Gastos, expensas y rendición

```mermaid
flowchart LR
    A0(["👤 Administrador"])
    A1(["👤 Usuario"])
    subgraph S["Gastos, expensas y rendición"]
        CU11("CU-11 · Registrar un gasto con comprobante")
        CU12("CU-12 · Editar o borrar un gasto")
        CU13("CU-13 · Calcular y aplicar expensas")
        CU14("CU-14 · Consultar la rendición de cuentas")
        CU15("CU-15 · Exportar la rendición a PDF")
    end
    A0 --- CU11
    A0 --- CU12
    A0 --- CU13
    A1 --- CU14
    A1 --- CU15
```

Figura 3. Gastos, expensas y rendición: CU-11 a CU-15.

### 3.4 Pagos

```mermaid
flowchart LR
    A0(["👤 Inquilino"])
    A1(["👤 Mercado Pago (webhook)"])
    A2(["👤 Administrador"])
    A3(["👤 Inquilino / Administrador"])
    A4(["👤 Tarea programada"])
    subgraph S["Pagos"]
        CU16("CU-16 · Consultar mis facturas del período")
        CU17("CU-17 · Pagar por transferencia")
        CU18("CU-18 · Pagar con Mercado Pago")
        CU19("CU-19 · Confirmar un pago de Mercado Pago")
        CU20("CU-20 · Aprobar o rechazar un comprobante")
        CU21("CU-21 · Consultar el historial de pagos")
        CU22("CU-22 · Actualizar el alquiler por IPC")
        CU23("CU-23 · Cargar el IPC a mano")
        CU24("CU-24 · Consultar el estado de cobros del mes")
    end
    A0 --- CU16
    A0 --- CU17
    A0 --- CU18
    A1 --- CU19
    A2 --- CU20
    A3 --- CU21
    A4 --- CU22
    A2 --- CU23
    A2 --- CU24
```

Figura 4. Pagos: CU-16 a CU-24.

### 3.5 Votaciones y muro

```mermaid
flowchart LR
    A0(["👤 Administrador"])
    A1(["👤 Inquilino / Administrador"])
    A2(["👤 Usuario"])
    A3(["👤 Tarea programada"])
    A4(["👤 Autor"])
    subgraph S["Votaciones y muro"]
        CU25("CU-25 · Crear una votación")
        CU26("CU-26 · Editar o borrar una votación")
        CU27("CU-27 · Emitir un voto")
        CU28("CU-28 · Consultar resultados")
        CU29("CU-29 · Seguir la participación")
        CU30("CU-30 · Cerrar votaciones vencidas")
        CU31("CU-31 · Proponer una publicación")
        CU32("CU-32 · Editar o borrar mi publicación pendiente")
        CU33("CU-33 · Moderar publicaciones")
        CU34("CU-34 · Depurar publicaciones antiguas")
    end
    A0 --- CU25
    A0 --- CU26
    A1 --- CU27
    A2 --- CU28
    A0 --- CU29
    A3 --- CU30
    A2 --- CU31
    A4 --- CU32
    A0 --- CU33
    A3 --- CU34
```

Figura 5. Votaciones y muro: CU-25 a CU-34.

### 3.6 Servicios del edificio

```mermaid
flowchart LR
    A0(["👤 Usuario"])
    A1(["👤 Inquilino"])
    A2(["👤 Administrador"])
    A3(["👤 Inquilino que reportó"])
    subgraph S["Servicios del edificio"]
        CU35("CU-35 · Reservar un espacio común")
        CU36("CU-36 · Editar o cancelar una reserva")
        CU37("CU-37 · Reportar un problema")
        CU38("CU-38 · Presupuestar un ticket")
        CU39("CU-39 · Confirmar la compra de materiales")
        CU40("CU-40 · Saldar un ticket con comprobante manual")
        CU41("CU-41 · Pagar un ticket con Mercado Pago")
        CU42("CU-42 · Consultar la bandeja de reclamos")
        CU43("CU-43 · Consultar proveedores y dejar una reseña")
        CU44("CU-44 · Gestionar proveedores")
        CU45("CU-45 · Consultar protocolos de emergencia")
    end
    A0 --- CU35
    A0 --- CU36
    A1 --- CU37
    A2 --- CU38
    A2 --- CU39
    A2 --- CU40
    A3 --- CU41
    A2 --- CU42
    A0 --- CU43
    A2 --- CU44
    A0 --- CU45
```

Figura 6. Servicios del edificio: CU-35 a CU-45.

### 3.7 Comunidad y avisos

```mermaid
flowchart LR
    A0(["👤 Usuario"])
    A1(["👤 Tarea programada"])
    subgraph S["Comunidad y avisos"]
        CU46("CU-46 · Consultar cumpleaños")
        CU47("CU-47 · Recibir notificaciones push")
        CU48("CU-48 · Enviar recordatorios diarios")
        CU49("CU-49 · Ver novedades sin leer")
    end
    A0 --- CU46
    A0 --- CU47
    A1 --- CU48
    A0 --- CU49
```

Figura 7. Comunidad y avisos: CU-46 a CU-49.

## 4. Cuenta y acceso

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-01 | Registrarse | Visitante | Web · Android |
| CU-02 | Iniciar sesión | Usuario (Inquilino o Administrador) | Web · Android |
| CU-03 | Cerrar sesión | Usuario | Web · Android |
| CU-04 | Editar mi perfil | Usuario | Web · Android |
| CU-05 | Activar el modo simple | Usuario | Android |

<div class="ficha"><div class="fh"><span>CU-01 · Registrarse</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Visitante</td></tr><tr><td>Actores secundarios</td><td>Firebase Auth</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>—</td></tr><tr><td>Precondiciones</td><td>El visitante no tiene cuenta.</td></tr><tr><td>Disparador</td><td>Elige «Crear cuenta» / «Soy inquilino nuevo».</td></tr><tr><td>Flujo principal</td><td><ol><li>Completa nombre, correo, contraseña y, opcionalmente, el código del edificio que le dio el Administrador.</li><li>Presiona «Crear cuenta».</li><li>El sistema crea el usuario en Firebase Auth.</li><li>Si hay código, verifica que exista <code>buildings/{código}</code>.</li><li>Crea <code>users/{uid}</code> con rol <code>INQUILINO</code> y el <code>buildingId</code> validado.</li><li>Muestra «Cuenta creada» (web) o entra a la app (Android).</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Datos incompletos o contraseña de menos de 6 caracteres: «Completá tu nombre, correo y una contraseña de al menos 6 caracteres.»</li><li>4a. Código inexistente: la cuenta queda sin edificio; la web muestra «Cuenta creada, sin edificio» («Tu cuenta se creó, pero no encontramos un edificio con ese código…»).</li><li>3a. Correo ya registrado: Firebase Auth rechaza el alta y se muestra el error.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Existe <code>users/{uid}</code> con rol <code>INQUILINO</code>.</td></tr><tr><td>Fuente</td><td><code>auth/RegisterPage.tsx · ui/auth/RegisterActivity.kt · FirebaseAuthRepository.register</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-02 · Iniciar sesión</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario (Inquilino o Administrador)</td></tr><tr><td>Actores secundarios</td><td>Firebase Auth</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>—</td></tr><tr><td>Precondiciones</td><td>El usuario tiene cuenta.</td></tr><tr><td>Disparador</td><td>Abre la app o <code>/login</code>.</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa correo y contraseña y presiona «Ingresar».</li><li>El sistema autentica contra Firebase Auth.</li><li>Lee <code>users/{uid}</code> para conocer el rol y el edificio.</li><li>Redirige: Inquilino a «Mis facturas» (web) o Inicio (app); Administrador al panel «Inicio».</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Campos vacíos (Android): «Completá tu correo y contraseña».</li><li>2a. Credenciales inválidas: se muestra el error y no se ingresa.</li><li>3a. Usuario sin edificio: «Tu usuario todavía no está asignado a un edificio.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Sesión activa; en Android, el dispositivo queda suscripto a los tópicos de aviso.</td></tr><tr><td>Fuente</td><td><code>auth/LoginPage.tsx · auth/useAuth.ts · ui/auth/LoginActivity.kt · MainActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-03 · Cerrar sesión</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>—</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>Elige «Cerrar sesión».</td></tr><tr><td>Flujo principal</td><td><ol><li>En Android, el sistema desuscribe el dispositivo de los tópicos del edificio, del staff y del usuario.</li><li>Cierra la sesión de Firebase Auth.</li><li>Vuelve a la landing (web) o al ingreso (app).</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Sin sesión; el dispositivo deja de recibir avisos.</td></tr><tr><td>Fuente</td><td><code>components/Layout.tsx · ui/mas/MasFragment.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-04 · Editar mi perfil</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>Perfil</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>Entra a «Mi perfil».</td></tr><tr><td>Flujo principal</td><td><ol><li>Cambia foto, nombre, teléfono y fecha de nacimiento (en la web, también piso y letra).</li><li>Presiona «Guardar perfil» / «Guardar».</li><li>Si hay foto nueva, la sube a <code>profile_photos/{uid}/</code>.</li><li>Actualiza <code>users/{uid}</code> y la copia pública <code>residentProfiles/{uid}</code> (sin teléfono ni montos).</li><li>Muestra «Perfil guardado.» / «Perfil actualizado.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>4a. Error de escritura: «No se pudo guardar el perfil. Probá de nuevo.»</li><li>1a. El Inquilino ve su coeficiente de copropiedad pero no puede editarlo.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Perfil actualizado y visible para los vecinos en Cumpleaños.</td></tr><tr><td>Fuente</td><td><code>pages/PerfilPage.tsx · ui/perfil/ProfileActivity.kt · FirebaseProfileRepository</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-05 · Activar el modo simple</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>Accesibilidad</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada en Android.</td></tr><tr><td>Disparador</td><td>Toca «Modo simple (letra más grande)» en Más.</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema guarda la preferencia en el dispositivo (<code>SimpleModePrefs</code>).</li><li>Recrea las pantallas con letra 1,3× y texto secundario en negro.</li><li>Inicio reemplaza las métricas por tres botones: «Ver mis facturas», «Reclamar un problema» y «Ver avisos».</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Preferencia guardada sólo en ese dispositivo.</td></tr><tr><td>Fuente</td><td><code>util/SimpleModePrefs.kt · ui/BaseActivity.kt · ui/dashboard/DashboardFragment.kt</code></td></tr></table></div>

## 5. Edificio y unidades

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-06 | Crear un edificio | Usuario sin edificio | Android |
| CU-07 | Configurar cobros y vencimientos | Administrador | Android |
| CU-08 | Invitar vecinos | Administrador | Android |
| CU-09 | Asignar piso, letra y coeficiente | Administrador | Web |
| CU-10 | Asignar montos de alquiler y expensas | Administrador | Web · Android |

<div class="ficha"><div class="fh"><span>CU-06 · Crear un edificio</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Usuario sin edificio</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-09</td></tr><tr><td>Precondiciones</td><td>El usuario no tiene <code>buildingId</code>.</td></tr><tr><td>Disparador</td><td>Entra a Más → «Configuración del edificio».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra «Creá tu edificio».</li><li>El usuario completa nombre, dirección, conceptos que cobra, días de vencimiento, anticipación del aviso, espacios comunes, CBU y alias.</li><li>Presiona «Crear edificio».</li><li>El sistema crea <code>buildings/{id}</code> con <code>adminUid</code> = el usuario.</li><li>En la misma operación cambia su rol a <code>ADMINISTRADOR</code> y le asigna el <code>buildingId</code> (bootstrap permitido por la regla).</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Ningún concepto marcado: «Elegí al menos un concepto para cobrar (alquiler y/o expensas).»</li><li>5a. Un usuario que ya tiene edificio no puede crear otro (regla <code>create</code> de <code>buildings</code>).</li></ul></td></tr><tr><td>Postcondiciones</td><td>El usuario es Administrador del edificio nuevo.</td></tr><tr><td>Fuente</td><td><code>ui/building/BuildingConfigActivity.kt · FirebaseBuildingRepository.createBuilding · firestore.rules</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-07 · Configurar cobros y vencimientos</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-09</td></tr><tr><td>Precondiciones</td><td>El edificio existe.</td></tr><tr><td>Disparador</td><td>Entra a «Configuración del edificio».</td></tr><tr><td>Flujo principal</td><td><ol><li>Edita «Cobra alquiler», «Cobra expensas», «Día de vencimiento del alquiler (1-28)», «Día de vencimiento de expensas (1-28)», «Días de anticipación para la notificación», espacios comunes, CBU y alias.</li><li>Presiona «Guardar cambios».</li><li>El sistema actualiza <code>buildings/{id}</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Sin concepto marcado: mismo mensaje que CU-06.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Los recordatorios y la pantalla Pagar usan la nueva configuración.</td></tr><tr><td>Fuente</td><td><code>ui/building/BuildingConfigViewModel.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-08 · Invitar vecinos</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Inquilino</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-09</td></tr><tr><td>Precondiciones</td><td>El edificio existe.</td></tr><tr><td>Disparador</td><td>Abre «Configuración del edificio».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra «Código para invitar vecinos: {id}».</li><li>El Administrador presiona «Copiar código» y lo comparte.</li><li>El vecino lo usa en CU-01.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>El vecino queda asignado al edificio al registrarse.</td></tr><tr><td>Fuente</td><td><code>ui/building/BuildingConfigActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-09 · Asignar piso, letra y coeficiente</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-03 / v8</td></tr><tr><td>Precondiciones</td><td>Hay inquilinos registrados en el edificio.</td></tr><tr><td>Disparador</td><td>Entra a «Unidades».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema lista a los inquilinos con Piso, Letra, Alquiler, Expensas y Coeficiente (%).</li><li>El Administrador edita los valores de una fila.</li><li>El sistema guarda en <code>users/{uid}</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. «Quitar asignación»: pide «Sí, quitar» y limpia piso y letra sin borrar la cuenta.</li><li>3a. Un Administrador de otro edificio no puede escribir (regla).</li></ul></td></tr><tr><td>Postcondiciones</td><td>Datos de unidad actualizados; el coeficiente queda disponible para CU-13.</td></tr><tr><td>Fuente</td><td><code>pages/UnidadesPage.tsx · hooks/useBuildingResidents.ts</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-10 · Asignar montos de alquiler y expensas</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-03</td></tr><tr><td>Precondiciones</td><td>Hay inquilinos en el edificio.</td></tr><tr><td>Disparador</td><td>Entra a «Unidades» (web) o «Vecinos» (app).</td></tr><tr><td>Flujo principal</td><td><ol><li>Carga «Monto de alquiler» y «Monto de expensas» de un inquilino.</li><li>Presiona «Guardar».</li><li>El sistema actualiza <code>rentAmount</code> y <code>expensesAmount</code> y muestra «Monto actualizado.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>3a. El propio inquilino no puede cambiar estos campos (regla de <code>users</code>).</li></ul></td></tr><tr><td>Postcondiciones</td><td>El inquilino ve el nuevo monto en Facturas/Pagar.</td></tr><tr><td>Fuente</td><td><code>ui/vecinos/VecinosActivity.kt · pages/UnidadesPage.tsx</code></td></tr></table></div>

## 6. Gastos, expensas y rendición

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-11 | Registrar un gasto con comprobante | Administrador | Web · Android |
| CU-12 | Editar o borrar un gasto | Administrador | Web |
| CU-13 | Calcular y aplicar expensas | Administrador | Web |
| CU-14 | Consultar la rendición de cuentas | Usuario | Web · Android |
| CU-15 | Exportar la rendición a PDF | Usuario | Web · Android |

<div class="ficha"><div class="fh"><span>CU-11 · Registrar un gasto con comprobante</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-01</td></tr><tr><td>Precondiciones</td><td>Sesión de un miembro del edificio.</td></tr><tr><td>Disparador</td><td>«+ Agregar gasto» (web) o «Cargar gasto» (app).</td></tr><tr><td>Flujo principal</td><td><ol><li>Completa descripción, categoría (8 fijas), proveedor, monto y adjunta la foto del comprobante.</li><li>Opcional (web): marca «¿Es un gasto individual de un inquilino?» y lo elige.</li><li>El sistema sube la foto a <code>receipts/{buildingId}/</code>.</li><li>Crea el gasto con estado <code>VERIFICADO</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Sin comprobante (web): el gasto se guarda <code>BLOQUEADO</code> y no entra en la liquidación.</li><li>1b. Sin comprobante (Android): «El comprobante es obligatorio: no se puede guardar un gasto sin foto de la factura.»</li><li>1c. Descripción o monto inválido: «Revisá la descripción y el monto.»</li><li>4a. Un <code>VERIFICADO</code> sin <code>receiptUrl</code> lo rechaza la regla de Firestore.</li></ul></td></tr><tr><td>Postcondiciones</td><td>El gasto aparece en Gastos, Facturas y Rendición de cuentas.</td></tr><tr><td>Fuente</td><td><code>pages/GastosPage.tsx · ui/facturas/AddExpenseActivity.kt · firestore.rules (expenses)</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-12 · Editar o borrar un gasto</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-01</td></tr><tr><td>Precondiciones</td><td>El gasto existe.</td></tr><tr><td>Disparador</td><td>«Editar» o «Borrar» en la fila.</td></tr><tr><td>Flujo principal</td><td><ol><li>Edita los datos o agrega el comprobante faltante.</li><li>Guarda: si ahora tiene comprobante, pasa a «Verificado».</li><li>«Borrar» pide confirmación y elimina el documento.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. «No se pudo guardar el cambio. Probá de nuevo.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Gasto actualizado o eliminado.</td></tr><tr><td>Fuente</td><td><code>pages/GastosPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-13 · Calcular y aplicar expensas</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>Expensas dinámicas</td></tr><tr><td>Precondiciones</td><td>Hay gastos verificados en el período y coeficientes cargados.</td></tr><tr><td>Disparador</td><td>Panel «Calcular expensas de AAAA-MM».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema suma los gastos comunes <code>VERIFICADO</code> del período (sin los imputados).</li><li>Para cada inquilino con unidad: expensa = gastos comunes × coeficiente + lo imputado a él.</li><li>Muestra la vista previa.</li><li>El Administrador presiona «Calcular y aplicar a N inquilino(s)».</li><li>El sistema escribe <code>expensesAmount</code> de cada uno.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Falta el coeficiente de un inquilino con unidad: el cálculo se bloquea con aviso.</li><li>5a. «No se pudo aplicar el cálculo. Probá de nuevo.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Los inquilinos ven la nueva expensa en «Mis facturas».</td></tr><tr><td>Fuente</td><td><code>pages/GastosPage.tsx · lib/expensasLiquidacion.ts</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-14 · Consultar la rendición de cuentas</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>Backlog 1 / Ley 941</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>Entra a «Rendición de cuentas».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra el período actual con «Total gastado» y el desglose por categoría.</li><li>El usuario navega con «Mes anterior»/«Mes siguiente» (app) o el selector de mes (web).</li><li>Expande una categoría para ver cada gasto con su proveedor y «Ver comprobante».</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Gastos sin comprobante: «+ N gasto(s) pendiente(s) de comprobante (…), no incluido(s) en este total.»</li><li>1b. Sin gastos: «Todavía no hay gastos registrados este período.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/RendicionPage.tsx · lib/rendicion.ts · ui/rendicion/*</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-15 · Exportar la rendición a PDF</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Apps del teléfono</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>Backlog 1</td></tr><tr><td>Precondiciones</td><td>CU-14 en curso.</td></tr><tr><td>Disparador</td><td>«⬇ Descargar PDF» (app) o «Descargar / Imprimir» (web).</td></tr><tr><td>Flujo principal</td><td><ol><li>Android genera el PDF con <code>PdfDocument</code> y abre «Compartir rendición de cuentas».</li><li>La web abre el diálogo de impresión del navegador (guardar como PDF).</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. «No hay ninguna app instalada para compartir el PDF.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>PDF con el desglose del mes.</td></tr><tr><td>Fuente</td><td><code>ui/rendicion/RendicionPdfGenerator.kt · pages/RendicionPage.tsx</code></td></tr></table></div>

## 7. Pagos

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-16 | Consultar mis facturas del período | Inquilino | Web · Android |
| CU-17 | Pagar por transferencia | Inquilino | Web · Android |
| CU-18 | Pagar con Mercado Pago | Inquilino | Web · Android |
| CU-19 | Confirmar un pago de Mercado Pago | Mercado Pago (webhook) | Servidor |
| CU-20 | Aprobar o rechazar un comprobante | Administrador | Android |
| CU-21 | Consultar el historial de pagos | Inquilino / Administrador | Web · Android |
| CU-22 | Actualizar el alquiler por IPC | Tarea programada | Servidor |
| CU-23 | Cargar el IPC a mano | Administrador | Web |
| CU-24 | Consultar el estado de cobros del mes | Administrador | Web |

<div class="ficha"><div class="fh"><span>CU-16 · Consultar mis facturas del período</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-03</td></tr><tr><td>Precondiciones</td><td>El inquilino tiene montos asignados.</td></tr><tr><td>Disparador</td><td>«Mis facturas» (web) o Más → «Pagar alquiler/expensas» (app).</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra Alquiler (con el desglose del IPC si se aplicó) y Expensas por separado.</li><li>Muestra el total del período y el estado del pago.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Sin montos: «No tenés un monto de alquiler/expensas cargado todavía — consultá con tu administración.» / «Todavía no tenés un monto asignado. Consultá a tu Administrador.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/inquilino/FacturasPage.tsx · ui/pagos/PagarActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-17 · Pagar por transferencia</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-03</td></tr><tr><td>Precondiciones</td><td>CU-16; no hay pago del período, o el anterior fue rechazado.</td></tr><tr><td>Disparador</td><td>Adjunta el comprobante.</td></tr><tr><td>Flujo principal</td><td><ol><li>Copia CBU/alias («Copiado al portapapeles.») y transfiere desde su banco.</li><li>Adjunta la imagen del comprobante y presiona «Enviar comprobante».</li><li>El sistema sube la imagen a <code>payments/{buildingId}/</code>.</li><li>Crea <code>payments/{uid}_{periodo}</code> con <code>TRANSFERENCIA</code>, <code>A_VERIFICAR</code> y el total exacto.</li><li>Muestra «Tu comprobante está en revisión por el Administrador.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>4a. Monto distinto de alquiler + expensas o id ajeno: la regla rechaza la escritura.</li><li>4b. Pago rechazado previamente: se actualiza el mismo documento a <code>A_VERIFICAR</code>.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Pago pendiente de verificación.</td></tr><tr><td>Fuente</td><td><code>hooks/useMyPayments.ts · FirebasePaymentRepository.uploadReceipt · firestore.rules (payments)</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-18 · Pagar con Mercado Pago</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino</td></tr><tr><td>Actores secundarios</td><td>Mercado Pago, Cloud Functions</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-04</td></tr><tr><td>Precondiciones</td><td>CU-16; funciones desplegadas con credenciales.</td></tr><tr><td>Disparador</td><td>«Pagar con Mercado Pago».</td></tr><tr><td>Flujo principal</td><td><ol><li>El cliente invoca <code>createMercadoPagoPreference</code> con edificio y período.</li><li>La función calcula el monto en el servidor, crea el pago <code>MERCADO_PAGO</code> / <code>A_VERIFICAR</code> y la preferencia.</li><li>El cliente abre el checkout (Custom Tab en Android).</li><li>El inquilino paga en Mercado Pago y vuelve.</li><li>Se ejecuta CU-19.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. «No se pudo iniciar el pago con Mercado Pago. Probá de nuevo en un rato.»</li><li>4a. Cierra el checkout sin pagar: puede reintentar; el mismo documento se reutiliza.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Pago en confirmación: «Tu pago por Mercado Pago está siendo confirmado. Esto puede tardar unos minutos.»</td></tr><tr><td>Fuente</td><td><code>functions/index.js (createMercadoPagoPreference) · ui/pagos/PagarViewModel.kt · hooks/useMyPayments.ts</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-19 · Confirmar un pago de Mercado Pago</span><span>Servidor</span></div><table><tr><td>Actor principal</td><td>Mercado Pago (webhook)</td></tr><tr><td>Actores secundarios</td><td>Cloud Functions</td></tr><tr><td>Plataforma</td><td>Servidor</td></tr><tr><td>Historia</td><td>HU-04</td></tr><tr><td>Precondiciones</td><td>Existe una preferencia creada por CU-18 o CU-41.</td></tr><tr><td>Disparador</td><td>Mercado Pago envía la notificación.</td></tr><tr><td>Flujo principal</td><td><ol><li><code>mercadoPagoWebhook</code> valida la firma con el secreto.</li><li>Consulta el pago en Mercado Pago.</li><li>Si <code>external_reference</code> empieza con <code>ticket_</code>, marca el ticket <code>RESUELTO</code> con el id del pago.</li><li>Si no, marca el pago del período <code>PAGADO</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Firma inválida: responde error y no escribe nada.</li><li>3a. Referencia con formato inesperado: se registra un aviso y no se escribe.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Pago o ticket resuelto sin intervención del Administrador.</td></tr><tr><td>Fuente</td><td><code>functions/index.js (mercadoPagoWebhook, resolveRentPayment, resolveTicketPayment)</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-20 · Aprobar o rechazar un comprobante</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-03</td></tr><tr><td>Precondiciones</td><td>Hay pagos <code>A_VERIFICAR</code> por transferencia.</td></tr><tr><td>Disparador</td><td>Más → «Panel de cobros».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema lista los vecinos con estado Pagado, A verificar, Pendiente o Mercado Pago (pendiente).</li><li>El Administrador abre el comprobante («Comprobante por $X»).</li><li>Presiona «Aprobar»: el pago pasa a <code>PAGADO</code> con fecha y verificador.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Monto distinto del asignado hoy: «Comprobante por $X (el monto asignado hoy es $Y)».</li><li>3a. «Rechazar» con «Motivo del rechazo»: el pago pasa a <code>RECHAZADO</code> y el inquilino ve el motivo.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Estado de cobro actualizado.</td></tr><tr><td>Fuente</td><td><code>ui/pagos/CobrosActivity.kt · CobrosViewModel</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-21 · Consultar el historial de pagos</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino / Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>Backlog 6</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>«Ver historial de meses anteriores» (app) o la tabla «Historial» (web); el Administrador desde «Ver historial» en Cobros.</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra los últimos 12 meses con estado, monto, fecha y motivo de rechazo.</li><li>Los meses sin pago aparecen como «Sin pago registrado».</li><li>«Ver comprobante» abre la imagen con zoom.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>ui/pagos/HistorialPagosActivity.kt · pages/inquilino/FacturasPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-22 · Actualizar el alquiler por IPC</span><span>Servidor</span></div><table><tr><td>Actor principal</td><td>Tarea programada</td></tr><tr><td>Actores secundarios</td><td>datos.gob.ar</td></tr><tr><td>Plataforma</td><td>Servidor</td></tr><tr><td>Historia</td><td>IPC</td></tr><tr><td>Precondiciones</td><td>Día 1 del mes, 03:00.</td></tr><tr><td>Disparador</td><td>Cloud Scheduler dispara <code>applyMonthlyRentIpcIncrease</code>.</td></tr><tr><td>Flujo principal</td><td><ol><li>Consulta la serie 145.3_INGNACUAL_DICI_M_38.</li><li>Para cada inquilino con alquiler, calcula el aumento.</li><li>Escribe <code>rentAdjustments/{uid}_{periodo}</code> y actualiza <code>rentAmount</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. La API no responde: no se aplica nada y queda pendiente de CU-23.</li><li>3a. Ya hay ajuste para ese período: no se aplica de nuevo (idempotente).</li></ul></td></tr><tr><td>Postcondiciones</td><td>Alquiler actualizado con trazabilidad.</td></tr><tr><td>Fuente</td><td><code>functions/index.js</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-23 · Cargar el IPC a mano</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Functions</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>IPC</td></tr><tr><td>Precondiciones</td><td>La API no respondió ese mes.</td></tr><tr><td>Disparador</td><td>Panel «Alquiler — historial de IPC» en Unidades.</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa el «% de IPC de este mes (carga manual)».</li><li>Presiona «Aplicar a todo el edificio».</li><li>La función <code>applyManualRentIpcIncrease</code> verifica el rol y aplica el mismo cálculo con <code>source = MANUAL</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>3a. Un Inquilino no puede invocarla.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Historial con la vía «manual».</td></tr><tr><td>Fuente</td><td><code>pages/UnidadesPage.tsx · functions/index.js</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-24 · Consultar el estado de cobros del mes</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-03</td></tr><tr><td>Precondiciones</td><td>Sesión de Administrador.</td></tr><tr><td>Disparador</td><td>Pantalla «Inicio» de la web.</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra «Expensas cobradas este mes», «Inquilinos morosos», «Gastos verificados del mes» y «Tickets a cobrar».</li><li>Lista «Estado de pagos» por unidad.</li><li>El Administrador filtra por Todos, Pagado, A verificar, Rechazado o Pendiente.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Sin montos asignados: «Todavía no le asignaste un monto a ningún inquilino — cargalo en Unidades.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/InicioPage.tsx · lib/paymentFilter.ts</code></td></tr></table></div>

## 8. Votaciones y muro

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-25 | Crear una votación | Administrador | Web · Android |
| CU-26 | Editar o borrar una votación | Administrador | Web |
| CU-27 | Emitir un voto | Inquilino / Administrador | Web · Android |
| CU-28 | Consultar resultados | Usuario | Web · Android |
| CU-29 | Seguir la participación | Administrador | Web |
| CU-30 | Cerrar votaciones vencidas | Tarea programada | Servidor |
| CU-31 | Proponer una publicación | Usuario | Web · Android |
| CU-32 | Editar o borrar mi publicación pendiente | Autor | Web |
| CU-33 | Moderar publicaciones | Administrador | Web · Android |
| CU-34 | Depurar publicaciones antiguas | Tarea programada | Servidor |

<div class="ficha"><div class="fh"><span>CU-25 · Crear una votación</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>Sesión de Administrador.</td></tr><tr><td>Disparador</td><td>«+ Nueva votación».</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa tema, descripción, opciones («+ Agregar opción») y fecha de cierre.</li><li>Presiona «Crear votación» / guardar.</li><li>El sistema crea <code>votes/{id}</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Sin tema: «Poné un tema para la votación.»</li><li>3a. Menos de dos opciones: la regla rechaza la creación.</li><li>3b. Un Inquilino no puede crear votaciones (regla).</li></ul></td></tr><tr><td>Postcondiciones</td><td>Votación activa visible para todos.</td></tr><tr><td>Fuente</td><td><code>pages/VotacionesPage.tsx · ui/votaciones/CreateVoteActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-26 · Editar o borrar una votación</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>La votación existe.</td></tr><tr><td>Disparador</td><td>«Editar» o «Borrar».</td></tr><tr><td>Flujo principal</td><td><ol><li>Edita los datos y presiona «Actualizar», o confirma «Sí, borrar».</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Votación modificada o eliminada.</td></tr><tr><td>Fuente</td><td><code>pages/VotacionesPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-27 · Emitir un voto</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino / Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>Votación abierta; el usuario no votó.</td></tr><tr><td>Disparador</td><td>Abre la votación.</td></tr><tr><td>Flujo principal</td><td><ol><li>Elige una opción.</li><li>Presiona «Votar» / «Emitir voto».</li><li>El sistema crea <code>responses/{uid}</code> con el índice elegido.</li><li>Muestra los resultados.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>3a. Ya votó: la regla rechaza el segundo voto; la pantalla muestra «Ya votaste».</li><li>1a. Votación cerrada: sólo se ven los resultados.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Voto registrado, no modificable.</td></tr><tr><td>Fuente</td><td><code>pages/inquilino/VotarPage.tsx · ui/votaciones/VoteDetailActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-28 · Consultar resultados</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>Votó o la votación cerró.</td></tr><tr><td>Disparador</td><td>Abre la votación.</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema cuenta las respuestas por opción y muestra barras con cantidad y porcentaje.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>hooks/useVotes.ts · VoteRepository.getResultCounts</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-29 · Seguir la participación</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>Votación creada.</td></tr><tr><td>Disparador</td><td>Pantalla «Votaciones».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra «N de M votaron» con barra y porcentaje.</li><li>Despliega «Falta votar (N)» con los nombres.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. «Todos los vecinos con unidad asignada ya votaron.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/VotacionesPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-30 · Cerrar votaciones vencidas</span><span>Servidor</span></div><table><tr><td>Actor principal</td><td>Tarea programada</td></tr><tr><td>Actores secundarios</td><td>Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Servidor</td></tr><tr><td>Historia</td><td>HU-02</td></tr><tr><td>Precondiciones</td><td>Cada 15 minutos.</td></tr><tr><td>Disparador</td><td><code>closeExpiredVotes</code>.</td></tr><tr><td>Flujo principal</td><td><ol><li>Busca votaciones con <code>closesAt</code> vencido y <code>isClosed = false</code>.</li><li>Cuenta los votos y guarda <code>finalCounts</code> con <code>isClosed = true</code>.</li><li>Avisa al tópico <code>building_{id}</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Votación cerrada y resultados fijos.</td></tr><tr><td>Fuente</td><td><code>functions/index.js</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-31 · Proponer una publicación</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-05</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>«Publicar un aviso» / «Publicar».</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa título, mensaje e imagen opcional.</li><li>Presiona «Publicar» / «Enviar a moderación».</li><li>El sistema crea la publicación en estado <code>PENDIENTE</code>.</li><li>Informa «Tu publicación se va a ver en el muro apenas se apruebe.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>3a. «No se pudo publicar. Probá de nuevo.»</li><li>3b. Crear directamente <code>APROBADO</code> lo rechaza la regla.</li></ul></td></tr><tr><td>Postcondiciones</td><td>Publicación en la cola de moderación.</td></tr><tr><td>Fuente</td><td><code>components/PublishPost.tsx · ui/muro/CreatePostActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-32 · Editar o borrar mi publicación pendiente</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Autor</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-05</td></tr><tr><td>Precondiciones</td><td>La publicación es suya y está <code>PENDIENTE</code>.</td></tr><tr><td>Disparador</td><td>«Editar» o «Borrar».</td></tr><tr><td>Flujo principal</td><td><ol><li>Edita y guarda, o confirma «Sí, borrar».</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Aprobada: ya no puede editarla ni borrarla (regla).</li><li>1b. «No se pudo borrar la publicación. Probá de nuevo.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>components/PublishPost.tsx · firestore.rules (posts)</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-33 · Moderar publicaciones</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-05</td></tr><tr><td>Precondiciones</td><td>Hay publicaciones pendientes.</td></tr><tr><td>Disparador</td><td>«N publicación(es) esperando tu aprobación» (app) o «Muro — moderación» (web).</td></tr><tr><td>Flujo principal</td><td><ol><li>Revisa cada publicación pendiente.</li><li>Presiona «Aprobar» o «Rechazar».</li><li>El sistema actualiza el estado.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. «No hay publicaciones pendientes.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Las aprobadas aparecen en el muro de todos.</td></tr><tr><td>Fuente</td><td><code>pages/ModeracionMuroPage.tsx · ui/muro/ModerationActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-34 · Depurar publicaciones antiguas</span><span>Servidor</span></div><table><tr><td>Actor principal</td><td>Tarea programada</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Servidor</td></tr><tr><td>Historia</td><td>HU-05</td></tr><tr><td>Precondiciones</td><td>Todos los días 03:00.</td></tr><tr><td>Disparador</td><td><code>deleteOldPosts</code>.</td></tr><tr><td>Flujo principal</td><td><ol><li>Borra las publicaciones con más de 30 días, en cualquier estado.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Muro sin historial viejo.</td></tr><tr><td>Fuente</td><td><code>functions/index.js</code></td></tr></table></div>

## 9. Servicios del edificio

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-35 | Reservar un espacio común | Usuario | Web · Android |
| CU-36 | Editar o cancelar una reserva | Usuario | Web · Android |
| CU-37 | Reportar un problema | Inquilino | Web · Android |
| CU-38 | Presupuestar un ticket | Administrador | Android |
| CU-39 | Confirmar la compra de materiales | Administrador | Android |
| CU-40 | Saldar un ticket con comprobante manual | Administrador | Android |
| CU-41 | Pagar un ticket con Mercado Pago | Inquilino que reportó | Web · Android |
| CU-42 | Consultar la bandeja de reclamos | Administrador | Web |
| CU-43 | Consultar proveedores y dejar una reseña | Usuario | Web · Android |
| CU-44 | Gestionar proveedores | Administrador | Web · Android |
| CU-45 | Consultar protocolos de emergencia | Usuario | Web · Android |

<div class="ficha"><div class="fh"><span>CU-35 · Reservar un espacio común</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-06</td></tr><tr><td>Precondiciones</td><td>El edificio tiene espacios (o SUM por defecto).</td></tr><tr><td>Disparador</td><td>Entra a «Reservar espacios».</td></tr><tr><td>Flujo principal</td><td><ol><li>Elige espacio y fecha.</li><li>El sistema muestra las 4 franjas como Libre, Ocupado o Tu reserva.</li><li>Elige una franja libre y confirma («{espacio} el {fecha} de {franja}. ¿Confirmás?»).</li><li>El sistema crea <code>reservations/{espacio}_{fecha}_{franja}</code>.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>4a. Franja tomada al mismo tiempo: «Ese horario ya está reservado, o no se pudo guardar. Probá con otro.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Reserva en «Mis próximas reservas».</td></tr><tr><td>Fuente</td><td><code>pages/inquilino/ReservasPage.tsx · ui/reservas/*</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-36 · Editar o cancelar una reserva</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-06</td></tr><tr><td>Precondiciones</td><td>La reserva es suya y futura.</td></tr><tr><td>Disparador</td><td>«Editar» o «Cancelar».</td></tr><tr><td>Flujo principal</td><td><ol><li>Para editar, elige el nuevo día y horario («Elegí el nuevo día y horario para tu reserva de {espacio}.»).</li><li>Para cancelar, confirma.</li><li>El sistema borra la reserva (y crea la nueva si editó).</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Menos de 24 horas (Android): «Sólo podés cancelar o editar con al menos 24 horas de anticipación.»</li><li>3a. «No se pudo cancelar la reserva. Probá de nuevo.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Franja liberada.</td></tr><tr><td>Fuente</td><td><code>ui/reservas/ReservasActivity.kt · pages/inquilino/ReservasPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-37 · Reportar un problema</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage, Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-10</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>«Reportar problema» / «Reportar un problema».</td></tr><tr><td>Flujo principal</td><td><ol><li>Elige la categoría y describe el problema; adjunta foto opcional.</li><li>En la web elige «¿Quién lo resuelve?»: un proveedor del directorio o «Lo ve Administración».</li><li>Presiona «Reportar».</li><li>El sistema crea el ticket <code>REPORTADO</code>.</li><li><code>onTicketCreated</code> avisa al Administrador.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. «Elegí un proveedor de la lista, o dejalo para Administración.»</li><li>4a. «No se pudo reportar el problema. Probá de nuevo.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Ticket visible para el inquilino y el Administrador.</td></tr><tr><td>Fuente</td><td><code>pages/inquilino/TicketsPage.tsx · ui/tickets/CreateTicketActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-38 · Presupuestar un ticket</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-10</td></tr><tr><td>Precondiciones</td><td>Ticket <code>REPORTADO</code>.</td></tr><tr><td>Disparador</td><td>Abre el ticket.</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa el «Monto estimado» (0 = «A cotizar»).</li><li>Presiona «Guardar presupuesto».</li><li>El ticket pasa a <code>EN_PRESUPUESTO</code>; <code>onTicketStatusChanged</code> avisa al inquilino.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>ui/tickets/TicketDetailActivity.kt · TicketRepository.setBudget</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-39 · Confirmar la compra de materiales</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-10</td></tr><tr><td>Precondiciones</td><td>Ticket <code>EN_PRESUPUESTO</code>.</td></tr><tr><td>Disparador</td><td>Abre el ticket.</td></tr><tr><td>Flujo principal</td><td><ol><li>Ingresa el «Monto real de la compra» y adjunta el comprobante.</li><li>Presiona «Confirmar compra y pasar a cobrar».</li><li>El ticket pasa a <code>A_COBRAR</code> con «Monto a pagar: $X».</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>TicketRepository.uploadPurchaseReceipt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-40 · Saldar un ticket con comprobante manual</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>Cloud Storage</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-10 / Expensas dinámicas</td></tr><tr><td>Precondiciones</td><td>Ticket <code>A_COBRAR</code>.</td></tr><tr><td>Disparador</td><td>«Adjuntar comprobante de pago».</td></tr><tr><td>Flujo principal</td><td><ol><li>Adjunta el comprobante.</li><li>Responde «¿Este gasto es general o de un inquilino?» («Gasto general del edificio» o individual de quien reportó).</li><li>El sistema marca el ticket <code>RESUELTO</code> y crea el gasto con la categoría mapeada.</li><li>Muestra «Este ticket está resuelto y archivado para auditoría.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>Gasto incorporado a la liquidación (general o individual).</td></tr><tr><td>Fuente</td><td><code>TicketRepository.markPaid · ui/tickets/TicketDetailActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-41 · Pagar un ticket con Mercado Pago</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Inquilino que reportó</td></tr><tr><td>Actores secundarios</td><td>Mercado Pago, Cloud Functions</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-10 / HU-04</td></tr><tr><td>Precondiciones</td><td>Ticket <code>A_COBRAR</code> reportado por el usuario.</td></tr><tr><td>Disparador</td><td>«Pagar con Mercado Pago».</td></tr><tr><td>Flujo principal</td><td><ol><li>El cliente invoca <code>createTicketMercadoPagoPreference</code>.</li><li>La función verifica que el usuario sea quien reportó y el estado, y crea la preferencia.</li><li>El inquilino paga; CU-19 marca el ticket <code>RESUELTO</code>.</li><li>La ficha muestra «Pagado por Mercado Pago.»</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. Otro usuario o estado distinto: la función rechaza.</li><li>3a. Alternativa: «O subí el comprobante de una transferencia manual».</li></ul></td></tr><tr><td>Postcondiciones</td><td>Ticket resuelto.</td></tr><tr><td>Fuente</td><td><code>functions/index.js · pages/inquilino/TicketsPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-42 · Consultar la bandeja de reclamos</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>HU-10</td></tr><tr><td>Precondiciones</td><td>Sesión de Administrador.</td></tr><tr><td>Disparador</td><td>«Reclamos».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema lista los tickets con categoría, estado, fecha y a quién le corresponde.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. «Todavía no hay reclamos reportados en este edificio.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/TicketsAdminPage.tsx</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-43 · Consultar proveedores y dejar una reseña</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-08</td></tr><tr><td>Precondiciones</td><td>Hay proveedores cargados.</td></tr><tr><td>Disparador</td><td>«Proveedores» / «Directorio de proveedores».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema lista nombre, rubro y teléfono.</li><li>El usuario abre la ficha: promedio de estrellas y reseñas.</li><li>Escribe un comentario, elige estrellas y presiona «Enviar reseña».</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>3a. «Escribí un comentario antes de enviar la reseña.»</li></ul></td></tr><tr><td>Postcondiciones</td><td>Reseña publicada y promedio recalculado.</td></tr><tr><td>Fuente</td><td><code>pages/inquilino/ProveedoresPage.tsx · ui/proveedores/ProviderDetailActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-44 · Gestionar proveedores</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Administrador</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-08</td></tr><tr><td>Precondiciones</td><td>Sesión de Administrador.</td></tr><tr><td>Disparador</td><td>«+ Agregar proveedor», «Editar» o «Eliminar».</td></tr><tr><td>Flujo principal</td><td><ol><li>Completa nombre, rubro y teléfono.</li><li>Guarda.</li><li>Para eliminar, confirma.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. «Completá nombre, categoría y teléfono.» / «Completá al menos el nombre y el teléfono.»</li><li>3a. «¿Eliminar este proveedor? También se pierden sus reseñas.»</li><li>2a. Un Inquilino no puede escribir (regla).</li></ul></td></tr><tr><td>Postcondiciones</td><td>Directorio actualizado para todos los edificios.</td></tr><tr><td>Fuente</td><td><code>pages/ProveedoresAdminPage.tsx · ui/proveedores/AddEditProviderActivity.kt</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-45 · Consultar protocolos de emergencia</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Teléfono</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>HU-07</td></tr><tr><td>Precondiciones</td><td>—</td></tr><tr><td>Disparador</td><td>«Protocolos de emergencia».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema muestra el aviso de que no reemplaza a Defensa Civil.</li><li>Lista los teléfonos (Bomberos 100, SAME 107, Policía 911, Defensa Civil 103) con «Llamar» (app).</li><li>El usuario abre Incendio, Sismo, Corte de luz o Inundación y lee los pasos.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>ui/protocolos/EmergencyProtocols.kt · lib/emergencyProtocols.ts</code></td></tr></table></div>

## 10. Comunidad y avisos

| ID | Caso de uso | Actor | Plataforma |
|---|---|---|---|
| CU-46 | Consultar cumpleaños | Usuario | Web · Android |
| CU-47 | Recibir notificaciones push | Usuario | Android |
| CU-48 | Enviar recordatorios diarios | Tarea programada | Servidor |
| CU-49 | Ver novedades sin leer | Usuario | Web |

<div class="ficha"><div class="fh"><span>CU-46 · Consultar cumpleaños</span><span>Web · Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web · Android</td></tr><tr><td>Historia</td><td>Comunidad</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada.</td></tr><tr><td>Disparador</td><td>«Cumpleaños».</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema lee <code>residentProfiles</code> del edificio.</li><li>Muestra «Hoy» y «Próximos» con día y mes, nunca el año.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>2a. «Todavía no hay cumpleaños cargados. Agregá el tuyo desde "Mi perfil".»</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>pages/CumpleanosPage.tsx · lib/birthdays.ts</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-47 · Recibir notificaciones push</span><span>Android</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Android</td></tr><tr><td>Historia</td><td>HU-02/09/10</td></tr><tr><td>Precondiciones</td><td>App instalada con permiso de notificaciones.</td></tr><tr><td>Disparador</td><td>Una función envía un aviso a un tópico.</td></tr><tr><td>Flujo principal</td><td><ol><li>Al abrir la app, <code>MainActivity</code> suscribe al tópico del edificio, al del staff (Administrador) y al del usuario.</li><li>El teléfono recibe el aviso aunque la app esté cerrada.</li></ol></td></tr><tr><td>Flujos alternativos</td><td><ul><li>1a. Sin permiso (Android 13+): no se muestran avisos.</li></ul></td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>MainActivity.kt · NotificationRepository</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-48 · Enviar recordatorios diarios</span><span>Servidor</span></div><table><tr><td>Actor principal</td><td>Tarea programada</td></tr><tr><td>Actores secundarios</td><td>Cloud Messaging</td></tr><tr><td>Plataforma</td><td>Servidor</td></tr><tr><td>Historia</td><td>HU-09</td></tr><tr><td>Precondiciones</td><td>Todos los días 09:00.</td></tr><tr><td>Disparador</td><td><code>sendDueDateReminders</code> y <code>sendBirthdayReminders</code>.</td></tr><tr><td>Flujo principal</td><td><ol><li>Para cada edificio, compara el día actual con el vencimiento menos <code>reminderDaysBefore</code>.</li><li>Si coincide, avisa al tópico del edificio.</li><li>Busca cumpleaños del día y los anuncia.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>functions/index.js</code></td></tr></table></div>

<div class="ficha"><div class="fh"><span>CU-49 · Ver novedades sin leer</span><span>Web</span></div><table><tr><td>Actor principal</td><td>Usuario</td></tr><tr><td>Actores secundarios</td><td>—</td></tr><tr><td>Plataforma</td><td>Web</td></tr><tr><td>Historia</td><td>Comunidad</td></tr><tr><td>Precondiciones</td><td>Sesión iniciada en la web.</td></tr><tr><td>Disparador</td><td>Carga del menú.</td></tr><tr><td>Flujo principal</td><td><ol><li>El sistema cuenta publicaciones, reclamos y cumpleaños posteriores a <code>notificationsSeenAt</code>.</li><li>Muestra la campanita con el total y un indicador por sección.</li><li>Al entrar a la sección la marca como vista.</li></ol></td></tr><tr><td>Flujos alternativos</td><td>—</td></tr><tr><td>Postcondiciones</td><td>—</td></tr><tr><td>Fuente</td><td><code>hooks/useNotifications.ts · components/Layout.tsx</code></td></tr></table></div>

## 11. Matriz de trazabilidad

Relación entre historias de usuario, casos de uso y requisitos funcionales (documentos «Requisitos funcionales — Web» y «— Mobile (APK)»).

| Historia de usuario | Casos de uso | Requisitos web | Requisitos móviles |
|---|---|---|---|
| HU-01 Auditoría documental obligatoria | CU-11, CU-12, CU-14, CU-15 | RFW-20 a RFW-22, RFW-25, RFW-60 | RFM-11 a RFM-13, RFM-45 |
| HU-02 Votaciones vinculantes | CU-25 a CU-30 | RFW-34 a RFW-40 | RFM-14 a RFM-18 |
| HU-03 Pago de alquiler y/o expensas | CU-10, CU-16, CU-17, CU-20, CU-21, CU-24 | RFW-13 a RFW-15, RFW-27, RFW-29 a RFW-33 | RFM-22, RFM-23, RFM-25 a RFM-28 |
| HU-04 Mercado Pago | CU-18, CU-19, CU-41 | RFW-28, RFW-50 | RFM-24, RFM-36 |
| HU-05 Muro con moderación | CU-31 a CU-34 | RFW-41 a RFW-46 | RFM-19 a RFM-21 |
| HU-06 Reserva de espacios | CU-35, CU-36 | RFW-53 a RFW-56 | RFM-29 a RFM-31 |
| HU-07 Protocolos de emergencia | CU-45 | RFW-59 | RFM-44 |
| HU-08 Directorio de proveedores | CU-43, CU-44 | RFW-57, RFW-58 | RFM-42, RFM-43 |
| HU-09 Cobros y vencimientos | CU-06 a CU-08, CU-48 | — | RFM-38 a RFM-41 |
| HU-10 Incidentes de mantenimiento | CU-37 a CU-42 | RFW-47 a RFW-52 | RFM-32 a RFM-37 |
| Backlog IPC y expensas dinámicas | CU-09, CU-13, CU-22, CU-23 | RFW-15, RFW-18, RFW-19, RFW-23, RFW-24 | — |
| Cuenta, perfil y comunidad | CU-01 a CU-05, CU-46, CU-47, CU-49 | RFW-01 a RFW-12, RFW-61 | RFM-01 a RFM-08, RFM-46 a RFM-48 |
