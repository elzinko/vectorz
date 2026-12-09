/**
 * Les pages d'une compétence, d'un agent et d'une règle (fiche 20261128093846655) : ce que la méthode
 * publie, « non publié » pour le reste, et des liens d'une page à l'autre.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HelpData } from './annuaireModel.js';
import type { LawData, LawRule } from './lawModel.js';
import { ObjetView } from './ObjetView.js';
import { DOD_REF, DOR_REF, type ObjetRef, agentRef, skillRef } from './objetModel.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import { NO_PAGE_LINKS } from './testing/noPageLinks.js';
import type { ProcessEtape, ProcessShow } from './processShow.js';
import type { BoardProject, FicheDetail, FicheStatus } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const baseProject = BOARD_DATA.vectorz as BoardProject;
const project: BoardProject = {
  ...baseProject,
  config: {
    ...(baseProject.config as NonNullable<BoardProject['config']>),
    agents: [
      { agent: 'ezk-reviewer', tier: 'high', model: 'claude-opus-4-8', effort: 'high', source: 'defaut' },
      { agent: 'ezk-dev', error: 'niveau inconnu' },
    ],
    niveaux: [
      { id: 'high', libelle: 'performant', model: 'claude-opus-4-8', effort: 'high', effortLibelle: 'élevé', source: 'defaut' },
    ],
  },
};

const rule = (id: string, over: Partial<LawRule> = {}): LawRule => ({
  id,
  titre: id,
  niveau: 'SHOULD',
  categorie: id.split('/')[0] ?? '',
  fichier: `rules/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee: 'demarrage',
  ...over,
});
const noDeadCode = rule('clean-code/no-dead-code', {
  niveau: 'MUST',
  titre: 'Pas de code mort',
  portee: 'partout',
  bundles: ['base', 'dod'],
  profils: ['base', 'cop1-target'],
  appliqueePar: ['skill:ezk-sprint', 'agent:ezk-reviewer', 'agent:ezk-reviewer'],
  verifieePar: ['ezk-reviewer'],
});
const philosophy = rule('testing/philosophy', { titre: 'Testing Philosophy', niveau: 'MUST', bundles: ['dod'], appliqueePar: ['agent:ezk-dev'] });
const orpheline = rule('docs/orpheline', { titre: 'Une règle orpheline', portee: 'orpheline' });

const law: LawData = {
  lois: {
    globale: { chemin: '~/.claude/rules/iamthelaw.md', installee: true },
    projet: { chemin: '.iamthelaw/ENTRY.md', installee: true },
  },
  comptes: { total: 3, partout: 1, projet: 0, demarrage: 1, citee: 0, rangee: 0, orpheline: 1 },
  regles: [noDeadCode, philosophy, orpheline],
  objets: [
    { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: true, regles: ['clean-code/no-dead-code', 'testing/philosophy'] },
    { id: 'skill:ezk-bug', type: 'skill', litSesRegles: false, regles: [] },
    { id: 'agent:ezk-reviewer', type: 'agent', litSesRegles: true, regles: ['clean-code/no-dead-code'] },
    { id: 'agent:ezk-dev', type: 'agent', litSesRegles: true, regles: ['testing/philosophy'] },
  ],
};
const help: HelpData = {
  skills: [
    { id: 'ezk-sprint', description: 'Chef d’atelier d’un sprint.' },
    { id: 'ezk-chef', description: 'Hub des recettes.' },
  ],
  agents: [
    { id: 'ezk-reviewer', description: 'Relecteur adverse.', fichier: 'agents/ezk-reviewer.md' },
    { id: 'ezk-dev', description: 'Implémente en TDD.' },
    { id: 'ezk-chef', description: 'Gardien des recettes.' },
  ],
  commandes: [],
};

interface Served {
  help?: unknown;
  law?: unknown;
  /** La réponse de `/api/law-object/…` (texte d'une règle) ; par défaut, une méthode qui ne le publie pas. */
  objet?: unknown;
  /** La réponse de `/api/process/…` ; par défaut, le process de la méthode est indisponible. */
  process?: unknown;
}
const PROCESS_ABSENT = { state: 'unavailable', reason: 'process show : introuvable' };
const etape = (id: string, num: number, titre: string, over: Partial<ProcessEtape> = {}): ProcessEtape => ({
  id, num, titre, enClair: '', joueePar: [], agents: [], commandes: [], regles: [], reglages: [], ...over,
});
const processShow: ProcessShow = {
  schema_version: 1,
  skills: [
    {
      id: 'ezk-backlog', nom: 'ezk-backlog', enClair: '', outil: false,
      etapes: [
        etape('capturer', 1, 'Capturer', { regles: ['documentation-guidelines/human-facing-lisibility'] }),
        etape('groomer', 2, 'Groomer', { agents: ['ezk-dev'] }),
      ],
    },
    { id: 'ezk-sprint', nom: 'ezk-sprint', enClair: '', outil: false, etapes: [etape('build', 1, 'Construire', { agents: ['ezk-dev'] })] },
    { id: 'ezk-archive', nom: 'ezk-archive', enClair: '', outil: true, etapes: [] },
  ],
  liens: [],
  boucles: [],
};
const METHODE_ANCIENNE = { state: 'unavailable', reason: 'law show : objet inconnu « regle:x »' };
function serve({ help: h = { state: 'ok', help }, law: l = { state: 'ok', law }, objet: o = METHODE_ANCIENNE, process: pr = PROCESS_ABSENT }: Served = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    const body = url.startsWith('/api/help/') ? h : url.startsWith('/api/law/') ? l : url.startsWith('/api/law-object/') ? o : url.startsWith('/api/process/') ? pr : {};
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
async function renderObjet(objet: ObjetRef, served: Served = {}): Promise<(ref: ObjetRef) => void> {
  serve(served);
  const onOpen = vi.fn();
  render(<ObjetView project={project} objet={objet} onOpen={onOpen} {...NO_PAGE_LINKS} />);
  await screen.findByRole('heading', { level: 2 });
  await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return onOpen;
}
const card = (name: string): HTMLElement => screen.getByRole('region', { name });

describe('page d’une règle', () => {
  const ouvrir = (served?: Served) => renderObjet({ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }, served);

  it('en-tête : niveau, titre, identifiant', async () => {
    await ouvrir();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Pas de code mort');
    expect(screen.getByText('MUST')).toBeTruthy();
    expect(screen.getByText('clean-code/no-dead-code')).toBeTruthy();
  });

  it('montre portée, paquets, profils et fichier tels que publiés', async () => {
    await ouvrir();
    const en = card('En-tête');
    expect(en.textContent).toContain('lue partout');
    expect(within(en).getByText('dod')).toBeTruthy();
    expect(within(en).getByText('base')).toBeTruthy();
    expect(en.textContent).toContain('base, cop1-target');
    expect(en.textContent).toContain('rules/clean-code/no-dead-code.md');
  });

  it('découpe le texte publié en sections titrées, demandé une fois pour cette règle', async () => {
    const texte = '- **En clair.** Un compte qui contredit sa liste ment.\n- **Symptôme fondateur** (rétro du 2026-09-21) : un `MAX_FACTS`.\n- **Mesure.** Zéro « pas compris ».';
    const fetchMock = serve({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte } } });
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    const texteCard = await screen.findByRole('region', { name: 'Le texte' });
    const titres = await within(texteCard).findAllByRole('heading', { level: 4 });
    expect(titres.map((t) => t.textContent)).toEqual(['En clair', 'Symptôme fondateur', 'Mesure']);
    expect(titres[0]?.nextElementSibling?.textContent).toBe('Un compte qui contredit sa liste ment.');
    expect(titres[1]?.nextElementSibling?.textContent).toBe('(rétro du 2026-09-21) : un MAX_FACTS.');
    expect(within(texteCard).queryAllByRole('listitem')).toEqual([]);
    const demandes = fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/law-object/'));
    expect(demandes.map(([url]) => url)).toEqual([`/api/law-object/${project.name}?genre=regle&id=clean-code%2Fno-dead-code`]);
  });

  it('le morceau sans repère prend le titre de la maquette, « Ce qu’elle impose »', async () => {
    const texte = '- Fix bugs with a test that captures them\n- Measure (removability): zero silent failures.\n\nOrigin: retro of 2026-10-03.';
    serve({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte } } });
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    const texteCard = await screen.findByRole('region', { name: 'Le texte' });
    const titres = await within(texteCard).findAllByRole('heading', { level: 4 });
    expect(titres.map((t) => t.textContent)).toEqual(['Ce qu’elle impose', 'Mesure', 'Origine']);
  });

  it('un second morceau sans repère ne répète pas le titre : il suit la section qui le précède', async () => {
    const texte = '- Fix bugs with a test that captures them\n\nOrigin: retro of 2026-10-03.\n\n- Keep unit tests fast';
    serve({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte } } });
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    const texteCard = await screen.findByRole('region', { name: 'Le texte' });
    const titres = await within(texteCard).findAllByRole('heading', { level: 4 });
    expect(titres.map((t) => t.textContent)).toEqual(['Ce qu’elle impose', 'Origine']);
    expect(within(texteCard).getByText('Keep unit tests fast')).toBeTruthy();
  });

  it('une règle qui ouvre par « En clair » ne reçoit pas « Ce qu’elle impose » sur un aparté plus bas', async () => {
    const texte = '- **En clair.** Un push emporte le travail des autres.\n- **Preuve mince.** Un seul incident.\n- **Mesure (removability).** 0 push sans nommer.';
    serve({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte } } });
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    const texteCard = await screen.findByRole('region', { name: 'Le texte' });
    const titres = await within(texteCard).findAllByRole('heading', { level: 4 });
    expect(titres.map((t) => t.textContent)).toEqual(['En clair', 'Mesure']);
    expect(within(texteCard).getByText('Preuve mince.')).toBeTruthy();
  });

  it('un texte sans repère s’affiche d’un seul bloc, comme avant', async () => {
    const texte = '- Fix bugs with a test that captures them\n- Keep unit tests fast';
    serve({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte } } });
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    const texteCard = await screen.findByRole('region', { name: 'Le texte' });
    const items = await within(texteCard).findAllByRole('listitem');
    expect(items.map((i) => i.textContent)).toEqual(['Fix bugs with a test that captures them', 'Keep unit tests fast']);
    expect(within(texteCard).queryAllByRole('heading', { level: 4 })).toEqual([]);
  });

  it('pendant la lecture du texte, la carte le dit', async () => {
    const fetchMock = serve();
    const answer = fetchMock.getMockImplementation() as (url: string) => Promise<Response>;
    fetchMock.mockImplementation((url: string) => (url.startsWith('/api/law-object/') ? new Promise<Response>(() => {}) : answer(url)));
    render(<ObjetView project={project} objet={{ kind: 'regle', id: noDeadCode.id, label: 'Pas de code mort' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    expect(await within(await screen.findByRole('region', { name: 'Le texte' })).findByText('lecture du texte…')).toBeTruthy();
  });

  it('méthode plus ancienne ou commande en échec : « non publié » et la raison, jamais une carte vide', async () => {
    await ouvrir();
    expect(card('Le texte').textContent).toBe('Le texte i' + 'non publié · law show : objet inconnu « regle:x »');
  });

  it('une réponse mal formée ou un texte vide : « non publié » et pourquoi', async () => {
    await ouvrir({ objet: { state: 'ok', objet: { genre: 'regle' } } });
    expect(card('Le texte').textContent).toContain('non publié · réponse incomplète de la méthode');
    cleanup();
    await ouvrir({ objet: { state: 'ok', objet: { genre: 'regle', id: noDeadCode.id, texte: '  ' } } });
    expect(card('Le texte').textContent).toContain('non publié · le texte de cette règle est vide');
  });

  it('un identifiant refusé par le serveur local (400) : la raison s’affiche', async () => {
    await ouvrir({ objet: { error: 'identifiant_refuse', message: 'Identifiant refusé : lettres, chiffres.' } });
    expect(card('Le texte').textContent).toContain('non publié · Identifiant refusé : lettres, chiffres.');
  });

  describe('« Où elle joue dans le process »', () => {
    const OU = 'Où elle joue dans le process';
    const citee = (id: string) => renderObjet({ kind: 'regle', id, label: id }, { law: { state: 'ok', law: { ...law, regles: [...law.regles, rule(id)] } }, ...{ process: { state: 'ok', process: processShow } } });

    it('règle citée : « skill · n · titre » de chaque étape qui la cite, sans « non publié »', async () => {
      await citee('documentation-guidelines/human-facing-lisibility');
      const c = card(OU);
      expect(c.textContent).toContain('ezk-backlog · 1 · Capturer');
      expect(c.textContent).not.toContain('Groomer');
      expect(c.textContent).not.toContain('non publié');
    });

    it('règle non citée : « aucune étape publiée », jamais « non publié »', async () => {
      await citee('docs/orpheline');
      expect(card(OU).textContent).toContain('cette règle n’est rattachée à aucune étape publiée');
      expect(card(OU).textContent).not.toContain('non publié');
    });

    it('lecture en cours : « lecture… » ; process indisponible : la raison', async () => {
      await renderObjet({ kind: 'regle', id: noDeadCode.id, label: 'x' });
      expect(card(OU).textContent).toContain('process indisponible : process show : introuvable');
      expect(card(OU).textContent).not.toContain('aucune étape publiée');
    });

    it('un seul lien : « Voir le process → » ouvre le Process', async () => {
      const onOpenProcess = vi.fn();
      serve({ law: { state: 'ok', law: { ...law, regles: [...law.regles, rule('documentation-guidelines/human-facing-lisibility')] } }, process: { state: 'ok', process: processShow } });
      render(<ObjetView project={project} objet={{ kind: 'regle', id: 'documentation-guidelines/human-facing-lisibility', label: 'x' }} onOpen={vi.fn()} {...NO_PAGE_LINKS} onOpenProcess={onOpenProcess} />);
      await screen.findByRole('region', { name: OU });
      await vi.waitFor(() => expect(screen.queryByText('lecture…')).toBeNull());
      await userEvent.click(within(card(OU)).getByRole('button', { name: 'Voir le process →' }));
      expect(onOpenProcess).toHaveBeenCalledOnce();
      const lignes = within(card(OU)).getAllByRole('listitem');
      expect(lignes).toHaveLength(1);
      expect(within(lignes[0]).queryAllByRole('button')).toHaveLength(0);
      expect(within(lignes[0]).queryAllByRole('link')).toHaveLength(0);
    });
  });

  describe('« Lois qui la portent » — les deux lois, avec leur chemin court', () => {
    const lignesDeLois = () => within(screen.getByRole('list', { name: 'Lois qui la portent' })).getAllByRole('listitem').map((li) => li.textContent);

    it('une règle lue partout : la loi globale la porte, la loi du projet dit « non publié »', async () => {
      await ouvrir();
      expect(lignesDeLois()).toEqual([
        'loi globale~/.claude/rules/iamthelaw.md · installée · la porte',
        'loi du projet.iamthelaw/ENTRY.md · installée · non publié',
      ]);
    });

    it('une règle lue au démarrage : aucune des deux lois ne la porte', async () => {
      await renderObjet({ kind: 'regle', id: philosophy.id, label: 'Testing Philosophy' });
      expect(lignesDeLois()).toEqual([
        'loi globale~/.claude/rules/iamthelaw.md · installée · ne la porte pas',
        'loi du projet.iamthelaw/ENTRY.md · installée · ne la porte pas',
      ]);
    });

    it('une règle propre au projet : la loi du projet la porte, la loi globale non', async () => {
      const propre = rule('projet/propre', { titre: 'Une règle du projet', portee: 'projet' });
      await renderObjet({ kind: 'regle', id: propre.id, label: 'Une règle du projet' }, { law: { state: 'ok', law: { ...law, regles: [...law.regles, propre] } } });
      expect(lignesDeLois()).toEqual([
        'loi globale~/.claude/rules/iamthelaw.md · installée · ne la porte pas',
        'loi du projet.iamthelaw/ENTRY.md · installée · la porte',
      ]);
    });

    it('une loi absente est dite « absente » ; aucun dossier personnel n’apparaît', async () => {
      const sansProjet = { ...law, lois: { ...law.lois, projet: { chemin: '.iamthelaw/ENTRY.md', installee: false } } };
      await ouvrir({ law: { state: 'ok', law: sansProjet } });
      expect(lignesDeLois()[1]).toBe('loi du projet.iamthelaw/ENTRY.md · absente · non publié');
      expect(card('En-tête').textContent).not.toContain('/Users/');
    });

    it('une méthode qui ne publie pas l’état des lois : chemins et état « non publié », la portée reste dite', async () => {
      const { lois: _lois, ...sansLois } = law;
      await ouvrir({ law: { state: 'ok', law: sansLois } });
      expect(lignesDeLois()).toEqual(['loi globalenon publié · non publié · la porte', 'loi du projetnon publié · non publié · non publié']);
    });
  });

  it('appliquée par : un lien vers chaque compétence et agent, sans doublon', async () => {
    const onOpen = await ouvrir();
    const applique = card('Appliquée par');
    expect(within(applique).getAllByRole('button').map((b) => b.textContent)).toEqual(['i', '/ezk-sprint', 'ezk-reviewer']);
    await userEvent.click(within(applique).getByRole('button', { name: '/ezk-sprint' }));
    expect(onOpen).toHaveBeenCalledWith(skillRef('ezk-sprint'));
  });

  it('vérifiée par : un lien vers l’agent', async () => {
    const onOpen = await ouvrir();
    await userEvent.click(within(card('Vérifiée par')).getByRole('button', { name: 'ezk-reviewer' }));
    expect(onOpen).toHaveBeenCalledWith(agentRef('ezk-reviewer'));
  });

  it('une règle que personne n’applique dit « — »', async () => {
    await renderObjet({ kind: 'regle', id: orpheline.id, label: 'Une règle orpheline' });
    expect(card('Appliquée par').textContent).toContain('—');
    expect(card('Vérifiée par').textContent).toContain('—');
  });

  it('sans la loi, la page dit « non publié » au lieu d’inventer', async () => {
    await ouvrir({ law: { state: 'unavailable', reason: 'ezk introuvable' } });
    expect(card('En-tête').textContent).toContain('non publié');
  });
});

describe('page d’un agent', () => {
  const ouvrir = (id = 'ezk-reviewer', served?: Served) => renderObjet(agentRef(id), served);

  it('en-tête : nom et puce « agent »', async () => {
    await ouvrir();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('ezk-reviewer');
    expect(screen.getByText('agent')).toBeTruthy();
  });

  it('carte d’identité : rôle, modèle et effort dans ce projet, règles lues, fichier', async () => {
    await ouvrir();
    const identite = card("Carte d'identité");
    expect(identite.textContent).toContain('Relecteur adverse.');
    expect(identite.textContent).toContain(`Sur ${project.name}claude-opus-4-8 · niveau performant · effort élevé`);
    expect(identite.textContent).toContain('oui · 1 règle');
    expect(identite.textContent).toContain('agents/ezk-reviewer.md');
  });

  it('une config d’agent invalide est dite, un agent absent de la config dit « non publié »', async () => {
    await ouvrir('ezk-dev');
    expect(card("Carte d'identité").textContent).toContain('config invalide : niveau inconnu');
    cleanup();
    await ouvrir('ezk-chef');
    expect(card("Carte d'identité").textContent).toContain(`Sur ${project.name}non publié`);
  });

  it('règles qu’il applique : une ligne par règle, avec portée et niveau', async () => {
    const onOpen = await ouvrir();
    const applique = within(card("Règles qu'il applique"));
    expect(applique.getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual(["Pas de code morts'applique · lue partoutMUST"]);
    await userEvent.click(applique.getByRole('row', { name: 'Ouvrir Pas de code mort' }));
    expect(onOpen).toHaveBeenCalledWith({ kind: 'regle', id: 'clean-code/no-dead-code', label: 'Pas de code mort' });
  });

  it('le titre d’une règle est du texte : la ligne est la seule cible (fiche 20261129160038195)', async () => {
    await ouvrir();
    const row = within(card("Règles qu'il applique")).getByRole('row', { name: 'Ouvrir Pas de code mort' });
    expectRowIsTheOnlyTarget(row, 'Pas de code mort');
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
  });

  it('règles qu’il vérifie : le compte et les règles qui le nomment', async () => {
    await ouvrir();
    const verifie = card("Règles qu'il vérifie");
    expect(verifie.textContent).toContain('1 règle le nomme « vérifiée par »');
    expect(within(verifie).getByRole('row', { name: 'Ouvrir Pas de code mort' })).toBeTruthy();
  });

  it('« où il intervient dans le process » : les étapes qui citent l’agent, tous skills confondus', async () => {
    await ouvrir('ezk-dev', { process: { state: 'ok', process: processShow } });
    const c = card('Où il intervient dans le process');
    expect(c.textContent).toContain('ezk-backlog · 2 · Groomer');
    expect(c.textContent).toContain('ezk-sprint · 1 · Construire');
    expect(c.textContent).not.toContain('Capturer');
  });

  it('un agent qu’aucune étape ne cite : le dire, sans « non publié »', async () => {
    await ouvrir('ezk-reviewer', { process: { state: 'ok', process: processShow } });
    const c = card('Où il intervient dans le process');
    expect(c.textContent).toContain('aucune étape publiée ne le cite');
    expect(c.textContent).not.toContain('non publié');
  });

  it('process indisponible : la raison', async () => {
    await ouvrir();
    expect(card('Où il intervient dans le process').textContent).toContain('process indisponible : process show : introuvable');
  });

  it('sans la loi : règles « non publié », jamais 0', async () => {
    await ouvrir('ezk-reviewer', { law: { state: 'unavailable', reason: 'ezk introuvable' } });
    expect(card("Règles qu'il applique").textContent).toContain('non publié');
    expect(card("Règles qu'il vérifie").textContent).toContain('non publié');
  });
});

describe('page d’une compétence', () => {
  const ouvrir = (id = 'ezk-sprint', served?: Served) => renderObjet(skillRef(id), served);

  it('en-tête : /commande et puce « compétence · commande de chat »', async () => {
    await ouvrir();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('/ezk-sprint');
    expect(screen.getByText('compétence · commande de chat')).toBeTruthy();
  });

  it('carte d’identité : ce qu’elle fait, et si elle lit ses règles au démarrage', async () => {
    await ouvrir();
    expect(card("Carte d'identité").textContent).toContain('Chef d’atelier d’un sprint.');
    expect(card("Carte d'identité").textContent).toContain('Lit ses règles au démarrageoui');
  });

  it('sans graphe publié, « convoque · compose · lance » dit « non publié »', async () => {
    await ouvrir();
    expect(card('Convoque · compose · lance').textContent).toContain('non publié');
  });

  it('rangée du process : « n · titre » de chaque étape de la compétence, et seulement les siennes', async () => {
    await ouvrir('ezk-backlog', { process: { state: 'ok', process: processShow } });
    const c = card('Sa rangée du process');
    expect(c.textContent).toContain('1 · Capturer');
    expect(c.textContent).toContain('2 · Groomer');
    expect(c.textContent).not.toContain('Construire');
  });

  it('un outil sans étape (hors flux) : le dire en clair', async () => {
    await ouvrir('ezk-archive', { process: { state: 'ok', process: processShow } });
    expect(card('Sa rangée du process').textContent).toContain('cette compétence n’a pas d’étape dans le process publié');
  });

  it('une compétence absente du process : le dire en clair', async () => {
    await ouvrir('ezk-chef', { process: { state: 'ok', process: processShow } });
    expect(card('Sa rangée du process').textContent).toContain('cette compétence n’a pas d’étape dans le process publié');
  });

  it('pendant la lecture : « lecture… » ; process indisponible : la raison', async () => {
    const repond = serve();
    const answer = repond.getMockImplementation() as (url: string) => Promise<Response>;
    let finLecture: () => void = () => {};
    const attente = new Promise<void>((resolve) => (finLecture = resolve));
    repond.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/process/')) await attente;
      return answer(url);
    });
    render(<ObjetView project={project} objet={skillRef('ezk-sprint')} onOpen={vi.fn()} {...NO_PAGE_LINKS} />);
    await screen.findByRole('heading', { level: 2 });
    expect(card('Sa rangée du process').textContent).toContain('lecture…');
    finLecture();
    await vi.waitFor(() => expect(card('Sa rangée du process').textContent).toContain('process indisponible : process show : introuvable'));
  });

  it('règles appliquées : une ligne ouvre chacune', async () => {
    const onOpen = await ouvrir();
    const regles = within(card('Règles appliquées'));
    expect(regles.getAllByRole('row').slice(1)).toHaveLength(2);
    await userEvent.click(regles.getByRole('row', { name: 'Ouvrir Testing Philosophy' }));
    expect(onOpen).toHaveBeenCalledWith({ kind: 'regle', id: 'testing/philosophy', label: 'Testing Philosophy' });
  });

  it('une compétence qui est aussi un agent mène à la page de l’agent', async () => {
    const onOpen = await ouvrir('ezk-chef');
    await userEvent.click(within(card("Carte d'identité")).getByRole('button', { name: 'ezk-chef' }));
    expect(onOpen).toHaveBeenCalledWith(agentRef('ezk-chef'));
  });

  it('une compétence que la loi ne porte pas dit « non publié », jamais 0 règle', async () => {
    await ouvrir('ezk-chef');
    expect(card('Règles appliquées').textContent).toContain('non publié');
    expect(card("Carte d'identité").textContent).toContain('Lit ses règles au démarragenon publié');
  });
});

