/**
 * Le texte d'une règle en sections (fiche 20261129175149019). Une règle récente ouvre ses puces par un
 * repère en gras (« **En clair.** », « **Symptôme fondateur** », « **Mesure (removability).** ») ; une
 * plus ancienne écrit « Origin: » ou « Measure (removability): » en tête de ligne. Un repère connu devient
 * le titre d'une section, en français. Le reste du texte n'est ni réécrit ni traduit, et rien n'est inventé :
 * un texte sans repère connu ne donne qu'un seul bloc, rendu comme avant.
 *
 * Liste retenue (relevée sur les 96 règles de la méthode) : En clair, Symptôme fondateur, Frontière,
 * Mesure, Origine. Un autre repère en gras (« La règle. », « Preuve mince. ») ne devient pas une section :
 * son bloc reste du texte, mais il coupe la section d'avant, pour ne jamais s'y glisser. Un titre Markdown
 * (`##`) est déjà un titre : il reste tel quel dans le texte.
 */

export interface RuleSegment {
  /** Le titre français posé par un repère connu ; `null` pour un texte sans repère. */
  titre: string | null;
  /** Le morceau du texte d'origine, tel quel : la somme des sources est le texte entier. */
  source: string;
  /** Ce qu'on affiche : la source sans sa puce ni son repère (devenu le titre) ; la source elle-même sans titre. */
  corps: string;
}

const TITRES = new Map([
  ['en clair', 'En clair'],
  ['symptôme fondateur', 'Symptôme fondateur'],
  ['frontière', 'Frontière'],
  ['mesure', 'Mesure'],
  ['measure', 'Mesure'],
  ['origine', 'Origine'],
  ['origin', 'Origine'],
]);

/** Le titre que la maquette donne au morceau du texte qui ne porte aucun repère (« Ce qu'elle impose »). */
export const TITRE_SANS_REPERE = 'Ce qu’elle impose';

const BULLET = /^[-*+] +/;
const ORDERED = /^\d+[.)] /;
const HEADING = /^#{1,6} /;
const FENCE = /^\s*```/;
const BOLD_MARK = /^\*\*([^*\n]{1,80})\*\*(?: *:(?= ))?/;
const PLAIN_MARK = /^([A-Za-zÀ-ÿ' ]{2,40}?)(?:\s*\([^)\n]{1,40}\))?\s*:(?= )/;

/** « Mesure (removability). » → « Mesure » ; `null` si ce n'est pas un repère connu. */
function titreConnu(libelle: string): string | null {
  const cle = libelle
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/[\s.:]+$/, '')
    .trim();
  return TITRES.get(cle) ?? null;
}

const isBlank = (line: string): boolean => line.trim() === '';

/** Les blocs de tête : une puce, un paragraphe, un titre. Un bloc de code ne se coupe jamais. */
function blocs(lignes: string[]): string[][] {
  const out: string[][] = [];
  let dansCode = false;
  lignes.forEach((ligne, i) => {
    const debut =
      !dansCode &&
      !isBlank(ligne) &&
      !/^\s/.test(ligne) &&
      (i === 0 || isBlank(lignes[i - 1] ?? '') || BULLET.test(ligne) || ORDERED.test(ligne) || HEADING.test(ligne));
    if (debut || out.length === 0) out.push([ligne]);
    else out[out.length - 1]?.push(ligne);
    if (FENCE.test(ligne)) dansCode = !dansCode;
  });
  return out;
}

/** Le repère connu qui ouvre ce bloc, avec la fin de la première ligne et la largeur de sa puce. */
function repereDe(bloc: string[]): { titre: string; debut: string; largeurPuce: number } | null {
  const premiere = bloc[0] ?? '';
  const puce = BULLET.exec(premiere)?.[0] ?? '';
  const texte = premiere.slice(puce.length);
  const gras = BOLD_MARK.exec(texte);
  const brut = gras ? null : PLAIN_MARK.exec(texte);
  const marque = gras ?? brut;
  const titre = marque ? titreConnu(marque[1] ?? '') : null;
  if (!marque || titre === null) return null;
  return { titre, debut: texte.slice(marque[0].length).replace(/^ *: +|^ +/, ''), largeurPuce: puce.length };
}

const remetAGauche = (ligne: string, largeur: number): string => ligne.replace(new RegExp(`^ {0,${largeur}}`), '');

function segmentTitre(bloc: string[]): RuleSegment | null {
  const repere = repereDe(bloc);
  if (!repere) return null;
  const suite = bloc.slice(1).map((ligne) => remetAGauche(ligne, repere.largeurPuce));
  return { titre: repere.titre, source: bloc.join(''), corps: [repere.debut, ...suite].join('').trimEnd() };
}

/** Découpe le texte d'une règle : un segment par repère connu, un segment sans titre pour tout le reste. */
export function decoupeRegle(texte: string): RuleSegment[] {
  const lignes = texte.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const segments: RuleSegment[] = [];
  for (const bloc of blocs(lignes)) {
    const titre = segmentTitre(bloc);
    const dernier = segments[segments.length - 1];
    if (titre) segments.push(titre);
    else if (dernier && dernier.titre === null) {
      dernier.source += bloc.join('');
      dernier.corps = dernier.source;
    } else segments.push({ titre: null, source: bloc.join(''), corps: bloc.join('') });
  }
  return segments;
}

/** Le texte porte-t-il au moins un repère connu ? Sinon la page le rend d'un seul bloc, comme avant. */
export const aDesSections = (segments: RuleSegment[]): boolean => segments.some((s) => s.titre !== null);
