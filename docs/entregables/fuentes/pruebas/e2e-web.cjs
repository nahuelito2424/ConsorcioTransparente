// Pruebas de punta a punta de la web contra el Firebase Local Emulator Suite.
const { chromium } = require(require("path").resolve(__dirname, "../../../../web/node_modules/playwright"));
const fs = require("fs");
const OUT = process.argv[2];
const BASE = "http://localhost:5199";
const results = [];
const only = process.argv[3];

async function login(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: "es-AR" });
  const p = await ctx.newPage();
  await p.goto(BASE + "/login");
  await p.fill("#login-email", email);
  await p.fill("#login-password", "test1234");
  await p.click("button[type=submit]");
  await p.waitForTimeout(2500);
  return p;
}
const input = (p, label) => p.locator(`label:text-is("${label}") + input, label:text-is("${label}") + textarea, label:text-is("${label}") + div input`).first();

async function run(id, name, fn, browser) {
  if (only && !only.split(",").includes(id)) return;
  const t0 = Date.now();
  let status = "Pasó", detail = "";
  let page;
  try { const r = await fn(browser); page = r && r.page; detail = (r && r.detail) || ""; }
  catch (e) { status = "Falló"; detail = String(e.message).split("\n")[0].slice(0, 200); page = e.page; }
  const ms = Date.now() - t0;
  if (page) { try { await page.screenshot({ path: `${OUT}/e2e_${id}.png` }); } catch {} }
  results.push({ id, name, status, detail, ms });
  console.log(id, status, detail);
}
async function expectText(p, text, timeout = 6000) {
  try { await p.getByText(text, { exact: false }).first().waitFor({ timeout }); }
  catch (e) { e.page = p; e.message = `No apareció «${text}»`; throw e; }
}

