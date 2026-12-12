---
titulo: Mapa de empatía
subtitulo: Qué piensan, sienten, ven, oyen, dicen y hacen los usuarios de Consorcio Transparente, con sus dolores y ganancias, y cómo responde cada función del producto.
---

## 1. Alcance y método

El mapa de empatía describe a los usuarios del sistema desde su propia experiencia, antes de hablar de funciones. Se construyó para los tres perfiles que usan el producto:

1. **Propietario residente**: el vecino que paga las expensas (art. 2048 CCyC), vota por su unidad y quiere saber en qué se gasta.
2. **Administrador del consorcio**: quien gestiona el edificio y rinde cuentas (Ley 941 de CABA).
3. **Vecina mayor**: un caso especial de vecina con poca experiencia digital, que motivó el modo simple.

Son **proto-personas**: personajes representativos armados a partir del relevamiento de la etapa de planificación (problemática de la propiedad horizontal relevada, buyer persona y mapa de empatía de la tesis). Los nombres y datos son ficticios. Cada mapa termina con una tabla que une cada dolor con la función del sistema que lo resuelve y la historia de usuario correspondiente.

Cuadrantes usados: **Piensa y siente** · **Ve** · **Oye** · **Dice y hace** · **Dolores** (esfuerzos, miedos, frustraciones) · **Ganancias** (deseos, necesidades, medidas de éxito).

Fuente: docs/especificacion-funcional.md · tesis (sección 4: buyer persona y mapa de empatía)

## 2. Propietario: Lucas Martínez

<div class="empatia">
<div class="persona"><div class="av">LM</div><div><h4>Lucas Martínez, 34 años</h4><p>Profesional informático. Compró un dos ambientes en un edificio de 40 unidades en Caballito, CABA, donde vive. Trabaja todo el día; resuelve casi todo desde el celular. Paga las expensas todos los meses.</p></div></div>
<div class="card c-purple"><h4>Piensa y siente</h4><ul>
<li>«Las expensas suben todos los meses y no sé por qué.»</li>
<li>Sospecha sobreprecios en «Reparaciones varias $180.000».</li>
<li>Quiere opinar sobre las obras, pero no puede ir a una asamblea un martes a las 19.</li>
<li>Le molesta no saber si su reclamo fue escuchado.</li>
</ul></div>
<div class="card c-blue"><h4>Ve</h4><ul>
<li>Una liquidación en PDF con rubros genéricos y sin facturas.</li>
<li>Carteles de papel en el ascensor que nadie lee.</li>
<li>Apps de su banco y de Mercado Pago donde todo es inmediato.</li>
<li>El aumento de la expensa sin el cálculo detrás.</li>
</ul></div>
<div class="card c-teal"><h4>Oye</h4><ul>
<li>Vecinos que se quejan en el grupo de WhatsApp.</li>
<li>Al Administrador que dice «ya lo estamos viendo».</li>
<li>Que en otro edificio cambiaron de administración por un escándalo con los fondos.</li>
</ul></div>
<div class="card c-yellow"><h4>Dice y hace</h4><ul>
<li>Pide los comprobantes y casi nunca se los dan.</li>
<li>Paga en término, pero con desconfianza.</li>
<li>Reclama por WhatsApp una pérdida de agua y vuelve a reclamar una semana después.</li>
<li>Reserva el SUM preguntando en el grupo si está libre.</li>
</ul></div>
<div class="card c-red"><h4>Dolores</h4><ul>
<li>Sensación de sobreprecio y opacidad.</li>
<li>No tener tiempo para asambleas.</li>
<li>Reclamos sin seguimiento.</li>
<li>Pagar con transferencia y mandar el comprobante por mensaje.</li>
<li>Peleas por el SUM reservado dos veces.</li>
</ul></div>
<div class="card c-green"><h4>Ganancias</h4><ul>
<li>Ver cada gasto con su factura desde el celular.</li>
<li>Votar en un minuto, sin ir a una reunión.</li>
<li>Pagar en dos toques y tener el registro.</li>
<li>Saber en qué estado está su reclamo.</li>
<li>Entender de dónde sale el monto de su expensa y cuánto va al fondo de reserva.</li>
</ul></div>
</div>

Figura 1. Mapa de empatía del propietario.

