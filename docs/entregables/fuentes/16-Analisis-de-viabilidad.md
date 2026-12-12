---
titulo: Análisis de viabilidad
subtitulo: Viabilidad técnica, económica, operativa, legal y temporal de Consorcio Transparente, con los supuestos de cálculo, el análisis de riesgos y la conclusión.
---

## 1. Alcance y método

El análisis evalúa si Consorcio Transparente puede construirse, operarse y sostenerse. Se consideran cinco dimensiones: **técnica**, **económica**, **operativa**, **legal** y **temporal**. Cada una termina con un dictamen: <span class="b ok">VIABLE</span>, <span class="b par">VIABLE CON CONDICIONES</span> o <span class="b no">NO VIABLE</span>.

A diferencia de un análisis previo al desarrollo, éste se apoya en un **MVP construido y probado**. La viabilidad técnica no se proyecta: se demuestra con el código y con 161 casos de prueba aprobados. Las cifras económicas, en cambio, son **estimaciones con supuestos explícitos** (sección 3.1) y deben revisarse con datos reales del piloto.

Fuente: documentos «Diseño de la arquitectura», «Casos de prueba», «Benchmarking y competencia» y «Diagrama de Gantt»

## 2. Viabilidad técnica

### 2.1 Evaluación

| Aspecto | Evaluación | Evidencia |
|---|---|---|
| Tecnología madura | Kotlin, React, Firebase y Mercado Pago son tecnologías consolidadas, con documentación oficial y soporte a largo plazo. | `gradle/libs.versions.toml`, `web/package.json` |
| Conocimiento del equipo | El integrante construyó las dos aplicaciones, las reglas y las funciones de servidor. | 106 commits de código en el repositorio |
| Funcionalidad | Las diez historias de usuario están implementadas, más rendición de cuentas, expensas por coeficiente, fondo de reserva, voto por unidad con doble mayoría y consejo de propietarios. | «Requisitos funcionales — Web» (62) y «— Mobile» (48) |
| Seguridad | Toda regla crítica vive en `firestore.rules`; 55 casos prueban las reglas contra el emulador real. | `web/tests/firestore-rules.test.ts` |
| Calidad | 161 casos de prueba ejecutados y aprobados: unitarios, de reglas, de punta a punta de la web, de la APK (con datos en memoria y contra Firebase) y de las Cloud Functions en ejecución. | «Casos de prueba» |
| Escalabilidad | Firestore y Cloud Functions escalan sin administrar servidores; el modelo ya es multi-edificio. | «DER», sección 1 |
| Integraciones | Mercado Pago (Checkout Pro + webhook firmado) integrado; las funciones se ejecutaron en el emulador hasta la llamada a la API de Mercado Pago. | `functions/index.js`, `functions/test/` |
| Desarrollo sin infraestructura | Emulador de Firebase y variante «mock» de la APK permiten desarrollar y demostrar sin el proyecto real. | `firebase.json`, flavor `mock` |

### 2.2 Puntos pendientes

- Desplegar las Cloud Functions en el plan Blaze y completar un pago con credenciales de prueba de Mercado Pago (las funciones ya se ejecutaron en el emulador).
- Agregar pruebas unitarias a la app Android (hoy se prueba con recorridos automatizados por adb).

**Dictamen técnico:** <span class="b ok">VIABLE</span>. El producto existe, funciona y está probado; lo pendiente es despliegue y endurecimiento, no construcción.

## 3. Viabilidad económica

### 3.1 Supuestos

| # | Supuesto | Valor | Fuente o criterio |
|---|---|---|---|
| S1 | Esfuerzo de desarrollo del MVP | 480 horas | Estimación del plan de gestión de la tesis |
| S2 | Valor de referencia de la hora de desarrollo | ARS 15.000 | Supuesto del análisis (perfil junior); ajustable |
| S3 | Precio de la suscripción | ARS 1.500 por unidad funcional por mes | Propuesta, por debajo del único precio publicado relevado (CONSO, ARS 2.950 + IVA) |
| S4 | Tamaño medio de un edificio | 40 unidades funcionales | Supuesto del análisis |
| S5 | Piloto | 5 edificios en los primeros 6 meses; 20 edificios a los 12 meses | Supuesto del análisis |
| S6 | Lecturas de Firestore por usuario activo | 100 por día | Estimación por uso: abrir facturas, muro, votaciones |
| S7 | Nivel gratuito de Firestore | 50.000 lecturas y 20.000 escrituras por día, por proyecto | Página oficial de precios de Firebase |
| S8 | Comisión de Mercado Pago | Variable según medio y plazo de acreditación (aprox. 1,5 % a 6 % + IVA) | Página de Mercado Pago y calculadoras de terceros; la paga el consorcio que cobra |

