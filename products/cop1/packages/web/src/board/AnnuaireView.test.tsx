/**
 * La page Annuaire de la méthode (fiche 20261128093846629) : six onglets, ce que la méthode publie,
 * « non publié » pour le reste. Chaque critère d'acceptation de la fiche a son test.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnnuaireView } from './AnnuaireView.js';
import type { HelpCommand, HelpData } from './annuaireModel.js';
import type { GlossaireData, GlossaireTerm } from './glossaireModel.js';
import type { LawData, LawRule } from './lawModel.js';
import type { ObjetRef } from './objetModel.js';
import type { ProcessEtape, ProcessShow } from './processShow.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = BOARD_DATA.vectorz as BoardProject;

const rule = (id: string, portee: LawRule['portee'], over: Partial<LawRule> = {}): LawRule => ({
  id,
  titre: id,
  niveau: 'SHOULD',
  categorie: id.split('/')[0] ?? '',
  fichier: `r/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee,
  ...over,
});
const regles: LawRule[] = [
  rule('clean-code/no-dead-code', 'partout', { niveau: 'MUST', titre: 'Pas de code mort', bundles: ['base'], verifieePar: ['agent:ezk-reviewer'] }),
  rule('testing/philosophy', 'demarrage', { titre: 'Testing Philosophy', bundles: ['dod'], appliqueePar: ['agent:ezk-dev', 'skill:ezk-sprint'] }),
  rule('docs/rangee', 'rangee', { titre: 'Une règle rangée', bundles: ['docs'] }),
  rule('docs/orpheline', 'orpheline', { titre: 'Une règle orpheline' }),
];
const law: LawData = {
  comptes: { total: 4, partout: 1, projet: 0, demarrage: 1, citee: 0, rangee: 1, orpheline: 1 },
  regles,
  objets: [
    { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: true, regles: ['testing/philosophy', 'clean-code/no-dead-code'] },
    { id: 'skill:ezk-bug', type: 'skill', litSesRegles: false, regles: [] },
    { id: 'agent:ezk-dev', type: 'agent', litSesRegles: true, regles: ['testing/philosophy'] },
    { id: 'agent:ezk-chef', type: 'agent', litSesRegles: false, regles: [] },
    { id: 'profile:cop1-target', type: 'profile', litSesRegles: false, regles: ['clean-code/no-dead-code', 'docs/rangee'] },
    { id: 'profile:base', type: 'profile', litSesRegles: false, regles: [] },
  ],
};

const cmd = (domaine: string, verbe: string | null, over: Partial<HelpCommand> = {}): HelpCommand => ({
  domaine,
  verbe,
  enClair: `Résumé de ${domaine} ${verbe ?? ''}`.trim(),
  script: `bin/${domaine}.ts`,
  ecritLeProjet: false,
  deprecie: null,
  ...over,
});
const help: HelpData = {
  skills: [
    { id: 'ezk-sprint', description: 'Chef d’atelier d’un sprint.' },
    { id: 'ezk-bug', description: 'Cadre un bug en fiche.' },
    { id: 'ezk-chef', description: 'Hub des recettes.' },
  ],
  agents: [
    { id: 'ezk-dev', description: 'Implémente le cœur en TDD.' },
    { id: 'ezk-chef', description: 'Gardien des recettes.' },
  ],
  commandes: [
    cmd('law', 'show', { enClair: 'Qui applique chaque règle.', script: 'bin/law-show.ts', ecritLeProjet: true }),
    cmd('law', 'status'),
    cmd('backlog', 'regen', { ecritLeProjet: true }),
    cmd('pr', null, { deprecie: 'forge integrate' }),
  ],
};

const terme = (nom: string, over: Partial<GlossaireTerm> = {}): GlossaireTerm => ({
  terme: nom,
  enClair: `Définition publiée de ${nom}.`,
  ouIlJoue: 'écran Sprint',
  verdict: 'garder',
  scrum: '',
  conseil: '',
  renvois: [],
  ...over,
});
const glossaire: GlossaireData = {
  termes: [
    terme('Sprint', { scrum: 'Sprint', renvois: ['Lot', 'Absent'] }),
    terme('Lot', { enClair: "L'ensemble des fiches d'un sprint.", scrum: 'Sprint Backlog', renvois: ['Sprint'] }),
    terme('Gate', { enClair: 'Un point de contrôle bloquant.', verdict: 'traduire', conseil: 'dire « point de contrôle » face au PO.' }),
    terme('Moniteur', { enClair: "Ancien nom de l'écran.", verdict: 'supprimer', conseil: 'mot retiré : dire « mission control »' }),
  ],
};

interface Served {
  help?: unknown;
  law?: unknown;
  glossaire?: unknown;
  /** La réponse de `/api/law-object/…` selon l'adresse demandée (le contenu d'un profil) ; par défaut, une méthode plus ancienne. */
  objet?: (url: string) => unknown;
  /** La réponse de `/api/process/…` ; par défaut, le process de la méthode est indisponible. */
  process?: unknown;
}
const etape = (id: string, num: number, titre: string, over: Partial<ProcessEtape> = {}): ProcessEtape => ({
  id, num, titre, enClair: '', joueePar: [], agents: [], commandes: [], regles: [], reglages: [], ...over,
});
const processShow: ProcessShow = {
  schema_version: 1,
  skills: [
    { id: 'ezk-sprint', nom: 'ezk-sprint', enClair: '', outil: false, etapes: [etape('code', 4, 'Code', { agents: ['ezk-dev'] })] },
    { id: 'ezk-retro', nom: 'ezk-retro', enClair: '', outil: false, etapes: [etape('round-robin', 2, 'Round-robin', { agents: ['ezk-dev', 'ezk-qa'] })] },
  ],
  liens: [],
  boucles: [],
};
const METHODE_ANCIENNE = { state: 'unavailable', reason: 'law show : objet inconnu' };
function serve({ help: h = { state: 'ok', help }, law: l = { state: 'ok', law }, glossaire: g = { state: 'ok', glossaire }, objet = () => METHODE_ANCIENNE, process: pr = { state: 'unavailable', reason: 'process show : introuvable' } }: Served = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    const body = url.startsWith('/api/help/') ? h : url.startsWith('/api/law/') ? l : url.startsWith('/api/glossaire/') ? g : url.startsWith('/api/law-object/') ? objet(url) : url.startsWith('/api/process/') ? pr : {};
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const renderAnnuaire = async (served: Served = {}, props: { onOpenGraph?: () => void; onOpenCatalogue?: () => void; onOpenLaw?: () => void; onOpenObjet?: (ref: ObjetRef) => void } = {}) => {
  const fetchMock = serve(served);
  render(<AnnuaireView project={project} onOpenGraph={props.onOpenGraph ?? (() => {})} onOpenCatalogue={props.onOpenCatalogue ?? (() => {})} onOpenLaw={props.onOpenLaw ?? (() => {})} onOpenObjet={props.onOpenObjet ?? (() => {})} />);
  await screen.findByRole('tab', { name: /^Compétences/ });
  return fetchMock;
};
const openTab = async (name: RegExp) => {
  await userEvent.click(screen.getByRole('tab', { name }));
};
const bodyRows = (table: HTMLElement): string[][] =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => [...r.querySelectorAll('td')].map((c) => (c.textContent ?? '').trim()));

