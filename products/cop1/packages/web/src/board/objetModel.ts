/**
 * objetModel — les pages d'un objet de la loi (fiche 20261128093846655) : une compétence, un agent,
 * une règle. CŒUR PUR : tout vient de ce que la méthode publie (`ezk help --json`, `ezk law show
 * --json`) ; ce qu'elle ne publie pas se dit « non publié », jamais une valeur inventée.
 */
import type { HelpAgent, HelpData, HelpSkill } from './annuaireModel.js';
import { type LawData, type LawRule, shortName, titreClair } from './lawModel.js';

export type ObjetKind = 'skill' | 'agent' | 'regle';

/** Ce qu'une page ouvre ; `label` est le dernier maillon du fil d'Ariane. */
export interface ObjetRef {
  kind: ObjetKind;
  id: string;
  label: string;
}

export const skillRef = (id: string): ObjetRef => ({ kind: 'skill', id, label: `/${id}` });
export const agentRef = (id: string): ObjetRef => ({ kind: 'agent', id, label: id });
export const regleRef = (rule: LawRule): ObjetRef => ({ kind: 'regle', id: rule.id, label: titreClair(rule) });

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
