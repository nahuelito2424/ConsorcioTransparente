import { Link } from "react-router-dom";
import terminos from "../legal/terminos.md?raw";
import privacidad from "../legal/privacidad.md?raw";

/** Versión de los textos legales que acepta cada usuario al registrarse (se guarda en
 * users/{uid}.acceptedLegalVersion junto con la fecha). Subirla cuando cambien. */
export const LEGAL_VERSION = "1.1";

// Mini-render de los .md de legal/ (títulos, párrafos, listas y **negrita**): son
// textos propios y simples, no hace falta una librería de markdown para esto. El
// mismo .md es la fuente del entregable de la tesis y del texto de la app Android.
function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r/g, "").trim().split(/\n\s*\n/);
  return (
    <>
      {blocks.map((block, i) => {
        if (block.startsWith("# ")) {
          return (
            <h1 key={i} className="font-serif text-2xl font-bold text-navy mb-2">
              {block.slice(2)}
            </h1>
          );
        }
        if (block.startsWith("## ")) {
          return (
            <h2 key={i} className="font-serif text-lg font-bold text-text-primary mt-6 mb-2">
              {block.slice(3)}
            </h2>
          );
        }
        if (block.startsWith("- ")) {
          return (
            <ul key={i} className="list-disc pl-5 space-y-1 text-sm text-text-primary mb-3">
              {block.split("\n").map((li, j) => (
                <li key={j}>{renderInline(li.replace(/^- /, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="text-sm text-text-primary leading-relaxed mb-3">
            {renderInline(block)}
          </p>
        );
      })}
    </>
  );
}

/** /terminos y /privacidad — públicas (se ven sin iniciar sesión, desde la landing y el
 * registro). Exigidas por la Ley 25.326 (art. 6: información al titular antes de
 * recolectar sus datos) y la Ley 24.240. */
export function LegalPage({ doc }: { doc: "terminos" | "privacidad" }) {
  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <article className="max-w-3xl mx-auto bg-white rounded-3xl shadow-bento p-8">
        <Markdown source={doc === "terminos" ? terminos : privacidad} />
        <p className="text-sm mt-8">
          <Link to="/" className="text-navy underline">
            Volver al inicio
          </Link>
          {" · "}
          <Link to={doc === "terminos" ? "/privacidad" : "/terminos"} className="text-navy underline">
            {doc === "terminos" ? "Política de privacidad" : "Términos y condiciones"}
          </Link>
        </p>
      </article>
    </div>
  );
}
