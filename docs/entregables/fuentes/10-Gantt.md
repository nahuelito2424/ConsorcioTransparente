---
titulo: Diagrama de Gantt
subtitulo: Cronograma del proyecto Consorcio Transparente: estructura de desglose del trabajo, cronograma ejecutado reconstruido del historial de git, hitos, ruta crítica y planificación hasta la entrega final.
---

## 1. Alcance y método

Este documento presenta el cronograma del proyecto en dos partes:

1. **Cronograma ejecutado** (septiembre a diciembre de 2026): se reconstruyó del historial real del repositorio. Cada barra agrupa los commits de una misma función, desde el primero hasta el último. Las fechas son las de los commits; el inicio del MVP (07/09) es la fecha de creación del proyecto en Android Studio, porque el primer commit ya lo trae completo.
2. **Cronograma planificado hasta la entrega** (diciembre de 2026): las tareas que faltan para la defensa, con fechas propuestas.

La etapa de **planificación** (TP de Planificación de Seminario Final, primer cuatrimestre de 2026) se muestra con el período del cuatrimestre; sus fechas son aproximadas porque esa etapa no quedó registrada en el repositorio.

| Dato | Valor |
|---|---|
| Primer commit | 16/09/2026 («Commit inicial: MVP Consorcio Transparente») |
| Último commit de código | 28/11/2026 («Expensas dinámicas…») |
| Commits totales | 106 |
| Días con commits | 13 |
| Historias de usuario completadas | 10 de 10 |
| Versiones de la web | v1 a v10 |
| Metodología | Incremental e iterativa: cada historia se diseña (spec), se planifica (plan), se implementa y se revisa antes de la siguiente |