describe('page d’un agent : « Réglé dans Configuration » (fiche 20261129163317024)', () => {
  const rendre = async (id: string, onOpenConfig = vi.fn()) => {
    serve();
    render(<ObjetView project={project} objet={agentRef(id)} onOpen={() => {}} {...NO_PAGE_LINKS} onOpenConfig={onOpenConfig} />);
    await screen.findByRole('heading', { level: 2 });
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    return onOpenConfig;
  };

  it('à côté du niveau affiché, le lien ouvre la page Configuration', async () => {
    const onOpenConfig = await rendre('ezk-reviewer');
    expect(card("Carte d'identité").textContent).toContain('niveau performant');
    await userEvent.click(screen.getByRole('button', { name: 'Réglé dans Configuration' }));
    expect(onOpenConfig).toHaveBeenCalledTimes(1);
  });

  it('niveau non publié ou config invalide : pas de lien', async () => {
    await rendre('ezk-chef');
    expect(screen.queryByRole('button', { name: 'Réglé dans Configuration' })).toBeNull();
    cleanup();
    await rendre('ezk-dev');
    expect(screen.queryByRole('button', { name: 'Réglé dans Configuration' })).toBeNull();
  });
});

describe('page DoD (fiche 20261128093846669)', () => {
  const avecRevue = (adverseReview: 'run' | 'skip' | undefined): BoardProject => ({
    ...project,
    config: { ...(project.config as NonNullable<BoardProject['config']>), adverseReview },
  });
  const ouvrirDod = async (served?: Served, p: BoardProject = avecRevue('run')) => {
    serve(served);
    const onOpen = vi.fn();
    render(<ObjetView project={p} objet={DOD_REF} onOpen={onOpen} {...NO_PAGE_LINKS} />);
    await screen.findByRole('heading', { level: 2 });
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    return onOpen;
  };

  it('« Le paquet dod dans les Règles → » ouvre les Règles sur le paquet dod', async () => {
    serve();
    const onOpenLaw = vi.fn();
    render(<ObjetView project={avecRevue('run')} objet={DOD_REF} onOpen={() => {}} {...NO_PAGE_LINKS} onOpenLaw={onOpenLaw} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Le paquet dod dans les Règles →' }));
    expect(onOpenLaw).toHaveBeenCalledWith('dod');
  });

  it('titre et compte MUST / SHOULD calculés depuis les règles du paquet dod publiées', async () => {
    await ouvrirDod();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('DoD — ce que « fini » veut dire');
    expect(screen.getByText('2 règles · 2 MUST, 0 SHOULD')).toBeTruthy();
  });

  it('la carte « Les règles » liste règle, niveau, portée, vérificateur — et une règle hors paquet n’y est pas', async () => {
    await ouvrirDod();
    const table = within(card('Les règles')).getByRole('table', { name: 'Règles du paquet dod' });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Règle', 'Niveau', 'Portée', 'Vérifiée par']);
    expect(within(table).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual([
      "Pas de code mortMUSTs'applique · lue partoutezk-reviewer",
      "Testing PhilosophyMUSTs'applique · lue au démarrage—",
    ]);
  });

  it('chaque règle et chaque agent mène à sa page', async () => {
    const onOpen = await ouvrirDod();
    const table = within(card('Les règles'));
    await userEvent.click(table.getByRole('button', { name: 'Testing Philosophy' }));
    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'regle', id: 'testing/philosophy', label: 'Testing Philosophy' });
    await userEvent.click(table.getByRole('button', { name: 'ezk-reviewer' }));
    expect(onOpen).toHaveBeenLastCalledWith(agentRef('ezk-reviewer'));
  });

  it('« Qui l’applique, qui la contrôle » : appliquée par, contrôlée par, étape lue dans le process', async () => {
    const avecRevueAdverse: ProcessShow = {
      ...processShow,
      skills: processShow.skills.map((s) =>
        s.id === 'ezk-sprint' ? { ...s, etapes: [...s.etapes, etape('revue-adverse', 7, 'Revue adverse', { regles: ['testing/philosophy'] })] } : s,
      ),
    };
    await ouvrirDod({ process: { state: 'ok', process: avecRevueAdverse } });
    const qui = card("Qui l'applique, qui la contrôle");
    expect(qui.textContent).toContain('Appliquée par/ezk-sprint, ezk-reviewer, ezk-dev');
    expect(qui.textContent).toContain('Contrôlée parezk-reviewer');
    await vi.waitFor(() => expect(qui.textContent).toContain('Étape du processezk-sprint · 7 · Revue adverse'));
    // une étape qui ne cite que des règles hors du paquet dod n'y figure pas
    expect(qui.textContent).not.toContain('Capturer');
    expect(qui.textContent).not.toContain('non publié');
  });

  it('« Étape du process » : aucune étape ne cite une règle dod → « non cité dans le process » ; process indisponible → la raison', async () => {
    await ouvrirDod({ process: { state: 'ok', process: processShow } });
    await vi.waitFor(() => expect(card("Qui l'applique, qui la contrôle").textContent).toContain('Étape du processnon cité dans le process'));
    cleanup();
    await ouvrirDod();
    await vi.waitFor(() => expect(card("Qui l'applique, qui la contrôle").textContent).toContain('process indisponible : process show : introuvable'));
  });

  it('la revue adverse dit active ou sautée d’après la config publiée, le verdict reste non publié', async () => {
    await ouvrirDod();
    expect(card('Dans ce projet').textContent).toContain('Revue adverseactive');
    expect(card('Dans ce projet').textContent).toContain('Dernier verdictnon publié');
    expect(card('Dans ce projet').textContent).toContain('Modifiable icinon');
    cleanup();
    await ouvrirDod(undefined, avecRevue('skip'));
    expect(card('Dans ce projet').textContent).toContain('Revue adverse' + 'sautée');
    cleanup();
    await ouvrirDod(undefined, avecRevue(undefined));
    expect(card('Dans ce projet').textContent).toContain('Revue adversenon publié');
  });

  it('sans la loi : les règles sont « non publié », pas un compte à 0', async () => {
    await ouvrirDod({ law: { state: 'unavailable', reason: 'ezk introuvable' } });
    expect(card('Les règles').textContent).toContain('non publié');
    expect(screen.queryByText(/0 MUST/)).toBeNull();
  });
});

