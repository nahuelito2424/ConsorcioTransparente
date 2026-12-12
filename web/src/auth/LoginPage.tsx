import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "./useAuth";
import { Button } from "../components/Button";

export function LoginPage() {
  const { user, loading, error: authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLoginError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setLoginError("Correo o contraseña incorrectos.");
    } finally {
      setSubmitting(false);
    }
  }

  // Ya logueado (p.ej. volvió a /login con la sesión todavía activa) — no tiene
  // sentido mostrarle el formulario de nuevo.
  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-border rounded-2xl shadow-bento p-8"
      >
        <div className="flex justify-center mb-5">
          <Link to="/">
            <img src="/logo.png" alt="Consorcio Transparente" className="w-16 h-16 rounded-2xl shadow-bento object-cover" />
          </Link>
        </div>
        <h1 className="font-serif text-xl font-bold text-center text-text-primary mb-1">
          Consorcio Transparente
        </h1>
        <p className="text-center text-sm text-text-secondary mb-6">
          Ingresá con tu cuenta de Administrador, Propietario o Inquilino
        </p>

        <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Correo electrónico
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
          required
        />

        <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Contraseña
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
          required
        />

        {(loginError || authError) && (
          <p className="text-tag-red-fg text-sm mb-4">{loginError ?? authError}</p>
        )}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Ingresando…" : "Ingresar"}
        </Button>

        <p className="text-center text-sm text-text-secondary mt-5">
          ¿Todavía no tenés cuenta?{" "}
          <Link to="/registro" className="text-navy font-semibold hover:underline">
            Creá tu cuenta
          </Link>
        </p>
        <p className="text-center text-xs mt-3">
          <Link to="/" className="text-text-secondary hover:underline">
            ← Volver al inicio
          </Link>
        </p>
      </form>
    </div>
  );
}