Fuente: git log (rama develop) · docs/roadmap.md · docs/superpowers/specs/* · docs/superpowers/plans/*

## 2. Estructura de desglose del trabajo (EDT)

```mermaid
flowchart LR
    P["<b>Consorcio Transparente</b>"]
    P --> F1["1. Planificación"]
    P --> F2["2. MVP Android"]
    P --> F3["3. Pagos e integraciones"]
    P --> F4["4. Web"]
    P --> F5["5. Rediseño y comunidad"]
    P --> F6["6. Finanzas avanzadas"]
    P --> F7["7. Cierre"]
    F1 --> F1a["1.1 Relevamiento y marco legal"]
    F1 --> F1b["1.2 Historias de usuario HU-01 a HU-10"]
    F1 --> F1c["1.3 Plan de gestión y factibilidad"]
    F2 --> F2a["2.1 Autenticación y edificio (HU-09)"]
    F2 --> F2b["2.2 Gastos, votaciones, muro, reservas, tickets"]
    F2 --> F2c["2.3 Flavor mock y modo simple"]
    F3 --> F3a["3.1 Pago por transferencia (HU-03)"]
    F3 --> F3b["3.2 Mercado Pago (HU-04)"]
    F3 --> F3c["3.3 Notificaciones push"]
    F3 --> F3d["3.4 Proveedores y protocolos (HU-07, HU-08)"]
    F4 --> F4a["4.1 Panel del Administrador"]
    F4 --> F4b["4.2 Paridad del Inquilino"]
    F4 --> F4c["4.3 Reglas y tests"]
    F5 --> F5a["5.1 Diseño Bento Grid"]
    F5 --> F5b["5.2 Perfil y cumpleaños"]
    F5 --> F5c["5.3 Rendición e historial"]
    F6 --> F6a["6.1 Coeficiente de copropiedad"]
    F6 --> F6b["6.2 Alquiler por IPC (quitado el 11/12)"]
    F6 --> F6c["6.3 Expensas dinámicas"]
    F7 --> F7a["7.1 Pruebas y corrección"]
    F7 --> F7b["7.2 Documentación y entregables"]
    F7 --> F7d["7.3 Correcciones del docente"]
    F7 --> F7c["7.4 Despliegue y defensa"]
```

Figura 1. EDT del proyecto en siete fases.

| Código | Paquete de trabajo | Entregable | Responsable |
|---|---|---|---|
| 1.1–1.3 | Planificación | Especificación funcional, plan de gestión, presentación | Nahuel Martín Ramallo |
| 2.1–2.3 | MVP Android | APK con HU-01, 02, 05, 06, 09, 10 | Nahuel Martín Ramallo |
| 3.1–3.4 | Pagos e integraciones | HU-03, HU-04, HU-07, HU-08; Cloud Functions | Nahuel Martín Ramallo |
| 4.1–4.3 | Web | Web para Administrador e Inquilino, tests de reglas | Nahuel Martín Ramallo |
| 5.1–5.3 | Rediseño y comunidad | Identidad «Bento Grid», perfil, cumpleaños, rendición | Nahuel Martín Ramallo |
| 6.1–6.3 | Finanzas avanzadas | Coeficiente, IPC (quitado en 7.3), cálculo de expensas | Nahuel Martín Ramallo |
| 7.1–7.4 | Cierre | Documentos, pruebas, correcciones del docente (dominio, legal, pruebas en ejecución, fondo de reserva), despliegue, defensa | Nahuel Martín Ramallo |

<div class="landscape">

## 3. Cronograma general

```mermaid
%%{init: {'gantt': {'barHeight': 26, 'barGap': 6, 'fontSize': 15, 'sectionFontSize': 15, 'leftPadding': 260, 'gridLineStartPadding': 40, 'topPadding': 60}}}%%
gantt
    title Cronograma general (septiembre a diciembre de 2026)
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    todayMarker off
    section 2. MVP Android
    Proyecto Android y MVP inicial            :done, a1, 2026-09-07, 2026-09-16
    Flavor mock y modo simple                 :done, a2, 2026-10-19, 1d
    section 3. Pagos e integraciones
    HU-03 pago por transferencia              :done, b1, 2026-10-20, 1d
    Push, invitaciones, HU-08 y HU-04         :done, b2, 2026-10-21, 1d
    HU-07 y Mercado Pago para tickets         :done, b3, 2026-10-22, 1d
    section 4. Web
    Web v1 panel del Administrador            :done, c1, 2026-10-22, 2026-10-24
    Web v2 paridad del Inquilino              :done, c2, 2026-11-01, 2026-11-02
    Web v3 a v5                                :done, c3, 2026-11-10, 2026-11-11
    section 5. Rediseño y comunidad
    Rendición de cuentas e historial          :done, d1, 2026-10-26, 1d
    Modernización y Bento Grid Android        :done, d2, 2026-11-01, 2026-11-02
    Perfil, cumpleaños y branding             :done, d3, 2026-11-10, 1d
    section 6. Finanzas avanzadas
    Web v6 a v10 (muro, visor, coeficiente, IPC, expensas) :done, e1, 2026-11-28, 1d
    Diseño del fondo de reserva               :done, e2, 2026-11-30, 1d
    section 7. Cierre
    Pruebas de punta a punta y entregables    :done, f1, 2026-12-01, 2026-12-04
    Corrección de defectos DEF-01 y DEF-02    :done, f2, 2026-12-01, 1d
    DEF-03 (24 h en reglas)                   :done, f2b, 2026-12-07, 2026-12-09
    Correcciones del docente                  :done, f2c, 2026-12-11, 1d
    Despliegue final (reglas, functions, hosting) :f3, 2026-12-10, 2026-12-11
    Ensayo y defensa                          :crit, f4, 2026-12-14, 2026-12-18
```

Figura 2. Cronograma general: fases ejecutadas (gris), en curso (azul) y planificadas. La fase 1 (planificación) se desarrolló en el primer cuatrimestre de 2026, de marzo a julio, y no se dibuja para no comprimir la escala.

</div>

<div class="landscape">

## 4. Cronograma ejecutado de desarrollo (septiembre a noviembre)

```mermaid
%%{init: {'gantt': {'barHeight': 26, 'barGap': 6, 'fontSize': 15, 'sectionFontSize': 15, 'leftPadding': 260, 'gridLineStartPadding': 40, 'topPadding': 60}}}%%
gantt
    title Desarrollo según el historial de git
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    todayMarker off
    section Android
    MVP con HU-01, 02, 05, 06, 09 y 10     :done, 2026-09-07, 2026-09-16
    Flavor mock + modo simple              :done, 2026-10-19, 1d
    HU-03 transferencia        :done, 2026-10-20, 1d
    HU-04 Mercado Pago + push + HU-08      :done, 2026-10-21, 1d
    HU-07 protocolos + MP tickets          :done, 2026-10-22, 1d
    Rendición + historial     :done, 2026-10-26, 1d
    Bento Grid Android                     :done, 2026-11-02, 1d
    Perfil, cumpleaños, sin Encargado      :done, 2026-11-10, 1d
    Imputación de reclamos                 :done, 2026-11-28, 1d
    section Web
    v1 liquidación y panel    :done, 2026-10-22, 2026-10-24
    v2 paridad Inquilino                   :done, 2026-11-01, 1d
    MP tickets web                         :done, 2026-11-02, 1d
    v3 Bento + panel de gestión            :done, 2026-11-10, 1d
    v4 perfil + MP expensas                :done, 2026-11-10, 1d
    v5 sin alícuota, Admin publica         :done, 2026-11-11, 1d
    v6 a v10                               :done, 2026-11-28, 1d
    section Servidor
    Cloud Functions votos y vencimientos   :done, 2026-09-07, 2026-09-16
    Push de tickets + MP preference/webhook :done, 2026-10-21, 1d
    MP tickets en el webhook               :done, 2026-10-22, 1d
    Cumpleaños, depuración, IPC            :done, 2026-11-10, 2026-11-28
```

Figura 3. Barras de desarrollo por plataforma, reconstruidas de los commits.

</div>

| Fecha | Commits | Qué se entregó |
|---|---|---|
| 16/09/2026 | 1 | MVP Android: autenticación, HU-01, HU-02, HU-05, HU-06, HU-09, HU-10 y Cloud Functions de votaciones y vencimientos. |
| 19/10/2026 | 2 | Flavor `mock` para demostraciones y modo simple de accesibilidad. |
| 20/10/2026 | 11 | HU-03: pago por transferencia, Vecinos, Pagar, Panel de cobros. |
| 21/10/2026 | 14 | Push por tópicos, código de invitación, HU-08, HU-04 Mercado Pago (preferencia y webhook). |
| 22/10/2026 | 15 | HU-07 protocolos, Mercado Pago para tickets, inicio de la web (v1). |
| 23–24/10/2026 | 15 | Web v1 completa, accesibilidad, diseño de la rendición de cuentas. |
| 26/10/2026 | 15 | Rendición de cuentas con PDF e historial de pagos (Android). |
| 01–02/11/2026 | 15 | Modernización visual, web v2 (paridad del Inquilino), Bento Grid Android. |
| 10–11/11/2026 | 13 | Web v3 a v5, perfil y cumpleaños, logo, Mercado Pago en la web, eliminación del rol Encargado. |
| 28/11/2026 | 5 | Web v6 a v10: muro, visor con zoom, coeficiente, IPC, expensas dinámicas. |
| 01–09/12/2026 | — | Pruebas de punta a punta, entregables, DEF-01 a DEF-03. |
| 11/12/2026 | 6 | Correcciones del docente: sin alquiler ni IPC, roles Propietario e Inquilino con consejo, voto por unidad con doble mayoría, fondo de reserva, términos y política de privacidad, pruebas de la APK contra Firebase y de las Cloud Functions en ejecución (DEF-04). |
| 12/12/2026 | 6 | Los 20 recorridos de la APK ejecutados contra Firebase (reemplazan a los de la variante `mock`), corrección del Panel de cobros y de la unidad en Inicio (DEF-05 y DEF-06) y capturas y videos con el dominio corregido. |

Fuente: git log --format='%ad|%s' --date=short

## 5. Hitos

| # | Hito | Fecha | Estado | Criterio |
|---|---|---|---|---|
| H1 | Plan de gestión presentado | Julio 2026 (fin del 1.er cuatrimestre) | <span class="b ok">CUMPLIDO</span> | Presentado en el segundo examen parcial. |
| H2 | MVP Android funcionando | 16/09/2026 | <span class="b ok">CUMPLIDO</span> | Seis historias de punta a punta. |
| H3 | Pagos integrados | 21/10/2026 | <span class="b ok">CUMPLIDO</span> | Transferencia y Mercado Pago. |
| H4 | 10 de 10 historias de usuario | 22/10/2026 | <span class="b ok">CUMPLIDO</span> | HU-07 cierra el catálogo. |
| H5 | Web publicada para Administrador e Inquilino | 01/11/2026 | <span class="b ok">CUMPLIDO</span> | Paridad del Inquilino. |
| H6 | Identidad visual unificada | 10/11/2026 | <span class="b ok">CUMPLIDO</span> | Bento Grid en web y Android. |
| H7 | Expensas dinámicas | 28/11/2026 | <span class="b ok">CUMPLIDO</span> | Cálculo por coeficiente con tests. |
| H8 | Entregables documentales | 04/12/2026 | <span class="b ok">CUMPLIDO</span> | Documentos de este paquete. |
| H8b | Correcciones del docente | 11/12/2026 | <span class="b ok">CUMPLIDO</span> | Dominio, marco legal, pruebas en ejecución y fondo de reserva; entregables versión 1.1. |
| H9 | Versión final desplegada | 11/12/2026 | <span class="b no">PENDIENTE</span> | Reglas, functions y hosting en producción. |
| H10 | Defensa de la tesis | Semana del 14/12/2026 | <span class="b no">PENDIENTE</span> | Presentación ante el tribunal. |

## 6. Ruta crítica

Las tareas encadenadas sin holgura fueron las que habilitaban el cobro, que es el núcleo de la propuesta:

```mermaid
flowchart TB
    A["MVP Android<br/>16/09"] --> B["HU-03 transferencia<br/>20/10"] --> C["HU-04 Mercado Pago<br/>21/10"] --> D["Web v1 panel<br/>22–24/10"] --> E["Coeficiente<br/>28/11"] --> F["Expensas dinámicas<br/>28/11"] --> G["Pruebas y entregables<br/>01–04/12"] --> H["Despliegue<br/>10–11/12"] --> I["Defensa<br/>14–18/12"]
```

Figura 4. Ruta crítica del proyecto.

- **Holgura cero**: pagos (HU-03/HU-04), cálculo de expensas, pruebas, despliegue y defensa. Un atraso en cualquiera mueve la fecha de defensa.
- **Con holgura**: rediseño visual, perfil, cumpleaños, protocolos y proveedores, que no bloquean a ninguna otra tarea.
- **Riesgo mitigado**: si Mercado Pago no se pudiera habilitar a tiempo, el pago por transferencia con comprobante (ya implementado) cubre el cobro.

## 7. Planificación hasta la entrega

| ID | Tarea | Inicio | Fin | Duración | Depende de | Recurso |
|---|---|---|---|---|---|---|
| 7.1 | Pruebas de punta a punta y entregables (12 documentos) | 01/12 | 04/12 | 4 días | H7 | Autor |
| 7.2 | Corregir DEF-01 (registro) y DEF-02 (Inicio en $ 0) — **hecho el 01/12** | 01/12 | 01/12 | 1 día | 7.1 | Autor |
| 7.2b | Llevar el margen de 24 h de las reservas a las reglas (DEF-03) — **hecho** | 07/12 | 09/12 | 3 días | 7.2 | Autor |
| 7.2c | Correcciones del docente: dominio, marco legal, pruebas de APK contra Firebase y de Cloud Functions, fondo de reserva — **hecho** | 11/12 | 11/12 | 1 día | 7.2b | Autor |
| 7.3 | Volver a correr las pruebas (164 casos) — **hecho** | 11/12 | 11/12 | 1 día | 7.2c | Autor |
| 7.4 | Desplegar reglas, índices, functions (plan Blaze + secretos) y hosting | 10/12 | 11/12 | 2 días | 7.3 | Autor |
| 7.5 | Generar el APK final y verificarlo en un teléfono real | 11/12 | 11/12 | 1 día | 7.4 | Autor |
| 7.6 | Ensayo de la presentación y defensa | 14/12 | 18/12 | 5 días | 7.5 | Autor, tribunal |

## 8. Recursos y esfuerzo

| Recurso | Tipo | Uso en el proyecto |
|---|---|---|
| Desarrollador y analista | Humano | Todas las tareas |
| Asistentes de IA (Claude, Orca) | Herramienta | Diseño, implementación revisada, pruebas y documentación |
| Firebase (Spark/Blaze) | Infraestructura | Base, autenticación, archivos, funciones y hosting |
| Mercado Pago (cuenta de prueba) | Servicio externo | Cobros |
| Android Studio + emulador | Herramienta | Desarrollo y pruebas de la APK |

El esfuerzo de desarrollo se concentró en 13 jornadas con commits; cada jornada agrupa un incremento completo (diseño, plan, implementación, revisión final y documentación), que es la práctica que muestran los mensajes de commit «Corregir hallazgos de la revisión final…».
