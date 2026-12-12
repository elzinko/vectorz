/**
 * mesure-rendu — le texte d'un relevé, pour `ezk mesure check` et `ezk mesure show` (fiche
 * 20261212140709207). PUR. Les verdicts s'écrivent en mots ; les ids et les chemins restent en bas.
 */
import type { PromesseReleve, Releve } from './mesure-contract.js';
import type { Verdict } from './verdict.js';

const MOTS: Record<Verdict, string> = {
  'pas-commencee': 'pas commencée',
  'en-cours': 'en cours',
  tenue: 'tenue',
  ratee: 'ratée',
  'sans-donnee': 'sans donnée',
  'a-juger': 'à juger',
};

export const verdictEnMots = (verdict: Verdict): string => MOTS[verdict];

const seuilEnMots = (p: PromesseReleve): string => (p.seuil === null ? '' : 'max' in p.seuil ? `au plus ${p.seuil.max}` : `au moins ${p.seuil.min}`);

const fenetreEnMots = (p: PromesseReleve): string => {
  const unite = p.fenetre.horloge === 'clotures' ? (p.fenetre.n > 1 ? 'clôtures' : 'clôture') : p.fenetre.n > 1 ? 'jours' : 'jour';
  const avance = p.fenetre.ecoule === null ? '' : `, ${p.fenetre.ecoule} écoulé${p.fenetre.ecoule > 1 ? 'es' : 'e'}`;
  return `${p.fenetre.n} ${unite}${avance}`;
};

function ligneDetail(p: PromesseReleve): string {
  const morceaux: string[] = [];
  if (p.valeur !== null) morceaux.push(p.seuil === null ? `valeur ${p.valeur}` : `valeur ${p.valeur}, seuil ${seuilEnMots(p)}`);
  else if (p.seuil !== null) morceaux.push(`seuil ${seuilEnMots(p)}`);
  morceaux.push(`fenêtre ${fenetreEnMots(p)}`);
  if (p.depart_date !== null) morceaux.push(`départ ${p.depart_date}`);
  if (p.tombe_le !== null) morceaux.push(`tombée le ${p.tombe_le}`);
  if (p.sans_donnee !== null) morceaux.push(`source : ${p.sans_donnee}`);
  if (p.juge !== 'sonde') morceaux.push(`jugée par ${p.juge === 'po' ? 'le PO' : 'un agent'}${p.raison_juge ? ` (${p.raison_juge})` : ''}`);
  return `    ${morceaux.join(' ; ')}`;
}

/** Le relevé en texte : l'en-tête, une ligne par promesse, puis les mesures à outiller et les captures illisibles. */
export function rendreReleve(releve: Releve): string {
  const lignes: string[] = [];
  if (releve.releve === null) return 'aucun relevé : lance `ezk mesure check --write`\n';
  lignes.push(`Relevé du ${releve.releve.date} (${releve.releve.contexte})`, '');
  lignes.push(`Promesses (${releve.promesses.length})`);
  if (releve.promesses.length === 0) lignes.push('  aucune promesse déclarée dans les captures');
  for (const p of releve.promesses) lignes.push(`  ${verdictEnMots(p.verdict)} — ${p.proposition}`, ligneDetail(p));
  if (releve.a_outiller.length > 0) {
    lignes.push('', `À outiller (${releve.a_outiller.length}) : une phrase de mesure sans promesse`);
    for (const a of releve.a_outiller) lignes.push(`  - ${a.proposition}`, `    « ${a.mesure} »`);
  }
  if (releve.captures_illisibles.length > 0) {
    lignes.push('', `Captures illisibles (${releve.captures_illisibles.length}) : leurs promesses ne sont pas comptées`);
    for (const c of releve.captures_illisibles) lignes.push(`  - ${c.capture}`);
  }
  return `${lignes.join('\n')}\n`;
}
