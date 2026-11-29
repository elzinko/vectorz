/**
 * Les pages Objectifs et Un objectif (fiches 20261124111115865 et 20261126170000107) : le tableau
 * dans l'ordre publié, la recherche et les filtres (« en cours » par défaut), la barre de
 * progression, le menu « ⋯ » et la page d'un objectif. Rien n'est recalculé, aucun geste n'écrit.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ObjectifsView, activesInWords } from './ObjectifsView.js';
import { isPublished } from './testing/methodPublished.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardProject, FicheDetail, Objectif } from './types.js';

afterEach(cleanup);

const fiche = (id: string, title: string, extra: Partial<FicheDetail> = {}): FicheDetail =>
  ({ id, title, prio: 'P1', status: 'idea', ver: '', enclair: '', ctx: '', crit: [], verif: '', blocked: '', ...extra }) as FicheDetail;

const objectifs: Objectif[] = [
  {
    slug: 'parked',
    nom: null,
    status: 'idea',
    total: 84,
    shipped: 0,
    counts: { idea: 84 },
    aFaire: ['p1'],
    livrees: [],
    versions: [],
  },
  {
    slug: 'board',
    nom: 'Mission control lisible',
    status: 'in-progress',
    total: 4,
    shipped: 2,
    counts: { idea: 1, ready: 1, shipped: 2 },
    aFaire: ['a1', 'a2', 'a3'],
    livrees: ['l1', 'l2'],
    versions: ['v0.17.0', 'v0.23.0'],
  },
  {
    slug: 'qualite',
    nom: null,
    status: 'shipped',
    total: 1,
    shipped: 1,
    counts: { shipped: 1 },
    aFaire: [],
    livrees: ['l3'],
    versions: [],
  },
];

const project: BoardProject = {
  ...(BOARD_DATA.vectorz as BoardProject),
  plan: { state: 'ok' },
  objectifs,
  fiches: {
    a1: fiche('a1', 'Une idée bloquée', { blocked: 'panel' }),
    a2: fiche('a2', 'Une fiche prête', { status: 'ready' }),
    a3: fiche('a3', 'Une idée libre'),
    l1: fiche('l1', 'Une livrée étiquetée', { status: 'done', ver: 'v0.17.0' }),
    l2: fiche('l2', 'Une livrée sans version', { status: 'done' }),
    l3: fiche('l3', 'Une autre livrée', { status: 'done' }),
  },
};

const rowSlugs = (): string[] =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[1]?.querySelector('.chip.ms')?.textContent ?? '');

const NO_VERSION = 'aucune version posée';

/** Ouvre le menu d'un filtre et y choisit une valeur. */
const pick = async (filter: string, value: string): Promise<void> => {
  await userEvent.click(screen.getByRole('button', { name: filter }));
  await userEvent.click(within(screen.getByRole('menu', { name: filter })).getByRole('menuitemradio', { name: value }));
};

const clearState = async (): Promise<void> => {
  await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre État' }));
};