| Dolor | Función que lo resuelve | Historia |
|---|---|---|
| «No sé en qué se gasta» | Rendición de cuentas por categoría con cada comprobante; gastos sin factura quedan fuera del total | HU-01 |
| No puede ir a la asamblea | Votar desde la app o la web, con resultados al instante | HU-02 |
| Pagar y mandar el comprobante por WhatsApp | «Pagar con Mercado Pago» o subir el comprobante en la app; historial de 12 meses | HU-03, HU-04 |
| Reclamo sin seguimiento | Ticket con estados Reportado → En presupuesto → A cobrar → Resuelto y aviso push en cada cambio | HU-10 |
| SUM reservado dos veces | Franjas con reserva única garantizada por la base de datos | HU-06 |
| Aumento de la expensa sin explicación | «Mis expensas» con el aporte al fondo de reserva y la rendición con cada gasto y su comprobante | HU-01, fondo de reserva |

## 3. Administrador: Marta Gómez

<div class="empatia">
<div class="persona"><div class="av">MG</div><div><h4>Marta Gómez, 52 años</h4><p>Administradora matriculada en el Registro Público de Administradores de CABA. Maneja seis edificios desde una oficina pequeña con una asistente. Usa planillas de cálculo, correo y WhatsApp.</p></div></div>
<div class="card c-purple"><h4>Piensa y siente</h4><ul>
<li>«Hago las cosas bien, pero nadie me cree.»</li>
<li>Siente que pierde horas juntando comprobantes para la rendición.</li>
<li>Teme errores al repartir los gastos entre las unidades.</li>
<li>Le preocupa la morosidad y no saber quién pagó.</li>
</ul></div>
<div class="card c-blue"><h4>Ve</h4><ul>
<li>Pilas de facturas de proveedores en papel.</li>
<li>Transferencias sin referencia en el home banking.</li>
<li>Decenas de mensajes por edificio cada día.</li>
<li>Administraciones competidoras que ofrecen «app propia».</li>
</ul></div>
<div class="card c-teal"><h4>Oye</h4><ul>
<li>Vecinos que reclaman a cualquier hora.</li>
<li>Consejos de propietarios que exigen más transparencia.</li>
<li>Proveedores que piden que les paguen ya.</li>
<li>Exigencias de la Ley 941 sobre la rendición.</li>
</ul></div>
<div class="card c-yellow"><h4>Dice y hace</h4><ul>
<li>Arma la liquidación a mano en una planilla.</li>
<li>Concilia pagos uno por uno contra el banco.</li>
<li>Convoca asambleas que no llegan al quórum.</li>
<li>Busca el teléfono del plomero en su agenda.</li>
</ul></div>
<div class="card c-red"><h4>Dolores</h4><ul>
<li>Tiempo perdido en tareas repetitivas.</li>
<li>Errores de cálculo y reclamos por ellos.</li>
<li>Desconfianza de los vecinos.</li>
<li>Decisiones trabadas por falta de quórum.</li>
<li>Información dispersa en canales distintos.</li>
</ul></div>
<div class="card c-green"><h4>Ganancias</h4><ul>
<li>Expensas calculadas solas y sin errores.</li>
<li>Saber de un vistazo quién pagó y quién no.</li>
<li>Rendición de cuentas lista sin armarla.</li>
<li>Reclamos ordenados en un solo lugar.</li>
<li>Una reputación de administración transparente.</li>
</ul></div>
</div>

Figura 2. Mapa de empatía del Administrador.

| Dolor | Función que lo resuelve | Historia |
|---|---|---|
| Armar la liquidación a mano | «Calcular y aplicar» expensas por coeficiente, con gastos individuales imputados | Expensas dinámicas |
| Conciliar pagos uno por uno | Panel de cobros con «A verificar», aprobación con un toque; Mercado Pago se concilia solo | HU-03, HU-04 |
| Saber quién debe | Inicio con los propietarios morosos y filtro por estado | HU-03 |
| Armar la rendición | Rendición generada automáticamente desde los gastos verificados | HU-01 |
| Falta de quórum | Votaciones digitales con «Falta votar» para recordar | HU-02 |
| Mensajes dispersos | Muro moderado, tickets y notificaciones por tópico | HU-05, HU-10 |
| Buscar proveedores | Directorio con reseñas de los vecinos | HU-08 |
| Calcular las expensas | «Calcular y aplicar»: gastos verificados × coeficiente + aporte al fondo de reserva | HU-01, fondo de reserva |

