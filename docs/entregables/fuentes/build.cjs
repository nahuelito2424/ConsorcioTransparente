// Genera los PDF de docs/entregables/ a partir de los .md de esta carpeta.
// Uso: node docs/entregables/fuentes/build.cjs [filtro]
//   Requiere: playwright (web/node_modules), marked y mermaid en VENDOR (ver abajo).
//   Las páginas se numeran después con numerar.py (PyMuPDF).
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.resolve(__dirname, "..");
const SRC = __dirname;
const VENDOR = process.env.VENDOR;
const { chromium } = require(path.resolve(ROOT, "../../web/node_modules/playwright"));
const { marked } = require(path.join(VENDOR, "m/package/lib/marked.cjs"));
const MERMAID = pathToFileURL(path.join(VENDOR, "package/dist/mermaid.min.js")).href;

const META = {
  proyecto: "Consorcio Transparente — Tesis",
  autor: "Nahuel Martín Ramallo",
  docente: "Gabriel Ernesto Cavasso",
  carrera: "Analista de Sistemas · Escuela Da Vinci",
  version: "1.1",
  fecha: "12 de diciembre de 2026",
  base: "rama feature/correcciones-profe: correcciones del docente (dominio, legal, pruebas, fondo de reserva)",
};

function slug(s) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");
}

// <!-- include: ruta --> trae otro .md (relativo a esta carpeta) bajando sus títulos un
// nivel y salteando el «# Título»: así el entregable legal usa el mismo texto que
// muestran la web y la app (web/src/legal/), sin copiarlo.
function includes(md) {
  return md.replace(/<!-- include: (.+?) -->/g, (_, rel) =>
    fs.readFileSync(path.resolve(SRC, rel.trim()), "utf8")
      .replace(/\r/g, "")
      .replace(/^# .*\n/m, "")
      .replace(/^(#{2,5}) /gm, "#$1 ")
  );
}

function build(md) {
  md = includes(md);
  const fm = {};
  md = md.replace(/^---\n([\s\S]*?)\n---\n/, (_, b) => {
    for (const l of b.split("\n")) {
      const i = l.indexOf(":");
      if (i > 0) fm[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
    return "";
  });
  const toc = [];
  const renderer = new marked.Renderer();
  renderer.heading = (text, level) => {
    const id = slug(text.replace(/<[^>]+>/g, ""));
    if (level === 2) toc.push(text.replace(/<[^>]+>/g, ""));
    return `<h${level} id="${id}">${text}</h${level}>\n`;
  };
  renderer.code = (code, lang) => {
    if (lang === "mermaid") return `<div class="diagram"><pre class="mermaid">${code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre></div>`;
    return `<pre class="code"><code>${code.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code></pre>`;
  };
  renderer.image = (href, title, text) =>
    `<figure class="${title || "shot"}"><img src="${href}" alt=""><figcaption>${text}</figcaption></figure>`;
  renderer.paragraph = (text) => {
    if (/^\s*<figure/.test(text)) return text;
    if (/^Fuente:/.test(text)) return `<p class="fuente">${text}</p>`;
    if (/^Figura \d+\./.test(text)) return `<p class="caption">${text}</p>`;
    if (/^(Nota|Importante|Decisión)\./.test(text)) return `<div class="nota"><p>${text}</p></div>`;
    return `<p>${text}</p>`;
  };
  const body = marked.parse(md, { renderer, gfm: true });
  const tocHtml = toc.map((t) => `<li>${t}</li>`).join("");
  const metaRows = [
    ["PROYECTO", META.proyecto],
    ["DOCUMENTO", fm.titulo],
    ["AUTOR", META.autor],
    ["DOCENTE", META.docente],
    ["CARRERA", META.carrera],
    ["VERSIÓN", META.version],
    ["FECHA", META.fecha],
    ["BASE DEL CÓDIGO", META.base],
  ].map(([k, v]) => `<div class="mk">${k}</div><div class="mv">${v}</div>`).join("");
  return { fm, html: `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="estilo.css"><script src="${MERMAID}"></script></head><body>
<section class="cover">
  <div class="brand"><img src="capturas/logo.jpeg" alt=""><span>CONSORCIO TRANSPARENTE · GESTIÓN DE CONSORCIOS EN CABA</span></div>
  <h1 class="title">${fm.titulo}</h1>
  <p class="subtitle">${fm.subtitulo || ""}</p>
  <div class="meta">${metaRows}</div>
</section>
<section class="toc"><h2 class="toc-h">Índice</h2><ol class="toc-list">${tocHtml}</ol></section>
<main>${body}</main>
<script>
  mermaid.initialize({ startOnLoad: false, theme: "base", fontFamily: "Inter, Segoe UI, Arial",
    themeVariables: { primaryColor: "#e8eefc", primaryBorderColor: "#1e3a8a", primaryTextColor: "#0f172a",
      lineColor: "#475569", secondaryColor: "#eaf7f1", tertiaryColor: "#fff7e6", fontSize: "14px" },
    flowchart: { htmlLabels: true, curve: "basis" }, er: { useMaxWidth: true }, gantt: { useMaxWidth: true } });
  mermaid.run().then(() => { document.body.dataset.ready = "1"; }).catch((e) => { document.body.dataset.ready = "err:" + e.message; });
</script></body></html>` };
}

(async () => {
  const filter = process.argv[2] || "";
  const files = fs.readdirSync(SRC).filter((f) => /^\d\d-.*\.md$/.test(f) && f.includes(filter)).sort();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const f of files) {
    const { fm, html } = build(fs.readFileSync(path.join(SRC, f), "utf8").replace(/\r\n/g, "\n"));
    const tmp = path.join(SRC, `_${f}.html`);
    fs.writeFileSync(tmp, html);
    await page.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
    await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
    const st = await page.evaluate(() => document.body.dataset.ready);
    if (st !== "1") console.error("  mermaid:", f, st);
    const out = path.join(ROOT, `${f.slice(0, -3)}.pdf`);
    await page.pdf({ path: out, format: "A4", printBackground: true, margin: { top: "18mm", bottom: "16mm", left: "16mm", right: "16mm" } });
    fs.unlinkSync(tmp);
    console.log("pdf", path.basename(out), "|", fm.titulo);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