describe('ObjectifsView — le tableau', () => {
  it('ne garde par défaut que les objectifs « en cours », avec une puce qui se retire', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(rowSlugs()).toEqual(['board']);
    expect(screen.getByRole('button', { name: 'Retirer le filtre État' }).parentElement?.textContent).toContain('en cours');
    await clearState();
    expect(rowSlugs()).toEqual(['board', 'qualite']);
    expect(screen.queryByRole('button', { name: 'Retirer le filtre État' })).toBeNull();
  });

  it('« Tout effacer » retire toutes les puces', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tout effacer' }));
    expect(rowSlugs()).toEqual(['board', 'qualite']);
    expect(screen.queryByRole('button', { name: 'Tout effacer' })).toBeNull();
  });

  it('liste les objectifs dans l’ordre publié, sans « parked », avec plan, nom, actives et versions', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await clearState();
    expect(rowSlugs()).toEqual(['board', 'qualite']);
    const board = screen.getAllByRole('row')[1] as HTMLElement;
    expect(within(board).getAllByRole('cell')[0]?.textContent).toBe('1');
    expect(board.textContent).toContain('Mission control lisible');
    expect(board.textContent).toContain('2 / 4');
    expect(board.textContent).toContain('1 idée · 1 prête · 1 bloquée (1 attend un panel)');
    expect(board.textContent).toContain('v0.17.0');
    const qualite = screen.getAllByRole('row')[2] as HTMLElement;
    expect(qualite.textContent).toContain('nom non publié');
    expect(qualite.textContent).toContain('aucune version posée');
  });

  it('montre le compteur de l’en-tête, le slug en pastille et le nom en infobulle', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.getByText('2 · dans l’ordre du plan')).toBeTruthy();
    const slug = within(screen.getByRole('row', { name: 'Ouvrir Mission control lisible' })).getByText('board');
    expect(slug.closest('button, a')).toBeNull();
    expect(slug.className).toContain('chip');
    expect(slug.className).toContain('ms');
    expect(slug.getAttribute('title')).toBe('Mission control lisible');
  });

  it('range « parked » à part, avec une phrase qui dit pourquoi', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.getByText(/84 fiches mises de côté\. Ce n'est pas un objectif/)).toBeTruthy();
  });

  it('la recherche réduit la liste par le slug ou le nom', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await clearState();
    const box = screen.getByRole('searchbox', { name: 'Rechercher un objectif' });
    await userEvent.type(box, 'lisible');
    expect(rowSlugs()).toEqual(['board']);
    await userEvent.clear(box);
    await userEvent.type(box, 'qual');
    expect(rowSlugs()).toEqual(['qualite']);
  });

  it('les filtres État, Version et Bloquées sont des boutons à menu, et le compte dit « N résultats »', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('1 résultat');
    await pick('État', 'en cours');
    expect(screen.getByRole('status').textContent).toBe('2 résultats');
    await pick('Version', NO_VERSION);
    expect(rowSlugs()).toEqual(['qualite']);
    await pick('Version', NO_VERSION);
    await pick('Bloquées', 'avec fiches bloquées');
    expect(rowSlugs()).toEqual(['board']);
    expect(screen.getByRole('button', { name: 'Retirer le filtre Bloquées' }).parentElement?.textContent).toContain('avec fiches bloquées');
    await pick('Bloquées', 'sans fiche bloquée');
    expect(rowSlugs()).toEqual(['qualite']);
  });

  it('le menu d’un filtre marque la valeur choisie, et la choisir à nouveau la retire', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'État' }));
    const menu = within(screen.getByRole('menu', { name: 'État' }));
    expect(menu.getByRole('menuitemradio', { name: 'en cours' }).getAttribute('aria-checked')).toBe('true');
    expect(menu.getByRole('menuitemradio', { name: 'livré' }).getAttribute('aria-checked')).toBe('false');
    await userEvent.click(menu.getByRole('menuitemradio', { name: 'en cours' }));
    expect(screen.queryByRole('button', { name: 'Retirer le filtre État' })).toBeNull();
  });

  it('dit « 10 sur 13 résultats » quand la page n’en montre qu’une partie, et « Afficher plus » en ajoute', async () => {
    const many: Objectif[] = Array.from({ length: 13 }, (_, i) => ({ ...(objectifs[1] as Objectif), slug: `o${i}`, nom: `Objectif ${i}` }));
    render(<ObjectifsView project={{ ...project, objectifs: many }} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('10 sur 13 résultats');
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(screen.getByRole('status').textContent).toBe('13 résultats');
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('dit qu’aucun objectif ne correspond quand les filtres ne laissent rien', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await pick('Bloquées', 'sans fiche bloquée');
    expect(screen.getByText('Aucun objectif ne correspond aux filtres.')).toBeTruthy();
  });
});

describe('ObjectifsView — la progression', () => {
  const gros: Objectif = {
    slug: 'gros',
    nom: null,
    status: 'in-progress',
    total: 49,
    shipped: 45,
    counts: { idea: 4, shipped: 45 },
    aFaire: [],
    livrees: [],
    versions: [],
  };

  it('dessine la proportion exacte livrées / total (45 / 49)', () => {
    render(<ObjectifsView project={{ ...project, objectifs: [gros] }} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    const bar = screen.getByRole('progressbar', { name: 'gros : 45 livrées sur 49' });
    expect(bar.getAttribute('aria-valuenow')).toBe('45');
    expect(bar.getAttribute('aria-valuemax')).toBe('49');
    expect((bar.firstElementChild as HTMLElement).style.width).toBe(`${(45 / 49) * 100}%`);
  });

  it('n’invente pas de barre sans total : « — » à la place d’un faux zéro', () => {
    render(<ObjectifsView project={{ ...project, objectifs: [{ ...gros, total: 0, shipped: 0 }] }} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getAllByRole('row')[1]?.textContent).toContain('—');
    expect(screen.getAllByRole('row')[1]?.textContent).not.toContain('0 / 0');
  });
});

describe('ObjectifsView — le menu « ⋯ »', () => {
  it('porte trois gestes en mots : groomer (montre la commande), voir ses fiches, ouvrir l’objectif', async () => {
    const onFocusChange = vi.fn();
    const onSeeFiches = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={onSeeFiches} onFocusChange={onFocusChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif board' }));
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Groomer ses fiches', 'Voir ses fiches', 'Ouvrir l’objectif']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Groomer ses fiches' }));
    expect(screen.getByText('à lancer :', { exact: false }).textContent).toBe('à lancer : ezk backlog groom-milestone board');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Voir ses fiches' }));
    expect(onSeeFiches).toHaveBeenCalledWith('board');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Ouvrir l’objectif' }));
    expect(onFocusChange).toHaveBeenCalledWith('board');
  });

  it('sans fiche à faire, « Groomer ses fiches » n’est pas proposé', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await clearState();
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif qualite' }));
    expect(screen.queryByRole('menuitem', { name: 'Groomer ses fiches' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Voir ses fiches' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Ouvrir l’objectif' })).toBeTruthy();
  });
});

