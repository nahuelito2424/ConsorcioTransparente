import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import type { VoteResponse, VoteTopic } from "../types";

/** buildings/{buildingId}/votes — equivalente web de FirebaseVoteRepository.kt (HU-02). */
export function useVotes(buildingId: string) {
  const [votes, setVotes] = useState<VoteTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(collection(db, "buildings", buildingId, "votes"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setVotes(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<VoteTopic, "id" | "closesAt" | "createdAt">),
              id: d.id,
              closesAt: data.closesAt?.toDate() ?? null,
              createdAt: data.createdAt?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudieron cargar las votaciones. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  return { votes, loading, error };
}

export function isVoteClosed(vote: VoteTopic): boolean {
  return vote.isClosed || (vote.closesAt !== null && vote.closesAt < new Date());
}

/** La propia respuesta a una votación puntual — doc id = uid, igual que Android. */
export async function getMyResponse(buildingId: string, voteId: string, uid: string): Promise<VoteResponse | null> {
  const snap = await getDoc(doc(db, "buildings", buildingId, "votes", voteId, "responses", uid));
  return snap.exists() ? (snap.data() as VoteResponse) : null;
}

/** Conteo por opción — sólo se pide una vez (ya votaste, o la votación cerró), no en vivo. */
export async function getResultCounts(buildingId: string, voteId: string, optionCount: number): Promise<number[]> {
  const counts = new Array(optionCount).fill(0);
  const snap = await getDocs(collection(db, "buildings", buildingId, "votes", voteId, "responses"));
  for (const d of snap.docs) {
    const idx = (d.data() as VoteResponse).optionIndex;
    if (idx >= 0 && idx < optionCount) counts[idx]++;
  }
  return counts;
}

// Mismo chequeo que FirebaseVoteRepository.submitVote (Android): firestore.rules no
// valida closesAt/isClosed en responses/{uid}.create, así que sin esto un voto podría
// quedar registrado después del cierre de una votación vinculante.
export async function submitVote(buildingId: string, vote: VoteTopic, uid: string, optionIndex: number) {
  if (isVoteClosed(vote)) throw new Error("Esta votación ya cerró.");
  await setDoc(doc(db, "buildings", buildingId, "votes", vote.id, "responses", uid), { uid, optionIndex });
}

/** Uids de quienes ya votaron — para el panel de seguimiento del Administrador
 * (VotacionesPage.tsx: "quién falta votar" cruzando esto con useBuildingResidents). */
export async function getResponseUids(buildingId: string, voteId: string): Promise<string[]> {
  const snap = await getDocs(collection(db, "buildings", buildingId, "votes", voteId, "responses"));
  return snap.docs.map((d) => d.id);
}

// Misma lógica que FirebaseVoteRepository.createVote (Android, CreateVoteActivity) —
// antes esta pantalla no existía en la web, sólo en Android.
export async function createVote(
  buildingId: string,
  title: string,
  description: string,
  options: string[],
  closesAt: Date | null,
  createdByUid: string
) {
  if (options.filter((o) => o.trim().length > 0).length < 2) {
    throw new Error("Una votación necesita al menos 2 opciones.");
  }
  const ref = doc(collection(db, "buildings", buildingId, "votes"));
  await setDoc(ref, {
    title,
    description,
    options: options.filter((o) => o.trim().length > 0),
    closesAt,
    isClosed: false,
    createdByUid,
    createdAt: serverTimestamp(),
  });
}

/** Editar tema/descripción/opciones/fecha de cierre de una votación ya creada —
 * antes no se podía tocar una votación una vez creada en ningún cliente. No permite
 * editar `isClosed` acá (eso lo decide el propio cierre automático por `closesAt`). */
export async function updateVote(
  buildingId: string,
  voteId: string,
  title: string,
  description: string,
  options: string[],
  closesAt: Date | null
) {
  const cleanOptions = options.filter((o) => o.trim().length > 0);
  if (cleanOptions.length < 2) {
    throw new Error("Una votación necesita al menos 2 opciones.");
  }
  await updateDoc(doc(db, "buildings", buildingId, "votes", voteId), {
    title,
    description,
    options: cleanOptions,
    closesAt,
  });
}

export async function deleteVote(buildingId: string, voteId: string) {
  await deleteDoc(doc(db, "buildings", buildingId, "votes", voteId));
}
