---
titulo: SCAMPER y exploración de ideas
subtitulo: Cómo se exploraron y filtraron las ideas de Consorcio Transparente: lluvia de ideas, SCAMPER aplicado al proceso actual de un consorcio, matriz de impacto y esfuerzo, y qué pasó con cada idea en el producto.
---

## 1. Alcance y método

La exploración de ideas partió de una pregunta: **¿cómo se gestiona hoy un consorcio en CABA y qué habría que cambiar para que sea transparente?** Se aplicaron tres técnicas encadenadas:

1. **Lluvia de ideas** sobre los dolores de vecinos y administradores (ver «Mapa de empatía»).
2. **SCAMPER** sobre el proceso actual: Sustituir, Combinar, Adaptar, Modificar, Proponer otros usos, Eliminar y Reordenar.
3. **Filtrado** con una matriz de impacto y esfuerzo, y con la regla rectora del proyecto: *toda regla con consecuencias reales tiene que poder cumplirse en el servidor*.

Lo distintivo de este documento es la **trazabilidad**: cada idea indica si terminó **implementada** (con el archivo del código donde vive), quedó en el **backlog** o se **descartó** y por qué. Varias ideas se implementaron, se probaron y se descartaron o se rediseñaron después; esas decisiones están registradas en el historial del repositorio y en `docs/roadmap.md`.

| Estado | Significado |
|---|---|
| <span class="b ok">IMPLEMENTADA</span> | Está en el código del MVP. |
| <span class="b par">BACKLOG</span> | Se valoró pero quedó para después del MVP. |
| <span class="b no">DESCARTADA</span> | Se descartó, a veces después de implementarla. |

Fuente: docs/especificacion-funcional.md · docs/roadmap.md · git log

## 2. El proceso actual (punto de partida)

```mermaid
flowchart LR
    A["Proveedor hace un trabajo"] --> B["Administración guarda la factura en papel"]
    B --> C["Liquidación en planilla<br/>rubros genéricos"]
    C --> D["PDF o papel bajo la puerta"]
    D --> E["Vecino transfiere y avisa por WhatsApp"]
    E --> F["Administración concilia a mano"]
    G["Vecino tiene un problema"] --> H["Mensaje al administrador"] --> I["Sin seguimiento"]
    J["Decisión del edificio"] --> K["Asamblea presencial"] --> L["Sin quórum"]
```

Figura 1. Proceso actual sobre el que se aplicó SCAMPER.

## 3. Lluvia de ideas inicial

Primera tanda, sin filtrar, agrupada por tema:

| Tema | Ideas |
|---|---|
| Dinero | Foto obligatoria de cada factura · liquidación automática · pago online · fondo de reserva · historial de pagos · rendición descargable |
| Decisiones | Votación desde el celular · voto ponderado por coeficiente · libro de actas digital · recordatorio a quien no votó |
| Comunicación | Muro del edificio · moderación previa · notificaciones push · cumpleaños de los vecinos |
| Mantenimiento | Reclamos con foto y estados · presupuesto antes de cobrar · directorio de proveedores con reseñas · pago de reparaciones |
| Seguridad | PDFs oficiales de Defensa Civil · planos de evacuación · teléfonos de emergencia sin conexión |
| Personas | Rol Encargado · modo de letra grande · registro con código del edificio |

## 4. SCAMPER

### 4.1 S — Sustituir

| Idea | Qué reemplaza | Estado | Dónde está |
|---|---|---|---|
| Rendición de cuentas interactiva por categoría, con el comprobante de cada gasto | Liquidación en PDF con rubros genéricos | <span class="b ok">IMPLEMENTADA</span> | `RendicionPage.tsx`, `RendicionCuentasActivity.kt` |
| Muro con moderación previa | Carteleras de papel y grupo de WhatsApp | <span class="b ok">IMPLEMENTADA</span> | `ModeracionMuroPage.tsx`, `ModerationActivity.kt` |
| Expensas calculadas por coeficiente | Monto tipeado a mano en una planilla | <span class="b ok">IMPLEMENTADA</span> | `lib/expensasLiquidacion.ts` |
| Pago con Mercado Pago conciliado por webhook | Transferencia avisada por mensaje | <span class="b ok">IMPLEMENTADA</span> | `mercadoPagoWebhook` |
| Guía de emergencia propia con aviso explícito | PDFs oficiales de Defensa Civil | <span class="b ok">IMPLEMENTADA</span> (sustituye a la idea original) | `EmergencyProtocols.kt` |

### 4.2 C — Combinar

