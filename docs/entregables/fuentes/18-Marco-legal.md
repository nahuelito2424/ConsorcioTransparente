---
titulo: Marco legal — Términos, privacidad y base de datos
subtitulo: Términos y condiciones de uso, política de privacidad y procedimiento de inscripción de la base de datos de usuarios ante la Agencia de Acceso a la Información Pública (Ley 25.326).
---

## 1. Alcance

Este documento reúne los tres requisitos legales que la plataforma necesita antes de operar con usuarios reales:

- **Términos y condiciones de uso** (sección 3): reglas de uso, roles, pagos, valor de las votaciones y responsabilidad. Se apoyan en el Código Civil y Comercial (arts. 2037–2072, propiedad horizontal) y en la Ley 24.240 de Defensa del Consumidor.
- **Política de privacidad** (sección 4): qué datos personales se recolectan, para qué, quién los ve, con quién se comparten y cómo ejercer los derechos de acceso, rectificación y supresión (Ley 25.326, arts. 6, 14 y 16).
- **Inscripción de la base de datos** (sección 5): la Ley 25.326 exige inscribir en el Registro Nacional de Bases de Datos toda base de datos personales que no sea de uso exclusivamente personal (arts. 3 y 21).

Fuente: web/src/legal/terminos.md · web/src/legal/privacidad.md · Ley 25.326 · CCyC arts. 2037–2072

## 2. Implementación en la plataforma

Los dos textos tienen **una sola fuente**: los archivos `web/src/legal/terminos.md` y `web/src/legal/privacidad.md`. De ahí salen la web, la app y este documento, así que no pueden desincronizarse.

| Dónde | Qué se muestra | Archivo |
|---|---|---|
| Web, sin sesión | Páginas públicas `/terminos` y `/privacidad`, enlazadas desde el pie de la landing | `web/src/pages/LegalPage.tsx` |
| Web, registro | Casilla obligatoria «Leí y acepto los términos y condiciones y la política de privacidad», con enlaces a los dos textos | `web/src/auth/RegisterPage.tsx` |
| App Android, registro | La misma casilla obligatoria y dos enlaces que abren el texto completo (empaquetado como asset desde `web/src/legal/`) | `ui/auth/RegisterActivity.kt`, `ui/auth/LegalActivity.kt` |
| Perfil del usuario | Se registra la versión aceptada y la fecha: `users/{uid}.acceptedLegalVersion` y `acceptedLegalAt` | `RegisterPage.tsx`, `FirebaseAuthRepository.kt` |

Sin aceptar, no se puede crear la cuenta (las dos plataformas muestran el mismo mensaje de error). Si los textos cambian, se sube la versión (`LEGAL_VERSION`) y se avisa con 15 días de anticipación, como dicen los propios términos.

Nota. Los textos son un borrador redactado para el MVP de la tesis sobre la normativa vigente. Antes de abrir la plataforma al público conviene que los revise un abogado, en particular el responsable de la base de datos, el correo de contacto y los plazos de conservación.

## 3. Términos y condiciones de uso

<!-- include: ../../../web/src/legal/terminos.md -->

## 4. Política de privacidad

<!-- include: ../../../web/src/legal/privacidad.md -->

## 5. Inscripción de la base de datos ante la AAIP

### 5.1 Por qué corresponde

La plataforma guarda, en Firebase, datos personales de terceros (nombre, correo, teléfono, fecha de nacimiento, unidad, pagos y votos) con una finalidad que excede el uso personal. Por eso:

- El art. 3 de la Ley 25.326 dice que la formación de archivos de datos es lícita cuando se encuentran **debidamente inscriptos**.
- El art. 21 obliga a inscribir en el Registro Nacional de Bases de Datos todo archivo, registro o base de datos público o privado destinado a dar informes.
- El organismo de control y el registro están a cargo de la **Agencia de Acceso a la Información Pública (AAIP)**.

### 5.2 Estado

| Paso | Estado |
|---|---|
| Identificar la base y su contenido | Hecho (tabla 5.4) |
| Medidas de seguridad documentadas | Hecho (tabla 5.5) |
| Política de privacidad publicada y aceptada al registrarse | Hecho (sección 2) |
| Presentación del trámite ante la AAIP | **Pendiente — a cargo del titular**: requiere su CUIT/CUIL y clave fiscal; no lo puede hacer un tercero por él |
| Constancia de inscripción en la plataforma | Pendiente: se agrega a la política de privacidad cuando la AAIP otorgue el número de inscripción |

