/**
 * objetModel — les pages d'un objet de la loi (fiche 20261128093846655) : une compétence, un agent,
 * une règle. CŒUR PUR : tout vient de ce que la méthode publie (`ezk help --json`, `ezk law show
 * --json`) ; ce qu'elle ne publie pas se dit « non publié », jamais une valeur inventée.
 */
import type { HelpAgent, HelpData, HelpSkill } from './annuaireModel.js';
import type { DorData } from './onDemandModel.js';
import { type LawData, type LawRule, shortName, titreClair } from './lawModel.js';

export type ObjetKind = 'skill' | 'agent' | 'regle' | 'dod' | 'dor';

/** Ce qu'une page ouvre ; `label` est le dernier maillon du fil d'Ariane. */
export interface ObjetRef {
  kind: ObjetKind;
  id: string;
  label: string;
}

export const skillRef = (id: string): ObjetRef => ({ kind: 'skill', id, label: `/${id}` });
export const agentRef = (id: string): ObjetRef => ({ kind: 'agent', id, label: id });
export const regleRef = (rule: LawRule): ObjetRef => ({ kind: 'regle', id: rule.id, label: titreClair(rule) });

/** Les pages DoD et DoR (fiche 20261128093846669) : une seule page chacune, sans identifiant propre. */
export const DOD_REF: ObjetRef = { kind: 'dod', id: 'dod', label: 'DoD' };
export const DOR_REF: ObjetRef = { kind: 'dor', id: 'dor', label: 'DoR' };

/** Le paquet de la loi qui porte la Definition of Done. */
export const PAQUET_DOD = 'dod';

/** Le skill ou l'agent que désigne `skill:<id>` ou `agent:<id>` ; `null` sans préfixe reconnu. */
export function acteurRef(objet: string): ObjetRef | null {
  if (objet.startsWith('skill:')) return skillRef(shortName(objet));
  if (objet.startsWith('agent:')) return agentRef(shortName(objet));
  return null;
}

export const skillDe = (help: HelpData | null, id: string): HelpSkill | undefined => help?.skills.find((s) => s.id === id);
export const agentDe = (help: HelpData | null, id: string): HelpAgent | undefined => help?.agents.find((a) => a.id === id);
export const regleDe = (law: LawData | null, id: string): LawRule | undefined => law?.regles.find((r) => r.id === id);

/**
 * Les règles qu'un skill ou un agent applique, d'après la loi. `null` : la loi n'est pas publiée, ou
 * ne porte pas cet objet.
 */
export function reglesAppliquees(law: LawData | null, type: 'skill' | 'agent', id: string): LawRule[] | null {
  const objet = law?.objets.find((o) => o.id === `${type}:${id}`);
  if (!law || !objet) return null;
  return objet.regles.flatMap((ref) => law.regles.find((r) => r.id === ref) ?? []);
}

/** Les règles qui nomment cet agent dans « vérifiée par ». `null` : la loi n'est pas publiée. */
export function reglesVerifiees(law: LawData | null, agentId: string): LawRule[] | null {
  return law ? law.regles.filter((r) => r.verifieePar.map(shortName).includes(agentId)) : null;
}

/** Les skills et agents qui appliquent une règle, sans doublon, avec leur préfixe. */
export const appliqueursDe = (rule: LawRule): string[] => [...new Set(rule.appliqueePar)];

/** Les agents qui vérifient une règle, sans doublon. */
export const verificateursDe = (rule: LawRule): string[] => [...new Set(rule.verifieePar.map(shortName))];

/** Les règles du paquet `dod`, dans l'ordre où la méthode les publie. */
export const reglesDod = (law: LawData): LawRule[] => law.regles.filter((r) => r.bundles.includes(PAQUET_DOD));

const NIVEAUX_DOD = ['MUST', 'SHOULD'];

/** « N règles · N MUST, N SHOULD » : calculé depuis la liste publiée ; un autre niveau publié s'ajoute. */
export function comptesDod(rules: LawRule[]): string {
  const autres = [...new Set(rules.map((r) => r.niveau))].filter((n) => !NIVEAUX_DOD.includes(n)).sort();
  const parNiveau = [...NIVEAUX_DOD, ...autres].map((n) => `${rules.filter((r) => r.niveau === n).length} ${n}`);
  return `${rules.length} règle${rules.length > 1 ? 's' : ''} · ${parNiveau.join(', ')}`;
}

/** Ce que `ezk dor show --json` publie des ajouts du projet : « socle seul », ou « socle + N ajouts ». */
export function ajoutsDor(dor: Pick<DorData, 'ajouts'>): string {
  const n = dor.ajouts.length;
  return n === 0 ? 'socle seul' : `socle + ${n} ajout${n > 1 ? 's' : ''}`;
}

/** Les skills et agents qui appliquent au moins une des règles, sans doublon, avec leur préfixe. */
export const appliqueursDeToutes = (rules: LawRule[]): string[] => [...new Set(rules.flatMap(appliqueursDe))];

/** Les agents qui vérifient au moins une des règles, sans doublon. */
export const verificateursDeToutes = (rules: LawRule[]): string[] => [...new Set(rules.flatMap(verificateursDe))];

/** La revue adverse du projet, d'après sa config publiée ; `null` : non publié. */
export function revueAdverseTexte(adverseReview: 'run' | 'skip' | undefined): string | null {
  if (adverseReview === undefined) return null;
  return adverseReview === 'run' ? 'active : un second agent cherche à casser le travail avant la livraison' : 'sautée : mode POC, posé par un humain';
}
