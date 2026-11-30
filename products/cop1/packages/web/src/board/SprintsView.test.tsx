/**
 * Les pages Sprints et Un sprint (fiche 20261126170000104) : la liste (titre « Sprint N — but », badge,
 * rétro, session), ses filtres et « Afficher plus », la page d'un sprint et ses cinq blocs, et « non
 * publié » / « non mesuré » à la place de ce que la méthode ne publie pas.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RetroCapture } from './retroCaptures.js';
import { SprintsView, type SprintsViewProps } from './SprintsView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardProject, FicheDetail, PilotageSession, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const retro = (over: Partial<RetroCapture> = {}): RetroCapture => ({
  file: 'docs/captures/2026-11-20-retro-x.md',
  date: '2026-11-20',
  theme: 'Rétro des sprints 27-28',
  scope: 'les sprints 27 et 28',
  participants: [],
  actions: [],
  ...over,
});

/** Le daemon qui relaie les captures de rétro. */
const serveRetros = (captures: RetroCapture[]): void => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ state: 'ok', retros: { captures, problems: [] } }) })));
};

/** Par défaut un sprint publie son but (le slug) : les titres des lignes restent lisibles dans les tests. */
const sprint = (slug: string, jour: string, extra: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  but: slug,
  fichier: `docs/sprints/${jour}-sprint-${slug}.md`,
  jour,
  fin: `${jour}T17:50:00.000Z`,
  dureeMs: 1_980_000,
  tokens: null,
  livrees: [{ id: 'f1', title: 'Une fiche livrée' }],
  blocages: 0,
  ...extra,
});

const base = BOARD_DATA.vectorz as BoardProject;
const project: BoardProject = {
  ...base,
  plan: { state: 'ok' },
  metrics: { ...base.metrics, sprints: 55 },
  lastSprints: [
    sprint('pages-objectifs', '2026-11-24'),
    sprint('menu-par-portee', '2026-11-19', { blocages: 2 }),
    sprint('vieux', '2026-10-01', { blocages: null }),
  ],
  fiches: {
    f1: { id: 'f1', title: 'Une fiche livrée', prio: 'P1', status: 'done', ver: '', enclair: '', ctx: '', crit: [], verif: '', blocked: '' } as FicheDetail,
  },
};
const now = new Date('2026-11-24T21:00:00Z');

/** Une session close publiée (la plus récente d'abord dans `withSessions`). */
const sess = (date: string, title: string, extra: Partial<PilotageSession> = {}): PilotageSession => ({
  date,
  title,
  file: `docs/sessions/${date}.md`,
  fiches: [],
  prs: [],
  ...extra,
});
const withSessions = (p: BoardProject, ...sessions: PilotageSession[]): BoardProject => ({ ...p, pilotage: { milestones: [], sessions } });

const renderView = (p: BoardProject = project, extra: Partial<SprintsViewProps> = {}) =>
  render(<SprintsView project={p} onOpenFiche={() => {}} now={now} {...extra} />);

const rows = (): HTMLElement[] => within(screen.getByRole('list', { name: 'Sprints' })).getAllByRole('listitem');
const titles = (): string[] => rows().map((r) => r.getAttribute('aria-label')?.replace(/^Ouvrir /, '') ?? '');

