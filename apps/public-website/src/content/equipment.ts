import { equipmentImages } from './assets';

/**
 * Families of equipment, in the order of the page. Brands and models are left out until the club announces them:
 * add them to "text" then.
 */
export const equipment = [
  { name: 'Haltères', text: 'Une charge dans chaque main, une amplitude complète.', purpose: 'Équilibrer les deux côtés du corps et progresser par petits paliers.', image: equipmentImages.dumbbells, upright: true },
  { name: 'Barres et disques', text: 'Squat, développé, soulevé de terre, tirages : la base des grands mouvements.', purpose: 'Développer sa force en ajoutant de la charge, séance après séance.', image: equipmentImages.barbells, upright: false },
  { name: 'Bancs', text: 'Plats ou inclinés, ils donnent un appui stable aux mouvements libres.', purpose: 'Travailler la poitrine, les épaules et les bras en changeant d’angle.', image: equipmentImages.benches, upright: false },
  { name: 'Machines guidées', text: 'La trajectoire est tracée, l’attention reste sur le muscle.', purpose: 'Apprendre un mouvement, ou finir une séance lourde.', image: equipmentImages.machines, upright: true },
  { name: 'Équipements cardio', text: 'Courir, pédaler, ramer : l’effort se règle à la minute près.', purpose: 'Gagner en endurance, s’échauffer ou récupérer.', image: equipmentImages.cardio, upright: false },
  { name: 'Matériel fonctionnel', text: 'Kettlebells, sangles, cordes : des outils simples pour des mouvements complets.', purpose: 'Relier force, équilibre et coordination.', image: equipmentImages.functional, upright: true },
];
