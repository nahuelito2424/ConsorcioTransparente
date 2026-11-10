import type { ResidentProfile } from "../types";

/**
 * Cuántos días faltan hasta el próximo cumpleaños de `birthDate`, tomando `today`
 * como "ahora" (0 = es hoy). Ignora el año de nacimiento — un cumpleaños es
 * siempre el mismo día/mes, recurrente. Función pura para poder testearla sin
 * Firestore (ver birthdays.test.ts).
 */
export function daysUntilNextBirthday(birthDate: Date, today: Date = new Date()): number {
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let next = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
  if (next < todayMidnight) {
    next = new Date(today.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
  }
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((next.getTime() - todayMidnight.getTime()) / msPerDay);
}

export function isBirthdayToday(birthDate: Date, today: Date = new Date()): boolean {
  return birthDate.getMonth() === today.getMonth() && birthDate.getDate() === today.getDate();
}

export interface UpcomingBirthday {
  profile: ResidentProfile & { birthDate: Date };
  daysUntil: number;
}

/** Perfiles con fecha de nacimiento cargada, ordenados por el próximo cumpleaños
 * más cercano (hoy primero). Filtra los que no tienen birthDate. */
export function sortByUpcomingBirthday(profiles: ResidentProfile[], today: Date = new Date()): UpcomingBirthday[] {
  return profiles
    .filter((p): p is ResidentProfile & { birthDate: Date } => p.birthDate !== null)
    .map((profile) => ({ profile, daysUntil: daysUntilNextBirthday(profile.birthDate, today) }))
    .sort((a, b) => a.daysUntil - b.daysUntil);
}
