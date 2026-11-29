/**
 * Demander une rétro depuis mission control (fiche 20261114131617010) : on coche des sprints, l'écran MONTRE
 * la commande, rien ne part avant « Confirmer », et la page dit « rétro demandée, en attente d'une
 * session ». Un sprint déjà relu ne se coche pas. Le daemon est simulé : on lit ce que l'écran lui envoie.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RetrosView } from './RetrosView.js';
import { retroRequestCommand, sprintChoices } from './demandeRetro.js';
import type { RetroCapture } from './retroCaptures.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sprint = (slug: string, numero: number, over: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  fichier: `docs/sprints/2026-11-04-sprint-${slug}.md`,
  jour: '2026-11-04',
  fin: null,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: 0,
  numero,
  but: `But ${slug}`,
  ...over,
});

const FILE = 'docs/captures/2026-11-04-retro-x.md';
const capture: RetroCapture = {
  file: FILE,
  date: '2026-11-04',
  theme: 'Rétro des sprints 27-28',
  scope: 'les sprints 27 et 28',
  participants: [],
  sprints: ['relu'],
  actions: [],
};

const project: BoardProject = {
  ...(BOARD_DATA.vectorz as BoardProject),
  name: 'samplerz',
  lastSprints: [
    sprint('libre-a', 33, { retro: null }),
    sprint('libre-b', 32, { retro: null }),
    sprint('relu', 31, { retro: FILE }),
    // La méthode ne publie pas le lien rétro de celui-ci : il ne se coche pas.
    sprint('ancien', 5),
  ],
};

type Post = { url: string; body: unknown };

/** Le daemon : captures, alertes de la cloche, et la route de la demande (réponse réglable). */
function serve(opts: { alerts?: unknown[]; post?: { status: number; body: unknown } } = {}): Post[] {
  const posts: Post[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (url === '/api/retro-request') {
        posts.push({ url, body: JSON.parse(init?.body ?? 'null') });
        const answer = opts.post ?? { status: 200, body: { ok: true } };
        return { ok: answer.status === 200, status: answer.status, json: async () => answer.body };
      }
      if (url.startsWith('/api/now/')) {
        return { status: 200, json: async () => ({ state: 'ok', now: { alertes: opts.alerts ?? [], nonMesure: [] } }) };
      }
      return { status: 200, json: async () => ({ state: 'ok', retros: { captures: [capture], problems: [] } }) };
    }),
  );
  return posts;
}

const renderRetros = (p: BoardProject = project) =>
  render(<RetrosView project={p} openFile={null} onOpenChange={() => {}} />);

const ouvrir = async (): Promise<HTMLElement> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Lancer une rétro' }));
  return screen.getByRole('dialog', { name: 'Nouvelle rétro' });
};

describe('sprintChoices — ce qui se coche', () => {
  const t = (s: SprintSummary): string => s.slug;
  const sprints = [sprint('a', 1, { retro: null }), sprint('b', 2, { retro: FILE }), sprint('c', 3, { retro: null }), sprint('d', 4)];

  it('seul un sprint sans rétro, pas déjà demandé, se coche', () => {
    const choices = sprintChoices(sprints, [capture], new Set(['c']), t);
    expect(choices.map((c) => [c.slug, c.selectable])).toEqual([['a', true], ['b', false], ['c', false], ['d', false]]);
  });

  it('dit pourquoi : la rétro qui a relu, la demande en attente, le lien non publié', () => {
    const notes = sprintChoices(sprints, [capture], new Set(['c']), t).map((c) => c.note);
    expect(notes[0]).toBe('aucune capture ne le cite');
    expect(notes[1]).toBe('déjà relu : rétro du 2026-11-04');
    expect(notes[2]).toContain('déjà demandé');
    expect(notes[3]).toContain('non publiée');
  });
});

describe('retroRequestCommand', () => {
  it('est la commande que le serveur local lance, sans --root (qu’il ajoute)', () => {
    expect(retroRequestCommand(['a', 'b'])).toBe('ezk retro note "Rétro demandée : a, b" --type demande a b');
  });
});

