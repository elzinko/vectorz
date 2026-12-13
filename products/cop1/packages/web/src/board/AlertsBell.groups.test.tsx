/**
 * La cloche range ses alertes par type et nomme le projet (fiche 20261129175152332) : un ordre fixe, un
 * intertitre par type avec son compte, le projet sur chaque ligne et dans l'en-tête, la page de l'objet
 * ouverte au clic quand elle existe, Échap qui ferme le panneau.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlertsBell } from './AlertsBell.js';
import { ALERT_WORD, groupAlerts, type NowAlert, type NowAlertType, type NowContract } from './nowAlerts.js';
import type { RetroCapture } from './retroCaptures.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const alert = (type: NowAlertType, id: string, over: Partial<NowAlert> = {}): NowAlert => ({
  type,
  id,
  titre: `Titre ${id}`,
  raison: 'raison',
  decision: 'décision',
  fichier: '',
  date: '2026-11-01',
  ...over,
});

const sprint = (slug: string): SprintSummary => ({
  slug,
  fichier: `docs/sprints/${slug}.md`,
  jour: '2026-11-20',
  fin: null,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: null,
});

const CAPTURE: RetroCapture = {
  file: 'docs/captures/2026-11-24-retro.md',
  date: '2026-11-24',
  theme: 'Rétro des sprints 29-30',
  scope: 'x',
  participants: [],
  actions: [],
};

const project = {
  ...(BOARD_DATA.vectorz as BoardProject),
  name: 'samplerz',
  fiches: { f1: {} as FicheDetail, f2: {} as FicheDetail },
  lastSprints: [sprint('sprint-publie')],
};

/** Le daemon : les alertes sur `/api/now/…`, les captures de rétro sur `/api/retros/…`. */
const serve = (now: NowContract, captures: RetroCapture[] = [CAPTURE]) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      status: 200,
      json: async () => (url.startsWith('/api/retros/') ? { state: 'ok', retros: { captures, problems: [] } } : { state: 'ok', now }),
    })),
  );

const noop = () => undefined;
const openPanel = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
  return screen.getByRole('dialog', { name: 'Alertes' });
};

/** Une alerte de chaque type, publiées dans le désordre. */
const MIXED: NowContract = {
  alertes: [
    alert('idee-a-groomer', 'f2', { titre: 'Idée A' }),
    alert('fiche-bloquee', 'f1', { titre: 'Bloquée A' }),
    alert('proposition-retro', `${CAPTURE.file}#1`, { titre: 'Proposition A', fichier: CAPTURE.file }),
    alert('retro-demandee', 'demande-1', { titre: 'Rétro demandée A', sprints: ['sprint-publie'] }),
    alert('question-session', 'q1', { titre: 'Question A' }),
    alert('sprint-sans-retro', 'sprint-publie', { titre: 'Sprint A' }),
    alert('version-a-poser', 'depuis-v1.5.0', { titre: 'Version A', date: '' }),
  ],
  nonMesure: [],
};

