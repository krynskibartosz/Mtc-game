import { GardenSlot, TaskDefinition, ZoneId } from '../core/types';

export interface ZoneDefinition {
  id: ZoneId;
  name: string;
  subtitle: string;
  cameraCenter: { x: number; y: number };
  unlockTaskId: string | null;
}

export const ZONES: ZoneDefinition[] = [
  {
    id: 'jardin_retrouve',
    name: 'Le jardin retrouvé',
    subtitle: 'Zone 1 · Entrée, allée et prairie fleurie',
    cameraCenter: { x: 760, y: 620 },
    unlockTaskId: null,
  },
  {
    id: 'coin_sauvage',
    name: 'Le coin sauvage',
    subtitle: 'Zone 2 · Orties, feuilles mortes, nichoir et noisetier',
    cameraCenter: { x: 430, y: 290 },
    unlockTaskId: 'J05',
  },
  {
    id: 'petit_rucher',
    name: 'Le petit rucher',
    subtitle: 'Zone 3 · Abri apicole, floraisons et première colonie',
    cameraCenter: { x: 1170, y: 310 },
    unlockTaskId: 'S05',
  },
];

export const GARDEN_SLOTS: GardenSlot[] = [
  // === Zone 1: Le jardin retrouvé (lower-center & left path) ===
  {
    id: 'slot_passage',
    zoneId: 'jardin_retrouve',
    name: 'Le petit passage',
    x: 410,
    y: 710,
    depth: 25,
    hitRadius: 68,
    taskId: 'J01',
  },
  {
    id: 'slot_allee',
    zoneId: 'jardin_retrouve',
    name: 'L’allée centrale',
    x: 680,
    y: 545,
    depth: 18,
    hitRadius: 85,
    taskId: 'J02',
    variants: [
      { id: 'allee_pierre', name: 'Pierres chaudes', shortDesc: 'Dalles calcaires claires', palette: ['#E8D8B5', '#C7B08A', '#87BA48'] },
      { id: 'allee_bois', name: 'Pas japonais en bois', shortDesc: 'Rondins de chêne brut', palette: ['#A56B35', '#7C4D22', '#87BA48'] },
      { id: 'allee_gravier', name: 'Gravier doré', shortDesc: 'Sable clair et galets', palette: ['#F3E2B8', '#D1B378', '#6FA34B'] },
    ],
  },
  {
    id: 'slot_prairie',
    zoneId: 'jardin_retrouve',
    name: 'La prairie fleurie',
    x: 840,
    y: 715,
    depth: 28,
    hitRadius: 90,
    taskId: 'J03',
    variants: [
      { id: 'prairie_pierre', name: 'Bordure en pierres sèches', shortDesc: 'Muret bas naturel', palette: ['#C2B59B', '#8E836D', '#ED765C'] },
      { id: 'prairie_plessis', name: 'Plessis de noisetier', shortDesc: 'Branches tressées', palette: ['#A56B35', '#7B4E24', '#F4BB42'] },
      { id: 'prairie_douce', name: 'Bordure herbeuse libre', shortDesc: 'Transition douce sans muret', palette: ['#87BA48', '#246A43', '#C872D8'] },
    ],
  },
  {
    id: 'slot_haie',
    zoneId: 'jardin_retrouve',
    name: 'La haie champêtre',
    x: 1120,
    y: 620,
    depth: 26,
    hitRadius: 82,
    taskId: 'J04',
  },
  {
    id: 'slot_banc',
    zoneId: 'jardin_retrouve',
    name: 'Le banc d’observation',
    x: 610,
    y: 660,
    depth: 32,
    hitRadius: 68,
    taskId: 'J05',
    variants: [
      { id: 'banc_chene', name: 'Chêne naturel', shortDesc: 'Bois blond patiné', palette: ['#C68B4B', '#8E5A28', '#FFF1D0'] },
      { id: 'banc_vert', name: 'Vert jardin', shortDesc: 'Bois peint sauge et crème', palette: ['#4A8A68', '#246A43', '#FFF1D0'] },
      { id: 'banc_pierre', name: 'Banc pierre & coussin', shortDesc: 'Assise minérale chaleureuse', palette: ['#D4C8B4', '#ED765C', '#9E907C'] },
    ],
  },

  // === Zone 2: Le coin sauvage (upper-left clearing) ===
  {
    id: 'slot_orties',
    zoneId: 'coin_sauvage',
    name: 'Le coin d’orties',
    x: 310,
    y: 350,
    depth: 22,
    hitRadius: 72,
    taskId: 'S01',
  },
  {
    id: 'slot_refuge_feuilles',
    zoneId: 'coin_sauvage',
    name: 'Refuge de feuilles et bois',
    x: 470,
    y: 410,
    depth: 24,
    hitRadius: 68,
    taskId: 'S02',
  },
  {
    id: 'slot_tiges',
    zoneId: 'coin_sauvage',
    name: 'Refuge de tiges creuses',
    x: 575,
    y: 280,
    depth: 23,
    hitRadius: 64,
    taskId: 'S03',
  },
  {
    id: 'slot_nichoir',
    zoneId: 'coin_sauvage',
    name: 'Le nichoir',
    x: 245,
    y: 205,
    depth: 36,
    hitRadius: 66,
    taskId: 'S04',
    variants: [
      { id: 'nichoir_brut', name: 'Bois brut naturel', shortDesc: 'Mélèze non traité', palette: ['#B98047', '#7F5226', '#4E341B'] },
      { id: 'nichoir_bleu', name: 'Toit bleu rivière', shortDesc: 'Peinture douce à l’eau', palette: ['#5CAEB4', '#387A80', '#DFB684'] },
      { id: 'nichoir_ardoise', name: 'Chapeau d’ardoise', shortDesc: 'Toit sombre et lierre', palette: ['#54616C', '#87BA48', '#B67B42'] },
    ],
  },
  {
    id: 'slot_noisetier',
    zoneId: 'coin_sauvage',
    name: 'Le noisetier commun',
    x: 745,
    y: 255,
    depth: 34,
    hitRadius: 78,
    taskId: 'S05',
  },

  // === Zone 3: Le petit rucher (upper-right clearing) ===
  {
    id: 'slot_abri_apicole',
    zoneId: 'petit_rucher',
    name: 'L’abri apicole',
    x: 1090,
    y: 205,
    depth: 24,
    hitRadius: 84,
    taskId: 'A01',
    variants: [
      { id: 'abri_pin', name: 'Charpente en pin', shortDesc: 'Bois doré et bardeaux', palette: ['#C88A46', '#8A5724', '#FFF1D0'] },
      { id: 'abri_tuile', name: 'Toit de terre cuite', shortDesc: 'Tuiles chaudes corail', palette: ['#ED765C', '#B64C35', '#D6A468'] },
      { id: 'abri_vegetal', name: 'Toit végétalisé', shortDesc: 'Sedums et mousse douce', palette: ['#87BA48', '#246A43', '#A56B35'] },
    ],
  },
  {
    id: 'slot_floraisons',
    zoneId: 'petit_rucher',
    name: 'Les floraisons mellifères',
    x: 1020,
    y: 410,
    depth: 26,
    hitRadius: 82,
    taskId: 'A02',
  },
  {
    id: 'slot_ruche_1',
    zoneId: 'petit_rucher',
    name: 'La première ruche',
    x: 1200,
    y: 320,
    depth: 32,
    hitRadius: 72,
    taskId: 'A03',
    variants: [
      { id: 'ruche_miel', name: 'Bois miel naturel', shortDesc: 'Cire d’abeille dorée', palette: ['#F4BB42', '#A56B35', '#6B421F'] },
      { id: 'ruche_lagon', name: 'Bleu fleur', shortDesc: 'Peinture minérale douce', palette: ['#5CAEB4', '#387A80', '#FFF1D0'] },
      { id: 'ruche_ocre', name: 'Ocre soleil', shortDesc: 'Rouge terre et rayons', palette: ['#ED765C', '#BA4F38', '#F4BB42'] },
    ],
  },
  {
    id: 'slot_observation_ruche',
    zoneId: 'petit_rucher',
    name: 'Poste d’observation du rucher',
    x: 1125,
    y: 350,
    depth: 33,
    hitRadius: 56,
    taskId: 'A04',
  },
  {
    id: 'slot_recolte',
    zoneId: 'petit_rucher',
    name: 'Table de récolte',
    x: 1320,
    y: 415,
    depth: 35,
    hitRadius: 68,
    taskId: 'A05',
  },
  // Visible future second hive pad (explicitly marked as future/inactive per spec Section 13)
  {
    id: 'slot_ruche_future',
    zoneId: 'petit_rucher',
    name: 'Emplacement de future ruche',
    x: 1330,
    y: 290,
    depth: 30,
    hitRadius: 56,
    taskId: null,
    futureOnly: true,
    futureLabel: 'Emplacement réservé pour un futur chapitre (inactif dans cette version).',
  },
];