describe('SprintsView — la rétro dans la liste (fiche 20261114131614801)', () => {
  it('dit « faite » ou « aucune capture » d’après le lien publié, et « non publié » sans lui', () => {
    const p = {
      ...project,
      lastSprints: [sprint('a', '2026-11-24', { retro: 'docs/captures/r.md' }), sprint('b', '2026-11-23', { retro: null }), sprint('c', '2026-11-22')],
    };
    renderView(p);
    const chips = rows().map((r) => r.querySelector('.sprint-retro')?.textContent);
    expect(chips).toEqual(['rétro : faite', 'rétro : aucune capture', 'rétro : non publié']);
  });

  const withRetros = (retroFile: string): BoardProject => ({
    ...project,
    lastSprints: [sprint('a', '2026-11-24', { retro: retroFile }), sprint('b', '2026-11-23', { retro: null })],
  });

  it('« rétro : faite » ouvre la rétro publiée pour ce sprint, sans ouvrir le sprint', async () => {
    serveRetros([retro({ file: 'docs/captures/autre.md', theme: 'Une autre' }), retro({ file: 'docs/captures/r.md', theme: 'Rétro du sprint a' })]);
    const onOpenRetro = vi.fn();
    const onFocusChange = vi.fn();
    renderView(withRetros('docs/captures/r.md'), { onOpenRetro, onFocusChange });
    await userEvent.click(await screen.findByRole('button', { name: 'rétro : faite' }));
    expect(onOpenRetro).toHaveBeenCalledWith({ file: 'docs/captures/r.md', title: 'Rétro du sprint a' });
    expect(onFocusChange).not.toHaveBeenCalled();
    // Les autres pastilles restent du texte : « aucune capture » n'a pas de page à ouvrir.
    expect(within(rows()[1] as HTMLElement).queryByRole('button')).toBeNull();
  });

  it('pas de lien tant que les rétros se lisent, ni quand la capture publiée n’est pas dans la liste : la pastille reste du texte', async () => {
    serveRetros([retro({ file: 'docs/captures/autre.md' })]);
    renderView(withRetros('docs/captures/absente.md'), { onOpenRetro: () => {} });
    expect(within(rows()[0] as HTMLElement).queryByRole('button', { name: 'rétro : faite' })).toBeNull();
    await new Promise((r) => setTimeout(r, 20));
    expect(within(rows()[0] as HTMLElement).queryByRole('button', { name: 'rétro : faite' })).toBeNull();
    expect(within(rows()[0] as HTMLElement).getByText('rétro : faite')).toBeTruthy();
  });
});

