/**
 * L'écran Process de gauche à droite (fiche 20261117223348250, maquette B + panneau) : il lit le
 * contrat au daemon, dessine les phases, les liens et les boucles publiés, range l'archive dans la
 * boîte à outils, et ouvre le détail d'une étape dans le panneau. Il dit pourquoi quand le contrat
 * manque. jsdom ne mesure rien : la caméra est couverte par les tests de `processLayout`.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layoutProcess, stepKey } from './processLayout.js';
import { ProcessMap } from './ProcessMap.js';
import type { ProcessShow } from './processShow.js';
import { processShowExample } from './testing/processShowExample.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { LawData, LawRule } from './lawModel.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const example = processShowExample();
/** L'hôte du schéma : vue d'ensemble à l'ouverture, aucun suivi du zoom ni page à ouvrir. */
const host = { initialFocus: null, onFocusChange: () => {}, onOpenObjet: () => {} };

const project = { ...(BOARD_DATA.vectorz as BoardProject), name: 'vectorz' };

const serve = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async () => ({ status, json: async () => body }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const open = async (contract: ProcessShow = example): Promise<void> => {
  serve({ state: 'ok', process: contract });
  render(<ProcessMap project={project} {...host} />);
  await screen.findByRole('button', { name: 'Zoomer sur Le backlog' });
};

/** Le libellé de chaque arc dessiné : ses lignes, remises bout à bout. */
const arcLabels = (): string[] =>
  [...document.querySelectorAll('svg text')].map((t) => [...t.querySelectorAll('tspan')].map((l) => l.textContent).join(' '));

const crumbs = (): string[] =>
  within(screen.getByRole('navigation', { name: "Fil d'Ariane du process" }))
    .getAllByText(/./, { selector: '.pr-crumb' })
    .map((el) => el.textContent ?? '');

describe('ProcessMap', () => {
  it('lit /api/process/<projet> : les trois phases du flux, et l’archive dans la boîte à outils', async () => {
    await open();
    expect(screen.getByRole('heading', { name: 'Process de la méthode — vectorz' })).toBeTruthy();
    for (const nom of ['Le backlog', 'Le sprint', 'La rétro', "L'archive"]) {
      expect(screen.getByRole('button', { name: `Zoomer sur ${nom}` })).toBeTruthy();
    }
    expect(screen.getByText('Boîte à outils · hors du flux')).toBeTruthy();
    expect(within(screen.getByRole('button', { name: "Zoomer sur L'archive" })).getByText('outil')).toBeTruthy();
  });

  it('au zoom, dessine chaque lien et chaque boucle publiés, avec leur libellé, et rien d’autre', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur Le sprint' }));
    const labels = arcLabels();
    expect(labels).toHaveLength(example.liens.length + example.boucles.length);
    for (const { libelle } of [...example.liens, ...example.boucles]) expect(labels).toContain(libelle);
  });

  it('vue d’ensemble : ni case d’étape ni boucle interne à une phase ; les deux reviennent ensemble au zoom', async () => {
    await open();
    const outer = layoutProcess(example).arcs.filter((arc) => !arc.inner).length;
    // L'exemple porte bien des boucles internes : sans elles, ce test ne prouverait rien.
    expect(outer).toBeLessThan(example.liens.length + example.boucles.length);
    expect(arcLabels()).toHaveLength(outer);
    expect(screen.queryAllByRole('button', { name: /, étape \d+ : / })).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur Le backlog' }));
    expect(arcLabels()).toHaveLength(example.liens.length + example.boucles.length);
    expect(screen.getByRole('button', { name: 'Le backlog, étape 2 : Groomer' })).toBeTruthy();
  });

  it('une boucle ajoutée au contrat apparaît à l’écran, sans toucher au code', async () => {
    await open({ ...example, boucles: [...example.boucles, { de: 'ezk-retro:juge', vers: 'ezk-retro:cadrer', libelle: 'Juge en désaccord.' }] });
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur La rétro' }));
    expect(arcLabels()).toContain('Juge en désaccord.');
  });

  it('un clic sur une phase zoome dessus ; un clic sur une étape ouvre son détail dans le panneau', async () => {
    await open();
    expect(crumbs()).toEqual(['Process']);
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur Le sprint' }));
    expect(crumbs()).toEqual(['Process', 'Le sprint']);
    expect(screen.getByRole('complementary', { name: 'Détail de la phase' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Le sprint, étape 7 : Revue adverse' }));
    expect(crumbs()).toEqual(['Process', 'Le sprint', 'Revue adverse']);
    const panel = screen.getByRole('complementary', { name: "Détail de l'étape" });
    for (const title of ['Commandes', 'Agents', 'Règles', 'Réglages du projet']) expect(within(panel).getByText(title)).toBeTruthy();
    expect(within(panel).getByText('ezk-reviewer')).toBeTruthy();
    expect(within(panel).getByText('review.adverse = run')).toBeTruthy();
    // La revue adverse porte sa règle, rattachée par la méthode : l'écran la recopie, n'en invente aucune.
    expect(within(panel).getByText('development/acceptance-criteria-before-merge')).toBeTruthy();
    expect(within(panel).queryByText('aucune règle rattachée')).toBeNull();
  });

  it('une étape sans règle rattachée le dit, sans exemple inventé', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur La rétro' }));
    fireEvent.click(screen.getByRole('button', { name: 'La rétro, étape 3 : Juge' }));
    const panel = screen.getByRole('complementary', { name: "Détail de l'étape" });
    expect(within(panel).getByText('aucune règle rattachée')).toBeTruthy();
  });

  it('précédent / suivant passent à l’étape voisine ; Échap remonte d’un niveau, puis à la vue d’ensemble', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer sur Le sprint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Le sprint, étape 1 : Cadrage' }));
    expect((screen.getByRole('button', { name: '← étape précédente' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'étape suivante →' }));
    expect(crumbs().at(-1)).toBe('Archi');
    const stage = document.querySelector('.pr-stage') as HTMLElement;
    fireEvent.keyDown(stage, { key: 'ArrowRight' });
    expect(crumbs().at(-1)).toBe('Scénarios');
    fireEvent.keyDown(stage, { key: 'Escape' });
    expect(crumbs()).toEqual(['Process', 'Le sprint']);
    fireEvent.keyDown(stage, { key: 'Escape' });
    expect(crumbs()).toEqual(['Process']);
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('process indisponible : dit la raison', async () => {
    serve({ state: 'unavailable', reason: 'ezk trop ancien' });
    render(<ProcessMap project={project} {...host} />);
    expect((await screen.findByRole('status')).textContent).toBe('process indisponible : ezk trop ancien');
  });

  it('contrat incomplet (sans compétences, liens ni boucles) : le dit au lieu de planter', async () => {
    serve({ state: 'ok', process: { schema_version: 1 } });
    render(<ProcessMap project={project} {...host} />);
    expect((await screen.findByRole('status')).textContent).toBe(
      'process indisponible : contrat du process incomplet (compétences, liens ou boucles absents)',
    );
  });

  it('daemon injoignable : le dit, après trois re-tentatives', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('down'))));
      render(<ProcessMap project={project} {...host} />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000 + 4000 + 8000 + 1000);
      });
      expect(screen.getByRole('status').textContent).toBe(
        'process indisponible : serveur de mission control injoignable',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('en lecture : la carte attend', () => {
    serve({ state: 'loading' });
    render(<ProcessMap project={project} {...host} />);
    expect(screen.getByRole('status').textContent).toBe('process en cours de lecture');
  });
});

describe('ProcessMap — le compte par phase (vue d’ensemble)', () => {
  const fiche = (id: string, status: FicheDetail['status']): FicheDetail => ({
    id,
    title: `fiche ${id}`,
    prio: 'P2',
    status,
    ver: '',
    enclair: '—',
    ctx: '—',
    crit: [],
    verif: '—',
  });
  // 2 idées + 1 prête = 3 au backlog ; 1 en sprint ; une parkée, masquée. Sans process.stages, l'étape vient du statut.
  const counting = (): BoardProject => ({
    ...project,
    process: undefined,
    plan: undefined,
    fiches: { a: fiche('a', 'idea'), b: fiche('b', 'idea'), c: fiche('c', 'ready'), d: fiche('d', 'wip'), p: fiche('p', 'parked') },
  });

  it('chaque phase du flux montre « N étapes » et son nombre de fiches ; la rétro n’en porte pas', async () => {
    serve({ state: 'ok', process: example });
    render(<ProcessMap project={counting()} {...host} />);
    const backlog = await screen.findByRole('button', { name: 'Zoomer sur Le backlog' });
    expect(within(backlog).getByText(/· 3 fiches$/)).toBeTruthy();
    expect(within(screen.getByRole('button', { name: 'Zoomer sur Le sprint' })).getByText(/· 1 fiche$/)).toBeTruthy();
    expect(within(screen.getByRole('button', { name: 'Zoomer sur La rétro' })).getByText(/^\d+ étapes?$/)).toBeTruthy();
  });

  it('fiches non lues : la phase montre ses étapes, sans compte de fiches inventé', async () => {
    serve({ state: 'ok', process: example });
    render(<ProcessMap project={{ ...project, process: undefined, fiches: undefined }} {...host} />);
    const backlog = await screen.findByRole('button', { name: 'Zoomer sur Le backlog' });
    expect(within(backlog).getByText(/^\d+ étapes?$/)).toBeTruthy();
  });
});

describe('ProcessMap — le panneau d’une étape mène aux définitions (fiche 20261209070145805)', () => {
  const rule = (id: string, titre: string): LawRule => ({
    id,
    titre,
    niveau: 'MUST',
    categorie: 'development',
    fichier: `${id}.md`,
    bundles: [],
    profils: [],
    appliqueePar: [],
    verifieePar: [],
    portee: 'partout',
  });
  // La loi publiée connaît l'agent ezk-reviewer et UNE des deux règles de la revue adverse ; pas ezk-architect.
  const law: LawData = {
    comptes: { total: 1, partout: 1, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 0 },
    regles: [rule('development/adversarial-review-before-merge', 'Revue adverse avant merge')],
    objets: [{ id: 'agent:ezk-reviewer', type: 'agent', litSesRegles: true, regles: [] }],
  };
  const serveBoth = (lawBody: unknown = { state: 'ok', law }): void => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({ status: 200, json: async () => (url.startsWith('/api/law/') ? lawBody : { state: 'ok', process: example }) })),
    );
  };
  const step = (titre: string): string => {
    const sprint = example.skills.find((s) => s.id === 'ezk-sprint');
    const etape = sprint?.etapes.find((e) => e.titre === titre);
    if (!sprint || !etape) throw new Error(`étape introuvable : ${titre}`);
    return stepKey(sprint.id, etape.id);
  };
  const panel = (): HTMLElement => screen.getByRole('complementary', { name: "Détail de l'étape" });

  it('un agent et une règle publiés sont des liens qui ouvrent leur page', async () => {
    serveBoth();
    const onOpenObjet = vi.fn();
    render(<ProcessMap project={project} {...host} initialFocus={step('Revue adverse')} onOpenObjet={onOpenObjet} />);
    fireEvent.click(await within(await screen.findByRole('complementary', { name: "Détail de l'étape" })).findByRole('button', { name: 'ezk-reviewer' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'agent', id: 'ezk-reviewer', label: 'ezk-reviewer' });
    fireEvent.click(within(panel()).getByRole('button', { name: 'Revue adverse avant merge' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'regle', id: 'development/adversarial-review-before-merge', label: 'Revue adverse avant merge' });
  });

  it('un nom sans page publiée reste du texte : règle absente du catalogue, agent inconnu, le PO humain', async () => {
    serveBoth();
    render(<ProcessMap project={project} {...host} initialFocus={step('Revue adverse')} />);
    await within(await screen.findByRole('complementary', { name: "Détail de l'étape" })).findByRole('button', { name: 'ezk-reviewer' });
    expect(within(panel()).getByText('development/acceptance-criteria-before-merge').closest('button')).toBeNull();
    expect(within(panel()).getAllByRole('button')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'étape suivante →' }));
    expect(within(panel()).getByText('le PO (humain)').closest('button')).toBeNull();
    expect(within(panel()).queryAllByRole('button')).toHaveLength(0);

    for (let i = 0; i < 6; i += 1) fireEvent.click(screen.getByRole('button', { name: '← étape précédente' }));
    expect(within(panel()).getByRole('heading', { name: 'Archi' })).toBeTruthy();
    expect(within(panel()).getByText('ezk-architect').closest('button')).toBeNull();
  });

  it('sans la loi lue, aucun lien : les noms restent du texte, jamais un lien mort', async () => {
    serveBoth({ state: 'unavailable', reason: 'ezk introuvable' });
    render(<ProcessMap project={project} {...host} initialFocus={step('Revue adverse')} />);
    const aside = await screen.findByRole('complementary', { name: "Détail de l'étape" });
    expect(within(aside).getByText('ezk-reviewer')).toBeTruthy();
    expect(within(aside).queryAllByRole('button')).toHaveLength(0);
  });

  it('s’ouvre sur le zoom reçu et prévient l’hôte à chaque changement de zoom', async () => {
    serveBoth();
    const onFocusChange = vi.fn();
    render(<ProcessMap project={project} {...host} initialFocus={step('Revue adverse')} onFocusChange={onFocusChange} />);
    await screen.findByRole('complementary', { name: "Détail de l'étape" });
    expect(crumbs()).toEqual(['Process', 'Le sprint', 'Revue adverse']);
    fireEvent.click(screen.getByRole('button', { name: 'Le sprint' }));
    expect(onFocusChange).toHaveBeenLastCalledWith('ezk-sprint');
    fireEvent.click(screen.getByRole('button', { name: 'Process' }));
    expect(onFocusChange).toHaveBeenLastCalledWith(null);
  });
});
