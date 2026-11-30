/**
 * Le board relie la page Objectifs à la liste Fiches (fiche 20261128094701670) : « Voir ses fiches » ouvre
 * Fiches déjà filtrée sur l'objectif.
 */
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { renderBoardOn } from './testing/renderBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(cleanup);

const fiche = (id: string, title: string): FicheDetail =>
  ({ id, title, prio: 'P2', status: 'idea', ver: '', enclair: '', ctx: '', crit: [], verif: '' }) as FicheDetail;

describe('Board — Objectifs → Fiches', () => {
  it('« Voir ses fiches » ouvre Fiches filtrée sur l’objectif, et le menu Fiches repart sans filtre', async () => {
    const vectorz = BOARD_DATA.vectorz as BoardProject;
    const objectifs = [
      { slug: 'carte', nom: 'La carte', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['a'], livrees: [], versions: [] },
      { slug: 'board', nom: 'Le board', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['b'], livrees: [], versions: [] },
    ];
    const fiches = { a: fiche('a', 'Une fiche de la carte'), b: fiche('b', 'Une fiche du board') };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, objectifs, fiches } });
    await userEvent.click(screen.getByRole('button', { name: 'Objectifs' }));
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif carte' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Voir ses fiches' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Fiches' })).toBeTruthy();
    expect(screen.getByText('Une fiche de la carte')).toBeTruthy();
    expect(screen.queryByText('Une fiche du board')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Fiches' }));
    expect(screen.getByText('Une fiche du board')).toBeTruthy();
  });

  it('un lien vers Fiches vide la recherche restée dans la barre du haut : la page montre ce que le lien annonce', async () => {
    const vectorz = BOARD_DATA.vectorz as BoardProject;
    const objectifs = [
      { slug: 'carte', nom: 'La carte', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['a'], livrees: [], versions: [] },
      { slug: 'board', nom: 'Le board', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['b'], livrees: [], versions: [] },
    ];
    const fiches = { a: fiche('a', 'Une fiche de la carte'), b: fiche('b', 'Une fiche du board') };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, objectifs, fiches } });
    const barre = screen.getByRole('textbox', { name: 'Rechercher une fiche' }) as HTMLInputElement;
    await userEvent.type(barre, 'du board');
    expect(screen.queryByText('Une fiche de la carte')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Objectifs' }));
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif carte' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Voir ses fiches' }));
    expect(barre.value).toBe('');
    expect(screen.getByText('Une fiche de la carte')).toBeTruthy();
    expect(screen.getByText('1 résultats')).toBeTruthy();
  });

  it('« N fiches livrées » de « À versionner » ouvre Fiches sur CES fiches : autant de lignes que le nombre du lien (fiche 20261128094701684)', async () => {
    const vectorz = BOARD_DATA.vectorz as BoardProject;
    const done = (id: string, title: string, ver: string): FicheDetail => ({ ...fiche(id, title), status: 'done', ver });
    // Trois livrées sans numéro, mais une seule depuis la dernière étiquette : les deux ensembles DIFFÈRENT.
    const fiches = {
      l1: done('l1', 'Livrée étiquetée', 'v0.1.0'),
      l2: done('l2', 'Livrée depuis la coupe', ''),
      l3: done('l3', 'Vieille livrée sans numéro', ''),
      l4: done('l4', 'Autre vieille livrée sans numéro', ''),
    };
    const versionsPage = {
      lots: [],
      prochaineCoupe: { derniereEtiquette: 'v0.1.0', livrees: [{ id: 'l2', titre: 'Livrée depuis la coupe', objectif: 'board' }], nombre: 1, gate: null, numeroPropose: null },
    };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, fiches, versionsPage } });
    await userEvent.click(screen.getByRole('button', { name: 'Versions' }));
    await userEvent.click(screen.getByRole('button', { name: '1 fiches livrées' }));
    expect(screen.getByText('Livrée depuis la coupe')).toBeTruthy();
    expect(screen.queryByText('Vieille livrée sans numéro')).toBeNull();
    expect(screen.queryByText('Livrée étiquetée')).toBeNull();
    expect(screen.getByText('1 résultats')).toBeTruthy();
    // La puce dit le périmètre en clair, et se retire.
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre livrées depuis v0.1.0' }));
    expect(screen.getByText('Vieille livrée sans numéro')).toBeTruthy();
  });
});

describe('Board — Version → Objectif (fiche 20261129163317024)', () => {
  it('la tuile d’un objectif de la version ouvre la page de cet objectif, fil d’Ariane compris', async () => {
    const vectorz = BOARD_DATA.vectorz as BoardProject;
    const objectifs = [{ slug: 'board', nom: 'Le board', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['b'], livrees: [], versions: [] }];
    const lot = { version: 'v0.1.0', nom: 'Le socle', milestones: ['board'], etat: 'livree', cycleDeVie: 'livree', etiquette: 'v0.1.0', dateEtiquette: null, livrees: [], aFaire: [], pretes: [], bloquees: [] };
    const versionsPage = { lots: [lot], prochaineCoupe: { derniereEtiquette: 'v0.1.0', livrees: [], nombre: 0, gate: null, numeroPropose: null } };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, objectifs, fiches: {}, versionsPage } });
    await userEvent.click(screen.getByRole('button', { name: 'Versions' }));
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir v0.1.0' }));
    expect(screen.getByRole('heading', { level: 2, name: 'v0.1.0 Le socle' })).toBeTruthy();
    await userEvent.click(screen.getByLabelText('Ouvrir Le board'));
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent).toBe('Projets › vectorz › Objectifs › board');
  });

  it('en Colonnes comme en Liste : même titre « Fiches », même fil d’Ariane, même filtre d’ouverture (fiche 20261129175146804)', async () => {
    const vectorz = BOARD_DATA.vectorz as BoardProject;
    const objectifs = [
      { slug: 'carte', nom: 'La carte', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['a'], livrees: [], versions: [] },
    ];
    const fiches = { a: fiche('a', 'Une fiche de la carte'), b: fiche('b', 'Une fiche libre') };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, objectifs, fiches } });
    await userEvent.click(screen.getByRole('button', { name: 'Objectifs' }));
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif carte' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Voir ses fiches' }));
    const crumb = () => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent;
    const enListe = crumb();
    expect(enListe).toBe('Projets › vectorz › Fiches');
    await userEvent.click(screen.getByRole('button', { name: 'Colonnes' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Fiches');
    expect(crumb()).toBe(enListe);
    expect(screen.getByText('Objectif : carte')).toBeTruthy();
    expect(screen.getByText('Une fiche de la carte')).toBeTruthy();
    expect(screen.queryByText('Une fiche libre')).toBeNull();
  });
});
