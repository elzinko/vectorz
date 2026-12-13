/**
 * « Afficher » dans le board (fiche 20261128093846710) : depuis la page d'un sprint, d'une rétro, d'une
 * session ou l'annuaire, le bouton ouvre la page du fichier rendu en Markdown ; le fil d'Ariane ramène
 * à la page d'où l'on vient. Un chemin que la méthode ne publie pas ne donne aucun bouton : la ligne
 * dit « non publié ».
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Board from './Board.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardData, BoardProject } from './types.js';
import { openAnnuaire } from './testing/openAnnuaire.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const base = BOARD_DATA.vectorz as BoardProject;
const data: BoardData = {
  vectorz: {
    ...base,
    plan: { state: 'ok' },
    lastSprints: [
      {
        slug: 'le-sprint',
        fichier: 'docs/sprints/2026-11-24-le-sprint.md',
        jour: '2026-11-24',
        fin: '2026-11-24T17:50:00.000Z',
        dureeMs: 1_980_000,
        tokens: null,
        livrees: [],
        blocages: 0,
      },
    ],
    pilotage: {
      milestones: [],
      sessions: [
        {
          date: '2026-11-04',
          title: 'Session du 4 novembre',
          file: 'docs/sessions/2026-11-04-run.md',
          fiches: [],
          prs: [],
        },
      ],
    },
  },
};

const RETRO = {
  captures: [
    {
      file: 'docs/captures/2026-11-04-retro.md',
      date: '2026-11-04',
      theme: 'La rétro du 4 novembre',
      scope: 'un périmètre',
      participants: [],
      actions: [],
    },
  ],
  problems: [],
};

const HELP = {
  commandes: [],
  skills: [
    { id: 'ezk-sprint', description: 'Chef d’atelier', sousCommandes: [], fichier: 'products/mega-city/skills/ezk-sprint/SKILL.md', etage: 'x', famille: null },
    { id: 'ezk-sans', description: 'Sans chemin', sousCommandes: [], fichier: null, etage: 'x', famille: null },
  ],
  agents: [{ id: 'ezk-dev', description: 'Dev TDD', fichier: 'products/mega-city/agents/ezk-dev.md', etage: 'x', famille: null, modele: 'm', effort: 'high' }],
};

const METRIC_FILE = 'products/mega-city/metrics/tuyau-sans-pipefail.yml';
const MESURES = {
  releve: { date: '2026-12-13T15:12:01+01:00', contexte: 'cloture' },
  promesses: [],
  metriques: [
    {
      id: 'tuyau-sans-pipefail',
      en_clair: 'Les commandes en tuyau sans pipefail.',
      sonde: 'transcripts',
      couche: 'methode',
      fichier: METRIC_FILE,
      promesses: [],
      fenetre: { depuis: '2026-12-12', jusqu_a: '2026-12-13' },
      valeur: 2,
      sans_donnee: null,
    },
  ],
  a_outiller: [],
  captures_illisibles: [],
};

/** Un daemon simulé : le board, les rétros, l'annuaire, la loi, et la lecture d'un fichier. */
function serve(files: Record<string, { status: number; body: unknown }> = {}) {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    calls.push(url);
    const json = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body });
    if (url === '/api/board') return json(200, data);
    if (url.startsWith('/api/retros/')) return json(200, { state: 'ok', retros: RETRO });
    if (url.startsWith('/api/help/')) return json(200, { state: 'ok', help: HELP });
    if (url.startsWith('/api/law/')) return json(200, { state: 'unavailable', reason: 'pas de loi' });
    if (url.startsWith('/api/mesures/')) return json(200, { state: 'ok', mesures: MESURES });
    if (url.startsWith('/api/file/')) {
      const path = new URL(url, 'http://x').searchParams.get('path') ?? '';
      return json(files[path]?.status ?? 404, files[path]?.body ?? { error: 'introuvable', message: 'Ce fichier n’existe pas.' });
    }
    return json(404, {});
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

const doc = (name: string, text: string) => ({ status: 200, body: { name, path: name, text } });

async function openBoard(): Promise<void> {
  render(<Board />);
  await screen.findByRole('button', { name: 'Sprints' });
}

const crumb = (): HTMLElement => screen.getByRole('navigation', { name: "Fil d'Ariane" });

