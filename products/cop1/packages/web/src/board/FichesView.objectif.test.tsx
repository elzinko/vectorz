/**
 * « Voir ses fiches » de la page Objectifs (fiche 20261128094701670) : la liste Fiches s'ouvre déjà filtrée
 * sur l'objectif, avec sa puce, qu'on peut retirer.
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { FichesView } from './FichesView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(cleanup);

const fiche = (id: string, title: string): FicheDetail =>
  ({ id, title, prio: 'P2', status: 'idea', ver: '', enclair: '', ctx: '', crit: [], verif: '' }) as FicheDetail;

const project: BoardProject = {
  ...(BOARD_DATA.vectorz as BoardProject),
  fiches: { a: fiche('a', 'Dans la carte'), b: fiche('b', 'Dans le board') },
  objectifs: [
    { slug: 'carte', nom: 'La carte', status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['a'], livrees: [], versions: [] },
    { slug: 'board', nom: null, status: 'in-progress', total: 1, shipped: 0, counts: {}, aFaire: ['b'], livrees: [], versions: [] },
  ],
};

describe('FichesView — ouverte sur un objectif', () => {
  it('ne montre que les fiches de l’objectif, avec une puce qui se retire', async () => {
    render(<FichesView project={project} onOpenFiche={() => {}} initialFilters={{ objectif: ['carte'] }} />);
    expect(screen.getByText('Dans la carte')).toBeTruthy();
    expect(screen.queryByText('Dans le board')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre Objectif : carte' }));
    expect(screen.getByText('Dans le board')).toBeTruthy();
  });

  it('sans objectif demandé, toute la liste', () => {
    render(<FichesView project={project} onOpenFiche={() => {}} />);
    expect(screen.getByText('Dans la carte')).toBeTruthy();
    expect(screen.getByText('Dans le board')).toBeTruthy();
  });
});
