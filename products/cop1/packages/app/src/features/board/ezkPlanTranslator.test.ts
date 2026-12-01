/**
 * Cœur pur : traduit les deux JSON publiés par la méthode (`board show`, `backlog show`) vers la
 * forme du board. Les tests lisent les exemples rangés par la méthode — jamais un vrai `ezk`.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EzkContractError, translatePlan } from './ezkPlanTranslator.js';

// biome-ignore lint/suspicious/noExplicitAny: les tests modifient librement les exemples du contrat
type Json = any;

const contract = (path: string): Json =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../../../../mega-city/contracts/${path}`, import.meta.url)),
      'utf8',
    ),
  );
const board = (): Json => contract('board-show/v1/example.json');
const backlog = (): Json => contract('backlog-show/v1/example.json');
/** Le lot « en cours » de l'exemple qui sert de modèle : désigné par sa version, pas par sa place (l'exemple porte aussi un lot « à clore »). */
const upcomingLot = (b: Json): Json => b.versions.lots.find((l: Json) => l.version === 'v2.0.0');

describe('translatePlan — mêmes chiffres que le contrat', () => {
  it("l'entonnoir et metrics.done valent les comptes du contrat (les closes ne sont pas des livrées)", () => {
    const { plan } = translatePlan(board(), backlog());
    const c = board().comptes;
    expect(plan.funnel).toEqual({
      idea: c.idees,
      ready: c.pretes,
      wip: c.enCours,
      unversioned: c.sansVersion,
      parked: c.parkees,
    });
    expect(plan.done).toBe(c.livrees);
    expect(plan.done).not.toBe(c.livrees + c.closes);
  });

  it('la version courante vient de versions.courante ; ses totaux excluent les closes', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.versions.current).toEqual({
      ver: 'v1.0.0',
      name: 'v1.0.0',
      done: 1,
      wip: 1,
      ready: 1, // le contrat range aussi la fiche en cours dans `pretes` : elle compte une fois, en wip
      idea: 0,
      total: 3, // 1 livrée + 2 à faire
    });
  });

  it('un lot se découpe sans recouvrement : wip + ready + idea = à faire', () => {
    const { plan } = translatePlan(board(), backlog());
    const v = plan.versions.current;
    expect(v && v.wip + v.ready + v.idea).toBe(2);
  });

  it('les lots étiquetés vont en past, les autres en upcoming, dans l’ordre du contrat', () => {
    const b = board();
    b.versions.lots.push(
      {
        ...upcomingLot(b),
        version: 'v0.9.0',
        etiquette: 'v0.9.0',
        livrees: ['a', 'b'],
        aFaire: [],
        pretes: [],
      },
      { ...upcomingLot(b), version: 'v3.0.0', aFaire: ['x'], pretes: [] },
    );
    const { plan } = translatePlan(b, backlog());
    // v1.5.0 est le lot « à clore » de l'exemple : il rejoint les réalisées, après la version étiquetée.
    expect(plan.versions.past.map((v) => v.ver)).toEqual(['v0.9.0', 'v1.5.0']);
    expect(plan.versions.past[0]?.date).toBe('taguée');
    expect(plan.versions.upcoming.map((v) => v.ver)).toEqual(['v2.0.0', 'v3.0.0']);
    expect(plan.versions.upcoming[0]?.date).toBeUndefined();
  });

  it('les versions passées vont de la plus récente à la plus ancienne (le contrat les range en croissant)', () => {
    const b = board();
    const tagged = { ...upcomingLot(b), aFaire: [], pretes: [], livrees: ['a'] };
    b.versions.lots.unshift(
      { ...tagged, version: 'v0.8.0', etiquette: 'v0.8.0' },
      { ...tagged, version: 'v0.9.0', etiquette: 'v0.9.0' },
    );
    const { plan } = translatePlan(b, backlog());
    expect(plan.versions.past.map((v) => v.ver)).toEqual(['v1.5.0', 'v0.9.0', 'v0.8.0']);
  });

  it('un lot que la méthode dit « à clore » quitte « à venir » et rejoint les réalisées (fiche 20261102100505774)', () => {
    const b = board();
    b.versions.lots.push(
      {
        ...upcomingLot(b),
        version: 'v2.5.0',
        etat: 'a-clore',
        livrees: ['a', 'b'],
        aFaire: [],
        pretes: [],
      },
      { ...upcomingLot(b), version: 'v3.0.0', aFaire: ['x'], pretes: [] },
    );
    const { plan } = translatePlan(b, backlog());
    expect(plan.versions.upcoming.map((v) => v.ver)).toEqual(['v2.0.0', 'v3.0.0']);
    expect(plan.versions.past.map((v) => v.ver)).toEqual(['v2.5.0', 'v1.5.0']);
    expect(plan.versions.past[0]?.toClose).toBe(true);
    expect(plan.versions.past[0]?.date).toBeUndefined();
    expect(plan.versions.upcoming.some((v) => v.toClose)).toBe(false);
  });

  it('la version courante dite « à clore » porte la marque, et reste la courante', () => {
    const b = board();
    b.versions.lots[0] = { ...b.versions.lots[0], etat: 'a-clore' };
    const { plan } = translatePlan(b, backlog());
    expect(plan.versions.current?.ver).toBe('v1.0.0');
    expect(plan.versions.current?.toClose).toBe(true);
  });

  it('un lot publié sans `etat` (méthode plus ancienne) est rangé comme avant, sans marque', () => {
    const b = board();
    b.versions.lots = b.versions.lots.map(({ etat: _etat, ...lot }: Json) => lot);
    b.versions.lots.push({
      ...upcomingLot(b),
      version: 'v3.0.0',
      livrees: ['a'],
      aFaire: [],
      pretes: [],
    });
    const { plan } = translatePlan(b, backlog());
    // Sans `etat`, le lot v1.5.0 de l'exemple (non étiqueté) reste « à venir », comme avant la marque.
    expect(plan.versions.upcoming.map((v) => v.ver)).toEqual(['v1.5.0', 'v2.0.0', 'v3.0.0']);
    expect(plan.versions.past).toEqual([]);
    expect(plan.versions.current?.toClose).toBeUndefined();
  });

  it('sans version courante, current vaut null', () => {
    const b = board();
    b.versions.courante = null;
    expect(translatePlan(b, backlog()).plan.versions.current).toBeNull();
  });
});

