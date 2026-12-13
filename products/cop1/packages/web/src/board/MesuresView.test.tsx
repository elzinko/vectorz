/**
 * La page « Mesures » (fiche 20261212140709423) : elle montre le dernier relevé que la méthode publie
 * (`/api/mesures/<projet>`), sans rien calculer. Chaque test sert le daemon par un faux `fetch` : les mesures,
 * et les rétros pour la jointure « Rétro du … ». Une ligne mène à une seule cible ; les états se disent en mots.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mesures, Metrique, Promesse } from './mesures.js';
import { MesuresView } from './MesuresView.js';
import type { RetroCapture } from './retroCaptures.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const RETRO_FILE = 'docs/captures/2026-12-09-retro-run-process-et-regles.md';
const RETRO: RetroCapture = {
  file: RETRO_FILE,
  date: '2026-12-09',
  theme: 'Rétro du run process et règles',
  scope: 'x',
  participants: [],
  actions: [],
};

const promesse = (over: Partial<Promesse>): Promesse => ({
  id: `${RETRO_FILE}#1`,
  capture: RETRO_FILE,
  rang: 1,
  proposition: 'Le compte rendu JSON sort formaté',
  mesure: 'Sur les 5 prochaines clôtures, 0 lint rouge',
  metrique: 'formatage-json-compte-rendu',
  seuil: { max: 0 },
  fenetre: { n: 5, horloge: 'clotures', ecoule: null },
  depart: { livraison: 'f-json' },
  depart_date: null,
  juge: 'sonde',
  raison_juge: null,
  verdict: 'pas-commencee',
  valeur: null,
  sans_donnee: null,
  ...over,
});

const metrique = (over: Partial<Metrique> = {}): Metrique => ({
  id: 'formatage-json-compte-rendu',
  en_clair: 'Les commits qui reformatent un compte rendu JSON après coup.',
  sonde: 'git',
  couche: 'methode',
  fichier: 'products/mega-city/metrics/formatage-json-compte-rendu.yml',
  promesses: [`${RETRO_FILE}#1`],
  fenetre: { depuis: '2026-12-12', jusqu_a: '2026-12-19' },
  valeur: 1,
  sans_donnee: null,
  ...over,
});

const FULL: Mesures = {
  releve: { date: '2026-12-19T18:42:00+01:00', contexte: 'cloture-mission-control-mesure' },
  promesses: [
    promesse({}),
    promesse({ id: 'p2', rang: 2, proposition: 'Une revue se range sous son numéro', verdict: 'en-cours', valeur: 0, fenetre: { n: 5, horloge: 'clotures', ecoule: 2 }, depart_date: '2026-12-15' }),
    promesse({ id: 'p3', rang: 3, proposition: 'La branche de session reste', verdict: 'ratee', valeur: 1, fenetre: { n: 5, horloge: 'clotures', ecoule: 2 } }),
    promesse({ id: 'p4', rang: 4, proposition: 'Plus de LOCAL-FAILED à tort', verdict: 'tenue', valeur: 0, fenetre: { n: 30, horloge: 'jours', ecoule: 30 } }),
    promesse({ id: 'p5', rang: 5, proposition: 'Le sprint s’ouvre avant le dev', verdict: 'sans-donnee', sans_donnee: 'aucun lancement de ezk-dev dans la fenêtre', depart: 'decision', depart_date: '2026-12-02', seuil: { min: 1 } }),
    promesse({ id: 'p6', rang: 6, proposition: 'Deux runs ne construisent pas ensemble', verdict: 'a-juger', juge: 'agent', raison_juge: 'la charge d’un autre run demande un jugement', valeur: 2 }),
  ],
  metriques: [metrique(), metrique({ id: 'developpeur-hors-sprint', sonde: 'transcripts', valeur: null, sans_donnee: 'aucun lancement de ezk-dev', promesses: [] })],
  a_outiller: [{ id: 'docs/captures/2026-12-01-retro.md#4', capture: 'docs/captures/2026-12-01-retro.md', rang: 4, proposition: 'Arrêter l’instance de preuve', mesure: '0 instance de preuve ouverte en fin de run' }],
  captures_illisibles: [],
};

const project = {
  ...(BOARD_DATA.vectorz as BoardProject),
  fiches: { 'f-json': { title: 'Le compte rendu JSON sort formaté pour le lint' } as FicheDetail },
};

/** Le daemon : les mesures sur `/api/mesures/…`, les rétros sur `/api/retros/…`. */
const serve = (mesures: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      status: 200,
      json: async () =>
        url.startsWith('/api/retros/')
          ? { state: 'ok', retros: { captures: [RETRO], problems: [] } }
          : url.startsWith('/api/mesures/')
            ? mesures
            : { state: 'unavailable', reason: 'inconnu' },
    })),
  );

