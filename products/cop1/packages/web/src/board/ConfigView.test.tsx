import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigView } from './ConfigView.js';
import type { DorData } from './onDemandModel.js';
import type { LawData, LawRule } from './lawModel.js';
import { ObjetView } from './ObjetView.js';
import { NO_PAGE_LINKS } from './testing/noPageLinks.js';
import { defaultToolConfig, effortLabel, projectFolder, tierLabel } from './configModel.js';
import { DOD_REF, DOR_REF, type ObjetRef } from './objetModel.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const regle = (id: string, niveau: string, bundles: string[]): LawRule => ({
  id,
  titre: id,
  niveau,
  categorie: id.split('/')[0] ?? '',
  fichier: `rules/${id}.md`,
  bundles,
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee: 'partout',
});

/** La loi relayée : cinq règles dans le paquet dod (4 MUST, 1 SHOULD) et une hors paquet. */
const LOI: LawData = {
  comptes: { total: 6, partout: 6, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 0 },
  regles: [
    regle('a/un', 'MUST', ['dod']),
    regle('a/deux', 'MUST', ['dod', 'base']),
    regle('b/trois', 'MUST', ['dod']),
    regle('b/quatre', 'MUST', ['dod']),
    regle('c/cinq', 'SHOULD', ['dod']),
    regle('d/hors', 'MUST', ['base']),
  ],
  objets: [],
};

const DOR_SOCLE: DorData = {
  socle: [{ id: 'titre', critere: 'un titre', doitContenir: 'un titre', condition: null, verifiePar: ['script'] }],
  fichier: null,
  emplacement: '.vectorz/dor.yml',
  ajouts: [],
  seuilDeLot: null,
};
const DOR_AJOUTS: DorData = {
  ...DOR_SOCLE,
  fichier: '.vectorz/dor.yml',
  ajouts: [
    { id: 'a', section: 'Risques', question: 'Quels risques ?', items: [] },
    { id: 'b', section: 'Mesure', question: 'Comment mesurer ?', items: [] },
  ],
};

type Reponse = { state: 'ok'; [champ: string]: unknown } | { state: 'error'; reason: string };

