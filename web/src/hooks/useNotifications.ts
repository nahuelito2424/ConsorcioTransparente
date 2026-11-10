import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAllPosts } from "./usePosts";
import { useAllTickets } from "./useTickets";

export type NotificationCategory = "muro" | "tickets";

/**
 * Campanita + contador por categoría del menú del Administrador — cuenta items
 * "nuevos" (creados después de la última vez que el Administrador visitó esa
 * sección) en las dos colas de trabajo que tienen de verdad un estado "pendiente de
 * revisar": Muro (publicaciones PENDIENTE) y Tickets (reclamos recién reportados).
 * No usa el perfil de useAuth.ts (ese es una lectura única al loguearse, no en vivo)
 * — escucha users/{uid} por su cuenta para que marcar como visto actualice el
 * contador al instante, sin recargar la página.
 */
export function useNotifications(buildingId: string, uid: string) {
  const { posts } = useAllPosts(buildingId);
  const { tickets } = useAllTickets(buildingId);
  const [muroSeenAt, setMuroSeenAt] = useState<Date | null>(null);
  const [ticketsSeenAt, setTicketsSeenAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!uid) return;
    const unsubscribe = onSnapshot(doc(db, "users", uid), (snap) => {
      const data = snap.data();
      const seen = data?.notificationsSeenAt as { muro?: { toDate(): Date }; tickets?: { toDate(): Date } } | undefined;
      setMuroSeenAt(seen?.muro?.toDate() ?? null);
      setTicketsSeenAt(seen?.tickets?.toDate() ?? null);
    });
    return unsubscribe;
  }, [uid]);

  const muroCount = posts.filter(
    (p) => p.status === "PENDIENTE" && p.createdAt && (!muroSeenAt || p.createdAt > muroSeenAt)
  ).length;

  const ticketsCount = tickets.filter(
    (t) => t.status === "REPORTADO" && t.createdAt && (!ticketsSeenAt || t.createdAt > ticketsSeenAt)
  ).length;

  return { muroCount, ticketsCount, total: muroCount + ticketsCount };
}

/** Standalone para que cada pantalla (ModeracionMuroPage, TicketsAdminPage) marque su
 * categoría como vista al entrar, sin tener que suscribirse de nuevo a todos los
 * posts/tickets sólo para eso. */
export async function markNotificationSeen(uid: string, category: NotificationCategory) {
  await updateDoc(doc(db, "users", uid), { [`notificationsSeenAt.${category}`]: serverTimestamp() });
}
