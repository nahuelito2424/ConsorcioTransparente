import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAllPosts } from "./usePosts";
import { useAllTickets } from "./useTickets";
import { useResidentProfiles } from "./useResidentProfiles";
import { isBirthdayToday } from "../lib/birthdays";

export type NotificationCategory = "muro" | "tickets" | "cumpleanos";

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * Campanita + contador por categoría del menú — "muro" y "tickets" son del
 * Administrador (colas de trabajo: publicaciones PENDIENTE, reclamos recién
 * reportados); "cumpleanos" es para los dos roles (cuántos vecinos cumplen años
 * hoy). No usa el perfil de useAuth.ts (ese es una lectura única al loguearse, no
 * en vivo) — escucha users/{uid} por su cuenta para que marcar como visto
 * actualice el contador al instante, sin recargar la página.
 */
export function useNotifications(buildingId: string, uid: string) {
  const { posts } = useAllPosts(buildingId);
  const { tickets } = useAllTickets(buildingId);
  const { profiles } = useResidentProfiles(buildingId);
  const [muroSeenAt, setMuroSeenAt] = useState<Date | null>(null);
  const [ticketsSeenAt, setTicketsSeenAt] = useState<Date | null>(null);
  const [cumpleanosSeenAt, setCumpleanosSeenAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!uid) return;
    const unsubscribe = onSnapshot(doc(db, "users", uid), (snap) => {
      const data = snap.data();
      const seen = data?.notificationsSeenAt as
        | { muro?: { toDate(): Date }; tickets?: { toDate(): Date }; cumpleanos?: { toDate(): Date } }
        | undefined;
      setMuroSeenAt(seen?.muro?.toDate() ?? null);
      setTicketsSeenAt(seen?.tickets?.toDate() ?? null);
      setCumpleanosSeenAt(seen?.cumpleanos?.toDate() ?? null);
    });
    return unsubscribe;
  }, [uid]);

  const muroCount = posts.filter(
    (p) => p.status === "PENDIENTE" && p.createdAt && (!muroSeenAt || p.createdAt > muroSeenAt)
  ).length;

  const ticketsCount = tickets.filter(
    (t) => t.status === "REPORTADO" && t.createdAt && (!ticketsSeenAt || t.createdAt > ticketsSeenAt)
  ).length;

  // A diferencia de muro/tickets (createdAt vs. "última vez que vi"), un
  // cumpleaños se repite todos los años — lo que importa es si YA vi el de hoy,
  // no si el documento es "nuevo".
  const today = new Date();
  const cumpleanosCount = cumpleanosSeenAt && isSameDay(cumpleanosSeenAt, today)
    ? 0
    : profiles.filter((p) => p.birthDate && isBirthdayToday(p.birthDate, today)).length;

  // Sin "total" acá a propósito: "muro"/"tickets" sólo le importan al
  // Administrador (son sus colas de trabajo) — sumarlos en la campanita de un
  // Inquilino le mostraría un número que no puede, ni necesita, resolver. Cada
  // pantalla (Layout.tsx) decide qué categorías le suma a SU campanita según el rol.
  return { muroCount, ticketsCount, cumpleanosCount };
}

/** Standalone para que cada pantalla (ModeracionMuroPage, TicketsAdminPage,
 * CumpleanosPage) marque su categoría como vista al entrar, sin tener que
 * suscribirse de nuevo a todos los posts/tickets/perfiles sólo para eso. */
export async function markNotificationSeen(uid: string, category: NotificationCategory) {
  await updateDoc(doc(db, "users", uid), { [`notificationsSeenAt.${category}`]: serverTimestamp() });
}
