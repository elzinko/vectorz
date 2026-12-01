/**
 * La vue Process (fiches 20261102123552183 et 20261126170000108) : « En clair », cinq tuiles de fiches par
 * statut, le schéma, les étapes de chaque compétence, qui appelle qui, livrer une version, l'équipe.
 * Tout vient de la méthode ; ce qu'elle ne publie pas s'écrit « non publié », jamais un faux zéro.
 */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyCriteria, buildRows, EMPTY_FILTERS, HIDE_PARKED_AT_OPEN, STAGE_LABEL, STAGE_ORDER } from './fichesListModel.js';
import { ProcessView } from './ProcessView.js';
import type { ProcessShow } from './processShow.js';
import { processShowExample } from './testing/processShowExample.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail, ProjectProcess } from './types.js';

// La carte a son propre test (ProcessMap.test.tsx) : ici, un repère suffit.
vi.mock('./ProcessMap.js', () => ({ ProcessMap: () => <div data-testid="process-map" /> }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const base = BOARD_DATA.vectorz as BoardProject;
const example = processShowExample();

const stage = (id: ProjectProcess['stages'][0]['stage'], label: string, total: number) => ({ stage: id, label, fiches: [], total });
const process: ProjectProcess = {
  github: true,
  reviewUnknown: false,
  stages: [
    stage('idee', 'Idée', 20),
    stage('prete', 'Prête', 0),
    stage('en-sprint', 'En sprint', 1),
    stage('en-revue', 'En revue', 2),
    stage('livree', 'Livrée', 336),
  ],
};

const agents: NonNullable<NonNullable<BoardProject['config']>['agents']> = [
  { agent: 'ezk-reviewer', tier: 'high', model: 'claude-opus-4-8', effort: 'high', source: 'defaut' },
  { agent: 'ezk-dev', tier: 'middle', model: 'sonnet', effort: 'medium', source: 'tier-projet' },
  { agent: 'ezk-chef', tier: 'low', model: 'haiku', effort: 'low', source: 'agent' },
  { agent: 'ezk-steward', error: 'Tier inconnu pour ezk-steward : « enorme »' },
];
const config = { ...(base.config as NonNullable<BoardProject['config']>), agents };

const serve = (body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => body })));

const show = async (
  over: Partial<BoardProject> = {},
  contract: ProcessShow | null = example,
  onOpenConfig = vi.fn(),
  onSeeFiches = vi.fn(),
) => {
  if (contract) serve({ state: 'ok', process: contract });
  else serve({ state: 'unavailable', reason: 'ezk trop ancien' });
  render(
    <ProcessView
      project={{ ...base, name: 'vectorz', processState: { state: 'ok' }, process, config, ...over }}
      onOpenConfig={onOpenConfig}
      onSeeFiches={onSeeFiches}
      tab="deroule"
      onTabChange={() => {}}
      annuaire={{ onOpenGraph: () => {}, onOpenCatalogue: () => {}, onOpenLaw: () => {}, onOpenObjet: () => {} }}
    />,
  );
  return onOpenConfig;
};

