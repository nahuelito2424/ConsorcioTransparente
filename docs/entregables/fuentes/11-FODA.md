---
titulo: Análisis FODA
subtitulo: Fortalezas, oportunidades, debilidades y amenazas de Consorcio Transparente, evaluadas sobre el producto construido, con la matriz de estrategias cruzadas y el plan de acción.
---

## 1. Alcance y método

El análisis FODA evalúa a Consorcio Transparente como **producto construido** (web + app Android sobre Firebase, rama `feature/correcciones-profe`, con las correcciones del docente del 11/12/2026) y como **proyecto** en su contexto: la gestión de consorcios en la Ciudad de Buenos Aires.

- Los factores **internos** (fortalezas y debilidades) se tomaron del código, las pruebas y la documentación técnica del proyecto; cada uno cita su evidencia.
- Los factores **externos** (oportunidades y amenazas) surgen del relevamiento de la tesis: el marco legal (Código Civil y Comercial, arts. 2037–2072; Ley 941 de CABA; Ley 25.326), la problemática de la propiedad horizontal relevada en la etapa de planificación y el contexto económico argentino.
- Cada factor se pondera con un **impacto** de 1 (bajo) a 5 (alto). La sección 5 cruza los cuadrantes para obtener estrategias (matriz FO, DO, FA, DA).

Fuente: docs/especificacion-funcional.md (secciones 1, 4 y 5) · documentos «Diseño de la arquitectura», «Casos de prueba» y «Requisitos funcionales»

## 2. Matriz FODA

<div class="grid2">
<div class="card c-green">
<h4>Fortalezas</h4>
<ul>
<li>Comprobante obligatorio por gasto, reforzado en las reglas del servidor.</li>
<li>Un voto por unidad funcional, con su coeficiente y doble mayoría, garantizado por la base de datos.</li>
<li>Dos plataformas (web y Android) sobre un mismo backend.</li>
<li>Pagos con Mercado Pago y por transferencia, con el monto calculado en el servidor.</li>
<li>Expensas calculadas por coeficiente, con fondo de reserva y trazabilidad.</li>
<li>Rendición de cuentas mensual descargable para todos los vecinos.</li>
<li>Accesibilidad: modo simple y protocolos de emergencia sin conexión.</li>
<li>Costo de infraestructura bajo (Firebase, sin servidores propios).</li>
<li>172 casos de prueba ejecutados, 55 sobre las reglas de seguridad, más las Cloud Functions en ejecución.</li>
</ul>
</div>
<div class="card c-blue">
<h4>Oportunidades</h4>
<ul>
<li>Ley 941 de CABA: obligación de rendir cuentas documentadas.</li>
<li>Desconfianza generalizada hacia las administraciones por gastos sin respaldo.</li>
<li>Baja participación en asambleas presenciales.</li>
<li>Uso masivo de billeteras virtuales y Mercado Pago.</li>
<li>Inflación: necesidad de actualizar montos con un índice oficial.</li>
<li>Comunicación hoy dispersa en grupos de WhatsApp y carteleras de papel.</li>
<li>Posibilidad de llegar a iOS y a otras jurisdicciones.</li>
</ul>
</div>
<div class="card c-orange">
<h4>Debilidades</h4>
<ul>
<li>Desarrollo y mantenimiento a cargo de una sola persona.</li>
<li>La app Android no tiene tests automatizados.</li>
<li>Dependencia total de Firebase (difícil migrar).</li>
<li>Funciones de servidor y Mercado Pago sin probar en producción (requieren plan Blaze).</li>
<li>Funciones repartidas de forma asimétrica entre web y app.</li>
<li>Sin libro de actas digital.</li>
<li>Defecto abierto: margen de 24 h de las reservas sólo en Android.</li>
<li>Sin app para iOS.</li>
</ul>
</div>
<div class="card c-red">
<h4>Amenazas</h4>
<ul>
<li>Resistencia al cambio de administraciones tradicionales.</li>
<li>Plataformas de expensas ya instaladas en el mercado.</li>
<li>Costos de la nube en dólares con un tipo de cambio inestable.</li>
<li>Cambios en APIs externas (Mercado Pago, datos.gob.ar).</li>
<li>Riesgo legal sobre datos personales (Ley 25.326) y validez de las votaciones.</li>
<li>Baja adopción digital de vecinos mayores.</li>
</ul>
</div>
</div>

Figura 1. Matriz FODA de Consorcio Transparente.

## 3. Factores internos

### 3.1 Fortalezas

