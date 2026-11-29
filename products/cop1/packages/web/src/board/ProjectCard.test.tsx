/**
 * La carte de projet partagée par « Projets » et « Vue d'ensemble » (fiche 20261126170000102) :
 * en-tête, compteurs « depuis le début », trois tuiles, trois vignettes. Une donnée que la méthode
 * ne publie pas se dit « non publié » ou « — », jamais « 0 ».
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectCard } from './ProjectCard.js';
import type { BoardProject, Objectif, SprintSummary, VersionsPage } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Le daemon répond aux captures de rétro : `null` = ne les publie pas. */
const serveRetros = (captures: unknown[] | null): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      captures === null
        ? { status: 200, json: async () => ({ state: 'unavailable', reason: 'ezk trop ancien' }) }
        : { status: 200, json: async () => ({ state: 'ok', retros: { captures, problems: [] } }) },
    ),
  );
};

const capture = (file: string, date: string, theme: string, statuses: string[]) => ({
  file,
  date,
  theme,
  scope: 'light',
  participants: [],
  actions: statuses.map((status) => ({ proposition: 'p', kind: 'rule', by: [], status, decision: '' })),
});

beforeEach(() => serveRetros(null));

const objectif = (slug: string, over: Partial<Objectif> = {}): Objectif => ({
  slug,
  nom: null,
  status: 'in-progress',
  total: 4,
  shipped: 2,
  counts: {},
  aFaire: [],
  livrees: [],
  versions: [],
  ...over,
});

const sprint = (over: Partial<SprintSummary> = {}): SprintSummary => ({
  slug: 'le-menu-suit-la-maquette',
  fichier: 'docs/sprints/x.md',
  jour: '2026-11-04',
  fin: null,
  dureeMs: 240_000,
  tokens: null,
  livrees: [{ id: '1', title: 'a' }],
  blocages: 0,
  ...over,
});

const versionsPage = (over: Partial<VersionsPage['prochaineCoupe']> = {}): VersionsPage => ({
  lots: [],
  prochaineCoupe: { derniereEtiquette: 'v0.22.0', livrees: [], nombre: 7, gate: null, numeroPropose: null, ...over },
});

const fiche = (id: string, blocked?: string) => ({
  id,
  title: id,
  prio: 'P1',
  status: 'ready' as const,
  ver: '',
  enclair: '',
  ctx: '',
  crit: [],
  verif: '',
  blocked,
});

const project = (over: Partial<BoardProject> = {}): BoardProject => ({
  name: 'vectorz',
  desc: '',
  live: false,
  funnel: { idea: 3, ready: 14, wip: 0, unversioned: 0, parked: 0 },
  metrics: { done: 379, tokens: '', temps: '', perFiche: '', sprints: 55, runs: 0, retros: 41 },
  versions: { current: null, upcoming: [], past: [] },
  runs: {},
  fiches: { a: fiche('a', 'panel'), b: fiche('b') },
  versionsPage: versionsPage(),
  objectifs: [objectif('recettes', { nom: 'Recettes & découvrabilité', status: 'shipped', total: 4, shipped: 4 })],
  lastSprints: [sprint({ numero: 32, but: 'Chaque projet montre ses recettes' })],
  ...over,
});

const tile = (label: RegExp | string) => screen.getByText(label).closest('.mcell') as HTMLElement;
/** Une tuile, ouverte (« Ouvrir Dernier sprint : … ») ou non (groupe nommé), repérée par son libellé. */
const vignette = (name: string) => screen.getByLabelText(new RegExp(`^(Ouvrir )?${name}( :|$)`));