/** Des fiches dont les comptes diffèrent de ceux du process : 2 idées bloquées, 1 libre, 1 parkée (masquée à l'ouverture). */
const fiche = (id: string, status: FicheDetail['status'], extra: Partial<FicheDetail> = {}): FicheDetail => ({
  id,
  title: `fiche ${id}`,
  prio: 'P2',
  status,
  ver: '',
  enclair: '—',
  ctx: '—',
  crit: [],
  verif: '—',
  ...extra,
});
const tileFiches: Record<string, FicheDetail> = {
  i1: fiche('i1', 'idea', { blocked: 'attend i3' }),
  i2: fiche('i2', 'idea', { blocked: 'attend i3' }),
  i3: fiche('i3', 'idea'),
  pk: fiche('pk', 'parked'),
  r1: fiche('r1', 'ready'),
  w1: fiche('w1', 'wip'),
  w2: fiche('w2', 'wip'),
  d1: fiche('d1', 'done'),
  d2: fiche('d2', 'done'),
};
/** Le process place `w2` en revue ; ses totaux (20 / 336) ne sont pas ceux de la page Fiches. */
const placed: ProjectProcess = {
  ...process,
  stages: process.stages.map((s) =>
    s.stage === 'en-revue' ? { ...s, fiches: [{ id: 'w2', title: 'fiche w2', priority: 'P2', version: '', branch: null, pr: null, session: null }] } : s,
  ),
};
const tilesOf = (): HTMLElement[] => within(card('Mes fiches par statut')).getAllByRole('button').filter((b) => b.classList.contains('pc-stat'));
const tileNamed = (stageLabel: string): HTMLElement => within(card('Mes fiches par statut')).getByRole('button', { name: `Ouvrir les fiches ${stageLabel}` });
const card = (title: string): HTMLElement =>
  screen.getByRole('heading', { level: 3, name: new RegExp(`^${title}`) }).closest('section') as HTMLElement;
/** La ligne d'un tableau dont l'en-tête de ligne porte ce texte. */
const rowOf = (scope: HTMLElement, name: string): HTMLElement =>
  within(scope)
    .getAllByRole('rowheader')
    .find((h) => h.textContent === name)
    ?.closest('tr') as HTMLElement;
const sections = async (): Promise<void> => {
  await screen.findByRole('button', { name: 'Revue adverse' });
};