/**
 * Exactly 15 tasks across 3 zones totaling 6 + 6 + 8 = 20 stars.
 */
export const TASKS: TaskDefinition[] = [
  // Zone 1: Le jardin retrouvé (6 stars)
  {
    id: 'J01',
    zoneId: 'jardin_retrouve',
    slotId: 'slot_passage',
    title: 'Rouvrir le petit passage',
    shortSummary: 'Dégage l’entrée du jardin sans écraser les fleurs spontanées.',
    starCost: 1,
    prerequisites: [],
    unlocksSpeciesIds: ['paquerette'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Voilà un passage accueillant ! Regarde au bord de l’herbe : les pâquerettes ont déjà repris place.' },
      { speaker: 'lina', text: 'Touche les espèces qui apparaissent au jardin pour ouvrir leur carte dans ton Biodex.' },
    ],
  },
  {
    id: 'J02',
    zoneId: 'jardin_retrouve',
    slotId: 'slot_allee',
    title: 'Réparer l’allée',
    shortSummary: 'Restaure le chemin central et choisis son style.',
    starCost: 1,
    prerequisites: ['J01'],
    unlocksSpeciesIds: [],
    dialogueAfter: [
      { speaker: 'lina', text: 'Cette allée mérite une seconde vie. Les pâquerettes, elles, ont déjà trouvé leur place.' },
    ],
  },
  {
    id: 'J03',
    zoneId: 'jardin_retrouve',
    slotId: 'slot_prairie',
    title: 'Installer la prairie fleurie',
    shortSummary: 'Sème trèfle et fleurs locales avec une bordure au choix.',
    starCost: 2,
    prerequisites: ['J02'],
    unlocksSpeciesIds: ['trefle_pres', 'coccinelle'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Le trèfle des prés s’épanouit déjà, et une coccinelle à sept points inspecte les tiges !' },
    ],
  },
  {
    id: 'J04',
    zoneId: 'jardin_retrouve',
    slotId: 'slot_haie',
    title: 'Compléter la haie',
    shortSummary: 'Offre un perchoir et un abri varié aux oiseaux du jardin.',
    starCost: 1,
    prerequisites: ['J02'],
    unlocksSpeciesIds: ['rougegorge'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Chut… un rougegorge familier vient tout juste de se poser sur la haie !' },
    ],
  },
  {
    id: 'J05',
    zoneId: 'jardin_retrouve',
    slotId: 'slot_banc',
    title: 'Installer le banc d’observation',
    shortSummary: 'Place un banc paisible et ouvre l’accès vers le coin sauvage.',
    starCost: 1,
    prerequisites: ['J03', 'J04'],
    unlocksSpeciesIds: [],
    opensZoneId: 'coin_sauvage',
    dialogueAfter: [
      { speaker: 'lina', text: 'Parfait pour observer sans déranger ! Le sentier vers le coin sauvage est maintenant ouvert.' },
    ],
  },

  // Zone 2: Le coin sauvage (6 stars)
  {
    id: 'S01',
    zoneId: 'coin_sauvage',
    slotId: 'slot_orties',
    title: 'Préserver le coin d’orties',
    shortSummary: 'Protège cet îlot spontané précieux pour les papillons.',
    starCost: 1,
    prerequisites: ['J05'],
    unlocksSpeciesIds: ['ortie', 'paon_du_jour'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Regarde les petites chenilles dans les orties. On va leur laisser ce coin tranquille.' },
    ],
  },
  {
    id: 'S02',
    zoneId: 'coin_sauvage',
    slotId: 'slot_refuge_feuilles',
    title: 'Créer un refuge de feuilles et de bois',
    shortSummary: 'Conserve feuilles mortes et branches pour abriter la petite faune.',
    starCost: 1,
    prerequisites: ['S01'],
    unlocksSpeciesIds: ['herisson'],
    unlocksObservation: { speciesId: 'paon_du_jour', observationId: 'paon_adulte' },
    dialogueAfter: [
      { speaker: 'lina', text: 'Les feuilles mortes ne sont jamais des déchets : un hérisson vient d’explorer le refuge, et un Paon-du-jour adulte vole près des orties !' },
    ],
  },
  {
    id: 'S03',
    zoneId: 'coin_sauvage',
    slotId: 'slot_tiges',
    title: 'Préparer un petit refuge de tiges',
    shortSummary: 'Assemble des tiges creuses pour les abeilles solitaires.',
    starCost: 1,
    prerequisites: ['S01'],
    unlocksSpeciesIds: ['osmie'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Une osmie rousse inspecte déjà les tiges creuses ! Elle vit en solitaire, bien à part d’une ruche.' },
    ],
  },
  {
    id: 'S04',
    zoneId: 'coin_sauvage',
    slotId: 'slot_nichoir',
    title: 'Installer le nichoir',
    shortSummary: 'Pose un nichoir en hauteur et choisis sa finition.',
    starCost: 2,
    prerequisites: ['S02', 'S03'],
    unlocksSpeciesIds: ['mesange'],
    dialogueAfter: [
      { speaker: 'lina', text: 'Une mésange charbonnière curieuse repère déjà l’entrée du nichoir !' },
    ],
  },
  {
    id: 'S05',
    zoneId: 'coin_sauvage',
    slotId: 'slot_noisetier',
    title: 'Planter le noisetier',
    shortSummary: 'Enrichis la strate arbustive et ouvre le chemin du petit rucher.',
    starCost: 1,
    prerequisites: ['S04'],
    unlocksSpeciesIds: ['noisetier'],
    opensZoneId: 'petit_rucher',
    dialogueAfter: [
      { speaker: 'lina', text: 'Ce noisetier offrira bientôt ombre et noisettes. Allons découvrir le petit rucher à l’est !' },
    ],
  },

  // Zone 3: Le petit rucher (8 stars)
  {
    id: 'A01',
    zoneId: 'petit_rucher',
    slotId: 'slot_abri_apicole',
    title: 'Restaurer l’abri apicole',
    shortSummary: 'Remets en état l’abri en bois et rencontre Noé, l’apiculteur.',
    starCost: 2,
    prerequisites: ['S05'],
    unlocksSpeciesIds: [],
    dialogueAfter: [
      { speaker: 'noe', text: 'Bonjour ! Je m’appelle Noé. Merci d’avoir remis cet abri sur pied : avant d’installer une ruche, assurons-nous que tout le monde ait assez de fleurs.' },
    ],
  },
  {
    id: 'A02',
    zoneId: 'petit_rucher',
    slotId: 'slot_floraisons',
    title: 'Aménager les floraisons voisines',
    shortSummary: 'Plante lavandes et vivaces pour abeilles sauvages et domestiques.',
    starCost: 2,
    prerequisites: ['A01'],
    unlocksSpeciesIds: ['bourdon'],
    dialogueAfter: [
      { speaker: 'noe', text: 'Écoute ce bourdonnement grave : le bourdon terrestre profite déjà des floraisons !' },
    ],
  },
  {
    id: 'A03',
    zoneId: 'petit_rucher',
    slotId: 'slot_ruche_1',
    title: 'Installer la première colonie',
    shortSummary: 'Installe ta ruche d’Apis mellifera et choisis son apparence.',
    starCost: 2,
    prerequisites: ['A02'],
    unlocksSpeciesIds: ['abeille_mellifere'],
    dialogueAfter: [
      { speaker: 'noe', text: 'Notre première ruche ! Gardons aussi des fleurs pour les autres visiteurs : osmies, bourdons et papillons.' },
    ],
  },
  {
    id: 'A04',
    zoneId: 'petit_rucher',
    slotId: 'slot_observation_ruche',
    title: 'Observer la colonie',
    shortSummary: 'Prends un moment avec Noé pour observer le va-et-vient des abeilles.',
    starCost: 1,
    prerequisites: ['A03'],
    unlocksSpeciesIds: [],
    opensApiaryAction: 'observe',
    dialogueAfter: [
      { speaker: 'noe', text: 'La colonie est calme et active, et les fleurs abondent autour. Touche le rucher quand tu veux pour préparer une première récolte raisonnée.' },
    ],
  },
  {
    id: 'A05',
    zoneId: 'petit_rucher',
    slotId: 'slot_recolte',
    title: 'Réaliser la première récolte',
    shortSummary: 'Extrais un cadre en laissant une belle réserve et garde ton premier pot.',
    starCost: 1,
    prerequisites: ['A04'],
    unlocksSpeciesIds: [],
    opensApiaryAction: 'harvest',
    dialogueAfter: [
      { speaker: 'noe', text: 'La table de récolte est prête ! Ouvre le petit rucher pour choisir un cadre operculé et conserver ton premier pot de miel.' },
    ],
  },
];

