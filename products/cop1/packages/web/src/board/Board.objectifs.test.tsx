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
});
