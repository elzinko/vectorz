import { describe, expect, it } from 'vitest';
import { blockedLibelle, ESCALATION_BY_REASON, UNKNOWN_REASON } from '../backlog/run-eligibility.js';
import {
  NOW_SCHEMA_VERSION,
  NowShowSchema,
  PROPOSITION_FENETRE_JOURS,
  VERSION_SEUIL_FICHES,
  alertKey,
  buildNowShow,
  isClosable,
  type NowShowInput,
} from '../core/now-contract.js';
import type { PromesseReleve } from '../core/mesure-contract.js';
import type { RetroCapture } from '../core/retro-capture.js';

const active = (over: Partial<NowShowInput['actives'][number]> & { id: string }): NowShowInput['actives'][number] => ({
  title: `Fiche ${over.id}`,
  status: 'ready',
  blocked: '',
  enCours: false,
  file: `features/${over.id}_x.md`,
  ...over,
});

const capture = (over: Partial<RetroCapture> = {}): RetroCapture => ({
  file: 'docs/captures/2026-11-10-retro-a.md',
  date: '2026-11-10',
  theme: 't',
  scope: 's',
  participants: [],
  sprints: [],
  relectures: [],
  actions: [
    { proposition: 'Décidée', kind: 'regle', target: 'global', by: ['dev'], status: '✅', decision: 'oui', date: '2026-11-11', mesure: '' },
    { proposition: 'En attente', kind: 'action', by: ['qa'], status: '⏳', decision: '', mesure: '' },
  ],
  ...over,
});

const input = (over: Partial<NowShowInput> = {}): NowShowInput => ({
  actives: [],
  lots: [],
  dates: new Map(),
  captures: [],
  sprints: [],
  coupe: { derniereEtiquette: null, nombre: null },
  suites: [],
  promesses: [],
  ...over,
});

describe('blockedLibelle — la raison de blocage en français', () => {
  it('vaut la phrase de la table pour une raison connue, vide sans blocage', () => {
    expect(blockedLibelle('panel')).toBe(ESCALATION_BY_REASON.panel);
    expect(blockedLibelle('')).toBe('');
  });
  it('tolère le contexte hérité après « — »', () => {
    expect(blockedLibelle('deferred — réveil en décembre')).toBe(ESCALATION_BY_REASON.deferred);
  });
  it('une raison inconnue donne « raison non tracée, à requalifier »', () => {
    expect(blockedLibelle('mystere')).toBe(UNKNOWN_REASON);
    expect(UNKNOWN_REASON).toBe('raison non tracée, à requalifier');
  });
});

