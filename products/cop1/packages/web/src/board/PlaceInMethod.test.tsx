/**
 * Les blocs de graphe d'une compétence et d'un agent (fiche 20261129163317100) : ce que le graphe publié
 * porte, rien d'autre. Le jeu de données contient des liens « plausibles » que le graphe n'a PAS : ils ne
 * doivent apparaître nulle part.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HelpData } from './annuaireModel.js';
import type { GraphCheck, GraphEdge, GraphKind } from './graphCheck.js';
import type { LawData } from './lawModel.js';
import { ObjetView } from './ObjetView.js';
import { type ObjetRef, agentRef, skillRef } from './objetModel.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { NO_PAGE_LINKS } from './testing/noPageLinks.js';
import type { BoardProject } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = BOARD_DATA.vectorz as BoardProject;

const lien = (fromKind: GraphKind, from: string, verb: string, toKind: GraphKind, to: string): GraphEdge => ({ from, fromKind, link: verb, verb, to, toKind });

/** Le graphe publié : ezk-sprint a des liens des deux côtés ; ezk-chef est dans le graphe, sans aucun lien. */
const EDGES: GraphEdge[] = [
  lien('skill', 'ezk-sprint', 'convoque', 'agent', 'ezk-reviewer'),
  lien('skill', 'ezk-sprint', 'convoque', 'agent', 'ezk-dev'),
  lien('skill', 'ezk-sprint', 'compose', 'skill', 'ezk-backlog'),
  lien('skill', 'ezk-product-build', 'compose', 'skill', 'ezk-sprint'),
  lien('skill', 'ezk-sprint', 'applique', 'rule', 'testing/philosophy'),
  lien('skill', 'ezk-sprint', 'utilise', 'tool', 'scripts/sprint.sh'),
  lien('skill', 'ezk-sprint', 'utilise', 'command', 'ezk forge integrate'),
  lien('profile', 'daily', 'compose', 'skill', 'ezk-sprint'),
  lien('agent', 'ezk-reviewer', 'compose', 'skill', 'ezk-backlog'),
];

function graphe(edges: GraphEdge[] = EDGES): GraphCheck {
  const keys = new Set(edges.flatMap((e) => [`${e.fromKind}\t${e.from}`, `${e.toKind}\t${e.to}`]));
  keys.add('skill\tezk-chef');
  const nodes = [...keys].map((k) => {
    const [kind, id] = k.split('\t') as [GraphKind, string];
    return { kind, id };
  });
  return { nodes, edges, nodeCount: {} as GraphCheck['nodeCount'], edgeCount: edges.length };
}

