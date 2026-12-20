// Coarse avatar appearance overrides for Vanderbilt professors, keyed by RateMyProfessors ID.
// Derived from public Vanderbilt department directory pages used as private reference only (no photos stored).
// Indices correspond to src/player/character.ts palettes and option lists.

export interface ProfessorLookOverride {
  readonly female?: boolean;
  readonly skin?: number;
  readonly hairStyle?: number;
  readonly hair?: number;
  readonly glasses?: number;
  readonly top?: number;
  readonly cloth?: number;
}

/** Pilot batch: 8 Mathematics and 3 Chemistry faculty at Stevenson Center. */
export const PROFESSOR_LOOKS: Readonly<Record<number, ProfessorLookOverride>> = {
  // Mathematics (Stevenson Center for Mathematics)
  2838696: { female: false, skin: 1, hairStyle: 6, hair: 0, glasses: 2, top: 1, cloth: 9 }, // Sean McAfee
  2518113: { female: true, skin: 0, hairStyle: 1, hair: 2, glasses: 0, top: 1, cloth: 5 }, // Alice Mark
  352257: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 1, top: 2, cloth: 3 }, // Gieri Simonett
  2842672: { female: false, skin: 1, hairStyle: 1, hair: 0, glasses: 0, top: 1, cloth: 1 }, // Jacob Haley
  95983: { female: false, skin: 2, hairStyle: 4, hair: 1, glasses: 0, top: 2, cloth: 2 }, // Akram Aldroubi
  2845929: { female: true, skin: 1, hairStyle: 3, hair: 5, glasses: 0 }, // Taylor Rhoads
  1755842: { female: false, skin: 2, hairStyle: 9, hair: 7, glasses: 0, top: 1, cloth: 4 }, // Rares Rasdeaconu
  130149: { female: false, skin: 0, hairStyle: 8, hair: 7, glasses: 1, top: 2, cloth: 4 }, // Doug Hardin

  // Chemistry (Stevenson Center Complex)
  512403: { female: true, skin: 1, hairStyle: 3, hair: 2, glasses: 0, top: 2, cloth: 10 }, // Tara Todd
  195569: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 2, top: 2, cloth: 9 }, // Adam List
  2051312: { female: true, skin: 0, hairStyle: 3, hair: 3, glasses: 0, top: 2, cloth: 1 }, // Alissa Hare
};