describe('translatePlan — même détail', () => {
  it('donne un FicheDetailData par fiche non livrée, avec le vocabulaire du board', () => {
    const b = backlog();
    b.fiches.push({ ...b.fiches[0], id: 'livree', done: true, enCours: false });
    const { fiches } = translatePlan(board(), b);
    expect(fiches.livree).toBeUndefined();
    expect(fiches['20990101000000002']).toEqual({
      id: '20990101000000002',
      title: 'Tour Driver.js : tracking',
      prio: 'P2',
      status: 'idea',
      ver: 'v2.0.0',
      enclair: b.fiches[1].enClair,
      ctx: b.fiches[1].contexte,
      // Le contrat envoie des objets {texte, coche} : la page attend du texte (valeurs de l'exemple, en dur).
      crit: ['Le premier critère est fait', 'Le second critère tient sur deux lignes'],
      verif: b.fiches[1].commentVerifier,
      blocked: '',
      // Ce que la page d'une fiche lit : le type et le fichier de l'exemple, les cases cochées ou non.
      type: 'feature',
      file: 'features/20990101000000002_deux-points.md',
      cochees: [true, false],
      // L'exemple du contrat porte un pouce 👍 sur cette fiche (fiche 20261102151630248).
      verdict: 'up',
      // Et la revue adverse du relecteur, un champ à part (fiche 20261114131615719).
      revue: {
        verdict: 'NO-GO',
        verdictSource: 'verdict',
        status: 'changes-requested',
        date: '2026-11-20',
        relecteur: 'ezk-reviewer',
        fichier: 'features/reviews/20990101000000002-deux-points/REVIEW.md',
      },
    });
  });

  it("la page d'une fiche lit objectif, étiquettes et revue adverse quand la méthode les publie", () => {
    const b = backlog();
    const revue = {
      verdict: 'GO',
      verdictSource: 'verdict',
      status: 'approved',
      date: '2026-11-29',
      relecteur: 'ezk-reviewer',
      fichier: 'features/reviews/x/REVIEW.md',
    };
    Object.assign(b.fiches[1], { milestone: 'board', labels: ['a', 'b', 3], revue });
    const fiche = translatePlan(board(), b).fiches['20990101000000002'];
    expect(fiche?.objectif).toBe('board');
    expect(fiche?.labels).toEqual(['a', 'b']);
    expect(fiche?.revue).toEqual(revue);
  });

  it("la page d'une fiche lit « Proposition » et « Notes » de la liste ; vides, absentes ou d'un autre type, elles n'existent pas", () => {
    const b = backlog();
    Object.assign(b.fiches[1], { proposition: '1. Faire A.', notes: '- décidé.' });
    Object.assign(b.fiches[0], { proposition: '', notes: 7 });
    const fiches = translatePlan(board(), b).fiches;
    expect(fiches['20990101000000002']).toMatchObject({
      proposition: '1. Faire A.',
      notes: '- décidé.',
    });
    expect(fiches['20990101000000001']).not.toHaveProperty('proposition');
    expect(fiches['20990101000000001']).not.toHaveProperty('notes');
  });

  it("l'exemple du contrat publie la revue de la fiche au corps complet : un NO-GO du relecteur, et le pouce du PO reste à part", () => {
    const fiche = translatePlan(board(), backlog()).fiches['20990101000000002'];
    expect(fiche?.revue).toMatchObject({
      verdict: 'NO-GO',
      status: 'changes-requested',
      relecteur: 'ezk-reviewer',
      date: '2026-11-20',
    });
    expect(fiche?.verdict).toBe('up');
  });

  it("un pack d'avant le verdict structuré porte le verdict que la méthode déduit de son statut, sans relecteur ni date", () => {
    const fiche = translatePlan(board(), backlog()).fiches['20990101000000001'];
    expect(fiche?.revue).toEqual({
      verdict: 'GO',
      verdictSource: 'status',
      status: 'approved',
      date: null,
      relecteur: null,
      fichier: 'features/reviews/20990101000000001-en-cours/REVIEW.md',
    });
  });

  it("sans ces champs, ou vides, la page n'en reçoit aucun : jamais de valeur devinée", () => {
    const b = backlog();
    Object.assign(b.fiches[1], {
      milestone: '',
      labels: [],
      revue: 'features/reviews/x/REVIEW.md',
    });
    const fiche = translatePlan(board(), b).fiches['20990101000000002'];
    expect(fiche).not.toHaveProperty('objectif');
    expect(fiche).not.toHaveProperty('labels');
    expect(fiche).not.toHaveProperty('revue');
  });

  it("le milestone « parked » d'une fiche parkée n'est pas un objectif", () => {
    const b = backlog();
    Object.assign(b.fiches[1], { milestone: 'parked', parkee: true });
    expect(translatePlan(board(), b).fiches['20990101000000002']).not.toHaveProperty('objectif');
  });

  it('une fiche enCours donne status wip ; une fiche prête donne ready', () => {
    const b = backlog();
    b.fiches[1].status = 'ready';
    const { fiches } = translatePlan(board(), b);
    expect(fiches['20990101000000001']?.status).toBe('wip');
    expect(fiches['20990101000000002']?.status).toBe('ready');
  });

  it('une fiche bloquée porte sa raison', () => {
    expect(translatePlan(board(), backlog()).fiches['20990101000000003']?.blocked).toBe('panel');
  });

  it('reporte la PR quand il y en a une', () => {
    const b = backlog();
    b.fiches[1].pr = '#42';
    expect(translatePlan(board(), b).fiches['20990101000000002']?.pr).toBe('#42');
  });
});