### 3.2 Costos

**Inversión inicial (desarrollo del MVP):** 480 h × ARS 15.000 = **ARS 7.200.000**. En este proyecto la inversión fue trabajo propio del integrante (no hubo desembolso).

**Costos de operación mensuales:**

| Concepto | Piloto (5 edificios, 200 usuarios) | 20 edificios (800 usuarios) | Comentario |
|---|---|---|---|
| Firestore | USD 0 | Menos de USD 5 | 200 × 100 = 20.000 lecturas/día, dentro del nivel gratuito; con 800 usuarios (80.000/día) se pagan sólo las lecturas que superan la cuota. |
| Cloud Functions | USD 0 | USD 0 a 2 | Pocas invocaciones: tareas diarias, pagos y webhooks. Requiere plan Blaze (pago por uso). |
| Storage (comprobantes) | USD 0 | USD 0 a 1 | Imágenes de hasta 8 MB; el volumen crece con los gastos y pagos cargados. |
| Hosting web | USD 0 | USD 0 | Firebase Hosting en `web.app`; dominio propio opcional. |
| Notificaciones push | USD 0 | USD 0 | Cloud Messaging no tiene costo. |
| Cuenta de desarrollador de Google Play | Pago único de USD 25 | — | Sólo si se publica en la tienda; hoy la APK se instala directo. |
| **Total mensual estimado** | **≈ USD 0** | **menos de USD 10** | |

La arquitectura sin servidores convierte la infraestructura en un costo **variable y casi nulo** en la etapa inicial: no hay costos fijos que cubrir antes de tener clientes.

### 3.3 Ingresos y punto de equilibrio

| Escenario | Edificios | Unidades | Ingreso mensual (S3) | Costo de infraestructura | Margen mensual |
|---|---|---|---|---|---|
| Piloto | 5 | 200 | ARS 300.000 | ≈ 0 | ≈ ARS 300.000 |
| Año 1 | 20 | 800 | ARS 1.200.000 | < USD 10 | ≈ ARS 1.190.000 |
| Expansión | 50 | 2.000 | ARS 3.000.000 | < USD 30 | ≈ ARS 2.970.000 |

**Recupero de la inversión inicial** (ARS 7.200.000), con la curva del supuesto S5:

| Período | Edificios | Ingreso del período | Acumulado |
|---|---|---|---|
| Meses 1 a 6 | 5 | 6 × 300.000 = 1.800.000 | 1.800.000 |
| Meses 7 a 12 | 20 | 6 × 1.200.000 = 7.200.000 | 9.000.000 |

Con estos supuestos, la inversión se recupera **en el undécimo mes** y el primer año cierra con un saldo positivo de unos ARS 1.800.000, sin contar impuestos, soporte ni marketing. El costo de infraestructura no cambia el resultado de forma significativa.

**Sensibilidad:** si al año se llega a 10 edificios en lugar de 20, el recupero se extiende al mes 15; con el precio de CONSO (ARS 2.950), se adelanta al mes 8. El modelo es más sensible a la **adopción** que al precio o a los costos.

### 3.4 Valor para el cliente

Para un edificio de 40 unidades, la suscripción cuesta ARS 60.000 por mes, frente a más de ARS 15 millones de expensas mensuales (40 × ARS 381.134 de expensa promedio en octubre de 2026). Equivale a menos del **0,4 %** de lo que el edificio administra. Si la transparencia y el pago online reducen la morosidad (entre el 16 % y el 17 % de las unidades en 2026) aunque sea en un punto, el ahorro supera con creces el costo.

**Dictamen económico:** <span class="b par">VIABLE CON CONDICIONES</span>. La estructura de costos es muy favorable; la condición es lograr la adopción de un primer grupo de edificios.

## 4. Viabilidad operativa

