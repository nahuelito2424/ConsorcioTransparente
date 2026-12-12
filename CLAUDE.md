# CLAUDE.md

Contexto para trabajar en este repo. Documentación completa en [`docs/`](./docs/) y en
[`README.md`](./README.md) — este archivo es el resumen orientado a cómo colaborar acá,
no un reemplazo de esos documentos.

## Qué es este proyecto

**Consorcio Transparente** es el MVP de una tesis universitaria (TP de Planificación de
Seminario Final): una app para la gestión de propiedades horizontales
(edificios/consorcios) en **CABA, Argentina**: pago de expensas, fondo de reserva,
votaciones vinculantes por unidad, muro con moderación, reserva de espacios comunes, gestión de incidentes de
mantenimiento, directorio de proveedores y protocolos de emergencia. Tres roles:
Administrador, Propietario (paga las expensas —art. 2048 CCyC— y vota por su unidad;
puede integrar el consejo, `users/{uid}.councilMember`) e Inquilino (ocupante: no paga
al consorcio ni vota). **El consorcio no cobra alquiler** — es un contrato privado entre
propietario e inquilino; se quitó en la corrección del docente (v11 de
`docs/roadmap.md`), junto con su actualización por IPC. Toda cuenta nace `INQUILINO`;
sólo el Administrador asigna Propietario. Dos plataformas, mismo backend de Firebase:
la app Android (Kotlin, `app/`) y una web (React, `web/`), las dos con los tres roles —
ver "Web" más abajo.

El trabajo está organizado en 10 Historias de Usuario (HU-01 a HU-10). Antes de tocar
una pantalla o agregar una funcionalidad, leer:

- [`docs/especificacion-funcional.md`](./docs/especificacion-funcional.md) — qué hace
  cada historia, roles, reglas de negocio, marco legal de CABA, ideas futuras.
- [`docs/arquitectura.md`](./docs/arquitectura.md) — cómo está construido: capas,
  modelo de datos de Firestore, seguridad, Cloud Functions, convenciones.
- [`docs/roadmap.md`](./docs/roadmap.md) — qué está implementado y qué falta, en orden
  sugerido.

## Estado actual (resumen — la tabla completa está en `docs/roadmap.md`)

Las 10 Historias de Usuario (HU-01 a HU-10) de la app Android están implementadas,
incluida la mejora de Mercado Pago para reparaciones. Sobre eso se agregó la v1 de la
web para Administradores (gestión de unidades, gastos y perfiles — ver abajo).
Un detalle a tener en cuenta al tocar código relacionado:
- HU-07 (protocolos de emergencia) no terminó siendo PDFs oficiales descargados: es una
  guía de texto redactada a partir de lineamientos generales, con el disclaimer
  correspondiente en la pantalla (ver `docs/especificacion-funcional.md`).

La v1 de la web incluyó por un tiempo una liquidación automática de expensas por
alícuota (`/liquidacion`, `buildings/{id}/units`) — se eliminó del todo: el
Administrador vuelve a tipear el monto de expensas de cada propietario a mano
(`users/{uid}.expensesAmount`), igual que ya hacía `VecinosActivity` en
Android, ahora también desde la web (`UnidadesPage.tsx`, ver "Web" más abajo). Ese
concepto volvió después con su nombre técnico correcto, coeficiente de copropiedad
(`users/{uid}.coefficient`, sólo lo edita el Administrador desde Unidades — ver "Web"
más abajo), y ahora sí calcula: expensas = gastos comunes VERIFICADO del período ×
coeficiente de cada propietario, más el aporte al fondo de reserva (% sobre esa parte,
`buildings/{id}.reserveFundPercent`, art. 2050 CCyC) y lo que se le haya imputado
individualmente (si se imputó a un inquilino, lo paga el propietario de su misma unidad)
— "Gastos del mes" tiene el botón "Calcular y aplicar" que lo escribe en
`users/{uid}.expensesAmount`, el desglose en `expensasLiquidaciones/{uid}_{periodo}` y
el aporte en `reserveFundMovements/{periodo}` (ver `lib/expensasLiquidacion.ts`); los
retiros del fondo exigen comprobante en `firestore.rules`. El campo de Unidades sigue
siendo editable a mano para corregir un caso puntual.

Votaciones: vota cada unidad a través de su propietario, con el coeficiente en la
respuesta (la regla lo compara con el del perfil), y se aprueba por doble mayoría de
unidades y coeficientes (art. 2060) — `lib/votacion.ts` (web), `VoteResult.kt`
(Android) y `tallyDoubleMajority` en `closeExpiredVotes` (Functions): mantener los tres
alineados.

