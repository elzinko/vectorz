/**
 * Ce que la page d'une rétro lit dans le texte de sa capture (fiche 20261128094701657) : le bloc
 * « En clair », « Les faits de départ » et le déroulé. Une section absente ne donne rien : jamais un
 * texte inventé.
 */
import { describe, expect, it } from 'vitest';
import { captureSections, sprintsNamedBy } from './captureSections.js';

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

  it('chaque étape du déroulé porte son premier paragraphe seulement', () => {
    expect(captureSections(CAPTURE).deroule[0]?.text).toBe('Cinq agents ont travaillé chacun de leur côté.');
  });

  it('un tableau n’est pas un paragraphe : le déroulé prend le premier vrai paragraphe, ou omet l’étape', () => {
    const t = '## 1 · Décisions du PO\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nLe PO a tranché.\n\n## 2 · Les mesures\n\n| a | b |\n|---|---|\n';
    expect(captureSections(t).deroule).toEqual([{ title: 'Décisions du PO', text: 'Le PO a tranché.' }]);
  });

  it('les faits perdent les liens vers d’autres fichiers et gardent leur texte', () => {
    expect(captureSections('## 1 · Les faits de départ\n\n- [Une fiche](../../features/a.md)\n').faits).toBe('- Une fiche');
  });

  it('une capture sans ces sections n’en donne aucune', () => {
    expect(captureSections('---\ntype: retro\n---\n\nTexte libre.\n')).toEqual({ enClair: null, faits: null, deroule: [] });
    expect(captureSections('')).toEqual({ enClair: null, faits: null, deroule: [] });
  });

  it('une section vide n’est pas une section', () => {
    expect(captureSections('## 1 · Les faits de départ\n\n## 2 · Tour 1\n\nTexte.\n').faits).toBeNull();
  });
});

describe('sprintsNamedBy', () => {
  const sprints = [
    { slug: 'chaque-projet-montre-ses-recettes', fichier: 'docs/sprints/2026-11-04-sprint-chaque-projet.md' },
    { slug: 'autre', fichier: 'docs/sprints/2026-11-05-sprint-autre.md' },
  ];

  it('retient les sprints dont le fichier ou le nom est écrit tel quel dans le texte', () => {
    const text = 'Relu : docs/sprints/2026-11-04-sprint-chaque-projet.md.';
    expect(sprintsNamedBy(text, sprints).map((s) => s.slug)).toEqual(['chaque-projet-montre-ses-recettes']);
    expect(sprintsNamedBy('le sprint chaque-projet-montre-ses-recettes', sprints)).toHaveLength(1);
  });

  it('un numéro de sprint écrit en prose ne suffit pas : les numéros se répètent d’une ère à l’autre', () => {
    expect(sprintsNamedBy('Les sprints 29 et 30 du run autonome', sprints)).toEqual([]);
  });

  it('un nom court n’en retient pas un plus long qui le contient par hasard', () => {
    expect(sprintsNamedBy('le sprint autrement', sprints)).toEqual([]);
  });
});