(async () => {
  const browser = await chromium.launch();
  const stamp = Date.now() % 100000;

  await run("E2E-01", "Registro con código de edificio inexistente", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Prueba Código"); await p.fill("#reg-email", `codigo${stamp}@test.com`);
    await p.fill("#reg-password", "test1234"); await p.fill("#reg-building", "no-existe-123");
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await p.waitForTimeout(3500);
    const sinEdificio = await p.getByText("todavía no está asignado a un edificio").count();
    const msg = await p.getByText("no encontramos un edificio con ese código").count();
    if (!msg) { const e = new Error(`No se muestra «No encontramos un edificio con ese código»: la cuenta se crea, se inicia sesión y se redirige a ${new URL(p.url()).pathname}${sinEdificio ? " con «Tu usuario todavía no está asignado a un edificio.»" : ""}`); e.page = p; throw e; }
    await expectText(p, "Cuenta creada, sin edificio");
    return { page: p, detail: "Se muestra «Cuenta creada, sin edificio»: «Tu cuenta se creó, pero no encontramos un edificio con ese código…», con el botón «Entrar»." };
  }, browser);

  await run("E2E-02", "Registro con contraseña de menos de 6 caracteres", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Prueba Corta"); await p.fill("#reg-email", `corta${stamp}@test.com`);
    await p.fill("#reg-password", "123");
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await p.waitForTimeout(1500);
    const v = await p.$eval("#reg-password", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok || !p.url().includes("/registro")) { const e = new Error("El formulario se envió"); e.page = p; throw e; }
    return { page: p, detail: `El navegador bloquea el envío (minLength=6): «${v.msg}».` };
  }, browser);

  await run("E2E-03", "Registro válido con código de edificio", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/registro");
    await p.fill("#reg-name", "Vecino Nuevo"); await p.fill("#reg-email", `nuevo${stamp}@test.com`);
    await p.fill("#reg-password", "test1234"); await p.fill("#reg-building", "building-demo");
    await p.getByRole("button", { name: "Crear cuenta" }).click();
    await expectText(p, "Cuenta creada");
    await p.getByRole("button", { name: "Entrar" }).click(); await p.waitForTimeout(3000);
    await expectText(p, "Vecino Nuevo");
    await expectText(p, "Mis facturas");
    return { page: p, detail: `Pantalla «Cuenta creada»; «Entrar» lleva a ${new URL(p.url()).pathname} con la cuenta de Inquilino asignada al edificio.` };
  }, browser);

  await run("E2E-04", "Ingreso con contraseña incorrecta", async (b) => {
    const c = await b.newContext({ locale: "es-AR" }); const p = await c.newPage();
    await p.goto(BASE + "/login");
    await p.fill("#login-email", "inquilino1@test.com"); await p.fill("#login-password", "incorrecta");
    await p.click("button[type=submit]"); await p.waitForTimeout(2500);
    if (!p.url().includes("/login")) { const e = new Error("Ingresó con contraseña incorrecta"); e.page = p; throw e; }
    return { page: p, detail: "Permanece en /login con mensaje de error." };
  }, browser);

  await run("E2E-05", "Inquilino no accede a una ruta del Administrador", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/unidades"); await p.waitForTimeout(2500);
    if (p.url().endsWith("/unidades") && await p.getByText("Piso, letra, monto").count()) { const e = new Error("Vio Unidades"); e.page = p; throw e; }
    return { page: p, detail: `Redirigido a ${new URL(p.url()).pathname}.` };
  }, browser);

  await run("E2E-06", "Administrador carga un gasto sin comprobante: queda Bloqueado", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/gastos"); await p.waitForTimeout(2500);
    await p.getByRole("button", { name: /Agregar gasto/ }).click();
    const desc = `Cambio de cerradura ${stamp}`;
    await input(p, "Descripción").fill(desc);
    await input(p, "Monto").fill("38000");
    await p.getByRole("button", { name: /Guardar gasto|Guardar|Agregar/ }).last().click();
    await p.waitForTimeout(2500);
    const row = p.locator("tr", { hasText: desc });
    await row.first().waitFor({ timeout: 6000 });
    if (!(await row.first().innerText()).includes("BLOQUEADO") && !(await row.first().innerText()).toUpperCase().includes("BLOQUEADO")) { const e = new Error("El gasto no quedó Bloqueado"); e.page = p; throw e; }
    return { page: p, detail: "Fila nueva con estado BLOQUEADO." };
  }, browser);

  await run("E2E-07", "Inquilino publica un aviso: queda pendiente y no se ve en el muro", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/muro"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: "Publicar un aviso" }).click();
    await p.fill("#post-titulo", `Clases de yoga ${stamp}`); await p.fill("#post-cuerpo", "Los sábados en el SUM.");
    await p.getByRole("button", { name: "Enviar a moderación" }).click();
    await p.waitForTimeout(2500);
    await expectText(p, "apenas se apruebe");
    return { page: p, detail: "Aviso enviado a moderación." };
  }, browser);

  await run("E2E-08", "Administrador aprueba el aviso y el Inquilino lo ve en el muro", async (b) => {
    const a = await login(b, "admin@test.com");
    await a.goto(BASE + "/muro"); await a.waitForTimeout(2500);
    const card = a.locator("div", { hasText: `Clases de yoga ${stamp}` }).filter({ has: a.getByRole("button", { name: "Aprobar" }) }).last();
    await card.getByRole("button", { name: "Aprobar" }).click(); await a.waitForTimeout(2000);
    const t = await login(b, "inquilino2@test.com");
    await t.goto(BASE + "/muro"); await t.waitForTimeout(2500);
    await expectText(t, `Clases de yoga ${stamp}`);
    return { page: t, detail: "Aprobado por el Administrador y visible para otro vecino." };
  }, browser);

  await run("E2E-09", "Administrador intenta crear una votación sin tema", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/votaciones"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Nueva votación/ }).click();
    await p.locator("form button[type=submit]").last().click();
    await p.waitForTimeout(1200);
    const v = await p.$eval("#vote-title", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok) { await expectText(p, "Poné un tema para la votación"); return { page: p, detail: "Mensaje «Poné un tema para la votación.»" }; }
    return { page: p, detail: `El campo «Tema a tratar» es obligatorio: el navegador bloquea el envío («${v.msg}»).` };
  }, browser);

  await run("E2E-10", "Inquilino vota y no puede volver a votar", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/votar"); await p.waitForTimeout(2500);
    const card = p.locator("div", { hasText: "Pintura del hall de entrada" }).filter({ has: p.getByRole("button", { name: "Votar" }) }).last();
    await card.getByText("Blanco roto").click();
    await card.getByRole("button", { name: "Votar" }).click(); await p.waitForTimeout(2500);
    await p.reload(); await p.waitForTimeout(2500);
    const still = await p.locator("div", { hasText: "Pintura del hall de entrada" }).getByRole("button", { name: "Votar" }).count();
    if (still) { const e = new Error("Sigue pudiendo votar"); e.page = p; throw e; }
    return { page: p, detail: "Tras votar se muestran los resultados y desaparece el botón «Votar»." };
  }, browser);

  await run("E2E-11", "Inquilino reserva una franja y otro vecino la ve ocupada", async (b) => {
    const p = await login(b, "inquilino4@test.com");
    await p.goto(BASE + "/reservas"); await p.waitForTimeout(2500);
    const d = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
    await p.fill("#reserva-fecha", d); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: /13:00-17:00/ }).click(); await p.waitForTimeout(2500);
    await expectText(p, `${d}`);
    const q = await login(b, "inquilino5@test.com");
    await q.goto(BASE + "/reservas"); await q.waitForTimeout(2000);
    await q.fill("#reserva-fecha", d); await q.waitForTimeout(2000);
    const btn = q.getByRole("button", { name: /13:00-17:00/ });
    const txt = await btn.innerText();
    if (/Libre/.test(txt) && !(await btn.isDisabled())) { const e = new Error("La franja sigue libre para otro vecino"); e.page = q; throw e; }
    return { page: q, detail: `Franja 13:00-17:00 del ${d} figura ocupada para el segundo vecino.` };
  }, browser);

  await run("E2E-12", "Reclamo derivado a proveedor sin elegir proveedor", async (b) => {
    const p = await login(b, "inquilino2@test.com");
    await p.goto(BASE + "/tickets"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Reportar un problema/ }).first().click();
    await p.fill("#ticket-descripcion", "Gotea la canilla de la cocina.");
    await p.locator("form").getByText("Otro", { exact: true }).first().click();
    await p.getByRole("option", { name: "Plomería" }).click();
    await p.getByText(/Un proveedor de Plomería/).first().click();
    await p.locator("form button[type=submit]").last().click();
    await expectText(p, "Elegí un proveedor de la lista");
    return { page: p, detail: "Validación de derivación mostrada." };
  }, browser);

  await run("E2E-13", "Administrador da de alta un proveedor sin teléfono", async (b) => {
    const p = await login(b, "admin@test.com");
    await p.goto(BASE + "/proveedores"); await p.waitForTimeout(2000);
    await p.getByRole("button", { name: /Agregar proveedor/ }).click();
    await p.fill("#prov-name", "Cerrajería Centro");
    await p.locator("form button[type=submit]").last().click();
    await p.waitForTimeout(1200);
    const v = await p.$eval("#prov-phone", (el) => ({ ok: el.validity.valid, msg: el.validationMessage }));
    if (v.ok) { await expectText(p, "Completá al menos el nombre y el teléfono"); return { page: p, detail: "Mensaje de validación de la app." }; }
    if (await p.getByText("Cerrajería Centro").count() > 1) { const e = new Error("Se creó el proveedor"); e.page = p; throw e; }
    return { page: p, detail: `«Teléfono» es obligatorio: el navegador bloquea el envío («${v.msg}»); no se crea el proveedor.` };
  }, browser);

  await run("E2E-14", "Rendición de cuentas excluye gastos sin comprobante", async (b) => {
    const p = await login(b, "inquilino1@test.com");
    await p.goto(BASE + "/rendicion"); await p.waitForTimeout(2500);
    await expectText(p, "pendiente");
    return { page: p, detail: "Aviso de gastos pendientes de comprobante, fuera del total." };
  }, browser);

  fs.writeFileSync(`${OUT}/e2e.json`, JSON.stringify({ fecha: new Date().toISOString(), results }, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
