// Genera la Propuesta de Proyecto en Word con el formato PL04 de la cátedra
// (portada, encabezado con el logo de Da Vinci, índice, pie con número de página),
// a partir del mismo texto que el PDF 13: fuentes/13-Propuesta-de-Proyecto.md.
//
// Uso: DOCX=/ruta/node_modules/docx VENDOR=/ruta/a/vendor node docs/entregables/fuentes/pl04.cjs
//   DOCX   → paquete npm "docx" (v9).  VENDOR → la misma carpeta que usa build.cjs (marked).
// El índice es un campo de Word: se actualiza al abrir el archivo o con pl04-word.ps1,
// que además exporta el PDF.
const fs = require("fs");
const path = require("path");
const d = require(process.env.DOCX || "docx");
const { marked } = require(path.join(process.env.VENDOR, "m/package/lib/marked.cjs"));

const SRC = __dirname;
const OUT = path.join(SRC, "..", "PL04-Propuesta-de-Proyecto-Consorcio-Transparente.docx");
const VERSION = "1.1";
// Docente a cargo, tal como figura en la carátula. Vacío = la carátula muestra sólo la
// materia (la versión 1.0 tenía cargado otro docente: corrección del 11/12/2026).
const DOCENTE = process.env.DOCENTE || "";

// Paleta tomada del PL04 de ejemplo.
const C = {
  azul: "2E5C8A", texto: "222222", gris: "666666", grisClaro: "F2F2F2", borde: "BFBFBF",
  verde: "38761D", verdeLinea: "6AA84F", verdeFondo: "EEF6EA", rojo: "B03A2E", rosa: "D5809B",
  amarillo: "FFF4CC", amarilloBorde: "E0B000", oscuro: "1F2D3D",
};
const FONT = "Arial";
const ANCHO = 9360; // carta (12240) menos 1" por lado

const unesc = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ---------- texto en línea ----------
function runs(tokens, base = {}) {
  const out = [];
  for (const t of tokens || []) {
    if (t.type === "strong") out.push(...runs(t.tokens, { ...base, bold: true }));
    else if (t.type === "em") out.push(...runs(t.tokens, { ...base, italics: true }));
    else if (t.type === "codespan") out.push(new d.TextRun({ ...base, text: unesc(t.text), font: "Consolas", size: 19 }));
    else if (t.type === "link") out.push(...runs(t.tokens, { ...base, color: C.azul, underline: {} }));
    else if (t.type === "br") out.push(new d.TextRun({ break: 1 }));
    else if (t.tokens && t.tokens.length) out.push(...runs(t.tokens, base));
    else if (t.type === "html") continue;
    else out.push(new d.TextRun({ ...base, text: unesc(t.text ?? t.raw ?? "") }));
  }
  return out;
}
const inline = (md) => marked.Lexer.lexInline(md);
const P = (children, opts = {}) => new d.Paragraph({ children, spacing: { after: 120, line: 276 }, ...opts });

// ---------- recuadros ----------
function caja(parrafos, { fondo, borde, ancho = ANCHO }) {
  const b = { style: d.BorderStyle.SINGLE, size: 6, color: borde };
  return new d.Table({
    width: { size: ancho, type: d.WidthType.DXA }, columnWidths: [ancho],
    rows: [new d.TableRow({ cantSplit: true, children: [new d.TableCell({
      width: { size: ancho, type: d.WidthType.DXA },
      shading: { type: d.ShadingType.CLEAR, color: "auto", fill: fondo },
      borders: { top: b, bottom: b, left: b, right: b },
      margins: { top: 120, bottom: 120, left: 180, right: 180 },
      children: parrafos,
    })] })],
  });
}
const espacio = () => new d.Paragraph({ children: [], spacing: { after: 80 } });

// ---------- tablas ----------
function anchos(filas, n) {
  const w = Array.from({ length: n }, (_, i) => {
    const largos = filas.map((f) => (f[i] || "").length);
    const prom = largos.reduce((a, b) => a + b, 0) / largos.length;
    return Math.min(Math.max(prom, 8), 70);
  });
  const total = w.reduce((a, b) => a + b, 0);
  const r = w.map((x) => Math.round((x / total) * ANCHO));
  r[r.length - 1] += ANCHO - r.reduce((a, b) => a + b, 0);
  return r;
}
function tabla(tok, { sinEncabezado = false } = {}) {
  const n = tok.header.length;
  const texto = [tok.header.map((h) => h.text), ...tok.rows.map((r) => r.map((c) => c.text))];
  const cols = anchos(texto, n);
  const b = { style: d.BorderStyle.SINGLE, size: 4, color: C.borde };
  const borders = { top: b, bottom: b, left: b, right: b };
  const celda = (tokens, i, { head = false, fill } = {}) => new d.TableCell({
    width: { size: cols[i], type: d.WidthType.DXA }, borders,
    shading: fill ? { type: d.ShadingType.CLEAR, color: "auto", fill } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    children: [new d.Paragraph({ spacing: { after: 0 },
      children: runs(tokens, head ? { bold: true, color: "FFFFFF", size: 20 } : { size: 20 }) })],
  });
  const filas = [];
  if (!sinEncabezado) filas.push(new d.TableRow({ tableHeader: true,
    children: tok.header.map((h, i) => celda(h.tokens, i, { head: true, fill: C.azul })) }));
  tok.rows.forEach((r, k) => filas.push(new d.TableRow({ cantSplit: true,
    children: r.map((c, i) => celda(c.tokens, i, {
      fill: sinEncabezado ? (i === 0 ? C.grisClaro : undefined) : (k % 2 === 0 ? C.grisClaro : undefined),
    })) })));
  return new d.Table({ width: { size: ANCHO, type: d.WidthType.DXA }, columnWidths: cols, rows: filas });
}