const rule = (id: string, titre: string): LawData['regles'][number] => ({
  id,
  titre,
  niveau: 'MUST',
  categorie: id.split('/')[0] ?? '',
  fichier: `rules/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee: 'demarrage',
});

/** La loi dit AUSSI que ezk-sprint applique « no-dead-code » : le graphe, lui, ne le dit pas. */
const law: LawData = {
  lois: {},
  comptes: { total: 2, partout: 0, projet: 0, demarrage: 2, citee: 0, rangee: 0, orpheline: 0 },
  regles: [rule('testing/philosophy', 'Testing Philosophy'), rule('clean-code/no-dead-code', 'Pas de code mort')],
  objets: [
    { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: true, regles: ['testing/philosophy', 'clean-code/no-dead-code'] },
    { id: 'agent:ezk-reviewer', type: 'agent', litSesRegles: true, regles: [] },
  ],
};
const help: HelpData = {
  skills: [{ id: 'ezk-sprint', description: 'Chef d’atelier.' }, { id: 'ezk-chef', description: 'Hub.' }],
  agents: [{ id: 'ezk-reviewer', description: 'Relecteur.' }, { id: 'ezk-dev', description: 'Dev.' }, { id: 'ezk-chef', description: 'Gardien.' }],
  commandes: [],
};

type Served = { graph?: unknown };
async function ouvrir(objet: ObjetRef, { graph = { state: 'ok', graph: graphe() } }: Served = {}): Promise<(ref: ObjetRef) => void> {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.startsWith('/api/help/') ? { state: 'ok', help } : url.startsWith('/api/law/') ? { state: 'ok', law } : url.startsWith('/api/graph/') ? graph : {};
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
  const onOpen = vi.fn();
  render(<ObjetView project={project} objet={objet} onOpen={onOpen} {...NO_PAGE_LINKS} />);
  await screen.findByRole('heading', { level: 2 });
  await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return onOpen;
}
const card = (name: string): HTMLElement => screen.getByRole('region', { name });

describe('« Convoque · compose · lance » d’une compétence', () => {
  it('liste ce que le graphe publie : convoque, compose, composée par, utilise', async () => {
    await ouvrir(skillRef('ezk-sprint'));
    const c = card('Convoque · compose · lance');
    const ligne = (titre: string) => within(c).getByRole('heading', { level: 4, name: new RegExp(`^${titre}`) }).parentElement as HTMLElement;
    expect(within(ligne('Convoque')).getAllByRole('button').map((b) => b.textContent)).toEqual(['ezk-dev', 'ezk-reviewer']);
    expect(within(ligne('Compose')).getAllByRole('button').map((b) => b.textContent)).toEqual(['/ezk-backlog']);
    expect(within(ligne('Composée par')).getAllByRole('button').map((b) => b.textContent)).toEqual(['/ezk-product-build']);
    expect(ligne('Utilise').textContent).toContain('scripts/sprint.sh');
    expect(ligne('Utilise').textContent).toContain('ezk forge integrate');
  });

  it('un profil qui compose la compétence l’installe : « Installée par », pas « Composée par »', async () => {
    await ouvrir(skillRef('ezk-sprint'));
    const c = card('Convoque · compose · lance');
    const ligne = (titre: string) => within(c).getByRole('heading', { level: 4, name: new RegExp(`^${titre}`) }).parentElement as HTMLElement;
    expect(ligne('Composée par').textContent).not.toContain('daily');
    expect(ligne('Installée par').textContent).toContain('daily');
    // Dans le schéma : même arête du graphe (verbe « compose »), autre libellé affiché.
    const noeud = [...card('Sa place dans la méthode').querySelectorAll<HTMLElement>('.plnode')].find((n) => n.dataset.id === 'daily');
    expect(noeud?.dataset.verb).toBe('compose');
    expect(noeud?.querySelector('.plverb')?.textContent).toBe('installe');
    const compose = [...card('Sa place dans la méthode').querySelectorAll<HTMLElement>('.plnode')].find((n) => n.dataset.id === 'ezk-product-build');
    expect(compose?.querySelector('.plverb')?.textContent).toBe('compose');
  });

  it('un outil ou une commande n’a pas de page : du texte, pas un bouton', async () => {
    await ouvrir(skillRef('ezk-sprint'));
    const utilise = within(within(card('Convoque · compose · lance')).getByRole('heading', { level: 4, name: /^Utilise/ }).parentElement as HTMLElement);
    expect(utilise.queryAllByRole('button')).toHaveLength(0);
  });

  it('chaque pastille de compétence ou d’agent ouvre sa page', async () => {
    const onOpen = await ouvrir(skillRef('ezk-sprint'));
    await userEvent.click(within(card('Convoque · compose · lance')).getByRole('button', { name: 'ezk-reviewer' }));
    expect(onOpen).toHaveBeenCalledWith(agentRef('ezk-reviewer'));
    await userEvent.click(within(card('Convoque · compose · lance')).getByRole('button', { name: '/ezk-backlog' }));
    expect(onOpen).toHaveBeenCalledWith(skillRef('ezk-backlog'));
  });

  it('une liste trop longue est coupée et dit « N sur M »', async () => {
    const beaucoup = Array.from({ length: 11 }, (_, i) => lien('skill', 'ezk-sprint', 'compose', 'skill', `ezk-s${String(i).padStart(2, '0')}`));
    await ouvrir(skillRef('ezk-sprint'), { graph: { state: 'ok', graph: graphe(beaucoup) } });
    const ligne = within(card('Convoque · compose · lance')).getByRole('heading', { level: 4, name: /^Compose/ }).parentElement as HTMLElement;
    expect(ligne.textContent).toContain('6 sur 11');
    expect(within(ligne).getAllByRole('button')).toHaveLength(6);
  });
});

describe('« Sa place dans la méthode » d’une compétence', () => {
  const noeuds = (): { sens: string | undefined; verb: string | undefined; kind: string | undefined; id: string | undefined }[] =>
    [...card('Sa place dans la méthode').querySelectorAll<HTMLElement>('.plnode')].map((n) => ({ sens: n.dataset.sens, verb: n.dataset.verb, kind: n.dataset.kind, id: n.dataset.id }));

  it('ne dessine que les liens du graphe publié, ni plus ni moins', async () => {
    await ouvrir(skillRef('ezk-sprint'));
    const attendus = [
      ...EDGES.filter((e) => e.to === 'ezk-sprint' && e.toKind === 'skill').map((e) => ({ sens: 'entrant', verb: e.verb, kind: e.fromKind, id: e.from })),
      ...EDGES.filter((e) => e.from === 'ezk-sprint' && e.fromKind === 'skill').map((e) => ({ sens: 'sortant', verb: e.verb, kind: e.toKind, id: e.to })),
    ];
    const key = (n: { sens?: string; verb?: string; id?: string }) => `${n.sens} ${n.verb} ${n.id}`;
    expect(noeuds().map(key).sort()).toEqual(attendus.map(key).sort());
  });

  it('un lien plausible que le graphe ne porte pas n’est pas dessiné', async () => {
    await ouvrir(skillRef('ezk-sprint'));
    // La loi range « no-dead-code » parmi les règles de la compétence, le graphe ne l'y relie pas.
    expect(noeuds().some((n) => n.id === 'clean-code/no-dead-code')).toBe(false);
    expect(card('Sa place dans la méthode').textContent).not.toContain('Pas de code mort');
    // Une compétence qui est aussi un agent n'est pas pour autant convoquée.
    expect(noeuds().some((n) => n.id === 'ezk-chef')).toBe(false);
  });

  it('chaque nœud d’une famille qui a une page l’ouvre ; les autres sont du texte', async () => {
    const onOpen = await ouvrir(skillRef('ezk-sprint'));
    const schema = within(card('Sa place dans la méthode'));
    await userEvent.click(schema.getByRole('button', { name: /ezk-dev/ }));
    expect(onOpen).toHaveBeenCalledWith(agentRef('ezk-dev'));
    await userEvent.click(schema.getByRole('button', { name: /Testing Philosophy/ }));
    expect(onOpen).toHaveBeenCalledWith({ kind: 'regle', id: 'testing/philosophy', label: 'Testing Philosophy' });
    const outil = [...card('Sa place dans la méthode').querySelectorAll<HTMLElement>('.plnode')].find((n) => n.dataset.id === 'scripts/sprint.sh');
    expect(outil?.tagName).toBe('SPAN');
  });

  it('borne chaque côté à 8 nœuds et dit « 8 sur N »', async () => {
    const beaucoup = Array.from({ length: 13 }, (_, i) => lien('skill', 'ezk-sprint', 'utilise', 'tool', `bin/outil-${String(i).padStart(2, '0')}.sh`));
    await ouvrir(skillRef('ezk-sprint'), { graph: { state: 'ok', graph: graphe(beaucoup) } });
    expect(noeuds()).toHaveLength(8);
    expect(card('Sa place dans la méthode').textContent).toContain('à droite : 8 sur 13 liens');
  });
});

describe('sans lien publié, chaque bloc dit « non publié » et pourquoi', () => {
  it('compétence présente dans le graphe, sans aucun lien', async () => {
    await ouvrir(skillRef('ezk-chef'));
    for (const titre of ['Convoque · compose · lance', 'Sa place dans la méthode']) {
      expect(card(titre).textContent).toContain('non publié');
      expect(card(titre).textContent).toContain('ne publie aucun lien');
    }
    expect(document.querySelector('.plschema')).toBeNull();
  });

  it('compétence absente du graphe', async () => {
    await ouvrir(skillRef('ezk-bug'));
    expect(card('Sa place dans la méthode').textContent).toContain('n\'est pas dans le graphe publié');
    expect(document.querySelector('.plschema')).toBeNull();
  });

  it('graphe indisponible : la raison du serveur local', async () => {
    await ouvrir(skillRef('ezk-sprint'), { graph: { state: 'unavailable', reason: 'ezk introuvable' } });
    expect(card('Convoque · compose · lance').textContent).toContain('ezk introuvable');
    expect(card('Sa place dans la méthode').textContent).toContain('ezk introuvable');
    expect(document.querySelector('.plschema')).toBeNull();
  });
});

describe('page d’un agent : « convoqué par »', () => {
  it('liste les compétences que le graphe dit convoquer l’agent, et celles qu’il compose', async () => {
    const onOpen = await ouvrir(agentRef('ezk-reviewer'));
    const c = card('Compétences · convoqué par');
    const ligne = (titre: string) => within(c).getByRole('heading', { level: 4, name: new RegExp(`^${titre}`) }).parentElement as HTMLElement;
    expect(within(ligne('Convoqué par')).getAllByRole('button').map((b) => b.textContent)).toEqual(['/ezk-sprint']);
    expect(within(ligne('Compétences')).getAllByRole('button').map((b) => b.textContent)).toEqual(['/ezk-backlog']);
    await userEvent.click(within(ligne('Convoqué par')).getByRole('button', { name: '/ezk-sprint' }));
    expect(onOpen).toHaveBeenCalledWith(skillRef('ezk-sprint'));
  });

  it('un agent sans compétence composée dit « — » ; un agent absent du graphe dit « non publié »', async () => {
    await ouvrir(agentRef('ezk-dev'));
    const compose = within(card('Compétences · convoqué par')).getByRole('heading', { level: 4, name: /^Compétences/ }).parentElement as HTMLElement;
    expect(compose.textContent).toContain('—');
    cleanup();
    await ouvrir(agentRef('ezk-chef'));
    expect(card('Compétences · convoqué par').textContent).toContain('non publié');
  });

  it('graphe indisponible : « non publié » et la raison', async () => {
    await ouvrir(agentRef('ezk-reviewer'), { graph: { state: 'unavailable', reason: 'ezk introuvable' } });
    expect(card('Compétences · convoqué par').textContent).toContain('ezk introuvable');
  });
});