describe('buildNowShow — les alertes, une par élément', () => {
  it('une demande de rétro ne se ferme pas : elle reste publiée même si une fermeture la vise, et ne compte pas comme fermée', () => {
    const demande = { id: 'demande-1', titre: 'Rétro demandée : a', date: '2026-11-29', slugs: ['a'] };
    const out = buildNowShow(input({ demandes: [demande], fermees: new Set([alertKey('retro-demandee', 'demande-1')]) }));
    expect(out.alertes.map((a) => a.type)).toEqual(['retro-demandee']);
    expect(out.fermees).toEqual({ total: 0 });
  });

  it('porte la version du format', () => {
    expect(buildNowShow(input()).schema_version).toBe(NOW_SCHEMA_VERSION);
  });

  it('chaque fiche active bloquée donne une alerte fiche-bloquee avec la décision attendue', () => {
    const out = buildNowShow(
      input({
        actives: [active({ id: '1', blocked: 'panel' }), active({ id: '2', blocked: 'mystere' }), active({ id: '3' })],
        dates: new Map([['1', '2026-11-01']]),
      }),
    );
    const blocked = out.alertes.filter((a) => a.type === 'fiche-bloquee');
    expect(blocked).toHaveLength(2);
    expect(blocked[0]).toEqual({
      type: 'fiche-bloquee',
      id: '1',
      titre: 'Fiche 1',
      raison: 'panel',
      decision: ESCALATION_BY_REASON.panel,
      fichier: 'features/1_x.md',
      date: '2026-11-01',
    });
    expect(blocked[1].decision).toBe(UNKNOWN_REASON);
    expect(blocked[1].date).toBe('');
  });

  it('chaque idée non bloquée donne idee-a-groomer ; une idée bloquée ou en cours, non', () => {
    const out = buildNowShow(
      input({
        actives: [
          active({ id: '1', status: 'idea' }),
          active({ id: '2', status: 'idea', blocked: 'deferred' }),
          active({ id: '3', status: 'idea', enCours: true }),
          active({ id: '4', status: 'ready' }),
        ],
      }),
    );
    expect(out.alertes.filter((a) => a.type === 'idee-a-groomer').map((a) => a.id)).toEqual(['1']);
    expect(out.alertes.filter((a) => a.type === 'fiche-bloquee').map((a) => a.id)).toEqual(['2']);
  });

  it('chaque lot « à clore » sans étiquette donne version-a-poser', () => {
    const out = buildNowShow(
      input({
        lots: [
          { version: 'v0.23.0', nom: 'Le menu', etat: 'a-clore', etiquette: null },
          { version: 'v0.22.0', nom: '', etat: 'livree', etiquette: 'v0.22.0' },
          { version: 'v0.24.0', nom: '', etat: 'en-cours', etiquette: null },
        ],
      }),
    );
    const versions = out.alertes.filter((a) => a.type === 'version-a-poser');
    expect(versions.map((a) => a.id)).toEqual(['v0.23.0']);
    expect(versions[0].titre).toBe('Le menu');
  });

  it('les propositions en attente de la dernière rétro donnent proposition-retro', () => {
    const out = buildNowShow(input({ captures: [capture()] }));
    const retros = out.alertes.filter((a) => a.type === 'proposition-retro');
    expect(retros).toHaveLength(1);
    expect(retros[0]).toMatchObject({
      id: 'docs/captures/2026-11-10-retro-a.md#2',
      titre: 'En attente',
      fichier: 'docs/captures/2026-11-10-retro-a.md',
      date: '2026-11-10',
    });
  });

  it('question-session est dite non mesurée, jamais comptée à zéro ; les sprints sans rétro ne sont plus dits incalculables', () => {
    const out = buildNowShow(input());
    expect(out.alertes).toEqual([]);
    expect(out.non_mesure).toHaveLength(2);
    expect(out.non_mesure.join(' ')).toMatch(/question-session/);
    expect(out.non_mesure.join(' ')).not.toMatch(/incalculables|pas encore calculables/);
    expect(out.non_mesure.join(' ')).toMatch(/anciennes captures ne nomment pas leurs sprints/);
  });

  it('une dernière rétro illisible est dite en mots, jamais comptée comme « aucune proposition »', () => {
    const out = buildNowShow(input({ capturesIllisibles: ['docs/captures/2026-11-10-retro-a.md'] }));
    expect(out.alertes).toEqual([]);
    expect(out.non_mesure).toHaveLength(3);
    expect(out.non_mesure.join(' ')).toContain('docs/captures/2026-11-10-retro-a.md');
  });

  it('recopie les suites de la boussole', () => {
    const suites = [{ kind: 'suite' as const, command: '/x', reason: 'parce que' }];
    expect(buildNowShow(input({ suites })).suites).toEqual(suites);
  });

  it('respecte son schéma strict', () => {
    const out = buildNowShow(input({ actives: [active({ id: '1', blocked: 'panel' })], captures: [capture()] }));
    expect(NowShowSchema.safeParse(out).success).toBe(true);
    expect(NowShowSchema.safeParse({ ...out, inconnu: 1 }).success).toBe(false);
  });
});

const prop = (proposition: string, status: '✅' | '⏳' = '⏳') => ({
  proposition,
  kind: 'action' as const,
  by: ['qa'],
  status,
  decision: status === '⏳' ? '' : 'oui',
  mesure: '',
  ...(status === '⏳' ? {} : { date: '2026-11-01' }),
});
const dated = (jour: string, actions: ReturnType<typeof prop>[]) =>
  capture({ file: `docs/captures/${jour}-retro-x.md`, date: jour, actions });