export const CHAPTER_COMPLETE_DIALOGUE = [
  { speaker: 'noe' as const, text: 'Bravo ! Un premier pot de miel du jardin, et une belle réserve laissée à la colonie.' },
  { speaker: 'lina' as const, text: 'Le premier chapitre du jardin est accompli ! Tu peux admirer ton Biodex, personnaliser tes aménagements ou explorer la carte des futurs territoires.' },
];

export interface FutureTerritory {
  id: string;
  name: string;
  subtitle: string;
  xPercent: number;
  yPercent: number;
  available: boolean;
  previewNote: string;
}

export const WORLD_TERRITORIES: FutureTerritory[] = [
  {
    id: 'chapitre_1_jardin',
    name: 'Jardin tempéré',
    subtitle: 'Chapitre 1 · Jouable',
    xPercent: 18,
    yPercent: 72,
    available: true,
    previewNote: 'Le jardin retrouvé, le coin sauvage et le petit rucher (20 niveaux, 15 tâches, 12 espèces).',
  },
  {
    id: 'mare_berges',
    name: 'La mare et ses berges',
    subtitle: 'À venir · Chapitre 2',
    xPercent: 42,
    yPercent: 77,
    available: false,
    previewNote: 'Libellules, amphibiens, plantes aquatiques et futur obstacle nénuphar.',
  },
  {
    id: 'verger_haie',
    name: 'Le verger et sa haie',
    subtitle: 'À venir · Chapitre 3',
    xPercent: 30,
    yPercent: 48,
    available: false,
    previewNote: 'Arbres fruitiers anciens, pollinisateurs printaniers et oiseaux cavicoles.',
  },
  {
    id: 'lisiere_bois_mort',
    name: 'La lisière et le bois mort',
    subtitle: 'À venir · Chapitre 4',
    xPercent: 76,
    yPercent: 70,
    available: false,
    previewNote: 'Coléoptères saproxyliques, champignons et mousses forestières.',
  },
  {
    id: 'foret_strates',
    name: 'La forêt et ses strates',
    subtitle: 'À venir · Chapitre 5',
    xPercent: 80,
    yPercent: 26,
    available: false,
    previewNote: 'Sous-bois, canopée et faune discrète des grands chênes.',
  },
  {
    id: 'grande_prairie',
    name: 'La grande prairie',
    subtitle: 'À venir · Chapitre 6',
    xPercent: 52,
    yPercent: 40,
    available: false,
    previewNote: 'Fauche tardive, papillons prairiaux et criquets chanteurs.',
  },
  {
    id: 'territoires_lointains',
    name: 'Collines & montagnes',
    subtitle: 'À venir · Expéditions',
    xPercent: 21,
    yPercent: 22,
    available: false,
    previewNote: 'Chapitres distincts méditerranéens, montagnards et zones humides.',
  },
];
