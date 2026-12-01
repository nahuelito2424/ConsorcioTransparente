---
titulo: Manual de usuario
subtitulo: Cómo usar Consorcio Transparente en la web y en la app Android, paso a paso y con las pantallas reales, para inquilinos y administradores.
---

## 1. Introducción

### 1.1 Qué es Consorcio Transparente

Consorcio Transparente es una plataforma para gestionar un edificio en propiedad horizontal de la Ciudad de Buenos Aires. Reúne en un solo lugar lo que hoy suele estar repartido entre planillas, grupos de WhatsApp y papeles en el ascensor: el pago de alquiler y expensas, los gastos del edificio con su comprobante, las votaciones, los avisos entre vecinos, los reclamos de mantenimiento, la reserva de espacios comunes, el directorio de proveedores y los protocolos de emergencia.

La idea que guía todo el sistema es la **transparencia**: ningún gasto entra en las expensas si no tiene su comprobante, cada vecino vota una sola vez y cualquiera puede ver en qué se gastó la plata del consorcio.

La portada de la web lo resume así: «Expensas, votaciones, reclamos, reservas y rendición de cuentas de tu edificio en una sola app».

![Figura 1. Página de inicio de la web ( / ), sin sesión iniciada.](capturas/web_landing.png "tall")

### 1.2 Dónde se usa

| Plataforma | Cómo se accede | Para quién |
|---|---|---|
| Web | `https://consorcio-transparente.web.app` desde cualquier navegador, en computadora o celular | Inquilinos y Administrador |
| App Android | Instalando el APK «Consorcio Transparente» (Android 7.0 o superior) | Inquilinos y Administrador |

Las dos usan la misma cuenta y los mismos datos: lo que se hace en una se ve en la otra al instante.

### 1.3 Roles

| Rol | Qué hace | Menú en la web |
|---|---|---|
| Inquilino | Paga, vota, publica avisos, reclama, reserva, consulta proveedores, protocolos y la rendición de cuentas. Incluye a los propietarios que viven en el edificio. | «Mis facturas», «Votar», «Muro», «Reclamar un problema», «Reservar espacios», «Proveedores», «Cumpleaños», «Protocolos de emergencia», «Rendición de cuentas» |
| Administrador | Configura el edificio, asigna montos, carga gastos, aprueba pagos, crea votaciones, modera el muro, gestiona reclamos y proveedores. | «Inicio», «Unidades», «Gastos», «Votaciones», «Muro», «Reclamos», «Proveedores», «Cumpleaños», «Rendición de cuentas» |

Toda cuenta nueva es de Inquilino. La persona que crea un edificio desde la app pasa a ser su Administrador.

Nota. Las pantallas de este manual se tomaron en el entorno de demostración del proyecto (emulador de Firebase en la web y versión «mock» de la app), con un edificio y vecinos de ejemplo. Los nombres, montos y direcciones son ficticios.

Fuente: web/src/pages/LandingPage.tsx · web/src/components/Layout.tsx · docs/especificacion-funcional.md

## 2. Primeros pasos

### 2.1 Crear una cuenta

1. En la portada, elegí **Soy inquilino nuevo** (o **Crear cuenta** arriba a la derecha). En la app, tocá «¿No tenés cuenta? Registrate».
2. Completá **Nombre completo**, **Correo electrónico** y **Contraseña** (al menos 6 caracteres).
3. En **Código de edificio** pegá el código que te pasó tu Administrador. Es opcional: si todavía no lo tenés, el Administrador puede asignarte después.
4. Presioná **Crear cuenta**. Aparece «Cuenta creada»; presioná **Entrar** para ir a tu cuenta.

Si el código no corresponde a ningún edificio, la cuenta se crea igual pero sin edificio, y la pantalla lo avisa: «Tu cuenta se creó, pero no encontramos un edificio con ese código. Pedile el código correcto a tu Administrador para que te asigne.» Hasta que te asignen, al entrar vas a ver «Tu usuario todavía no está asignado a un edificio.»

<div class="phones2">

![Figura 2. Crear cuenta en la web ( /registro ).](capturas/web_registro.png)

![Figura 3. Crear cuenta en la app.](capturas/apk_registro.png "phone")

</div>

### 2.2 Ingresar

1. Elegí **Iniciar sesión** (web) o abrí la app.
2. Completá **Correo electrónico** y **Contraseña** y presioná **Ingresar**.
3. Si sos Inquilino llegás a «Mis facturas» (web) o a «Inicio» (app); si sos Administrador, al panel «Inicio».