describe('SprintsView — la liste', () => {
  it('liste les sprints dans l’ordre publié : titre, jour, durée, fiches, session, badge et rétro', () => {
    renderView();
    expect(titles()).toEqual(['pages-objectifs', 'menu-par-portee', 'vieux']);
    const row = rows()[0] as HTMLElement;
    expect(row.textContent).toContain('2026-11-24');
    expect(row.textContent).toContain('17:50');
    expect(row.textContent).toContain('33 min');
    expect(row.textContent).toContain('1 fiche');
    expect(within(row).getByText('ok')).toBeTruthy();
    expect(within(row).getByText('rétro : non publié')).toBeTruthy();
    expect(within(row).getByText('session non publiée')).toBeTruthy();
  });

  it('la ligne d’un sprint : « N fiches » est du texte de la ligne, la rétro non publiée est une pastille discrète, les filtres sont des pastilles', async () => {
    const { container } = renderView();
    const row = rows()[0] as HTMLElement;
    const count = within(row).getByText('1 fiche');
    expect(count.closest('a, button')).toBeNull();
    expect(row.querySelector('.chip.spr.off')?.textContent).toBe('rétro : non publié');
    expect(container.querySelectorAll('.sprint-filters .tgl')).toHaveLength(7);
    expect(container.querySelector('.sprint-filters .seg')).toBeNull();
    await userEvent.click(count);
    expect(screen.getByLabelText('Résumé du sprint')).toBeTruthy();
  });

  it('un sprint avec blocages porte le badge attention ; blocages non mesurés : ni ok ni attention', () => {
    renderView();
    expect(within(rows()[1] as HTMLElement).getByText('attention')).toBeTruthy();
    expect(within(rows()[2] as HTMLElement).getByText('non mesuré')).toBeTruthy();
  });

  it('affiche « Sprint N — but » quand le but est publié, et la session en lien', async () => {
    const onOpenSession = vi.fn();
    const p = withSessions({ ...project, lastSprints: [sprint('s61', '2026-11-24', { numero: 61, but: 'Pages Sprints', branche: 'main' })] }, sess('2026-11-24', 'Session du 24', { branche: 'main' }));
    renderView(p, { onOpenSession });
    expect(titles()).toEqual(['Sprint 61 — Pages Sprints']);
    await userEvent.click(screen.getByRole('button', { name: 'session main' }));
    expect(onOpenSession).toHaveBeenCalledWith(0);
  });

  it('le lien de session ouvre la session qui range CE sprint, pas la première ni la liste : par ses numéros, sinon par la période', async () => {
    const onOpenSession = vi.fn();
    const p = withSessions(
      { ...project, lastSprints: [sprint('a', '2026-11-24', { numero: 9 }), sprint('b', '2026-11-10', { numero: 3 })] },
      sess('2026-11-24', 'Session récente'),
      sess('2026-11-12', 'Session du 12', { sprints: [3] }),
      sess('2026-11-02', 'Session ancienne'),
    );
    renderView(p, { onOpenSession });
    // Sans branche publiée, le lien se nomme d'après le jour de la session.
    await userEvent.click(within(rows()[0] as HTMLElement).getByRole('button', { name: 'session du 2026-11-24' }));
    await userEvent.click(within(rows()[1] as HTMLElement).getByRole('button', { name: 'session du 2026-11-12' }));
    expect(onOpenSession.mock.calls).toEqual([[0], [1]]);
  });

  it('aucune session publiée ne range le sprint : sa session reste du texte, sans lien mort', () => {
    const p = withSessions({ ...project, lastSprints: [sprint('a', '2026-11-24', { branche: 'claude/ouverte' }), sprint('b', '2026-11-24')] }, sess('2026-10-01', 'Une vieille session', { branche: 'feat/vieux' }));
    renderView(p, { onOpenSession: () => {} });
    expect(within(rows()[0] as HTMLElement).queryByRole('button')).toBeNull();
    expect(within(rows()[0] as HTMLElement).getByText('session claude/ouverte')).toBeTruthy();
    expect(within(rows()[1] as HTMLElement).getByText('session non publiée')).toBeTruthy();
  });

  it('un sprint sans but montre le titre de sa première fiche livrée, jamais son nom de fichier coupé', () => {
    const p = { ...project, lastSprints: [sprint('menu-par-portee', '2026-10-01', { numero: 92, but: undefined })] };
    renderView(p);
    expect(titles()).toEqual(['Sprint 92 — Une fiche livrée']);
    const name = rows()[0]?.querySelector('.sprint-name') as HTMLElement;
    expect(name.title).toBe('Sprint 92 — Une fiche livrée — but non publié (compte rendu docs/sprints/2026-10-01-sprint-menu-par-portee.md)');
  });

  it('plusieurs fiches : la première, puis « et N autres » ; un seul autre s’écrit « et 1 autre »', () => {
    const livrees = [{ id: 'a', title: 'Première (local 0010afbe)' }, { id: 'b', title: 'Deuxième' }, { id: 'c', title: 'Troisième' }];
    renderView({ ...project, lastSprints: [sprint('x', '2026-10-01', { numero: 7, but: undefined, livrees }), sprint('y', '2026-10-01', { numero: 6, but: undefined, livrees: livrees.slice(0, 2) })] });
    expect(titles()).toEqual(['Sprint 7 — Première (local 0010afbe) et 2 autres', 'Sprint 6 — Première (local 0010afbe) et 1 autre']);
  });

  it('un sprint sans but ni fiche livrée garde son nom de fichier, écrit en code', () => {
    renderView({ ...project, lastSprints: [sprint('gate-durcie', '2026-10-01', { numero: 57, but: undefined, livrees: [] })] });
    expect(titles()).toEqual(['Sprint 57 — gate-durcie']);
    expect(rows()[0]?.querySelector('.sprint-name code')?.textContent).toBe('gate-durcie');
  });

  it('un sprint avec but publié : le but seul, sans mention « non publié »', () => {
    renderView({ ...project, lastSprints: [sprint('s', '2026-10-01', { numero: 95, but: 'Le but' })] });
    expect((rows()[0]?.querySelector('.sprint-name') as HTMLElement).title).toBe('Sprint 95 — Le but');
  });

  it('la recherche trouve un sprint sans but par le titre d’une de ses fiches, et toujours par son nom de fichier', async () => {
    const livrees = [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Zébulon' }];
    renderView({ ...project, lastSprints: [sprint('premier-nom', '2026-10-01', { numero: 2, but: undefined, livrees }), sprint('autre', '2026-10-01', { numero: 1, but: undefined })] });
    const box = screen.getByRole('searchbox', { name: 'Rechercher un sprint' });
    await userEvent.type(box, 'zébulon');
    expect(titles()).toEqual(['Sprint 2 — Alpha et 1 autre']);
    await userEvent.clear(box);
    await userEvent.type(box, 'premier-nom');
    expect(titles()).toEqual(['Sprint 2 — Alpha et 1 autre']);
  });

  it('la liste complète : plus de phrase « ne publie que », la recherche porte sur tous les sprints', async () => {
    const all = Array.from({ length: 60 }, (_, i) => sprint(`s${i}`, '2026-11-24', { numero: 60 - i, but: i === 59 ? 'Le tout premier' : undefined }));
    renderView({ ...project, metrics: { ...project.metrics, sprints: 60 }, lastSprints: all });
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('10 sur 60 sprints');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un sprint' }), 'tout premier');
    expect(titles()).toEqual(['Sprint 1 — Le tout premier']);
  });

  it('le filtre d’état réduit la liste', async () => {
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'attention' }));
    expect(titles()).toEqual(['menu-par-portee']);
    await userEvent.click(screen.getByRole('button', { name: 'ok' }));
    expect(titles()).toEqual(['pages-objectifs']);
    await userEvent.click(screen.getByRole('button', { name: 'tous' }));
    expect(titles()).toHaveLength(3);
  });

  it('le filtre de période réduit la liste (aujourd’hui, 7 jours, tout)', async () => {
    renderView();
    await userEvent.click(screen.getByRole('button', { name: '7 jours' }));
    expect(titles()).toEqual(['pages-objectifs', 'menu-par-portee']);
    await userEvent.click(screen.getByRole('button', { name: 'aujourd’hui' }));
    expect(titles()).toEqual(['pages-objectifs']);
    await userEvent.click(screen.getByRole('button', { name: 'tout' }));
    expect(titles()).toHaveLength(3);
  });

  it('la recherche réduit la liste sur le titre', async () => {
    renderView();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un sprint' }), 'vieux');
    expect(titles()).toEqual(['vieux']);
  });

  it('« Afficher plus » ajoute des lignes ; le compteur à droite dit combien sur combien', async () => {
    const many = Array.from({ length: 12 }, (_, i) => sprint(`s${i}`, '2026-11-24'));
    renderView({ ...project, lastSprints: many });
    expect(titles()).toHaveLength(10);
    expect(screen.getByRole('status').textContent).toBe('10 sur 12 sprints');
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(titles()).toHaveLength(12);
    expect(screen.getByRole('status').textContent).toBe('12 sur 12 sprints');
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('dit que la méthode ne publie que les derniers sprints, tant que la liste est tronquée', () => {
    renderView();
    expect(screen.getByRole('note').textContent).toBe('La méthode ne publie que les 3 derniers sprints sur 55.');
  });

  it('n’affiche aucune commande ezk ni le mot « run »', () => {
    const { container } = renderView();
    expect(container.textContent).not.toMatch(/\/ezk-|ezk |\brun\b/);
  });
});

