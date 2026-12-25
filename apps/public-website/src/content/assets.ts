/**
 * Every picture of the V0, by role. To replace one with a photograph of the club:
 *   1. put the file in scripts/sources/ and point its entry of scripts/photos.json to it ("file", without "pexels");
 *   2. run `npm run images`.
 * The label under a picture follows "kind" in photos.json; a photograph of the finished club has the kind "club" and
 * carries no label. Activities and gallery pictures can also be changed from the dashboard, without touching the code.
 */
export const heroImage = { src: '/images/hero', portrait: '/images/hero-portrait' };

export const clubStoryImage = {
  origin: { src: '/images/club-origine', alt: 'Des membres s’entraînent sur les machines du club de Cité El Khadhra' },
  premium: { src: '/images/projet-facade', alt: 'Façade sombre du projet de La Marsa, avec son enseigne éclairée' },
};

export const equipmentImages = {
  dumbbells: { src: '/images/materiel-halteres', alt: 'Haltères ronds rangés dans la pénombre' },
  barbells: { src: '/images/materiel-barres', alt: 'Deux mains saisissent une barre chargée posée au sol' },
  benches: { src: '/images/materiel-bancs', alt: 'Développé couché sur un banc plat, barre en main' },
  machines: { src: '/images/materiel-machines', alt: 'Tirage vertical sur une machine à poulie' },
  cardio: { src: '/images/materiel-cardio', alt: 'Vélos à air alignés dans une salle sombre' },
  functional: { src: '/images/materiel-fonctionnel', alt: 'Kettlebells noires vues de près' },
};

/** Default pictures of the gallery and of the activities, set in the database by V5__premium_v0_content.sql. The dashboard has the last word. */
export const facilitiesImages = {
  floor: '/images/projet-plateau',
  reception: '/images/projet-accueil',
  lockers: '/images/projet-vestiaires',
  washrooms: '/images/projet-sanitaires',
};
export const activityImages = {
  musculation: '/images/musculation',
  cardio: '/images/cardio',
  circuit: '/images/circuit',
  trx: '/images/trx',
  cardioMix: '/images/cardio-mix',
  caf: '/images/caf',
  abdos: '/images/abdos',
  stretching: '/images/stretching',
};

export const goalImages = {
  MUSCLE_GAIN: '/images/objectif-muscle',
  STRENGTH: '/images/objectif-force',
  WEIGHT_LOSS: '/images/objectif-poids',
  ENDURANCE: '/images/objectif-endurance',
  FITNESS: '/images/objectif-forme',
  WELLBEING: '/images/objectif-mobilite',
};

export const firstVisitImage = { src: '/images/premiere-fois', alt: 'Une sportive lace ses chaussures avant sa séance' };
export const closingImage = { src: '/images/final', alt: 'Deux sportives, bras croisés, dans une salle de sport' };

/** Films shot at Cité El Khadhra: /videos/<name>.mp4 and its still, /videos/<name>.webp. */
export const communityImages = ['coaching', 'force', 'cardio'] as const;

export const journalImages = {
  '2026-11-27': '/images/journal-2026-11-27',
  '2026-11-26': '/images/journal-2026-11-26',
  '2026-11-25': '/images/journal-2026-11-25',
  '2026-11-20': '/images/journal-2026-11-20',
};
