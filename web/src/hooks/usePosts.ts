import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../firebase";
import type { Post, PostStatus } from "../types";

/**
 * buildings/{buildingId}/posts — equivalente web de FirebaseMuroRepository.kt
 * (Android, HU-05): sólo trae los APROBADO (toda publicación nace PENDIENTE y recién
 * se ve en el muro cuando el Administrador la aprueba — la moderación en sí no tiene
 * pantalla en la web todavía, sólo en Android). Usa el mismo índice compuesto
 * (status asc, createdAt desc) ya agregado a firestore.indexes.json.
 */
export function usePosts(buildingId: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(
      collection(db, "buildings", buildingId, "posts"),
      where("status", "==", "APROBADO"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setPosts(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<Post, "id" | "createdAt">),
              id: d.id,
              createdAt: data.createdAt?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudieron cargar los avisos. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  return {
    posts,
    loading,
    error,
    createPost: (title: string, body: string, authorUid: string, authorName: string, file: File | null) =>
      createPost(buildingId, title, body, authorUid, authorName, file),
  };
}

/** Mismo path de Storage que FirebaseMuroRepository.kt: posts/{buildingId}/{uuid}.jpg.
 * Standalone (no sólo dentro de usePosts()) porque PublishPost.tsx la usa tanto desde
 * MuroPage.tsx (Inquilino) como desde ModeracionMuroPage.tsx (Administrador) — ninguna
 * de las dos pantallas necesita suscribirse a los posts ya APROBADO que trae
 * usePosts() sólo para poder publicar uno nuevo. */
export async function createPost(
  buildingId: string,
  title: string,
  body: string,
  authorUid: string,
  authorName: string,
  file: File | null
) {
  let imageUrl = "";
  if (file) {
    const fileName = `posts/${buildingId}/${crypto.randomUUID()}.jpg`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, file);
    imageUrl = await getDownloadURL(storageRef);
  }

  const postRef = doc(collection(db, "buildings", buildingId, "posts"));
  await setDoc(postRef, {
    title,
    body,
    imageUrl,
    status: "PENDIENTE",
    authorUid,
    authorName,
    createdAt: serverTimestamp(),
  });
}

/** Todas las publicaciones del edificio, sin filtrar por status — para la cola de
 * moderación del Administrador (ModeracionMuroPage.tsx). A diferencia de
 * usePosts(), no necesita el índice compuesto status+createdAt porque no filtra. */
export function useAllPosts(buildingId: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(collection(db, "buildings", buildingId, "posts"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setPosts(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<Post, "id" | "createdAt">),
              id: d.id,
              createdAt: data.createdAt?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudieron cargar los avisos. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  return { posts, loading, error };
}

export async function setPostStatus(buildingId: string, postId: string, status: PostStatus) {
  await updateDoc(doc(db, "buildings", buildingId, "posts", postId), { status });
}

/** Las publicaciones propias del Inquilino, sin filtrar por status — para que pueda
 * ver "tu publicación está pendiente/aprobada/rechazada" y editar o borrar la suya
 * mientras siga PENDIENTE (ver firestore.rules). Sin orderBy para no necesitar un
 * índice compuesto nuevo, igual truco que useMyTickets. */
export function useMyPosts(buildingId: string, uid: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!buildingId || !uid) return;
    const q = query(collection(db, "buildings", buildingId, "posts"), where("authorUid", "==", uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<Post, "id" | "createdAt">),
          id: d.id,
          createdAt: data.createdAt?.toDate() ?? null,
        };
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      setPosts(list);
      setLoading(false);
    });
    return unsubscribe;
  }, [buildingId, uid]);

  return { posts, loading };
}

/** El propio autor edita su publicación mientras sigue PENDIENTE — firestore.rules
 * rechaza el intento si ya fue aprobada o rechazada. */
export async function updateOwnPost(buildingId: string, postId: string, title: string, body: string) {
  await updateDoc(doc(db, "buildings", buildingId, "posts", postId), { title, body });
}

export async function deleteOwnPost(buildingId: string, postId: string) {
  await deleteDoc(doc(db, "buildings", buildingId, "posts", postId));
}