describe('SprintsView — la page d’un sprint', () => {
  const open = async (name: string, p: BoardProject = project, extra: Partial<SprintsViewProps> = {}): Promise<void> => {
    renderView(p, extra);
    await userEvent.click(screen.getByRole('listitem', { name: `Ouvrir ${name}` }));
  };

  it('s’ouvre au clic, le dit à la page parente (fil d’Ariane) et montre les cinq blocs dans l’ordre de la maquette', async () => {
    const onFocusChange = vi.fn();
    await open('pages-objectifs', project, { onFocusChange });
    expect(onFocusChange).toHaveBeenCalledWith('pages-objectifs');
    expect(screen.queryByRole('navigation')).toBeNull();
    const blocs = screen.getAllByRole('heading', { level: 3 }).map((h) => (h.textContent ?? '').replace(/\d*i$/, ''));
    expect(blocs).toEqual(['Fiches livrées', 'Session', 'Compte rendu', 'Dans le journal', 'Rétro']);
  });

  it('Fiches livrées dit combien de fiches, en tuiles ; Compte rendu et Rétro sont des lignes libellé · valeur', async () => {
    await open('pages-objectifs');
    const fiches = screen.getByRole('heading', { name: /^Fiches livrées/ }).closest('section') as HTMLElement;
    expect(within(fiches).getByRole('heading').textContent).toContain('1');
    expect(fiches.querySelectorAll('.vig')).toHaveLength(1);
    const cr = screen.getByRole('heading', { name: /^Compte rendu/ }).closest('section') as HTMLElement;
    expect(Array.from(cr.querySelectorAll('.srow .lab')).map((l) => l.textContent)).toEqual([
      'Lot scellé',
      'Durée',
      'Jetons',
      'Retouches de PR',
      'Étapes',
      'Fichier',
    ]);
  });

  it('le fichier du compte rendu s’ouvre par « Afficher » quand la page sait l’ouvrir', async () => {
    const onOpenFile = vi.fn();
    await open('pages-objectifs', project, { onOpenFile });
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));
    expect(onOpenFile).toHaveBeenCalledWith('docs/sprints/2026-11-24-sprint-pages-objectifs.md');
  });

  it('l’en-tête tient en une ligne : dates, durée, lot, incrément, session, blocages, jetons, objectif', async () => {
    await open('pages-objectifs');
    const head = screen.getByLabelText('Résumé du sprint');
    expect(head.textContent).toContain('2026-11-24');
    expect(head.textContent).toContain('33 min');
    expect(head.textContent).toContain('lot d’une fiche');
    expect(head.textContent).toContain('incrément : non publié');
    expect(head.textContent).toContain('0 blocage');
    expect(head.textContent).toContain('jetons : non mesuré');
    expect(head.textContent).toContain('objectif : non publié');
  });

  it('Fiches livrées : la tuile s’ouvre au clic, priorité, étape livrée', async () => {
    const onOpenFiche = vi.fn();
    await open('pages-objectifs', project, { onOpenFiche });
    await userEvent.click(screen.getByLabelText('Ouvrir Une fiche livrée'));
    expect(onOpenFiche).toHaveBeenCalledWith('f1');
    expect(screen.getByText('P1')).toBeTruthy();
    expect(screen.getByText(/^livrée/)).toBeTruthy();
  });

  it('Compte rendu : lot scellé, jetons non mesurés (jamais 0), fichier ; « Ouvrir » seulement si un geste existe', async () => {
    await open('pages-objectifs');
    expect(screen.getByText('docs/sprints/2026-11-24-sprint-pages-objectifs.md')).toBeTruthy();
    expect(screen.getByText('1 fiche livrée')).toBeTruthy();
    expect(screen.getAllByText('non mesuré').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Ouvrir' })).toBeNull();
  });

  it('un sprint sans but, sans session et sans rétro : « non publié » partout, « Lancer une rétro » absent', async () => {
    serveRetros([]);
    await open('pages-objectifs');
    const session = screen.getByRole('heading', { name: /^Session/ }).closest('section') as HTMLElement;
    expect(session.textContent).toContain('non publié');
    const retroBloc = await screen.findByText(/la méthode ne publie pas quelle rétro a relu ce sprint/);
    expect(retroBloc.textContent).toContain('non publié');
    expect(screen.queryByRole('button', { name: 'Lancer une rétro' })).toBeNull();
    const journal = screen.getByRole('heading', { name: /^Dans le journal/ }).closest('section') as HTMLElement;
    expect(journal.textContent).toContain('non publié');
  });

  it('un sprint avec session : la carte entière ouvre la session, titre en texte, et le lien de l’en-tête ouvre la même', async () => {
    const onOpenSession = vi.fn();
    const p = withSessions({ ...project, lastSprints: [sprint('s61', '2026-11-24', { numero: 61, but: 'Pages Sprints', branche: 'main' })] }, sess('2026-11-30', 'Autre'), sess('2026-11-24', 'Session du 24', { branche: 'main' }));
    await open('Sprint 61 — Pages Sprints', p, { onOpenSession });
    const bloc = screen.getByRole('heading', { name: /^Session/ }).closest('section') as HTMLElement;
    const card = within(bloc).getByLabelText('Ouvrir Session du 24');
    expectRowIsTheOnlyTarget(card, 'Session du 24');
    await userEvent.click(within(card).getByText('main'));
    await userEvent.click(screen.getByRole('button', { name: 'session main' }));
    expect(onOpenSession.mock.calls).toEqual([[1], [1]]);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Sprint 61 — Pages Sprints');
  });

  it('un sprint sans session publiée : la carte dit pourquoi, sans lien', async () => {
    const p = withSessions({ ...project, lastSprints: [sprint('s61', '2026-11-24', { branche: 'claude/ouverte' })] });
    await open('s61', p, { onOpenSession: () => {} });
    const bloc = screen.getByRole('heading', { name: /^Session/ }).closest('section') as HTMLElement;
    expect(bloc.textContent).toContain('claude/ouverte');
    expect(bloc.textContent).toContain('aucune session publiée ne range ce sprint');
    expect(bloc.querySelector('.vig button, .vig a, [data-openable]')).toBeNull();
  });

  it('durée non publiée : « non mesurée », jamais 0', async () => {
    const p = { ...project, lastSprints: [sprint('x', '2026-11-24', { dureeMs: null })] };
    await open('x', p);
    expect(screen.getAllByText('non mesurée').length).toBeGreaterThan(0);
  });

  it('s’ouvre d’entrée sur le sprint demandé par une autre page', () => {
    renderView(project, { initialOpen: 'vieux' });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('vieux');
  });
});

