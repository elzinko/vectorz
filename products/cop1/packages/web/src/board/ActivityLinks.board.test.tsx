/**
 * Dans la coque : les pages d'activité se relient entre elles (fiche 20261129175150122). Chaque lien est
 * cliqué, puis on regarde ce que la page d'ARRIVÉE montre : le bon objet, et le même nombre que le lien
 * annonçait. (Au sprint 34, un lien « voir → » annonçait 1 fiche et ouvrait une liste vide : les tests
 * vérifiaient le filtre posé, pas la liste montrée.)
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Board from './Board.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardData, BoardProject, FicheDetail, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const fiche = (id: string, title: string, status: FicheDetail['status']): FicheDetail =>
  ({ id, title, prio: 'P2', status, ver: '', enclair: '', ctx: '', crit: [], verif: '', blocked: '' }) as FicheDetail;

const sprint = (slug: string, jour: string, numero: number, extra: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  fichier: `docs/sprints/${jour}-${slug}.md`,
  jour,
  fin: `${jour}T17:50:00.000Z`,
  dureeMs: 1_980_000,
  tokens: null,
  livrees: [],
  blocages: 0,
  numero,
  but: `But ${numero}`,
  ...extra,
});

const base = BOARD_DATA.vectorz as BoardProject;
const data: BoardData = {
  vectorz: {
    ...base,
    plan: { state: 'ok' },
    metrics: { ...base.metrics, sprints: 3 },
    // Quatre fiches citées par la session du 10 : deux montrées par Fiches, une parkée (masquée), une sans titre.
    fiches: {
      f1: fiche('f1', 'Une idée', 'idea'),
      f2: fiche('f2', 'Une livrée', 'done'),
      f3: fiche('f3', 'Une parkée', 'parked'),
    },
    lastSprints: [
      sprint('sprint-ouvert', '2026-11-29', 3, { branche: 'claude/session-ouverte' }),
      sprint('sprint-du-24', '2026-11-24', 2, { branche: 'feat/x', retro: 'docs/captures/2026-11-25-retro.md' }),
      sprint('sprint-du-10', '2026-11-10', 1, { retro: null }),
    ],
    pilotage: {
      milestones: [],
      sessions: [
        { date: '2026-11-24', title: 'Session du 24 novembre', file: 'docs/sessions/24.md', fiches: [], prs: [], branche: 'feat/x' },
        { date: '2026-11-10', title: 'Session du 10 novembre', file: 'docs/sessions/10.md', fiches: ['f1', 'f2', 'f3', 'f9'], prs: [] },
      ],
    },
  },
};

const RETRO = {
  captures: [
    {
      file: 'docs/captures/2026-11-25-retro.md',
      date: '2026-11-25',
      theme: 'La rétro du sprint 2',
      scope: 'le sprint 2',
      participants: [],
      sprints: ['sprint-du-24'],
      actions: [],
    },
  ],
  problems: [],
};

function serve(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const json = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
      if (url === '/api/board') return json(data);
      if (url.startsWith('/api/retros/')) return json({ state: 'ok', retros: RETRO });
      if (url.startsWith('/api/file/')) return json({ name: 'r.md', path: 'r.md', text: '# T\n\n## En clair\n\nBref.\n' });
      return { ok: false, status: 404, json: async () => ({}) };
    }),
  );
}

async function openPage(name: string): Promise<void> {
  serve();
  render(<Board />);
  await screen.findByRole('button', { name });
  await userEvent.click(screen.getByRole('button', { name }));
}

const rowOf = (title: string): HTMLElement => screen.getByRole('listitem', { name: `Ouvrir ${title}` });
const h2 = (name: string): Promise<HTMLElement> => screen.findByRole('heading', { level: 2, name });
const crumb = (): string => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent ?? '';

describe('Board — « rétro : faite » dans la liste Sprints', () => {
  it('ouvre la page de la rétro de ce sprint, et non le sprint', async () => {
    await openPage('Sprints');
    await userEvent.click(await within(rowOf('Sprint 2 — But 2')).findByRole('button', { name: 'rétro : faite' }));

    expect(await h2('La rétro du sprint 2')).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Rétros › La rétro du sprint 2');
    // La page montre le sprint relu : c'est bien la rétro de ce sprint.
    expect(screen.getByText(/Sprint 2 — But 2/)).toBeTruthy();
    expect(screen.queryByLabelText('Résumé du sprint')).toBeNull();
  });
});

describe('Board — « N fiches citées » sur la page d’une session', () => {
  it('ouvre Fiches avec exactement N résultats, la puce de la session, et la parkée masquée comme annoncé', async () => {
    await openPage('Sessions');
    await userEvent.click(rowOf('Session du 10 novembre'));
    const summary = screen.getByTestId('session-summary');
    const announced = Number(/(\d+) fiches? citées?/.exec(summary.textContent ?? '')?.[1]);
    expect(summary.textContent).toContain('2 fiches citées (sur 4 : 1 parkée, masquée dans la liste des Fiches, 1 sans titre publié)');
    await userEvent.click(within(summary).getByRole('button', { name: '2 fiches citées' }));

    expect(await h2('Fiches')).toBeTruthy();
    // Ce que la page MONTRE : le compte de la page, les lignes, la puce.
    expect(screen.getByText(`${announced} résultats`)).toBeTruthy();
    const shown = ['Une idée', 'Une livrée'].filter((t) => screen.queryByText(t) !== null);
    expect(shown).toHaveLength(announced);
    expect(screen.queryByText('Une parkée')).toBeNull();
    expect(screen.getByText('citées par Session du 10 novembre')).toBeTruthy();
    expect(screen.getByText('parkée : masquée')).toBeTruthy();

    // Retirer la puce de masquage montre la parkée : la 3e fiche citée qui a un titre.
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre parkée : masquée' }));
    expect(screen.getByText('3 résultats')).toBeTruthy();
    expect(screen.getByText('Une parkée')).toBeTruthy();
  });
});

describe('Board — la session d’un sprint, dans les deux sens', () => {
  it('le lien de session de la liste ouvre CETTE session, qui liste ce sprint ; la carte de la page du sprint ouvre la même', async () => {
    await openPage('Sprints');
    // Sprint du 24 : branche feat/x, rangé par la session du 24, pas par la première de la liste ni par la liste Sessions.
    await userEvent.click(within(rowOf('Sprint 2 — But 2')).getByRole('button', { name: 'session feat/x' }));
    expect(await h2('Session du 24 novembre')).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Sessions › Session du 24 novembre');
    const tiles = (): string[] => Array.from(document.querySelectorAll('.sess-tile-title')).map((t) => t.textContent ?? '');
    expect(tiles()).toEqual(['Sprint 2 — But 2']);

    // Retour : la tuile du sprint rouvre sa page, dont la carte « Session » rouvre la même session.
    await userEvent.click(screen.getByLabelText('Ouvrir Sprint 2 — But 2'));
    expect(await h2('Sprint 2 — But 2')).toBeTruthy();
    const card = within(screen.getByRole('heading', { name: /^Session/ }).closest('section') as HTMLElement).getByLabelText('Ouvrir Session du 24 novembre');
    await userEvent.click(card);
    expect(await h2('Session du 24 novembre')).toBeTruthy();
    expect(tiles()).toEqual(['Sprint 2 — But 2']);
  });

  it('un sprint rangé par la période (sans branche) ouvre la session de sa période, pas une autre', async () => {
    await openPage('Sprints');
    await userEvent.click(within(rowOf('Sprint 1 — But 1')).getByRole('button', { name: 'session du 2026-11-10' }));
    expect(await h2('Session du 10 novembre')).toBeTruthy();
    expect(Array.from(document.querySelectorAll('.sess-tile-title')).map((t) => t.textContent)).toEqual(['Sprint 1 — But 1']);
  });

  it('un sprint qu’aucune session publiée ne réclame garde sa session en texte, sans lien mort', async () => {
    await openPage('Sprints');
    const row = rowOf('Sprint 3 — But 3');
    expect(within(row).getByText('session claude/session-ouverte')).toBeTruthy();
    expect(within(row).queryByRole('button', { name: /session/ })).toBeNull();
    await userEvent.click(row);
    const bloc = (await screen.findByRole('heading', { name: /^Session/ })).closest('section') as HTMLElement;
    expect(bloc.textContent).toContain('aucune session publiée ne range ce sprint');
    expect(bloc.querySelector('[data-openable]')).toBeNull();
  });
});