Si dejás los campos vacíos, la app avisa «Completá tu correo y contraseña.»

<div class="phones2">

![Figura 4. Ingreso en la web ( /login ).](capturas/web_login.png)

![Figura 5. Ingreso en la app.](capturas/apk_login.png "phone")

</div>

### 2.3 Crear el edificio (sólo la primera vez, desde la app)

El primer usuario del edificio es quien lo da de alta y queda como Administrador:

1. Registrate e ingresá en la app.
2. Tocá **Más → Configuración del edificio**. Como todavía no tenés edificio, la pantalla dice «Creá tu edificio».
3. Completá nombre, dirección, qué cobra el edificio («Cobra alquiler», «Cobra expensas»), los días de vencimiento (del 1 al 28), con cuántos días de anticipación avisar, los espacios comunes separados por coma (por ejemplo «SUM, Parrilla») y el CBU y alias para transferencias.
4. Presioná **Crear edificio**. Desde ese momento sos el Administrador.

### 2.4 Invitar a los vecinos

En **Más → Configuración del edificio** aparece «Código para invitar vecinos: …» con el botón **Copiar código**. Mandáselo a cada vecino para que lo pegue al crear su cuenta (2.1).

<div class="phones2">

![Figura 6. Configuración del edificio, con el código para invitar vecinos.](capturas/apk_adm_config_edificio.png "phone")

![Figura 7. Mi perfil en la app.](capturas/apk_inq_perfil.png "phone")

</div>

### 2.5 Mi perfil

En **Mi perfil** (abajo del menú en la web, o en Más en la app) podés cargar tu foto («Tocá la foto para cambiarla.»), nombre, teléfono y fecha de nacimiento. En la web también podés indicar tu **piso** y **letra**. Presioná **Guardar perfil**.

- La fecha de nacimiento sólo se usa para «Cumpleaños»: tus vecinos ven el día y el mes, nunca el año.
- Tu teléfono y tus montos no los ve ningún vecino.
- Si el Administrador te cargó el coeficiente de copropiedad, lo ves acá pero no lo podés cambiar.

![Figura 8. Mi perfil en la web ( /perfil ).](capturas/web_inq_perfil.png)

Fuente: auth/RegisterPage.tsx · auth/LoginPage.tsx · ui/building/BuildingConfigActivity.kt · pages/PerfilPage.tsx

## 3. Para inquilinos

### 3.1 Mis facturas y pagos

En **Mis facturas** (web) o **Más → Pagar alquiler/expensas** (app) ves lo que tenés que pagar este mes:

- **Alquiler**: el monto y, si se actualizó por inflación, de dónde sale (monto anterior + porcentaje del IPC del INDEC). Si no hubo actualización, dice «Monto base — todavía sin actualización por IPC este mes.»
- **Expensas**: el monto que te corresponde, calculado por el Administrador.
- **Total del período**: lo que se paga, siempre en un solo pago.

![Figura 9. Mis facturas en la web, con el desglose por concepto y el historial.](capturas/web_inq_facturas.png)

#### Pagar con Mercado Pago

1. Presioná **Pagar con Mercado Pago**.
2. Se abre la página segura de Mercado Pago. Pagá con el medio que prefieras.
3. Al volver, el pago figura como «Tu pago por Mercado Pago está siendo confirmado.» y en unos minutos pasa a **Pagado**, sin que el Administrador tenga que hacer nada.

#### Pagar por transferencia

1. Transferí el total al CBU o alias del edificio (en la app, **Copiar CBU** y **Copiar alias**).
2. Subí la foto del comprobante: en la web arrastrala al recuadro «Arrastrá una imagen acá, o hacé clic para elegirla» y presioná **Enviar comprobante**; en la app tocá **Adjuntar comprobante de transferencia**.
3. El pago queda **A verificar** hasta que el Administrador lo apruebe.
4. Si lo rechaza, vas a ver el motivo («Tu comprobante fue rechazado: …. Subí uno nuevo.») y podés volver a enviarlo.

#### Historial

Abajo de la pantalla (web) o con **Ver historial de meses anteriores** (app) ves los últimos meses con su estado: Pagado, A verificar, Rechazado o «Sin pago registrado». **Ver comprobante** abre la imagen con zoom.

<div class="phones">

![Figura 10. Pagar este mes (app).](capturas/apk_inq_pagar.png "phone")

![Figura 11. Mi historial de pagos (app).](capturas/apk_inq_historial_pagos.png "phone")