describe('AlertsBell — rangée par type', () => {
  it('affiche les types dans l’ordre : version, sprint sans rétro, rétro demandée, question, proposition, fiche bloquée, idée', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    const titles = within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual([
      'Versions à poser · 1',
      'Sprints sans rétro · 1',
      'Rétros demandées · 1',
      'Questions de session · 1',
      'Propositions à trancher · 1',
      'Fiches bloquées · 1',
      'Idées à groomer · 1',
    ]);
    const rows = within(panel).getAllByRole('listitem').map((li) => within(li).getByText(/^(Version|Sprint|Rétro demandée|Question|Proposition|Bloquée|Idée) A$/).textContent);
    expect(rows).toEqual(['Version A', 'Sprint A', 'Rétro demandée A', 'Question A', 'Proposition A', 'Bloquée A', 'Idée A']);
  });

  it('dans un type, la plus ancienne d’abord ; sans date, à la fin ; à date égale, l’ordre publié', async () => {
    serve({
      alertes: [
        alert('fiche-bloquee', 'f1', { titre: 'Récente', date: '2026-11-20' }),
        alert('fiche-bloquee', 'f2', { titre: 'Sans date', date: '' }),
        alert('fiche-bloquee', 'f3', { titre: 'Égale 1', date: '2026-10-02' }),
        alert('fiche-bloquee', 'f4', { titre: 'Ancienne', date: '2026-08-21' }),
        alert('fiche-bloquee', 'f5', { titre: 'Égale 2', date: '2026-10-02' }),
      ],
      nonMesure: [],
    });
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    const titles = within(panel).getAllByRole('listitem').map((li) => within(li).getByText(/^(Récente|Sans date|Égale \d|Ancienne)$/).textContent);
    expect(titles).toEqual(['Ancienne', 'Égale 1', 'Égale 2', 'Récente', 'Sans date']);
  });

  it('chaque intertitre compte les lignes qu’il couvre ; la somme égale l’en-tête et la pastille', async () => {
    serve({
      alertes: [
        ...['a', 'b', 'c'].map((id) => alert('fiche-bloquee', id)),
        ...['d', 'e'].map((id) => alert('idee-a-groomer', id)),
        alert('version-a-poser', 'depuis-v1'),
      ],
      nonMesure: [],
    });
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    const counts = within(panel).getAllByRole('heading', { level: 3 }).map((h) => Number(/· (\d+)$/.exec(h.textContent ?? '')?.[1]));
    expect(counts).toEqual([1, 3, 2]);
    const rows = within(panel).getAllByRole('listitem').length;
    expect(counts.reduce((a, b) => a + b, 0)).toBe(rows);
    expect(within(panel).getByText('6 · une par élément')).toBeTruthy();
    expect(screen.getByText('6', { selector: '.bcount' })).toBeTruthy();
  });

  it('aucun type connu de l’écran n’échappe au rangement', () => {
    const everyType = (Object.keys(ALERT_WORD) as NowAlertType[]).map((type) => alert(type, type));
    expect(groupAlerts(everyType).flatMap((g) => g.alertes)).toHaveLength(everyType.length);
  });

  it('un type inconnu de l’écran garde sa ligne, sans croix : en-tête, pastille et lignes disent le même nombre', async () => {
    const futur = { ...alert('idee-a-groomer', 'x9'), type: 'type-venu-du-futur' } as unknown as NowAlert;
    serve({ alertes: [alert('idee-a-groomer', 'f1'), futur], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    expect(within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Idées à groomer · 1', 'Autres alertes · 1']);
    expect(panel.querySelectorAll('.bprow')).toHaveLength(2);
    expect(document.querySelector('.bcount')?.textContent).toBe('2');
    const autre = within(panel).getByRole('region', { name: 'Autres alertes' });
    expect(autre.textContent).toContain('type-venu-du-futur');
    expect(within(autre).queryByRole('button')).toBeNull();
  });

  it('un type sans alerte n’a pas d’intertitre', async () => {
    serve({ alertes: [alert('idee-a-groomer', 'f1')], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    expect(within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Idées à groomer · 1']);
  });

  it('fermer une alerte baisse son intertitre, l’en-tête et la pastille ensemble ; un groupe vide disparaît', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/now/close'
          ? { ok: true, status: 200, json: async () => ({ ok: true }) }
          : { status: 200, json: async () => ({ state: 'ok', now: { alertes: [alert('version-a-poser', 'depuis-v1', { titre: 'V1' }), alert('idee-a-groomer', 'f1'), alert('idee-a-groomer', 'f2')], nonMesure: [] } }) },
      ),
    );
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole('button', { name: 'Fermer l’alerte : V1' }));
    await userEvent.click(within(panel).getByRole('button', { name: 'Confirmer' }));
    await within(panel).findByText('2 · une par élément');
    expect(within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Idées à groomer · 2']);
    expect(screen.getByText('2', { selector: '.bcount' })).toBeTruthy();
  });
});

describe('AlertsBell — le projet est nommé', () => {
  it('dans l’en-tête et sur chaque ligne ; l’info-bulle dit que le panneau est celui du projet ouvert', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    expect(within(panel).getByText('samplerz', { selector: '.bph *' })).toBeTruthy();
    const rows = within(panel).getAllByRole('listitem');
    expect(rows).toHaveLength(7);
    for (const row of rows) expect(within(row).getByText(/ · samplerz( · |$)/, { selector: '.bpkind' })).toBeTruthy();
    expect(within(panel).getByText('fiche bloquée · samplerz · 2026-11-01', { selector: '.bpkind' })).toBeTruthy();
    expect(within(panel).getByRole('button', { name: /^Aide :/ }).getAttribute('title') ?? '').toMatch(/projet ouvert/);
  });
});

describe('AlertsBell — la ligne ouvre la page de son objet', () => {
  it('« version à poser » ouvre la page Versions', async () => {
    serve(MIXED);
    const onOpenTarget = vi.fn();
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={onOpenTarget} />);
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole('button', { name: /^(?!Fermer).*Version A/ }));
    expect(onOpenTarget).toHaveBeenCalledWith({ kind: 'page', view: 'versions' });
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
  });

  it('« proposition de rétro » ouvre la page de sa rétro, par son fichier et son thème', async () => {
    serve(MIXED);
    const onOpenTarget = vi.fn();
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={onOpenTarget} />);
    const panel = await openPanel();
    await userEvent.click(await within(panel).findByRole('button', { name: /^(?!Fermer).*Proposition A/ }));
    expect(onOpenTarget).toHaveBeenCalledWith({ kind: 'retro', file: CAPTURE.file, title: 'Rétro des sprints 29-30' });
  });

  it('« sprint sans rétro » ouvre la page du sprint', async () => {
    serve(MIXED);
    const onOpenTarget = vi.fn();
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={onOpenTarget} />);
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole('button', { name: /^(?!Fermer).*Sprint A/ }));
    expect(onOpenTarget).toHaveBeenCalledWith({ kind: 'sprint', slug: 'sprint-publie' });
  });

  it('un objet qui n’est plus publié reste lisible et ne mène nulle part', async () => {
    serve(
      {
        alertes: [
          alert('sprint-sans-retro', 'sprint-disparu', { titre: 'Sprint disparu' }),
          alert('proposition-retro', 'docs/captures/disparue.md#1', { titre: 'Proposition disparue', fichier: 'docs/captures/disparue.md' }),
          alert('fiche-bloquee', 'inconnue', { titre: 'Fiche inconnue' }),
          alert('question-session', 'q1', { titre: 'Question' }),
          alert('retro-demandee', 'demande-1', { titre: 'Demande' }),
        ],
        nonMesure: [],
      },
    );
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    await within(panel).findByText('Proposition disparue');
    for (const titre of ['Sprint disparu', 'Proposition disparue', 'Fiche inconnue', 'Question', 'Demande']) {
      expect(within(panel).getByText(titre)).toBeTruthy();
      expect(within(panel).queryByRole('button', { name: new RegExp(`^(?!Fermer).*${titre}`) })).toBeNull();
    }
  });

  it('une ligne qui s’ouvre n’a que sa propre cible : la croix reste un bouton à part', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    const row = within(panel).getAllByRole('listitem')[0] as HTMLElement;
    expect(within(row).getAllByRole('button')).toHaveLength(2);
    expect(within(row).queryByRole('link')).toBeNull();
  });
});