describe('translatePlan — les fiches closes sans livraison (fiche 20261103191932070)', () => {
  it.each(['split', 'superseded', 'merged'])(
    'une fiche `%s` n’est pas servie en idée',
    (status) => {
      const b = backlog();
      b.fiches.push({ ...b.fiches[0], id: 'close', status, done: false, enCours: false });
      expect(translatePlan(board(), b).fiches.close).toBeUndefined();
    },
  );

  it('une idée et une fiche prête restent servies', () => {
    const b = backlog();
    b.fiches.push(
      { ...b.fiches[0], id: 'idee', status: 'idea', done: false, enCours: false },
      { ...b.fiches[0], id: 'prete', status: 'ready', done: false, enCours: false },
    );
    const { fiches } = translatePlan(board(), b);
    expect(fiches.idee?.status).toBe('idea');
    expect(fiches.prete?.status).toBe('ready');
  });
});

describe('translatePlan — l’état « parkée » vient de la méthode (fiche 20261104090517494)', () => {
  it('une fiche publiée parkee est servie parked, sans relire sa milestone', () => {
    const b = backlog();
    b.fiches.push(
      {
        ...b.fiches[0],
        id: 'parkee',
        status: 'idea',
        milestone: 'board',
        done: false,
        enCours: false,
        parkee: true,
      },
      {
        ...b.fiches[0],
        id: 'pas-parkee',
        status: 'idea',
        milestone: 'parked',
        done: false,
        enCours: false,
        parkee: false,
      },
    );
    const { fiches } = translatePlan(board(), b);
    expect(fiches.parkee?.status).toBe('parked');
    expect(fiches['pas-parkee']?.status).toBe('idea');
  });

  it('une méthode plus ancienne, sans le champ, garde l’idée', () => {
    const b = backlog();
    const { parkee: _absent, ...sans } = { ...b.fiches[0], parkee: undefined };
    b.fiches.push({ ...sans, id: 'ancienne', status: 'idea', done: false, enCours: false });
    expect(translatePlan(board(), b).fiches.ancienne?.status).toBe('idea');
  });
});