![Figura 12. Mis facturas desde el celular (web).](capturas/web_mobile_facturas.png "phone")

</div>

### 3.2 Votar

1. Entrá a **Votar**. Cada votación muestra su tema, descripción y hasta cuándo está abierta.
2. Elegí una opción y presioná **Votar** (web) o **Emitir voto** (app).
3. Ves los resultados al instante.

Importante. Se vota una sola vez por convocatoria y el voto no se puede cambiar («Un voto por convocatoria — no se puede cambiar una vez emitido.»). Cuando la votación cierra, todos ven el resultado final.

![Figura 13. Votar en la web ( /votar ): una votación abierta y otra cerrada con resultados.](capturas/web_inq_votar.png)

<div class="phones2">

![Figura 14. Votación abierta en la app.](capturas/apk_inq_voto_detalle.png "phone")

![Figura 15. Resultados después de votar.](capturas/apk_inq_voto_resultado.png "phone")

</div>

### 3.3 Muro del edificio

El **Muro** es la cartelera del edificio: «Avisos del edificio. Toda publicación pasa primero por la aprobación del Administrador.»

1. Presioná **Publicar un aviso** (web) o **Publicar** (app).
2. Escribí el **Título** y el **Mensaje**; podés agregar una imagen.
3. Presioná **Enviar a moderación**. Tu aviso aparece en el muro apenas el Administrador lo aprueba.

Mientras tu aviso esté pendiente, en la web podés **Editarlo** o **Borrarlo**. Las publicaciones se borran solas a los 30 días. Tocá cualquier imagen para verla grande con zoom.

![Figura 16. Muro en la web ( /muro ).](capturas/web_inq_muro.png)

### 3.4 Reclamar un problema

1. Entrá a **Reclamar un problema** (web) o **Más → Tickets de mantenimiento** (app) y presioná **Reportar un problema** / **Reportar problema**.
2. Elegí la **Categoría** (Plomería, Electricidad, Gas, Albañilería u Otro), describí el problema y, si querés, adjuntá una foto.
3. En la web elegí **¿Quién lo resuelve?**: «Lo ve Administración» o un proveedor del directorio de esa categoría.
4. Presioná **Reportar**. El Administrador recibe un aviso.

El reclamo avanza por cuatro estados: **Reportado** → **En presupuesto** → **A cobrar** → **Resuelto**. Recibís una notificación en el celular cada vez que cambia.

Cuando está **A cobrar**, podés pagarlo con **Pagar con Mercado Pago** o subir el comprobante de una transferencia. Al pagarse, queda «Resuelto» y archivado para auditoría.

![Figura 17. Reclamos en la web ( /tickets ): uno a cobrar y otro reportado.](capturas/web_inq_reclamos.png)

### 3.5 Reservar espacios comunes

1. Entrá a **Reservar espacios** (web) o **Más → Reserva de espacios comunes** (app).
2. Elegí el **Espacio** (SUM, Parrilla, etc.) y la **Fecha**.
3. Las franjas son fijas: 09:00-13:00, 13:00-17:00, 17:00-21:00 y 21:00-01:00. Elegí una **Libre** y confirmá («SUM el … de …. ¿Confirmás?»).
4. Tu reserva aparece en **Mis próximas reservas**, donde podés **Cancelarla** (en la app también **Editarla**).

No puede haber dos reservas en la misma franja: si alguien la tomó un segundo antes, vas a ver «Ese horario ya está reservado, o no se pudo guardar. Probá con otro.» En la app, editar o cancelar requiere al menos 24 horas de anticipación.

<div class="phones2">

![Figura 18. Reservas en la web ( /reservas ).](capturas/web_inq_reservas.png)

![Figura 19. Reservas en la app.](capturas/apk_inq_reservas.png "phone")

</div>

### 3.6 Proveedores

El directorio reúne a los proveedores de confianza del edificio con su rubro y teléfono. En cada ficha ves el promedio de estrellas y las reseñas de otros vecinos. Para dejar la tuya, escribí tu experiencia («Contá tu experiencia con este proveedor»), elegí las estrellas y enviala.

![Figura 20. Directorio de proveedores ( /proveedores ).](capturas/web_inq_proveedores.png)

### 3.7 Protocolos de emergencia

Guías de qué hacer ante un **Incendio**, **Sismo**, **Corte de luz** o **Inundación**, y los teléfonos de emergencia: Bomberos (100), SAME (107), Policía (911) y Defensa Civil (103). En la app, el botón **Llamar** marca directamente, y las guías funcionan **sin conexión** porque vienen dentro de la app.

