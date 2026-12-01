/**
 * La page Fiches : une liste filtrable (fiche 20261126170000103). L'icône « Colonnes » en change la forme
 * sans toucher aux filtres (fiche 20261129175146804).
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FichesView } from './FichesView.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardProject, FicheDetail, FicheStatus } from './types.js';

afterEach(cleanup);

const fd = (id: string, title: string, status: FicheStatus, extra: Partial<FicheDetail> = {}): FicheDetail => ({
  id,
  title,
  prio: 'P2',
  status,
  ver: '',
  enclair: '',
  ctx: '',
  crit: [],
  verif: '',
  ...extra,
});

function makeProject(): BoardProject {
  return {
    name: 'p',
    desc: '',
    live: false,
    funnel: { idea: 0, ready: 0, wip: 0, unversioned: 0, parked: 0 },
    metrics: { done: 0, tokens: '', temps: '', perFiche: '', sprints: 0, runs: 0, retros: 0 },
    versions: { current: null, upcoming: [], past: [] },
    runs: {},
    fiches: {
      a: fd('a', 'Idée libre', 'idea', { prio: 'P1' }),
      b: fd('b', 'Idée bloquée', 'idea', { blocked: 'attend la décision du PO' }),
      c: fd('c', 'Prête à tirer', 'ready'),
      d: fd('d', 'En revue maintenant', 'wip'),
      e: fd('e', 'Livrée avec avis', 'done', { ver: 'v1.0.0', verdict: 'up' }),
      f: fd('f', 'Livrée sans avis', 'done', { ver: 'v1.0.0' }),
      g: fd('g', 'Idée parkée', 'parked'),
    },
    objectifs: [
      { slug: 'carte', nom: 'La carte', status: 'active', total: 2, shipped: 0, counts: {}, aFaire: ['b', 'c'], livrees: [], versions: [] },
    ],
    process: {
      github: true,
      reviewUnknown: false,
      stages: [
        { stage: 'en-revue', label: 'En revue', total: 1, fiches: [{ id: 'd', title: 'En revue maintenant', priority: 'P2', version: '', branch: null, pr: null, session: null }] },
      ],
    },
  } as BoardProject;
}

const setup = (over: Partial<Parameters<typeof FichesView>[0]> = {}) =>
  render(<FichesView project={makeProject()} onOpenFiche={() => {}} {...over} />);

const list = () => screen.getByRole('table', { name: 'Fiches' });
const titles = () =>
  within(list())
    .getAllByRole('row', { name: /^Ouvrir (Idée|Prête|En revue|Livrée)/ })
    .map((r) => r.getAttribute('aria-label')?.replace(/^Ouvrir /, ''));

describe('FichesView — le plan n’est pas là', () => {
  const withoutFiches = (plan: BoardProject['plan']): BoardProject => ({ ...makeProject(), fiches: {}, plan });
  const renderWithPlan = (plan: BoardProject['plan']) => setup({ project: withoutFiches(plan) });

  it('« unavailable » dit « indisponible » et la raison, pas « 0 affichées sur 0 »', () => {
    renderWithPlan({ state: 'unavailable', reason: 'ezk a mis trop longtemps à répondre (délai dépassé)' });
    expect(screen.getByRole('status').textContent).toBe('Fiches indisponible : ezk a mis trop longtemps à répondre (délai dépassé)');
    expect(screen.queryByText(/affichées sur/)).toBeNull();
    expect(screen.queryByText(/aucune fiche/)).toBeNull();
  });

  it('« loading » dit « lecture en cours », pas « 0 affichées sur 0 »', () => {
    renderWithPlan({ state: 'loading' });
    expect(screen.getByRole('status').textContent).toBe('Fiches : lecture en cours');
    expect(screen.queryByText(/affichées sur/)).toBeNull();
  });

  it('un plan « ok » garde le compteur et la liste', () => {
    renderWithPlan({ state: 'ok' });
    expect(screen.getByText(/affichées sur 0/)).toBeTruthy();
  });

  it('un plan « ok » qui se relit garde ses fiches affichées', () => {
    setup({ project: { ...makeProject(), plan: { state: 'ok', refreshing: true } } });
    expect(screen.getByText(/affichées sur 7/)).toBeTruthy();
  });
});

describe('FichesView — la liste', () => {
  it('la colonne Objectif montre l\'identifiant en pastille, le nom au survol, et rien pour une fiche libre', () => {
    setup();
    const pills = screen.getAllByText('carte');
    expect(pills.length).toBeGreaterThan(0);
    expect(pills[0].getAttribute('title')).toBe('La carte');
    expect(screen.queryByText('La carte')).toBeNull();
    expect(screen.queryByText('libre')).toBeNull();
  });

  it('la recherche, les filtres, le compte et la bascule liste / colonnes tiennent dans UNE carte, avec la puce « Drapeau parkée : masquée »', () => {
    setup();
    const card = screen.getByRole('region', { name: 'Filtres' });
    expect(within(card).getByRole('searchbox', { name: 'Rechercher une fiche' })).toBeTruthy();
    for (const f of ['Étape', 'Drapeau', 'Objectif', 'Version', 'Priorité']) expect(within(card).getByRole('button', { name: f })).toBeTruthy();
    expect(within(card).getByText('6 résultats')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'Liste' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'Colonnes' })).toBeTruthy();
    expect(within(card).getByText('Drapeau', { selector: 'b' }).closest('.achip')?.textContent).toContain('parkée : masquée');
  });

  it('trie par étape dans l’ordre du travail, puis par priorité', () => {
    setup();
    expect(titles()).toEqual([
      'Idée libre', // idée P1
      'Idée bloquée', // idée P2
      'Prête à tirer',
      'En revue maintenant',
      'Livrée avec avis',
      'Livrée sans avis',
    ]);
  });

  it('montre « N résultats » près des filtres et le compteur dans l’en-tête de la carte « Fiches »', () => {
    setup();
    expect(screen.getByText('6 résultats')).toBeTruthy();
    const head = screen.getByRole('heading', { level: 3, name: /^Fiches/ }).parentElement as HTMLElement;
    expect(within(head).getByText('6 affichées sur 7')).toBeTruthy();
  });

  it('ouvre en liste, parkées masquées, avec le compteur « N affichées sur M »', () => {
    setup();
    expect(titles()).toHaveLength(6);
    expect(screen.queryByText('Idée parkée')).toBeNull();
    expect(screen.getByText('6 affichées sur 7')).toBeTruthy();
    expect(screen.getByText('parkée : masquée')).toBeTruthy();
  });

  it('retirer la puce « parkée » révèle les parkées', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre parkée : masquée' }));
    expect(screen.getByText('Idée parkée')).toBeTruthy();
    expect(screen.getByText('7 affichées sur 7')).toBeTruthy();
  });

  it('place chaque fiche sur son étape (process publié, sinon statut)', () => {
    setup();
    const row = (t: string) => screen.getByRole('row', { name: `Ouvrir ${t}` });
    expect(within(row('En revue maintenant')).getByText('en revue')).toBeTruthy();
    expect(within(row('Prête à tirer')).getByText('prête')).toBeTruthy();
    expect(within(row('Livrée avec avis')).getByText('livrée')).toBeTruthy();
  });

  it('filtre Étape : réduit la liste et le compteur, avec une puce', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Étape' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'idée' }));
    expect(titles()).toEqual(['Idée libre', 'Idée bloquée']);
    expect(screen.getByText('2 affichées sur 7')).toBeTruthy();
    expect(screen.getByText('Étape : idée')).toBeTruthy();
  });

  it('filtre Objectif : ne garde que les fiches de l’objectif', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Objectif' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'carte' }));
    expect(titles()).toEqual(['Idée bloquée', 'Prête à tirer']);
    expect(screen.getByText('2 affichées sur 7')).toBeTruthy();
  });

  it('filtre Drapeau « bloquée » et motif affiché dans la colonne Bloquée', async () => {
    setup();
    expect(screen.getByText('attend la décision du PO')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Drapeau' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'bloquée' }));
    expect(titles()).toEqual(['Idée bloquée']);
  });

  it('filtre Priorité', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Priorité' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'P1' }));
    expect(titles()).toEqual(['Idée libre']);
  });

  it('la recherche filtre par titre, la recherche globale aussi', async () => {
    setup();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher une fiche' }), 'prête');
    expect(titles()).toEqual(['Prête à tirer']);
    cleanup();
    setup({ query: 'livrée' });
    expect(titles()).toEqual(['Livrée avec avis', 'Livrée sans avis']);
  });

  it('« Tout effacer » retire toutes les puces', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Étape' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'livrée' }));
    expect(titles()).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Tout effacer' }));
    expect(screen.queryByRole('button', { name: 'Tout effacer' })).toBeNull();
    expect(screen.getByText('Idée parkée')).toBeTruthy();
    expect(screen.getByText('7 affichées sur 7')).toBeTruthy();
  });

  it('« Groomer » seulement sur une idée non bloquée, commande en infobulle', () => {
    setup();
    const groomers = screen.getAllByRole('button', { name: 'Groomer' });
    expect(groomers).toHaveLength(1);
    expect(groomers[0].closest('tr')?.textContent).toContain('Idée libre');
    expect(groomers[0].getAttribute('title')).toBe('/ezk-backlog groom a');
  });

  it('avis : pouce publié sur une livrée, « avis non publié » sinon, rien ailleurs', () => {
    setup();
    const row = (t: string) => screen.getByRole('row', { name: `Ouvrir ${t}` });
    expect(within(row('Livrée avec avis')).getByLabelText('pouce levé')).toBeTruthy();
    expect(within(row('Livrée avec avis')).getByLabelText('pouce levé').classList.contains('on')).toBe(true);
    expect(within(row('Livrée sans avis')).getByTitle('avis non publié').querySelector('.thumb.on')).toBeNull();
    expect(within(row('Prête à tirer')).queryByTitle('avis non publié')).toBeNull();
  });

  it('le menu « ⋯ » ouvre la fiche', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    const row = screen.getByRole('row', { name: 'Ouvrir Prête à tirer' });
    await userEvent.click(within(row).getByRole('button', { name: 'Actions de la fiche' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Ouvrir la fiche' }));
    expect(onOpenFiche).toHaveBeenCalledWith('c');
  });

  it('l’icône « Colonnes » bascule vers les colonnes, « Liste » revient', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Colonnes' }));
    expect(screen.getByRole('heading', { level: 4, name: /^Idée/ })).toBeTruthy();
    expect(screen.queryByRole('table', { name: 'Fiches' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(screen.getByRole('table', { name: 'Fiches' })).toBeTruthy();
  });
});

describe('FichesView — l’habillage de la maquette (fiche 20261128124923433)', () => {
  it('un clic n’importe où sur la ligne ouvre la fiche', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    const row = screen.getByRole('row', { name: 'Ouvrir Prête à tirer' });
    await userEvent.click(within(row).getByText('prête'));
    expect(onOpenFiche).toHaveBeenCalledWith('c');
  });

  const menuOf = async (title: string) => {
    const row = screen.getByRole('row', { name: `Ouvrir ${title}` });
    await userEvent.click(within(row).getByRole('button', { name: 'Actions de la fiche' }));
    return within(screen.getByRole('menu'));
  };
  const items = (menu: ReturnType<typeof within>) => menu.getAllByRole('menuitem').map((i: HTMLElement) => i.textContent);

  it('le menu d’une idée propose ses gestes en mots, puis « Ouvrir la fiche »', async () => {
    setup();
    expect(items(await menuOf('Idée libre'))).toEqual(['Groomer', 'Marquer prête', 'Ouvrir la fiche']);
  });

  it('le menu d’une fiche prête libre ou livrée ne propose que « Ouvrir la fiche » : la méthode refuserait de la parker', async () => {
    setup();
    expect(items(await menuOf('Prête à tirer'))).toEqual(['Ouvrir la fiche']);
    cleanup();
    setup();
    expect(items(await menuOf('Livrée avec avis'))).toEqual(['Ouvrir la fiche']);
  });

  it('le menu d’une fiche bloquée propose Parker, sans « Lever le blocage »', async () => {
    setup();
    expect(items(await menuOf('Idée bloquée'))).toEqual(['Parker', 'Ouvrir la fiche']);
  });

  it('un clic sur un geste montre sa commande, sans ouvrir la fiche ni rien exécuter', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    const menu = await menuOf('Idée libre');
    await userEvent.click(menu.getByRole('menuitem', { name: 'Marquer prête' }));
    expect(menu.getByRole('status').textContent).toBe('à lancer : /ezk-backlog ready a');
    expect(onOpenFiche).not.toHaveBeenCalled();
  });

  it('« Parker » montre la commande avec la raison du blocage de la fiche', async () => {
    setup();
    const menu = await menuOf('Idée bloquée');
    await userEvent.click(menu.getByRole('menuitem', { name: 'Parker' }));
    expect(menu.getByRole('status').textContent).toMatch(/^à lancer : ezk backlog park \S+ --reason (deferred|panel|design|review|github|dependency|oversized|risky)$/);
  });

  it('le bouton « Groomer » de la ligne montre la commande au clic', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Groomer' }));
    expect(screen.getByRole('status').textContent).toBe('à lancer : /ezk-backlog groom a');
  });

  it('« Groomer » garde son action propre : il n’ouvre pas la fiche', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    await userEvent.click(screen.getByRole('button', { name: 'Groomer' }));
    expect(onOpenFiche).not.toHaveBeenCalled();
  });

  it('la ligne s’atteint au clavier et s’ouvre avec Entrée', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    const row = screen.getByRole('row', { name: 'Ouvrir Prête à tirer' });
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpenFiche).toHaveBeenCalledWith('c');
  });

  it('un blocage connu s’écrit en français, un blocage inconnu reste tel quel en pastille neutre', () => {
    const project = makeProject();
    project.fiches = {
      ...project.fiches,
      a: fd('a', 'Idée libre', 'idea', { prio: 'P1', blocked: 'deferred' }),
      b: fd('b', 'Idée bloquée', 'idea', { blocked: 'raison-inconnue' }),
    };
    render(<FichesView project={project} onOpenFiche={() => {}} />);
    expect(screen.getByText('différée').className).toContain('crit');
    expect(screen.queryByText('deferred')).toBeNull();
    expect(screen.getByText('raison-inconnue').className).toContain('nt');
  });

  it('l’étape, la priorité et la version sont des pastilles', () => {
    setup();
    const row = screen.getByRole('row', { name: 'Ouvrir Livrée avec avis' });
    expect(within(row).getByText('v1.0.0').className).toContain('ver');
    expect(within(row).getByText('P2').className).toContain('prio');
    expect(within(row).getByText('livrée').className).toContain('done');
  });

  it('le titre d’une ligne est du texte : la ligne est l’unique cible, ni lien ni bouton de titre (fiche 20261129160038195)', async () => {
    setup();
    for (const title of ['Idée libre', 'Prête à tirer', 'En revue maintenant', 'Livrée avec avis']) {
      expectRowIsTheOnlyTarget(screen.getByRole('row', { name: `Ouvrir ${title}` }), title);
    }
    // Un seul arrêt de Tab pour la ligne : le suivant est son menu « ⋯ », pas un titre.
    screen.getByRole('row', { name: 'Ouvrir Prête à tirer' }).focus();
    await userEvent.tab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Actions de la fiche');
  });
});

describe('FichesView — les Colonnes sont une autre forme de la même page (fiche 20261129175146804)', () => {
  const columns = () => screen.getByRole('region', { name: 'Fiches par étape' });
  const heads = () => within(columns()).getAllByRole('heading', { level: 4 });
  const sumOfCounts = () => heads().reduce((n, h) => n + Number(h.querySelector('.cnt')?.textContent ?? 0), 0);
  const toColonnes = () => userEvent.click(screen.getByRole('button', { name: 'Colonnes' }));

  it('montre cinq colonnes, dans l’ordre du process', async () => {
    setup();
    await toColonnes();
    expect(heads().map((h) => h.firstChild?.textContent?.trim())).toEqual(['Idée', 'Prête', 'En sprint', 'En revue', 'Livrée']);
  });

  it('garde le titre « Fiches » et la barre du haut : recherche, cinq filtres, puces, compte', async () => {
    setup();
    await toColonnes();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Fiches');
    const card = screen.getByRole('region', { name: 'Filtres' });
    expect(within(card).getByRole('searchbox', { name: 'Rechercher une fiche' })).toBeTruthy();
    for (const f of ['Étape', 'Drapeau', 'Objectif', 'Version', 'Priorité']) expect(within(card).getByRole('button', { name: f })).toBeTruthy();
    expect(within(card).getByText('parkée : masquée')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'Colonnes' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(card).getByRole('button', { name: 'Liste' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('un filtre posé en Liste se retrouve en Colonnes, avec le même compte, et inversement', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Priorité' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'P1' }));
    expect(screen.getByText('1 résultats')).toBeTruthy();
    await toColonnes();
    expect(screen.getByText('Priorité : P1')).toBeTruthy();
    expect(screen.getByText('1 résultats')).toBeTruthy();
    expect(within(columns()).getByText('Idée libre')).toBeTruthy();
    expect(within(columns()).queryByText('Prête à tirer')).toBeNull();
    expect(sumOfCounts()).toBe(1);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher une fiche' }), 'libre');
    await userEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect((screen.getByRole('searchbox', { name: 'Rechercher une fiche' }) as HTMLInputElement).value).toBe('libre');
    expect(screen.getByText('Priorité : P1')).toBeTruthy();
    expect(titles()).toEqual(['Idée libre']);
  });

  it('le total des colonnes égale le compte de résultats, parkées masquées ou non', async () => {
    setup();
    await toColonnes();
    expect(screen.getByText('6 résultats')).toBeTruthy();
    expect(sumOfCounts()).toBe(6);
    expect(within(columns()).queryByText('Idée parkée')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre parkée : masquée' }));
    expect(screen.getByText('7 résultats')).toBeTruthy();
    expect(sumOfCounts()).toBe(7);
    expect(within(columns()).getByText('Idée parkée')).toBeTruthy();
  });

  it('suit une liste d’identifiants imposée et un filtre de départ', async () => {
    setup({ initialScope: { label: '2 fiches citées', ids: ['a', 'e'] }, initialFilters: { priorite: ['P2'] } });
    await toColonnes();
    expect(screen.getByText('2 fiches citées')).toBeTruthy();
    expect(screen.getByText('1 résultats')).toBeTruthy();
    expect(sumOfCounts()).toBe(1);
    expect(within(columns()).getByText('Livrée avec avis')).toBeTruthy();
  });

  it('une carte ouvre sa fiche, et son titre est du texte : la carte est l’unique cible', async () => {
    const onOpenFiche = vi.fn();
    setup({ onOpenFiche });
    await toColonnes();
    const card = within(columns()).getByRole('article', { name: 'Ouvrir Prête à tirer' });
    expectRowIsTheOnlyTarget(card, 'Prête à tirer');
    await userEvent.click(within(card).getByText('Prête à tirer'));
    expect(onOpenFiche).toHaveBeenCalledWith('c');
  });

  it('étape « en revue » connue : ses fiches, son compte, pas de phrase', async () => {
    setup();
    await toColonnes();
    const revue = heads()[3] as HTMLElement;
    expect(revue.textContent).toBe('En revue 1');
    expect(within(columns()).queryByRole('note')).toBeNull();
  });

  it('étape « en revue » inconnue (GitHub coupé) : la phrase, aucun chiffre ni zéro', async () => {
    const project = makeProject();
    project.process = { github: false, reviewUnknown: true, stages: [] };
    render(<FichesView project={project} onOpenFiche={() => {}} />);
    await toColonnes();
    const revue = heads()[3] as HTMLElement;
    expect(revue.textContent).toBe('En revue ');
    expect(revue.querySelector('.cnt')).toBeNull();
    expect(within(columns()).getByRole('note').textContent).toBe('inconnue : GitHub est coupé');
    // Sans l'étape « en revue » publiée, la fiche en cours reste « en sprint » : rien ne se perd.
    expect(screen.getByText('6 résultats')).toBeTruthy();
    expect(sumOfCounts()).toBe(6);
  });

  it('GitHub allumé mais muet : la phrase le dit autrement', async () => {
    const project = makeProject();
    project.process = { github: true, reviewUnknown: true, stages: [] };
    render(<FichesView project={project} onOpenFiche={() => {}} />);
    await toColonnes();
    expect(within(columns()).getByRole('note').textContent).toBe('inconnue : GitHub n’a pas répondu');
  });

  it('process non publié : « en revue » le dit, jamais un zéro', async () => {
    const project = makeProject();
    delete project.process;
    render(<FichesView project={project} onOpenFiche={() => {}} />);
    await toColonnes();
    expect(within(columns()).getByRole('note').textContent).toMatch(/^non publiée/);
    expect((heads()[3] as HTMLElement).querySelector('.cnt')).toBeNull();
  });

  describe('une colonne longue', () => {
    const many = (n: number): BoardProject => {
      const project = makeProject();
      const livrees = Object.fromEntries(Array.from({ length: n }, (_, i) => [`l${i}`, fd(`l${i}`, `Livrée numéro ${i}`, 'done')]));
      project.fiches = { ...project.fiches, ...livrees };
      return project;
    };

    it('n’affiche qu’un début de la colonne « livrée », avec « Afficher plus (N sur M) », et garde le vrai total', async () => {
      render(<FichesView project={many(45)} onOpenFiche={() => {}} />);
      await toColonnes();
      const livree = within(columns()).getByRole('heading', { level: 4, name: /^Livrée/ }).parentElement as HTMLElement;
      expect(within(livree).getAllByRole('article', { name: /^Ouvrir/ })).toHaveLength(20);
      expect(within(livree).getByRole('heading', { level: 4 }).textContent).toBe('Livrée 47');
      expect(screen.getByText('51 résultats')).toBeTruthy();
      expect(sumOfCounts()).toBe(51);
      await userEvent.click(within(livree).getByRole('button', { name: 'Afficher plus (20 sur 47)' }));
      expect(within(livree).getAllByRole('article', { name: /^Ouvrir/ })).toHaveLength(40);
      await userEvent.click(within(livree).getByRole('button', { name: 'Afficher plus (40 sur 47)' }));
      expect(within(livree).getAllByRole('article', { name: /^Ouvrir/ })).toHaveLength(47);
      expect(within(livree).queryByRole('button', { name: /Afficher plus/ })).toBeNull();
    });

    it('une colonne courte n’a pas de bouton « Afficher plus »', async () => {
      setup();
      await toColonnes();
      expect(screen.queryByRole('button', { name: /Afficher plus/ })).toBeNull();
    });
  });
});