// Seis sombreros: una caja por sombrero, como en el ejemplo.
function sombreros(tok) {
  const out = [];
  for (const r of tok.rows) {
    const nombre = r[0].text.replace(/\*\*/g, "");
    const [color, resto] = [nombre.split(" ")[0], nombre.split(" ").slice(1).join(" ")];
    out.push(caja([
      P([new d.TextRun({ text: `Sombrero ${color} ${resto}`, bold: true, color: C.azul })], { spacing: { after: 60 } }),
      P([new d.TextRun({ text: "Desarrollo: ", bold: true }), ...runs(r[1].tokens)], { spacing: { after: 60 } }),
      P([new d.TextRun({ text: "Impacto en el proyecto: ", bold: true, color: C.verde }), ...runs(r[2].tokens)], { spacing: { after: 0 } }),
    ], { fondo: "F9F9F9", borde: C.borde }), espacio());
  }
  return out;
}

// ---------- imágenes ----------
function pngSize(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }
function imagenes(html) {
  // Las capturas van lado a lado en un mismo párrafo, con la misma altura, y los epígrafes debajo.
  const imgs = [...html.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)].map((m) => ({ alt: m[1], src: m[2] }));
  const ALTO = 300;
  const hijos = [];
  imgs.forEach((im, i) => {
    const data = fs.readFileSync(path.join(SRC, im.src));
    const { w, h } = pngSize(data);
    const s = Math.min(ALTO / h, 420 / w);
    if (i > 0) hijos.push(new d.TextRun({ text: "      " }));
    hijos.push(new d.ImageRun({ type: "png", data, transformation: { width: Math.round(w * s), height: Math.round(h * s) } }));
  });
  return [
    new d.Paragraph({ alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 }, children: hijos }),
    new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 160 },
      children: [new d.TextRun({ text: imgs.map((im) => im.alt).join("     "), italics: true, size: 18, color: C.gris })] }),
  ];
}

// Beneficios esperados: «Situación actual» en rojo y «post implementación» en verde.
function tarjetas(html) {
  const out = [];
  for (const m of html.matchAll(/<div class="card (c-\w+)">([\s\S]*?)<\/div>/g)) {
    const titulo = (m[2].match(/<h4>(.*?)<\/h4>/) || [])[1] || "";
    out.push(P([new d.TextRun({ text: titulo.replace("actual", "Actual").replace("post implementación", "Post Implementación"),
      bold: true, color: m[1] === "c-red" ? C.rojo : C.verde })], { spacing: { before: 120, after: 60 }, keepNext: true }));
    for (const li of m[2].matchAll(/<li>([\s\S]*?)<\/li>/g))
      out.push(P(runs(inline(li[1].trim())), { numbering: { reference: "vinetas", level: 0 }, spacing: { after: 40 } }));
  }
  return out;
}

// ---------- títulos ----------
function titulo(tok) {
  let t = unesc(tok.text);
  let nivel = tok.depth - 1; // ## → 1, ### → 2, #### → 3
  t = t.replace(/^\d+\. (Anexo [IV]+) — /, "$1 – ");
  const anexo = { "5": "I", "6": "II", "7": "III" };
  t = t.replace(/^([567])\.(\d) /, (_, a, b) => `${anexo[a]}.${b} `);
  const nuevaPagina = nivel === 1 && !/^Anexo III/.test(t);
  const level = [null, d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3][nivel];
  return new d.Paragraph({ heading: level, pageBreakBefore: nuevaPagina, children: [new d.TextRun(t)] });
}

