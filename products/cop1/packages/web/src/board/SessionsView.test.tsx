/**
 * Les pages Sessions et Une session (fiche 20261124111116042) : en cours depuis le journal, closes
 * depuis les récits, rangement par période dit à l'écran, fil en clair sans identifiant technique,
 * et le sprint qui s'ouvre sur sa page.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { momentPhrase } from './momentPhrase.js';
import { SessionsView } from './SessionsView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardChantier, BoardProject, FicheDetail, SprintSummary } from './types.js';

afterEach(cleanup);

const chantiers: BoardChantier[] = [
  {
    key: 'board:v0.24.0',
    name: 'board:v0.24.0',
    state: 'live',
    age: 'il y a 2 min',
    merged: [],
    sessions: [
      {
        id: 's-live',
        label: 'claude/run-carte',
        state: 'live',
        startedAt: '2026-11-24T20:19:11Z',
        lastAt: '2026-11-24T21:00:00Z',
        events: [
          { when: 'il y a 2 min', kind: 'gate', title: 'Jalon sprint-pages-objectifs-checkpoint' },
          { when: 'il y a 1 h', kind: 'lancement', title: 'Run démarré' },
        ],
      },
    ],
  },
  {
    key: 'carte:v0.23.0',
    name: 'carte:v0.23.0',
    state: 'done',
    age: 'il y a 5 j',
    merged: [],
    sessions: [
      {
        id: 's-old',
        label: 'feat/carte',
        state: 'done',
        startedAt: '2026-11-17T09:00:00Z',
        lastAt: '2026-11-17T12:50:00Z',
        events: [{ when: 'il y a 7 j', kind: 'lancement', title: 'Run démarré' }],
      },
    ],
  },
];

const sprint = (slug: string, jour: string, over: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  fichier: `docs/sprints/${jour}-sprint-${slug}.md`,
  jour,
  fin: `${jour}T12:00:00Z`,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: null,
  ...over,
});

const project: BoardProject = {
  ...(BOARD_DATA.vectorz as BoardProject),
  plan: { state: 'ok' },
  chantiers,
  lastSprints: [sprint('carte-lisible', '2026-11-17')],
  pilotage: {
    milestones: [],
    sessions: [
      { date: '2026-11-19', title: 'Session du 17 au 19 novembre', file: 'docs/sessions/2026-11-19-run.md', fiches: [], prs: ['12'] },
      { date: '2026-11-04', title: 'Session du 4 novembre', file: 'docs/sessions/2026-11-04-run.md', fiches: [], prs: [] },
    ],
  },
};
const now = new Date('2026-11-24T21:00:00Z');
const handlers = { onOpenFiche: () => {}, onOpenSprint: () => {}, onViewRun: () => {} };

describe('SessionsView — la liste', () => {
  it('montre la session en cours, lue dans le journal, avec son dernier moment en clair', () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    const block = screen.getByText('En cours').closest('section') as HTMLElement;
    expect(block.textContent).toContain('claude/run-carte');
    expect(block.textContent).toContain('dernier moment : Fin de sprint : pages objectifs');
    expect(block.textContent).not.toContain('checkpoint');
    expect(block.textContent).toContain('depuis 2026-11-24 20:19');
    expect(block.textContent).toContain('claude/run-carte');
    expect(block.querySelector('.chip')?.textContent).toBe('en cours');
  });

  it('une ligne par session : pastille, titre, puis date · branche · lancements · sprints ; ce qui n’est pas publié est omis, jamais 0', () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]?.textContent).toBe('closeSession du 17 au 19 novembre2026-11-19 · 1 lancement · 1 sprintclose');
    expect(rows[1]?.textContent).toBe('closeSession du 4 novembre2026-11-04close');
    expect(screen.queryByText('non publié')).toBeNull();
    expect(screen.queryByText(/Rangés par la branche/)).toBeNull();
    expect(screen.getByLabelText(/Aide : Non publié par la méthode.*Rangés par la branche/)).toBeTruthy();
  });

  it('aucune cellule ne dit « 0 » pour ce que la méthode ne publie pas', () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    const text = screen.getAllByRole('listitem').map((r) => r.textContent).join('|');
    expect(text).not.toMatch(/\b0 (lancement|sprint)/);
  });

  it('la recherche et le filtre de branche réduisent la liste', async () => {
    const withBranch: BoardProject = {
      ...project,
      pilotage: {
        milestones: [],
        sessions: [
          { date: '2026-11-19', title: 'Session carte', file: 'a.md', fiches: [], prs: [], branche: 'feat/carte' },
          { date: '2026-11-04', title: 'Session objectifs', file: 'b.md', fiches: [], prs: [], branche: 'main' },
        ],
      },
    };
    render(<SessionsView project={withBranch} {...handlers} now={now} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher une session' }), 'objectifs');
    expect(screen.getByRole('status').textContent).toBe('1 sur 2 sessions');
    await userEvent.clear(screen.getByRole('searchbox', { name: 'Rechercher une session' }));
    await userEvent.click(within(screen.getByRole('group', { name: 'Branche' })).getByRole('button', { name: 'feat/…' }));
    expect(screen.getByRole('status').textContent).toBe('1 sur 2 sessions');
    expect(screen.getAllByRole('listitem')[0]?.textContent).toContain('feat/carte');
  });

  it('sans branche publiée, pas de filtre de branche sans objet', () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    expect(screen.queryByRole('group', { name: 'Branche' })).toBeNull();
  });

  it('« Afficher plus » ne paraît que s’il reste des sessions, avec le compteur à droite', async () => {
    const many: BoardProject = {
      ...project,
      pilotage: {
        milestones: [],
        sessions: Array.from({ length: 25 }, (_, i) => ({
          date: `2026-10-${String(i + 1).padStart(2, '0')}`,
          title: `Session ${i + 1}`,
          file: `s${i}.md`,
          fiches: [],
          prs: [],
        })),
      },
    };
    render(<SessionsView project={many} {...handlers} now={now} />);
    expect(screen.getAllByRole('listitem').length).toBe(20);
    expect(screen.getByText('1 en cours · 25 closes')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(screen.getAllByRole('listitem').length).toBe(25);
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('le filtre par période réduit la liste', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('button', { name: '7 jours' }));
    expect(screen.getByRole('status').textContent).toBe('1 sur 2 sessions');
  });
});

describe('SessionsView — la page d’une session', () => {
  it('montre en-tête, lancements, fil en clair, sprints et récit ; le sprint s’ouvre sur sa page', async () => {
    const onOpenSprint = vi.fn();
    const onViewRun = vi.fn();
    render(<SessionsView project={project} {...handlers} onOpenSprint={onOpenSprint} onViewRun={onViewRun} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByText(/PR : #12/)).toBeTruthy();
    expect(screen.getByText(/feat\/carte · 2026-11-17 09:00 → 12:50 · 0 fin de sprint · 0 question posée/)).toBeTruthy();
    expect(screen.getByText('Le fil — 1 moment')).toBeTruthy();
    await userEvent.click(screen.getByLabelText('Ouvrir carte-lisible'));
    expect(onOpenSprint).toHaveBeenCalledWith('carte-lisible');
    // La ligne du lancement est la seule cible : plus de bouton « Voir le lancement » dedans.
    expect(screen.queryByRole('button', { name: 'Voir le lancement' })).toBeNull();
    await userEvent.click(screen.getByLabelText(/^Ouvrir le lancement /));
    expect(onViewRun).toHaveBeenCalledWith('carte:v0.23.0');
  });

  it('une session plus ancienne que les sprints publiés n’en montre aucun, et le dit', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 4 novembre' }));
    expect(screen.getAllByText('non publié pour cette période')).toHaveLength(3);
    expect(screen.getByText('Le fil — non publié')).toBeTruthy();
    expect(screen.queryByText(/Le fil — 0/)).toBeNull();
  });

  const recit = '# Récit\n\n## En clair\n\nLa **carte** zoomable, voir `ezk`.\n\n## Ce qui a été fait\n\nFusion.\n';
  const stubFile = (status: number, body: object): void => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status, json: async () => body })));
  };
  const withHeader: BoardProject = {
    ...project,
    lastSprints: [sprint('ancien', '2026-11-16'), sprint('carte-lisible', '2026-11-17')],
    pilotage: {
      milestones: [],
      sessions: [
        {
          date: '2026-11-19',
          title: 'Session du 17 au 19 novembre',
          file: 'docs/sessions/r.md',
          fiches: ['f1'],
          prs: [],
          branche: 'feat/carte',
          debut: '2026-11-17T08:30:00Z',
          fin: '2026-11-19T09:43:00Z',
          dureeMs: 3 * 3_600_000,
          sprints: [3, 4],
        },
      ],
    },
  };

  it('les cinq blocs paraissent dans l’ordre, l’en-tête en clair', async () => {
    stubFile(200, { name: 'r.md', text: recit });
    render(<SessionsView project={withHeader} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const heads = Array.from(document.querySelectorAll('.card > h3')).map((h) => h.textContent ?? '');
    const order = ['Lancements', 'Le fil', 'Sprints', 'Le récit', 'Les fiches citées'].map((k) => heads.findIndex((h) => h.startsWith(k)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const summary = screen.getByTestId('session-summary').textContent ?? '';
    expect(summary).toContain('branche : feat/carte');
    expect(summary).toContain('durée : 3 h 00');
    expect(summary).toContain('ouverte le 2026-11-17 08:30');
    expect(summary).toContain('close le 2026-11-19 09:43');
    expect(summary).toContain('1 fiche citée');
  });

  it('les sprints que la session publie sont ceux qu’elle montre, du plus récent, et leur plage s’écrit', async () => {
    stubFile(200, { name: 'r.md', text: recit });
    const numbered: BoardProject = {
      ...withHeader,
      lastSprints: [sprint('a', '2026-11-16', { numero: 3 }), sprint('b', '2026-11-17', { numero: 4 }), sprint('c', '2026-11-17', { numero: 9 })],
    };
    render(<SessionsView project={numbered} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const block = screen.getByText(/^Sprints — /).closest('section') as HTMLElement;
    expect(block.textContent).toContain('sprints 3 à 4 · 2 montrés');
    expect([...block.querySelectorAll('.sess-tile')].map((t) => t.getAttribute('aria-label'))).toEqual(['Ouvrir Sprint 4 — b', 'Ouvrir Sprint 3 — a']);
  });

  it('une carte de sprint montre les titres de ses fiches : deux au plus, puis « et N autres » ; le compte vient de la même liste', async () => {
    stubFile(200, { name: 'r.md', text: recit });
    const fiches = ['A', 'B', 'C', 'D'].map((t, i) => ({ id: `f${i}`, title: `Fiche ${t} (local 00${i}0afbe)` }));
    const withFiches: BoardProject = {
      ...withHeader,
      lastSprints: [sprint('sans-but', '2026-11-17', { numero: 4, livrees: fiches }), sprint('avec-but', '2026-11-17', { numero: 3, but: 'Un but', livrees: fiches.slice(0, 2) })],
    };
    render(<SessionsView project={withFiches} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const [sansBut, avecBut] = [...(screen.getByText(/^Sprints — /).closest('section') as HTMLElement).querySelectorAll('.sess-tile')] as HTMLElement[];
    expect(sansBut?.querySelector('.sess-tile-title')?.textContent).toBe('Sprint 4');
    expect([...(sansBut?.querySelectorAll('.sess-tile-fiche') ?? [])].map((e) => e.textContent)).toEqual(['Fiche A (local 0000afbe)', 'Fiche B (local 0010afbe)']);
    expect(sansBut?.textContent).toContain('et 2 autres');
    expect(sansBut?.textContent).toContain('4 fiches');
    expect(avecBut?.querySelector('.sess-tile-title')?.textContent).toBe('Sprint 3 — Un but');
    expect(avecBut?.textContent).not.toContain('autre');
    expect(avecBut?.textContent).toContain('2 fiches');
  });

  it('le récit est le fichier de la session, rendu en sections sans Markdown brut, avec « Ouvrir le récit complet »', async () => {
    stubFile(200, { name: 'r.md', text: recit });
    const onOpenFile = vi.fn();
    render(<SessionsView project={withHeader} {...handlers} onOpenFile={onOpenFile} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const block = (await screen.findByRole('heading', { name: /Le récit/ })).closest('section') as HTMLElement;
    expect(await within(block).findByText('Ce qui a été fait')).toBeTruthy();
    expect(block.textContent).not.toMatch(/\*\*|`|##/);
    expect(block.querySelector('strong, b')?.textContent).toBe('carte');
    await userEvent.click(within(block).getByRole('button', { name: 'Ouvrir le récit complet' }));
    expect(onOpenFile).toHaveBeenCalledWith('docs/sessions/r.md');
    expect(block.textContent).toContain('docs/sessions/r.md');
  });

  it('un récit que le serveur refuse donne « non publié » et sa raison, jamais un bloc vide', async () => {
    stubFile(404, { message: 'fichier introuvable' });
    render(<SessionsView project={withHeader} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const block = (await screen.findByRole('heading', { name: /Le récit/ })).closest('section') as HTMLElement;
    expect(await within(block).findByText(/non publié : fichier introuvable/)).toBeTruthy();
  });
});

describe('SessionsView — tuiles, récit et en-tête (retouches du pilote)', () => {
  const ids = Array.from({ length: 8 }, (_, i) => `f${i}`);
  const detail = (id: string, status: 'done' | 'idea' | 'parked'): FicheDetail => ({
    id,
    title: `Fiche ${id}`,
    prio: 'P2',
    status,
    ver: '',
    enclair: '',
    ctx: '',
    crit: [],
    verif: '',
  });
  const many: BoardProject = {
    ...project,
    // f6 et f7 n'ont pas de titre publié : elles passent à la fin ; f0 à f5 sont connues.
    fiches: { ...Object.fromEntries(ids.slice(0, 6).map((id, i) => [id, detail(id, i < 4 ? 'done' : 'idea')])) },
    lastSprints: Array.from({ length: 8 }, (_, i) => sprint(`s${i}`, `2026-11-${String(10 + i).padStart(2, '0')}`)),
    pilotage: {
      milestones: [],
      sessions: [{ date: '2026-11-19', title: 'Session pleine', file: 'r.md', fiches: ['f7', ...ids.slice(0, 6), 'f6'], prs: [] }],
    },
  };
  const open = async (): Promise<void> => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'r.md', text: 'fiches: f0,f1\n# T\n\n## En clair\n\nBref.\n\n## Fait\n\nFusion.\n' }) })));
    render(<SessionsView project={many} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session pleine' }));
  };

  it('les fiches citées : 6 tuiles, le compte par étape sur la même liste, les sans-titre à la fin, « Afficher plus » pour la suite', async () => {
    await open();
    const card = document.getElementById('sess-fiches') as HTMLElement;
    expect(card.querySelector('h3')?.textContent).toBe('Les fiches citées — 8 : 4 livrées, 2 idées, 2 sans titre publié6 montrées');
    expect(card.querySelectorAll('.vig').length).toBe(6);
    expect(card.textContent).not.toContain('titre indisponible');
    await userEvent.click(within(card).getByRole('button', { name: 'Afficher plus' }));
    expect(card.querySelector('h3')?.textContent).toContain('8 montrées');
    const lines = Array.from(card.querySelectorAll('.ficherow')).map((r) => r.textContent);
    expect(lines).toEqual(['—f7 (titre indisponible)—', '—f6 (titre indisponible)—']);
    expect(within(card).queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('les sprints : 6 tuiles les plus récentes, le titre dit « N montrés » sur le total, la suite à la demande', async () => {
    await open();
    const block = screen.getByText(/^Sprints — /).closest('section') as HTMLElement;
    expect(block.textContent).toContain('6 montrés, les plus récents');
    expect(block.querySelectorAll('.sess-tile').length).toBe(6);
    expect(block.querySelector('.sess-tile')?.textContent).toContain('2026-11-17');
    await userEvent.click(within(block).getByRole('button', { name: 'Afficher plus' }));
    expect(block.querySelectorAll('.sess-tile').length).toBe(8);
  });

  it('le récit ne montre ni la ligne fiches: ni le titre du fichier', async () => {
    await open();
    const block = (await screen.findByRole('heading', { name: /Le récit/ })).closest('section') as HTMLElement;
    expect(await within(block).findByText('Fusion.')).toBeTruthy();
    expect(block.textContent).not.toContain('fiches:');
    expect(block.querySelector('h1')).toBeNull();
  });

  const openWith = async (p: BoardProject, onSeeFiches?: () => void): Promise<HTMLElement> => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'r.md', text: '# T\n\n## En clair\n\nBref.\n' }) })));
    render(<SessionsView project={p} {...handlers} onSeeFiches={onSeeFiches} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session pleine' }));
    return screen.getByTestId('session-summary');
  };

  it('l’en-tête dit ce qu’est une session, et « N fiches citées » ouvre Fiches avec le compte que Fiches montrera', async () => {
    const onSeeFiches = vi.fn();
    const summary = await openWith(many, onSeeFiches);
    expect(screen.getByText('ce qu’est une session')).toBeTruthy();
    // 8 citées : f0 à f5 ont un titre publié, f6 et f7 non. Le lien annonce 6, et dit les 2 autres.
    expect(summary.textContent).toContain('6 fiches citées (sur 8 : 2 sans titre publié)');
    await userEvent.click(within(summary).getByRole('button', { name: '6 fiches citées' }));
    expect(onSeeFiches).toHaveBeenCalledWith({ label: 'citées par Session pleine', ids: ['f7', 'f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6'] });
  });

  it('une fiche citée parkée est masquée par Fiches à l’ouverture : le lien ne la compte pas, et le dit', async () => {
    const summary = await openWith({ ...many, fiches: { ...many.fiches, f5: detail('f5', 'parked') } }, () => {});
    expect(summary.textContent).toContain('5 fiches citées (sur 8 : 1 parkée, masquée dans la liste des Fiches, 2 sans titre publié)');
  });

  it('aucune fiche citée n’a de titre publié : un texte, pas de lien qui ouvrirait une liste vide', async () => {
    const summary = await openWith({ ...many, fiches: {} }, () => {});
    expect(summary.textContent).toContain('8 fiches citées, aucune montrée par Fiches (8 sans titre publié)');
    expect(within(summary).queryByRole('button', { name: /fiches citées/ })).toBeNull();
  });
});

describe('SessionsView — l’en-tête d’une session', () => {
  it('une ligne de résumé qui dit « non publiée » pour ce que la méthode ne publie pas, sans inventer', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const summary = screen.getByTestId('session-summary').textContent ?? '';
    expect(summary).toContain('closeclose le 2026-11-19 · durée : non publiée · branche : non publiée · 0 fiche citée · PR : #12');
    expect(summary).not.toContain('ouverte le');
  });
});

describe('SessionsView — deux sessions qui se chevauchent (fiche 20261128094701695)', () => {
  const run = (key: string, label: string, startedAt: string, title: string): BoardChantier => ({
    key,
    name: key,
    state: 'done',
    age: '',
    merged: [],
    sessions: [{ id: `${key}-s`, label, state: 'done', startedAt, lastAt: startedAt, events: [{ when: 'il y a 1 j', at: startedAt, kind: 'lancement', title }] }],
  });
  const overlapping: BoardProject = {
    ...project,
    chantiers: [run('run-a', 'feat/a', '2026-11-09T10:00:00Z', 'Run A'), run('run-b', 'feat/b', '2026-11-09T11:00:00Z', 'Run B')],
    lastSprints: [],
    pilotage: {
      milestones: [],
      sessions: [
        { date: '2026-11-10', title: 'Session B', file: 'b.md', fiches: [], prs: [], branche: 'feat/b', debut: '2026-11-09T08:00:00Z', fin: '2026-11-10T20:00:00Z' },
        { date: '2026-11-10', title: 'Session A', file: 'a.md', fiches: [], prs: [], branche: 'feat/a', debut: '2026-11-09T09:00:00Z', fin: '2026-11-10T19:00:00Z' },
      ],
    },
  };

  it('chaque page ne montre que ses lancements et son fil, jamais ceux de l’autre', () => {
    const { unmount } = render(<SessionsView project={overlapping} {...handlers} now={now} initialOpen={1} />);
    const lancementsA = screen.getByText(/^Lancements — /).closest('section') as HTMLElement;
    expect(lancementsA.textContent).toContain('run-a');
    expect(lancementsA.textContent).not.toContain('run-b');
    const filA = screen.getByText(/^Le fil — /).closest('section') as HTMLElement;
    expect(filA.textContent).toContain('2026-11-09 10:00');
    expect(filA.textContent).not.toContain('2026-11-09 11:00');
    unmount();
    render(<SessionsView project={overlapping} {...handlers} now={now} initialOpen={0} />);
    const lancementsB = screen.getByText(/^Lancements — /).closest('section') as HTMLElement;
    expect(lancementsB.textContent).toContain('run-b');
    expect(lancementsB.textContent).not.toContain('run-a');
  });
});

describe('SessionsView — retour du détail d’un lancement', () => {
  it('rouvre la session close d’où l’on venait, et dit laquelle est ouverte', async () => {
    const onOpenChange = vi.fn();
    render(<SessionsView project={project} {...handlers} now={now} initialOpen={0} onOpenChange={onOpenChange} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Session du 17 au 19 novembre' })).toBeTruthy();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('momentPhrase — le fil sans identifiant technique', () => {
  it('traduit les moments du journal en phrases', () => {
    expect(momentPhrase({ when: '', kind: 'lancement', title: 'Run démarré' })).toBe('Lancement');
    expect(momentPhrase({ when: '', kind: 'gate', title: 'Reprise après le jalon' })).toBe('Reprise');
    expect(momentPhrase({ when: '', kind: 'gate', title: 'Jalon inter-sprint' })).toBe('Point entre deux sprints');
    expect(momentPhrase({ when: '', kind: 'gate', title: 'Jalon 7f3a-uuid' })).toBe('Point d’arrêt de la méthode');
  });
});

describe('SessionsView — jamais de faux chiffre', () => {
  it('sans récits publiés, la page dit pourquoi', () => {
    const { pilotage: _p, ...without } = project;
    render(<SessionsView project={without} {...handlers} />);
    expect(screen.getByRole('status').textContent).toContain('sessions indisponible');
  });
});

describe('SessionsView — la ligne entière ouvre la session (fiche 20261128124923433)', () => {
  it('un clic sur la date d’une session l’ouvre', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    const row = screen.getAllByRole('listitem')[0] as HTMLElement;
    await userEvent.click(within(row).getByText(/2026-11-19/));
    expect(screen.getByText(/PR : #12/)).toBeTruthy();
  });

  it('la ligne s’atteint au clavier et s’ouvre avec Entrée', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    (screen.getAllByRole('listitem')[0] as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText(/PR : #12/)).toBeTruthy();
  });
});

describe('SessionsView — une seule cible par ligne et par tuile (fiche 20261129160038195)', () => {
  it('la liste : le titre d’une session close est du texte, la ligne est la seule cible', () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    const row = screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' });
    expectRowIsTheOnlyTarget(row, 'Session du 17 au 19 novembre');
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
  });

  it('la page d’une session : le titre d’un sprint, dans sa tuile, est du texte', async () => {
    render(<SessionsView project={project} {...handlers} now={now} />);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 17 au 19 novembre' }));
    const tile = screen.getByLabelText('Ouvrir carte-lisible');
    expectRowIsTheOnlyTarget(tile, 'carte-lisible');
    expect(within(tile).queryAllByRole('button')).toHaveLength(0);
  });
});