describe('buildNowShow — propositions de rétro, bornées dans le temps', () => {
  it('annonce une proposition d’une capture de moins de 14 jours avant la plus récente, compte les plus anciennes sans les annoncer', () => {
    expect(PROPOSITION_FENETRE_JOURS).toBe(14);
    const out = buildNowShow(
      input({
        captures: [
          dated('2026-11-01', [prop('Ancienne A'), prop('Ancienne B'), prop('Tranchée', '✅')]),
          dated('2026-11-15', [prop('Dans la fenêtre')]),
          dated('2026-11-28', [prop('Récente')]),
        ],
      }),
    );
    expect(out.alertes.filter((a) => a.type === 'proposition-retro').map((a) => a.titre)).toEqual(['Dans la fenêtre', 'Récente']);
    expect(out.non_mesure.join(' ')).toContain('2 propositions de rétro plus anciennes attendent encore, non annoncées');
  });

  it('la borne est stricte : une capture à exactement 14 jours de la plus récente est trop ancienne', () => {
    const out = buildNowShow(
      input({ captures: [dated('2026-11-14', [prop('Pile 14 jours')]), dated('2026-11-28', [prop('Récente')])] }),
    );
    expect(out.alertes.filter((a) => a.type === 'proposition-retro').map((a) => a.titre)).toEqual(['Récente']);
    expect(out.non_mesure.join(' ')).toContain('1 proposition de rétro plus ancienne attend encore, non annoncée');
  });

  it('sans proposition ancienne en attente, aucune phrase sur les anciennes', () => {
    const out = buildNowShow(input({ captures: [dated('2026-11-28', [prop('Récente')])] }));
    expect(out.non_mesure.join(' ')).not.toMatch(/plus anciennes? attend/);
  });

  it('une capture illisible est nommée dans « pas mesuré », même quand d’autres sont lues', () => {
    const out = buildNowShow(
      input({ captures: [dated('2026-11-28', [prop('Récente')])], capturesIllisibles: ['docs/captures/2026-11-20-retro-cassee.md'] }),
    );
    expect(out.alertes.filter((a) => a.type === 'proposition-retro')).toHaveLength(1);
    expect(out.non_mesure.join(' ')).toContain('docs/captures/2026-11-20-retro-cassee.md');
  });
});

const sprint = (slug: string, jour: string) => ({
  slug,
  numero: 7,
  but: `But de ${slug}`,
  fichier: `docs/sprints/${jour}-sprint-${slug}.md`,
  jour,
  retro: null as string | null,
});

describe('buildNowShow — sprints sans rétro', () => {
  const captures = [dated('2026-11-28', [])];
  it('annonce un sprint sans rétro clos après la dernière capture ; ni le plus ancien, ni celui du jour de la capture, ni le déjà relu, ni le déjà demandé', () => {
    const demande = { id: 'demande-1', titre: 'Rétro demandée', date: '2026-11-29', slugs: ['demande'] };
    const out = buildNowShow(
      input({
        captures,
        demandes: [demande],
        sprints: [
          sprint('apres', '2026-11-29'),
          sprint('demande', '2026-11-29'),
          { ...sprint('relu', '2026-11-29'), retro: 'docs/captures/2026-11-28-retro-x.md' },
          sprint('meme-jour', '2026-11-28'),
          sprint('ancien', '2026-11-20'),
        ],
      }),
    );
    const sprints = out.alertes.filter((a) => a.type === 'sprint-sans-retro');
    expect(sprints).toHaveLength(1);
    expect(sprints[0]).toMatchObject({
      id: 'apres',
      fichier: 'docs/sprints/2026-11-29-sprint-apres.md',
      date: '2026-11-29',
    });
    expect(sprints[0].titre).toContain('But de apres');
  });

  it('sans aucune capture lisible, tout sprint sans rétro est annoncé', () => {
    const out = buildNowShow(input({ sprints: [sprint('a', '2026-11-01'), sprint('b', '2026-11-02')] }));
    expect(out.alertes.filter((a) => a.type === 'sprint-sans-retro').map((a) => a.id)).toEqual(['a', 'b']);
  });
});