## 4. Vecina mayor: Elena Rossi

<div class="empatia">
<div class="persona"><div class="av">ER</div><div><h4>Elena Rossi, 71 años</h4><p>Jubilada, propietaria y residente desde hace 30 años. Usa el celular para WhatsApp y videollamadas con sus nietos. Ve con dificultad la letra chica.</p></div></div>
<div class="card c-purple"><h4>Piensa y siente</h4><ul>
<li>«Estas aplicaciones son para los jóvenes.»</li>
<li>Miedo a tocar algo y equivocarse.</li>
<li>Se siente dejada de lado cuando todo pasa por el grupo.</li>
</ul></div>
<div class="card c-blue"><h4>Ve</h4><ul>
<li>Letras chicas y menús con muchos íconos.</li>
<li>El cartel del ascensor, que sí lee.</li>
</ul></div>
<div class="card c-teal"><h4>Oye</h4><ul>
<li>A su hija que le dice «bajate la app del edificio».</li>
<li>Noticias sobre estafas por internet.</li>
</ul></div>
<div class="card c-yellow"><h4>Dice y hace</h4><ul>
<li>Paga las expensas en la administración, en efectivo.</li>
<li>Pide ayuda a un vecino para reclamar.</li>
<li>Guarda los teléfonos de emergencia en un papel en la heladera.</li>
</ul></div>
<div class="card c-red"><h4>Dolores</h4><ul>
<li>No puede leer pantallas con letra chica.</li>
<li>Depende de otros para hacer trámites.</li>
<li>Miedo a pagar por internet.</li>
</ul></div>
<div class="card c-green"><h4>Ganancias</h4><ul>
<li>Pocos botones, grandes y claros.</li>
<li>Saber qué hacer ante una emergencia, aun sin internet.</li>
<li>Reclamar sola, sin pedir ayuda.</li>
</ul></div>
</div>

Figura 3. Mapa de empatía de la vecina mayor.

| Dolor | Función que lo resuelve | Historia |
|---|---|---|
| Letra chica | Modo simple: letra 1,3× y texto en negro en toda la app | Accesibilidad |
| Demasiadas opciones | Inicio con tres botones grandes: «Ver mis facturas», «Reclamar un problema», «Ver avisos» | Accesibilidad |
| Emergencias | Protocolos y teléfonos con botón «Llamar», disponibles sin conexión | HU-07 |
| Miedo a pagar por internet | Transferencia con comprobante como alternativa a Mercado Pago | HU-03 |

<div class="phones">

![Figura 4. Modo simple en la app.](capturas/apk_inq_modo_simple.png "phone")

![Figura 5. Protocolo de incendio.](capturas/apk_inq_protocolo_incendio.png "phone")

![Figura 6. Rendición de cuentas en la app.](capturas/apk_inq_rendicion.png "phone")

</div>

## 5. Hallazgos y decisiones de diseño

| Hallazgo | Perfil | Decisión de diseño en el producto |
|---|---|---|
| La desconfianza nace de no ver las facturas. | Propietario, Administrador | Comprobante obligatorio y rendición abierta a todos (el corazón del producto). |
| El tiempo es el recurso más escaso. | Propietario, Administrador | Votar, pagar y reclamar en pocos toques; cálculos automáticos. |
| La comunicación informal genera conflicto. | Todos | Muro moderado y reclamos con estados, en lugar del grupo de WhatsApp. |
| No todos los vecinos tienen la misma habilidad digital. | Vecina mayor | Modo simple, web desde el celular y pago por transferencia. |
| La seguridad del edificio no puede depender de internet. | Todos | Protocolos de emergencia incluidos en la app. |
| El Administrador también quiere transparencia, para defender su trabajo. | Administrador | La rendición funciona como respaldo del Administrador frente a los vecinos. |

## 6. Conclusión

Los tres mapas coinciden en una necesidad de fondo: **confianza**. El propietario quiere verificar, el Administrador quiere demostrar y la vecina mayor quiere participar sin depender de otros. Consorcio Transparente responde con una misma regla aplicada en todo el sistema: la información del edificio es visible, verificable y accesible para todos sus miembros, desde el celular o la computadora.