## Stack y convenciones (detalle en `docs/arquitectura.md`)

- Kotlin, Views + ViewBinding (sin Compose), Navigation Component, MVVM con
  `ViewModel` + `LiveData`, corrutinas. Sin capa de dominio ni inyección de
  dependencias (Hilt/Koin).
- Cada `XRepository` es una interfaz en `data/repository/` con dos implementaciones:
  `FirebaseXRepository` (real) y `MockXRepository` en `data/repository/mock/` (datos en
  memoria, sin Firebase). `RepositoryProvider` elige cuál instanciar según
  `BuildConfig.USE_MOCK_DATA`, que fija el product flavor (`prod`/`mock`, ver
  `app/build.gradle.kts`). Cada `ViewModel` sigue tomando el repo como default value en
  su constructor (`= RepositoryProvider.foo`), no un contenedor de DI. El flavor `mock`
  se loguea con `admin@mock.com` / `propietario@mock.com` / `inquilino@mock.com`
  (cualquier contraseña) — ver README para el detalle. El flavor `emulator` usa los mismos repositorios
  Firebase que `prod`, pero apuntados al Firebase Local Emulator Suite de la PC
  (`ConsorcioApp`, proyecto `demo-consorcio-transparente`, con su propio
  `app/src/emulator/google-services.json` y `applicationIdSuffix = ".emulator"`, así que
  convive con la de prod): se loguea con los usuarios de la semilla de la web
  (`admin@test.com` / `test1234`). Push (FCM) no tiene emulador, así que en esta variante
  "Cerrar sesión" se queda esperando la desuscripción de tópicos — limpiar los datos de la
  app en su lugar.
- **Modo simple** (accesibilidad): toggle en Más que guarda `SimpleModePrefs`
  (`SharedPreferences` del dispositivo). Todas las Activity heredan de `ui/BaseActivity`
  en vez de `AppCompatActivity` directo; cuando el modo está prendido, aplica letra más
  grande app-wide (`Configuration.fontScale` en `attachBaseContext`) y cambia el texto
  secundario a negro pleno (tema `Theme.ConsorcioTransparente.Simple`, atributo
  `?attr/colorTextSecondary` — no usar `@color/text_secondary` directo en layouts
  nuevos). `DashboardFragment`/`fragment_dashboard.xml` además muestra 3 botones
  gigantes en vez de las tarjetas de métricas cuando el modo está prendido.
