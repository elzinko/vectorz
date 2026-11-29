/**
 * Page « Projets » (fiche 20261126170000102) : une carte par projet, rien d'autre.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FleetView } from './FleetView.js';
import type { BoardData, BoardProject } from './types.js';

afterEach(cleanup);

const project = (name: string): BoardProject => ({
  name,
  desc: '',
  live: false,
  funnel: { idea: 0, ready: 2, wip: 0, unversioned: 0, parked: 0 },
  metrics: { done: 10, tokens: '', temps: '', perFiche: '', sprints: '—', runs: 0, retros: '—' },
  versions: { current: null, upcoming: [], past: [] },
  runs: {},
});

const DATA: BoardData = { vectorz: project('vectorz'), muti: project('muti') };

describe('FleetView', () => {
  it('s’intitule « Projets » et montre une carte par projet', () => {
    render(<FleetView projects={DATA} onOpenProject={() => {}} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Projets' })).toBeTruthy();
    expect(screen.getAllByLabelText('Depuis le début')).toHaveLength(2);
    expect(screen.getAllByRole('group', { name: 'Dernier sprint' })).toHaveLength(2);
  });

  it('le « + » à côté du titre ouvre l’ajout d’un projet ; sans lui, pas de « + »', async () => {
    const onAddProject = vi.fn();
    const { rerender } = render(<FleetView projects={DATA} onOpenProject={() => {}} onAddProject={onAddProject} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un projet' }));
    expect(onAddProject).toHaveBeenCalledTimes(1);
    rerender(<FleetView projects={DATA} onOpenProject={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Ajouter un projet' })).toBeNull();
  });

  it('le nom d’un projet l’ouvre', async () => {
    const onOpenProject = vi.fn();
    render(<FleetView projects={DATA} onOpenProject={onOpenProject} />);
    await userEvent.click(screen.getByRole('button', { name: 'muti' }));
    expect(onOpenProject).toHaveBeenCalledWith('muti');
  });

  it('la tuile d’un projet ouvre SON objet : le nom du projet de la carte cliquée suit', async () => {
    const onOpenTile = vi.fn();
    const sprint = { slug: 'le-sprint', fichier: 'docs/sprints/x.md', jour: '2026-11-28', fin: null, dureeMs: null, tokens: null, livrees: [], blocages: null };
    const data: BoardData = { vectorz: project('vectorz'), muti: { ...project('muti'), lastSprints: [sprint] } };
    render(<FleetView projects={data} onOpenProject={() => {}} onOpenTile={onOpenTile} />);
    const muti = within(screen.getByLabelText('Projet muti'));
    await userEvent.click(within(muti.getByRole('group', { name: 'Dernier sprint' })).getByRole('button'));
    expect(onOpenTile).toHaveBeenCalledWith('muti', { kind: 'sprint', slug: 'le-sprint' });
  });

  it('les totaux « depuis le début » somment les comptes publiés ; le survol dit le détail par projet', () => {
    const data: BoardData = {
      vectorz: { ...project('vectorz'), metrics: { ...project('vectorz').metrics, done: 379, sprints: 55, retros: 41 } },
      muti: { ...project('muti'), metrics: { ...project('muti').metrics, done: 118, sprints: 3, retros: 5 } },
    };
    render(<FleetView projects={data} onOpenProject={() => {}} />);
    const totals = within(screen.getByLabelText('Totaux depuis le début'));
    expect(totals.getByText('497').parentElement?.textContent).toBe('497 livrées');
    expect(totals.getByText('58').parentElement?.textContent).toBe('58 sprints');
    expect(totals.getByText('46').parentElement?.textContent).toBe('46 rétros');
    expect(totals.getByText('497').parentElement?.getAttribute('title')).toBe('vectorz : 379 · muti : 118');
  });

  it('un projet qui ne publie pas un compte ne compte pas pour zéro : « + » et le survol dit lequel manque', () => {
    const data: BoardData = {
      vectorz: { ...project('vectorz'), metrics: { ...project('vectorz').metrics, sprints: 55 } },
      muti: project('muti'),
    };
    render(<FleetView projects={data} onOpenProject={() => {}} />);
    const totals = within(screen.getByLabelText('Totaux depuis le début'));
    expect(totals.getByText('55+').parentElement?.getAttribute('title')).toBe(
      'vectorz : 55 · muti : non publié — « + » : muti ne publie pas ce compte',
    );
    expect(totals.getByText('—').parentElement?.textContent).toBe('— rétros');
  });

  it('la pastille d’alertes d’un projet montre SON nombre publié, rien sans alerte, et ouvre sa vue d’ensemble', async () => {
    const alerte = (id: string) => ({ type: 'fiche-bloquee', id, titre: id, raison: 'r', decision: 'd', fichier: 'f', date: '' });
    const nowOf: Record<string, unknown[]> = { vectorz: [alerte('a'), alerte('b'), alerte('c')], muti: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const name = decodeURIComponent(url.split('/').pop() ?? '');
        return url.startsWith('/api/now/')
          ? { status: 200, json: async () => ({ state: 'ok', now: { alertes: nowOf[name], nonMesure: [] } }) }
          : { status: 200, json: async () => ({ state: 'unavailable', reason: 'x' }) };
      }),
    );
    const onOpenProject = vi.fn();
    render(<FleetView projects={DATA} onOpenProject={onOpenProject} />);
    const pill = await screen.findByTitle('3 alertes publiées pour vectorz');
    expect(pill.textContent).toBe('3');
    expect(within(screen.getByLabelText('Projet muti')).queryByTitle(/alertes? publiée/)).toBeNull();
    await userEvent.click(pill);
    expect(onOpenProject).toHaveBeenCalledWith('vectorz');
    vi.unstubAllGlobals();
  });

  it('sans lecture des alertes, la pastille ne montre ni « 0 » ni valeur inventée', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ state: 'unavailable', reason: 'ezk trop ancien' }) })));
    render(<FleetView projects={DATA} onOpenProject={() => {}} />);
    await Promise.resolve();
    expect(screen.queryByTitle(/alertes? publiée/)).toBeNull();
    vi.unstubAllGlobals();
  });

  it('ne montre ni session ni ligne « aucune session »', () => {
    const { container } = render(<FleetView projects={DATA} onOpenProject={() => {}} />);
    expect(container.textContent).not.toMatch(/session/i);
  });
});