describe('translatePlan — les derniers sprints publiés (fiche 20261104090517904)', () => {
  it('passe les sprints tels que la méthode les publie, null compris', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.lastSprints?.[0]).toMatchObject({
      slug: 'second',
      dureeMs: 2520000,
      tokens: 100,
      blocages: 0,
    });
    expect(plan.lastSprints?.[1]).toMatchObject({
      slug: 'premier',
      fin: null,
      dureeMs: null,
      tokens: null,
    });
  });

  it('une méthode plus ancienne, ou une entrée mal formée : pas de sprints, jamais une liste inventée', () => {
    const ancien = board();
    ancien.derniersSprints = undefined;
    ancien.sprints = undefined;
    expect(translatePlan(ancien, backlog()).plan.lastSprints).toBeUndefined();
    const casse = board();
    casse.sprints = undefined;
    casse.derniersSprints = [{ ...board().derniersSprints[0], tokens: -3 }];
    expect(translatePlan(casse, backlog()).plan.lastSprints).toBeUndefined();
  });
});

describe('translatePlan — format inconnu', () => {
  it('refuse un schema_version différent de 1 dans board show', () => {
    const b = { ...board(), schema_version: 2 };
    expect(() => translatePlan(b, backlog())).toThrow(EzkContractError);
    expect(() => translatePlan(b, backlog())).toThrow(/board show.*schema_version 2/);
  });

  it('refuse un schema_version différent de 1 dans backlog show', () => {
    const l = { ...backlog(), schema_version: 2 };
    expect(() => translatePlan(board(), l)).toThrow(/backlog show.*schema_version 2/);
  });

  it("refuse une réponse qui n'a pas la forme du contrat", () => {
    expect(() => translatePlan({ schema_version: 1 }, backlog())).toThrow(EzkContractError);
    expect(() => translatePlan(null, backlog())).toThrow(EzkContractError);
  });
});

describe('translatePlan — ce que la méthode a mené (fiche 20261102104443762)', () => {
  it("reprend l'historique du contrat : comptes rendus de sprint et rétros", () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.history).toEqual(board().historique);
    expect(plan.history).toEqual({ sprints: 2, retros: 1 });
  });

  it('sans historique (méthode plus ancienne) : rien, jamais un faux 0', () => {
    const b = board();
    b.historique = undefined;
    expect(translatePlan(b, backlog()).plan.history).toBeUndefined();
  });

  it('un historique mal formé est ignoré, pas affiché', () => {
    const b = board();
    b.historique = { sprints: -1, retros: 'x' };
    expect(translatePlan(b, backlog()).plan.history).toBeUndefined();
  });
});

describe('translatePlan — le pouce de revue de chaque fiche (fiche 20261102151630248)', () => {
  it('reprend le pouce publié par la méthode sur la fiche concernée', () => {
    const { fiches } = translatePlan(board(), backlog());
    expect(fiches['20990101000000002']?.verdict).toBe('up');
  });

  it('une fiche sans pouce n’en porte aucun', () => {
    const { fiches } = translatePlan(board(), backlog());
    expect(fiches['20990101000000001']?.verdict).toBeUndefined();
  });

  it('sans bloc de pouces, ou avec un pouce mal formé : aucun pouce affiché', () => {
    const b = board();
    b.verdicts = { '20990101000000002': { verdict: 'peut-être' } };
    expect(translatePlan(b, backlog()).fiches['20990101000000002']?.verdict).toBeUndefined();
    b.verdicts = undefined;
    expect(translatePlan(b, backlog()).fiches['20990101000000002']?.verdict).toBeUndefined();
  });
});