// ---------- cuerpo ----------
function cuerpo(md) {
  md = md.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "");
  const out = [];
  let seccion = "";
  const toks = marked.lexer(md);
  for (let k = 0; k < toks.length; k++) {
    const tok = toks[k];
    if (tok.type === "heading") { seccion = tok.text; out.push(titulo(tok)); continue; }
    if (tok.type === "space") continue;
    if (tok.type === "html") {
      if (tok.text.includes("grid2")) out.push(...tarjetas(tok.raw));
      continue;
    }
    if (tok.type === "paragraph") {
      const raw = tok.raw.trim();
      if (raw.startsWith("<div") || raw.startsWith("</div")) continue;
      if (raw.startsWith("![")) { // juntar capturas seguidas para ponerlas lado a lado
        let todas = raw;
        while (toks[k + 1] && (toks[k + 1].type === "space" || (toks[k + 1].type === "paragraph" && toks[k + 1].raw.trim().startsWith("![")))) {
          k++; if (toks[k].type === "paragraph") todas += " " + toks[k].raw;
        }
        out.push(...imagenes(todas)); continue;
      }
      if (raw.startsWith("**Nota sobre esta versión.**")) {
        out.push(caja([
          P([new d.TextRun({ text: "Nota sobre esta versión", bold: true, color: C.verde })], { spacing: { after: 40 } }),
          P(runs(inline(raw.replace("**Nota sobre esta versión.** ", ""))), { spacing: { after: 0 } }),
        ], { fondo: C.verdeFondo, borde: C.verdeLinea }), espacio());
        continue;
      }
      if (raw.startsWith("**Integrante:")) {
        const m = raw.match(/^\*\*(Integrante: [^*]+)\*\*(.*)$/);
        out.push(P([new d.TextRun({ text: m[1], bold: true, underline: {} }), ...runs(inline(m[2]))]));
        continue;
      }
      if (/^Fuente:/.test(raw)) {
        out.push(P([new d.TextRun({ text: unesc(raw), italics: true, size: 18, color: C.gris })]));
        continue;
      }
      if (/^\*[^*].*\*$/.test(raw)) { // párrafo entero en cursiva: nota al pie de una tabla
        out.push(P(runs(tok.tokens, { color: C.gris, size: 19 })));
        continue;
      }
      if (/^\*\*[^*]+\*\*$/.test(raw)) { // «**Supuestos**», «**Fuera del alcance del MVP**»…
        const txt = raw.slice(2, -2);
        const color = /^Incluido/.test(txt) ? C.verde : /^Fuera/.test(txt) ? C.rojo : C.texto;
        out.push(P([new d.TextRun({ text: txt, bold: true, color })], { keepNext: true, spacing: { before: 120, after: 60 } }));
        continue;
      }
      out.push(P(runs(tok.tokens)));
      continue;
    }
    if (tok.type === "blockquote") {
      out.push(caja([
        P([new d.TextRun({ text: "Nota", bold: true, color: "8A6D00" })], { spacing: { after: 40 } }),
        P(runs(inline(tok.text.trim())), { spacing: { after: 0 } }),
      ], { fondo: C.amarillo, borde: C.amarilloBorde }), espacio());
      continue;
    }
    if (tok.type === "list") {
      tok.items.forEach((it, i) => {
        const inner = it.tokens.flatMap((t) => (t.type === "text" || t.type === "paragraph") ? (t.tokens || [t]) : []);
        out.push(P(runs(inner), {
          numbering: tok.ordered ? { reference: "numeros", level: 0 } : { reference: "vinetas", level: 0 },
          spacing: { after: 60 },
        }));
      });
      continue;
    }
    if (tok.type === "table") {
      if (/^Sombrero$/.test(tok.header[0].text)) { out.push(...sombreros(tok)); continue; }
      out.push(tabla(tok, { sinEncabezado: tok.header[0].text === "Aspecto" }), espacio());
      continue;
    }
    if (tok.type === "code") continue; // la propuesta no tiene diagramas
    console.warn("token sin manejar:", tok.type);
  }
  return out;
}