| Idea | Qué combina | Estado | Dónde está |
|---|---|---|---|
| Pago + comprobante + verificación en una sola pantalla | Transferir, avisar y conciliar | <span class="b ok">IMPLEMENTADA</span> | `PagarActivity.kt`, `CobrosActivity.kt`, `FacturasPage.tsx` |
| Reclamo + pago de la reparación + gasto imputado | Mantenimiento y liquidación | <span class="b ok">IMPLEMENTADA</span> | `TicketRepository.markPaid` |
| Web y app sobre el mismo backend | Dos productos en uno | <span class="b ok">IMPLEMENTADA</span> | Proyecto Firebase único |
| Gestión administrativa + módulo de emergencias | Administración y seguridad del edificio | <span class="b ok">IMPLEMENTADA</span> | HU-07 |
| Comunidad (cumpleaños) + perfil público sin datos financieros | Vida del edificio y privacidad | <span class="b ok">IMPLEMENTADA</span> | `residentProfiles`, `CumpleanosPage.tsx` |

### 4.3 A — Adaptar

| Idea | De dónde se adapta | Estado | Dónde está |
|---|---|---|---|
| Votación digital como consulta y registro | Asamblea presencial | <span class="b ok">IMPLEMENTADA</span> | HU-02 |
| Checkout de un comercio electrónico para cobrar expensas | Comercio electrónico | <span class="b ok">IMPLEMENTADA</span> | `createMercadoPagoPreference` |
| Índice oficial (IPC del INDEC) para actualizar el alquiler | Contratos de alquiler indexados | <span class="b no">DESCARTADA</span> | Se implementó y se quitó: el alquiler no lo cobra el consorcio (sección 6) |
| Turnero por franjas para el SUM | Sistemas de turnos | <span class="b ok">IMPLEMENTADA</span> | HU-06 |
| Reseñas con estrellas para proveedores | Plataformas de servicios | <span class="b ok">IMPLEMENTADA</span> | HU-08 |

### 4.4 M — Modificar / Magnificar

| Idea | Qué se magnifica | Estado | Dónde está |
|---|---|---|---|
| El comprobante obligatorio pasa a ser **regla del servidor**, no sólo de la pantalla | La transparencia | <span class="b ok">IMPLEMENTADA</span> | `firestore.rules` (expenses) |
| Un voto por unidad funcional garantizado por la base de datos | La integridad del voto | <span class="b ok">IMPLEMENTADA</span> | `responses/{uid}` |
| Modo simple: letra 1,3× y tres botones gigantes | La accesibilidad | <span class="b ok">IMPLEMENTADA</span> | `BaseActivity`, `SimpleModePrefs` |
| Visor de comprobantes con zoom en toda la plataforma | La legibilidad de las facturas | <span class="b ok">IMPLEMENTADA</span> | `Lightbox.tsx`, `ImageLightbox.kt` |
| Voto ponderado por coeficiente con doble mayoría (art. 2060 CCyC) | El peso legal de cada unidad | <span class="b ok">IMPLEMENTADA</span> | `lib/votacion.ts`, `VoteResult.kt` |
| Fondo de reserva como porcentaje de cada expensa (art. 2050 CCyC) | La previsión del edificio | <span class="b ok">IMPLEMENTADA</span> | `reserveFundMovements`, `GastosPage.tsx` |

### 4.5 P — Proponer otros usos

| Idea | Nuevo uso | Estado | Dónde está |
|---|---|---|---|
| Directorio de proveedores como **historial de calidad** del edificio | Memoria colectiva de quién trabaja bien | <span class="b ok">IMPLEMENTADA</span> | HU-08 |
| Rendición de cuentas como **respaldo del administrador** | Defensa de su gestión ante los vecinos | <span class="b ok">IMPLEMENTADA</span> | Rendición de cuentas |
| Relevamiento de datos (expensas, morosidad) a partir de la plataforma | Indicadores del mercado | <span class="b par">BACKLOG</span> | — |
| Registro de votaciones como libro de actas digital | Valor probatorio informal | <span class="b par">BACKLOG</span> | — |
| Lógica de reservas sin superposición (HU-06) aplicada a las estadías de **huéspedes de alquileres temporarios** (Airbnb) | El propietario carga quién se aloja en su unidad, con llegada y salida | <span class="b par">BACKLOG</span> | «Propuesta de Proyecto», 2.2.2 |

### 4.6 E — Eliminar

