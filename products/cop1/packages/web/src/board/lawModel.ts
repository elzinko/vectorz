/**
 * lawModel — la forme de la loi que sert le daemon (`/api/law/<projet>`, fiche 20260826222044335), et
 * la portée d'une règle dite en mots. CŒUR PUR : la méthode publie un code, la vue dit une phrase.
 */
export const PORTEES = ['partout', 'projet', 'demarrage', 'citee', 'rangee', 'orpheline'] as const;
export type Portee = (typeof PORTEES)[number];

export interface LawRule {
  id: string;
  titre: string;
  niveau: string;
  categorie: string;
  fichier: string;
  bundles: string[];
  profils: string[];
  /** `skill:<id>` ou `agent:<id>`. */
  appliqueePar: string[];
  verifieePar: string[];
  portee: Portee;
}

export interface LawObject {
  id: string;
  type: 'skill' | 'agent' | 'bundle' | 'profile';
  /** Le skill ou l'agent lit ses règles au démarrage. */
  litSesRegles: boolean;
  regles: string[];
}

export interface LawData {
  lois?: Record<string, { chemin: string; installee: boolean } | undefined>;
  comptes: Record<Portee | 'total', number>;
  regles: LawRule[];
  objets: LawObject[];
}

/** Le nom d'un skill ou d'un agent, sans son préfixe. */
export const shortName = (objet: string): string => objet.replace(/^(skill|agent):/, '');

/** Le libellé de chaque compteur. */
export const PORTEE_LABEL: Record<Portee, string> = {
  partout: 'lues partout',
  projet: 'lues dans ce projet',
  demarrage: 'lues au démarrage',
  citee: 'citées sans être installées',
  rangee: 'rangées sans effet',
  orpheline: 'orphelines',
};

export type Origine = 'installee' | 'demarrage' | 'projet';

/** D'où vient une règle en vigueur ; `null` pour une règle sans effet sur le projet. */
const ORIGINE_DE: Partial<Record<Portee, Origine>> = { partout: 'installee', demarrage: 'demarrage', projet: 'projet' };

export const ORIGINE_LABEL: Record<Origine, string> = {
  installee: 'installées',
  demarrage: 'lues au démarrage',
  projet: 'propres au projet',
};

export interface EnVigueurRow {
  rule: LawRule;
  origine: Origine;
}

const ORIGINE_ORDRE: Origine[] = ['installee', 'demarrage', 'projet'];

/**
 * Les règles qui s'appliquent ici : installées, lues au démarrage ou propres au projet. L'ordre est celui
 * de la maquette : d'abord l'origine (installées, lues au démarrage, propres au projet), puis les MUST
 * avant les SHOULD, puis l'identifiant par ordre alphabétique.
 */
export function enVigueur(law: LawData): EnVigueurRow[] {
  const rows: EnVigueurRow[] = [];
  for (const rule of law.regles) {
    const origine = ORIGINE_DE[rule.portee];
    if (origine) rows.push({ rule, origine });
  }
  const rangNiveau = (r: LawRule): number => (r.niveau === 'MUST' ? 0 : 1);
  return rows.sort(
    (a, b) =>
      ORIGINE_ORDRE.indexOf(a.origine) - ORIGINE_ORDRE.indexOf(b.origine) ||
      rangNiveau(a.rule) - rangNiveau(b.rule) ||
      a.rule.id.localeCompare(b.rule.id),
  );
}

/** Le titre en clair : le titre publié, ou le dernier segment de l'identifiant quand il n'a pas de titre. */
export function titreClair(rule: LawRule): string {
  if (rule.titre !== rule.id) return rule.titre;
  const slug = rule.id.split('/').pop() ?? rule.id;
  return slug.replace(/-/g, ' ');
}

/** Qui règle la règle. Le nom du profil n'est pas publié : on dit seulement qu'il est lié. */
export function reglePar(origine: Origine): string {
  return origine === 'installee' ? 'profil lié' : origine === 'projet' ? 'projet' : 'méthode';
}

/** Les skills et agents qui appliquent une règle, sans doublon. */
export function appliqueurs(rule: LawRule): string[] {
  return [...new Set(rule.appliqueePar.map(shortName))];
}

