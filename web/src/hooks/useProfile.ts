import { doc, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../firebase";

interface UpdateProfileParams {
  uid: string;
  buildingId: string;
  fullName: string;
  phone: string;
  birthDate: Date | null;
  floor: string;
  letter: string;
  photo: File | null;
  currentPhotoUrl: string;
}

/**
 * "Mi perfil": guarda en users/{uid} (fuente de verdad, incluye campos privados) y
 * en buildings/{buildingId}/residentProfiles/{uid} (copia pública sin datos
 * financieros — ver firestore.rules y ResidentProfile en types.ts) a la vez, para
 * que la sección Cumpleaños tenga siempre una copia actualizada. Si buildingId
 * está vacío (usuario recién registrado, sin edificio asignado todavía) sólo
 * escribe users/{uid} — residentProfiles no tiene sentido sin edificio.
 */
export async function updateMyProfile(params: UpdateProfileParams) {
  let photoUrl = params.currentPhotoUrl;
  if (params.photo) {
    const fileName = `profile_photos/${params.uid}/${crypto.randomUUID()}.jpg`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, params.photo);
    photoUrl = await getDownloadURL(storageRef);
  }

  await updateDoc(doc(db, "users", params.uid), {
    fullName: params.fullName,
    phone: params.phone,
    birthDate: params.birthDate,
    floor: params.floor,
    letter: params.letter,
    photoUrl,
  });

  if (params.buildingId) {
    await setDoc(doc(db, "buildings", params.buildingId, "residentProfiles", params.uid), {
      uid: params.uid,
      fullName: params.fullName,
      photoUrl,
      birthDate: params.birthDate,
    });
  }

  return photoUrl;
}
