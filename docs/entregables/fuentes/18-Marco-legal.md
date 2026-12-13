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
| Formulario redactado campo por campo | Hecho (tabla 5.4) |
| Presentación de los dos trámites ante la AAIP | **No se presenta todavía, por decisión**: la plataforma no trata datos reales (sólo cuentas de prueba). Se presenta antes de abrirla a usuarios reales, con el CUIT/CUIL y la clave fiscal del titular |
| Constancia de inscripción en la plataforma | Se agrega a la política de privacidad cuando la AAIP otorgue el número de inscripción |

**Por qué no se inscribe ahora.** La obligación de inscribir (arts. 3 y 21) recae sobre quien forma y explota una base de datos personales. Hoy la plataforma es el producto de un proyecto final: está publicada para demostración y su base sólo contiene cuentas de prueba creadas para las pruebas y los videos. Inscribir ahora daría de alta ante el Estado una base que todavía no existe en los hechos. Por eso se dejó todo listo (procedimiento, formulario campo por campo, medidas de seguridad y consulta previa) para presentarlo en el momento en que corresponde: **antes de que se registre el primer usuario real**. Hasta entonces, la plataforma no se difunde ni se invita a cargar datos reales.

### 5.3 Procedimiento

Son **dos trámites**, en este orden, los dos gratuitos y en línea. Se hacen en Trámites a Distancia (TAD, tramitesadistancia.gob.ar) con CUIT/CUIL y clave fiscal nivel 2 o superior.

**Trámite 1 — Inscripción del Responsable al Registro Nacional de Bases de Datos**

1. En TAD, buscar el trámite por ese nombre.
2. En «Identificación del Responsable de la base de datos», elegir **privado** y completar los datos del titular.
3. Tildar «leído» en la declaración jurada y confirmar.
4. Guardar el **código de registro del responsable**, que llega por correo: lo pide el segundo trámite.

Importante. El instructivo pide adjuntar el estatuto o contrato social, que una persona humana no tiene. Antes de iniciar, consultar qué documento va en su lugar a registrobasesdedatos@aaip.gob.ar (modelo de consulta en 5.6).

**Trámite 2 — Inscripción de Bases de Datos Privadas**

1. En TAD, buscar el trámite por ese nombre.
2. Completar el formulario con la tabla 5.4, que sigue el orden de los campos del instructivo oficial.
3. Revisar bien **nombre y finalidad**: una vez confirmado el trámite no se pueden modificar.
4. Tildar «leído» y confirmar. Guardar la constancia.

La inscripción no vence. Si cambian los datos declarados, se informa con el trámite de modificación.

Fuente: argentina.gob.ar, «Inscribir un responsable de bases de datos personales privadas» e instructivos de TAD de la AAIP (consultados el 12/12/2026)

### 5.4 Datos para el formulario

| Campo del formulario | Qué cargar |
|---|---|
| CUIT/CUIL del responsable | El del titular, Nahuel Martín Ramallo (lo completa el titular) |
| Registro N° | El código que llega por correo al terminar el trámite 1 |
| Nombre de fantasía | Consorcio Transparente |
| Nombre de la base | USUARIOS DE CONSORCIO TRANSPARENTE (en mayúsculas, sin abreviaturas, acentos ni puntos) |
| Finalidad | Gestión de consorcios de propiedad horizontal: liquidación y cobro de expensas, rendición de cuentas, votaciones por unidad funcional, reservas, reclamos de mantenimiento y comunicaciones del edificio. Si la lista no tiene una opción que corresponda, «Otros» con este texto |
| Naturaleza de los datos | No contiene datos sensibles (art. 2 de la Ley 25.326) ni de antecedentes penales o contravencionales |
| Tipo de datos | Identificatorios (nombre, correo, teléfono, foto, fecha de nacimiento); de la unidad (piso, departamento, rol, coeficiente); patrimoniales (expensas, pagos y comprobantes); de participación (votos, publicaciones, reservas, reclamos, reseñas) |
| Forma de recolección | Directamente del titular (registro y perfil) y por cesión de origen privado (el Administrador del consorcio carga los datos de la unidad) |
| Destino de los datos | No se ceden con fines comerciales. Mercado Pago recibe monto, período e identificador del pago cuando el titular elige ese medio. Google (Firebase) los trata como proveedor de infraestructura |
| Forma de actualización | Por el propio titular desde «Mi perfil» y por el Administrador del consorcio |
| Periodicidad de actualización | Permanente, cada vez que cambia un dato |
| Conservación | Mientras la cuenta esté activa y hasta 30 días después del pedido de baja. Publicaciones del muro: 30 días. Pagos, gastos y comprobantes: el plazo que exige la rendición de cuentas del consorcio (art. 2067 CCyC) |
| Seguridad / accesibilidad | Cuentas personales con contraseña cifrada, reglas de acceso en el servidor por rol y por edificio, conexiones HTTPS, infraestructura replicada por el proveedor (detalle en 5.5) |
| Rol de las personas con acceso | Titular de la plataforma; Administrador del consorcio (sólo los datos de su edificio); consejo de propietarios (sólo los pagos del período) |
| Transferencia internacional | Sí: Estados Unidos (Google LLC, Firebase). Verificar la región del proyecto en la consola de Firebase y agregar el país si es otro |
| Modo de interrelacionar la información | Correo electrónico (identifica la cuenta de forma única) |
| Forma de ejercer los derechos | Correo electrónico |
| Domicilio y contacto | Domicilio legal del titular (lo completa el titular) y mramalo28@gmail.com |
| Requisitos | Escribir desde el correo de la cuenta, con nombre, edificio y el pedido concreto |
| Procedimiento | Recibido el pedido y verificada la cuenta, se responde el acceso dentro de los 10 días corridos (art. 14) y se rectifica, actualiza o suprime dentro de los 5 días hábiles (art. 16) |

### 5.5 Medidas de seguridad

Siguen las *Medidas de seguridad recomendadas* de la AAIP (Resolución AAIP 47/2018).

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

### 5.6 Consulta previa a la AAIP

Texto para enviar a registrobasesdedatos@aaip.gob.ar:

> Asunto: Inscripción de responsable privado — persona humana
>
> Buenos días. Soy una persona humana y quiero inscribirme como responsable de una base de datos privada en el Registro Nacional de Bases de Datos Personales. El instructivo de TAD pide adjuntar el estatuto o contrato social, que no corresponde a mi caso. ¿Qué documentación tengo que adjuntar en su lugar? La plataforma es el proyecto final de una carrera y todavía no tiene usuarios reales: ¿corresponde inscribir la base ahora o al comenzar a operar? Muchas gracias.