/** La loi du projet est-elle installée dans son dépôt ? « non publié » quand la méthode ne le dit pas. */
export function loiProjetInstallee(law: LawData): 'oui' | 'non' | 'non publié' {
  const projet = law.lois?.projet;
  if (!projet) return 'non publié';
  return projet.installee ? 'oui' : 'non';
}

/** Une loi porte-t-elle la règle ? « non publié » quand la méthode ne le dit pas. */
export type Porte = 'oui' | 'non' | 'non publié';

/** Une des deux lois d'une règle : son chemin court, son état, et si elle porte la règle. */
export interface LigneLoi {
  nom: 'globale' | 'projet';
  /** `null` : la méthode ne publie pas cette loi. */
  chemin: string | null;
  installee: boolean | null;
  porte: Porte;
}

/**
 * Les deux lois d'une règle, d'après sa portée publiée (contrat `law-show`, règle 4) : `partout` = son titre
 * est dans la loi globale ; `projet` = dans la loi du projet, pas dans la globale ; toute autre portée = aucune
 * loi ne l'installe. Pour une règle `partout`, la méthode ne dit pas si la loi du projet la porte aussi : la
 * ligne du projet dit « non publié » sur ce seul point.
 */
export function loisQuiPortent(lois: LawData['lois'], rule: LawRule): LigneLoi[] {
  const ligne = (nom: LigneLoi['nom'], porte: Porte): LigneLoi => {
    const loi = lois?.[nom];
    return { nom, chemin: loi?.chemin ?? null, installee: loi?.installee ?? null, porte };
  };
  return [
    ligne('globale', rule.portee === 'partout' ? 'oui' : 'non'),
    ligne('projet', rule.portee === 'projet' ? 'oui' : rule.portee === 'partout' ? 'non publié' : 'non'),
  ];
}

export interface PaquetRow {
  nom: string;
  total: number;
  enVigueur: number;
  par: string;
  etat: { kind: 'installe' | 'lu' | 'partiel' | 'disponible'; texte: string };
  regles: LawRule[];
}

const plural = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** Ce qui joue ici d'abord : installé par la loi, lu au démarrage, en partie en vigueur, puis disponible. */
const RANG: Record<PaquetRow['etat']['kind'], number> = { installe: 0, lu: 1, partiel: 2, disponible: 3 };

/** Les paquets rangés par état, de l'installé au disponible ; l'ordre alphabétique dans chaque état. */
const installesDabord = (a: PaquetRow, b: PaquetRow): number => RANG[a.etat.kind] - RANG[b.etat.kind] || a.nom.localeCompare(b.nom);

/** Les paquets du catalogue et leur état ici, déduits des règles et de leur portée. */
export function paquets(law: LawData): PaquetRow[] {
  const byId = new Map(law.regles.map((r) => [r.id, r]));
  return law.objets
    .filter((o) => o.type === 'bundle')
    .map((o): PaquetRow => {
      const regles = o.regles.flatMap((ref) => byId.get(ref) ?? []);
      const vigueur = regles.filter((r) => ORIGINE_DE[r.portee]);
      const installees = vigueur.filter((r) => r.portee === 'partout').length;
      const total = regles.length;
      const nom = o.id.replace(/^bundle:/, '');
      if (vigueur.length === 0) return { nom, total, enVigueur: 0, par: '—', etat: { kind: 'disponible', texte: 'disponible' }, regles };
      if (installees === total) return { nom, total, enVigueur: total, par: 'profil lié', etat: { kind: 'installe', texte: 'installé par la loi' }, regles };
      if (installees === 0 && vigueur.length === total) {
        const lecteurs = [...new Set(vigueur.flatMap(appliqueurs))];
        return { nom, total, enVigueur: total, par: 'méthode', etat: { kind: 'lu', texte: lecteurs.length ? `lu au démarrage par ${lecteurs.join(', ')}` : 'lu au démarrage' }, regles };
      }
      return {
        nom,
        total,
        enVigueur: vigueur.length,
        par: 'méthode',
        etat: { kind: 'partiel', texte: `${plural(vigueur.length, 'règle')} sur ${total} en vigueur` },
        regles,
      };
    })
    .sort(installesDabord);
}