describe('buildNowShow — version à poser depuis la dernière étiquette', () => {
  const coupe = (nombre: number | null, derniereEtiquette: string | null = 'v0.23.0') => ({ derniereEtiquette, nombre });
  it('annonce à partir du seuil, avec le compte et l’étiquette ; en dessous, rien', () => {
    expect(VERSION_SEUIL_FICHES).toBe(5);
    const at = buildNowShow(input({ coupe: coupe(5) })).alertes.filter((a) => a.type === 'version-a-poser');
    expect(at).toHaveLength(1);
    expect(at[0].titre).toBe('5 fiches livrées depuis v0.23.0');
    expect(at[0].id).toContain('v0.23.0');
    expect(buildNowShow(input({ coupe: coupe(4) })).alertes).toEqual([]);
    expect(buildNowShow(input({ coupe: coupe(null, null) })).alertes).toEqual([]);
  });

  it('l’identifiant change avec l’étiquette : une alerte fermée ne revient qu’à la version suivante', () => {
    const id = (etiquette: string) => buildNowShow(input({ coupe: coupe(9, etiquette) })).alertes[0].id;
    expect(id('v0.23.0')).not.toBe(id('v0.24.0'));
    const closed = new Set([alertKey('version-a-poser', id('v0.23.0'))]);
    expect(buildNowShow(input({ coupe: coupe(9), fermees: closed })).alertes).toEqual([]);
    expect(buildNowShow(input({ coupe: coupe(9, 'v0.24.0'), fermees: closed })).alertes).toHaveLength(1);
  });

  it('chacun des trois nouveaux types se ferme', () => {
    for (const type of ['version-a-poser', 'proposition-retro', 'sprint-sans-retro']) expect(isClosable(type)).toBe(true);
  });
});