describe('RetrosView — Lancer une rétro', () => {
  it('un sprint déjà relu est grisé et ne se coche pas ; ceux sans rétro se cochent', async () => {
    serve();
    renderRetros();
    const dialog = await ouvrir();
    const box = (name: RegExp): HTMLInputElement => within(dialog).getByRole('checkbox', { name }) as HTMLInputElement;
    expect(box(/Sprint 31/).disabled).toBe(true);
    expect(within(dialog).getByText(/déjà relu : rétro du 2026-11-04/)).toBeTruthy();
    expect(box(/Sprint 33/).disabled).toBe(false);
    await userEvent.click(box(/Sprint 31/));
    expect(box(/Sprint 31/).checked).toBe(false);
    expect(within(dialog).getByRole('button', { name: 'Lancer la rétro sur les sprints cochés' }).hasAttribute('disabled')).toBe(true);
  });

  it('montre les 12 sprints les plus récents, « Afficher plus » ouvre la suite', async () => {
    serve();
    const many = Array.from({ length: 30 }, (_, i) => sprint(`s${30 - i}`, 30 - i, { retro: null }));
    renderRetros({ ...project, lastSprints: many });
    const dialog = await ouvrir();
    expect(within(dialog).getAllByRole('checkbox')).toHaveLength(12);
    await userEvent.click(within(dialog).getByRole('button', { name: /Afficher plus \(12 sur 30 sprints\)/ }));
    expect(within(dialog).getAllByRole('checkbox')).toHaveLength(24);
  });

  it('montre la commande avant de la lancer : rien ne part avant « Confirmer »', async () => {
    const posts = serve();
    renderRetros();
    const dialog = await ouvrir();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Sprint 33/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Sprint 32/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lancer la rétro sur les sprints cochés' }));
    expect(within(dialog).getByText('ezk retro note "Rétro demandée : libre-a, libre-b" --type demande libre-a libre-b')).toBeTruthy();
    expect(within(dialog).getByText(/mission control ne lance pas la rétro/)).toBeTruthy();
    expect(posts).toEqual([]);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(posts).toEqual([]);
    expect(within(dialog).getByRole('checkbox', { name: /Sprint 33/ })).toBeTruthy();
  });

  it('« Confirmer » poste { projet, sprints } puis dit « rétro demandée, en attente d’une session » en nommant les sprints', async () => {
    const posts = serve();
    renderRetros();
    const dialog = await ouvrir();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Sprint 33/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lancer la rétro sur les sprints cochés' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
    expect(posts).toEqual([{ url: '/api/retro-request', body: { projet: 'samplerz', sprints: ['libre-a'] } }]);
    expect(await within(dialog).findByText('Rétro demandée, en attente d’une session.')).toBeTruthy();
    expect(within(dialog).getByText('Sprint 33 — But libre-a')).toBeTruthy();
    expect(within(dialog).getByText(/seulement déposé la demande/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }));
    const banner = screen.getByRole('region', { name: 'Rétro demandée' });
    expect(within(banner).getByText('Sprint 33 — But libre-a')).toBeTruthy();
    expect(within(banner).getByText(/une session la jouera/)).toBeTruthy();
  });

  it('un refus de la méthode s’affiche tel quel et ne laisse aucune demande en attente', async () => {
    serve({ post: { status: 400, body: { ok: false, error: 'sprint déjà relu : « libre-a »' } } });
    renderRetros();
    const dialog = await ouvrir();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Sprint 33/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lancer la rétro sur les sprints cochés' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
    expect(await within(dialog).findByText(/Demande refusée : sprint déjà relu/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer la fenêtre' }));
    expect(screen.queryByRole('region', { name: 'Rétro demandée' })).toBeNull();
  });

  it('une demande déjà publiée par la cloche s’affiche au chargement, et ses sprints ne se cochent plus', async () => {
    serve({
      alerts: [{ type: 'retro-demandee', id: 'd1', titre: 'Rétro demandée : libre-a', raison: 'r', decision: 'd', fichier: '', date: '2026-11-05', sprints: ['libre-a'] }],
    });
    renderRetros();
    const banner = await screen.findByRole('region', { name: 'Rétro demandée' });
    expect(within(banner).getByText('Sprint 33 — But libre-a')).toBeTruthy();
    const dialog = await ouvrir();
    expect((within(dialog).getByRole('checkbox', { name: /Sprint 33/ }) as HTMLInputElement).disabled).toBe(true);
    expect(within(dialog).getByText(/déjà demandé/)).toBeTruthy();
  });
});