describe('AnnuaireView — les six onglets', () => {
  it('lit l’aide et la loi du projet, titre « Annuaire de la méthode mega-city »', async () => {
    const fetchMock = await renderAnnuaire();
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(`/api/help/${project.name}`);
    expect(fetchMock).toHaveBeenCalledWith(`/api/law/${project.name}`);
  });

  it('six onglets avec leur compte quand la méthode le publie, Compétences ouvert par défaut', async () => {
    await renderAnnuaire();
    await screen.findByRole('tab', { name: 'Règles · 4' });
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Compétences · 3',
      'Agents · 2',
      'Règles · 4',
      'Profils · 2',
      'Commandes · 4',
      'Glossaire · 4',
    ]);
    expect(screen.getByRole('tab', { name: /^Compétences/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('table', { name: 'Compétences' })).toBeTruthy();
  });
});

describe('AnnuaireView — Compétences', () => {
  it('les colonnes de la maquette, avec « aussi un agent » et les règles lues au démarrage', async () => {
    await renderAnnuaire();
    const table = await screen.findByRole('table', { name: 'Compétences' });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Compétence (dans Claude Code : /commande)',
      "Ce qu'elle fait",
      'Lit ses règles au démarrage',
      'Règles appliquées',
    ]);
    expect(bodyRows(table)).toEqual([
      ['/ezk-sprint', 'Chef d’atelier d’un sprint.', 'oui', '2'],
      ['/ezk-bug', 'Cadre un bug en fiche.', 'non', '—'],
      ['/ezk-chef aussi un agent', 'Hub des recettes.', 'non publié', 'non publié'],
    ]);
  });

  it('la recherche réduit la liste', async () => {
    await renderAnnuaire();
    await userEvent.type(screen.getByLabelText('Rechercher une compétence'), 'bug');
    expect(bodyRows(screen.getByRole('table', { name: 'Compétences' }))).toHaveLength(1);
    expect(screen.getByText('1 affichées sur 3')).toBeTruthy();
  });

  it('sans la loi, les colonnes de règles disent « non publié », jamais 0', async () => {
    await renderAnnuaire({ law: { state: 'unavailable', reason: 'ezk introuvable' } });
    const rows = bodyRows(screen.getByRole('table', { name: 'Compétences' }));
    expect(rows.every((r) => r[2] === 'non publié' && r[3] === 'non publié')).toBe(true);
    expect(screen.getByRole('tab', { name: 'Compétences · 3' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Règles' })).toBeTruthy();
  });
});

describe('AnnuaireView — Agents', () => {
  it('Convoqué par : les étapes du process qui citent l’agent ; un agent non cité le dit, sans « non publié »', async () => {
    await renderAnnuaire({ process: { state: 'ok', process: processShow } });
    await openTab(/^Agents/);
    const table = screen.getByRole('table', { name: 'Agents' });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Agent', 'Rôle', 'Lit ses règles', 'Convoqué par']);
    await vi.waitFor(() =>
      expect(bodyRows(table)).toEqual([
        ['ezk-dev', 'Implémente le cœur en TDD.', 'oui · 1 règle', 'ezk-sprint · 4 · Code ; ezk-retro · 2 · Round-robin'],
        ['ezk-chef aussi un skill', 'Gardien des recettes.', 'non', 'non cité dans le process'],
      ]),
    );
    expect(table.textContent).not.toContain('non publié');
  });

  it('Convoqué par : process indisponible, la raison ; jamais « non cité » à tort', async () => {
    await renderAnnuaire();
    await openTab(/^Agents/);
    const table = screen.getByRole('table', { name: 'Agents' });
    await vi.waitFor(() => expect(table.textContent).toContain('process indisponible : process show : introuvable'));
    expect(table.textContent).not.toContain('non cité');
  });

  it('Convoqué par : « lecture… » tant que le process n’est pas arrivé', async () => {
    const fetchMock = serve();
    const repondre = fetchMock.getMockImplementation() as (url: string) => Promise<Response>;
    fetchMock.mockImplementation((url: string) => (url.startsWith('/api/process/') ? new Promise<Response>(() => {}) : repondre(url)));
    render(<AnnuaireView project={project} onOpenGraph={() => {}} onOpenCatalogue={() => {}} onOpenLaw={() => {}} onOpenObjet={() => {}} />);
    await screen.findByRole('tab', { name: /^Compétences/ });
    await openTab(/^Agents/);
    expect(bodyRows(screen.getByRole('table', { name: 'Agents' }))[0]?.[3]).toBe('lecture…');
  });
});

describe('AnnuaireView — Règles', () => {
  const openRules = async (props: Parameters<typeof renderAnnuaire>[1] = {}) => {
    await renderAnnuaire({}, props);
    await screen.findByRole('tab', { name: 'Règles · 4' });
    await openTab(/^Règles/);
    return screen.getByRole('table', { name: 'Règles de la méthode' });
  };

  it('titre, comptes, colonnes et effet de chaque règle', async () => {
    const table = await openRules();
    expect(screen.getByRole('heading', { name: /Toutes les règles de la méthode/ })).toBeTruthy();
    const counts = screen.getByLabelText('Comptes des règles').textContent;
    expect(counts).toContain('4 au catalogue');
    expect(counts).toContain(`2 s'appliquent à ${project.name} → sa page Loi`);
    expect(counts).toContain("2 ne s'appliquent nulle part");
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Règle',
      'Niveau',
      'Catégorie',
      "Effet aujourd'hui",
      'Paquets',
      'Appliquée par',
      'Vérifiée par',
    ]);
    expect(bodyRows(table)).toEqual([
      ['Pas de code mort', 'MUST', 'clean-code', 'lue partout', 'base', '—', 'ezk-reviewer'],
      ['Testing Philosophy', 'SHOULD', 'testing', 'au démarrage', 'dod', '2', '—'],
      ['Une règle rangée', 'SHOULD', 'docs', 'sans effet', 'docs', '—', '—'],
      ['Une règle orpheline', 'SHOULD', 'docs', 'orpheline', '—', '—', '—'],
    ]);
  });

  it('le lien « sa page Loi » ouvre la page Loi du projet', async () => {
    const onOpenLaw = vi.fn();
    await openRules({ onOpenLaw });
    await userEvent.click(screen.getByRole('button', { name: /sa page Loi/ }));
    expect(onOpenLaw).toHaveBeenCalledTimes(1);
  });

  it('les filtres par effet portent les comptes publiés et réduisent la liste', async () => {
    const table = await openRules();
    expect(screen.getByRole('button', { name: 'lues partout · 1' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'sans effet · 1' }));
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle rangée']);
    await userEvent.click(screen.getByRole('button', { name: 'orphelines · 1' }));
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle orpheline']);
    await userEvent.click(screen.getByRole('button', { name: /^toutes/ }));
    expect(bodyRows(table)).toHaveLength(4);
  });

  it('les filtres par paquet, par catégorie et la recherche réduisent la liste', async () => {
    const table = await openRules();
    await userEvent.selectOptions(screen.getByLabelText('Paquet'), 'dod');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Testing Philosophy']);
    await userEvent.selectOptions(screen.getByLabelText('Paquet'), '');
    await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'docs');
    expect(bodyRows(table)).toHaveLength(2);
    await userEvent.type(screen.getByLabelText('Rechercher une règle'), 'orph');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['Une règle orpheline']);
  });

  it('« Afficher plus » charge les règles suivantes', async () => {
    const many: LawData = {
      ...law,
      comptes: { ...law.comptes, total: 45, demarrage: 42 },
      regles: Array.from({ length: 45 }, (_, i) => rule(`cat/r${i}`, 'demarrage')),
    };
    await renderAnnuaire({ law: { state: 'ok', law: many } });
    await screen.findByRole('tab', { name: 'Règles · 45' });
    await openTab(/^Règles/);
    const table = screen.getByRole('table', { name: 'Règles de la méthode' });
    expect(bodyRows(table)).toHaveLength(20);
    expect(screen.getByText('20 règles affichées sur 45')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(bodyRows(table)).toHaveLength(40);
  });
});