describe('« Afficher » depuis un sprint', () => {
  it('ouvre le compte rendu rendu en Markdown, et le fil d’Ariane ramène au sprint', async () => {
    serve({ 'docs/sprints/2026-11-24-le-sprint.md': doc('2026-11-24-le-sprint.md', '# Compte rendu\n\n- une ligne') });
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Sprints' }));
    await userEvent.click(await screen.findByLabelText('Ouvrir le-sprint'));
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Compte rendu' })).toBeTruthy();
    expect(screen.getByRole('listitem').textContent).toBe('une ligne');
    expect(within(crumb()).getByText('2026-11-24-le-sprint.md')).toBeTruthy();

    // Le fil ramène au sprint d'où l'on vient, pas à la liste.
    await userEvent.click(within(crumb()).getAllByRole('button').at(-1) as HTMLElement);
    expect(screen.queryByRole('heading', { level: 1, name: 'Compte rendu' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Afficher' })).toBeTruthy();
  });
});

describe('« Afficher » depuis une rétro', () => {
  it('ouvre la capture rendue, et le fil ramène à la rétro', async () => {
    serve({ 'docs/captures/2026-11-04-retro.md': doc('2026-11-04-retro.md', '## Les faits\n\ntexte de la capture') });
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Rétros' }));
    await userEvent.click(await screen.findByRole('listitem', { name: /Ouvrir La rétro du 4 novembre/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));

    expect(await screen.findByRole('heading', { level: 2, name: '2026-11-04-retro.md' })).toBeTruthy();
    expect(screen.getByText('texte de la capture')).toBeTruthy();

    await userEvent.click(within(crumb()).getAllByRole('button').at(-1) as HTMLElement);
    expect(screen.getByRole('button', { name: 'Afficher' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'La rétro du 4 novembre' })).toBeTruthy();
  });
});

describe('« Afficher » depuis une session', () => {
  it('ouvre le récit rendu, et le fil ramène à la session', async () => {
    serve({ 'docs/sessions/2026-11-04-run.md': doc('2026-11-04-run.md', '# Le récit\n\n**en gras**') });
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Sessions' }));
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Session du 4 novembre' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir le récit complet' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Le récit' })).toBeTruthy();

    await userEvent.click(within(crumb()).getAllByRole('button').at(-1) as HTMLElement);
    expect(screen.getByRole('button', { name: 'Ouvrir le récit complet' })).toBeTruthy();
  });
});

describe('« Afficher » sur la page d’une compétence', () => {
  it('ouvre son SKILL.md de la méthode, et le fil ramène à la page de la compétence ; sans chemin publié, la ligne le dit', async () => {
    const calls = serve({ 'products/mega-city/skills/ezk-sprint/SKILL.md': doc('SKILL.md', '# Chef d’atelier') });
    await openBoard();
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir /ezk-sans' }));
    await screen.findByRole('heading', { level: 2, name: '/ezk-sans' });
    expect(screen.queryByRole('button', { name: 'Afficher' })).toBeNull();
    expect(screen.getByText('Fichier').closest('.row')?.textContent).toContain('non publié');

    await userEvent.click(within(crumb()).getByRole('button', { name: 'L’annuaire' }));
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir /ezk-sprint' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Afficher' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Chef d’atelier' })).toBeTruthy();
    expect(calls.some((u) => u.includes('base=methode'))).toBe(true);

    await userEvent.click(within(crumb()).getAllByRole('button').at(-1) as HTMLElement);
    expect(await screen.findByRole('heading', { level: 2, name: '/ezk-sprint' })).toBeTruthy();
  });
});

describe('« Afficher » sur la page d’un agent', () => {
  it('ouvre le fichier de l’agent avec la base méthode', async () => {
    const calls = serve({ 'products/mega-city/agents/ezk-dev.md': doc('ezk-dev.md', '# Dev TDD') });
    await openBoard();
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('tab', { name: /^Agents/ }));
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir ezk-dev' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Afficher' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Dev TDD' })).toBeTruthy();
    expect(calls.some((u) => u.includes('ezk-dev.md') && u.includes('base=methode'))).toBe(true);
  });
});

describe('un fichier qui ne se lit pas', () => {
  it('affiche la phrase du refus, jamais une page vide', async () => {
    serve({});
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Sprints' }));
    await userEvent.click(await screen.findByLabelText('Ouvrir le-sprint'));
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Ce fichier n’existe pas.');
  });
});

describe('Une métrique depuis la page Mesures (fiche 20261212140709423)', () => {
  it('ouvre sa déclaration YAML en bloc de code ; le fil d’Ariane dit Projets › vectorz › Mesures › le fichier', async () => {
    const calls = serve({ [METRIC_FILE]: doc('tuyau-sans-pipefail.yml', 'id: tuyau-sans-pipefail\nsonde: transcripts\n') });
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Mesures' }));
    await userEvent.click(await screen.findByLabelText('Ouvrir la déclaration de tuyau-sans-pipefail'));
    expect((await screen.findByLabelText('Texte du fichier')).textContent).toBe('id: tuyau-sans-pipefail\nsonde: transcripts\n');
    expect(calls).toContain(`/api/file/vectorz?path=${encodeURIComponent(METRIC_FILE)}&base=methode`);
    expect([...crumb().querySelectorAll('.crumb-item')].map((c) => c.textContent?.replace(/›/g, '').trim())).toEqual([
      'Projets',
      'vectorz',
      'Mesures',
      'tuyau-sans-pipefail.yml',
    ]);
  });
});
