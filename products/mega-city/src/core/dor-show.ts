/**
 * dor-show — ce que « prête » exige : le socle de la méthode et les ajouts du projet (fiche 20261129163317180).
 * DÉTERMINISTE et PUR (ADR-0003) — la lecture de `.vectorz/dor.yml` vit dans `src/loaders/dor.ts`.
 *
 * En clair : `ezk dor show` ne disait que les ajouts du projet. Il dit aussi le socle, et `--json` publie
 * les deux avec le seuil de lot (ADR-086) : mission control les lit au lieu d'écrire « non publié ».
 * La liste du socle vit ICI, une seule fois : le texte de `ezk dor show` et le contrat JSON la lisent.
 *
 * Le format est décrit UNE fois, ici, en zod ; `contracts/dor-show/v1/` en est tiré
 * (`pnpm board:contract --write`). `schema_version` monte quand un champ disparaît ou change de sens ;
 * un champ ajouté le laisse tel quel.
 */
import { z } from 'zod';
import type { DorManifest } from './dor-manifest.js';

export const DOR_SHOW_SCHEMA_VERSION = 1;

const VERIFIE_PAR = ['script', 'agent'] as const;

const SocleSchema = z.strictObject({
  id: z.string().describe('Identifiant stable du critère, en kebab-case.'),
  critere: z.string().describe('Le nom du critère, tel qu’il s’écrit à l’écran.'),
  doit_contenir: z.string().describe('Ce que la fiche doit contenir pour tenir ce critère.'),
  condition: z.string().nullable().describe('Quand le critère s’applique ; `null` quand il vaut pour toute fiche.'),
  verifie_par: z
    .array(z.enum(VERIFIE_PAR))
    .describe('Qui le vérifie : `script` pour le mécanique que `ezk dor check` range, `agent` pour le fond que `groom` et `ready` jugent.'),
});

const AjoutSchema = z.strictObject({
  id: z.string().describe('Identifiant du critère ajouté par le projet, en kebab-case.'),
  section: z.string().describe('Le titre de la section attendue dans la fiche.'),
  question: z.string().describe('La question que la section doit trancher.'),
  items: z.array(z.string()).describe('La liste à balayer : la section doit mentionner chacun, comme mot entier. Vide s’il n’y en a pas.'),
});

export const DorShowSchema = z.strictObject({
  schema_version: z.literal(DOR_SHOW_SCHEMA_VERSION),
  socle: z.array(SocleSchema).describe('Les critères du socle de la méthode : les mêmes pour tous les projets.'),
  fichier: z
    .string()
    .nullable()
    .describe('Le manifeste du projet, relatif à sa racine (`.vectorz/dor.yml`) ; `null` quand le projet n’en a pas : le socle seul.'),
  emplacement: z.string().describe('Où un projet déclare ses ajouts : `.vectorz/dor.yml`, relatif à sa racine. Aucune commande n’écrit ce fichier : on l’édite à la main.'),
  ajouts: z.array(AjoutSchema).describe('Les critères que le projet ajoute au socle ; vide sans manifeste.'),
  seuil_de_lot: z
    .number()
    .nullable()
    .describe('Le nombre minimal de fiches prêtes avant d’ouvrir un sprint (`health.min-ready`) ; `null` quand le projet n’en déclare pas.'),
});

export type DorShow = z.infer<typeof DorShowSchema>;
type SocleCritere = z.infer<typeof SocleSchema>;

/**
 * Le socle de « prête » (ADR-0016 amendé) : problème, valeur, critères d'acceptation, et les dépendances
 * externes quand la fiche en référence. Le script range le mécanique (`ezk dor check` compte les critères
 * et rappelle qu'un ajout de comportement en reçoit un) ; l'agent juge le fond (ADR-0001).
 */
export const DOR_BASE: readonly SocleCritere[] = [
  {
    id: 'probleme',
    critere: 'problème',
    doit_contenir: 'le contexte réel, la reproduction si c’est un bug',
    condition: null,
    verifie_par: ['agent'],
  },
  {
    id: 'valeur',
    critere: 'valeur',
    doit_contenir: 'pourquoi ça compte, pour qui',
    condition: null,
    verifie_par: ['agent'],
  },
  {
    id: 'criteres-d-acceptation',
    critere: 'critères d’acceptation',
    doit_contenir: 'des cases vérifiables ; tout ajout de comportement en reçoit au moins une avant le ship',
    condition: null,
    verifie_par: ['script', 'agent'],
  },
  {
    id: 'dependances',
    critere: 'dépendances',
    doit_contenir: 'chacune nommée, avec une ligne datée « accès constaté le AAAA-MM-JJ »',
    condition: 'quand la fiche référence un repo, un service ou un secret hors du monorepo',
    verifie_par: ['agent'],
  },
];

/** Le contrat de `ezk dor show --json` : le socle, les ajouts du manifeste (`file` relatif, ou `null`) et le seuil de lot. */
export function buildDorShow(manifest: DorManifest, file: string | null, emplacement: string): DorShow {
  return {
    schema_version: DOR_SHOW_SCHEMA_VERSION,
    socle: DOR_BASE.map((c) => ({ ...c, verifie_par: [...c.verifie_par] })),
    fichier: file,
    emplacement,
    ajouts: manifest.slots.map((s) => ({ id: s.id, section: s.heading, question: s.ask, items: [...s.items] })),
    seuil_de_lot: manifest.minReady ?? null,
  };
}