describe('translatePlan — le pilotage : milestones et sessions closes (fiche 20261102123552182)', () => {
  it('reprend chaque milestone du contrat : total et livré', () => {
    const pilotage = translatePlan(board(), backlog()).plan.pilotage;
    const expected = board().milestones.map((m: Json) => ({
      name: m.milestone,
      status: m.status,
      total: m.total,
      shipped: m.shipped,
    }));
    expect(expected.length).toBeGreaterThan(0);
    expect(pilotage?.milestones).toEqual(expected);
  });

  it('reprend les sessions du contrat, dans son ordre (la plus récente d’abord)', () => {
    const pilotage = translatePlan(board(), backlog()).plan.pilotage;
    expect(board().sessions.length).toBeGreaterThan(0);
    expect(pilotage?.sessions).toEqual(board().sessions);
  });

  it('reprend l’en-tête structuré d’un récit : branche, période, durée, sprints, comptes rendus', () => {
    const b = board();
    b.sessions = [
      {
        date: '2026-10-31',
        title: 'Avec en-tête',
        file: 'docs/sessions/a.md',
        fiches: [],
        prs: [],
        branche: 'feat/a',
        debut: '2026-10-30',
        fin: '2026-10-31',
        dureeMs: 86_400_000,
        sprints: [2],
        comptesRendus: ['docs/sprints/s.md'],
      },
      {
        date: '2026-10-30',
        title: 'Sans en-tête',
        file: 'docs/sessions/b.md',
        fiches: [],
        prs: [],
        branche: null,
        debut: null,
        fin: null,
        dureeMs: null,
        sprints: [],
        comptesRendus: [],
      },
    ];
    expect(translatePlan(b, backlog()).plan.pilotage?.sessions).toEqual(b.sessions);
  });

  it('une méthode plus ancienne ne publie pas l’en-tête : la session passe, sans champ inventé', () => {
    const b = board();
    b.sessions = [
      { date: '2026-10-31', title: 'Ancienne', file: 'docs/sessions/a.md', fiches: [], prs: [] },
    ];
    expect(translatePlan(b, backlog()).plan.pilotage?.sessions).toEqual([
      { date: '2026-10-31', title: 'Ancienne', file: 'docs/sessions/a.md', fiches: [], prs: [] },
    ]);
  });

  it('un champ d’en-tête mal formé n’est pas repris, et ne fait pas tomber la session', () => {
    const b = board();
    b.sessions = [
      {
        date: '2026-10-31',
        title: 'Abîmée',
        file: 'docs/sessions/a.md',
        fiches: [],
        prs: [],
        branche: 42,
        dureeMs: -5,
        sprints: ['deux'],
        comptesRendus: 'x',
        debut: '2026-10-30',
        fin: null,
      },
    ];
    expect(translatePlan(b, backlog()).plan.pilotage?.sessions).toEqual([
      {
        date: '2026-10-31',
        title: 'Abîmée',
        file: 'docs/sessions/a.md',
        fiches: [],
        prs: [],
        debut: '2026-10-30',
        fin: null,
      },
    ]);
  });

  it('sans sessions (méthode plus ancienne) : pas de pilotage, jamais une liste vide', () => {
    const b = board();
    b.sessions = undefined;
    expect(translatePlan(b, backlog()).plan.pilotage).toBeUndefined();
  });

  it('une session ou une milestone mal formée : pas de pilotage, jamais une liste tronquée', () => {
    const b = board();
    b.sessions = [...b.sessions, { date: '2026-11-02', title: 'sans fiches' }];
    expect(translatePlan(b, backlog()).plan.pilotage).toBeUndefined();
    const c = board();
    c.milestones = [{ milestone: 'm', status: 'ok', total: -1, shipped: 0 }];
    expect(translatePlan(c, backlog()).plan.pilotage).toBeUndefined();
  });
});