| Aspecto | Evaluación |
|---|---|
| Facilidad de uso | Flujos de pago, voto y reclamo en pocas pantallas; manual de usuario con capturas reales. |
| Inclusión | Modo simple para vecinos mayores; web usable desde el celular para quien no tiene Android. |
| Alta de usuarios | Autoservicio: el Administrador comparte un código y cada vecino se registra solo. |
| Carga de trabajo del Administrador | Disminuye: la liquidación se calcula, Mercado Pago se concilia solo y la rendición se genera sola. Aumenta sólo en un punto: subir el comprobante de cada gasto, que hoy es además una obligación normativa. |
| Resistencia al cambio | Es el principal riesgo: administraciones acostumbradas a la planilla. La adopción puede impulsarse desde el consejo de propietarios, que es quien más gana con la transparencia. |
| Soporte | Equipo unipersonal: para el piloto alcanza con soporte directo; crecer exige documentar y automatizar (los entregables y el README ya lo hacen). |
| Continuidad | La documentación técnica completa (12 documentos más los de planificación) reduce la dependencia de una sola persona. |

**Dictamen operativo:** <span class="b par">VIABLE CON CONDICIONES</span>. El sistema simplifica el trabajo de todos los roles; la condición es acompañar la adopción en las primeras administraciones.

## 5. Viabilidad legal

| Norma | Qué exige | Cómo la cumple el sistema | Estado |
|---|---|---|---|
| Código Civil y Comercial, arts. 2037 a 2072 | Régimen de propiedad horizontal, expensas, asambleas y reglamento de copropiedad. | Expensas por coeficiente de copropiedad; la votación digital se presenta como **consulta y registro**, no como reemplazo del acta de asamblea salvo que el reglamento lo admita. | Cumple |
| Arts. 2048 y 2060 CCyC | Las expensas las paga el propietario; las decisiones de asamblea requieren doble mayoría de unidades y de porcentuales. | Sólo el propietario paga y vota; un voto por unidad funcional con su coeficiente y resultado por doble mayoría. El inquilino no paga expensas al consorcio ni vota. | Cumple |
| Art. 2050 CCyC | Fondo de reserva. | Porcentaje sobre las expensas que se aparta en cada liquidación; retiros con comprobante obligatorio y libro de movimientos visible para el consejo. | Cumple |
| Art. 2064 CCyC | Consejo de propietarios: control de la administración. | Panel de sólo lectura con recaudación y saldo del fondo para los integrantes del consejo. | Cumple |
| Ley 941 de CABA | Administradores inscriptos y rendición de cuentas documentada. | Rendición mensual con comprobantes; gastos sin respaldo excluidos. | Cumple (apoya al administrador) |
| Acceso a comprobantes (Defensa del Consumidor CABA, vigente desde agosto de 2024) | La liquidación debe dar acceso a los comprobantes escaneados de los gastos. | Cada gasto verificado tiene su comprobante visible para todos los vecinos. | Cumple |
| Ley 25.326 de Protección de Datos Personales | Finalidad, consentimiento, seguridad y derechos de acceso sobre datos personales; inscripción de bases ante la Agencia de Acceso a la Información Pública. | Perfiles públicos mínimos; datos financieros visibles sólo para el titular y el Administrador; reglas de acceso por edificio; política de privacidad aceptada al registrarse (documento «Marco legal»). | Cumple; la inscripción de la base ante la AAIP es un trámite del responsable (clave fiscal), previo a operar |
| Medios de pago | Los datos de tarjeta no deben tratarse sin certificación. | El pago con tarjeta ocurre íntegramente en Mercado Pago (Checkout Pro). | Cumple |
| Términos y condiciones | Relación entre la plataforma, las administraciones y los vecinos. | Redactados, publicados en `/terminos` y en la app, aceptados al registrarse. | Cumple |

**Dictamen legal:** <span class="b par">VIABLE CON CONDICIONES</span>. El diseño está alineado con la normativa; los términos y la política de privacidad están redactados y se aceptan al registrarse; antes de operar con clientes reales hay que inscribir la base de datos ante la AAIP. Conviene validar este análisis con un profesional del derecho.

## 6. Viabilidad temporal