| Idea | Qué se elimina | Estado | Motivo |
|---|---|---|---|
| Efectivo y conciliación manual | El pago en la administración | <span class="b ok">IMPLEMENTADA</span> | Mercado Pago y transferencia con comprobante. |
| Rol Encargado | Un tercer rol | <span class="b ok">IMPLEMENTADA</span> (se eliminó el 10/11/2026) | No tenía ningún permiso que lo distinguiera del Administrador. |
| Unidades precreadas con alícuota (`/liquidacion`) | Un modelo de unidades separado | <span class="b ok">IMPLEMENTADA</span> (se eliminó el 11/11/2026) | El Administrador prefería cargar montos; el concepto volvió como coeficiente con cálculo real. |
| Superadministrador de la plataforma | Un alta centralizada de edificios | <span class="b ok">IMPLEMENTADA</span> | *Bootstrap*: quien crea el edificio es su Administrador. |
| Liquidación de sueldos | Un módulo laboral | <span class="b no">DESCARTADA</span> para el MVP | Fuera del foco de transparencia; lo resuelven los competidores. |

### 4.7 R — Reordenar

| Idea | Qué se reordena | Estado | Dónde está |
|---|---|---|---|
| Presupuesto **antes** de cobrar una reparación | Reportado → En presupuesto → A cobrar → Resuelto | <span class="b ok">IMPLEMENTADA</span> | HU-10 |
| El vecino elige a quién deriva su reclamo | El reclamo llega directo al proveedor o a la administración | <span class="b ok">IMPLEMENTADA</span> | `Ticket.routing` (web) |
| Moderación **antes** de publicar | El aviso se revisa antes de verse | <span class="b ok">IMPLEMENTADA</span> | HU-05 |
| Gastos verificados primero, liquidación después | El cálculo usa sólo gastos con comprobante | <span class="b ok">IMPLEMENTADA</span> | `expensasLiquidacion.ts` |
| Prioridad del backlog por impacto en la confianza | Dinero → participación → comunidad | <span class="b ok">IMPLEMENTADA</span> | Orden de HU-01 a HU-10 |

## 5. Matriz de impacto y esfuerzo

```mermaid
quadrantChart
    title Ideas por impacto y esfuerzo
    x-axis Bajo esfuerzo --> Alto esfuerzo
    y-axis Bajo impacto --> Alto impacto
    quadrant-1 Proyectos mayores
    quadrant-2 Ganancias rapidas
    quadrant-3 Relleno
    quadrant-4 Evitar
    Comprobante obligatorio: [0.2, 0.95]
    Un voto por unidad: [0.15, 0.8]
    Pago Mercado Pago: [0.7, 0.9]
    Expensas por coeficiente: [0.55, 0.85]
    Modo simple: [0.25, 0.55]
    Muro moderado: [0.3, 0.6]
    Rendicion PDF: [0.45, 0.75]
    Fondo de reserva: [0.5, 0.6]
    Voto ponderado: [0.6, 0.4]
    Sueldos: [0.85, 0.3]
    Huespedes Airbnb: [0.45, 0.55]
    PDFs Defensa Civil: [0.8, 0.25]
```

Figura 2. Posición estimada de las ideas principales. Las de alto impacto y bajo esfuerzo (comprobante obligatorio, un voto por unidad) fueron las primeras en implementarse.

## 6. Ideas descartadas y por qué

| Idea | Motivo del descarte |
|---|---|
| PDFs oficiales de Defensa Civil y SAME | No había forma de descargarlos y verificarlos, y el contenido de un protocolo de emergencia no se puede inventar. Se reemplazó por una guía general con aviso explícito. |
| Rol Encargado | Se implementó y se eliminó: no había ningún permiso real que lo distinguiera del Administrador. |
| Liquidación por alícuota con unidades precreadas | Se implementó en la web v1 y se eliminó en la v5: el Administrador prefería cargar montos. Volvió en la v8–v10 como coeficiente de copropiedad de cada unidad, con cálculo y tests. |
| Cobro y actualización del alquiler por IPC | Se implementó y se quitó en la corrección del 11/12/2026: el alquiler es un contrato privado entre propietario e inquilino y el consorcio no lo cobra (art. 2048 CCyC: las expensas las paga el propietario). |
| Liquidación de sueldos y control de accesos | Fuera del foco de transparencia; los resuelven competidores maduros. |

## 7. Conclusiones

SCAMPER sirvió para pasar de «digitalizar lo que ya existe» a **cambiar las reglas del proceso**: la letra M (magnificar) produjo la decisión más importante del proyecto, llevar el comprobante obligatorio y el voto único a las reglas del servidor. La letra E (eliminar) evitó complejidad sin valor (rol Encargado, unidades precreadas). Y el registro de lo que se implementó, se probó y se descartó muestra un proceso iterativo real, no un diseño hecho de una sola vez.