describe('buildNowShow — les promesses de rétro sonnent la cloche (fiche 20261212140709314)', () => {
  const CAPTURE = 'docs/captures/2026-12-01-retro-essai.md';
  const promesse = (over: Partial<PromesseReleve> = {}): PromesseReleve => ({
    id: `${CAPTURE}#1`,
    capture: CAPTURE,
    rang: 1,
    proposition: 'Le compte rendu sort formaté',
    mesure: '0 commit de formatage du compte rendu sur 30 jours',
    metrique: 'formatage-json-compte-rendu',
    seuil: { max: 0 },
    fenetre: { n: 30, horloge: 'jours', ecoule: 30 },
    depart: 'decision',
    depart_date: '2026-12-01',
    juge: 'sonde',
    raison_juge: null,
    verdict: 'ratee',
    valeur: 2,
    preuves: ['1ba78c14', '7b3ea961'],
    sans_donnee: null,
    tombe_le: '2026-12-05',
    ...over,
  });
  const aJuger = promesse({
    id: `${CAPTURE}#2`,
    rang: 2,
    mesure: 'La page se lit sans aide',
    metrique: null,
    seuil: null,
    juge: 'po',
    raison_juge: 'Seul le PO voit si la page est claire.',
    verdict: 'a-juger',
    valeur: null,
    preuves: [],
  });

  it('une promesse ratée : sa mesure, sa valeur face au seuil, la décision attendue, sa capture et le jour du verdict', () => {
    const out = buildNowShow(input({ promesses: [promesse()] }));
    expect(out.alertes).toEqual([
      {
        type: 'promesse-ratee',
        id: `${CAPTURE}#1`,
        titre: '0 commit de formatage du compte rendu sur 30 jours',
        raison: '2 pour un maximum de 0',
        decision: 'relire la promesse dans une rétro : retirer, ajuster ou outiller (/ezk-retro run)',
        fichier: CAPTURE,
        date: '2026-12-05',
      },
    ]);
    expect(NowShowSchema.safeParse(out).success).toBe(true);
  });

  it('un seuil minimum se dit « pour un minimum de »', () => {
    const out = buildNowShow(input({ promesses: [promesse({ seuil: { min: 5 }, valeur: 3 })] }));
    expect(out.alertes[0]?.raison).toBe('3 pour un minimum de 5');
  });

  it('une promesse à juger : qui doit juger et pourquoi aucune sonde ne le fait', () => {
    const out = buildNowShow(input({ promesses: [aJuger] }));
    expect(out.alertes).toEqual([
      {
        type: 'promesse-a-juger',
        id: `${CAPTURE}#2`,
        titre: 'La page se lit sans aide',
        raison: 'à juger par le PO : Seul le PO voit si la page est claire.',
        decision: 'juger la promesse dans une rétro : tenue ou ratée (/ezk-retro run)',
        fichier: CAPTURE,
        date: '2026-12-05',
      },
    ]);
  });

  it('les autres verdicts ne sonnent pas', () => {
    const autres = (['pas-commencee', 'en-cours', 'tenue', 'sans-donnee'] as const).map((verdict, i) =>
      promesse({ id: `${CAPTURE}#${i + 3}`, verdict, tombe_le: verdict === 'tenue' ? '2026-12-05' : null }),
    );
    expect(buildNowShow(input({ promesses: autres })).alertes).toEqual([]);
  });

  it('se tait dès qu’une capture de rétro est datée du jour du verdict ou d’après', () => {
    const veille = capture({ file: 'docs/captures/2026-12-04-retro-b.md', date: '2026-12-04', actions: [] });
    const jour = capture({ file: 'docs/captures/2026-12-05-retro-b.md', date: '2026-12-05', actions: [] });
    expect(buildNowShow(input({ promesses: [promesse(), aJuger], captures: [veille] })).alertes).toHaveLength(2);
    expect(buildNowShow(input({ promesses: [promesse(), aJuger], captures: [jour] })).alertes).toEqual([]);
  });

  it('le PO la ferme comme les autres alertes, et la fermeture est comptée', () => {
    expect(isClosable('promesse-ratee')).toBe(true);
    expect(isClosable('promesse-a-juger')).toBe(true);
    const out = buildNowShow(input({ promesses: [promesse(), aJuger], fermees: new Set([alertKey('promesse-ratee', `${CAPTURE}#1`)]) }));
    expect(out.alertes.map((a) => a.type)).toEqual(['promesse-a-juger']);
    expect(out.fermees.total).toBe(1);
  });

  it('sans relevé, aucune alerte de ces types, et non_mesure le dit en mots', () => {
    const out = buildNowShow(input({ promesses: null }));
    expect(out.alertes).toEqual([]);
    expect(out.non_mesure.join(' ')).toMatch(/aucun relevé du mesureur/);
    expect(buildNowShow(input()).non_mesure.join(' ')).not.toMatch(/aucun relevé/);
  });

  it('un relevé illisible est dit en mots, et ne publie rien', () => {
    const out = buildNowShow(input({ promesses: [promesse()], releveIllisible: 'docs/mesures/2026-12-05-100000-cloture.json' }));
    expect(out.alertes).toEqual([]);
    expect(out.non_mesure.join(' ')).toContain('docs/mesures/2026-12-05-100000-cloture.json est illisible');
  });

  it('un relevé retouché : sans valeur ni seuil, « promesse ratée » ; sans date de verdict, l’alerte sonne sans date ; sans raison du juge, la phrase de repli', () => {
    const sansValeur = promesse({ valeur: null, seuil: null, tombe_le: null });
    const sansRaison = { ...aJuger, juge: 'agent' as const, raison_juge: null, tombe_le: null };
    const apres = capture({ file: 'docs/captures/2026-12-20-retro-c.md', date: '2026-12-20', actions: [] });
    const out = buildNowShow(input({ promesses: [sansValeur, sansRaison], captures: [apres] }));
    expect(out.alertes.map((a) => [a.type, a.raison, a.date])).toEqual([
      ['promesse-ratee', 'promesse ratée', ''],
      ['promesse-a-juger', 'à juger par un agent : aucune sonde ne la mesure', ''],
    ]);
  });

  it('schema_version reste 1 : un type ajouté n’enlève rien', () => {
    expect(NOW_SCHEMA_VERSION).toBe(1);
  });
});