| Hito | Fecha | Estado |
|---|---|---|
| Plan de gestión presentado | Julio de 2026 | Cumplido |
| MVP Android | 16/09/2026 | Cumplido |
| 10 de 10 historias de usuario | 22/10/2026 | Cumplido |
| Web para Administrador e Inquilino | 01/11/2026 | Cumplido |
| Expensas dinámicas | 28/11/2026 | Cumplido |
| Entregables y corrección de defectos | 01/12/2026 | Cumplido |
| Correcciones del docente (dominio, legal, pruebas, fondo de reserva) | 11/12/2026 | Cumplido |
| Despliegue final | 11/12/2026 | Planificado |
| Defensa | Semana del 14/12/2026 | Planificado |

El desarrollo funcional está terminado antes de la fecha de defensa; lo que resta (despliegue y ensayo) entra en las dos semanas planificadas del documento «Diagrama de Gantt».

**Dictamen temporal:** <span class="b ok">VIABLE</span>.

## 7. Análisis de riesgos

| # | Riesgo | Probabilidad | Impacto | Respuesta |
|---|---|---|---|---|
| R1 | Baja adopción por resistencia de las administraciones | Alta | Alto | Llegar por el consejo de propietarios; piloto gratuito; destacar el cumplimiento de la obligación de exhibir comprobantes. |
| R2 | Mercado Pago no se habilita a tiempo o cambia sus condiciones | Media | Medio | El pago por transferencia con comprobante ya cubre el cobro. |
| R3 | Un propietario se registra sin serlo | Media | Medio | Toda cuenta nace Inquilino; sólo el Administrador asigna el rol Propietario después de verificar la titularidad. |
| R4 | Aumento de costos de Firebase o del tipo de cambio | Media | Bajo | Costos casi nulos en la escala prevista; monitorear cuotas y presupuesto en Google Cloud. |
| R5 | Error en una regla de seguridad que exponga datos | Baja | Alto | 55 tests de reglas contra el emulador; revisión antes de cada despliegue. |
| R6 | Dependencia de una sola persona | Alta | Medio | Documentación completa, código comentado y scripts para regenerar entregables. |
| R7 | Cuestionamiento legal de una votación digital | Baja | Medio | Presentarla como consulta y registro; libro de actas en el backlog. |

```mermaid
quadrantChart
    title Riesgos por probabilidad e impacto
    x-axis Baja probabilidad --> Alta probabilidad
    y-axis Bajo impacto --> Alto impacto
    quadrant-1 Atender primero
    quadrant-2 Vigilar
    quadrant-3 Aceptar
    quadrant-4 Mitigar
    R1 adopcion: [0.8, 0.85]
    R2 Mercado Pago: [0.5, 0.55]
    R3 INDEC: [0.5, 0.2]
    R4 costos: [0.45, 0.25]
    R5 reglas: [0.2, 0.85]
    R6 una persona: [0.8, 0.5]
    R7 votacion: [0.2, 0.5]
```

Figura 1. Matriz de riesgos.

## 8. Conclusión

| Dimensión | Dictamen |
|---|---|
| Técnica | <span class="b ok">VIABLE</span> |
| Económica | <span class="b par">VIABLE CON CONDICIONES</span> (adopción) |
| Operativa | <span class="b par">VIABLE CON CONDICIONES</span> (acompañar la adopción) |
| Legal | <span class="b par">VIABLE CON CONDICIONES</span> (términos, privacidad, inscripción de la base) |
| Temporal | <span class="b ok">VIABLE</span> |

**El proyecto es viable.** Técnicamente está demostrado con un producto funcionando y probado; económicamente, la arquitectura sin servidores elimina los costos fijos y permite un precio por debajo del mercado; legal y operativamente, el producto está alineado con la normativa porteña y simplifica el trabajo de todos los roles. Las condiciones pendientes son las de cualquier producto que pasa del aula al mercado: conseguir los primeros edificios y formalizar los aspectos legales.

## 9. Fuentes

- Firebase — Planes y precios: firebase.google.com/pricing y firebase.google.com/docs/projects/billing/firebase-pricing-plans.
- Mercado Pago — Checkout Pro y costos de cobro: mercadopago.com.ar/herramientas-para-vender/check-out.
- Capterra — CONSO (precio por unidad funcional).
- iProfesional — expensas promedio en CABA, octubre de 2026 (datos de ConsorcioAbierto).
- DolarHoy / iProfesional — morosidad de expensas en CABA, 2026.
- iProfesional — obligación de enviar los comprobantes de gastos junto con las expensas.
- Ley 941 de CABA, Código Civil y Comercial (arts. 2037 a 2072) y Ley 25.326.
