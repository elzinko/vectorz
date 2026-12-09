/**
 * Le catalogue des règles de la page Règles (fiche 20261209070145678) : toutes les règles publiées,
 * chacune avec son effet sur le projet dit en mots, les filtres et l'ouverture d'une règle.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LawData, LawRule } from './lawModel.js';
import type { ObjetRef } from './objetModel.js';
import { RulesCatalogue } from './RulesCatalogue.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';

afterEach(cleanup);

const rule = (id: string, portee: LawRule['portee'], over: Partial<LawRule> = {}): LawRule => ({
  id,
  titre: id,
  niveau: 'SHOULD',
  categorie: id.split('/')[0] ?? '',
  fichier: `r/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee,
  ...over,
});
const law: LawData = {
  comptes: { total: 4, partout: 1, projet: 0, demarrage: 1, citee: 0, rangee: 1, orpheline: 1 },
  regles: [
    rule('clean-code/no-dead-code', 'partout', { niveau: 'MUST', titre: 'Pas de code mort', bundles: ['base'], verifieePar: ['agent:ezk-reviewer'] }),
    rule('testing/philosophy', 'demarrage', { titre: 'Testing Philosophy', bundles: ['dod'], appliqueePar: ['agent:ezk-dev', 'skill:ezk-sprint'] }),
    rule('docs/rangee', 'rangee', { titre: 'Une règle rangée', bundles: ['docs'] }),
    rule('docs/orpheline', 'orpheline', { titre: 'Une règle orpheline' }),
  ],
  objets: [],
};

const renderCatalogue = (over: { law?: LawData; initialCategorie?: string; onOpenObjet?: (ref: ObjetRef) => void } = {}): HTMLElement => {
  render(<RulesCatalogue law={over.law ?? law} projectName="vectorz" onOpenObjet={over.onOpenObjet ?? (() => {})} initialCategorie={over.initialCategorie} />);
  return screen.getByRole('table', { name: 'Règles de la méthode' });
};
const bodyRows = (table: HTMLElement): string[][] =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => [...r.querySelectorAll('td')].map((c) => (c.textContent ?? '').trim()));

describe('RulesCatalogue — toutes les règles, leur effet ici en mots', () => {
  it('titre, comptes publiés, colonnes et effet de chaque règle', () => {
    const table = renderCatalogue();
    expect(screen.getByRole('heading', { name: /Tout le catalogue de la méthode/ })).toBeTruthy();
    const counts = screen.getByLabelText('Comptes des règles').textContent;
    expect(counts).toContain('4 au catalogue');
    expect(counts).toContain("2 s'appliquent à vectorz");
    expect(counts).toContain("2 ne s'appliquent nulle part");
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Règle',
      'Niveau',
      'Catégorie',
      'Effet ici',
      'Paquets',
      'Appliquée par',
      'Vérifiée par',
    ]);
    expect(bodyRows(table)).toEqual([
      ['Pas de code mort', 'MUST', 'clean-code', "s'applique · lue partout", 'base', '—', 'ezk-reviewer'],
      ['Testing Philosophy', 'SHOULD', 'testing', "s'applique · lue au démarrage", 'dod', '2', '—'],
      ['Une règle rangée', 'SHOULD', 'docs', 'paquet non pris', 'docs', '—', '—'],
      ['Une règle orpheline', 'SHOULD', 'docs', 'dans aucun paquet', '—', '—', '—'],
    ]);
  });

  it('les filtres par effet portent les comptes publiés et réduisent la liste', async () => {
    const table = renderCatalogue();
    expect(screen.getByRole('button', { name: 'lues partout · 1' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'paquet non pris · 1' }));
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle rangée']);
    await userEvent.click(screen.getByRole('button', { name: 'dans aucun paquet · 1' }));
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle orpheline']);
    await userEvent.click(screen.getByRole('button', { name: /^toutes/ }));
    expect(bodyRows(table)).toHaveLength(4);
  });

  it('les filtres par paquet, par catégorie et la recherche réduisent la liste', async () => {
    const table = renderCatalogue();
    await userEvent.selectOptions(screen.getByLabelText('Paquet'), 'dod');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Testing Philosophy']);
    await userEvent.selectOptions(screen.getByLabelText('Paquet'), '');
    await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'docs');
    expect(bodyRows(table)).toHaveLength(2);
    await userEvent.type(screen.getByLabelText('Rechercher une règle'), 'orph');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle orpheline']);
  });

  it('une catégorie d’ouverture filtre la liste dès l’affichage', () => {
    const table = renderCatalogue({ initialCategorie: 'docs' });
    expect((screen.getByLabelText('Catégorie') as HTMLSelectElement).value).toBe('docs');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle rangée', 'Une règle orpheline']);
  });

  it('« Afficher plus » charge les règles suivantes', async () => {
    const many: LawData = {
      ...law,
      comptes: { ...law.comptes, total: 45, demarrage: 42 },
      regles: Array.from({ length: 45 }, (_, i) => rule(`cat/r${i}`, 'demarrage')),
    };
    const table = renderCatalogue({ law: many });
    expect(bodyRows(table)).toHaveLength(20);
    expect(screen.getByText('20 règles affichées sur 45')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(bodyRows(table)).toHaveLength(40);
  });

  it('une ligne ouvre la page de sa règle, et la ligne est la seule cible', async () => {
    const onOpenObjet = vi.fn();
    renderCatalogue({ onOpenObjet });
    const row = screen.getByRole('row', { name: 'Ouvrir Pas de code mort' });
    expectRowIsTheOnlyTarget(row, 'Pas de code mort');
    await userEvent.click(row);
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'regle', id: 'clean-code/no-dead-code', label: 'Pas de code mort' });
  });
});
