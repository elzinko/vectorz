/**
 * Les menus de filtre des Fiches (fiche 20261129191417470) : ils se ferment au choix, au clic ailleurs et à Échap ;
 * un seul est ouvert à la fois ; le menu Version va de la plus récente à la plus ancienne.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FichesView } from './FichesView.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(cleanup);

const fd = (id: string, ver: string): FicheDetail => ({ id, title: `Fiche ${id}`, prio: 'P2', status: 'done', ver, enclair: '', ctx: '', crit: [], verif: '' });

const project = {
  name: 'p',
  desc: '',
  live: false,
  funnel: { idea: 0, ready: 0, wip: 0, unversioned: 0, parked: 0 },
  metrics: { done: 0, tokens: '', temps: '', perFiche: '', sprints: 0, runs: 0, retros: 0 },
  versions: { current: null, upcoming: [], past: [] },
  runs: {},
  fiches: { a: fd('a', 'v0.2.0'), b: fd('b', 'v0.23.0'), c: fd('c', ''), d: fd('d', 'v0.9.0') },
  objectifs: [],
  process: { github: true, reviewUnknown: false, stages: [] },
} as unknown as BoardProject;

const setup = () => render(<FichesView project={project} onOpenFiche={() => {}} />);
const open = (name: string) => userEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }));
const itemsOf = (name: string) => within(screen.getByRole('menu', { name })).getAllByRole('menuitemcheckbox').map((b) => b.textContent);

describe('menus de filtre des Fiches', () => {
  it('le menu Version va de la plus récente à la plus ancienne, « sans version » à la fin', async () => {
    setup();
    await open('Version');
    expect(itemsOf('Version')).toEqual(['v0.23.0', 'v0.9.0', 'v0.2.0', 'sans version']);
  });

  it('se ferme après un choix, et le filtre posé reste posé', async () => {
    setup();
    await open('Version');
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'v0.9.0' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText('1 résultats')).toBeTruthy();
    await open('Version');
    expect(screen.getByRole('menuitemcheckbox', { name: 'v0.9.0' }).getAttribute('aria-checked')).toBe('true');
  });

  it('se ferme au clic ailleurs, sans changer le compte', async () => {
    setup();
    await open('Version');
    await userEvent.click(screen.getByRole('heading', { name: 'Fiches' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText('4 résultats')).toBeTruthy();
  });

  it('se ferme à Échap, sans que les autres écouteurs d’Échap le voient', async () => {
    setup();
    const other = vi.fn();
    document.addEventListener('keydown', other);
    await open('Version');
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', other);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(other).not.toHaveBeenCalled();
  });

  it('ouvrir un second menu ferme le premier', async () => {
    setup();
    await open('Version');
    await open('Priorité');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(screen.getByRole('menu', { name: 'Priorité' })).toBeTruthy();
  });

  it('re-cliquer son bouton referme le menu', async () => {
    setup();
    await open('Version');
    await open('Version');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