### 5.3 Procedimiento

1. **Ingresar a Trámites a Distancia (TAD)** de la Administración Pública Nacional con CUIT/CUIL y clave fiscal de AFIP/ARCA.
2. **Buscar el trámite** de inscripción en el Registro Nacional de Bases de Datos Personales de la AAIP.
3. **Cargar los datos del responsable**: persona humana titular (nombre, CUIT, domicilio legal y correo de contacto para el ejercicio de derechos).
4. **Declarar la base de datos** con los datos de la tabla 5.4: nombre, finalidad, categorías de datos, origen, cesiones y transferencias internacionales.
5. **Declarar las medidas de seguridad**, siguiendo las *Medidas de seguridad recomendadas para el tratamiento y conservación de datos personales en medios informatizados* de la AAIP (Resolución AAIP 47/2018). La tabla 5.5 ya las relaciona con la plataforma.
6. **Presentar** y guardar la constancia con el número de inscripción. El trámite es gratuito.
7. **Mantener la inscripción actualizada**: cualquier cambio en la finalidad, los datos que se recolectan, las cesiones o los proveedores se informa como modificación, en los plazos que fije la AAIP.

Importante. Los nombres exactos de los formularios de TAD y los plazos de renovación pueden cambiar; antes de presentar, verificarlos en el sitio oficial de la AAIP (argentina.gob.ar/aaip).

### 5.4 Datos para el formulario

| Campo | Valor a declarar |
|---|---|
| Nombre de la base | Usuarios de Consorcio Transparente |
| Responsable | Nahuel Martín Ramallo (titular y desarrollador de la plataforma) |
| Finalidad | Gestión de consorcios de propiedad horizontal: liquidación y cobro de expensas, rendición de cuentas, votaciones por unidad funcional, reservas de espacios comunes, reclamos de mantenimiento y comunicaciones del edificio |
| Categorías de datos | Identificatorios (nombre, correo, teléfono, foto, fecha de nacimiento); de la unidad (piso, departamento, rol, coeficiente de copropiedad); patrimoniales (expensas liquidadas, pagos y comprobantes de transferencia); de participación (votos, publicaciones, reservas, reclamos, reseñas) |
| Datos sensibles | No se recolectan (art. 2 de la Ley 25.326) |
| Origen de los datos | El propio titular al registrarse y en su perfil; el Administrador del consorcio para los datos de la unidad |
| Titulares | Propietarios, inquilinos u ocupantes y administradores de los edificios que usan la plataforma |
| Cesiones | No se ceden datos a terceros. Mercado Pago recibe sólo monto, período e identificador del pago cuando el titular elige ese medio |
| Transferencia internacional | Sí: Google LLC (Firebase) como proveedor de infraestructura, con servidores fuera de la Argentina; se ampara en el art. 12 de la Ley 25.326 y en las cláusulas contractuales modelo aprobadas por la AAIP |
| Tecnología | Base documental en la nube (Cloud Firestore), almacenamiento de archivos (Cloud Storage) y autenticación (Firebase Authentication) |
| Contacto para derechos ARCO | privacidad@consorciotransparente.com.ar (a reemplazar por la casilla definitiva antes de presentar) |

### 5.5 Medidas de seguridad

| Medida recomendada | Cómo la cumple la plataforma |
|---|---|
| Control de acceso por usuario | Cuentas personales con Firebase Authentication; contraseñas cifradas que nadie puede leer |
| Acceso mínimo necesario | Reglas de Firestore y Storage por rol (Administrador, Propietario, Inquilino, Consejo) y por edificio, verificadas con 55 pruebas automáticas contra el emulador |
| Cifrado en tránsito | Todas las conexiones por HTTPS (Firebase y Mercado Pago) |
| Datos de pago | Los datos de tarjeta los procesa Mercado Pago; la plataforma nunca los recibe |
| Minimización | Los vecinos sólo ven nombre, foto y día y mes de cumpleaños de los demás (copia pública separada `residentProfiles`) |
| Conservación limitada | Las publicaciones del muro se borran a los 30 días (función programada); el resto, según la sección 6 de la política |
| Registro de cambios con consecuencias | Los pagos, la verificación de gastos y los movimientos del fondo de reserva quedan con autor y fecha |
| Respaldo | Infraestructura gestionada por Google, con replicación del servicio |