describe('translatePlan — les fiches livrées (fiche 20261103191932064)', () => {
  const livree = { id: 'L1', title: 'Livrée', priority: 'P2', version: 'v0.9.0', pr: '#12' };

  it('sert chaque fiche livrée publiée au statut done, avec sa version et sa PR', () => {
    const b = backlog();
    b.livrees = [livree, { ...livree, id: 'L2', version: '', pr: '' }];
    const { fiches } = translatePlan(board(), b);
    expect(fiches.L1).toEqual({
      id: 'L1',
      title: 'Livrée',
      prio: 'P2',
      status: 'done',
      ver: 'v0.9.0',
      enclair: '',
      ctx: '',
      crit: [],
      verif: '',
      pr: '#12',
      blocked: '',
    });
    expect(fiches.L2?.status).toBe('done');
    expect(fiches.L2?.pr).toBeUndefined();
  });

  it('une entrée mal formée est ignorée, les autres restent', () => {
    const b = backlog();
    b.livrees = [livree, { id: 'L3', title: 42 }, null, 'x'];
    const { fiches } = translatePlan(board(), b);
    expect(fiches.L1?.status).toBe('done');
    expect(fiches.L3).toBeUndefined();
  });

  it('sans liste (méthode plus ancienne) : aucune fiche livrée, comme avant', () => {
    const { livrees: _livrees, ...b } = backlog();
    const { fiches } = translatePlan(board(), b);
    expect(Object.values(fiches).some((f) => f.status === 'done')).toBe(false);
  });

  it('le pouce publié s’applique aussi à une fiche livrée', () => {
    const b = backlog();
    b.livrees = [livree];
    const c = board();
    c.verdicts = { L1: { verdict: 'up' } };
    expect(translatePlan(c, b).fiches.L1?.verdict).toBe('up');
  });
});

describe('translatePlan — les objectifs en entier (fiche 20261124111115865)', () => {
  it('reprend nom, fiches à faire, livrées, versions et décompte de chaque objectif, dans l’ordre du contrat', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.objectifs).toEqual([
      {
        slug: 'parked',
        nom: null,
        status: 'idea',
        total: 1,
        shipped: 0,
        counts: { idea: 1 },
        aFaire: ['20990101000000007'],
        livrees: [],
        versions: [],
      },
      {
        slug: 'board',
        nom: 'Le board dit vrai',
        status: 'in-progress',
        total: 2,
        shipped: 1,
        counts: { shipped: 1, idea: 1 },
        aFaire: ['20990101000000008'],
        livrees: ['20990101000000006'],
        versions: ['v1.0.0'],
      },
    ]);
  });

  it('un nom vide veut dire « non publié » : null, jamais une chaîne vide affichée', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.objectifs?.[0]?.nom).toBeNull();
  });

  it('un objectif mal formé, ou une méthode sans le champ : pas d’objectifs, jamais une liste tronquée', () => {
    const b = board();
    b.milestones[1].livrees = 'pas une liste';
    expect(translatePlan(b, backlog()).plan.objectifs).toBeUndefined();
    const { milestones: _m, ...c } = board();
    expect(translatePlan(c, backlog()).plan.objectifs).toBeUndefined();
  });
});

describe('translatePlan — les versions et la prochaine coupe (fiche 20261124111115783)', () => {
  it('reprend nom, objectifs, date d’étiquette et contenu de chaque version', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.versionsPage?.lots[0]).toEqual({
      version: 'v1.0.0',
      nom: 'Le socle',
      milestones: ['board'],
      etat: 'en-cours',
      cycleDeVie: 'brouillon',
      etiquette: null,
      dateEtiquette: null,
      livrees: ['20990101000000006'],
      aFaire: ['20990101000000001', '20990101000000003'],
      pretes: ['20990101000000001', '20990101000000003'],
      bloquees: ['20990101000000003'],
    });
    expect(plan.versionsPage?.lots[1]?.nom).toBeNull();
  });

  it('reprend la prochaine coupe entière : étiquette, livrées, nombre, gate et ses passes, numéro', () => {
    const { plan } = translatePlan(board(), backlog());
    const coupe = board().versions.prochaineCoupe;
    expect(plan.versionsPage?.prochaineCoupe).toEqual({
      derniereEtiquette: coupe.derniereEtiquette,
      livrees: coupe.livrees,
      nombre: coupe.nombre,
      gate: coupe.gate,
      numeroPropose: null,
    });
  });

  it('sans gate publiée : null, pas un faux verdict', () => {
    const b = board();
    b.versions.prochaineCoupe.gate = null;
    expect(translatePlan(b, backlog()).plan.versionsPage?.prochaineCoupe.gate).toBeNull();
  });

  it('une coupe ou un lot mal formé : pas de page Versions, jamais une page à moitié vraie', () => {
    const b = board();
    b.versions.prochaineCoupe.nombre = -1;
    expect(translatePlan(b, backlog()).plan.versionsPage).toBeUndefined();
    const c = board();
    c.versions.lots[0].dateEtiquette = 42;
    expect(translatePlan(c, backlog()).plan.versionsPage).toBeUndefined();
    const d = board();
    d.versions.prochaineCoupe = undefined;
    expect(translatePlan(d, backlog()).plan.versionsPage).toBeUndefined();
  });
});

