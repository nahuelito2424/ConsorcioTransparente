import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useAuth } from "./useAuth";
import { Button } from "../components/Button";
import type { UserProfile } from "../types";

/**
 * Alta de inquilino nuevo — misma lógica que RegisterViewModel/FirebaseAuthRepository
 * en Android (register(fullName, email, password, buildingCode)): el rol siempre nace
 * INQUILINO (subir a Administrador/Encargado es una acción de otro Administrador, no
 * algo que uno se auto-asigne acá) y el "código de edificio" es hoy directamente el id
 * del edificio, que el Administrador/Encargado comparte a mano. Sin código, el perfil
 * queda sin edificio (mismo mensaje que RequireRole.tsx ya maneja) hasta que alguien
 * se lo asigne.
 */
export function RegisterPage() {
  const { user, loading: authLoading } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [buildingCode, setBuildingCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length === 0 || email.trim().length === 0 || password.length < 6) {
      setError("Completá tu nombre, correo y una contraseña de al menos 6 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      const code = buildingCode.trim();
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const uid = result.user.uid;

      const profile: UserProfile = {
        uid,
        fullName: fullName.trim(),
        email: email.trim(),
        role: "INQUILINO",
        buildingId: code,
        unitId: "",
        rentAmount: 0,
        expensesAmount: 0,
      };
      await setDoc(doc(db, "users", uid), profile);

      // No se puede validar el código ANTES de crear el perfil: firestore.rules sólo
      // deja leer buildings/{id} a quien ya pertenece a ese edificio — recién acá, con
      // buildingId ya puesto, se puede confirmar que existe (mismo orden que Android).
      if (code.length > 0) {
        const buildingSnap = await getDoc(doc(db, "buildings", code));
        if (!buildingSnap.exists()) {
          await updateDoc(doc(db, "users", uid), { buildingId: "" });
          throw new Error("No encontramos un edificio con ese código. Verificalo con tu Administrador o Encargado.");
        }
      }

      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm bg-white border border-border rounded-2xl shadow-bento p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-tag-green-bg text-tag-green-fg flex items-center justify-center mx-auto mb-4 font-bold text-xl">
            ✓
          </div>
          <h1 className="font-serif text-xl font-bold text-text-primary mb-2">Cuenta creada</h1>
          <p className="text-sm text-text-secondary mb-6">
            Ya podés ingresar con tu correo y contraseña. Si tu edificio todavía no te asignó una
            unidad, vas a ver un aviso hasta que lo haga el Administrador o Encargado.
          </p>
          <Link to="/login">
            <Button className="w-full">Ir a iniciar sesión</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-border rounded-2xl shadow-bento p-8"
      >
        <div className="flex justify-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-navy flex items-center justify-center text-white font-serif font-bold text-lg">
            CT
          </div>
        </div>
        <h1 className="font-serif text-xl font-bold text-center text-text-primary mb-1">Creá tu cuenta</h1>
        <p className="text-center text-sm text-text-secondary mb-6">
          Para inquilinos nuevos de un edificio ya dado de alta
        </p>

        <label htmlFor="reg-name" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Nombre completo
        </label>
        <input
          id="reg-name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
          required
        />

        <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Correo electrónico
        </label>
        <input
          id="reg-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
          required
        />

        <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Contraseña
        </label>
        <input
          id="reg-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
          required
          minLength={6}
        />

        <label htmlFor="reg-building" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Código de edificio <span className="normal-case font-normal">(te lo da el Encargado/Administrador)</span>
        </label>
        <input
          id="reg-building"
          value={buildingCode}
          onChange={(e) => setBuildingCode(e.target.value)}
          placeholder="Opcional si todavía no lo tenés"
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
        />

        {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Creando cuenta…" : "Crear cuenta"}
        </Button>

        <p className="text-center text-sm text-text-secondary mt-5">
          ¿Ya tenés cuenta?{" "}
          <Link to="/login" className="text-navy font-semibold hover:underline">
            Iniciar sesión
          </Link>
        </p>
      </form>
    </div>
  );
}