describe('ProjectCard — en-tête et compteurs', () => {
  it('montre le nom, un « i » et la pastille de la dernière version étiquetée', () => {
    render(<ProjectCard project={project()} />);
    const head = screen.getByRole('heading', { name: /vectorz/ });
    expect(screen.getByText('v0.22.0')).toBeTruthy();
    expect(within(head).getByRole('button', { name: /Aide/ })).toBeTruthy();
  });

  it('la pastille de version et chaque compteur « depuis le début » ouvrent leur page', async () => {
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project()} onOpenTile={onOpenTile} />);
    await userEvent.click(screen.getByRole('button', { name: 'v0.22.0' }));
    await userEvent.click(screen.getByRole('button', { name: /livrées$/ }));
    await userEvent.click(screen.getByRole('button', { name: /sprints$/ }));
    await userEvent.click(screen.getByRole('button', { name: /rétros$/ }));
    expect(onOpenTile.mock.calls.map((c) => c[0])).toEqual([
      { kind: 'page', view: 'versions' },
      { kind: 'page', view: 'fiches' },
      { kind: 'page', view: 'sprints' },
      { kind: 'page', view: 'retros' },
    ]);
  });

  it('les compteurs « depuis le début » sont livrées, sprints, rétros', () => {
    render(<ProjectCard project={project()} />);
    const since = screen.getByLabelText('Depuis le début');
    expect(since.textContent).toMatch(/379\s*livrées/);
    expect(since.textContent).toMatch(/55\s*sprints/);
    expect(since.textContent).toMatch(/41\s*rétros/);
  });

  it('un compteur que la méthode ne publie pas affiche « — », jamais « 0 »', () => {
    render(
      <ProjectCard
        project={project({ metrics: { done: 118, tokens: '', temps: '', perFiche: '', sprints: '—', runs: '—', retros: 5 } })}
      />,
    );
    const since = screen.getByLabelText('Depuis le début');
    expect(since.textContent).toMatch(/—\s*sprints/);
    expect(since.textContent).not.toMatch(/\b0\b/);
  });

  it('un projet sans compte rendu ni capture de rétro (0 publié) affiche « — », jamais « 0 sprints »', () => {
    render(
      <ProjectCard
        project={project({ metrics: { done: 132, tokens: '', temps: '', perFiche: '', sprints: 0, runs: 0, retros: 0 } })}
      />,
    );
    const since = screen.getByLabelText('Depuis le début');
    expect(since.textContent).toMatch(/—\s*sprints/);
    expect(since.textContent).toMatch(/—\s*rétros/);
    expect(since.textContent).not.toMatch(/\b0\s*(sprints|rétros)/);
  });

  it('le nom ouvre le projet quand la page le demande', async () => {
    const onOpen = vi.fn();
    render(<ProjectCard project={project()} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'vectorz' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('sans demande d’ouverture, le nom n’est pas un bouton', () => {
    render(<ProjectCard project={project()} />);
    expect(screen.queryByRole('button', { name: 'vectorz' })).toBeNull();
  });
});

describe('ProjectCard — les trois tuiles', () => {
  it('compte les fiches prêtes, bloquées et livrées depuis la dernière version, et nomme celle-ci', () => {
    render(<ProjectCard project={project()} />);
    expect(tile('fiches prêtes').textContent).toContain('14');
    expect(tile('bloquées').textContent).toContain('1');
    expect(tile('livrées depuis v0.22.0').textContent).toContain('7');
  });

  it('un compte non publié affiche « — » : prochaine coupe sans nombre, fiches absentes', () => {
    render(<ProjectCard project={project({ versionsPage: versionsPage({ nombre: null }), fiches: undefined })} />);
    expect(tile('livrées depuis v0.22.0').textContent).toContain('—');
    expect(tile('bloquées').textContent).toContain('—');
  });

  it('sans version étiquetée, la tuile le dit', () => {
    render(<ProjectCard project={project({ versionsPage: undefined })} />);
    expect(tile('livrées depuis la dernière version').textContent).toContain('—');
  });

  it('plan pas reçu : aucun compte, jamais un faux 0', () => {
    render(<ProjectCard project={project({ plan: { state: 'loading' } })} />);
    expect(tile('fiches prêtes').textContent).toContain('—');
    expect(screen.getByLabelText('Depuis le début').textContent).toMatch(/—\s*livrées/);
  });
});

describe('ProjectCard — les trois vignettes', () => {
  it('Dernier objectif : nom, nombre de fiches, état « atteint »', () => {
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernier objectif'));
    expect(v.getByText('recettes — Recettes & découvrabilité')).toBeTruthy();
    expect(v.getByText(/4 fiches/)).toBeTruthy();
    expect(v.getByText('atteint')).toBeTruthy();
  });

  it('Dernier objectif : objectifs non publiés → « non publié »', () => {
    render(<ProjectCard project={project({ objectifs: undefined })} />);
    expect(within(vignette('Dernier objectif')).getByText('non publié')).toBeTruthy();
  });

  it('Dernier sprint : « Sprint N — but », durée, fiches, badge « ok »', () => {
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernier sprint'));
    expect(v.getByText('Sprint 32 — Chaque projet montre ses recettes')).toBeTruthy();
    expect(v.getByText(/4 min · 1 fiche/)).toBeTruthy();
    expect(v.getByText('ok')).toBeTruthy();
  });

  it('Dernier sprint : sans numéro, but ni fiche livrée, le nom du compte rendu', () => {
    render(<ProjectCard project={project({ lastSprints: [sprint({ livrees: [] })] })} />);
    expect(within(vignette('Dernier sprint')).getByText('le-menu-suit-la-maquette')).toBeTruthy();
  });

  it('Dernier sprint : un numéro sans but publié donne « Sprint N — titre de sa première fiche », jamais le nom de fichier', () => {
    render(<ProjectCard project={project({ lastSprints: [sprint({ numero: 92 })] })} />);
    expect(within(vignette('Dernier sprint')).getByText('Sprint 92 — a')).toBeTruthy();
  });

  it('Dernier sprint : des blocages donnent un badge d’attention, des blocages non dits aucun badge', () => {
    render(<ProjectCard project={project({ lastSprints: [sprint({ blocages: 2 })] })} />);
    expect(within(vignette('Dernier sprint')).getByText('2 blocages')).toBeTruthy();
    cleanup();
    render(<ProjectCard project={project({ lastSprints: [sprint({ blocages: null })] })} />);
    expect(within(vignette('Dernier sprint')).queryByText('ok')).toBeNull();
  });

  it('Dernier sprint : aucun compte rendu → « non publié » et la raison, pas de zéro inventé', () => {
    render(<ProjectCard project={project({ lastSprints: undefined })} />);
    const v = within(vignette('Dernier sprint'));
    expect(v.getByText('Aucun compte rendu publié')).toBeTruthy();
    expect(v.getByText('non publié')).toBeTruthy();
    expect(vignette('Dernier sprint').textContent).not.toMatch(/\b0\b/);
  });

  it('Dernière rétro : le nombre de rétros, dates non publiées', () => {
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernière rétro'));
    expect(v.getByText('41 rétros')).toBeTruthy();
    expect(v.getByText('non publié')).toBeTruthy();
  });

  it('Dernière rétro : compteur non publié → « non publié », pas de « 0 rétros »', () => {
    render(
      <ProjectCard
        project={project({ metrics: { done: 1, tokens: '', temps: '', perFiche: '', sprints: 1, runs: 1, retros: '—' } })}
      />,
    );
    const v = vignette('Dernière rétro');
    expect(v.textContent).toContain('non publié');
    expect(v.textContent).not.toMatch(/\b0\b/);
  });
});

describe('ProjectCard — pas de session, pas de commande', () => {
  it('ne montre aucune session ni commande ezk', () => {
    const { container } = render(<ProjectCard project={project()} />);
    expect(container.textContent).not.toMatch(/session/i);
    expect(container.textContent).not.toMatch(/ezk /);
  });
});

describe('ProjectCard — la tuile « Dernière rétro » lit les captures', () => {
  it('montre le thème, la date et le nombre de propositions de la capture la plus récente, avec la puce des décisions PO', async () => {
    serveRetros([
      capture('a.md', '2026-11-04', 'Rétro des sprints 29-30', ['✅', '⏳', '⏳']),
      capture('b.md', '2026-10-01', 'Une rétro plus ancienne', ['✅']),
    ]);
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernière rétro'));
    expect(await v.findByText('Rétro des sprints 29-30')).toBeTruthy();
    expect(v.getByText('2026-11-04 · 3 propositions')).toBeTruthy();
    expect(v.getByText('2 décisions PO')).toBeTruthy();
  });

  it('aucune proposition en attente : pas de puce « décisions PO »', async () => {
    serveRetros([capture('a.md', '2026-11-04', 'Rétro soldée', ['✅', '❌'])]);
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernière rétro'));
    expect(await v.findByText('Rétro soldée')).toBeTruthy();
    expect(v.queryByText(/décision/)).toBeNull();
  });

  it('sans capture publiée, la tuile garde « non publié » et le compte', async () => {
    serveRetros([]);
    render(<ProjectCard project={project()} />);
    const v = within(vignette('Dernière rétro'));
    expect(v.getByText('41 rétros')).toBeTruthy();
    expect(v.getByText('non publié')).toBeTruthy();
  });

  it('un clic sur chaque tuile ouvre la page de son objet', async () => {
    serveRetros([capture('a.md', '2026-11-04', 'Rétro des sprints 29-30', ['⏳'])]);
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project({ lastSprints: [sprint({ slug: 'le-sprint', numero: 32, but: 'Un but' })] })} onOpenTile={onOpenTile} />);
    await userEvent.click(vignette('Dernier objectif'));
    await userEvent.click(vignette('Dernier sprint'));
    await within(vignette('Dernière rétro')).findByText('Rétro des sprints 29-30');
    await userEvent.click(vignette('Dernière rétro'));
    expect(onOpenTile.mock.calls.map((c) => c[0])).toEqual([
      { kind: 'objectif', slug: 'recettes' },
      { kind: 'sprint', slug: 'le-sprint' },
      { kind: 'retro', file: 'a.md', title: 'Rétro des sprints 29-30' },
    ]);
  });
});