describe('ProcessView — En clair et fiches par statut', () => {
  it('ouvre sur « En clair », avec son « i »', async () => {
    await show();
    const clair = card('En clair');
    expect(within(clair).getByText(/Tout part d'une/)).toBeTruthy();
    expect(within(clair).getByRole('button', { name: /^Aide : / })).toBeTruthy();
  });

  it('cinq tuiles dans l’ordre idée · prête · en sprint · en revue · livrée, avec leur compteur', async () => {
    await show({ fiches: tileFiches, process: placed });
    const tiles = tilesOf();
    expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Ouvrir les fiches idée',
      'Ouvrir les fiches prête',
      'Ouvrir les fiches en sprint',
      'Ouvrir les fiches en revue',
      'Ouvrir les fiches livrée',
    ]);
    expect(tiles.map((t) => within(t).getByTestId('tile-count').textContent)).toEqual(['3', '1', '1', '1', '2']);
  });

  it.each([
    ['idée', 'idée'],
    ['prête', 'prête'],
    ['en sprint', 'en sprint'],
    ['en revue', 'en revue'],
    ['livrée', 'livrée'],
  ])('un clic sur la case « %s » ouvre les Fiches filtrées sur le libellé « %s »', async (name, etape) => {
    const onSeeFiches = vi.fn();
    await show({ fiches: tileFiches, process: placed }, example, vi.fn(), onSeeFiches);
    await userEvent.click(tileNamed(name));
    expect(onSeeFiches).toHaveBeenCalledTimes(1);
    expect(onSeeFiches).toHaveBeenCalledWith({ filters: { etape: [etape] } });
  });

  it('au clavier, Entrée et Espace ouvrent la case', async () => {
    const onSeeFiches = vi.fn();
    await show({ fiches: tileFiches, process: placed }, example, vi.fn(), onSeeFiches);
    tileNamed('prête').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onSeeFiches).toHaveBeenCalledTimes(2);
  });

  it('le compte d’une case est celui de la page ouverte, même quand le process publie un autre total', async () => {
    // Le process annonce 20 idées et 336 livrées ; la page Fiches, parkées masquées, en montre 3 et 2.
    await show({ fiches: tileFiches, process: placed });
    const rows = buildRows({ ...base, fiches: tileFiches, process: placed });
    for (const [i, stageId] of STAGE_ORDER.entries()) {
      const page = applyCriteria(rows, { searches: [], filters: { ...EMPTY_FILTERS, etape: [STAGE_LABEL[stageId]] }, hideParked: HIDE_PARKED_AT_OPEN }).length;
      expect(within(tilesOf()[i] as HTMLElement).getByTestId('tile-count').textContent).toBe(String(page));
    }
    expect(placed.stages.map((s) => s.total)).toEqual([20, 0, 1, 2, 336]);
  });

  it('la case idée dit ses fiches bloquées, comptées comme la page Fiches', async () => {
    await show({ fiches: tileFiches, process: placed });
    expect(within(tileNamed('idée')).getByText('à groomer · 2 bloquées')).toBeTruthy();
    expect(within(tileNamed('prête')).getByText('tirable')).toBeTruthy();
  });

  it('une seule fiche bloquée s’écrit au singulier', async () => {
    await show({ fiches: { ...tileFiches, i2: { ...tileFiches.i2, blocked: undefined } } as typeof tileFiches, process: placed });
    expect(within(tileNamed('idée')).getByText('à groomer · 1 bloquée')).toBeTruthy();
  });

  it('sans fiche bloquée, la case idée n’ajoute rien', async () => {
    const free = Object.fromEntries(Object.entries(tileFiches).map(([id, fiche]) => [id, { ...fiche, blocked: undefined }]));
    await show({ fiches: free, process: placed });
    expect(within(tileNamed('idée')).getByText('à groomer')).toBeTruthy();
    expect(screen.queryByText(/bloquées/)).toBeNull();
  });

  it('une fiche parkée bloquée n’entre ni dans le compte ni dans les bloquées, comme dans la page', async () => {
    const onlyParkedBlocked = { ...tileFiches, i1: { ...tileFiches.i1, blocked: undefined }, i2: { ...tileFiches.i2, blocked: undefined }, pk: { ...tileFiches.pk, blocked: 'attend' } } as typeof tileFiches;
    await show({ fiches: onlyParkedBlocked, process: placed });
    expect(screen.queryByText(/bloquées/)).toBeNull();
  });

  it('fiches pas encore lues : « — », la case ne s’ouvre pas et n’est pas atteignable au clavier', async () => {
    const onSeeFiches = vi.fn();
    await show({ fiches: undefined, process: placed }, example, vi.fn(), onSeeFiches);
    const tiles = within(card('Mes fiches par statut')).getAllByRole('group');
    expect(tiles.map((t) => within(t).getByTestId('tile-count').textContent)).toEqual(['—', '—', '—', '—', '—']);
    for (const tile of tiles) {
      expect(tile.hasAttribute('tabindex')).toBe(false);
      expect(tile.hasAttribute('data-openable')).toBe(false);
    }
    await userEvent.click(tiles[0] as HTMLElement);
    expect(onSeeFiches).not.toHaveBeenCalled();
    expect(screen.queryByText(/bloquées/)).toBeNull();
  });

  it('plan inconnu : aucun chiffre venu d’ailleurs, aucune case ouvrable', async () => {
    await show({ fiches: tileFiches, process: placed, plan: { state: 'loading' } });
    expect(within(card('Mes fiches par statut')).queryAllByRole('button', { name: /^Ouvrir/ })).toHaveLength(0);
    expect(screen.getAllByTestId('tile-count').map((c) => c.textContent)).toEqual(['—', '—', '—', '—', '—']);
  });

  it('chaque case est une cible unique au nom « Ouvrir … », sans lien ni bouton dedans', async () => {
    await show({ fiches: tileFiches, process: placed });
    for (const tile of tilesOf()) {
      expect(tile.getAttribute('tabindex')).toBe('0');
      expect(tile.hasAttribute('data-openable')).toBe(true);
      expect(tile.getAttribute('aria-label')).toMatch(/^Ouvrir les fiches /);
      expect(within(tile).queryAllByRole('link')).toHaveLength(0);
      expect(within(tile).queryAllByRole('button')).toHaveLength(0);
    }
  });

  it('le kanban des fiches a disparu : plus de colonnes, plus de cartes de fiche', async () => {
    await show();
    expect(screen.queryByRole('heading', { level: 4 })).toBeNull();
    expect(document.querySelector('.kanban')).toBeNull();
  });

  it('GitHub coupé : « en revue » est dite inconnue, sans faux chiffre', async () => {
    await show({ process: { ...process, github: false, reviewUnknown: true } });
    expect(screen.getByRole('note').textContent).toMatch(/^Ce projet a coupé GitHub : l'étape « en revue » est inconnue/);
    const revue = within(card('Mes fiches par statut')).getByRole('group', { name: 'en revue' });
    expect(within(revue).getByTestId('tile-count').textContent).toBe('—');
  });

  it('une méthode trop ancienne : les tuiles disent pourquoi, sans compteur', async () => {
    await show({ processState: { state: 'unavailable', reason: 'ezk a échoué (code 2)' }, process: undefined });
    expect(screen.getByRole('status').textContent).toBe('process indisponible : ezk a échoué (code 2)');
    expect(screen.queryAllByRole('group', { name: /idée|prête|livrée/ })).toHaveLength(0);
  });

  it('en lecture : la vue attend', async () => {
    await show({ processState: { state: 'loading' }, process: undefined });
    expect(screen.getByRole('status').textContent).toBe('process indisponible : process en cours de lecture');
  });

  it('montre le schéma en ligne, et les parkées à part, hors flux', async () => {
    await show({ funnel: { ...base.funnel, parked: 85 } });
    expect(screen.getByTestId('process-map')).toBeTruthy();
    expect(screen.getByText(/hors flux/).textContent).toBe('Parkées : 85 — hors flux, en attente du PO');
  });

  it('plan inconnu : pas de faux zéro de parkées', async () => {
    await show({ plan: { state: 'loading' } });
    expect(screen.queryByText(/Parkées/)).toBeNull();
  });
});