| # | Fortaleza | Impacto | Evidencia en el proyecto |
|---|---|---|---|
| F1 | **Auditoría documental obligatoria**: un gasto sin comprobante no puede marcarse verificado ni entrar en las expensas. | 5 | `firestore.rules` (expenses) y HU-01; prueba E2E-06. |
| F2 | **Votación íntegra y conforme al CCyC**: vota el propietario, una vez por unidad, con su coeficiente; resultado por doble mayoría; el voto no se edita ni se borra. | 5 | Id `responses/{uid}`, regla `update, delete: if false`, `lib/votacion.ts`; E2E-10, E2E-16. |
| F3 | **Dos plataformas, un solo backend**: lo que se hace en la app se ve en la web al instante. | 4 | Mismo proyecto de Firebase; hooks con `onSnapshot`. |
| F4 | **Cobro integrado y seguro**: Mercado Pago Checkout Pro + webhook con firma, y transferencia con comprobante. El monto lo calcula el servidor. | 5 | `createMercadoPagoPreference`, `mercadoPagoWebhook`. |
| F5 | **Finanzas automáticas y trazables**: expensas = gastos verificados × coeficiente + imputados + aporte al fondo de reserva, con desglose por unidad y libro del fondo. | 5 | `lib/expensasLiquidacion.ts`, `expensasLiquidaciones`, `reserveFundMovements`. |
| F6 | **Rendición de cuentas** mensual por categoría, visible para todos y exportable a PDF. | 4 | `RendicionPage.tsx`, `RendicionPdfGenerator.kt`. |
| F7 | **Accesibilidad e inclusión**: modo simple, contraste AA, navegación por teclado, protocolos sin conexión. | 3 | `BaseActivity`, `SimpleModePrefs`, `EmergencyProtocols.kt`. |
| F8 | **Costo bajo de operación**: sin servidores que mantener; el nivel gratuito de Firebase alcanza para un piloto. | 4 | Arquitectura BaaS. |
| F9 | **Calidad verificada**: 172 casos ejecutados y aprobados; los siete defectos que encontraron las pruebas ya se corrigieron. | 3 | Documento «Casos de prueba». |
| F10 | **Demostrable sin infraestructura**: APK `mock` con datos de ejemplo. | 2 | Flavor `mock`. |

### 3.2 Debilidades

| # | Debilidad | Impacto | Evidencia |
|---|---|---|---|
| D1 | **Equipo unipersonal**: todo el conocimiento está en una persona. | 4 | Historial de git con un único autor. |
| D2 | **App Android sin tests unitarios**: se prueba con recorridos automatizados por adb. | 2 | Carpetas `test`/`androidTest` vacías; `pruebas/apk-emulador.py`. |
| D3 | **Dependencia de Firebase**: reglas, SDK y funciones son propios de la plataforma. | 3 | Arquitectura BaaS. |
| D4 | **Pago real sin completar**: el circuito completo se probó contra un Mercado Pago simulado; un pago en el sandbox real necesita una cuenta de prueba, y recibir el aviso de Mercado Pago, el plan Blaze. | 3 | Requisitos RFW-28, RFW-50, RFM-24 en estado parcial. |
| D5 | **Asimetrías entre plataformas**: aprobar pagos y gestionar tickets sólo en Android; Unidades y expensas sólo en la web. | 3 | `docs/roadmap.md`. |
| D6 | **Funciones legales pendientes**: libro de actas digital (el voto por unidad con doble mayoría y el fondo de reserva ya están). | 2 | Backlog. |
| D7 | **Defectos encontrados en las pruebas**: DEF-01 a DEF-07, todos corregidos. | 1 | Documento «Casos de prueba», sección 6. |
| D8 | **Sin iOS**. | 3 | Pospuesto en el roadmap. |

## 4. Factores externos

### 4.1 Oportunidades

| # | Oportunidad | Impacto | Cómo la aprovecha el producto |
|---|---|---|---|
| O1 | La **Ley 941 de CABA** exige rendición de cuentas documentada a los administradores. | 5 | HU-01 + rendición de cuentas descargable. |
| O2 | **Desconfianza** de los vecinos por liquidaciones con conceptos genéricos y sin facturas. | 5 | Cada gasto con su comprobante a la vista. |
| O3 | **Baja participación** en asambleas presenciales (falta de quórum). | 4 | Votaciones desde el celular con seguimiento de quién falta votar. |
| O4 | **Pagos digitales masivos** (Mercado Pago, transferencias inmediatas). | 4 | Cobro integrado, sin efectivo. |
| O5 | **Inflación**: los gastos del edificio cambian todos los meses y el vecino necesita ver por qué sube la expensa. | 4 | Liquidación mensual con cada gasto y su comprobante. |
| O6 | Comunicación del edificio **dispersa** (WhatsApp, papeles). | 3 | Muro moderado y notificaciones push. |
| O7 | **Expansión**: iOS, otras provincias, administraciones con varios edificios. | 3 | Modelo multi-edificio ya implementado. |