describe('ObjectifsView — la page d’un objectif', () => {
  it('s’ouvre au clic et le dit à la page parente, qui porte le fil d’Ariane', async () => {
    const onFocusChange = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={onFocusChange} />);
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir Mission control lisible' }));
    expect(onFocusChange).toHaveBeenCalledWith('board');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('board');
  });

  it('s’ouvre d’entrée quand la page parente le demande', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Mission control lisible');
  });

  it('range l’en-tête, les fiches à faire puis les fiches livrées, dans cet ordre', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    const heads = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent ?? '');
    expect(heads[0]).toContain('En-tête');
    expect(heads[1]).toContain('Fiches à faire');
    expect(heads[2]).toContain('Fiches livrées');
  });

  it('l’en-tête dit l’avancement, les versions avec leurs nombres, les livrées sans numéro et la place dans le plan', () => {
    const lots = [
      { version: 'v0.17.0', nom: null, milestones: [], etat: '', cycleDeVie: '', etiquette: null, dateEtiquette: null, livrees: ['l1'], aFaire: [], pretes: [], bloquees: [] },
    ] as unknown as NonNullable<BoardProject['versionsPage']>['lots'];
    const withLots = { ...project, versionsPage: { ...(project.versionsPage ?? {}), lots } } as BoardProject;
    render(<ObjectifsView project={withLots} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    const card = screen.getByRole('heading', { name: /En-tête/ }).closest('section') as HTMLElement;
    expect(card.textContent).toContain('2 livrées / 4');
    expect(card.textContent).toContain('1 idée · 1 prête');
    expect(card.textContent).toContain('v0.17.0 · 1');
    expect(card.textContent).toContain('1 livrées sans numéro de version');
    expect(card.textContent).toContain('place 1 sur 2 dans l’ordre du plan');
    expect(within(card).getByRole('progressbar')).toBeTruthy();
  });

  it('montre les fiches à faire avec priorité, étape et motif de blocage, et ouvre une fiche au clic', async () => {
    const onOpenFiche = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={onOpenFiche} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    expect(screen.getByText('attend un panel')).toBeTruthy();
    expect(screen.getByText(/à étiqueter/)).toBeTruthy();
    await userEvent.click(screen.getByLabelText('Ouvrir Une fiche prête'));
    expect(onOpenFiche).toHaveBeenCalledWith('a2');
  });

  it('« Groomer l’objectif board » n’écrit rien : il montre la commande de la méthode, comme dans la maquette', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    const button = screen.getByRole('button', { name: 'Groomer l’objectif board' });
    expect(button.className).toBe('btn sm');
    await userEvent.click(button);
    expect(screen.getByRole('status').textContent).toBe('à lancer : ezk backlog groom-milestone board');
  });

  it('sans fiche à faire, il n’y a rien à groomer : pas de bouton', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="qualite" onFocusChange={() => {}} />);
    expect(screen.queryByRole('button', { name: /Groomer/ })).toBeNull();
  });

  it('chaque fiche à faire porte le geste que la méthode accepte : Groomer pour une idée, Parker pour une fiche bloquée, rien pour une prête', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    const line = (title: string): HTMLElement => screen.getByLabelText(`Ouvrir ${title}`);
    expect(within(line('Une idée libre')).getByRole('button', { name: 'Groomer' })).toBeTruthy();
    expect(within(line('Une idée bloquée')).getByRole('button', { name: 'Parker' })).toBeTruthy();
    expect(within(line('Une idée bloquée')).queryByRole('button', { name: 'Groomer' })).toBeNull();
    expect(within(line('Une fiche prête')).queryByRole('button', { name: /Groomer|Parker/ })).toBeNull();
    await userEvent.click(within(line('Une idée libre')).getByRole('button', { name: 'Groomer' }));
    expect(within(line('Une idée libre')).getByRole('status').textContent).toBe('à lancer : /ezk-backlog groom a3');
    await userEvent.click(within(line('Une idée bloquée')).getByRole('button', { name: 'Parker' }));
    expect(within(line('Une idée bloquée')).getByRole('status').textContent).toBe('à lancer : ezk backlog park a1 --reason panel');
  });

  it('un geste de fiche n’ouvre pas la fiche : il garde son action propre', async () => {
    const onOpenFiche = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={onOpenFiche} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Parker' }));
    expect(onOpenFiche).not.toHaveBeenCalled();
  });

  it('chaque commande montrée existe côté méthode (ezk help --json) : le menu d’une ligne, l’en-tête, les fiches à faire', async () => {
    const shown: string[] = [];
    const { unmount } = render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions de l’objectif board' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Groomer ses fiches' }));
    shown.push(...[...document.querySelectorAll('.cmd code')].map((c) => c.textContent ?? ''));
    unmount();
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    for (const geste of screen.getAllByRole('button', { name: /^(Groomer|Parker)/ })) await userEvent.click(geste);
    shown.push(...[...document.querySelectorAll('.cmd code')].map((c) => c.textContent ?? ''));
    expect(shown.length).toBeGreaterThanOrEqual(4);
    for (const command of shown) expect(isPublished(command), command).toBe(true);
    expect(isPublished('ezk backlog lever-le-blocage a1')).toBe(false);
  });

  it('dit « nom non publié » et l’annonce dans le « i » du résumé', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="qualite" onFocusChange={() => {}} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('nom non publié');
    expect(screen.getByRole('button', { name: 'Aide : Non publié par la méthode : le nom de l’objectif.' })).toBeTruthy();
  });

  it('limite les fiches livrées à une page ; « Afficher plus » en montre davantage et le compteur compte l’affiché', async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `x${i}`);
    const fiches = Object.fromEntries(ids.map((id) => [id, fiche(id, `Livrée ${id}`, { status: 'done' })]));
    const many: Objectif = { ...(objectifs[1] as Objectif), livrees: ids, shipped: 12, total: 12, aFaire: [] };
    render(<ObjectifsView project={{ ...project, objectifs: [many], fiches }} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    expect(screen.getByText('10 sur 12')).toBeTruthy();
    expect(screen.queryByText('Livrée x11')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(screen.getByText('12 sur 12')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });
});