// ---------- encabezado, pie y portada ----------
const LOGO = fs.readFileSync(path.join(SRC, "capturas", "logo-davinci.png"));
function encabezado() {
  const caj = { style: d.BorderStyle.SINGLE, size: 8, color: "000000" };
  const nb = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const cols = [1500, 4200, 3660];
  const cell = (i, children, borders) => new d.TableCell({ width: { size: cols[i], type: d.WidthType.DXA },
    borders, verticalAlign: d.VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children });
  const linea = (txt, o = {}) => new d.Paragraph({ spacing: { after: 0 }, alignment: o.align,
    children: [new d.TextRun({ text: txt, size: o.size || 20, bold: o.bold, color: o.color || "000000" })] });
  return new d.Header({ children: [
    new d.Table({ width: { size: ANCHO, type: d.WidthType.DXA }, columnWidths: cols, rows: [new d.TableRow({ children: [
      cell(0, [new d.Paragraph({ spacing: { after: 0 }, children: [new d.ImageRun({ type: "png", data: LOGO, transformation: { width: 66, height: 45 } })] })],
        { top: caj, bottom: caj, left: caj, right: nb }),
      cell(1, [linea("Escuela Da Vinci", { bold: true }), linea("Carrera Analista de Sistemas", { color: C.gris, size: 18 })],
        { top: caj, bottom: caj, left: nb, right: nb }),
      cell(2, [linea("Propuesta de Proyecto", { bold: true, align: d.AlignmentType.RIGHT }),
        linea("Seminario de Sistemas", { color: C.gris, size: 18, align: d.AlignmentType.RIGHT })],
        { top: caj, bottom: caj, left: nb, right: caj }),
    ] })] }),
    new d.Paragraph({ spacing: { after: 0 }, border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: C.verdeLinea, space: 4 } }, children: [] }),
  ] });
}
function pie() {
  const g = { size: 16, color: "000000" };
  return new d.Footer({ children: [
    new d.Paragraph({ spacing: { after: 0 }, border: { top: { style: d.BorderStyle.SINGLE, size: 8, color: C.rosa, space: 6 } },
      tabStops: [{ type: d.TabStopType.RIGHT, position: ANCHO - 400 }],
      children: [new d.TextRun({ ...g, text: "Escuela Da Vinci – Analista de Sistemas" }),
        new d.TextRun({ ...g, children: ["\tPágina ", d.PageNumber.CURRENT] })] }),
    new d.Paragraph({ spacing: { after: 0 }, children: [new d.TextRun({ ...g,
      text: `Trabajo Práctico: Alcance del Proyecto y Primera Planificación – versión ${VERSION}` })] }),
  ] });
}
function portada() {
  const c = (text, o = {}) => new d.Paragraph({ alignment: o.align || d.AlignmentType.CENTER, spacing: { before: o.before || 0, after: o.after ?? 160 },
    border: o.border, children: text ? [new d.TextRun({ text, size: o.size || 28, bold: o.bold, color: o.color || "000000" })] : [] });
  const rosa = { bottom: { style: d.BorderStyle.SINGLE, size: 12, color: C.rosa, space: 1 } };
  return [
    c("CARRERA: ANALISIS DE SISTEMAS", { before: 2600 }),
    c("PROPUESTA DE PROYECTO – TRABAJO FINAL DE CARRERA", { after: 300 }),
    c("(CONSORCIO TRANSPARENTE)", { bold: true }),
    c("(Ramallo Nahuel Martín)", { size: 24, after: 600 }),
    c("", { border: rosa, after: 600 }),
    c(`Versión (${VERSION})`, { align: d.AlignmentType.RIGHT, bold: true, size: 24, after: 2200 }),
    c(DOCENTE ? `Docente: ${DOCENTE} – Planificación de Seminario Final` : "Planificación de Seminario Final", { size: 20, color: C.gris }),
    new d.Paragraph({ pageBreakBefore: true, heading: d.HeadingLevel.HEADING_1, children: [new d.TextRun("Tabla de Contenidos")] }),
    new d.TableOfContents("Tabla de Contenidos", { hyperlink: true, headingStyleRange: "1-3" }),
  ];
}

// ---------- documento ----------
const md = fs.readFileSync(path.join(SRC, "13-Propuesta-de-Proyecto.md"), "utf8");
const h = (size, color, extra = {}) => ({ run: { font: FONT, size, bold: true, color, ...extra.run },
  paragraph: { spacing: { before: extra.before ?? 240, after: extra.after ?? 120 }, keepNext: true, keepLines: true, ...extra.paragraph } });
const doc = new d.Document({
  creator: "Nahuel Martín Ramallo",
  title: "Propuesta de Proyecto – Consorcio Transparente",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: C.texto } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        ...h(32, C.azul, { before: 0, after: 200, paragraph: { outlineLevel: 0,
          border: { bottom: { style: d.BorderStyle.SINGLE, size: 8, color: C.azul, space: 2 } } } }) },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        ...h(26, C.oscuro, { before: 280, after: 120, paragraph: { outlineLevel: 1 } }) },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        ...h(23, "3D4F66", { before: 220, after: 100, run: { italics: true }, paragraph: { outlineLevel: 2 } }) },
    ],
  },
  numbering: { config: [
    { reference: "vinetas", levels: [{ level: 0, format: d.LevelFormat.BULLET, text: "•", alignment: d.AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    { reference: "numeros", levels: [{ level: 0, format: d.LevelFormat.DECIMAL, text: "%1.", alignment: d.AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 },
      margin: { top: 1440, bottom: 1300, left: 1440, right: 1440, header: 500, footer: 500 } } },
    headers: { default: encabezado() },
    footers: { default: pie() },
    children: [...portada(), ...cuerpo(md)],
  }],
});
d.Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("docx", path.basename(OUT)); });