### 4.2 Amenazas

| # | Amenaza | Impacto | Mitigación |
|---|---|---|---|
| A1 | **Resistencia al cambio** de administraciones tradicionales que ganan con la opacidad. | 5 | Presentar la transparencia como ventaja comercial; adopción impulsada por el consejo de propietarios. |
| A2 | **Competidores establecidos** en la liquidación de expensas. | 4 | Diferenciarse por la auditoría obligatoria y la experiencia del vecino. |
| A3 | **Costos de la nube en dólares** con tipo de cambio inestable. | 3 | Arquitectura sin servidores; costo proporcional al uso. |
| A4 | **Cambios o caídas de APIs externas** (Mercado Pago). | 3 | Transferencia con comprobante como alternativa al checkout. |
| A5 | **Riesgo legal**: datos personales (Ley 25.326) y validez de las votaciones frente al acta de asamblea. | 4 | Términos y política de privacidad aceptados al registrarse; inscripción de la base ante la AAIP; perfiles públicos mínimos; pagos en Mercado Pago; aclarar que la votación es consulta y registro salvo que el reglamento la admita. |
| A6 | **Brecha digital** de vecinos mayores. | 3 | Modo simple, web desde el celular y protocolos sin conexión. |

## 5. Estrategias cruzadas (matriz FODA cruzada)

| | **Oportunidades** | **Amenazas** |
|---|---|---|
| **Fortalezas** | **FO (ofensivas)**<br>FO1 (F1+F6+O1): posicionar el producto como herramienta de cumplimiento de la Ley 941.<br>FO2 (F2+O3): ofrecer asambleas híbridas con votación digital y seguimiento de participación.<br>FO3 (F4+F5+O4+O5): paquete «cobro sin efectivo» con expensas calculadas y fondo de reserva. | **FA (defensivas)**<br>FA1 (F1+F6+A1): mostrar a los consejos de propietarios la rendición de cuentas como argumento para exigir el cambio de herramienta.<br>FA2 (F8+A3): mantener la arquitectura sin servidores para que el costo siga al uso.<br>FA3 (F4+A4): conservar siempre dos medios de pago. |
| **Debilidades** | **DO (adaptativas)**<br>DO1 (D6+O1+O3): sumar el libro de actas digital a la votación por unidad ya implementada.<br>DO2 (D5+O6): llevar a la web la aprobación de pagos y el ciclo de tickets.<br>DO3 (D8+O7): versión iOS o web instalable (PWA). | **DA (de supervivencia)**<br>DA1 (D4+A4): desplegar las funciones en Blaze y probar Mercado Pago con credenciales de prueba antes de la defensa.<br>DA2 (D2+D7+A5): agregar tests a la app y corregir los defectos abiertos.<br>DA3 (D1+D3): documentar todo (este paquete) para que el proyecto no dependa de una sola persona. |

## 6. Plan de acción priorizado

| Prioridad | Acción | Estrategia | Plazo | Indicador |
|---|---|---|---|---|
| <span class="b alta">ALTA</span> | Inscribir la base de datos ante la AAIP y completar el pago de prueba con Mercado Pago | DA1, DA2 | Antes de operar con clientes | Constancia de inscripción y pago aprobado en sandbox |
| <span class="b alta">ALTA</span> | Desplegar Cloud Functions y probar Mercado Pago con credenciales de prueba | DA1 | 11/12/2026 | Pago aprobado por webhook en el proyecto real |
| <span class="b media">MEDIA</span> | Fondo de reserva (diseño ya escrito) | DO1 | Primer trimestre de 2027 | Pantalla y regla implementadas |
| <span class="b media">MEDIA</span> | Aprobación de pagos y tickets en la web | DO2 | Primer trimestre de 2027 | Paridad de funciones del Administrador |
| <span class="b media">MEDIA</span> | Tests de ViewModels de Android con los repositorios Mock | DA2 | Primer trimestre de 2027 | Suite en CI |
| <span class="b baja">BAJA</span> | Libro de actas digital | DO1, FO2 | 2027 | Acta generada desde cada votación cerrada |
| <span class="b baja">BAJA</span> | iOS / PWA | DO3 | 2027 | App publicada |

## 7. Conclusión

El balance es favorable: las fortalezas del producto apuntan directamente a las oportunidades más fuertes del contexto (obligación legal de rendir cuentas, desconfianza y baja participación), y las principales amenazas ya tienen mitigaciones en el diseño (dos medios de pago, transferencia con comprobante, modo simple). Las debilidades más urgentes son de **cierre**, no de concepto: probar el servidor en producción y cerrar el último defecto abierto (el margen de 24 h de las reservas). Las de mediano plazo (fondo de reserva, voto ponderado, iOS) amplían el alcance sin cambiar la arquitectura.
