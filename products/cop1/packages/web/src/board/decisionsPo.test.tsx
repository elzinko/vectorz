/**
 * La pastille « décisions PO » dit la même chose aux trois endroits (fiche 20261129175143477) : la liste
 * Rétros, la page d'une rétro et la carte « Dernière rétro ». Les données font DIFFÉRER « tranchées » (3) et
 * « en attente » (2) : un écran qui compterait l'autre état se trahit.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectCard } from './ProjectCard.js';
import { RetrosView } from './RetrosView.js';
import type { RetroAction, RetroCapture } from './retroCaptures.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = { ...(BOARD_DATA.vectorz as BoardProject), name: 'samplerz' };
const FILE = 'docs/captures/2026-11-04-retro-a.md';
const action = (status: RetroAction['status']): RetroAction => ({
  proposition: 'p',
  kind: 'regle',
  by: [],
  status,
  decision: status === '⏳' ? '' : 'ok',
  date: status === '⏳' ? undefined : '2026-11-05',
});
const capture = (file: string, date: string, theme: string, statuses: RetroAction['status'][]): RetroCapture => ({
  file,
  date,
  theme,
  scope: 's',
  participants: [],
  actions: statuses.map(action),
});
const ATTEND = capture(FILE, '2026-11-04', 'Rétro qui attend', ['✅', '✅', '❌', '⏳', '⏳']);
const SOLDEE = capture('docs/captures/2026-10-01-retro-b.md', '2026-10-01', 'Rétro soldée', ['✅', '❌']);

const serve = (captures: RetroCapture[]): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.startsWith('/api/file/')
        ? { status: 404, json: async () => ({ message: 'introuvable' }) }
        : { status: 200, json: async () => ({ state: 'ok', retros: { captures, problems: [] } }) },
    ),
  );
};

const tile = () => within(screen.getByLabelText(/^(Ouvrir )?Dernière rétro( :|$)/));

describe('la pastille « décisions PO » : un seul compte', () => {
  it('la liste, la page et la carte disent 2 pour une rétro à 3 tranchées et 2 en attente', async () => {
    serve([ATTEND, SOLDEE]);
    const list = render(<RetrosView project={project} openFile={null} onOpenChange={() => undefined} />);
    const rows = await screen.findAllByRole('listitem');
    expect(within(rows[0] as HTMLElement).getByText('2 décisions PO')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).queryByText(/décision/)).toBeNull();
    list.unmount();

    render(<RetrosView project={project} openFile={FILE} onOpenChange={() => undefined} />);
    expect(await screen.findByText('2 décisions PO')).toBeTruthy();
    cleanup();

    render(<ProjectCard project={project} />);
    expect(await tile().findByText('2 décisions PO')).toBeTruthy();
  });

  it('la pastille porte la même info-bulle aux trois endroits', async () => {
    serve([ATTEND]);
    const list = render(<RetrosView project={project} openFile={null} onOpenChange={() => undefined} />);
    const inList = (await screen.findByText('2 décisions PO')).getAttribute('title');
    list.unmount();
    render(<RetrosView project={project} openFile={FILE} onOpenChange={() => undefined} />);
    const inPage = (await screen.findByText('2 décisions PO')).getAttribute('title');
    cleanup();
    render(<ProjectCard project={project} />);
    const inTile = (await tile().findByText('2 décisions PO')).getAttribute('title');
    expect(inList).toBeTruthy();
    expect(inPage).toBe(inList);
    expect(inTile).toBe(inList);
  });
});