Importante. Es una guía general: no reemplaza las instrucciones de Defensa Civil ni de los servicios de emergencia.

<div class="phones2">

![Figura 21. Protocolos en la web ( /protocolos ).](capturas/web_inq_protocolos.png)

![Figura 22. Protocolo de incendio en la app.](capturas/apk_inq_protocolo_incendio.png "phone")

</div>

### 3.8 Rendición de cuentas

Muestra en qué se gastó la plata del consorcio cada mes: **Total gastado** y el desglose por categoría, con cada gasto, su proveedor y su comprobante. Los gastos que todavía no tienen comprobante aparecen aparte («gasto pendiente de comprobante, no incluido en este total»), porque no se pueden cobrar.

Cambiá de mes con las flechas. Para guardarla, usá **Descargar / Imprimir** (web) o **⬇ Descargar PDF** (app, que también permite compartirla por WhatsApp o correo).

![Figura 23. Rendición de cuentas ( /rendicion ).](capturas/web_inq_rendicion.png)

### 3.9 Cumpleaños

Lista los cumpleaños de **Hoy** y los **Próximos** de tus vecinos (sólo día y mes). Para aparecer, cargá tu fecha en «Mi perfil». El día de tu cumpleaños el edificio recibe un aviso.

![Figura 24. Cumpleaños ( /cumpleanos ).](capturas/web_inq_cumpleanos.png)