/** Le serveur local de la page : la loi (`/api/law`) et la « prête » (`/api/dor`) ; l'aide reste non publiée. */
function serveur(law: Reponse = { state: 'ok', law: LOI }, dor: Reponse = { state: 'ok', dor: DOR_SOCLE }) {
  const fetchMock = vi.fn(async (url: string) => {
    const body = url.startsWith('/api/law/') ? law : url.startsWith('/api/dor/') ? dor : { state: 'error', reason: 'non servi' };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

type Config = NonNullable<BoardProject['config']>;

/** Un projet surveillé : sa config vient de la méthode (`ezk config show --json`, ADR-086). */
function liveProject(over: Partial<BoardProject> = {}): BoardProject {
  return {
    name: 'vectorz',
    desc: '',
    live: true,
    funnel: { idea: 0, ready: 0, wip: 0, unversioned: 0, parked: 0 },
    metrics: { done: 0, tokens: '', temps: '', perFiche: '', sprints: 0, runs: 0, retros: 0 },
    versions: { current: null, upcoming: [], past: [] },
    runs: {},
    config: {
      releaseGate: true,
      release: {
        passes: [
          { id: 'dod-mecanique', title: 'Definition of Done mécanique', source: 'defaut' },
          { id: 'chasse-aux-bugs', title: 'Chasse aux bugs adverse', source: 'defaut' },
          { id: 'tests', title: 'Tests du projet', source: 'defaut' },
        ],
        tests: 'pnpm --dir products/mega-city gate',
      },
      github: { pr: false, ci: false, codexReview: false },
      integration: 'local-squash',
      root: '/Users/moi/vectorz',
      file: '.vectorz/config.yml',
      groomingTechniques: { mode: 'menu' },
      adverseReview: 'run',
      niveaux: [
        { id: 'high', libelle: 'performant', model: 'claude-opus-4-8', effort: 'high', effortLibelle: 'élevé', source: 'defaut' },
        { id: 'middle', libelle: 'standard', model: 'sonnet', effort: 'medium', effortLibelle: 'moyen', source: 'defaut' },
        { id: 'low', libelle: 'économe', model: 'haiku', effort: 'low', effortLibelle: 'faible', source: 'projet' },
      ],
      agents: [
        { agent: 'ezk-architect', tier: 'high', model: 'claude-opus-4-8', effort: 'high', source: 'defaut' },
        { agent: 'ezk-reviewer', tier: 'high', model: 'claude-opus-4-8', effort: 'high', source: 'defaut' },
        { agent: 'ezk-dev', tier: 'middle', model: 'sonnet', effort: 'medium', source: 'defaut' },
        { agent: 'ezk-steward', tier: 'low', model: 'haiku', effort: 'low', source: 'agent' },
      ],
    },
    configState: { state: 'ok' },
    ...over,
  };
}

function withConfig(patch: Partial<Config>): BoardProject {
  const base = liveProject();
  return { ...base, config: { ...base.config!, ...patch } };
}

function renderProject(project: BoardProject, onOpenObjet: (ref: ObjetRef) => void = () => {}, onOpenPlugin: () => void = () => {}, onOpenProcess: () => void = () => {}) {
  return render(
    <ConfigView
      project={project}
      tool={defaultToolConfig()}
      roles={{}}
      onSetRole={() => {}}
      onGotoTool={() => {}}
      onOpenObjet={onOpenObjet}
      onOpenPlugin={onOpenPlugin}
      onOpenProcess={onOpenProcess}
    />,
  );
}

function card(title: RegExp): HTMLElement {
  const h = screen.getAllByRole('heading', { level: 3 }).find((el) => title.test(el.textContent ?? ''));
  if (!h) throw new Error(`pas de bloc ${title}`);
  return h.closest('section') as HTMLElement;
}

/** La ligne de réglage `lab`. */
function settingRow(lab: string): HTMLElement {
  return screen.getByText(lab, { selector: '.lab' }).closest('.srow') as HTMLElement;
}

/** Ce que dit la ligne de réglage `lab`, sans son geste « Modifier » (qui a ses propres tests). */
function val(lab: string): string {
  const value = settingRow(lab).querySelector('.val')!.cloneNode(true) as HTMLElement;
  value.querySelectorAll('.cmdhint').forEach((hint) => hint.remove());
  return value.textContent ?? '';
}

function tableRows(block: HTMLElement): (string | null)[][] {
  return Array.from(block.querySelectorAll('tbody tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((c) => c.textContent),
  );
}

describe('configModel — mots', () => {
  it('niveaux et efforts en français pour le projet d’exemple, une valeur inconnue telle quelle', () => {
    expect((['high', 'middle', 'low'] as const).map(tierLabel)).toEqual(['performant', 'standard', 'économe']);
    expect(['high', 'medium', 'low'].map(effortLabel)).toEqual(['élevé', 'moyen', 'faible']);
    expect(effortLabel('xhigh')).toBe('xhigh');
  });

  it('le dossier lu est celui du projet : un worktree est ramené à l’arbre principal', () => {
    expect(projectFolder('/Users/moi/vectorz')).toBe('/Users/moi/vectorz');
    expect(projectFolder('/Users/moi/vectorz/.claude/worktrees/agent-1')).toBe('/Users/moi/vectorz');
  });
});

describe('ConfigView — quatre blocs (fiche 20261126170000110)', () => {
  it('Projet, Process, Niveaux, Plugins apparaissent dans cet ordre', () => {
    renderProject(liveProject());
    const first = screen.getAllByRole('heading', { level: 3 }).map((h) => (h.textContent ?? '').split(' ')[0]);
    expect(first.slice(0, 4)).toEqual(['Projet', 'Process', 'Niveaux', 'Plugins']);
  });

  it('Projet : le fichier de réglages et le dossier du projet', () => {
    renderProject(liveProject());
    const projet = card(/^Projet/);
    expect(within(projet).getByText('.vectorz/config.yml')).toBeTruthy();
    expect(within(projet).getByText('/Users/moi/vectorz')).toBeTruthy();
  });

  it('Projet : un worktree n’est jamais montré comme dossier lu', () => {
    renderProject(withConfig({ root: '/Users/moi/vectorz/.claude/worktrees/agent-9' }));
    expect(screen.queryByText(/worktrees/)).toBeNull();
    expect(within(card(/^Projet/)).getByText('/Users/moi/vectorz')).toBeTruthy();
  });

  it('Projet : sans config.yml, la page dit que les défauts de la méthode s’appliquent', () => {
    renderProject(withConfig({ file: null }));
    expect(within(card(/^Projet/)).getByText('aucun fichier · défauts de la méthode')).toBeTruthy();
  });

  it('Process : les trois étapes et leurs réglages, dans l’ordre', () => {
    renderProject(liveProject());
    const labels = Array.from(card(/^Process/).querySelectorAll('.psub, .lab')).map((e) => e.textContent);
    expect(labels).toEqual([
      'Préparer les fiches', 'Grooming', 'DoR',
      'Construire un sprint', 'DoD', 'Revue adverse',
      'Livrer une version', 'Gate de release', 'Cohérence du lot', 'Chasse aux bugs', 'Tests', 'Autres contrôles',
    ]);
  });

  it('Process : les valeurs publiées sont dites, les autres « non publié »', async () => {
    serveur();
    renderProject(liveProject());
    expect(val('Grooming')).toBe('menu à chaque grooming');
    expect(val('Revue adverse')).toBe('oui');
    expect(val('Gate de release')).toBe('oui');
    await screen.findByText('5 règles · 4 MUST, 1 SHOULD');
  });

  it('Process : la gate dit ses contrôles, la commande de tests et ses autres contrôles (contrat v2)', () => {
    renderProject(liveProject());
    expect(val('Cohérence du lot')).toBe('oui · contrôle de la méthode');
    expect(val('Chasse aux bugs')).toBe("oui · feu vert d'une revue adverse");
    expect(val('Tests')).toBe('oui · pnpm --dir products/mega-city gate');
    expect(val('Autres contrôles')).toBe('aucun');
  });

  it('Process : les contrôles ajoutés par le projet sont nommés, un par ligne, avec leur origine', () => {
    renderProject(
      withConfig({
        release: {
          tests: null,
          passes: [
            { id: 'dod-mecanique', title: 'DoD', source: 'defaut' },
            { id: 'audit', title: 'Audit des dépendances', source: 'projet' },
            { id: 'licences', title: 'Licences', source: 'projet' },
          ],
        },
      }),
    );
    expect(val('Autres contrôles')).toBe('Audit des dépendances · ajouté par le projetLicences · ajouté par le projet');
    expect(val('Chasse aux bugs')).toBe('non');
    expect(val('Tests')).toBe('non · aucune commande de tests déclarée');
  });

  it('Process : une passe du socle redéclarée par le projet dit son origine', () => {
    renderProject(
      withConfig({
        release: { tests: null, passes: [{ id: 'dod-mecanique', title: 'DoD à moi', source: 'projet' }, { id: 'tests', title: 'Mes tests', source: 'projet' }] },
      }),
    );
    expect(val('Cohérence du lot')).toBe('oui · contrôle du projet');
    expect(val('Tests')).toBe('oui · contrôle du projet');
    expect(val('Autres contrôles')).toBe('aucun');
  });

  it('Process : sans gate publiée, les quatre lignes disent « non publié », jamais « non » ni « aucun »', () => {
    renderProject(withConfig({ release: undefined }));
    for (const lab of ['Cohérence du lot', 'Chasse aux bugs', 'Tests', 'Autres contrôles']) {
      expect(val(lab)).toBe('non publié');
    }
  });

  it('Process : les lignes DoD et DoR ouvrent leur page (fiche 20261128093846669)', async () => {
    serveur();
    const onOpenObjet = vi.fn();
    renderProject(liveProject(), onOpenObjet);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir DoD' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith(DOD_REF);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir DoR' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith(DOR_REF);
  });

  it('Process : revue adverse coupée et gate coupée se lisent « non »', () => {
    renderProject(withConfig({ adverseReview: 'skip', releaseGate: false }));
    expect(val('Revue adverse')).toBe('non');
    expect(val('Gate de release')).toBe('non');
  });

  it('Process : une revue adverse non publiée ne devient pas « oui »', () => {
    renderProject(withConfig({ adverseReview: undefined }));
    expect(val('Revue adverse')).toBe('non publié');
  });

  it('Process : le grooming dit sa sélection, tout, rien ou l’erreur de la méthode', () => {
    const grooming = (g: Config['groomingTechniques']) => {
      cleanup();
      renderProject(withConfig({ groomingTechniques: g }));
      return val('Grooming');
    };
    expect(grooming({ mode: 'all', ids: [] })).toBe('toutes les techniques');
    expect(grooming({ mode: 'none', ids: [] })).toBe('aucune technique');
    expect(grooming({ mode: 'selection', ids: ['pre-mortem', 'inversion'] })).toBe('pre-mortem · inversion');
    expect(grooming({ mode: 'error', error: 'clé « grooming » illisible' })).toBe('config invalide : clé « grooming » illisible');
    expect(grooming(undefined)).toBe('non publié');
  });

  it('Niveaux : les libellés, le modèle et l’effort sont ceux du contrat', () => {
    renderProject(liveProject());
    expect(tableRows(card(/^Niveaux/))).toEqual([
      ['performant', 'claude-opus-4-8', 'élevé', 'Modifieri'],
      ['standard', 'sonnet', 'moyen', 'Modifieri'],
      ['économe', 'haiku', 'faible', 'Modifieri'],
    ]);
  });

  it('Niveaux : un libellé écrit par la méthode s’affiche tel quel : l’écran n’a pas sa propre copie', () => {
    renderProject(
      withConfig({
        niveaux: [
          { id: 'high', libelle: 'costaud', model: 'm1', effort: 'high', effortLibelle: 'à fond', source: 'defaut' },
          { id: 'middle', libelle: 'courant', model: 'm2', effort: 'medium', effortLibelle: 'normal', source: 'defaut' },
          { id: 'low', libelle: 'léger', model: 'm3', effort: 'low', effortLibelle: 'doux', source: 'defaut' },
        ],
      }),
    );
    expect(tableRows(card(/^Niveaux/)).map((r) => r.slice(0, 3))).toEqual([
      ['costaud', 'm1', 'à fond'],
      ['courant', 'm2', 'normal'],
      ['léger', 'm3', 'doux'],
    ]);
  });

  it('Niveaux : un niveau mal réglé donne la raison de la méthode, jamais un modèle inventé', () => {
    renderProject(
      withConfig({
        niveaux: [
          { id: 'high', libelle: 'performant', error: 'Effort inconnu pour le niveau high : « turbo »' },
          { id: 'middle', libelle: 'standard', model: 'sonnet', effort: 'medium', effortLibelle: 'moyen', source: 'defaut' },
        ],
      }),
    );
    const n = card(/^Niveaux/);
    expect(tableRows(n)[0]).toEqual(['performant', 'non publié', 'non publié', 'Modifieri']);
    expect(within(n).getByTitle(/Effort inconnu pour le niveau high/)).toBeTruthy();
  });

  it('Niveaux : l’infobulle dit qui règle le niveau et quels agents le portent, un agent réglé à part dit son modèle', () => {
    renderProject(liveProject());
    const n = card(/^Niveaux/);
    expect(within(n).getByTitle(/Défaut de la méthode\. ezk-dev \(défaut de la méthode\)/)).toBeTruthy();
    expect(within(n).getByTitle(/Réglé par le projet\. ezk-steward \(réglé pour cet agent : haiku\)/)).toBeTruthy();
  });

  it('Niveaux : un agent mal configuré donne sa raison', () => {
    renderProject(
      withConfig({
        agents: [
          { agent: 'ezk-dev', tier: 'middle', model: 'sonnet', effort: 'medium', source: 'defaut' },
          { agent: 'ezk-qa', error: 'Tier inconnu pour ezk-qa : « enorme »' },
        ],
      }),
    );
    expect(within(card(/^Niveaux/)).getByText(/ezk-qa · config invalide : Tier inconnu pour ezk-qa/)).toBeTruthy();
  });

  it('Plugins : dit que GitHub est le seul plugin, sans inventer un plugin à installer', () => {
    renderProject(liveProject());
    const p = card(/^Plugins/);
    expect(within(p).getByText(/GitHub est le seul plugin de la méthode/)).toBeTruthy();
    expect(within(p).queryByText(/PLUGIN DISPONIBLE/)).toBeNull();
    expect(within(p).queryByRole('button', { name: /Installer/ })).toBeNull();
  });

  it('Plugins : GitHub dit activé ou coupé', () => {
    renderProject(liveProject());
    expect(within(card(/^Plugins/)).getByText('coupé')).toBeTruthy();
    cleanup();
    renderProject(withConfig({ github: { pr: true, ci: true, codexReview: true } }));
    expect(within(card(/^Plugins/)).getByText('activé')).toBeTruthy();
  });

  it('Plugins : un état intermédiaire est dit en mots, pas réduit à « activé »', () => {
    renderProject(withConfig({ github: { pr: true, ci: false, codexReview: false } }));
    const p = card(/^Plugins/);
    expect(within(p).getByText('partiel')).toBeTruthy();
    expect(within(p).getByText('PR on · CI off · revue Codex off')).toBeTruthy();
  });
});

describe('ConfigView — ce qui ne doit plus apparaître', () => {
  it('ni « bundle », ni commande ezk en texte, ni geste sans cible', () => {
    const { container } = renderProject(liveProject());
    expect(container.textContent).not.toMatch(/bundle/i);
    expect(container.textContent).not.toMatch(/ezk config/);
    expect(screen.queryByRole('button', { name: /Ajouter|Installer|Enregistrer/ })).toBeNull();
  });

  it('un seul « i » par ligne de réglage, à droite', () => {
    renderProject(liveProject());
    const rows = Array.from(card(/^Process/).querySelectorAll('.srow'));
    expect(rows.length).toBe(9);
    for (const r of rows) {
      expect(r.querySelectorAll('.ibtn').length).toBe(1);
      expect(r.lastElementChild!.querySelector('.ibtn')).toBeTruthy();
    }
  });
});

describe('ConfigView — la config pas encore là', () => {
  it('config en chargement : la page le dit, sans prétendre que le fichier manque', () => {
    renderProject(liveProject({ config: undefined, configState: { state: 'loading' } }));
    expect(screen.getByText('config en cours de chargement')).toBeTruthy();
  });

  it('config indisponible : la page donne la raison d’ezk', () => {
    renderProject(liveProject({ config: undefined, configState: { state: 'unavailable', reason: 'YAML malformé' } }));
    expect(screen.getByText('config indisponible : YAML malformé')).toBeTruthy();
  });

  it('ni config ni état (serveur plus ancien que la page) : la page dit de le relancer', () => {
    renderProject(liveProject({ config: undefined, configState: undefined }));
    expect(screen.getByText(/il tourne sur un code plus ancien que la page\. Relance-le/)).toBeTruthy();
  });
});

describe('ConfigView — gestes (fiche 20261128093846682)', () => {
  it('la ligne GitHub du bloc Plugins ouvre la page du plugin', async () => {
    const onOpenPlugin = vi.fn();
    renderProject(liveProject(), () => {}, onOpenPlugin);
    await userEvent.click(within(card(/^Plugins/)).getByRole('button', { name: 'Ouvrir GitHub' }));
    expect(onOpenPlugin).toHaveBeenCalledOnce();
  });

  it('la carte Process a son lien « Voir le process → » qui ouvre la vue Process', async () => {
    const onOpenProcess = vi.fn();
    renderProject(liveProject(), () => {}, () => {}, onOpenProcess);
    await userEvent.click(within(card(/^Process/)).getByRole('button', { name: 'Voir le process →' }));
    expect(onOpenProcess).toHaveBeenCalledOnce();
  });

  it('la ligne GitHub dit « 4 réglages » : le compte de la page du plugin, rien si non publié', () => {
    renderProject(liveProject());
    expect(val('GitHub')).toContain('4 réglages');
    cleanup();
    renderProject(withConfig({ github: undefined, integration: undefined }));
    expect(val('GitHub')).not.toContain('réglages');
  });

  it('chaque niveau porte un geste ; le clic montre la commande `modeles set` sans rien lancer', async () => {
    renderProject(liveProject());
    const rows = Array.from(card(/^Niveaux/).querySelectorAll('tbody tr'));
    expect(rows.map((r) => r.querySelector('button.btn')?.textContent)).toEqual(['Modifier', 'Modifier', 'Modifier']);
    await userEvent.click(rows[1]!.querySelector('button.btn') as HTMLElement);
    expect(rows[1]!.textContent).toContain('ezk config modeles set middle <modèle> <high|medium|low>');
  });

  it('un projet d’exemple n’a aucun geste de niveau : sa config ne vient pas de la méthode', () => {
    renderProject({ ...liveProject(), live: false, config: { releaseGate: true, root: '~/demo', roles: {} } });
    expect(card(/^Niveaux/).querySelector('button.btn')).toBeNull();
  });

  it('revue adverse, gate de release et grooming portent « Modifier » ; le clic montre la commande et ses valeurs', async () => {
    renderProject(liveProject());
    const attendu: Record<string, string> = {
      Grooming: 'ezk config grooming <all|none>',
      'Revue adverse': 'ezk config review adverse <run|skip>',
      'Gate de release': 'ezk config release gate <on|off>',
    };
    for (const [lab, command] of Object.entries(attendu)) {
      const row = settingRow(lab);
      const button = row.querySelector('button.btn') as HTMLElement;
      expect(button.textContent, lab).toBe('Modifier');
      expect(row.textContent, lab).not.toContain('ezk config');
      await userEvent.click(button);
      expect(row.querySelector('.cmdhint code')?.textContent, lab).toBe(command);
    }
  });

  it('plus aucune de ces lignes ne dit « aucune commande » ; leur « i » nomme la clé, et dit que skip et off affaiblissent', () => {
    const { container } = renderProject(liveProject());
    expect(container.textContent).not.toMatch(/aucune commande/i);
    const info = (lab: string): string => settingRow(lab).querySelector('.ibtn')?.getAttribute('title') ?? '';
    expect(info('Revue adverse')).toContain('review.adverse');
    expect(info('Revue adverse')).toMatch(/AFFAIBLIT.*PO/);
    expect(info('Gate de release')).toContain('release.gate');
    expect(info('Gate de release')).toMatch(/AFFAIBLIT.*PO/);
    expect(info('Grooming')).toContain('grooming.techniques');
  });

  it('une valeur que la méthode ne publie pas n’offre aucun geste : l’écran ne devine pas dans quel état la commande aboutirait', () => {
    renderProject(withConfig({ adverseReview: undefined, releaseGate: undefined, groomingTechniques: undefined }));
    for (const lab of ['Grooming', 'Revue adverse', 'Gate de release']) {
      expect(settingRow(lab).querySelector('button.btn'), lab).toBeNull();
      expect(val(lab), lab).toBe('non publié');
    }
  });

  it('Projet n’a aucun geste, et Process seulement les trois réglages que la méthode écrit : la DoR, la DoD, les passes, les tests restent en lecture', () => {
    renderProject(liveProject());
    expect(card(/^Projet/).querySelector('button.btn')).toBeNull();
    const avecGeste = Array.from(card(/^Process/).querySelectorAll('.srow'))
      .filter((r) => r.querySelector('button.btn'))
      .map((r) => r.querySelector('.lab')!.textContent);
    expect(avecGeste).toEqual(['Grooming', 'Revue adverse', 'Gate de release']);
  });
});

describe('ConfigView — projet d’exemple (assistant d’ajout, sans méthode)', () => {
  const sample: BoardProject = {
    ...liveProject(),
    live: false,
    configState: undefined,
    config: { releaseGate: true, root: '~/demo', roles: { 'ezk-architect': 'high' } },
  };

  it('les niveaux viennent du mapping de l’outil, en français', () => {
    renderProject(sample);
    expect(tableRows(card(/^Niveaux/))[0]).toEqual(['performant', 'Opus 4.8', 'élevé', 'i']);
  });

  it('les réglages que la méthode ne publie pas sont « non publié »', () => {
    renderProject(sample);
    expect(val('Revue adverse')).toBe('non publié');
    expect(val('Grooming')).toBe('non publié');
  });
});

describe('ConfigView — les lignes DoD et DoR disent ce que leur page dit (fiche 20261130170401032)', () => {
  it('la ligne DoD affiche le même compte que la page DoD, lu à la même source', async () => {
    serveur();
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoD')).toBe('oui · 5 règles · 4 MUST, 1 SHOULD'));
    const ligne = val('DoD').replace('oui · ', '');
    cleanup();
    render(<ObjetView project={liveProject()} objet={DOD_REF} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    expect(await screen.findByText(ligne)).toBeTruthy();
  });

  it('la ligne DoD change avec la loi : un seul SHOULD dans le paquet dit « 1 règle · 0 MUST, 1 SHOULD »', async () => {
    serveur({ state: 'ok', law: { ...LOI, regles: [regle('c/cinq', 'SHOULD', ['dod'])] } });
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoD')).toBe('oui · 1 règle · 0 MUST, 1 SHOULD'));
  });

  it('pendant la lecture, la ligne DoD dit « lecture… », jamais « non publié » ni un compte', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    renderProject(liveProject());
    expect(val('DoD')).toBe('oui · lecture…');
    expect(val('DoR')).toBe('oui · lecture…');
  });

  it('si la lecture de la loi échoue, la ligne DoD dit « non publié » et la raison', async () => {
    serveur({ state: 'error', reason: 'ezk law show a échoué' });
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoD')).toBe('oui · non publié · ezk law show a échoué'));
  });

  it('la ligne DoR dit « socle seul » quand le projet n’ajoute rien', async () => {
    serveur();
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoR')).toBe('oui · socle seul'));
  });

  it('la ligne DoR nomme le nombre d’ajouts du projet, et plus aucune phrase en dur', async () => {
    serveur(undefined, { state: 'ok', dor: DOR_AJOUTS });
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoR')).toBe('oui · socle + 2 ajouts'));
    expect(document.body.textContent).not.toContain('sans champ ajouté par le projet');
    expect(document.body.textContent).not.toContain('socle de la méthode');
  });

  it('un seul ajout s’écrit au singulier', async () => {
    serveur(undefined, { state: 'ok', dor: { ...DOR_AJOUTS, ajouts: DOR_AJOUTS.ajouts.slice(0, 1) } });
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoR')).toBe('oui · socle + 1 ajout'));
  });

  it('si la lecture de la « prête » échoue, la ligne DoR dit « non publié » et la raison', async () => {
    serveur(undefined, { state: 'error', reason: 'ezk dor show a échoué' });
    renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoR')).toBe('oui · non publié · ezk dor show a échoué'));
  });

  it('la page lit la loi et la « prête » une fois chacune à l’ouverture, pas à chaque rendu', async () => {
    const fetchMock = serveur();
    const view = renderProject(liveProject());
    await vi.waitFor(() => expect(val('DoD')).toBe('oui · 5 règles · 4 MUST, 1 SHOULD'));
    view.rerender(
      <ConfigView project={liveProject()} tool={defaultToolConfig()} roles={{}} onSetRole={() => {}} onGotoTool={() => {}} onOpenObjet={() => {}} onOpenPlugin={() => {}} onOpenProcess={() => {}} />,
    );
    const lectures = fetchMock.mock.calls.map(([url]) => url);
    expect(lectures.filter((u) => u.startsWith('/api/law/'))).toHaveLength(1);
    expect(lectures.filter((u) => u.startsWith('/api/dor/'))).toHaveLength(1);
  });
});
