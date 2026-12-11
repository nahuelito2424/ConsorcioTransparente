# Política de privacidad

Versión 1.0 — vigente desde el 11 de diciembre de 2026.

## 1. Responsable de la base de datos

El responsable del tratamiento es Consorcio Transparente, a cargo de Nahuel Martín Ramallo, en su carácter de desarrollador y titular de la plataforma. La base de datos de usuarios se inscribe en el Registro Nacional de Bases de Datos que lleva la Agencia de Acceso a la Información Pública (AAIP), conforme al art. 21 de la Ley 25.326. Cada consorcio que usa la plataforma, representado por su Administrador, decide qué datos de sus residentes carga y para qué los usa dentro del edificio.

## 2. Qué datos se recolectan

- **De registro**: nombre y apellido, correo electrónico y contraseña (la contraseña la guarda Firebase Authentication de forma cifrada; nadie, ni el Administrador, puede leerla).
- **Del perfil, opcionales**: teléfono, foto, fecha de nacimiento (a los vecinos sólo se les muestran el día y el mes, nunca el año), piso y departamento.
- **De la unidad**, que carga el Administrador: rol, coeficiente de copropiedad, expensas liquidadas y pertenencia al consejo de propietarios.
- **De uso**: pagos y comprobantes de transferencia, votos emitidos, publicaciones del muro, reservas, reclamos con sus fotos, reseñas de proveedores y el identificador del dispositivo para notificaciones.

No se recolectan datos sensibles en los términos del art. 2 de la Ley 25.326. **Los datos de tarjeta no pasan por la plataforma**: los procesa Mercado Pago directamente.

## 3. Para qué se usan

Exclusivamente para gestionar el consorcio: liquidar y cobrar expensas, rendir cuentas, computar las votaciones, organizar reservas y reclamos, avisar vencimientos, cierres de votación y cumpleaños por notificación, y mantener la seguridad de las cuentas. No se usan para publicidad ni se venden a terceros.

## 4. Quién puede ver cada dato

- Cada usuario ve sus propios datos completos.
- El Administrador de su edificio ve los datos de los residentes de ese edificio.
- Los vecinos ven sólo el nombre, la foto y el día y mes de cumpleaños de los demás, las publicaciones aprobadas del muro y las reservas.
- Los miembros del consejo de propietarios ven los pagos del período, para controlar la recaudación (art. 2064 CCyC).
- Nadie de otro edificio puede ver datos de un edificio ajeno.

Estas restricciones no dependen sólo de la pantalla: las aplican las reglas de seguridad del servidor (Firestore Security Rules).

## 5. Con quién se comparten

- **Google LLC (Firebase)**, como proveedor de infraestructura: autenticación, base de datos, almacenamiento de archivos, funciones del servidor y notificaciones. Los servidores pueden estar fuera de la Argentina; la transferencia internacional se ampara en el art. 12 de la Ley 25.326 y en las cláusulas contractuales modelo aprobadas por la AAIP que Google incorpora a sus condiciones de tratamiento de datos.
- **Mercado Pago**, sólo para procesar los pagos que el usuario elige hacer por ese medio (monto, período e identificador del pago).

No se ceden datos a otros terceros salvo orden judicial o de autoridad competente.

## 6. Cuánto tiempo se guardan

Mientras la cuenta esté activa. Las publicaciones del muro se borran a los 30 días. Los pagos, gastos y comprobantes se conservan el plazo que exige la rendición de cuentas del consorcio (art. 2067 CCyC) y, en ese plazo, la baja de la cuenta los desvincula del perfil pero no los elimina. Al pedir la baja, el resto de los datos se suprime dentro de los 30 días.

## 7. Seguridad

Conexiones cifradas (HTTPS), contraseñas administradas por Firebase Authentication, reglas de acceso en el servidor por rol y por edificio, y comprobantes guardados en un almacenamiento con acceso restringido (art. 9 de la Ley 25.326).

## 8. Derechos del titular

Todo usuario puede pedir, en forma gratuita:

- **Acceso** a sus datos, a intervalos no menores a seis meses salvo interés legítimo; se responde dentro de los 10 días corridos (art. 14).
- **Rectificación, actualización o supresión** de datos falsos, desactualizados o que ya no sean necesarios; se resuelve dentro de los 5 días hábiles (art. 16).

Muchos datos del perfil se pueden corregir directamente desde «Mi perfil». Para el resto, el pedido se hace por correo a **privacidad@consorciotransparente.com.ar**, indicando nombre, correo de la cuenta y el pedido concreto.

La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.

## 9. Menores de edad

La plataforma está pensada para mayores de 18 años. Un menor que viva en el edificio sólo puede usarla con autorización de su representante legal.

## 10. Cambios

Si esta política cambia, se avisa en la plataforma con al menos 15 días de anticipación. La versión vigente siempre está disponible en la propia plataforma.