describe('translatePlan — numéro, but et branche d’un sprint, quand la méthode les publie (fiche 20261124111115955)', () => {
  it('les relaie s’ils sont publiés, et les omet sinon', () => {
    const b = board();
    b.sprints = undefined;
    Object.assign(b.derniersSprints[0], { numero: 61, but: 'Pages Sprints', branche: 'feat/x' });
    // L'exemple de `board show` publie désormais ces champs pour chaque sprint (fiche 20261114131612204) :
    // le second sprint doit les perdre explicitement pour éprouver « omis quand non publiés ».
    Object.assign(b.derniersSprints[1], { numero: undefined, but: undefined, branche: undefined });
    const { plan } = translatePlan(b, backlog());
    expect(plan.lastSprints?.[0]).toMatchObject({
      numero: 61,
      but: 'Pages Sprints',
      branche: 'feat/x',
    });
    expect(plan.lastSprints?.[1]?.numero).toBeUndefined();
    expect(plan.lastSprints?.[1]?.but).toBeUndefined();
    expect(plan.lastSprints?.[1]?.branche).toBeUndefined();
  });
});

describe('translatePlan — la rétro d’un sprint, quand la méthode la publie (fiche 20261114131614801)', () => {
  it('relaie le fichier de la capture ou null, et omet le champ quand il n’est pas publié', () => {
    const b = board();
    b.sprints = undefined;
    Object.assign(b.derniersSprints[0], { retro: 'docs/captures/2026-11-04-retro-x.md' });
    Object.assign(b.derniersSprints[1], { retro: null });
    const { plan } = translatePlan(b, backlog());
    expect(plan.lastSprints?.[0]?.retro).toBe('docs/captures/2026-11-04-retro-x.md');
    expect(plan.lastSprints?.[1]?.retro).toBeNull();
    const old = board();
    old.sprints = undefined;
    Reflect.deleteProperty(old.derniersSprints[0] as { retro?: unknown }, 'retro');
    expect(translatePlan(old, backlog()).plan.lastSprints?.[0]).not.toHaveProperty('retro');
  });
});

describe('translatePlan — la liste complète des sprints (fiche 20261128094701629)', () => {
  it('lit sprints[] de l’exemple du contrat : la liste complète, et non les derniers seuls', () => {
    const b = board();
    b.sprints.push({ ...b.sprints[1], slug: 'zero', numero: 0 });
    b.derniersSprints = b.derniersSprints.slice(0, 1);
    const { plan } = translatePlan(b, backlog());
    expect(plan.lastSprints?.map((s) => s.slug)).toEqual(['second', 'premier', 'zero']);
  });

  it('un ancien sprint : numéro publié, but et branche absents, son nom (slug) reste', () => {
    const { plan } = translatePlan(board(), backlog());
    expect(plan.lastSprints?.[1]).toMatchObject({ slug: 'premier', numero: 1 });
    expect(plan.lastSprints?.[1]?.but).toBeUndefined();
  });

  it('sans sprints[] (méthode plus ancienne), retombe sur derniersSprints', () => {
    const b = board();
    b.sprints = undefined;
    expect(translatePlan(b, backlog()).plan.lastSprints?.map((s) => s.slug)).toEqual([
      'second',
      'premier',
    ]);
  });

  it('un sprints[] mal formé retombe sur derniersSprints, jamais une liste inventée', () => {
    const b = board();
    b.sprints = [{ ...b.sprints[0], tokens: -3 }];
    expect(translatePlan(b, backlog()).plan.lastSprints?.map((s) => s.slug)).toEqual([
      'second',
      'premier',
    ]);
  });
});