describe('SprintsView — jamais de faux chiffre', () => {
  it('sans sprints publiés, la page dit pourquoi', () => {
    const { lastSprints: _l, ...without } = project;
    render(<SprintsView project={without} onOpenFiche={() => {}} />);
    expect(screen.getByRole('status').textContent).toContain('sprints indisponible');
  });
});

describe('SprintsView — la ligne entière ouvre le sprint (fiche 20261128124923433)', () => {
  it('un clic sur la méta d’un sprint l’ouvre et le dit à la page parente', async () => {
    const onFocusChange = vi.fn();
    renderView(project, { onFocusChange });
    const item = screen.getByRole('listitem', { name: 'Ouvrir pages-objectifs' });
    await userEvent.click(within(item).getByText(/2026-11-24/));
    expect(onFocusChange).toHaveBeenCalledWith('pages-objectifs');
  });

  it('le lien de session posé dans la ligne garde son action, sans ouvrir le sprint', async () => {
    const onFocusChange = vi.fn();
    const onOpenSession = vi.fn();
    const p = withSessions({ ...project, lastSprints: [sprint('s61', '2026-11-24', { numero: 61, but: 'Pages Sprints', branche: 'main' })] }, sess('2026-11-24', 'Session du 24', { branche: 'main' }));
    renderView(p, { onFocusChange, onOpenSession });
    await userEvent.click(screen.getByRole('button', { name: 'session main' }));
    expect(onOpenSession).toHaveBeenCalledTimes(1);
    expect(onFocusChange).not.toHaveBeenCalled();
  });

  it('le titre d’un sprint est du texte : une seule cible par ligne, ni bouton ni lien de titre (fiche 20261129160038195)', async () => {
    const onOpenSession = vi.fn();
    const p = withSessions({ ...project, lastSprints: [sprint('s61', '2026-11-24', { numero: 61, but: 'Pages Sprints', branche: 'main' })] }, sess('2026-11-24', 'Session du 24', { branche: 'main' }));
    renderView(p, { onOpenSession });
    const row = screen.getByRole('listitem', { name: 'Ouvrir Sprint 61 — Pages Sprints' });
    expectRowIsTheOnlyTarget(row, 'Sprint 61 — Pages Sprints');
    // Le lien vers la session est un AUTRE objet : il garde sa cible, c'est le seul bouton de la ligne.
    expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual(['session main']);
    // Tab : après la ligne vient le lien de session, jamais un titre.
    row.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(within(row).getByRole('button', { name: 'session main' }));
  });

  it('la ligne s’atteint au clavier et s’ouvre avec Entrée', async () => {
    const onFocusChange = vi.fn();
    renderView(project, { onFocusChange });
    const item = screen.getByRole('listitem', { name: 'Ouvrir pages-objectifs' });
    item.focus();
    await userEvent.keyboard('{Enter}');
    expect(onFocusChange).toHaveBeenCalledWith('pages-objectifs');
  });
});

