/**
 * Dans la coque : une ligne de la cloche ouvre la page de son objet, et cette page MONTRE bien cet objet
 * (fiche 20261129175152332). Le test clique la ligne, puis lit la page ouverte et son fil d'Ariane.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Board from './Board.js';
import type { NowAlert } from './nowAlerts.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardData, BoardProject, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const alert = (over: Partial<NowAlert>): NowAlert => ({
  type: 'fiche-bloquee',
  id: 'x',
  titre: 'x',
  raison: 'raison',
  decision: 'décision',
  fichier: '',
  date: '2026-11-20',
  ...over,
});

const SPRINT: SprintSummary = {
  slug: '2026-11-20-le-menu-suit-la-maquette',
  fichier: 'docs/sprints/2026-11-20-le-menu-suit-la-maquette.md',
  jour: '2026-11-20',
  fin: null,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: null,
  numero: 93,
  but: 'Le menu suit la maquette',
};

const CAPTURE = {
  file: 'docs/captures/2026-11-24-retro-sprints-29-30.md',
  date: '2026-11-24',
  theme: 'Rétro des sprints 29 et 30',
  scope: 'Les sprints 29 et 30',
  participants: ['po'],
  actions: [{ proposition: 'Préparer sans coder', kind: 'regle', by: ['po'], status: '⏳', decision: '' }],
};

const ALERTES: NowAlert[] = [
  alert({ type: 'version-a-poser', id: 'depuis-v0.23.0', titre: 'Poser une version', date: '' }),
  alert({ type: 'sprint-sans-retro', id: SPRINT.slug, titre: 'Sprint 93 sans rétro' }),
  alert({ type: 'proposition-retro', id: `${CAPTURE.file}#1`, titre: 'Préparer sans coder', fichier: CAPTURE.file }),
];

async function openBell(): Promise<HTMLElement> {
  const vectorz = BOARD_DATA.vectorz as BoardProject;
  const data: BoardData = { ...BOARD_DATA, vectorz: { ...vectorz, lastSprints: [SPRINT] } };
  // Le daemon répond avant le montage : la cloche lit ses alertes dès qu'elle apparaît.
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url === '/api/board'
        ? data
        : url.startsWith('/api/now/')
          ? { state: 'ok', now: { alertes: ALERTES, nonMesure: [] } }
          : url.startsWith('/api/retros/')
            ? { state: 'ok', retros: { captures: [CAPTURE], problems: [] } }
            : { state: 'unavailable', reason: 'non servi par ce test' };
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
  render(<Board />);
  await screen.findByRole('button', { name: 'Fiches' });
  await userEvent.click(screen.getByRole('button', { name: 'Alertes' }));
  return screen.findByRole('dialog', { name: 'Alertes' });
}
const crumb = (): string => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent ?? '';

describe('Board — la cloche ouvre la page de l’objet', () => {
  it('« version à poser » ouvre la page Versions', async () => {
    const panel = await openBell();
    await userEvent.click(await within(panel).findByRole('button', { name: /^(?!Fermer).*Poser une version/ }));
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: 'Versions' })).toBeTruthy();
    expect(crumb()).toContain('Versions');
  });

  it('« sprint sans rétro » ouvre la page de ce sprint', async () => {
    const panel = await openBell();
    await userEvent.click(await within(panel).findByRole('button', { name: /^(?!Fermer).*Sprint 93 sans rétro/ }));
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: /Le menu suit la maquette/ })).toBeTruthy();
  });

  it('« proposition de rétro » ouvre la page de la rétro qui la porte', async () => {
    const panel = await openBell();
    await userEvent.click(await within(panel).findByRole('button', { name: /^(?!Fermer).*Préparer sans coder/ }));
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: 'Rétro des sprints 29 et 30' })).toBeTruthy();
    expect(await screen.findByText(/1 · Préparer sans coder/)).toBeTruthy();
  });
});
