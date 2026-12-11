# Dominio de propiedad horizontal — Diseño

> Corrección del docente (comentario del 26/11 en la planilla, reiterado el 11/12):
> «El dominio sigue con el alquiler cobrado por el consorcio, roles solo de
> Administrador e Inquilino y una votación vinculante de un voto por persona.»

## Problema

El MVP modelaba el edificio como si fuera un complejo de alquiler: el consorcio le
cobraba a cada «inquilino» alquiler + expensas, el alquiler se ajustaba por IPC desde
una Cloud Function, y en las votaciones votaba cada persona registrada con el mismo
peso. Eso no corresponde al régimen de propiedad horizontal del Código Civil y
Comercial (arts. 2037 a 2072):

- **El consorcio no cobra alquiler.** El alquiler es un contrato privado entre el
  propietario de la unidad y su inquilino (arts. 1187 y ss.); el consorcio es ajeno.
- **Las expensas las debe el propietario** (art. 2048: «cada propietario debe atender
  los gastos de conservación y reparación de su propia unidad funcional» y pagar las
  expensas comunes en la proporción de su coeficiente), no el ocupante.
- **Los órganos del consorcio son la asamblea (propietarios), el consejo de
  propietarios y el administrador** (art. 2044). El inquilino no integra la asamblea.
- **Las decisiones se toman por doble mayoría** (art. 2060): mayoría absoluta del
  total de unidades funcionales **y** de las partes proporcionales indivisas
  (coeficientes). Un voto por unidad, no por persona.

## Decisiones

1. **Se elimina el alquiler del sistema.** Fuera `rentAmount`, `chargesRent`,
   `rentDueDay`, la colección `rentAdjustments`, las funciones
   `applyMonthlyRentIpcIncrease` / `applyManualRentIpcIncrease`, el panel de IPC en
   Unidades y el desglose de alquiler en Facturas. El pago queda sólo como expensas.
   Los campos viejos que queden en documentos existentes se ignoran.
2. **Tres roles: `ADMINISTRADOR`, `PROPIETARIO`, `INQUILINO`.**
   - Propietario: titular de una unidad funcional. Tiene coeficiente, se le liquidan
     expensas, las paga y vota.
   - Inquilino: ocupante. Usa muro, reservas, reclamos, proveedores, protocolos,
     cumpleaños y ve la rendición de cuentas. No ve montos ni vota.
   - El registro sigue creando la cuenta como `INQUILINO`: **el Administrador es quien
     pasa una cuenta a `PROPIETARIO`** desde Unidades, después de verificar la
     titularidad (escritura). Así nadie se autodeclara propietario para votar o ver
     montos. La regla de `users/{uid}` ya impide que el usuario cambie su propio rol.
3. **Consejo de propietarios** (art. 2064): marca `councilMember` en el perfil de un
   propietario, que sólo pone el Administrador. Da un permiso real: el consejero puede
   **leer los pagos del edificio** (control de la recaudación, art. 2064 inc. c) en una
   pantalla de sólo lectura «Consejo» de la web, junto al saldo del fondo de reserva.
4. **Votación por unidad funcional con doble mayoría** (art. 2060).
   - Sólo vota un `PROPIETARIO` con coeficiente cargado; un voto por unidad (el id de
     la respuesta sigue siendo su uid, una cuenta por unidad).
   - La respuesta guarda el `coefficient` del votante; la regla exige que coincida con
     el de su perfil, así no se puede inflar el peso.
   - Al crear la convocatoria el Administrador fija `totalUnits` y `totalCoefficient`
     (las unidades con propietario y coeficiente de ese momento), que son la base del
     cómputo — la mayoría es sobre la **totalidad**, no sobre los votos emitidos.
   - Una opción **se aprueba** si tiene más del 50 % de `totalUnits` y más del 50 % de
     `totalCoefficient`. Si ninguna lo logra, no hay decisión.
   - Se deja de llamarla «vinculante»: el texto aclara que la consulta digital tiene
     validez de asamblea sólo si el reglamento de copropiedad lo admite y se transcribe
     al libro de actas (arts. 2059 y 2062).
5. **Expensas**: las liquida el cálculo existente (gastos comunes × coeficiente), ahora
   sólo para `PROPIETARIO`; el pago (`payments`) sólo lo crea un propietario.

## Fuera de alcance

- Más de una unidad por propietario (hoy una cuenta = una unidad).
- Que el inquilino pague las expensas en nombre del propietario.
- Asamblea con orden del día, quórum y libro de actas digital.

## Impacto

- `firestore.rules`: roles, `users` (councilMember), `votes/responses`, `payments`,
  borrar `rentAdjustments`.
- `functions/index.js`: borrar IPC, recordatorio de alquiler; `createMercadoPagoPreference`
  sólo expensas y sólo propietario.
- Web: tipos, ruteo por rol, Unidades (rol, consejo, sin alquiler/IPC), Facturas
  (sólo propietario, sin alquiler), Votaciones/Votar (doble mayoría), página Consejo,
  semilla.
- Android: `Role`, `User`, Pagar, Vecinos, Dashboard, votaciones, mocks.
- Tests: `expensasLiquidacion`, nuevo `lib/votacion.ts`, reglas.