describe('ProcessView — les étapes de chaque compétence', () => {
  it('une rangée par compétence, ses étapes dans l’ordre', async () => {
    await show();
    await sections();
    const sprint = within(card('Étapes de chaque compétence')).getByRole('group', { name: 'Étapes de /ezk-sprint' });
    expect(within(sprint).getAllByRole('button').map((b) => b.textContent)).toEqual(
      example.skills.find((s) => s.id === 'ezk-sprint')?.etapes.map((e) => e.titre),
    );
  });

  it('une étape ouvre son détail ; ce que la méthode ne publie pas est dit tel quel', async () => {
    await show();
    await sections();
    await userEvent.click(screen.getByRole('button', { name: 'Revue adverse' }));
    const detail = screen.getByRole('complementary', { name: "Détail de l'étape Revue adverse" });
    expect(within(detail).getByText('ezk-reviewer')).toBeTruthy();
    expect(within(detail).getByText('performant')).toBeTruthy();
    expect(within(detail).getByText('Règles appliquées').nextElementSibling?.textContent).toContain(
      example.skills.find((s) => s.id === 'ezk-sprint')?.etapes.find((e) => e.id === 'revue-adverse')?.regles[0] ?? '?',
    );
    expect(within(detail).getByText('Moment émis').nextElementSibling?.textContent).toBe('non publié');
    expect(within(detail).getByText('Effet sur la fiche').nextElementSibling?.textContent).toBe('non publié');
    expect(within(detail).getByText('Dernier passage observé').nextElementSibling?.textContent).toMatch(/^non tracé/);
  });

  it('le détail se ferme', async () => {
    await show();
    await sections();
    await userEvent.click(screen.getByRole('button', { name: 'Revue adverse' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fermer le détail' }));
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('sans contrat : les blocs tirés du contrat disent pourquoi, jamais de données inventées', async () => {
    await show({}, null);
    await waitFor(() => expect(screen.getByText('étapes indisponibles : ezk trop ancien')).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Revue adverse' })).toBeNull();
  });
});

describe('ProcessView — qui appelle qui', () => {
  it('les compétences, les agents par étape et les commandes partagées viennent du contrat', async () => {
    await show();
    await sections();
    const liens = card('Qui appelle qui');
    const appels = within(liens).getByRole('table', { name: 'Une compétence en appelle d’autres' });
    const backlog = rowOf(appels, '/ezk-backlog');
    expect(within(backlog).getByText('/ezk-sprint')).toBeTruthy();
    const archive = rowOf(appels, '/ezk-archive');
    expect(within(archive).getByText('aucune')).toBeTruthy();

    const agentsTable = within(liens).getByRole('table', { name: 'Un agent joue dans plusieurs étapes' });
    const reviewer = rowOf(agentsTable, 'ezk-reviewer');
    expect(within(reviewer).getByText('7 · Revue adverse')).toBeTruthy();

    const commandes = within(liens).getByRole('table', { name: 'Une commande sert à plusieurs compétences' });
    const retro = rowOf(commandes, '/ezk-retro');
    expect(within(retro).getByText('aussi /ezk-backlog')).toBeTruthy();
  });

  it('une commande est du texte, pas un bouton', async () => {
    await show();
    await sections();
    const commandes = within(card('Qui appelle qui')).getByRole('table', { name: 'Une commande sert à plusieurs compétences' });
    expect(within(commandes).queryAllByRole('button')).toHaveLength(0);
  });

  it('un agent connu de la config mais sans étape arrive à zéro, et le dit', async () => {
    await show();
    await sections();
    const agentsTable = within(card('Qui appelle qui')).getByRole('table', { name: 'Un agent joue dans plusieurs étapes' });
    const chef = rowOf(agentsTable, 'ezk-chef');
    expect(within(chef).getByText('0')).toBeTruthy();
  });
});

describe('ProcessView — livrer une version', () => {
  it('liste cinq étapes et renvoie à Configuration', async () => {
    const onOpenConfig = await show();
    const livrer = card('Livrer une version');
    expect(within(livrer).getAllByRole('term')).toHaveLength(5);
    await userEvent.click(within(livrer).getByRole('button', { name: /Réglé dans Configuration/ }));
    expect(onOpenConfig).toHaveBeenCalledTimes(1);
  });

  it('la commande des tests n’est pas publiée : l’écran le dit', async () => {
    await show();
    expect(within(card('Livrer une version')).getByText('non publié')).toBeTruthy();
  });
});

describe('ProcessView — équipe', () => {
  it('un niveau en français par agent, et ce qui le règle', async () => {
    await show();
    await sections();
    const equipe = card('Équipe');
    const row = (agent: string) => rowOf(equipe, agent);
    expect(within(row('ezk-reviewer')).getByText('performant')).toBeTruthy();
    expect(within(row('ezk-reviewer')).getByText('défaut de la méthode')).toBeTruthy();
    expect(within(row('ezk-dev')).getByText('standard')).toBeTruthy();
    expect(within(row('ezk-dev')).getByText('tier du projet')).toBeTruthy();
    expect(within(row('ezk-chef')).getByText('économe')).toBeTruthy();
    expect(within(row('ezk-chef')).getByText('réglé pour cet agent')).toBeTruthy();
  });

  it('un agent mal configuré dit pourquoi', async () => {
    await show();
    await sections();
    const row = rowOf(card('Équipe'), 'ezk-steward');
    expect(within(row).getByText(/Tier inconnu/)).toBeTruthy();
  });

  it('config non publiée : « non publié », pas de ligne inventée', async () => {
    await show({ config: undefined });
    await sections();
    const equipe = card('Équipe');
    expect(within(equipe).getByText('non publié')).toBeTruthy();
    expect(within(equipe).queryAllByRole('row')).toHaveLength(0);
  });
});
