/**
 * Les pages Versions et Une version (fiche 20261124111115783) : à versionner, en construction,
 * étiquetées de la plus récente à la plus ancienne, la page d'une version et son fil d'Ariane. Une
 * donnée non publiée s'écrit « non publié », jamais « 0 ». La coupe reste une commande.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VersionsView, repartitionLivrees } from './VersionsView.js';
import { isPublished } from './testing/methodPublished.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardProject, FicheDetail, VersionLot, VersionsPage } from './types.js';

afterEach(cleanup);

const fiche = (id: string, title: string): FicheDetail =>
  ({ id, title, prio: 'P1', status: 'done', ver: '', enclair: '', ctx: '', crit: [], verif: '', blocked: '' }) as FicheDetail;

const lot = (version: string, extra: Partial<VersionLot> = {}): VersionLot => ({
  version,
  nom: null,
  milestones: [],
  etat: 'livree',
  cycleDeVie: 'livree',
  etiquette: version,
  dateEtiquette: '2026-11-01T10:00:00+01:00',
  livrees: [],
  aFaire: [],
  pretes: [],
  bloquees: [],
  ...extra,
});

const page: VersionsPage = {
  lots: [
    lot('v0.1.0', { nom: 'Le socle dit vrai', livrees: ['f1'], dateEtiquette: '2026-08-01T10:00:00+02:00' }),
    lot('v0.2.0', { livrees: ['f2', 'f3'], milestones: ['board'] }),
    lot('v0.3.0', {
      nom: 'En cours',
      etat: 'en-cours',
      cycleDeVie: 'brouillon',
      etiquette: null,
      dateEtiquette: null,
      aFaire: ['f4'],
      pretes: ['f4'],
    }),
  ],
  prochaineCoupe: {
    derniereEtiquette: 'v0.2.0',
    livrees: [],
    nombre: 0,
    gate: {
      version: 'v0.2.0',
      verdict: 'GO',
      date: '2026-11-01T10:00:00Z',
      passes: [{ id: 'tests', title: 'Tests', go: true, sautee: false }],
    },
    numeroPropose: null,
  },
};

const project: BoardProject = {
  ...(BOARD_DATA.vectorz as BoardProject),
  plan: { state: 'ok' },
  versionsPage: page,
  objectifs: [
    {
      slug: 'board',
      nom: 'Mission control lisible',
      status: 'in-progress',
      total: 10,
      shipped: 7,
      counts: {},
      aFaire: [],
      livrees: ['f2'],
      versions: ['v0.2.0'],
    },
  ],
  fiches: { f1: fiche('f1', 'Première'), f2: fiche('f2', 'Deuxième'), f3: fiche('f3', 'Troisième'), f4: fiche('f4', 'Quatrième') },
};

const now = new Date('2026-11-24T12:00:00Z');

describe('VersionsView — la liste', () => {
  it('les versions étiquetées vont de la plus récente à la plus ancienne, avec nom ou « non publié »', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell')[0]?.textContent)).toEqual(['v0.2.0', 'v0.1.0']);
    expect(rows[0]?.textContent).toContain('non publié');
    const pastille = within(rows[0] as HTMLElement).getByText('board');
    expect(pastille.className).toContain('chip ms');
    expect(pastille.getAttribute('title')).toBe('Mission control lisible');
    expect(rows[0]?.textContent).toContain('il y a 23 j');
    expect(rows[1]?.textContent).toContain('Le socle dit vrai');
  });

  const block = (): HTMLElement => screen.getByRole('heading', { name: /À versionner/ }).closest('section') as HTMLElement;

  it('« À versionner » dit l’étiquette, son âge, le nombre livré depuis et la gate', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(block().textContent).toContain('Depuisv0.2.0il y a 23 j');
    expect(block().textContent).toContain('0 fiches livrées');
    expect(block().textContent).toContain('GO');
    expect(block().textContent).toContain('Tests : GO');
  });

  it('la liste « Prochaine version » propose les trois suites de la dernière étiquette, la mineure d’abord et choisie', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    const select = within(block()).getByLabelText('Prochaine version') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['v0.3.0', 'v0.2.1', 'v1.0.0']);
    expect(select.value).toBe('v0.3.0');
    expect([...select.options].map((o) => o.title)).toEqual(['mineure', 'correctif', 'majeure']);
  });

  it('sans étiquette publiée, pas de liste ni de bouton : « non publié » (aucune commande à nommer sans numéro)', () => {
    const none = { ...project, versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, derniereEtiquette: null } } };
    render(<VersionsView project={none} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(within(block()).queryByRole('combobox')).toBeNull();
    expect(block().textContent).toContain('Prochaine versionnon publié');
    expect(within(block()).queryByRole('button', { name: 'Versionner' })).toBeNull();
  });

  it('une étiquette qui n’est pas un numéro vX.Y.Z ne donne pas de liste', () => {
    const odd = { ...project, versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, derniereEtiquette: 'banc-vierge' } } };
    render(<VersionsView project={odd} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(within(block()).queryByRole('combobox')).toBeNull();
  });

  it('le compte « N fiches livrées » ouvre Fiches sur CES fiches-là : son nombre est celui de la liste publiée', async () => {
    const onSeeLivrees = vi.fn();
    const since = ['f1', 'f2', 'f3'].map((id) => ({ id, titre: id, objectif: 'board' }));
    const withList = { ...project, versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, livrees: since, nombre: 3 } } };
    render(<VersionsView project={withList} onOpenFiche={() => {}} onSeeLivrees={onSeeLivrees} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    await userEvent.click(within(block()).getByRole('button', { name: '3 fiches livrées' }));
    expect(onSeeLivrees).toHaveBeenCalledWith({ label: 'livrées depuis v0.2.0', ids: ['f1', 'f2', 'f3'] });
  });

  it('sans liste publiée (méthode plus ancienne), le compte reste un texte sans lien', () => {
    const noList = { ...project, versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, livrees: undefined as never, nombre: 5 } } };
    render(<VersionsView project={noList} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(block().textContent).toContain('5 fiches livrées');
    expect(within(block()).queryByRole('button', { name: /fiches livrées/ })).toBeNull();
  });

  it('le « i » de « Versionner » dit la vérité : la gate se joue par `ezk release`, puis `version tag` pose l’étiquette locale', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    const help = within(block()).getByRole('button', { name: /^Aide : / });
    const text = help.getAttribute('title') ?? '';
    expect(text).toContain('ezk release <numéro>');
    expect(text).toContain('ezk backlog version tag <numéro>');
    expect(text).toContain('étiquette locale');
    expect(text).toContain('le push reste un geste à confirmer');
  });

  it('un nombre non publié s’écrit « non publié », jamais 0', () => {
    const p = { ...project, versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, nombre: null } } };
    render(<VersionsView project={p} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(screen.getByText('fiches livrées depuis : non publié')).toBeTruthy();
  });

  it('« En construction » liste les versions sans étiquette avec leur état en mots', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    const block = screen.getByText('En construction — 1').closest('section') as HTMLElement;
    expect(block.textContent).toContain('v0.3.0');
    expect(block.textContent).toContain('en construction');
    expect(block.textContent).toContain('1 à faire · 1 prêtes');
  });

  it('sans version en construction, la carte « En construction » est absente, comme dans la maquette', () => {
    const allTagged = { ...project, versionsPage: { ...page, lots: page.lots.filter((l) => l.etiquette !== null) } };
    render(<VersionsView project={allTagged} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    expect(screen.queryByText(/En construction/)).toBeNull();
  });

  const withGate = (version: string, verdict: 'GO' | 'NO-GO'): BoardProject => ({
    ...project,
    versionsPage: { ...page, prochaineCoupe: { ...page.prochaineCoupe, gate: { version, verdict, date: '2026-11-01T10:00:00Z', passes: [] } } },
  });
  const shownHint = (): string => screen.getAllByRole('status').map((s) => s.textContent).join('|');

  it('sans verdict de gate pour ce numéro, « Versionner » montre d’abord la gate, puis l’étiquette — jamais `tag` seul', async () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    const button = screen.getByRole('button', { name: 'Versionner' });
    expect(button.className).toBe('btn po sm');
    await userEvent.click(button);
    expect(shownHint()).toBe('à lancer : ezk release v0.3.0, puis l’étiquette : ezk backlog version tag v0.3.0');
    await userEvent.selectOptions(screen.getByLabelText('Prochaine version'), 'v0.2.1');
    expect(shownHint()).toBe('à lancer : ezk release v0.2.1, puis l’étiquette : ezk backlog version tag v0.2.1');
    expect(button.getAttribute('title')).toBe('ezk release v0.2.1, puis ezk backlog version tag v0.2.1');
  });

  it('avec un verdict GO pour le numéro choisi, « Versionner » montre `tag` ; changer de numéro redonne la gate', async () => {
    render(<VersionsView project={withGate('v0.3.0', 'GO')} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Versionner' }));
    expect(shownHint()).toBe('à lancer : ezk backlog version tag v0.3.0');
    await userEvent.selectOptions(screen.getByLabelText('Prochaine version'), 'v1.0.0');
    expect(shownHint()).toContain('ezk release v1.0.0, puis l’étiquette');
  });

  it('un verdict NO-GO pour ce numéro ne débloque pas `tag` : la gate se rejoue d’abord', async () => {
    render(<VersionsView project={withGate('v0.3.0', 'NO-GO')} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Versionner' }));
    expect(shownHint()).toContain('ezk release v0.3.0, puis');
  });

  it('chaque commande montrée existe côté méthode : les trois numéros (gate et étiquette) et la page d’une version à clore', async () => {
    const shown: string[] = [];
    const codes = (): string[] => [...document.querySelectorAll('.cmd code')].map((c) => c.textContent ?? '');
    for (const choice of ['v0.3.0', 'v0.2.1', 'v1.0.0']) {
      const { unmount } = render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} now={now} onFocusChange={() => {}} />);
      await userEvent.selectOptions(screen.getByLabelText('Prochaine version'), choice);
      await userEvent.click(screen.getByRole('button', { name: 'Versionner' }));
      shown.push(...codes());
      unmount();
    }
    const closing = { ...page, lots: [...page.lots, lot('v0.4.0', { etat: 'a-clore', etiquette: null, dateEtiquette: null })] };
    render(<VersionsView project={{ ...project, versionsPage: closing }} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.4.0" now={now} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Versionner v0.4.0' }));
    shown.push(...codes());
    expect(shown).toHaveLength(8);
    for (const command of shown) expect(isPublished(command), command).toBe(true);
    expect(shown.filter((c) => c.startsWith('ezk release '))).toHaveLength(4);
  });
});

describe('VersionsView — la page d’une version', () => {
  it('s’ouvre au clic, signale la version ouverte à Board et n’a pas de fil d’Ariane propre', async () => {
    const onFocusChange = vi.fn();
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} onFocusChange={onFocusChange} now={now} />);
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir v0.2.0' }));
    expect(onFocusChange).toHaveBeenCalledWith('v0.2.0');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('heading', { name: 'v0.2.0' })).toBeTruthy();
  });

  it('s’ouvre directement sur la version demandée par Board', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.1.0" now={now} onFocusChange={() => {}} />);
    expect(screen.getByRole('heading', { name: 'v0.1.0 Le socle dit vrai' })).toBeTruthy();
  });

  it('montre en-tête, objectifs en cartes, qui l’a livrée puis fiches livrées, dans cet ordre', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.2.0" now={now} onFocusChange={() => {}} />);
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent?.replace(/\s*i$/, ''));
    expect(titles.slice(0, 4)).toEqual(['En-tête', 'Objectifs de cette version', "Qui l'a livrée", 'Fiches livrées']);
    const objectifs = screen.getByRole('heading', { name: /Objectifs de cette version/ }).closest('section') as HTMLElement;
    expect(within(objectifs).getByText('board').className).toContain('chip ms');
    expect(objectifs.textContent).toContain('Mission control lisible');
    expect(objectifs.textContent).toContain('1 fiches livrées ici · 7 / 10 livrées au total');
    expect(screen.getByText('non publié : la méthode ne publie pas les sprints.')).toBeTruthy();
  });

  it('l’en-tête pose le compte des livrées en grand, celui de la liste de la page', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.2.0" now={now} onFocusChange={() => {}} />);
    const header = screen.getByRole('heading', { name: /En-tête/ }).closest('section') as HTMLElement;
    const big = header.querySelector('.ver-big') as HTMLElement;
    const lot = project.versionsPage?.lots.find((l) => l.version === 'v0.2.0');
    expect(big.textContent).toBe(String(lot?.livrees.length));
    expect(big.closest('span')?.textContent).toContain(`${lot?.livrees.length} fiches livrées`);
  });

  it('un objectif non publié dit « non publié », jamais 0', () => {
    const p = { ...project, objectifs: [] };
    render(<VersionsView project={p} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.2.0" now={now} onFocusChange={() => {}} />);
    expect(screen.getByText('fiches livrées ici : non publié')).toBeTruthy();
  });

  it('les fiches livrées s’affichent par pages courtes avec « Afficher plus » et un compteur de ce qui est affiché', async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `g${i}`);
    const many = {
      ...project,
      fiches: { ...project.fiches, ...Object.fromEntries(ids.map((id) => [id, fiche(id, `Fiche ${id}`)])) },
      versionsPage: { ...page, lots: [lot('v0.9.0', { livrees: ids }), ...page.lots] },
    };
    const onOpenFiche = vi.fn();
    render(<VersionsView project={many} onOpenFiche={onOpenFiche} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.9.0" now={now} onFocusChange={() => {}} />);
    expect(screen.getByText('8 sur 12 fiches')).toBeTruthy();
    expect(screen.queryByLabelText('Ouvrir Fiche g8')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(screen.getByText('12 sur 12 fiches')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
    await userEvent.click(screen.getByLabelText('Ouvrir Fiche g11'));
    expect(onOpenFiche).toHaveBeenCalledWith('g11');
  });

  it('« Versionner » d’une version à clore ne pose rien : il montre la gate puis l’étiquette, aussi en infobulle', async () => {
    const closing = { ...page, lots: [...page.lots, lot('v0.4.0', { etat: 'a-clore', etiquette: null, dateEtiquette: null, livrees: ['f1'] })] };
    render(<VersionsView project={{ ...project, versionsPage: closing }} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.4.0" now={now} onFocusChange={() => {}} />);
    const btn = screen.getByRole('button', { name: 'Versionner v0.4.0' });
    expect(btn.getAttribute('title')).toBe('ezk release v0.4.0, puis ezk backlog version tag v0.4.0');
    await userEvent.click(btn);
    expect(screen.getByRole('status').textContent).toBe('à lancer : ezk release v0.4.0, puis l’étiquette : ezk backlog version tag v0.4.0');
  });

  it('avec un verdict GO pour cette version, le bouton de sa page montre `tag` seul', async () => {
    const closing = { ...page, lots: [...page.lots, lot('v0.4.0', { etat: 'a-clore', etiquette: null, dateEtiquette: null })] };
    const gate = { version: 'v0.4.0', verdict: 'GO' as const, date: '2026-11-01T10:00:00Z', passes: [] };
    const versionsPage = { ...closing, prochaineCoupe: { ...closing.prochaineCoupe, gate } };
    render(<VersionsView project={{ ...project, versionsPage }} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.4.0" now={now} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Versionner v0.4.0' }));
    expect(screen.getByRole('status').textContent).toBe('à lancer : ezk backlog version tag v0.4.0');
  });
});

describe('VersionsView — jamais de faux chiffre', () => {
  it('sans versions publiées en entier, la page dit pourquoi', () => {
    const { versionsPage: _v, ...without } = project;
    render(<VersionsView project={without} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} onFocusChange={() => {}} />);
    expect(screen.getByRole('status').textContent).toContain('versions indisponible');
  });
});

describe('VersionsView — la ligne entière ouvre la version (fiche 20261128124923433)', () => {
  it('un clic sur une autre cellule de la ligne ouvre la version', async () => {
    const onFocusChange = vi.fn();
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} onFocusChange={onFocusChange} now={now} />);
    const row = screen.getByRole('row', { name: 'Ouvrir v0.2.0' });
    await userEvent.click(within(row).getAllByRole('cell')[1] as HTMLElement);
    expect(onFocusChange).toHaveBeenCalledWith('v0.2.0');
  });

  it('le numéro de version est une pastille de texte : la ligne est la seule cible, en construction comme étiquetée (fiche 20261129160038195)', () => {
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} onFocusChange={() => {}} now={now} />);
    const tagged = screen.getByRole('row', { name: 'Ouvrir v0.2.0' });
    expectRowIsTheOnlyTarget(tagged, 'v0.2.0');
    expect(within(tagged).queryAllByRole('button')).toHaveLength(0);
    const building = screen.getByLabelText('Ouvrir v0.3.0');
    expectRowIsTheOnlyTarget(building, 'v0.3.0');
  });
});

describe('VersionsView — les liens de la page d’une version (fiche 20261129163317024)', () => {
  const open = (p: BoardProject, onOpenObjectif: (slug: string) => void = () => {}) =>
    render(<VersionsView project={p} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={onOpenObjectif} initialOpen="v0.2.0" now={now} onFocusChange={() => {}} />);

  it('la tuile d’un objectif publié ouvre la page de cet objectif, et son titre est du texte', async () => {
    const onOpenObjectif = vi.fn();
    open(project, onOpenObjectif);
    const tile = screen.getByLabelText('Ouvrir Mission control lisible');
    expectRowIsTheOnlyTarget(tile, 'Mission control lisible');
    await userEvent.click(within(tile).getByText('Mission control lisible'));
    expect(onOpenObjectif).toHaveBeenCalledWith('board');
  });

  it('un objectif que la méthode ne publie pas n’a pas de page : sa tuile n’est pas cliquable', () => {
    open({ ...project, objectifs: [] });
    const objectifs = screen.getByRole('heading', { name: /Objectifs de cette version/ }).closest('section') as HTMLElement;
    expect(objectifs.querySelector('[data-openable]')).toBeNull();
  });

  it('le titre porte le nom de la version quand il est publié, le numéro seul sinon', () => {
    open(project);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('v0.2.0');
    cleanup();
    render(<VersionsView project={project} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} initialOpen="v0.3.0" now={now} onFocusChange={() => {}} />);
    expect(screen.getByRole('heading', { level: 2, name: /^v0\.3\.0 En cours/ })).toBeTruthy();
  });
});

describe('VersionsView — les comptes d’une version se recoupent (fiche 20261130170401032)', () => {
  const obj = (slug: string, livrees: string[]) => ({ slug, nom: `Objectif ${slug}`, status: 'in-progress', total: 9, shipped: livrees.length, counts: {}, aFaire: [], livrees, versions: ['v0.8.0'] });
  const ids = ['a1', 'a2', 'a3', 'b1', 'x1', 'x2', 'x3'];
  const lotMixte = lot('v0.8.0', { livrees: ids, milestones: ['alpha', 'beta'], aFaire: ['z1'] });
  const mixte: BoardProject = {
    ...project,
    objectifs: [obj('alpha', ['a1', 'a2', 'a3', 'hors-version']), obj('beta', ['b1'])],
    fiches: { ...project.fiches, ...Object.fromEntries([...ids, 'z1'].map((id) => [id, fiche(id, `Fiche ${id}`)])) },
    versionsPage: { ...page, lots: [lotMixte, ...page.lots] },
  };
  const open = (p: BoardProject, onOpenObjectif: (slug: string) => void = () => {}, onOpenFiche: (id: string) => void = () => {}) =>
    render(<VersionsView project={p} onOpenFiche={onOpenFiche} onSeeLivrees={() => {}} onOpenObjectif={onOpenObjectif} initialOpen="v0.8.0" now={now} onFocusChange={() => {}} />);

  it('la somme des tuiles et de « sans objectif » est le total « N livrées », par la même fonction', () => {
    const { parObjectif, sansObjectif } = repartitionLivrees(lotMixte, mixte);
    expect(parObjectif).toEqual([
      { slug: 'alpha', here: 3 },
      { slug: 'beta', here: 1 },
    ]);
    expect(sansObjectif).toBe(3);
    expect(parObjectif.reduce((n, o) => n + (o.here ?? 0), 0) + (sansObjectif ?? 0)).toBe(lotMixte.livrees.length);
  });

  it('une fiche à faire de la version n’entre pas dans les tuiles : elles comptent des livrées, comme le total', () => {
    const aFaireDansAlpha = { ...mixte, objectifs: [obj('alpha', ['a1', 'a2', 'a3']), obj('beta', ['b1'])].map((o) => (o.slug === 'alpha' ? { ...o, aFaire: ['z1'] } : o)) };
    expect(repartitionLivrees(lotMixte, aFaireDansAlpha).parObjectif[0]).toEqual({ slug: 'alpha', here: 3 });
  });

  it('une fiche listée par deux objectifs n’est comptée qu’une fois', () => {
    const double = { ...mixte, objectifs: [obj('alpha', ['a1', 'a2', 'a3', 'b1']), obj('beta', ['b1'])] };
    const { parObjectif, sansObjectif } = repartitionLivrees(lotMixte, double);
    expect(parObjectif.reduce((n, o) => n + (o.here ?? 0), 0) + (sansObjectif ?? 0)).toBe(lotMixte.livrees.length);
  });

  it('l’écran dit « 3 fiches livrées sans objectif » sous les tuiles, et le total annoncé est 7', () => {
    open(mixte);
    const objectifs = screen.getByRole('heading', { name: /Objectifs de cette version/ }).closest('section') as HTMLElement;
    expect(objectifs.textContent).toContain('3 fiches livrées ici');
    expect(objectifs.textContent).toContain('1 fiches livrées ici');
    expect(within(objectifs).getByText('3 fiches livrées sans objectif')).toBeTruthy();
    expect(screen.getByText('7', { selector: '.ver-big' })).toBeTruthy();
  });

  it('sans fiche sans objectif, la ligne n’apparaît pas', () => {
    const complet = { ...mixte, objectifs: [obj('alpha', ids.slice(0, 5)), obj('beta', ids.slice(5))] };
    open(complet);
    expect(screen.queryByText(/sans objectif/)).toBeNull();
  });

  it('un objectif de la version non publié : « sans objectif » dit « non publié », jamais un chiffre deviné', () => {
    open({ ...mixte, objectifs: [obj('alpha', ['a1'])] });
    expect(screen.getByText('fiches livrées sans objectif : non publié')).toBeTruthy();
  });

  it('une version sans objectif : toutes ses livrées sont sans objectif', () => {
    open({ ...mixte, versionsPage: { ...page, lots: [lot('v0.8.0', { livrees: ['x1', 'x2'] }), ...page.lots] } });
    expect(screen.getByText('2 fiches livrées sans objectif')).toBeTruthy();
  });

  it('une fiche livrée porte la pastille de son objectif ; elle l’ouvre et n’ouvre pas la fiche', async () => {
    const onOpenObjectif = vi.fn();
    const onOpenFiche = vi.fn();
    open(mixte, onOpenObjectif, onOpenFiche);
    const ligne = screen.getByLabelText('Ouvrir Fiche b1');
    await userEvent.click(within(ligne).getByRole('button', { name: 'beta' }));
    expect(onOpenObjectif).toHaveBeenCalledWith('beta');
    expect(onOpenFiche).not.toHaveBeenCalled();
    await userEvent.click(within(ligne).getByText('Fiche b1'));
    expect(onOpenFiche).toHaveBeenCalledWith('b1');
  });

  it('une fiche sans objectif n’a pas de pastille, et sa ligne reste la seule cible de la fiche', () => {
    open(mixte);
    const ligne = screen.getByLabelText('Ouvrir Fiche x1');
    expect(within(ligne).queryAllByRole('button')).toHaveLength(0);
    expectRowIsTheOnlyTarget(ligne, 'Fiche x1');
  });
});

describe('VersionsView — « Qui l’a livrée » recoupe les sprints et les sessions (fiche 20261130184138720)', () => {
  const sprint = (slug: string, numero: number, livrees: string[]) => ({
    slug,
    fichier: `docs/sprints/${slug}.md`,
    jour: '2026-11-02',
    fin: null,
    dureeMs: null,
    tokens: null,
    livrees: livrees.map((id) => ({ id, title: `Fiche ${id}` })),
    blocages: null,
    numero,
    but: `But du sprint ${numero}`,
  });
  const session = (title: string, fiches: string[]) => ({ date: '2026-11-04', title, file: 'docs/sessions/s.md', fiches, prs: [] });
  const lotLivre = lot('v0.9.0', { livrees: ['a1', 'a2', 'a3'] });
  const base: BoardProject = {
    ...project,
    versionsPage: { ...page, lots: [lotLivre, ...page.lots] },
    lastSprints: [sprint('s-deux', 2, ['a2', 'hors-version']), sprint('s-un', 1, ['a1']), sprint('s-autre', 3, ['zz'])],
    pilotage: { milestones: [], sessions: [session('Session des deux premières', ['a1', 'a2', 'a2']), session('Session sans rapport', ['zz'])] },
  };
  const open = (p: BoardProject, onOpenSprint = vi.fn(), onOpenSession = vi.fn()) => {
    render(<VersionsView project={p} onOpenFiche={() => {}} onSeeLivrees={() => {}} onOpenObjectif={() => {}} onOpenSprint={onOpenSprint} onOpenSession={onOpenSession} initialOpen="v0.9.0" now={now} onFocusChange={() => {}} />);
    return { onOpenSprint, onOpenSession, bloc: screen.getByRole('heading', { name: /Qui l'a livrée/ }).closest('section') as HTMLElement };
  };

  it('liste les sprints qui ont livré une fiche de la version, pas les autres, et dit le compte partiel', () => {
    const { bloc } = open(base);
    expect(within(bloc).getByText('Sprint 2 — But du sprint 2')).toBeTruthy();
    expect(within(bloc).getByText('Sprint 1 — But du sprint 1')).toBeTruthy();
    expect(within(bloc).queryByText(/Sprint 3/)).toBeNull();
    expect(within(bloc).getByText('2 fiches sur 3 reliées à un sprint (3 sprints publiés lus) ; 1 autre ne figure dans aucun sprint publié.')).toBeTruthy();
  });

  it('une fiche de la version reliée à aucun sprint n’est rangée sous aucun sprint', () => {
    const { bloc } = open({ ...base, lastSprints: [sprint('s-un', 1, ['a1'])] });
    expect(within(bloc).getAllByText(/fiches? de cette version$/)).toHaveLength(1);
    expect(within(bloc).getByText(/1 fiche sur 3 reliée à un sprint/)).toBeTruthy();
  });

  it('liste les sessions qui citent la version, une fiche citée deux fois comptée une fois', () => {
    const { bloc } = open(base);
    expect(within(bloc).getByText('Session des deux premières')).toBeTruthy();
    expect(within(bloc).getByText('2 fiches de cette version citées')).toBeTruthy();
    expect(within(bloc).queryByText('Session sans rapport')).toBeNull();
  });

  it('chaque ligne n’a qu’une cible : elle ouvre son sprint ou sa session', async () => {
    const { bloc, onOpenSprint, onOpenSession } = open(base);
    const ligneSprint = within(bloc).getByRole('generic', { name: 'Ouvrir Sprint 2 — But du sprint 2' });
    expectRowIsTheOnlyTarget(ligneSprint, 'Sprint 2 — But du sprint 2');
    await userEvent.click(ligneSprint);
    expect(onOpenSprint).toHaveBeenCalledWith('s-deux');
    const ligneSession = within(bloc).getByRole('generic', { name: 'Ouvrir Session des deux premières' });
    expectRowIsTheOnlyTarget(ligneSession, 'Session des deux premières');
    await userEvent.click(ligneSession);
    expect(onOpenSession).toHaveBeenCalledWith(0);
  });

  it('sans sprint publié : « non publié » avec sa raison, jamais un 0', () => {
    const { lastSprints: _omis, ...sans } = base;
    const { bloc } = open(sans);
    expect(within(bloc).getByText('non publié : la méthode ne publie pas les sprints.')).toBeTruthy();
  });

  it('rien ne relie la version : « non publié » avec sa raison', () => {
    const { bloc } = open({ ...base, lastSprints: [sprint('s-autre', 3, ['zz'])], pilotage: { milestones: [], sessions: [] } });
    expect(within(bloc).getByText(/non publié : aucun sprint ni aucune session publiés/)).toBeTruthy();
  });

  const beaucoup = (n: number): BoardProject => {
    const ids = Array.from({ length: n }, (_, i) => `b${i}`);
    return {
      ...base,
      versionsPage: { ...page, lots: [lot('v0.9.0', { livrees: ids }), ...page.lots] },
      lastSprints: ids.map((id, i) => sprint(`s-${i}`, n - i, [id])),
      pilotage: { milestones: [], sessions: [session('Une session', ['b0', 'b1'])] },
    };
  };

  it('replie les sprints : 5 affichés sur N, « Afficher plus » montre le reste, le compte dit la troncature', async () => {
    const { bloc } = open(beaucoup(7));
    expect(within(bloc).getAllByRole('generic', { name: /^Ouvrir Sprint/ })).toHaveLength(5);
    expect(within(bloc).getByText('5 sur 7 sprints')).toBeTruthy();
    await userEvent.click(within(bloc).getByRole('button', { name: 'Afficher plus' }));
    expect(within(bloc).getAllByRole('generic', { name: /^Ouvrir Sprint/ })).toHaveLength(7);
    expect(within(bloc).getByText('7 sur 7 sprints')).toBeTruthy();
    expect(within(bloc).queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('l’ordre est le résumé, puis les sessions, puis les sprints', () => {
    const { bloc } = open(beaucoup(7));
    const text = bloc.textContent ?? '';
    const resume = text.indexOf('fiches sur 7 reliées à un sprint');
    const sessions = text.indexOf('Sessions closes qui citent ces fiches');
    const sprints = text.indexOf('Sprints qui ont livré ces fiches');
    expect(resume).toBeGreaterThan(-1);
    expect(resume).toBeLessThan(sessions);
    expect(sessions).toBeLessThan(sprints);
  });

  it('accorde le nombre : 1 fiche, 1 sprint, 2 fiches citées', () => {
    const { bloc } = open({ ...base, lastSprints: [sprint('s-un', 1, ['a1'])] });
    expect(within(bloc).getByText('1 fiche de cette version')).toBeTruthy();
    expect(within(bloc).getByText('1 sur 1 sprint')).toBeTruthy();
    expect(within(bloc).getByText('2 fiches de cette version citées')).toBeTruthy();
  });

  it('un sprint s’écrit comme dans la liste des Sprints : SprintTitle', () => {
    const { bloc } = open(base);
    expect(within(bloc).getByText('Sprint 2 — But du sprint 2').className).toBe('sprint-name');
  });
});