describe('SprintsView — « Dans le journal », « Session » et « Rétro » (fiche 20261128094701643)', () => {
  const moment = (at: string, title: string, kind: 'gate' | 'lancement' = 'gate') => ({ when: 'hier', at, kind, title, session: 'main' });
  const chantiers = [
    {
      key: 'k',
      name: 'k',
      state: 'done' as const,
      age: 'hier',
      sessions: [],
      merged: [
        moment('2026-11-24T17:51:00.000Z', 'Reprise après le jalon'),
        moment('2026-11-24T17:50:00.000Z', 'Jalon sprint-pages-objectifs-checkpoint'),
        moment('2026-11-24T17:17:00.000Z', 'Run démarré', 'lancement'),
      ],
    },
  ];
  const withJournal = { ...project, chantiers };
  const open = async (p: BoardProject, extra: Partial<SprintsViewProps> = {}): Promise<void> => {
    renderView(p, extra);
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir pages-objectifs' }));
  };
  const bloc = (name: RegExp): HTMLElement => screen.getByRole('heading', { name }).closest('section') as HTMLElement;

  it('la carte « Dans le journal » liste les moments de la fenêtre, dans l’ordre, avec heure, nom et détail', async () => {
    serveRetros([]);
    await open(withJournal);
    const lignes = Array.from(bloc(/^Dans le journal/).querySelectorAll('.srow')).map((r) => r.textContent);
    expect(lignes).toEqual(['17:17Lancementjournal', '17:50Fin de sprintpages objectifsjournal', '17:51Reprisejournal']);
  });

  it('un sprint ancien, que le journal ne couvre pas, garde « non publié »', async () => {
    serveRetros([]);
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-10-01')] });
    expect(bloc(/^Dans le journal/).textContent).toContain('non publié');
    expect(bloc(/^Dans le journal/).querySelectorAll('.srow')).toHaveLength(0);
  });

  it('un sprint sans fin publiée n’a pas de fenêtre : non publié', async () => {
    serveRetros([]);
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { fin: null })] });
    expect(bloc(/^Dans le journal/).textContent).toContain('non publié');
  });

  it('la carte « Session » nomme la session publiée et l’ouvre d’un clic sur toute la carte', async () => {
    serveRetros([]);
    const onOpenSession = vi.fn();
    await open(withSessions({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { branche: 'feat/x' })] }, sess('2026-11-24', 'Session du 24', { branche: 'feat/x' })), { onOpenSession });
    await userEvent.click(within(bloc(/^Session/)).getByLabelText('Ouvrir Session du 24'));
    expect(onOpenSession).toHaveBeenCalledWith(0);
  });

  it('la carte « Rétro » dit « faite » et mène à la capture que la méthode dit avoir relu le sprint', async () => {
    serveRetros([retro({ date: '2026-11-25', theme: 'Rétro de pages-objectifs', file: 'docs/captures/r.md' })]);
    const onOpenRetro = vi.fn();
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { retro: 'docs/captures/r.md' })] }, { onOpenRetro });
    await userEvent.click(await screen.findByRole('button', { name: 'Rétro de pages-objectifs' }));
    expect(onOpenRetro).toHaveBeenCalledWith({ file: 'docs/captures/r.md', title: 'Rétro de pages-objectifs' });
    expect(within(bloc(/^Rétro/)).getByText('faite')).toBeTruthy();
  });

  it('un texte de capture qui écrit le nom du sprint ne le rend pas « fait » : seul le lien publié compte', async () => {
    serveRetros([retro({ date: '2026-11-25', theme: 'Rétro de pages-objectifs', scope: 'le sprint pages-objectifs', file: 'docs/captures/r.md' })]);
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { retro: null })] });
    await screen.findByText('pas encore de rétro');
    expect(within(bloc(/^Rétro/)).queryByText('faite')).toBeNull();
  });

  it('sans rétro (retro null) : « pas encore de rétro », « Lancer une rétro », et la précédente est celle d’avant le sprint', async () => {
    serveRetros([retro(), retro({ date: '2026-11-30', theme: 'Rétro après', file: 'docs/captures/apres.md' })]);
    const onOpenRetro = vi.fn();
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { retro: null })] }, { onOpenRetro });
    await screen.findByText('pas encore de rétro');
    expect(within(bloc(/^Rétro/)).getByRole('button', { name: 'Lancer une rétro' })).toBeTruthy();
    expect(within(bloc(/^Rétro/)).queryByText('faite')).toBeNull();
    await userEvent.click(within(bloc(/^Rétro/)).getByRole('button', { name: 'Rétro des sprints 27-28' }));
    expect(onOpenRetro).toHaveBeenCalledWith({ file: 'docs/captures/2026-11-20-retro-x.md', title: 'Rétro des sprints 27-28' });
    expect(within(bloc(/^Rétro/)).queryByRole('button', { name: 'Rétro après' })).toBeNull();
  });

  it('« Précédente » tient sur deux lignes au plus et garde son titre complet au survol', async () => {
    serveRetros([retro({ theme: 'Rétro des sprints 27-28' })]);
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { retro: null })] }, { onOpenRetro: vi.fn() });
    await screen.findByText('pas encore de rétro');
    const clamp = within(bloc(/^Rétro/)).getByRole('button', { name: 'Rétro des sprints 27-28' }).querySelector('.clamp2');
    expect(clamp?.getAttribute('title')).toBe('Rétro des sprints 27-28');
  });

  it('« Lancer une rétro » ouvre la fenêtre avec ce sprint coché et montre la commande avant tout envoi', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ status: 200, json: async () => ({ state: 'ok', retros: { captures: [retro()], problems: [] } }) }));
    vi.stubGlobal('fetch', fetchMock);
    await open({ ...withJournal, lastSprints: [sprint('pages-objectifs', '2026-11-24', { retro: null })] });
    await userEvent.click(await screen.findByRole('button', { name: 'Lancer une rétro' }));
    const dialog = screen.getByRole('dialog', { name: 'Nouvelle rétro' });
    expect((within(dialog).getByRole('checkbox', { name: /pages-objectifs/ }) as HTMLInputElement).checked).toBe(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lancer la rétro sur les sprints cochés' }));
    expect(within(dialog).getByText('ezk retro note "Rétro demandée : pages-objectifs" --type demande pages-objectifs')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/retro-request')).toBe(false);
  });

  it('la méthode ne publie pas le lien (retro absent) : non publié, jamais « pas de rétro », aucun bouton', async () => {
    serveRetros([retro()]);
    await open(withJournal);
    await screen.findByText(/la méthode ne publie pas quelle rétro a relu ce sprint/);
    expect(within(bloc(/^Rétro/)).queryByRole('button', { name: 'Lancer une rétro' })).toBeNull();
  });

  it('des captures illisibles : la carte dit non publié et pourquoi, jamais « pas de rétro »', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ state: 'unavailable', reason: 'journal des rétros absent' }) })));
    await open(withJournal);
    expect(await screen.findByText(/journal des rétros absent/)).toBeTruthy();
    expect(within(bloc(/^Rétro/)).queryByText('faite')).toBeNull();
  });
});
