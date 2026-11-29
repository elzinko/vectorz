/**
 * Ce que la page d'une rétro lit dans le texte de sa capture (fiche 20261128094701657) : le bloc
 * « En clair », « Les faits de départ » et le déroulé. Une section absente ne donne rien : jamais un
 * texte inventé.
 */
import { describe, expect, it } from 'vitest';
import { captureSections, pairMeasures } from './captureSections.js';

const CAPTURE = `---
type: retro
date: 2026-11-04
---

**En clair :** les sprints 29 et 30 ont livré trois fiches.
Trois propositions attendent.

## 1 · Les faits de départ

- Trois stories livrées
- Une gate dans un dossier jetable

## 2 · Tour 1 — chaque lentille propose

Cinq agents ont travaillé chacun de leur côté.

Un second paragraphe, pas repris.

## 3 · Tour 2 — convergence

1 et 3 gardées en fiches.

## 4 · Le juge de cohérence

Sans objet : aucune règle proposée.

## 5 · Ce qui est proposé au PO

Le détail des propositions est dans l'en-tête.

## 6 · Décisions du PO

Le run s'est arrêté : les propositions attendent.

## 7 · Glossaire

- gate : la porte
`;

describe('captureSections', () => {
  it('lit le bloc « En clair » sans son marqueur, sur plusieurs lignes', () => {
    expect(captureSections(CAPTURE).enClair).toBe('Les sprints 29 et 30 ont livré trois fiches. Trois propositions attendent.');
  });

  it('accepte le marqueur « **En clair.** » et la section « ## En clair »', () => {
    expect(captureSections('**En clair.** Un run a livré.\n\n## 1 · Les faits de départ\n\n- x\n').enClair).toBe('Un run a livré.');
    expect(captureSections('## En clair\n\nUn run a livré.\n\n## 1 · Les faits de départ\n\n- x\n').enClair).toBe('Un run a livré.');
  });

  it('lit « Les faits de départ » tels que la capture les écrit', () => {
    expect(captureSections(CAPTURE).faits).toBe('- Trois stories livrées\n- Une gate dans un dossier jetable');
  });

  it('le déroulé garde les tours, le juge et les décisions, sans les propositions ni le glossaire', () => {
    const titles = captureSections(CAPTURE).deroule.map((d) => d.title);
    expect(titles).toEqual(['Tour 1 — chaque lentille propose', 'Tour 2 — convergence', 'Le juge de cohérence', 'Décisions du PO']);
  });

  it('chaque étape du déroulé porte sa section entière, en Markdown tel qu’écrit : les listes restent des listes', () => {
    expect(captureSections(CAPTURE).deroule[0]?.body).toBe('Cinq agents ont travaillé chacun de leur côté.\n\nUn second paragraphe, pas repris.');
    const liste = '## 3 · Tour 2 — convergence\n\n- Une\n- Deux\n- **Écarté :** trois\n';
    expect(captureSections(liste).deroule[0]?.body).toBe('- Une\n- Deux\n- **Écarté :** trois');
  });

  it('une étape sans texte est omise', () => {
    expect(captureSections('## 1 · Décisions du PO\n\n## 2 · Les mesures\n\nTexte.\n').deroule.map((d) => d.title)).toEqual(['Les mesures']);
  });

  it('les faits perdent les liens vers d’autres fichiers et gardent leur texte', () => {
    expect(captureSections('## 1 · Les faits de départ\n\n- [Une fiche](../../features/a.md)\n').faits).toBe('- Une fiche');
  });

  it('une capture sans ces sections n’en donne aucune', () => {
    expect(captureSections('---\ntype: retro\n---\n\nTexte libre.\n')).toEqual({ enClair: null, faits: null, deroule: [], measures: [] });
    expect(captureSections('')).toEqual({ enClair: null, faits: null, deroule: [], measures: [] });
  });

  it('une section vide n’est pas une section', () => {
    expect(captureSections('## 1 · Les faits de départ\n\n## 2 · Tour 1\n\nTexte.\n').faits).toBeNull();
  });
});

describe('captureSections — la mesure de chaque proposition (fiche 20261129175144587)', () => {
  it('lit la section « Les mesures » : un point « P1 : … » par proposition, les lignes suivantes comprises', () => {
    const t = '## 4 · Les mesures\n\n- P1 : 0 alerte du portier\n  sur les 5 prochains sprints.\n- P2 : la vue montre une recette.\n';
    expect(captureSections(t).measures).toEqual(['0 alerte du portier sur les 5 prochains sprints.', 'la vue montre une recette.']);
  });

  it('lit « Mesure : … » à la fin de chaque point de « Ce qui est proposé au PO »', () => {
    const t = [
      '## 5 · Ce qui est proposé au PO',
      '',
      '1. **Fiche : un.** Fait vécu : x. Mesure : sur les trois prochains sprints,',
      '   aucun « total 0 ».',
      '2. **Geste : deux.** **Mesure :** un test échoue.',
      '3. **Fiche : trois.** Mesure : la commande prend une capture.',
      '',
    ].join('\n');
    expect(captureSections(t).measures).toEqual(['sur les trois prochains sprints, aucun « total 0 ».', 'un test échoue.', 'la commande prend une capture.']);
  });

  it('la section « Les mesures » passe avant le texte des propositions', () => {
    const t = '## 4 · Les mesures\n\n- P1 : a\n\n## 5 · Ce qui est proposé au PO\n\n1. Un. Mesure : b\n';
    expect(captureSections(t).measures).toEqual(['a']);
  });

  it('une section « Les mesures » qui donne les chiffres du sprint sans « P1 : » ne donne aucune mesure', () => {
    expect(captureSections('## 4 · Les mesures\n\n- Sprint 8 : 2 stories, 2 revues.\n- Le panel : 38 minutes.\n').measures).toEqual([]);
  });

  it('des P qui ne se suivent pas (P1, P3) ne se lisent pas : le rang ne dirait plus rien', () => {
    expect(captureSections('## 4 · Les mesures\n\n- P1 : a\n- P3 : c\n').measures).toEqual([]);
  });

  it('un point sans « Mesure : » ne donne rien, et ne décale pas les autres', () => {
    const t = '## 5 · Ce qui est proposé au PO\n\n1. Un. Mesure : a\n2. Deux, sans mesure.\n3. Trois. Mesure : c\n';
    expect(captureSections(t).measures).toEqual(['a', 'c']);
  });
});

describe('pairMeasures', () => {
  it('rattache par le rang quand les comptes sont égaux', () => {
    expect(pairMeasures(['a', 'b'], 2)).toEqual({ kind: 'paired', measures: ['a', 'b'] });
  });

  it('comptes différents : rien n’est rattaché, la raison donne les deux comptes', () => {
    const p = pairMeasures(['a', 'b'], 3);
    expect(p.kind).toBe('unpaired');
    expect(p.kind === 'unpaired' && p.reason).toContain('2 mesures pour 3 propositions');
  });

  it('aucune mesure lue : « non publié » avec la raison', () => {
    expect(pairMeasures([], 3)).toEqual({ kind: 'unpaired', reason: 'la capture n’écrit pas de mesure par proposition' });
  });
});