- Firebase: Auth, Firestore, Storage, Cloud Messaging, Cloud Functions (Node.js,
  `functions/index.js`: `onSchedule`, triggers de Firestore `onDocumentCreated`/
  `onDocumentUpdated`, una función callable (`onCall`) y una HTTP pública (`onRequest`,
  el webhook de Mercado Pago). Sólo las implementaciones `FirebaseXRepository` hablan
  con esto; las `MockXRepository` no.
- Un `Repository` (interfaz + Firebase/Mock) por feature, un `data class` por colección
  en `data/model/`, una pantalla por carpeta en `ui/<feature>/`. Estado async siempre con
  el sealed class `util/Resource.kt` (`Loading`/`Success`/`Error`) — no introducir otro
  patrón de estado sin que el usuario lo pida.
- **Idioma**: comentarios de código y strings de UI en español (Argentina); nombres de
  código en inglés (convención Kotlin estándar).
- Cada modelo/repositorio documenta qué HU implementa y **por qué** está modelado así
  (no qué hace la función — eso ya lo dice el nombre). Mantener ese estilo.
- **Ninguna regla de negocio con consecuencias reales vive solo en la UI.** Si agregás
  o cambiás una validación importante en una pantalla, revisá si `firestore.rules` (o
  `storage.rules`) necesita el mismo cambio.

## Web

`web/` — React 19 + TypeScript + Vite + Tailwind CSS v4 (sin librería de componentes:
estaban haciendo que todo este tipo de producto se vea igual), `react-router-dom`,
Firebase JS SDK contra el **mismo proyecto de Firebase** que la app Android. Dirección
visual: **"Bento Grid"** (tarjetas modulares redondeadas, paleta navy/pastel — ver
`src/styles/index.css` y los componentes compartidos `Card`/`Button`/`KpiCard`/
`StatusStamp`/`PageHeader`/`EmptyState`/`icons.tsx`), la misma que usa la app Android
(`app/src/main/res/values/themes.xml`) y la que reemplazó a la dirección anterior
("libro contable", ver `docs/superpowers/specs/2026-10-23-web-admin-liquidacion-design.md`,
hoy sólo histórico). Cualquier pantalla nueva se construye con esos componentes
compartidos, no con clases de Tailwind repetidas a mano. El visor de comprobantes y
fotos con zoom a pantalla completa (`src/components/Lightbox.tsx`, sin librería
nueva: CSS transform a mano) es transversal a toda la web — el equivalente Android es
`ui/common/ZoomableImageView.kt` + `ui/common/ImageLightbox.kt`
(`Context.showImageLightbox(url)`, también sin librería nueva).

Sin sesión iniciada, `/` muestra una landing pública (`src/pages/LandingPage.tsx`: logo,
vista previa de cada función, botones a `/login` y `/registro`) en vez de mandar directo
al login — ver `RootRoute` en `src/App.tsx`. `/registro` (`src/auth/RegisterPage.tsx`) da
de alta inquilinos nuevos con un código de edificio opcional, misma lógica que
`RegisterViewModel`/`FirebaseAuthRepository.register` de Android (rol siempre
INQUILINO, sin edificio válido el perfil queda sin `buildingId` hasta que alguien se lo
asigne — mismo mensaje que ya mostraba `RequireRole.tsx`).

Los tres roles pueden loguearse (`src/auth/useAuth.ts`); qué pantallas ve
cada uno lo decide el ruteo (`src/App.tsx`, `src/auth/RequireRole.tsx`,
`src/auth/homeForRole.ts`), no el login. El Administrador tiene su panel (ver
`isAdmin()` en `firestore.rules`, igual que en Android): asignación de rol, consejo, piso,
letra, expensas y coeficiente de copropiedad de cada residente ya registrado
(`src/pages/UnidadesPage.tsx`, escribe `users/{uid}.role`/`.councilMember`/`.floor`/
`.letter`/`.expensesAmount`/`.coefficient` directo — no hay unidades precreadas, ver "Estado
actual" arriba; el coeficiente lo ve pero no lo edita el propio residente, desde "Mi
perfil"); seguimiento de votaciones
(`src/pages/VotacionesPage.tsx`: progreso, quién falta votar, creación/edición/borrado
de convocatorias); moderación del muro y, desde esta pasada, publicar un aviso propio
igual que el Inquilino (`src/pages/ModeracionMuroPage.tsx`: aprobar/rechazar
publicaciones — antes sólo disponible en Android — más el mismo formulario de
publicar, compartido vía `src/components/PublishPost.tsx`); una bandeja de
reclamos de sólo lectura (`src/pages/TicketsAdminPage.tsx`: a quién le corresponde cada
ticket — a un proveedor del directorio o a Administración — lo elige el propio
Inquilino al reportarlo, ver `Ticket.routing` en `types.ts`, sin equivalente en Android
todavía); y alta/edición/borrado de proveedores (`src/pages/ProveedoresAdminPage.tsx`,
antes sólo editable desde Android y sólo por Administrador). `/muro`, `/tickets` y
`/proveedores` muestran una pantalla u otra según el rol en la misma ruta (ver
`MuroRoute`/`TicketsRoute`/`ProveedoresRoute` en `App.tsx`), mismo criterio que ya
usaba `Home()` para `/`. Una campanita de notificaciones (`src/hooks/useNotifications.ts`)
muestra, por categoría del menú, cuántos ítems nuevos hay sin ver (`Muro`/`Reclamos`
del Administrador, `Cumpleaños` de todos) — entrar a esa pantalla la marca
como vista (`users/{uid}.notificationsSeenAt`).

Los residentes tienen su propio set de pantallas con paridad de funciones con la app:
Mis expensas (pagar y ver historial) y Votar sólo para el Propietario, Consejo de
propietarios (`/consejo`, sólo `councilMember`), Muro, Reclamar un problema (tickets, eligiendo
él mismo si se deriva a un proveedor del directorio o a Administración), Reservar
espacios, Proveedores, Protocolos de emergencia y Rendición de cuentas (esta última
visible para todos los roles — ver `src/pages/RendicionPage.tsx`).

"Mi perfil" (`src/pages/PerfilPage.tsx`) y "Cumpleaños" (`src/pages/CumpleanosPage.tsx`)
son de todos los roles: cada uno carga su foto (Storage, `profile_photos/{uid}/...`),
teléfono, fecha de nacimiento (sólo día/mes se muestra, nunca el año — ver
`lib/birthdays.ts`) y piso/letra de su unidad (`floor`/`letter`, texto libre, sin
validar contra nada — el Administrador puede corregirlo igual desde Unidades), y eso
se guarda a la vez en `users/{uid}` (privado, con los campos financieros) y en
`buildings/{buildingId}/residentProfiles/{uid}` (copia pública sin esos campos ni
piso/letra, porque un vecino no puede leer el `users/{uid}` de otro — mismo criterio
de denormalización que `posts.authorName`). Un `onSchedule` diario en Cloud Functions
(`sendBirthdayReminders`, `functions/index.js`) avisa por FCM al tópico
`building_{buildingId}` cuando a alguien le toca el cumpleaños.

Términos y condiciones y política de privacidad (Ley 25.326): `web/src/legal/*.md`, los
sirve la web (`/terminos`, `/privacidad`, `LegalPage.tsx`) y la APK los copia como
assets (`LegalActivity`); registrarse exige aceptarlos (`acceptedLegalVersion`/
`acceptedLegalAt`). Al cambiarlos, subir la versión en los dos clientes.

Cada pantalla nueva se construye leyendo el repositorio Kotlin equivalente
(`data/repository/Firebase*.kt`) y replicando su misma colección/forma de documento/ruta
de Storage, para que los dos clientes cumplan las mismas `firestore.rules`/`storage.rules`.

Para desarrollar sin un proyecto de Firebase real: Firebase Local Emulator Suite
(`firebase emulators:start --project demo-consorcio-transparente` desde la raíz,
`cd web && npm run seed` para datos de prueba) — ver `web/README.md`. El emulador de
Functions (necesario desde que la web también llama a `createMercadoPagoPreference`
—HU-04, expensas, ver `src/hooks/useMyPayments.ts`— y a
`createTicketMercadoPagoPreference`, igual que Android) necesita
`cd functions && npm install` una vez antes de levantar la suite (`firebase.json` ya
lo declara en el puerto 5001); sin credenciales reales de Mercado Pago, la llamada se
resuelve igual (confirma que el callable, el auth y la validación de rol del lado
servidor andan) pero termina en el mismo `HttpsError` "unavailable" que tira la función
cuando no puede crear la preferencia. A diferencia
de Android, acá sí hay tests automatizados: `web/src/lib/` tiene varios módulos de
cálculo puro cubiertos con Vitest (fechas de período, filtro de pagos, cumpleaños,
etc.) y `web/tests/firestore-rules.test.ts` (reglas de Firestore nuevas,
`@firebase/rules-unit-testing` contra el emulador real).

## Antes de compilar

`app/google-services.json` en el repo es una plantilla con valores falsos. Sin
reemplazarlo por uno real de un proyecto de Firebase propio, la app compila pero ningún
llamado a Firebase funciona — salvo que uses el flavor `mock` (ver abajo), que no lo
necesita. Pasos completos para el proyecto real en
[`README.md`](./README.md#antes-de-compilar-crear-el-proyecto-de-firebase).

```bash
./gradlew assembleProdDebug   # contra Firebase real
./gradlew assembleMockDebug   # sin Firebase, con datos de prueba en memoria
./gradlew assembleEmulatorDebug  # Firebase Local Emulator Suite de la PC (10.0.2.2)
```

`gradle.properties` fija `org.gradle.java.home` al JBR de Android Studio de esta
máquina (AGP 8.11 necesita Java 17+); si el build falla por versión de Java en otra
PC, ajustar o borrar esa línea.

No hay tests automatizados en la app Android (carpetas `test`/`androidTest` vacías del
template) — la verificación es compilar + probar en el emulador; el flavor `emulator`
tiene un recorrido automatizado por adb contra el Emulator Suite
(`docs/entregables/fuentes/pruebas/apk-emulador.py`). La web sí tiene tests (ver "Web"
arriba), y las Cloud Functions tienen una prueba de integración en el emulador
(`firebase emulators:exec --only auth,firestore,functions --project
demo-consorcio-transparente "node functions/test/emulator-integration.cjs"`).

## Cómo trabajar en este repo

- El repo ya tiene git inicializado, con commit inicial hecho. Dos ramas principales:
  `main` (producción, estable) y `develop` (integración de desarrollo). El trabajo del
  día a día se hace en `develop` (o en ramas de feature sobre `develop`) y se mergea a
  `main` para lo que esté listo para producción.
- Al implementar una historia pendiente, actualizar la tabla de estado en
  `docs/roadmap.md` y el comentario de clase correspondiente (mismo estilo que las HU
  ya implementadas), no solo el código.
- Si una decisión de esta guía queda obsoleta (por ejemplo, se agrega DI o se cambia el
  wrapper de estado), actualizar este archivo en el mismo cambio.