describe('AnnuaireView — Profils et Glossaire', () => {
  it('un profil publié montre son nombre de règles ; hôte et lien disent « non publié », la méthode plus ancienne dit pourquoi', async () => {
    await renderAnnuaire();
    await screen.findByRole('tab', { name: 'Profils · 2' });
    await openTab(/^Profils/);
    const table = screen.getByRole('table', { name: 'Profils' });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Profil',
      'Hôte cible',
      'Règles',
      'Paquets · agents · skills',
      'Lié à',
    ]);
    await vi.waitFor(() =>
      expect(bodyRows(table)).toEqual([
        ['cop1-target', 'non publié', '2', 'non publié · law show : objet inconnu', 'non publié'],
        ['base', 'non publié', '0', 'non publié · law show : objet inconnu', 'non publié'],
      ]),
    );
  });

  it('montre les paquets, agents et skills que la méthode publie pour chaque profil', async () => {
    const contenus: Record<string, unknown> = {
      'cop1-target': { genre: 'profile', id: 'cop1-target', extends: ['base'], bundles: ['base', 'ci-cd'], agents: ['ezk-dev'], skills: ['ezk-backlog'], regles: [] },
      base: { genre: 'profile', id: 'base', extends: [], bundles: ['base'], agents: [], skills: [], regles: [] },
    };
    const fetchMock = serve({ objet: (url) => ({ state: 'ok', objet: contenus[new URL(url, 'http://x').searchParams.get('id') ?? ''] }) });
    render(<AnnuaireView project={project} onOpenGraph={() => {}} onOpenCatalogue={() => {}} onOpenLaw={() => {}} onOpenObjet={() => {}} />);
    await screen.findByRole('tab', { name: 'Profils · 2' });
    await openTab(/^Profils/);
    const table = screen.getByRole('table', { name: 'Profils' });
    await vi.waitFor(() => expect(bodyRows(table).map((r) => r[3])).toEqual(['baseci-cdezk-devezk-backlog', 'base']));
    const demandes = fetchMock.mock.calls.map(([url]) => String(url)).filter((u) => u.startsWith('/api/law-object/'));
    expect(demandes.sort()).toEqual([
      `/api/law-object/${project.name}?genre=profile&id=base`,
      `/api/law-object/${project.name}?genre=profile&id=cop1-target`,
    ]);
  });

  it('un profil vide dit « — » ; une réponse mal formée dit « non publié » et pourquoi', async () => {
    serve({ objet: (url) => (url.endsWith('id=base') ? { state: 'ok', objet: { genre: 'profile', bundles: [], agents: [], skills: [] } } : { state: 'ok', objet: { bundles: 3 } }) });
    render(<AnnuaireView project={project} onOpenGraph={() => {}} onOpenCatalogue={() => {}} onOpenLaw={() => {}} onOpenObjet={() => {}} />);
    await screen.findByRole('tab', { name: 'Profils · 2' });
    await openTab(/^Profils/);
    const table = screen.getByRole('table', { name: 'Profils' });
    await vi.waitFor(() => expect(bodyRows(table).map((r) => r[3])).toEqual(['non publié · réponse incomplète de la méthode', '—']));
  });
});

