/**
 * La page d'une fiche et la page de sa revue adverse (fiche 20261128093846696). La page reprend ce que
 * la fenêtre montrait (« En clair », contexte, critères, « Comment vérifier », pouce de revue, blocage)
 * et lit, pour le reste, ce que la méthode publie : une donnée absente dit « non publié ».
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Board from './Board.js';
import { FichePage, type FichePageProps, RevuePage, sprintLivrant } from './FichePage.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardData, BoardProject, FicheDetail, RevueData, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sprint: SprintSummary = {
  slug: 'sprint-recettes',
  fichier: 'docs/sprints/sprint-recettes.md',
  jour: '2026-11-04',
  fin: null,
  dureeMs: null,
  tokens: null,
  livrees: [{ id: '20261102123552181', title: 'Une fiche à juger' }],
  blocages: 0,
  numero: 32,
  but: 'Chaque projet montre ses recettes',
};

const baseProject = BOARD_DATA.vectorz as BoardProject;
const project: BoardProject = { ...baseProject, lastSprints: [sprint] };

const fiche: FicheDetail = {
  id: '20261102123552181',
  title: 'Une fiche à juger',
  prio: 'P2',
  status: 'done',
  ver: '',
  enclair: 'Le **résumé** de la fiche',
  ctx: 'Le contexte',
  crit: ['premier critère', 'second critère', 'troisième critère'],
  cochees: [true, true, false],
  verif: 'pnpm test',
};

function page(over: Partial<FicheDetail> = {}, props: Partial<FichePageProps> = {}) {
  const handlers = { onOpenSprint: vi.fn(), onOpenObjectif: vi.fn(), onOpenRevue: vi.fn(), onOpenFile: vi.fn() };
  const view = render(<FichePage project={project} fiche={{ ...fiche, ...over }} {...handlers} {...props} />);
  return { ...view, ...handlers };
}

const cardTitles = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll('section.card')).map((c) => c.getAttribute('aria-label') ?? '');

describe('FichePage — les cartes de la maquette', () => {
  it('montre les cartes dans l’ordre de la maquette', () => {
    const { container } = page();
    expect(cardTitles(container)).toEqual([
      'Livrée par',
      'En clair',
      'Contexte / problème',
      'Proposition',
      "Critères d'acceptation",
      'Comment vérifier',
      'Notes / décisions',
      "Gestes selon l'étape",
    ]);
  });

  it('reprend le contenu de l’ancienne fenêtre : titre, En clair, contexte, critères, comment vérifier', () => {
    page();
    expect(screen.getByRole('heading', { level: 2, name: 'Une fiche à juger' })).toBeTruthy();
    expect(screen.getByText('résumé').tagName).toBe('B');
    expect(screen.getByText('Le contexte')).toBeTruthy();
    expect(screen.getByText('premier critère')).toBeTruthy();
    expect(screen.getByText('pnpm test')).toBeTruthy();
  });

  it('compte les cases cochées et marque chaque critère', () => {
    const { container } = page();
    expect(screen.getByText('2 cases sur 3 cochées dans la fiche')).toBeTruthy();
    expect(Array.from(container.querySelectorAll('.crit .box')).map((b) => b.classList.contains('on'))).toEqual([true, true, false]);
  });

  it('sans cases publiées, ne compte rien', () => {
    page({ cochees: undefined });
    expect(screen.queryByText(/cases? sur/)).toBeNull();
  });

  it('la ligne de puces dit étape, priorité, version, type, objectif, étiquettes et identifiant', () => {
    const { container } = page({ type: 'feature', objectif: 'board', labels: ['a', 'b'], pr: '#12' });
    const chips = container.querySelector('.inl') as HTMLElement;
    for (const text of ['livrée', 'P2', 'sans version', 'type : feature', 'board', 'étiquettes : a · b', 'intégration : #12', 'id 20261102123552181']) {
      expect(chips.textContent).toContain(text);
    }
  });

  it('l’intégration et la date que la méthode ne publie pas disent « non publié »', () => {
    const { container } = page();
    expect((container.querySelector('.inl') as HTMLElement).textContent).toContain('intégration : non publié · date : non publié');
  });

  it('Proposition et Notes, que la méthode ne publie pas, disent « non publié »', () => {
    page();
    for (const name of ['Proposition', 'Notes / décisions']) {
      expect(within(screen.getByRole('region', { name })).getByText('non publié')).toBeTruthy();
    }
  });

  it('un texte vide dit « non publié », jamais une carte vide', () => {
    page({ status: 'ready', enclair: '', ctx: '', crit: [], verif: '' });
    for (const name of ['En clair', 'Contexte / problème', "Critères d'acceptation", 'Comment vérifier']) {
      expect(within(screen.getByRole('region', { name })).getByText('non publié')).toBeTruthy();
    }
  });
});

describe('FichePage — Livrée par', () => {
  it.each(['idea', 'ready', 'wip', 'parked'] as const)('une fiche à l’étape « %s » n’affiche pas la carte : rien n’est encore livré', (status) => {
    page({ status });
    expect(screen.queryByRole('region', { name: 'Livrée par' })).toBeNull();
  });

  it('une fiche livrée affiche la carte', () => {
    page({ status: 'done' });
    expect(screen.getByRole('region', { name: 'Livrée par' })).toBeTruthy();
  });

  it('nomme le sprint que la méthode publie et mène à sa page', async () => {
    const { onOpenSprint } = page();
    const card = screen.getByRole('region', { name: 'Livrée par' });
    await userEvent.click(within(card).getByRole('button', { name: /Sprint 32 — Chaque projet montre ses recettes/ }));
    expect(onOpenSprint).toHaveBeenCalledWith('sprint-recettes');
  });

  it('sans sprint publié pour la fiche, dit « non publié »', () => {
    page({ id: 'autre' });
    const card = screen.getByRole('region', { name: 'Livrée par' });
    expect(within(card).queryByRole('button', { name: /^Sprint/ })).toBeNull();
    expect(within(card).getAllByText('non publié').length).toBeGreaterThan(0);
  });

  it('le lien « Revue adverse » ouvre la page de la revue', async () => {
    const { onOpenRevue } = page();
    await userEvent.click(within(screen.getByRole('region', { name: 'Livrée par' })).getByRole('button', { name: /Revue adverse/ }));
    expect(onOpenRevue).toHaveBeenCalledTimes(1);
  });

  it('sprintLivrant retrouve le sprint par la liste des livrées, et rien sinon', () => {
    expect(sprintLivrant(project, '20261102123552181')?.slug).toBe('sprint-recettes');
    expect(sprintLivrant(project, 'inconnue')).toBeUndefined();
    expect(sprintLivrant({ ...project, lastSprints: undefined }, '20261102123552181')).toBeUndefined();
  });
});

describe('FichePage — Ouvrir le fichier', () => {
  it('ouvre le lecteur de fichiers sur le fichier de la fiche', async () => {
    const { onOpenFile } = page({ file: 'features/x.md' });
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir le fichier' }));
    expect(onOpenFile).toHaveBeenCalledWith('features/x.md');
  });

  it('sans fichier publié, le bouton est inactif', () => {
    page();
    expect((screen.getByRole('button', { name: 'Ouvrir le fichier' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('FichePage — Gestes selon l’étape (lecture seule)', () => {
  const gestesDe = (): HTMLElement => screen.getByRole('region', { name: "Gestes selon l'étape" });

  it.each([
    ['done', 'Fiche livrée : aucun geste.'],
    ['idea', '/ezk-backlog groom'],
    ['ready', '/ezk-sprint run'],
    ['wip', 'Fiche en cours'],
    ['parked', 'Fiche parkée'],
  ] as const)('étape %s : une phrase, sans bouton', (status, text) => {
    page({ status });
    expect(gestesDe().textContent).toContain(text);
    expect(gestesDe().querySelector('.bd button')).toBeNull();
  });

  it('une idée libre montre ses deux commandes avec son id, jamais « park » que la méthode refuserait', () => {
    page({ status: 'idea' });
    expect([...gestesDe().querySelectorAll('code')].map((c) => c.textContent)).toEqual([`/ezk-backlog groom 20261102123552181`, `/ezk-backlog ready 20261102123552181`]);
  });

  it('une fiche bloquée montre « Parker » avec la raison de son blocage, et dit que lever le blocage reste à créer', () => {
    page({ status: 'idea', blocked: 'panel' });
    expect([...gestesDe().querySelectorAll('code')].map((c) => c.textContent)).toEqual([`ezk backlog park 20261102123552181 --reason panel`]);
    expect(gestesDe().textContent).toContain('Fiche bloquée');
  });
});

describe('FichePage — la pastille de blocage', () => {
  const longReason = 'runbook de release piloté par le PO — attend la recette DAW de Thomas sur les trois plateformes';

  it('porte la variante qui revient à la ligne, avec la raison entière', () => {
    const { container } = page({ blocked: longReason });
    expect(container.querySelector('.chip.nt.wrap')?.textContent).toBe(longReason);
  });

  it('les autres pastilles gardent leur rendu sur une ligne', () => {
    const { container } = page({ blocked: longReason });
    expect(container.querySelector('.chip.ver')?.classList.contains('wrap')).toBe(false);
  });

  it('une fiche non bloquée n’a pas de pastille de blocage', () => {
    const { container } = page({ blocked: '' });
    expect(container.querySelector('.chip.nt.wrap, .chip.crit')).toBeNull();
  });

  it('traduit une raison connue en français', () => {
    page({ blocked: 'panel' });
    expect(screen.getByText('attend un panel')).toBeTruthy();
    expect(screen.queryByText('panel')).toBeNull();
  });
});

describe('FichePage — le pouce de revue', () => {
  type Verdict = (id: string, p: 'up' | 'down' | 'none') => Promise<string | null>;
  const withVerdict = (over: Partial<FicheDetail>, onVerdict?: Verdict) => page(over, { onVerdict });

  it('montre le pouce publié par la méthode', () => {
    withVerdict({ verdict: 'up' });
    expect(screen.getByLabelText('pouce posé : up').textContent).toBe('👍');
  });

  it('une fiche sans pouce n’en affiche aucun', () => {
    withVerdict({});
    expect(screen.queryByLabelText(/pouce posé/)).toBeNull();
  });

  it('un clic pose le pouce par onVerdict, et « Retirer » le retire', async () => {
    const onVerdict = vi.fn<Verdict>(async () => null);
    withVerdict({ verdict: 'up' }, onVerdict);
    await userEvent.click(screen.getByRole('button', { name: '👎' }));
    expect(onVerdict).toHaveBeenCalledWith('20261102123552181', 'down');
    await userEvent.click(screen.getByRole('button', { name: 'Retirer' }));
    expect(onVerdict).toHaveBeenCalledWith('20261102123552181', 'none');
  });

  it('un refus de la méthode s’affiche, mot pour mot', async () => {
    withVerdict({}, async () => 'refusé : fiche inconnue');
    await userEvent.click(screen.getByRole('button', { name: '👍' }));
    expect((await screen.findByRole('alert')).textContent).toBe('refusé : fiche inconnue');
  });

  it('sans onVerdict, la page reste en lecture : aucun bouton de pouce', () => {
    withVerdict({ verdict: 'down' });
    expect(screen.queryByRole('button', { name: '👍' })).toBeNull();
  });
});

// La revue adverse publiée par la méthode (fiche 20261114131615719) : le verdict du relecteur, pas le pouce du PO.
const GO: RevueData = { verdict: 'GO', verdictSource: 'verdict', status: 'approved', date: '2026-11-29', relecteur: 'ezk-reviewer', fichier: 'features/reviews/x/REVIEW.md' };
const NO_GO: RevueData = { ...GO, verdict: 'NO-GO', status: 'changes-requested', relecteur: 'codex', date: '2026-11-20' };
const DEDUIT: RevueData = { verdict: 'GO', verdictSource: 'status', status: 'approved', date: null, relecteur: null, fichier: 'features/reviews/old/REVIEW.md' };
const SANS_VERDICT: RevueData = { verdict: null, verdictSource: null, status: 'ready-for-review', date: null, relecteur: null, fichier: 'features/reviews/old/REVIEW.md' };

function vignetteRevue(): HTMLElement {
  return within(screen.getByRole('region', { name: 'Livrée par' })).getByRole('button', { name: /Revue adverse/ });
}

describe('FichePage — la carte « Revue adverse »', () => {
  it('sans revue publiée, dit « non publié » : jamais un verdict deviné', () => {
    page();
    expect(within(vignetteRevue()).getByText('non publié')).toBeTruthy();
    expect(within(vignetteRevue()).queryByText('GO')).toBeNull();
  });

  it('un GO : la pastille GO, le relecteur, la date et le fichier', () => {
    page({ revue: GO });
    const vignette = within(vignetteRevue());
    expect(vignette.getByText('GO').className).toContain('ok');
    expect(vignette.getByText('ezk-reviewer')).toBeTruthy();
    expect(vignette.getByText('2026-11-29')).toBeTruthy();
    expect(vignette.getByText('features/reviews/x/REVIEW.md')).toBeTruthy();
  });

  it('un NO-GO : la pastille NO-GO, en alerte', () => {
    page({ revue: NO_GO });
    const vignette = within(vignetteRevue());
    expect(vignette.getByText('NO-GO').className).toContain('crit');
    expect(vignette.getByText('codex')).toBeTruthy();
  });

  it('une ancienne revue approuvée : la pastille GO dit au survol que le verdict est déduit du statut', () => {
    page({ revue: DEDUIT });
    const vignette = within(vignetteRevue());
    expect(vignette.getByText('GO').className).toContain('ok');
    expect(vignette.getByText('GO').getAttribute('title')).toBe('Verdict déduit du statut du dossier de revue : approved');
    expect(vignette.queryByText('verdict : non publié')).toBeNull();
  });

  it('un verdict déduit se lit sans survol : nom accessible et mention visible', () => {
    page({ revue: DEDUIT });
    const vignette = within(vignetteRevue());
    expect(vignette.getByRole('group', { name: 'GO, déduit du statut de la revue' })).toBeTruthy();
    expect(vignette.getByText('· déduit')).toBeTruthy();
  });

  it('un verdict écrit n’a ni nom accessible de provenance ni mention « déduit »', () => {
    page({ revue: GO });
    const vignette = within(vignetteRevue());
    expect(vignette.queryByRole('group', { name: /déduit/ })).toBeNull();
    expect(vignette.queryByText(/déduit/)).toBeNull();
  });

  it('un verdict écrit par le relecteur ne se dit pas déduit', () => {
    page({ revue: GO });
    expect(within(vignetteRevue()).getByText('GO').getAttribute('title')).toBe('Verdict du relecteur');
  });

  it('un pack en attente de revue : le statut du pack tel que publié, et aucune pastille GO', () => {
    page({ revue: SANS_VERDICT });
    const vignette = within(vignetteRevue());
    expect(vignette.getByText('statut du pack : ready-for-review')).toBeTruthy();
    expect(vignette.getByText('verdict : non publié')).toBeTruthy();
    expect(vignette.queryByText('GO')).toBeNull();
  });

  it('le pouce du PO et le verdict du relecteur sont deux affichages distincts', () => {
    page({ revue: NO_GO, verdict: 'up' });
    expect(screen.getByText('Pouce de revue')).toBeTruthy();
    expect(within(vignetteRevue()).queryByText('👍')).toBeNull();
  });
});

describe('RevuePage', () => {
  it('un GO publié : la pastille, le relecteur, la date et le fichier dans l’en-tête', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'REVIEW.md', text: 'x' }) })));
    render(<RevuePage project={project} fiche={{ ...fiche, revue: GO }} />);
    const tete = within(screen.getByRole('heading', { name: 'Revue adverse', level: 2 }).parentElement as HTMLElement);
    expect(tete.getByText('GO').className).toContain('ok');
    expect(tete.getByText('ezk-reviewer')).toBeTruthy();
    expect(tete.getByText('2026-11-29')).toBeTruthy();
    expect(screen.queryByText(/verdict : non publié/)).toBeNull();
  });

  it('page Revue adverse : le verdict déduit se lit sans survol, le verdict écrit non', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'REVIEW.md', text: 'x' }) })));
    const { unmount } = render(<RevuePage project={project} fiche={{ ...fiche, revue: DEDUIT }} />);
    expect(screen.getByRole('group', { name: 'GO, déduit du statut de la revue' })).toBeTruthy();
    expect(screen.getByText('· déduit')).toBeTruthy();
    unmount();
    render(<RevuePage project={project} fiche={{ ...fiche, revue: GO }} />);
    expect(screen.queryByRole('group', { name: /déduit/ })).toBeNull();
    expect(screen.queryByText('· déduit')).toBeNull();
  });

  it('un NO-GO publié : la pastille NO-GO', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'REVIEW.md', text: 'x' }) })));
    render(<RevuePage project={project} fiche={{ ...fiche, revue: NO_GO }} />);
    expect(screen.getByText('NO-GO').className).toContain('crit');
  });

  it('une ancienne revue approuvée : GO déduit du statut ; relecteur et date restent « non publié »', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'REVIEW.md', text: 'x' }) })));
    render(<RevuePage project={project} fiche={{ ...fiche, revue: DEDUIT }} />);
    expect(screen.getByText('GO').getAttribute('title')).toBe('Verdict déduit du statut du dossier de revue : approved');
    expect(screen.getByText('relecteur : non publié')).toBeTruthy();
    expect(screen.getByText('date : non publié')).toBeTruthy();
    expect(screen.queryByText('verdict : non publié')).toBeNull();
  });

  it('un pack en attente de revue : « verdict : non publié » et le statut du pack, jamais un GO', () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'REVIEW.md', text: 'x' }) })));
    render(<RevuePage project={project} fiche={{ ...fiche, revue: SANS_VERDICT }} />);
    expect(screen.getByText('verdict : non publié')).toBeTruthy();
    expect(screen.getByText('statut du pack : ready-for-review')).toBeTruthy();
    expect(screen.getByText('relecteur : non publié')).toBeTruthy();
    expect(screen.getByText('date : non publié')).toBeTruthy();
    expect(screen.queryByText('GO')).toBeNull();
  });

  it('sans fichier de revue publié, dit « aucune revue publiée pour cette fiche »', () => {
    render(<RevuePage project={project} fiche={fiche} />);
    expect(screen.getByText('aucune revue publiée pour cette fiche')).toBeTruthy();
    expect(screen.getByText(/verdict : non publié/)).toBeTruthy();
    expect(screen.getByText(/relecteur : non publié/)).toBeTruthy();
  });

  it('rend le fichier de revue de la fiche, en sections, par le lecteur de fichiers', async () => {
    const fetchMock = vi.fn(async () => ({
      status: 200,
      json: async () => ({ name: 'REVIEW.md', text: '## Périmètre\n\nCe que j’ai lu.\n\n## Conclusion\n\nGO.' }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    render(<RevuePage project={project} fiche={{ ...fiche, revue: { ...GO, fichier: 'features/reviews/x/REVIEW.md' } }} />);
    expect(await screen.findByRole('heading', { name: 'Périmètre' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Conclusion' })).toBeTruthy();
    expect(screen.getByText('features/reviews/x/REVIEW.md')).toBeTruthy();
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toContain('path=features%2Freviews%2Fx%2FREVIEW.md');
  });
});

// La liste ne porte que l'en-tête d'une fiche livrée : la revue vient du complément que la méthode rend à la demande.
describe('RevuePage — la revue que la fiche annonce (fiche 20261129175141257)', () => {
  const enTete: FicheDetail = { ...fiche, enclair: '', ctx: '', crit: [], cochees: undefined, verif: '' };
  const corps = (revue?: RevueData) => ({
    state: 'ok',
    fiche: { file: 'features/done/x.md', enClair: 'Le résumé', contexte: 'Le contexte', commentVerifier: 'pnpm test', criteres: [], ...(revue ? { revue } : {}) },
  });
  function repond(ficheReponse: () => unknown, fichier = '## Périmètre\n\nCe que j’ai lu.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- une liste') {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(url);
        if (url.startsWith('/api/fiche/')) return { status: 200, json: async () => ficheReponse() };
        return { status: 200, json: async () => ({ name: 'REVIEW.md', text: fichier }) };
      }),
    );
    return calls;
  }

  it('lecture en cours : « lecture… », jamais « aucune revue publiée »', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<RevuePage project={project} fiche={enTete} />);
    expect(screen.getAllByText('lecture…').length).toBeGreaterThan(0);
    expect(screen.queryByText('aucune revue publiée pour cette fiche')).toBeNull();
    expect(screen.queryByText(/verdict : non publié/)).toBeNull();
  });

  it('revue avec verdict : la pastille, le relecteur, et le document rendu (titres, tableau, liste)', async () => {
    repond(() => corps(GO));
    render(<RevuePage project={project} fiche={enTete} />);
    expect(await screen.findByRole('heading', { name: 'Périmètre' })).toBeTruthy();
    expect(screen.getByText('GO').className).toContain('ok');
    expect(screen.getByText('ezk-reviewer')).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByRole('listitem')).toBeTruthy();
    expect(screen.queryByText('aucune revue publiée pour cette fiche')).toBeNull();
  });

  it('revue en attente : le fichier et le statut du pack, « verdict : non publié », aucun GO', async () => {
    repond(() => corps(SANS_VERDICT));
    render(<RevuePage project={project} fiche={enTete} />);
    expect(await screen.findByRole('heading', { name: 'Périmètre' })).toBeTruthy();
    expect(screen.getByText('verdict : non publié')).toBeTruthy();
    expect(screen.getByText('statut du pack : ready-for-review')).toBeTruthy();
    expect(screen.getByText('features/reviews/old/REVIEW.md')).toBeTruthy();
    expect(screen.queryByText('GO')).toBeNull();
  });

  it('la méthode ne publie aucune revue : le vrai « aucune revue publiée pour cette fiche »', async () => {
    repond(() => corps());
    render(<RevuePage project={project} fiche={enTete} />);
    expect(await screen.findByText('aucune revue publiée pour cette fiche')).toBeTruthy();
  });

  it('une revue sans provenance (serveur d’avant) est écartée seule : « aucune revue publiée », pas une lecture en échec', async () => {
    const { verdictSource: _omis, ...sansProvenance } = GO;
    repond(() => corps(sansProvenance as unknown as RevueData));
    render(<RevuePage project={project} fiche={enTete} />);
    expect(await screen.findByText('aucune revue publiée pour cette fiche')).toBeTruthy();
    expect(screen.queryByText(/indisponible|illisible/)).toBeNull();
  });

  it('la méthode en échec : « non publié » avec la raison, jamais « aucune revue »', async () => {
    repond(() => ({ state: 'error', reason: 'ezk a refusé la lecture' }));
    render(<RevuePage project={project} fiche={enTete} />);
    expect(await screen.findByText(/ezk a refusé la lecture/)).toBeTruthy();
    expect(screen.queryByText('aucune revue publiée pour cette fiche')).toBeNull();
  });

  it('depuis le board : la fiche livrée à en-tête seul, son lien « Revue adverse » ouvre le même fichier que la fiche', async () => {
    const t = Object.values(baseProject.fiches ?? {})[0] as FicheDetail;
    const livre: SprintSummary = { ...sprint, livrees: [{ id: t.id, title: t.title }] };
    const entete: FicheDetail = { ...t, status: 'done', enclair: '', ctx: '', crit: [], cochees: undefined, verif: '' };
    const donnees: BoardData = { vectorz: { ...baseProject, plan: { state: 'ok' }, lastSprints: [livre], fiches: { [t.id]: entete } } };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.startsWith('/api/fiche/')) return { ok: true, status: 200, json: async () => corps(GO) } as Response;
        if (url.startsWith('/api/file')) return { ok: true, status: 200, json: async () => ({ name: 'REVIEW.md', text: '## Conclusion\n\nGO.' }) } as Response;
        return { ok: true, status: 200, json: async () => donnees } as Response;
      }),
    );
    render(<Board />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fiches' }));
    await userEvent.click(screen.getByText(t.title));
    const carte = await screen.findByRole('region', { name: 'Livrée par' });
    expect(await within(carte).findByText('features/reviews/x/REVIEW.md')).toBeTruthy();
    await userEvent.click(within(carte).getByRole('button', { name: /Revue adverse/ }));
    expect(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByText('Revue adverse')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Conclusion' })).toBeTruthy();
    expect(screen.getAllByText('features/reviews/x/REVIEW.md').length).toBeGreaterThan(0);
    expect(screen.queryByText('aucune revue publiée pour cette fiche')).toBeNull();
  });
});

describe('Board — la page d’une fiche', () => {
  function boardAnswering(data: BoardData, calls: Array<{ url: string; init?: RequestInit }> = []) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, init });
        if (url === '/api/verdict') return { ok: true, json: async () => ({ ok: true }) } as Response;
        return { ok: true, json: async () => data } as Response;
      }),
    );
    return calls;
  }
  const target = (): FicheDetail => {
    const [first] = Object.values(baseProject.fiches ?? {});
    if (!first) throw new Error('l’échantillon doit porter au moins une fiche');
    return first;
  };
  const data = (): BoardData => ({ vectorz: { ...baseProject, plan: { state: 'ok' } } });
  /** Le même board, dont la fiche cible est livrée : seule une fiche livrée porte « Livrée par ». */
  const dataLivree = (): BoardData => {
    const t = target();
    return { vectorz: { ...baseProject, plan: { state: 'ok' }, fiches: { ...baseProject.fiches, [t.id]: { ...t, status: 'done' } } } };
  };

  it('un clic sur une fiche de la liste ouvre sa page ; le fil d’Ariane ramène à la liste', async () => {
    boardAnswering(data());
    render(<Board />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fiches' }));
    await userEvent.click(screen.getByText(target().title));
    const crumb = screen.getByRole('navigation', { name: "Fil d'Ariane" });
    expect(crumb.textContent).toContain(target().title);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(within(crumb).getByRole('button', { name: 'Fiches' }));
    expect(screen.queryByRole('region', { name: "Gestes selon l'étape" })).toBeNull();
  });

  it('le lien « Revue adverse » ouvre la page de la revue, et son fil d’Ariane revient à la fiche', async () => {
    boardAnswering(dataLivree());
    render(<Board />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fiches' }));
    await userEvent.click(screen.getByText(target().title));
    await userEvent.click(within(screen.getByRole('region', { name: 'Livrée par' })).getByRole('button', { name: /Revue adverse/ }));
    const crumb = screen.getByRole('navigation', { name: "Fil d'Ariane" });
    expect(within(crumb).getByText('Revue adverse')).toBeTruthy();
    expect(screen.getByText('aucune revue publiée pour cette fiche')).toBeTruthy();
    await userEvent.click(within(crumb).getByRole('button', { name: target().title }));
    expect(screen.getByRole('region', { name: "Gestes selon l'étape" })).toBeTruthy();
  });

  it('« Livrée par » mène à la page du sprint', async () => {
    const t = target();
    const livre: SprintSummary = { ...sprint, livrees: [{ id: t.id, title: t.title }] };
    boardAnswering({ vectorz: { ...dataLivree().vectorz, lastSprints: [livre] } as BoardProject });
    render(<Board />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fiches' }));
    await userEvent.click(screen.getByText(t.title));
    await userEvent.click(within(screen.getByRole('region', { name: 'Livrée par' })).getByRole('button', { name: /Sprint 32/ }));
    expect(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByText(/Sprint 32/)).toBeTruthy();
  });

  it('un clic sur le pouce envoie POST /api/verdict { projet, id, pouce } et redemande le board', async () => {
    const calls = boardAnswering(data());
    render(<Board />);
    await userEvent.click(await screen.findByRole('button', { name: 'Fiches' }));
    await userEvent.click(screen.getByText(target().title));
    const boardReads = () => calls.filter((c) => c.url === '/api/board').length;
    const before = boardReads();
    await userEvent.click(screen.getByRole('button', { name: '👍' }));
    const post = calls.find((c) => c.url === '/api/verdict');
    expect(post?.init?.method).toBe('POST');
    expect(JSON.parse(String(post?.init?.body))).toEqual({ projet: 'vectorz', id: target().id, pouce: 'up' });
    await vi.waitFor(() => expect(boardReads()).toBeGreaterThan(before));
  });
});

describe('FichePage — le corps d’une fiche livrée (fiche 20261129134050138)', () => {
  /** Une fiche livrée comme la liste de la méthode la publie : l'en-tête seul, sans corps. */
  const enTete: Partial<FicheDetail> = { enclair: '', ctx: '', crit: [], cochees: undefined, verif: '' };
  const corps = {
    file: 'features/done/20261102123552181_une-fiche.md',
    enClair: 'Le **corps** lu à la demande',
    contexte: 'Le contexte lu',
    criteres: [
      { texte: 'critère un', coche: true },
      { texte: 'critère deux', coche: false },
    ],
    commentVerifier: 'pnpm vérifie',
  };
  const answering = (body: unknown, status = 200) => {
    const fetchMock = vi.fn(async (_url: string) => ({ ok: status < 400, status, json: async () => body }) as Response);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const card = (name: string): HTMLElement => screen.getByRole('region', { name });

  it('demande le corps de la fiche livrée à la méthode, une seule fois, et montre les mêmes cartes qu’une fiche en cours', async () => {
    const fetchMock = answering({ state: 'ok', fiche: { id: fiche.id, ...corps } });
    page(enTete);
    expect(await screen.findByText('corps')).toBeTruthy();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`/api/fiche/${project.name}?id=${fiche.id}`]);
    expect(card('En clair').textContent).toContain('Le corps lu à la demande');
    expect(card('Contexte / problème').textContent).toContain('Le contexte lu');
    expect(card('Comment vérifier').textContent).toContain('pnpm vérifie');
    const crit = card("Critères d'acceptation");
    expect(crit.textContent).toContain('1 case sur 2 cochée dans la fiche');
    expect(within(crit).getByLabelText('cochée')).toBeTruthy();
    expect(within(crit).getByLabelText('non cochée')).toBeTruthy();
  });

  it('« Ouvrir le fichier » devient actif et ouvre le fichier de la fiche livrée', async () => {
    answering({ state: 'ok', fiche: { id: fiche.id, ...corps } });
    const { onOpenFile } = page(enTete);
    const bouton = screen.getByRole('button', { name: 'Ouvrir le fichier' }) as HTMLButtonElement;
    expect(bouton.disabled).toBe(true);
    await vi.waitFor(() => expect(bouton.disabled).toBe(false));
    await userEvent.click(bouton);
    expect(onOpenFile).toHaveBeenCalledWith('features/done/20261102123552181_une-fiche.md');
  });

  it('pendant la lecture, les cartes du corps disent « lecture… »', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    page(enTete);
    for (const name of ['En clair', 'Contexte / problème', "Critères d'acceptation", 'Comment vérifier']) {
      expect(within(card(name)).getByRole('status').textContent).toBe('lecture…');
    }
  });

  it('en cas d’échec, les cartes disent « non publié » et pourquoi', async () => {
    answering({ state: 'unavailable', reason: 'backlog show : fiche introuvable' });
    page(enTete);
    await vi.waitFor(() => expect(card('En clair').textContent).toContain('non publié · backlog show : fiche introuvable'));
    expect(card('Comment vérifier').textContent).toContain('non publié · backlog show : fiche introuvable');
  });

  it('un identifiant refusé (400) ou une réponse mal formée : « non publié » et la raison', async () => {
    answering({ error: 'identifiant_refuse', message: 'Identifiant refusé.' }, 400);
    page(enTete);
    await vi.waitFor(() => expect(card('En clair').textContent).toContain('non publié · Identifiant refusé.'));
    cleanup();
    answering({ state: 'ok', fiche: { id: fiche.id } });
    page(enTete);
    await vi.waitFor(() => expect(card('En clair').textContent).toContain('non publié · réponse incomplète de la méthode'));
  });

  it.each([
    ['en cours', { status: 'wip' as const }],
    ['prête', { status: 'ready' as const }],
    ['parkée', { status: 'parked' as const }],
    ['livrée dont la liste porte déjà le corps', { status: 'done' as const }],
  ])('une fiche %s, corps déjà publié, ne déclenche aucun appel de plus', (_nom, over) => {
    const fetchMock = answering({ state: 'ok', fiche: { id: fiche.id, ...corps } });
    page(over);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('Le contexte')).toBeTruthy();
  });

  it.each(['idea', 'wip', 'ready', 'parked'] as const)('une fiche « %s » même sans corps ne déclenche aucun appel', (status) => {
    const fetchMock = answering({});
    page({ ...enTete, status });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passer à une autre fiche livrée ne montre jamais le corps de la précédente', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const id = new URL(url, 'http://x').searchParams.get('id');
      return { ok: true, status: 200, json: async () => ({ state: 'ok', fiche: { id, ...corps, enClair: `corps de ${id}` } }) } as Response;
    });
    vi.stubGlobal('fetch', fetchMock);
    const handlers = { onOpenSprint: vi.fn(), onOpenObjectif: vi.fn(), onOpenRevue: vi.fn(), onOpenFile: vi.fn() };
    const { rerender } = render(<FichePage project={project} fiche={{ ...fiche, ...enTete, id: '1' }} {...handlers} />);
    expect(await screen.findByText('corps de 1')).toBeTruthy();
    rerender(<FichePage project={project} fiche={{ ...fiche, ...enTete, id: '2' }} {...handlers} />);
    expect(screen.queryByText('corps de 1')).toBeNull();
    expect(await screen.findByText('corps de 2')).toBeTruthy();
  });
});