describe('page DoR (fiches 20261128093846669 et 20261129163317180)', () => {
  const socle = [
    { id: 'probleme', critere: 'problème', doitContenir: 'le contexte réel', condition: null, verifiePar: ['agent'] },
    { id: 'valeur', critere: 'valeur', doitContenir: 'pourquoi ça compte', condition: null, verifiePar: ['agent'] },
    { id: 'criteres', critere: 'critères d’acceptation', doitContenir: 'des cases vérifiables', condition: null, verifiePar: ['script', 'agent'] },
    { id: 'dependances', critere: 'dépendances', doitContenir: 'chacune nommée', condition: 'quand la fiche en référence', verifiePar: ['agent'] },
  ];
  const publiee = {
    socle,
    fichier: '.vectorz/dor.yml',
    emplacement: '.vectorz/dor.yml',
    ajouts: [
      { id: 'surfaces', section: 'Surfaces impactées', question: 'Laquelle ?', items: ['doc', 'site'] },
      { id: 'securite', section: 'Sécurité', question: 'Un risque ?', items: [] },
    ],
    seuilDeLot: 3,
  };
  const sansAjout = { ...publiee, fichier: null, ajouts: [], seuilDeLot: null };

  const serveDor = (answer: unknown) => {
    const fetchMock = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => answer }) as Response);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const ouvrirDor = async (answer: unknown, p: BoardProject = project) => {
    const fetchMock = serveDor(answer);
    render(<ObjetView project={p} objet={DOR_REF} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    return fetchMock;
  };

  it('titre et cartes de la maquette', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe("DoR — ce qu'une fiche doit avoir pour être tirée");
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent?.replace(/\s*i$/, ''))).toEqual([
      'Le socle de la méthode',
      'Ajouts de ce projet',
      'Dans ce projet',
    ]);
  });

  it('demande la DoR du projet au serveur local, une seule fois, et lit le process', async () => {
    const fetchMock = await ouvrirDor({ state: 'ok', dor: publiee });
    const urls = fetchMock.mock.calls.map(([url]) => url);
    expect(urls.filter((u) => u === `/api/dor/${project.name}`)).toHaveLength(1);
    expect(urls).toContain(`/api/process/${project.name}`);
  });

  it('le socle publié s’affiche : un critère par ligne, ce qu’il faut, qui le vérifie, sa condition', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee });
    const lignes = within(screen.getByRole('table', { name: 'Critères du socle' })).getAllByRole('row').slice(1);
    expect(lignes.map((l) => l.textContent)).toEqual([
      'problèmele contexte réelagent',
      'valeurpourquoi ça compteagent',
      'critères d’acceptationdes cases vérifiablesscript · agent',
      'dépendanceschacune nommée · quand la fiche en référenceagent',
    ]);
  });

  it('la ligne d’en-tête compte les deux listes affichées, pas le plan du projet', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee }, { ...project, funnel: { ...project.funnel, ready: 7, idea: 12 } });
    expect(screen.getByText(`3 critères du socle + dépendances · 2 ajoutés par ${project.name}`)).toBeTruthy();
    expect(within(card('Ajouts de ce projet')).getAllByText(/Surfaces impactées|Sécurité/)).toHaveLength(2);
  });

  it('les critères ajoutés, leur question, leur liste à balayer et le seuil de lot', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee });
    const ajouts = card('Ajouts de ce projet').textContent ?? '';
    expect(ajouts).toContain('Surfaces impactées Laquelle ? · à balayer : doc, site');
    expect(ajouts).toContain('Sécurité Un risque ?');
    expect(ajouts).not.toContain('Un risque ? · à balayer');
    expect(ajouts).toContain('Seuil de lot3');
  });

  it('le seuil de lot porte « Modifier » ; le clic montre la commande et ses valeurs, sans rien lancer', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee });
    const ajouts = card('Ajouts de ce projet');
    const seuil = within(ajouts).getByText('Seuil de lot').parentElement as HTMLElement;
    expect(seuil.textContent).not.toContain('ezk dor');
    await userEvent.click(within(seuil).getByRole('button', { name: 'Modifier' }));
    expect(seuil.querySelector('code')?.textContent).toBe('ezk dor threshold <n|none>');
  });

  it('sans ajout : le seuil se règle par la commande, les critères restent en lecture avec leur fichier nommé', async () => {
    await ouvrirDor({ state: 'ok', dor: sansAjout });
    const ajouts = card('Ajouts de ce projet');
    expect(ajouts.textContent).toContain('Critères ajoutésaucun');
    expect(ajouts.textContent).toContain('Seuil de lotaucun');
    expect(ajouts.textContent).toContain('les critères ajoutés : à la main, dans le fichier .vectorz/dor.yml (absent : le socle seul)');
    expect(ajouts.textContent).not.toMatch(/aucune commande/);
    expect(screen.getByText(`3 critères du socle + dépendances · 0 ajouté par ${project.name}`)).toBeTruthy();
    // un seul geste dans la carte : le seuil ; aucun « Ajouter » de critère (la méthode n'a pas de commande pour cela)
    expect(within(ajouts).getAllByRole('button', { name: /modifier|ajouter/i })).toHaveLength(1);
  });

  it('méthode plus ancienne ou commande en échec : « non publié » avec la raison, aucun critère en dur', async () => {
    await ouvrirDor({ state: 'unavailable', reason: 'Manifeste DoR invalide (.vectorz/dor.yml)' });
    expect(card('Le socle de la méthode').textContent).toContain('non publié · Manifeste DoR invalide (.vectorz/dor.yml)');
    expect(card('Ajouts de ce projet').textContent).toContain('non publié · Manifeste DoR invalide');
    expect(screen.queryByRole('table', { name: 'Critères du socle' })).toBeNull();
    expect(screen.queryByText(/critères? du socle/)).toBeNull();
  });

  it('une réponse incomplète : non publié, jamais un socle deviné', async () => {
    await ouvrirDor({ state: 'ok', dor: { socle: 'oups' } });
    expect(card('Le socle de la méthode').textContent).toContain('non publié · réponse incomplète de la méthode');
  });

  const fiche = (id: string, status: FicheStatus): FicheDetail =>
    ({ id, title: id, prio: 'P2', status, ver: '', enclair: '', ctx: '', crit: [], verif: '' }) as FicheDetail;
  const avecFiches = (statuts: FicheStatus[], funnel: Partial<BoardProject['funnel']> = {}): BoardProject => ({
    ...project,
    process: undefined,
    fiches: Object.fromEntries(statuts.map((st, i) => [`f${i}`, fiche(`f${i}`, st)])),
    funnel: { ...project.funnel, ...funnel },
  });
  const ligne = (lab: string): HTMLElement => within(card('Dans ce projet')).getByText(lab).parentElement as HTMLElement;

  it('fiches prêtes et idées viennent du plan publié', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee }, { ...project, fiches: undefined, funnel: { ...project.funnel, ready: 7, idea: 12 } });
    const ici = card('Dans ce projet').textContent ?? '';
    expect(ici).toContain('Fiches prêtes7');
    expect(ici).toContain('Idées à groomer12');
    expect(ici).not.toContain('non publié');
  });

  it('« Étape du process » et « Qui la remplit » lisent le process : les étapes Groomer et Prête d’ezk-backlog, leurs commandes et agents', async () => {
    const backlog: ProcessShow = {
      ...processShow,
      skills: [
        {
          id: 'ezk-backlog', nom: 'ezk-backlog', enClair: '', outil: false,
          etapes: [
            etape('capturer', 1, 'Capturer', { commandes: ['/ezk-backlog add'] }),
            etape('groomer', 2, 'Groomer', { commandes: ['/ezk-backlog groom'], agents: ['ezk-pm'] }),
            etape('prete', 3, 'Prête', { commandes: ['/ezk-backlog ready'] }),
          ],
        },
      ],
    };
    const fetchMock = vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url.startsWith('/api/process/') ? { state: 'ok', process: backlog } : { state: 'ok', dor: publiee }) }) as Response);
    vi.stubGlobal('fetch', fetchMock);
    render(<ObjetView project={project} objet={DOR_REF} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    await vi.waitFor(() => expect(card('Dans ce projet').textContent).toContain('ezk-backlog · 2 · Groomer'));
    const ici = card('Dans ce projet').textContent ?? '';
    expect(ici).toContain('ezk-backlog · 3 · Prête');
    expect(ici).not.toContain('Capturer');
    expect(ici).toContain('Qui la remplit/ezk-backlog groomezk-pm/ezk-backlog ready');
    expect(ici).not.toContain('non publié');
  });

  it('process indisponible : la raison ; sans étape de grooming dans le process : « non cité dans le process »', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee });
    await vi.waitFor(() => expect(card('Dans ce projet').textContent).toContain('process indisponible'));
    cleanup();
    const fetchMock = vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url.startsWith('/api/process/') ? { state: 'ok', process: { ...processShow, skills: [] } } : { state: 'ok', dor: publiee }) }) as Response);
    vi.stubGlobal('fetch', fetchMock);
    render(<ObjetView project={project} objet={DOR_REF} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    await vi.waitFor(() => expect(card('Dans ce projet').textContent).toContain('Étape du processnon cité dans le process'));
  });

  it('« voir → » ouvre les Fiches filtrées sur « prête », et le compte est celui de cette liste', async () => {
    const onSeeFiches = vi.fn();
    serveDor({ state: 'ok', dor: publiee });
    // Deux sources qui DIFFÈRENT : le plan dit 9 prêtes, la liste des fiches en a 2.
    render(<ObjetView project={avecFiches(['ready', 'ready', 'idea', 'done'], { ready: 9 })} objet={DOR_REF} onOpen={() => {}} {...NO_PAGE_LINKS} onSeeFiches={onSeeFiches} />);
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(ligne('Fiches prêtes').textContent).toBe('Fiches prêtes2 voir →');
    await userEvent.click(within(ligne('Fiches prêtes')).getByRole('button', { name: 'voir →' }));
    // Le filtre Étape de la page Fiches compare des libellés : « prête », pas l'identifiant « prete ».
    expect(onSeeFiches).toHaveBeenCalledWith({ filters: { etape: ['prête'] } });
  });

  it('aucune fiche prête : pas de « voir → » vers une liste vide', async () => {
    serveDor({ state: 'ok', dor: publiee });
    render(<ObjetView project={avecFiches(['idea'])} objet={DOR_REF} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(ligne('Fiches prêtes').textContent).toBe('Fiches prêtes0');
    expect(screen.queryByRole('button', { name: 'voir →' })).toBeNull();
  });

  it('un plan non publié ne montre pas de faux zéros', async () => {
    await ouvrirDor({ state: 'ok', dor: publiee }, { ...project, plan: { state: 'unavailable', reason: 'ezk a échoué' } });
    const ici = card('Dans ce projet').textContent ?? '';
    expect(ici).toContain('Fiches prêtesnon publié');
    expect(ici).toContain('Idées à groomernon publié');
  });
});

describe('lecture', () => {
  it('dit que la page se lit tant que le daemon répond « en cours »', async () => {
    serve({ help: { state: 'loading' }, law: { state: 'loading' } });
    render(<ObjetView project={project} objet={skillRef('ezk-sprint')} onOpen={() => {}} {...NO_PAGE_LINKS} />);
    expect((await screen.findByRole('status')).textContent).toBe('/ezk-sprint : en cours de lecture');
  });
});
