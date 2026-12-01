const { chromium } = require(require("path").resolve(__dirname, "../../../../web/node_modules/playwright"));
const OUT = process.argv[2];
const BASE = "http://localhost:5199";

async function shot(page, route, name, opts = {}) {
  await page.goto(BASE + route, { waitUntil: "load" });
  await page.waitForTimeout(opts.wait ?? 2800);
  if (opts.before) await opts.before(page);
  await page.screenshot({ path: `${OUT}/web_${name}.png`, fullPage: opts.full ?? true });
  console.log("ok", name);
}

async function login(ctx, email) {
  const page = await ctx.newPage();
  await page.goto(BASE + "/login", { waitUntil: "load" });
  await page.fill("#login-email", email);
  await page.fill("#login-password", "test1234");
  await page.click("button[type=submit]");
  await page.waitForTimeout(2500);
  return page;
}

(async () => {
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ channel: "msedge" }); }
  const vp = { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1, locale: "es-AR" };

  const pub = await browser.newContext(vp);
  const p = await pub.newPage();
  await shot(p, "/", "landing");
  await shot(p, "/login", "login", { full: false });
  await shot(p, "/registro", "registro", { full: false });
  await pub.close();

  const a = await browser.newContext(vp);
  const pa = await login(a, "admin@test.com");
  for (const [r, n] of [["/", "admin_inicio"], ["/unidades", "admin_unidades"], ["/gastos", "admin_gastos"], ["/votaciones", "admin_votaciones"], ["/muro", "admin_muro"], ["/tickets", "admin_reclamos"], ["/proveedores", "admin_proveedores"], ["/cumpleanos", "admin_cumpleanos"], ["/rendicion", "admin_rendicion"], ["/perfil", "admin_perfil"]])
    await shot(pa, r, n);
  await a.close();

  const t = await browser.newContext(vp);
  const pt = await login(t, "inquilino1@test.com");
  for (const [r, n] of [["/facturas", "inq_facturas"], ["/votar", "inq_votar"], ["/muro", "inq_muro"], ["/tickets", "inq_reclamos"], ["/reservas", "inq_reservas"], ["/proveedores", "inq_proveedores"], ["/cumpleanos", "inq_cumpleanos"], ["/protocolos", "inq_protocolos"], ["/rendicion", "inq_rendicion"], ["/perfil", "inq_perfil"]])
    await shot(pt, r, n);
  // vista móvil de la web
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "es-AR" });
  const pm = await login(m, "inquilino1@test.com");
  await shot(pm, "/facturas", "mobile_facturas", { full: false });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