describe('AnnuaireView — Glossaire (fiche 20261129144920465)', () => {
  const openGlossaire = async (served: Served = {}) => {
    const fetchMock = await renderAnnuaire(served);
    await openTab(/^Glossaire/);
    return fetchMock;
  };
  const liste = () => screen.getByRole('region', { name: 'Glossaire' }).querySelector('dl') as HTMLElement;
  const termesAffiches = () => [...screen.getByRole('region', { name: 'Glossaire' }).querySelectorAll('dt')].map((d) => d.textContent);

  it('lit /api/glossaire, liste chaque terme publié avec sa définition, et son titre porte leur nombre', async () => {
    const fetchMock = await openGlossaire();
    expect(fetchMock).toHaveBeenCalledWith(`/api/glossaire/${project.name}`);
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    expect(termesAffiches()).toEqual(['Sprint', 'Lot', 'Gate', 'Moniteur']);
    const lot = [...liste().querySelectorAll('dd')][1] as HTMLElement;
    expect(lot.textContent).toContain("L'ensemble des fiches d'un sprint.");
    expect(screen.getByText('4 termes')).toBeTruthy();
  });

  it('le compte du titre suit la liste reçue, pas un chiffre posé à la main', async () => {
    const quinze = { termes: Array.from({ length: 15 }, (_, i) => terme(`Mot${i}`)) };
    await openGlossaire({ glossaire: { state: 'ok', glossaire: quinze } });
    await screen.findByRole('tab', { name: 'Glossaire · 15' });
    expect(termesAffiches()).toHaveLength(15);
  });

  it('aucune définition n’est écrite dans l’écran : deux glossaires différents, deux listes sans rien en commun', async () => {
    await openGlossaire({ glossaire: { state: 'ok', glossaire: { termes: [terme('Zèbre', { enClair: 'rayé, publié par la méthode' })] } } });
    await screen.findByRole('tab', { name: 'Glossaire · 1' });
    expect(liste().textContent).toBe('Zèbrerayé, publié par la méthode');
    cleanup();
    await openGlossaire({ glossaire: { state: 'ok', glossaire: { termes: [terme('Yack', { enClair: 'laineux, autre définition' })] } } });
    await screen.findByRole('tab', { name: 'Glossaire · 1' });
    expect(liste().textContent).toBe('Yacklaineux, autre définition');
  });

  it('la recherche réduit la liste sur le terme et la définition ; « N affichés sur M » suit', async () => {
    await openGlossaire();
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    const search = screen.getByLabelText('Rechercher un terme');
    await userEvent.type(search, 'sprint');
    expect(termesAffiches()).toEqual(['Sprint', 'Lot']);
    expect(screen.getByText('2 affichés sur 4')).toBeTruthy();
    await userEvent.clear(search);
    await userEvent.type(search, 'controle');
    expect(termesAffiches()).toEqual(['Gate']);
    expect(screen.getByText('1 affiché sur 4')).toBeTruthy();
    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(termesAffiches()).toEqual([]);
    expect(screen.getByText('0 affiché sur 4')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Aucun terme');
    expect(screen.getByRole('tab', { name: 'Glossaire · 4' })).toBeTruthy();
  });

  it('un verdict autre que « garder » porte une pastille et son conseil ; « garder » n’en porte pas', async () => {
    await openGlossaire();
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    const dds = [...liste().querySelectorAll('dd')] as HTMLElement[];
    expect(dds[0]?.querySelector('.gl-verdict')).toBeNull();
    expect(dds[2]?.querySelector('.gl-verdict')?.textContent).toBe('à dire autrement');
    expect(dds[2]?.textContent).toContain('dire « point de contrôle » face au PO.');
    expect(dds[3]?.querySelector('.gl-verdict')?.textContent).toBe('à éviter');
    expect(dds[3]?.textContent).toContain('mot retiré : dire « mission control »');
  });

  it('le mot Scrum s’affiche quand il existe, et seulement alors', async () => {
    await openGlossaire();
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    const dds = [...liste().querySelectorAll('dd')] as HTMLElement[];
    expect(dds[1]?.querySelector('.gl-scrum')?.textContent).toBe('Scrum : Sprint Backlog');
    expect(dds[2]?.querySelector('.gl-scrum')).toBeNull();
  });

  it('« Renvois » : un lien fait défiler jusqu’au terme cité ; un renvoi absent de la liste reste du texte', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    await openGlossaire();
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    const sprint = [...liste().querySelectorAll('dd')][0] as HTMLElement;
    expect(within(sprint).queryByRole('button', { name: 'Absent' })).toBeNull();
    expect(sprint.textContent).toContain('Absent');
    await userEvent.click(within(sprint).getByRole('button', { name: 'Lot' }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(liste().querySelectorAll('dt')[1]);
  });

  it('un renvoi vers un terme écarté par la recherche n’est plus un lien', async () => {
    await openGlossaire();
    await screen.findByRole('tab', { name: 'Glossaire · 4' });
    await userEvent.type(screen.getByLabelText('Rechercher un terme'), 'Définition publiée de Sprint');
    const sprint = [...liste().querySelectorAll('dd')][0] as HTMLElement;
    expect(within(sprint).queryByRole('button', { name: 'Lot' })).toBeNull();
    expect(sprint.textContent).toContain('Lot');
  });

  it('méthode plus ancienne ou commande en échec : « non publié » avec la raison, jamais une liste vide', async () => {
    await openGlossaire({ glossaire: { state: 'unavailable', reason: 'ezk glossaire show --json : domaine inconnu' } });
    const statut = await screen.findByRole('status');
    expect(statut.textContent).toBe('Glossaire : non publié (ezk glossaire show --json : domaine inconnu)');
    expect(screen.getByRole('tab', { name: 'Glossaire' })).toBeTruthy();
  });

  it('un glossaire publié sans aucun terme dit « non publié » et pourquoi (jamais une liste vide)', async () => {
    await openGlossaire({ glossaire: { state: 'ok', glossaire: { termes: [] } } });
    const statut = await screen.findByRole('status');
    expect(statut.textContent).toBe('Glossaire : non publié (glossaire vide ou incomplet)');
    expect(screen.getByRole('tab', { name: 'Glossaire' })).toBeTruthy();
  });

  it('un contrat mal formé (verdict inconnu) dit « non publié » plutôt que de deviner', async () => {
    await openGlossaire({ glossaire: { state: 'ok', glossaire: { termes: [terme('Sprint', { verdict: 'jeter' as unknown as 'garder' })] } } });
    const statut = await screen.findByRole('status');
    expect(statut.textContent).toBe('Glossaire : non publié (glossaire vide ou incomplet)');
  });
});

describe('AnnuaireView — Commandes', () => {
  const openCommands = async () => {
    await renderAnnuaire();
    await screen.findByRole('tab', { name: 'Commandes · 4' });
    await openTab(/^Commandes/);
    return screen.getByRole('table', { name: 'Commandes de la méthode' });
  };

  it('colonnes de la maquette, filtre par domaine et recherche', async () => {
    const table = await openCommands();
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Commande', "Ce qu'elle fait", 'Écrit le projet', 'Script']);
    expect(bodyRows(table)[0]).toEqual(['law show', 'Qui applique chaque règle.', 'oui', 'bin/law-show.ts']);
    expect(bodyRows(table).map((r) => r[0])).toEqual(['law show', 'law status', 'backlog regen', 'pr']);
    await userEvent.selectOptions(screen.getByLabelText('Domaine'), 'law');
    expect(bodyRows(table)).toHaveLength(2);
    await userEvent.type(screen.getByLabelText('Rechercher une commande'), 'status');
    expect(bodyRows(table).map((r) => r[0])).toEqual(['law status']);
  });

  it('un clic ouvre le détail : domaine et verbe, ce qu’elle fait, script, écrit le projet ; Échap ferme', async () => {
    await openCommands();
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir law show' }));
    const dialog = screen.getByRole('dialog', { name: 'ezk law show' });
    const text = dialog.textContent ?? '';
    expect(text).toContain('law · show');
    expect(text).toContain('Qui applique chaque règle.');
    expect(text).toContain('bin/law-show.ts');
    expect(text).toMatch(/Écrit le projet\s*oui/);
    expect(text).toMatch(/Citée par\s*non publié/);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('un clic n’importe où sur la ligne ouvre le détail (fiche 20261128124923433)', async () => {
    await openCommands();
    await userEvent.click(screen.getByText('Qui applique chaque règle.'));
    expect(screen.getByRole('dialog', { name: 'ezk law show' })).toBeTruthy();
  });

  it('une commande qui est un ancien nom dit son nouveau nom', async () => {
    await openCommands();
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir pr' }));
    const dialog = screen.getByRole('dialog', { name: 'ezk pr' });
    expect(dialog.textContent).toContain('forge integrate');
    await userEvent.click(within(dialog).getByRole('button', { name: /Fermer/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('« Afficher plus » charge les commandes suivantes', async () => {
    const many: HelpData = { ...help, commandes: Array.from({ length: 20 }, (_, i) => cmd('d', `v${i}`)) };
    await renderAnnuaire({ help: { state: 'ok', help: many } });
    await screen.findByRole('tab', { name: 'Commandes · 20' });
    await openTab(/^Commandes/);
    const table = screen.getByRole('table', { name: 'Commandes de la méthode' });
    expect(bodyRows(table)).toHaveLength(15);
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(bodyRows(table)).toHaveLength(20);
  });
});

describe('AnnuaireView — santé de la méthode', () => {
  it('la pastille compte les avertissements et ouvre leur liste', async () => {
    await renderAnnuaire();
    const pill = await screen.findByRole('button', { name: '1 avertissement' });
    await userEvent.click(pill);
    const dialog = screen.getByRole('dialog', { name: 'Santé de la méthode' });
    expect(dialog.textContent).toContain('2 règles sur 4 sans effet : 1 rangée dans un paquet que rien ne lit, 1 orpheline');
    expect(dialog.textContent).toMatch(/ezk graph check\) : non publié/);
  });

  it('un clic sur l’avertissement mène à l’onglet Règles', async () => {
    await renderAnnuaire();
    await userEvent.click(await screen.findByRole('button', { name: '1 avertissement' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /sans effet/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('tab', { name: /^Règles/ }).getAttribute('aria-selected')).toBe('true');
  });

  it('sans avertissement, pas de pastille', async () => {
    const clean: LawData = { ...law, comptes: { ...law.comptes, rangee: 0, orpheline: 0 } };
    await renderAnnuaire({ law: { state: 'ok', law: clean } });
    await screen.findByRole('tab', { name: 'Règles · 4' });
    expect(screen.queryByRole('button', { name: /avertissement/ })).toBeNull();
  });

  it('sans la loi, rien n’est inventé : pas de pastille', async () => {
    await renderAnnuaire({ law: { state: 'unavailable', reason: 'x' } });
    expect(screen.queryByRole('button', { name: /avertissement/ })).toBeNull();
  });
});

describe('AnnuaireView — chaque ligne ouvre sa page (fiches 20261128093846655 et 20261129160038195)', () => {
  it('une compétence, un agent et une règle ouvrent leur page', async () => {
    const onOpenObjet = vi.fn();
    await renderAnnuaire({}, { onOpenObjet });
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir /ezk-sprint' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'skill', id: 'ezk-sprint', label: '/ezk-sprint' });
    await openTab(/^Agents/);
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir ezk-dev' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'agent', id: 'ezk-dev', label: 'ezk-dev' });
    await screen.findByRole('tab', { name: 'Règles · 4' });
    await openTab(/^Règles/);
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir Pas de code mort' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'regle', id: 'clean-code/no-dead-code', label: 'Pas de code mort' });
  });
});

describe('AnnuaireView — la carte de la méthode et les données absentes', () => {
  it('le bouton « Catalogue des recettes » ouvre la page du catalogue', async () => {
    const onOpenCatalogue = vi.fn();
    await renderAnnuaire({}, { onOpenCatalogue });
    await userEvent.click(screen.getByRole('button', { name: 'Catalogue des recettes' }));
    expect(onOpenCatalogue).toHaveBeenCalledTimes(1);
  });

  it('le lien « Carte de la méthode » ouvre la carte zoomable', async () => {
    const onOpenGraph = vi.fn();
    await renderAnnuaire({}, { onOpenGraph });
    await userEvent.click(screen.getByRole('button', { name: 'Carte de la méthode' }));
    expect(onOpenGraph).toHaveBeenCalledTimes(1);
  });

  it('une aide non publiée : l’onglet le dit avec la raison, sans compte ni zéro', async () => {
    await renderAnnuaire({ help: { state: 'unavailable', reason: 'commande ezk introuvable' } });
    const status = await screen.findByText(/Compétences : non publié \(commande ezk introuvable\)/);
    expect(status).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Compétences' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Commandes' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Règles · 4' })).toBeTruthy();
  });
});

describe('AnnuaireView — le nom d’une ligne est du texte, la ligne est la seule cible (fiche 20261129160038195)', () => {
  it('compétences, agents, règles et commandes : ni lien ni bouton de titre dans la ligne', async () => {
    await renderAnnuaire();
    expectRowIsTheOnlyTarget(screen.getByRole('row', { name: 'Ouvrir /ezk-sprint' }), '/ezk-sprint');
    await openTab(/^Agents/);
    expectRowIsTheOnlyTarget(screen.getByRole('row', { name: 'Ouvrir ezk-dev' }), 'ezk-dev');
    await screen.findByRole('tab', { name: 'Règles · 4' });
    await openTab(/^Règles/);
    expectRowIsTheOnlyTarget(screen.getByRole('row', { name: 'Ouvrir Pas de code mort' }), 'Pas de code mort');
    await openTab(/^Commandes/);
    expectRowIsTheOnlyTarget(screen.getByRole('row', { name: 'Ouvrir law show' }), 'law show');
  });
});