const show = (over: { onOpenRetro?: () => void; onOpenFile?: () => void } = {}) =>
  render(<MesuresView project={project} onOpenRetro={over.onOpenRetro ?? vi.fn()} onOpenFile={over.onOpenFile ?? vi.fn()} />);

const rowsOf = async (name: string) => within(await screen.findByRole('table', { name })).getAllByRole('row').slice(1);

describe('MesuresView — la page remplie', () => {
  it('le relevé, la source, puis les promesses : un badge par verdict, dans les mots de la maquette', async () => {
    serve({ state: 'ok', mesures: FULL });
    show();
    expect((await screen.findByText(/Dernier relevé/)).textContent).toBe('Dernier relevé : 2026-12-19 18:42 · contexte : cloture-mission-control-mesure');
    expect(screen.getByRole('button', { name: /Source : ezk mesure show --json\. Mission control/ })).toBeTruthy();
    const rows = await rowsOf('Promesses');
    expect(rows).toHaveLength(6);
    expect(rows.map((r) => r.querySelector('.chip')?.textContent)).toEqual(['pas commencée', 'en cours', 'ratée', 'tenue', 'sans donnée', 'à juger']);
    expect(rows.map((r) => r.querySelector('.chip')?.className)).toEqual(['chip idea', 'chip rev', 'chip crit', 'chip ok', 'chip pub', 'chip warn']);
  });

  it('chaque colonne dit la valeur publiée : seuil, fenêtre, départ, juge, et la rétro sous la proposition', async () => {
    serve({ state: 'ok', mesures: FULL });
    show();
    const rows = await rowsOf('Promesses');
    const cells = (i: number) => within(rows[i] as HTMLElement).getAllByRole('cell').map((c) => c.textContent);
    await screen.findAllByText(/Rétro du 2026-12-09/);
    expect(cells(0)).toEqual([
      'Le compte rendu JSON sort formatéRétro du 2026-12-09 · proposition 1',
      'pas commencée',
      '— / au plus 0',
      'pas ouverte',
      'à la livraison de « Le compte rendu JSON sort formaté pour le lint » · pas encore livrée',
      'mesuré',
    ]);
    expect(cells(1)[3]).toBe('2 sur 5 clôtures');
    expect(cells(1)[4]).toBe('à la livraison de « Le compte rendu JSON sort formaté pour le lint » · depuis le 2026-12-15');
    expect(cells(3)[3]).toBe('30 sur 30 jours');
    expect(cells(4)[1]).toBe('sans donnéeaucun lancement de ezk-dev dans la fenêtre');
    expect(cells(4)[2]).toBe('— / au moins 1');
    expect(cells(4)[4]).toBe('à la décision · depuis le 2026-12-02');
    expect(cells(5)[2]).toBe('2 / au plus 0');
    expect(cells(5)[5]).toBe('jugé par un agentla charge d’un autre run demande un jugement');
  });

  it('la liste « À outiller » : la proposition, la mesure écrite, et un badge gris', async () => {
    serve({ state: 'ok', mesures: FULL });
    show();
    const [row] = await rowsOf('À outiller');
    const cells = within(row as HTMLElement).getAllByRole('cell');
    expect(cells[0]?.textContent).toBe('Arrêter l’instance de preuvedocs/captures/2026-12-01-retro.md · proposition 4');
    expect(cells[1]?.querySelector('em')?.textContent).toBe('0 instance de preuve ouverte en fin de run');
    expect(cells[2]?.textContent).toBe('à outiller');
  });

  it('les métriques : id, phrase, sonde, couche, dernière valeur avec sa fenêtre, nombre de promesses', async () => {
    serve({ state: 'ok', mesures: FULL });
    show();
    const rows = await rowsOf('Métriques');
    expect(within(rows[0] as HTMLElement).getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'formatage-json-compte-rendu',
      'Les commits qui reformatent un compte rendu JSON après coup.',
      'git',
      'méthode',
      '1, du 2026-12-12 au 2026-12-19',
      '1',
    ]);
    expect(within(rows[1] as HTMLElement).getAllByRole('cell')[4]?.textContent).toBe('sans donnée : aucun lancement de ezk-dev');
  });
});

