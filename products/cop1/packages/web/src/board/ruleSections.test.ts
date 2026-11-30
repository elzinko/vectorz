/**
 * Le texte d'une règle se découpe en sections que le texte CONTIENT déjà (fiche 20261129175149019) :
 * rien n'est inventé, rien n'est perdu. Les tests lisent les vrais fichiers de la méthode.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decoupeRegle } from './ruleSections.js';

// `__dirname` plutôt que `import.meta.url` : sous jsdom, cette URL n'est pas un chemin `file:`.
const RULES_DIR = join(__dirname, '..', '..', '..', '..', '..', 'mega-city', 'rules');

function ruleFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? ruleFiles(path) : path.endsWith('.md') ? [path] : [];
  });
}

/** Le texte que la méthode publie : le fichier sans son en-tête YAML. */
const texteDe = (path: string): string => readFileSync(path, 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
const regle = (id: string): string => texteDe(join(RULES_DIR, `${id}.md`));
const titres = (texte: string): (string | null)[] => decoupeRegle(texte).map((s) => s.titre);

const sansMarque = (s: string): string => s.replace(/\s+/g, ' ').trim();
/** Ce qui peut disparaître d'une source : la puce et le repère, en gras ou suivi de deux points. */
const MARQUE = /^([-*+] )?(\*\*[^*\n]{1,60}\*\*( :)?|[A-Za-zÀ-ÿ' ()-]{2,40} ?:)$/;

describe('decoupeRegle — les sections que le texte contient', () => {
  it('une règle récente : « En clair », « Symptôme fondateur », « Mesure » et « Origine » deviennent quatre sections', () => {
    const segments = decoupeRegle(regle('agent-ops/pipe-garde-le-code-de-sortie'));
    expect(segments.map((s) => s.titre)).toEqual(['En clair', 'Symptôme fondateur', 'Mesure', 'Origine']);
    expect(segments[0]?.corps.startsWith('`commande | tail -3` rend le code de `tail`')).toBe(true);
    expect(segments[1]?.corps.startsWith('(rétro du 2026-11-01) : trois fois')).toBe(true);
    expect(segments[2]?.corps.startsWith('Sur les 5 prochains runs')).toBe(true);
    expect(segments[3]?.corps.startsWith('rétro du 2026-11-01, capture')).toBe(true);
  });

  it('une règle ancienne en anglais : « Origin: » et « Measure (removability): » donnent « Origine » et « Mesure »', () => {
    const texte = [
      '- Fix bugs with a test that captures them',
      '- Measure (removability): zero silent failures over 5 sprints.',
      '',
      'Origin: retro of 2026-10-03.',
    ].join('\n');
    const segments = decoupeRegle(texte);
    expect(segments.map((s) => s.titre)).toEqual([null, 'Mesure', 'Origine']);
    expect(segments[1]?.corps).toBe('zero silent failures over 5 sprints.');
    expect(segments[2]?.corps).toBe('retro of 2026-10-03.');
    // Le texte d'origine reste entier : seule la marque est devenue le titre.
    expect(segments.map((s) => s.source).join('')).toBe(texte);
  });

  it('une règle sans repère reste un seul bloc, sans titre', () => {
    const texte = regle('development/test-philosophy');
    expect(decoupeRegle(texte)).toEqual([{ titre: null, source: texte, corps: texte }]);
  });

  it('le texte avant le premier repère reste en tête, sans titre', () => {
    const segments = decoupeRegle('Un préambule.\n\n- **En clair.** Le résumé.\n');
    expect(segments.map((s) => s.titre)).toEqual([null, 'En clair']);
    expect(segments[0]?.corps).toBe('Un préambule.\n\n');
  });

  it('un repère en gras inconnu ne devient pas une section et ne se glisse pas dans la précédente', () => {
    const texte = '- **En clair.** Le résumé.\n- **La règle.** Ce qu’il faut faire.\n- **Mesure.** Un chiffre.\n';
    const segments = decoupeRegle(texte);
    expect(segments.map((s) => s.titre)).toEqual(['En clair', null, 'Mesure']);
    expect(segments[0]?.corps).toBe('Le résumé.');
    expect(segments[1]?.corps).toBe('- **La règle.** Ce qu’il faut faire.\n');
  });

  it('un repère dans un bloc de code n’ouvre pas de section', () => {
    const texte = 'Avant.\n\n```\n- **En clair.** dans un exemple\n```\n';
    expect(titres(texte)).toEqual([null]);
  });

  it('les lignes d’une puce sont remises à gauche, ses sous-listes gardent leur retrait relatif', () => {
    const texte = '- **Frontière.** Premier paragraphe\n  qui continue.\n  - un point\n  - un autre\n';
    const [section] = decoupeRegle(texte);
    expect(section?.titre).toBe('Frontière');
    expect(section?.corps).toBe('Premier paragraphe\nqui continue.\n- un point\n- un autre');
  });

  it('un texte vide ne donne aucun segment', () => {
    expect(decoupeRegle('')).toEqual([]);
  });
});

describe('decoupeRegle — rien ne se perd, sur les 96 règles de la méthode', () => {
  const files = ruleFiles(RULES_DIR);

  it('lit bien tout le catalogue', () => {
    expect(files.length).toBeGreaterThanOrEqual(90);
  });

  it('la somme des sources est le texte entier, et chaque corps garde tous les mots de sa source', () => {
    for (const path of files) {
      const texte = texteDe(path);
      const segments = decoupeRegle(texte);
      expect(segments.map((s) => s.source).join(''), path).toBe(texte);
      for (const s of segments) {
        // Le corps est la fin de la source, aux espaces près : seule la marque de tête a disparu.
        const source = sansMarque(s.source);
        const corps = sansMarque(s.corps);
        expect(source.endsWith(corps), path).toBe(true);
        const retire = source.slice(0, source.length - corps.length).trim();
        if (s.titre === null) expect(retire, path).toBe('');
        else expect(retire, path).toMatch(MARQUE);
      }
    }
  });

  it('chaque titre posé vient de la liste connue', () => {
    const connus = new Set(['En clair', 'Symptôme fondateur', 'Frontière', 'Mesure', 'Origine']);
    for (const path of files) {
      for (const t of titres(texteDe(path))) expect(t === null || connus.has(t), `${path} : ${t}`).toBe(true);
    }
  });
});