describe('ObjectifsView — les actives en mots', () => {
  it('compte les fiches en cours telles que la méthode les publie (`in-progress`)', () => {
    const o: Objectif = { ...(objectifs[1] as Objectif), counts: { 'in-progress': 2, shipped: 2 }, aFaire: [] };
    expect(activesInWords(o, project)).toBe('2 en cours');
  });
});

describe('ObjectifsView — jamais de faux chiffre', () => {
  it('sans objectifs publiés, la page dit pourquoi', () => {
    const { objectifs: _o, ...without } = project;
    render(<ObjectifsView project={without} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    expect(screen.getByRole('status').textContent).toContain('objectifs indisponible');
  });
});

describe('ObjectifsView — la ligne entière ouvre l’objectif (fiche 20261128124923433)', () => {
  it('un clic sur une cellule ouvre l’objectif, le menu garde son action propre', async () => {
    const onFocusChange = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={onFocusChange} />);
    await clearState();
    const row = screen.getAllByRole('row')[2] as HTMLElement;
    await userEvent.click(within(row).getAllByRole('cell')[2] as HTMLElement);
    expect(onFocusChange).toHaveBeenCalledTimes(1);
  });

  it('la ligne s’atteint au clavier et s’ouvre avec Entrée', async () => {
    const onFocusChange = vi.fn();
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={onFocusChange} />);
    const row = screen.getAllByRole('row')[1] as HTMLElement;
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onFocusChange).toHaveBeenCalledWith('board');
  });
});

describe('ObjectifsView — une seule cible par ligne (fiche 20261129160038195)', () => {
  it('le tableau : le slug est une pastille de texte, la ligne est la seule cible, le menu « ⋯ » garde la sienne', async () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} onFocusChange={() => {}} />);
    await clearState();
    const row = screen.getByRole('row', { name: 'Ouvrir Mission control lisible' });
    expectRowIsTheOnlyTarget(row, 'Mission control lisible');
    expect(within(row).getByText('board').closest('button, a')).toBeNull();
    expect(within(row).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Actions de l’objectif board']);
    row.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(within(row).getByRole('button', { name: 'Actions de l’objectif board' }));
  });

  it('la page d’un objectif : chaque fiche, à faire comme livrée, est une ligne dont le titre est du texte', () => {
    render(<ObjectifsView project={project} onOpenFiche={() => {}} onSeeFiches={() => {}} initialOpen="board" onFocusChange={() => {}} />);
    for (const title of ['Une idée libre', 'Une idée bloquée', 'Une fiche prête', 'Une livrée étiquetée']) {
      expectRowIsTheOnlyTarget(screen.getByLabelText(`Ouvrir ${title}`), title);
    }
  });
});