describe('ProjectCard — les tuiles se cliquent partout (fiche 20261128124923433)', () => {
  it('un clic sur le libellé ou la méta d’une vignette ouvre son objet, pas seulement sur son titre', async () => {
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project({ lastSprints: [sprint({ slug: 'le-sprint', numero: 32, but: 'Un but' })] })} onOpenTile={onOpenTile} />);
    await userEvent.click(within(vignette('Dernier objectif')).getByText('Dernier objectif'));
    await userEvent.click(within(vignette('Dernier sprint')).getByText(/4 min · 1 fiche/));
    expect(onOpenTile.mock.calls.map((c) => c[0])).toEqual([
      { kind: 'objectif', slug: 'recettes' },
      { kind: 'sprint', slug: 'le-sprint' },
    ]);
  });

  it('une vignette se rejoint au clavier et s’ouvre avec Entrée ou Espace', async () => {
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project()} onOpenTile={onOpenTile} />);
    const v = vignette('Dernier objectif');
    v.focus();
    expect(document.activeElement).toBe(v);
    await userEvent.keyboard('{Enter}');
    expect(onOpenTile).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    expect(onOpenTile).toHaveBeenCalledTimes(2);
  });

  it('une vignette sans objet publié n’est pas cliquable', async () => {
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project({ objectifs: undefined })} onOpenTile={onOpenTile} />);
    const v = vignette('Dernier objectif');
    expect(v.hasAttribute('tabindex')).toBe(false);
    await userEvent.click(v);
    expect(onOpenTile).not.toHaveBeenCalled();
  });

  it('chaque compteur ouvre sa page : prêtes et bloquées → Process, livrées depuis la version → Versions', async () => {
    const onOpenTile = vi.fn();
    render(<ProjectCard project={project()} onOpenTile={onOpenTile} />);
    await userEvent.click(tile('fiches prêtes'));
    await userEvent.click(tile('bloquées'));
    await userEvent.click(tile('livrées depuis v0.22.0'));
    expect(onOpenTile.mock.calls.map((c) => c[0])).toEqual([
      { kind: 'page', view: 'process' },
      { kind: 'page', view: 'process' },
      { kind: 'page', view: 'versions' },
    ]);
  });

  it('un compteur s’ouvre au clavier avec Entrée ; sans ouverture demandée il n’est pas cliquable', async () => {
    const onOpenTile = vi.fn();
    const { unmount } = render(<ProjectCard project={project()} onOpenTile={onOpenTile} />);
    tile('fiches prêtes').focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpenTile).toHaveBeenCalledWith({ kind: 'page', view: 'process' });
    unmount();
    render(<ProjectCard project={project()} />);
    expect(tile('fiches prêtes').hasAttribute('tabindex')).toBe(false);
  });
});

describe('ProjectCard — le titre d’une tuile cliquable est du texte (fiche 20261129160038195)', () => {
  it('ni lien ni bouton de titre dans une vignette ouverte ; la tuile dit ce qu’elle ouvre', () => {
    render(<ProjectCard project={project({ lastSprints: [sprint({ slug: 'le-sprint', numero: 32, but: 'Un but' })] })} onOpenTile={vi.fn()} />);
    const tile = vignette('Dernier sprint');
    expect(tile.getAttribute('aria-label')).toBe('Ouvrir Dernier sprint : Sprint 32 — Un but');
    expect(tile.getAttribute('tabindex')).toBe('0');
    expect(within(tile).queryAllByRole('button')).toHaveLength(0);
    expect(within(tile).queryAllByRole('link')).toHaveLength(0);
    expect(within(tile).getByText('Sprint 32 — Un but').closest('a, button')).toBeNull();
  });
});