describe('MesuresView — une ligne, une seule cible', () => {
  it('une promesse ouvre la page de sa rétro ; la ligne n’a ni lien ni bouton', async () => {
    serve({ state: 'ok', mesures: FULL });
    const onOpenRetro = vi.fn();
    show({ onOpenRetro });
    await screen.findAllByText(/Rétro du 2026-12-09/);
    const [row] = await rowsOf('Promesses');
    expect(within(row as HTMLElement).queryByRole('link')).toBeNull();
    expect(within(row as HTMLElement).queryByRole('button')).toBeNull();
    await userEvent.click(row as HTMLElement);
    expect(onOpenRetro).toHaveBeenCalledWith({ file: RETRO_FILE, title: 'Rétro du run process et règles' });
  });

  it('une action dont la rétro n’est pas publiée reste du texte : rien n’est inventé', async () => {
    serve({ state: 'ok', mesures: FULL });
    show();
    const [row] = await rowsOf('À outiller');
    expect(row?.hasAttribute('data-openable')).toBe(false);
  });

  it('une métrique ouvre la page Fichier de sa déclaration, dans le dossier de la méthode', async () => {
    serve({ state: 'ok', mesures: FULL });
    const onOpenFile = vi.fn();
    show({ onOpenFile });
    const [row] = await rowsOf('Métriques');
    await userEvent.click(row as HTMLElement);
    expect(onOpenFile).toHaveBeenCalledWith('products/mega-city/metrics/formatage-json-compte-rendu.yml', 'methode');
  });
});

describe('MesuresView — les états se disent en mots', () => {
  it('sans relevé : le mesureur n’a pas encore tourné, la commande, et aucune liste', async () => {
    serve({ state: 'ok', mesures: { releve: null, promesses: [], metriques: [], a_outiller: [], captures_illisibles: [] } });
    show();
    expect((await screen.findByText(/^Aucun relevé/)).textContent).toContain('Aucun relevé : le mesureur n’a pas encore tourné. Il tourne à chaque clôture de sprint.');
    expect(screen.getByRole('button', { name: 'Prendre un relevé' }).getAttribute('title')).toBe('ezk mesure check --write');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Promesses/)).toBeNull();
  });

  it('la méthode ne répond pas : « indisponible », avec la raison', async () => {
    serve({ state: 'unavailable', reason: 'ezk a échoué (code 1) : verbe inconnu « mesure »' });
    show();
    expect((await screen.findByText(/mesures indisponible/)).textContent).toBe('mesures indisponible : ezk a échoué (code 1) : verbe inconnu « mesure »');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('des listes vides le disent en une phrase, jamais par un zéro seul', async () => {
    serve({ state: 'ok', mesures: { ...FULL, promesses: [], metriques: [], a_outiller: [] } });
    show();
    expect(await screen.findByText('Aucune promesse chiffrée : aucune proposition de rétro n’en porte encore.')).toBeTruthy();
    expect(screen.getByText('Rien à outiller : chaque mesure de rétro a sa promesse.')).toBeTruthy();
    expect(screen.getByText('Aucune métrique déclarée.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('une capture illisible est nommée', async () => {
    serve({ state: 'ok', mesures: { ...FULL, captures_illisibles: [{ capture: 'docs/captures/2026-11-01-retro-cassee.md', raison: 'en-tête mal formé' }] } });
    show();
    const alerte = await screen.findByRole('alert');
    expect(alerte.textContent).toBe('1 capture illisible : ses promesses n’apparaissent pas. docs/captures/2026-11-01-retro-cassee.md');
  });
});
