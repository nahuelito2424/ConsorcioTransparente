import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useAuth } from "./useAuth";
import { Button } from "../components/Button";
import type { UserProfile } from "../types";
import { LEGAL_VERSION } from "../pages/LegalPage";

/**
 * Alta de inquilino nuevo — misma lógica que RegisterViewModel/FirebaseAuthRepository
 * en Android (register(fullName, email, password, buildingCode)): el rol siempre nace
 * INQUILINO (subir a Administrador es una acción de otro Administrador, no algo que
 * uno se auto-asigne acá) y el "código de edificio" es hoy directamente el id del
 * edificio, que el Administrador comparte a mano. Sin código, el perfil queda sin
 * edificio (mismo mensaje que RequireRole.tsx ya maneja) hasta que alguien se lo asigne.
 */
export function RegisterPage() {
  const { user, loading: authLoading } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [buildingCode, setBuildingCode] = useState("");
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  // Desde que arranca el alta hasta que se muestra el resultado, la pantalla no tiene
  // que redirigir: createUserWithEmailAndPassword ya deja la sesión iniciada, y el
  // <Navigate> de abajo se comía el error del código de edificio y la pantalla
  // "Cuenta creada" (defecto DEF-01 de los casos de prueba).
  const [registering, setRegistering] = useState(false);
  // La cuenta se creó pero el código no corresponde a ningún edificio: no es un error
  // del formulario (reintentar con el mismo correo fallaría, la cuenta ya existe).
  const [noBuilding, setNoBuilding] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length === 0 || email.trim().length === 0 || password.length < 6) {
      setError("Completá tu nombre, correo y una contraseña de al menos 6 caracteres.");
      return;
    }
    // Ley 25.326, art. 6: hay que informar al titular antes de recolectar sus datos;
    // la aceptación queda registrada con su versión y fecha en el perfil.
    if (!acceptedLegal) {
      setError("Para crear la cuenta tenés que aceptar los términos y condiciones y la política de privacidad.");
      return;
    }

    setSubmitting(true);
    setRegistering(true);
    let accountCreated = false;
    try {
      const code = buildingCode.trim();
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const uid = result.user.uid;
      accountCreated = true;

      const profile: UserProfile & { acceptedLegalVersion: string; acceptedLegalAt: Date } = {
        uid,
        fullName: fullName.trim(),
        email: email.trim(),
        role: "INQUILINO",
        buildingId: code,
        unitId: "",
        expensesAmount: 0,
        acceptedLegalVersion: LEGAL_VERSION,
        acceptedLegalAt: new Date(),
      };
      await setDoc(doc(db, "users", uid), profile);

      // No se puede validar el código ANTES de crear el perfil: firestore.rules sólo
      // deja leer buildings/{id} a quien ya pertenece a ese edificio — recién acá, con
      // buildingId ya puesto, se puede confirmar que existe (mismo orden que Android).
      if (code.length > 0) {
        const buildingSnap = await getDoc(doc(db, "buildings", code));
        if (!buildingSnap.exists()) {
          await updateDoc(doc(db, "users", uid), { buildingId: "" });
          setNoBuilding(true);
          return;
        }
      }

      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
      // Si falló antes de crear la cuenta (por ejemplo, correo ya registrado), el
      // formulario vuelve a su comportamiento normal.
      if (!accountCreated) setRegistering(false);
    } finally {
      setSubmitting(false);
    }
  }

  if (!authLoading && user && !registering) {
    return <Navigate to="/" replace />;
  }

  // Normalmente la sesión ya quedó iniciada al crear la cuenta; si no (useAuth la
  // cierra cuando lee el perfil antes de que exista), se manda a iniciar sesión.
  const continueButton = user ? (
    <Link to="/">
      <Button className="w-full">Entrar</Button>
    </Link>
  ) : (
    <Link to="/login">
      <Button className="w-full">Ir a iniciar sesión</Button>
    </Link>
  );

  if (noBuilding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm bg-white border border-border rounded-2xl shadow-bento p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-tag-yellow-bg text-tag-yellow-fg flex items-center justify-center mx-auto mb-4 font-bold text-xl">
            !
          </div>
          <h1 className="font-serif text-xl font-bold text-text-primary mb-2">Cuenta creada, sin edificio</h1>
          <p className="text-sm text-text-secondary mb-6">
            Tu cuenta se creó, pero no encontramos un edificio con ese código. Pedile el código
            correcto a tu Administrador para que te asigne.
          </p>
          {continueButton}
        </div>
      </div>
    );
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
            Ya podés usar la app. Si tu edificio todavía no te asignó una unidad, vas a ver un
            aviso hasta que lo haga el Administrador.
          </p>
          {continueButton}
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
          <Link to="/">
            <img src="/logo.png" alt="Consorcio Transparente" className="w-16 h-16 rounded-2xl shadow-bento object-cover" />
          </Link>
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
          Código de edificio <span className="normal-case font-normal">(te lo da el Administrador)</span>
        </label>
        <input
          id="reg-building"
          value={buildingCode}
          onChange={(e) => setBuildingCode(e.target.value)}
          placeholder="Opcional si todavía no lo tenés"
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20 transition-colors"
        />

        <label className="flex items-start gap-2 text-sm text-text-secondary mb-4 cursor-pointer">
          <input
            type="checkbox"
            checked={acceptedLegal}
            onChange={(e) => setAcceptedLegal(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-navy shrink-0"
          />
          <span>
            Leí y acepto los{" "}
            <Link to="/terminos" target="_blank" className="text-navy font-semibold underline">
              términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link to="/privacidad" target="_blank" className="text-navy font-semibold underline">
              política de privacidad
            </Link>
            .
          </span>
        </label>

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