Fuente: pages/inquilino/*.tsx · pages/RendicionPage.tsx · pages/CumpleanosPage.tsx · ui/pagos · ui/votaciones · ui/reservas · ui/protocolos

## 4. Para el Administrador

### 4.1 Inicio

El panel muestra cómo va el mes de un vistazo:

- **Expensas cobradas este mes** (porcentaje), **Inquilinos morosos**, **Gastos verificados del mes** y **Tickets a cobrar**.
- **Estado de pagos**: cada unidad con su inquilino y su estado (Pagado, A verificar, Rechazado o Pendiente). Usá los filtros para ver sólo un estado.

La campanita de arriba indica cuántas novedades hay en Muro, Reclamos y Cumpleaños.

![Figura 25. Inicio del Administrador en la web ( / ).](capturas/web_admin_inicio.png)

### 4.2 Unidades y alquiler por IPC

En **Unidades** ves a todos los inquilinos registrados del edificio y cargás, para cada uno, **Piso**, **Letra**, **Alquiler**, **Expensas** y **Coeficiente (%)** de copropiedad. Los cambios se guardan al editar la fila. **Quitar asignación** limpia piso y letra sin borrar la cuenta.

El panel **Alquiler — historial de IPC** muestra los aumentos aplicados: el día 1 de cada mes el sistema trae el IPC del INDEC y actualiza el alquiler de todo el edificio solo. Si un mes no pudo (la API no respondió), cargá el porcentaje en «% de IPC de este mes (carga manual)» y aplicalo.

En la app, el equivalente es **Más → Vecinos**, donde asignás los montos de alquiler y expensas.

![Figura 26. Unidades, con el historial de IPC ( /unidades ).](capturas/web_admin_unidades.png "tall")

### 4.3 Gastos y cálculo de expensas

1. En **Gastos**, presioná **+ Agregar gasto**.
2. Completá **Descripción**, **Categoría**, **Proveedor (opcional)** y **Monto**, y adjuntá la foto del comprobante.
3. Si el gasto corresponde a un solo inquilino (por ejemplo, una reparación dentro de su unidad), marcá «¿Es un gasto individual de un inquilino?» y elegilo: no se reparte entre todos.
4. Guardá.

Importante. Un gasto **sin comprobante** queda **Bloqueado**: se ve en la lista pero no entra en las expensas ni en el total de la rendición. Cuando tengas el comprobante, usá **Editar** para agregarlo y pasa a **Verificado**.

**Calcular expensas**: el panel «Calcular expensas de AAAA-MM» suma los gastos comunes verificados del mes y calcula, para cada inquilino, *gastos comunes × su coeficiente + lo que se le imputó*. Revisá la vista previa y presioná **Calcular y aplicar a N inquilino(s)**. Si a algún inquilino con unidad le falta el coeficiente, el cálculo se frena y te avisa.

En la app, la carga de gastos está en **Facturas → Cargar gasto**, y ahí el comprobante es obligatorio.

![Figura 27. Gastos del mes y cálculo de expensas ( /gastos ).](capturas/web_admin_gastos.png)

### 4.4 Aprobar pagos por transferencia (app)

1. Tocá **Más → Panel de cobros**. Ves «Cobros de este mes» con el estado de cada vecino.
2. Abrí un comprobante «A verificar». Si el monto no coincide con lo asignado, la app te lo marca.
3. Tocá **Aprobar** o **Rechazar**; al rechazar, escribí el **Motivo del rechazo**, que le llega al vecino.
4. **Ver historial** muestra los últimos 12 meses de ese vecino.

Los pagos por Mercado Pago se aprueban solos.

<div class="phones">

![Figura 28. Panel de cobros.](capturas/apk_adm_cobros.png "phone")

![Figura 29. Vecinos y montos.](capturas/apk_adm_vecinos.png "phone")

![Figura 30. Menú «Más» del Administrador.](capturas/apk_adm_mas.png "phone")

</div>

### 4.5 Votaciones

1. En **Votaciones** presioná **+ Nueva votación**.
2. Escribí el **Tema a tratar**, una **Descripción (opcional)**, al menos dos **Opciones** («+ Agregar opción») y la **Fecha de cierre**.
3. Guardá. Todos los vecinos la ven en «Votar».

Cada tarjeta muestra el avance («N de M votaron») y **Falta votar** con los nombres, para que puedas recordarles. Podés **Editar** o **Borrar** una votación. Al llegar la fecha de cierre, el sistema la cierra solo y avisa a todos.

![Figura 31. Seguimiento de votaciones ( /votaciones ).](capturas/web_admin_votaciones.png)

### 4.6 Moderar el muro

En **Muro** aparecen primero las **Pendientes de revisión**. Leé cada una y presioná **Aprobar** o **Rechazar**. También podés publicar tus propios avisos con **Publicar un aviso** y borrar cualquier publicación. En la app, tocá el aviso «N publicación(es) esperando tu aprobación».

![Figura 32. Moderación del muro ( /muro ).](capturas/web_admin_muro.png)

### 4.7 Reclamos y tickets

En la web, **Reclamos** es una bandeja de consulta: cada reclamo muestra a quién le corresponde («Le corresponde a Administración.» o a un proveedor). El ciclo completo se gestiona desde la app, en **Más → Tickets de mantenimiento**:

1. **Reportado**: cargá el «Monto estimado» (0 si es «a cotizar») y **Guardar presupuesto**.
2. **En presupuesto**: cargá el «Monto real de la compra», adjuntá el comprobante y **Confirmar compra y pasar a cobrar**.
3. **A cobrar**: el vecino puede pagarlo con Mercado Pago; o vos adjuntás el comprobante de pago y elegís si es un **gasto general del edificio** o **de un inquilino**.
4. **Resuelto**: queda archivado y el gasto se suma a la liquidación correspondiente.

<div class="phones2">

![Figura 33. Bandeja de reclamos en la web ( /tickets ).](capturas/web_admin_reclamos.png)

![Figura 34. Detalle de un ticket en la app.](capturas/apk_adm_ticket_detalle.png "phone")

</div>

### 4.8 Proveedores

En **Proveedores**, **+ Agregar proveedor** pide «Nombre / apellido o razón social», «Rubro» y «Teléfono». Cada tarjeta tiene **Editar** y **Borrar** (al borrar se pierden sus reseñas). El directorio es compartido entre todos los edificios.

![Figura 35. Gestión de proveedores ( /proveedores ).](capturas/web_admin_proveedores.png)

Fuente: pages/InicioPage.tsx · UnidadesPage.tsx · GastosPage.tsx · VotacionesPage.tsx · ModeracionMuroPage.tsx · TicketsAdminPage.tsx · ProveedoresAdminPage.tsx · ui/pagos/CobrosActivity.kt · ui/tickets/TicketDetailActivity.kt

## 5. Uso desde el teléfono

### 5.1 Instalar la app

1. Descargá el archivo `ConsorcioTransparente.apk` en el teléfono.
2. Abrilo y, si Android lo pide, permití «Instalar apps de origen desconocido» para esa aplicación.
3. Instalá y abrí **Consorcio Transparente**.
4. Aceptá el permiso de **notificaciones** para recibir avisos de votaciones, vencimientos y reclamos.

### 5.2 Navegación

La app tiene un menú inferior con cinco secciones: **Inicio**, **Facturas**, **Votar**, **Muro** y **Más**. En **Más** está todo lo demás: tickets, reservas, pagar, proveedores, protocolos, rendición de cuentas, perfil y cumpleaños (y, para el Administrador, configuración, vecinos y panel de cobros).

<div class="phones">

![Figura 36. Inicio.](capturas/apk_inq_inicio.png "phone")

![Figura 37. Facturas del mes.](capturas/apk_inq_facturas.png "phone")

![Figura 38. Menú «Más» del Inquilino.](capturas/apk_inq_mas.png "phone")

</div>

### 5.3 Modo simple

Pensado para personas mayores o con poca visión: en **Más**, activá **Modo simple (letra más grande)**. Toda la app pasa a letra más grande y el Inicio muestra tres botones grandes: **Ver mis facturas**, **Reclamar un problema** y **Ver avisos**. Se desactiva desde el mismo lugar.

<div class="phones2">

![Figura 39. Inicio en modo simple.](capturas/apk_inq_modo_simple.png "phone")

![Figura 40. Muro en la app.](capturas/apk_inq_muro.png "phone")

</div>

### 5.4 Notificaciones

| Aviso | Quién lo recibe | Cuándo |
|---|---|---|
| Recordatorio de vencimiento | Todo el edificio | Los días de anticipación configurados antes del vencimiento |
| Votación cerrada | Todo el edificio | Al cerrarse una votación |
| Cumpleaños | Todo el edificio | El día del cumpleaños de un vecino |
| Ticket nuevo | Administrador | Cuando un vecino reporta un problema |
| Cambio de estado del ticket | Quien lo reportó | Cada vez que avanza |

La web también se puede usar desde el navegador del celular: el menú se abre con el botón «Abrir menú» (Figura 12).

## 6. Preguntas frecuentes

**No veo nada y dice «Tu usuario todavía no está asignado a un edificio».** Te registraste sin código o con uno incorrecto. Pedile a tu Administrador el código del edificio.

**¿Por qué mi pago dice «A verificar»?** Pagaste por transferencia y el Administrador todavía no revisó el comprobante. Si pagaste con Mercado Pago, esperá unos minutos.

**Me rechazaron el comprobante, ¿qué hago?** Leé el motivo, corregí (por ejemplo, el monto) y subí uno nuevo desde la misma pantalla.

**¿Puedo cambiar mi voto?** No. Cada vecino vota una sola vez por convocatoria.

**Mi aviso no aparece en el muro.** Está esperando la aprobación del Administrador.

**¿Por qué un gasto figura «Bloqueado»?** Porque no tiene comprobante. No se cobra en las expensas hasta que se agregue.

**¿Cómo se calculan mis expensas?** Gastos comunes verificados del mes × tu coeficiente de copropiedad, más los gastos que te correspondan sólo a vos.

**¿Por qué cambió mi alquiler?** Se actualiza el día 1 de cada mes según el IPC del INDEC. En «Mis facturas» ves el monto anterior y el porcentaje aplicado.

**¿Mis vecinos ven mis datos?** Sólo tu nombre, tu foto y el día y mes de tu cumpleaños. Teléfono, montos y pagos los ves vos y el Administrador.

**¿Puedo usar la app sin internet?** Los protocolos de emergencia sí. Lo demás necesita conexión, aunque la app recuerda lo último que viste.

## 7. Glosario

| Término | Significado |
|---|---|
| Alícuota / coeficiente de copropiedad | Porcentaje de la unidad sobre el total del edificio; define qué parte de los gastos comunes paga cada uno. |
| Bloqueado | Gasto sin comprobante: no entra en las expensas ni en la rendición. |
| Verificado | Gasto con comprobante, auditado. |
| Expensas | Lo que paga cada unidad por los gastos comunes del edificio. |
| IPC | Índice de Precios al Consumidor del INDEC; se usa para actualizar el alquiler cada mes. |
| Gasto imputado | Gasto que se le cobra completo a un solo inquilino, sin repartir. |
| Moderación | Revisión previa del Administrador antes de que un aviso se publique. |
| Rendición de cuentas | Detalle mensual de en qué se gastaron los fondos del consorcio (Ley 941 de CABA). |
| Ticket / reclamo | Pedido de reparación con su ciclo: Reportado, En presupuesto, A cobrar, Resuelto. |
| Código del edificio | Identificador que el Administrador comparte para que los vecinos se sumen. |
| Modo simple | Opción de accesibilidad de la app con letra grande y botones simples. |