describe('AlertsBell — les promesses de rétro (fiche 20261212140709423)', () => {
  const PROMESSES: NowContract = {
    alertes: [
      alert('promesse-a-juger', `${CAPTURE.file}#2`, { titre: 'Promesse B', fichier: CAPTURE.file, raison: 'à juger par un agent : la charge compte' }),
      alert('proposition-retro', `${CAPTURE.file}#3`, { titre: 'Proposition C', fichier: CAPTURE.file }),
      alert('promesse-ratee', `${CAPTURE.file}#1`, { titre: 'Promesse A', fichier: CAPTURE.file, raison: '1 pour un maximum de 0' }),
    ],
    nonMesure: [],
  };

  it('chacune sous son intertitre, juste après « Propositions à trancher », avec son mot et sa croix', async () => {
    serve(PROMESSES);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    expect(within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Propositions à trancher · 1',
      'Promesses ratées · 1',
      'Promesses à juger · 1',
    ]);
    const ratee = within(panel).getByRole('region', { name: 'Promesses ratées' });
    expect(ratee.textContent).toContain('promesse ratée');
    expect(ratee.textContent).toContain('1 pour un maximum de 0');
    expect(within(ratee).getByRole('button', { name: /^Fermer/ })).toBeTruthy();
    const ajuger = within(panel).getByRole('region', { name: 'Promesses à juger' });
    expect(ajuger.textContent).toContain('promesse à juger');
    expect(within(ajuger).getByRole('button', { name: /^Fermer/ })).toBeTruthy();
  });

  it('une promesse ouvre la page de sa rétro, par le fichier de sa capture', async () => {
    serve(PROMESSES);
    const onOpenTarget = vi.fn();
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={onOpenTarget} />);
    const panel = await openPanel();
    await userEvent.click(await within(panel).findByRole('button', { name: /^(?!Fermer).*Promesse A/ }));
    expect(onOpenTarget).toHaveBeenCalledWith({ kind: 'retro', file: CAPTURE.file, title: 'Rétro des sprints 29-30' });
  });
});

describe('AlertsBell — Échap', () => {
  it('ferme le panneau quand aucune confirmation n’est ouverte', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    await openPanel();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Alertes' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('avec une confirmation ouverte, un premier Échap l’annule, le second ferme le panneau', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    const panel = await openPanel();
    await userEvent.click(within(panel).getByRole('button', { name: 'Fermer l’alerte : Version A' }));
    expect(screen.getByRole('group', { name: 'Fermer l’alerte' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Fermer l’alerte' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Alertes' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
  });

  it('ne fait rien quand le panneau est fermé', async () => {
    serve(MIXED);
    render(<AlertsBell project={project} onOpenFiche={noop} onOpenTarget={noop} />);
    await screen.findByRole('button', { name: 'Alertes' });
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
  });
});
