/**
 * La cloche d'alertes de l'en-tête (fiche 20261126170000112) : une ligne par alerte publiée par la méthode
 * (`ezk now --json`), le compteur égal au nombre publié, ce que la méthode ne mesure pas, jamais de faux
 * zéro : sans contrat, la cloche dit « non publié ». Aucune alerte n'est calculée côté écran.
 */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlertsBell } from './AlertsBell.js';
import type { NowAlert, NowContract } from './nowAlerts.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const alert = (over: Partial<NowAlert> = {}): NowAlert => ({
  type: 'fiche-bloquee',
  id: '20990101000000003',
  titre: 'Bloquée',
  raison: 'panel',
  decision: 'attend un panel adverse',
  fichier: 'features/20990101000000003_bloquee.md',
  date: '2026-11-01',
  ...over,
});

const ficheId = '20990101000000003';
const project = {
  ...(BOARD_DATA.vectorz as BoardProject),
  name: 'samplerz',
  fiches: { [ficheId]: {} as FicheDetail },
};

const serve = (now: NowContract) => {
  const fetchMock = vi.fn(async (_url: string) => ({ status: 200, json: async () => ({ state: 'ok', now }) }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const serveUnavailable = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ status: 200, json: async () => ({ state: 'unavailable', reason: 'ezk trop ancien' }) })),
  );

const NON_MESURE = ['Sprints clos sans rétro : pas encore calculables.'];

describe('AlertsBell', () => {
  it('le compteur égale le nombre d’alertes publiées', async () => {
    serve({
      alertes: [alert(), alert({ type: 'idee-a-groomer', id: '2' }), alert({ type: 'version-a-poser', id: 'v1.5.0' })],
      nonMesure: NON_MESURE,
    });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    expect(await screen.findByText('3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Alertes' })).toBeTruthy();
  });

  it('une alerte par ligne : type en mots, titre, raison et décision attendue', async () => {
    serve({
      alertes: [
        alert(),
        alert({ type: 'proposition-retro', id: 'docs/captures/x.md#2', titre: 'Nommer chaque lancement', raison: 'proposition de rétro en attente', decision: 'accepter ou refuser', fichier: 'docs/captures/x.md', date: '' }),
      ],
      nonMesure: NON_MESURE,
    });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    const panel = screen.getByRole('dialog', { name: 'Alertes' });
    const rows = within(panel).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    // Rangées par type : la proposition à trancher passe avant la fiche bloquée.
    expect(within(rows[1] as HTMLElement).getByText(/fiche bloquée/)).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('Bloquée')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('attend un panel')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText(/attend un panel adverse/)).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText(/rétro à décider/)).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText('Nommer chaque lancement')).toBeTruthy();
  });

  it('dit en mots ce que la méthode ne mesure pas, sans le compter comme zéro alerte', async () => {
    serve({ alertes: [alert()], nonMesure: NON_MESURE });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    const panel = screen.getByRole('dialog', { name: 'Alertes' });
    expect(within(panel).getByText(/Pas mesuré/i)).toBeTruthy();
    expect(within(panel).getByText(NON_MESURE[0] as string)).toBeTruthy();
  });

  it('une alerte qui vise une fiche connue ouvre la fiche ; les autres n’ont pas de lien', async () => {
    serve({
      alertes: [alert({ id: ficheId }), alert({ type: 'question-session', id: 'q1', titre: 'Une question', fichier: '' })],
      nonMesure: [],
    });
    const onOpenFiche = vi.fn();
    render(<AlertsBell project={project} onOpenFiche={onOpenFiche} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    const rows = within(screen.getByRole('dialog', { name: 'Alertes' })).getAllByRole('listitem');
    await userEvent.click(within(rows[1] as HTMLElement).getByRole('button', { name: /^(?!Fermer).*Bloquée/ }));
    expect(onOpenFiche).toHaveBeenCalledWith(ficheId);
    expect(screen.queryByRole('dialog', { name: 'Alertes' })).toBeNull();
    expect(within(rows[0] as HTMLElement).queryByRole('button', { name: /^(?!Fermer)/ })).toBeNull();
  });

  it('chaque alerte porte une croix ; un clic MONTRE la commande et ne lance rien', async () => {
    const fetchMock = serve({ alertes: [alert(), alert({ type: 'version-a-poser', id: 'v1.5.0', titre: 'v1.5.0' })], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.getAllByRole('button', { name: /^Fermer l’alerte/ })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer l’alerte : v1.5.0' }));
    const confirm = within(screen.getByRole('group', { name: 'Fermer l’alerte' }));
    expect(confirm.getByText('ezk now close version-a-poser v1.5.0')).toBeTruthy();
    expect(confirm.getByText(/ezk now reopen version-a-poser v1.5.0/)).toBeTruthy();
    expect(confirm.getByText(/samplerz/)).toBeTruthy();
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/now/close')).toHaveLength(0);
  });

  it('Échap annule la confirmation sans rien lancer', async () => {
    const fetchMock = serve({ alertes: [alert()], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    await userEvent.click(screen.getByRole('button', { name: /^Fermer l’alerte/ }));
    expect(screen.getByRole('group', { name: 'Fermer l’alerte' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Fermer l’alerte' })).toBeNull();
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/now/close')).toHaveLength(0);
  });

  it('le pied dit combien d’alertes sont fermées et comment les rouvrir ; rien à 0 ou non publié', async () => {
    serve({ alertes: [alert()], nonMesure: [], fermees: 3 });
    const { unmount } = render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.getByText(/3 alertes fermées · se rouvrent avec/).textContent).toContain('ezk now reopen <type> <id>');
    unmount();
    for (const fermees of [0, null, undefined]) {
      serve({ alertes: [alert()], nonMesure: [], fermees });
      const view = render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
      await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
      expect(screen.queryByText(/alertes? fermées?/)).toBeNull();
      view.unmount();
    }
  });

  it('une fermeture ne compte jamais deux fois : ni avant ni après la relecture par la méthode', async () => {
    // Le serveur compte la fermeture dès qu'elle est faite : la relecture publie une alerte de moins, une fermée de plus.
    let now: NowContract = { alertes: [alert({ type: 'version-a-poser', id: 'v1.5.0', titre: 'v1.5.0' }), alert({ type: 'version-a-poser', id: 'v1.6.0', titre: 'v1.6.0' })], nonMesure: [], fermees: 2 };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/now/close') {
          now = { alertes: [alert({ type: 'version-a-poser', id: 'v1.6.0', titre: 'v1.6.0' })], nonMesure: [], fermees: 3 };
          return { ok: true, status: 200, json: async () => ({}) };
        }
        return { status: 200, json: async () => ({ state: 'ok', now }) };
      }),
    );
    const view = render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.getByText(/2 alertes fermées/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer l’alerte : v1.5.0' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    // Avant la relecture : le compte publié (2) plus la fermeture que la méthode n'a pas encore vue.
    await waitFor(() => expect(screen.getByText(/3 alertes fermées/)).toBeTruthy());
    // La cloche relit (changement de projet puis retour) : la méthode compte maintenant la fermeture.
    view.rerender(<AlertsBell project={{ ...project, name: 'autre' }} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    view.rerender(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Fermer l’alerte/ })).toHaveLength(1));
    expect(screen.getByText(/3 alertes fermées/)).toBeTruthy();
    expect(screen.queryByText(/4 alertes fermées/)).toBeNull();
  });

  it('une demande de rétro n’a pas de croix : elle ne se ferme pas, elle sort quand une rétro la joue', async () => {
    serve({
      alertes: [alert(), alert({ type: 'retro-demandee', id: 'demande-1', titre: 'Rétro demandée : a', raison: 'rétro demandée, en attente d’une session', fichier: '', sprints: ['a'] })],
      nonMesure: [],
    });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.getByText('Rétro demandée : a')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Fermer l’alerte/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Fermer l’alerte : Rétro demandée : a' })).toBeNull();
  });

  it('la raison d’une fiche bloquée est dite en français, pas en mot brut', async () => {
    serve({ alertes: [alert({ raison: 'deferred' })], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.queryByText('deferred')).toBeNull();
    expect(screen.getByText('différée')).toBeTruthy();
  });

  it('« Annuler » ne lance rien et garde l’alerte', async () => {
    const fetchMock = serve({ alertes: [alert()], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    await userEvent.click(screen.getByRole('button', { name: /^Fermer l’alerte/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('group', { name: 'Fermer l’alerte' })).toBeNull();
    expect(screen.getByText('Bloquée')).toBeTruthy();
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/now/close')).toHaveLength(0);
  });

  it('« Confirmer » envoie { projet, type, id } au serveur local ; l’alerte disparaît et le compteur baisse', async () => {
    const calls: Array<[string, RequestInit | undefined]> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push([url, init]);
        return url === '/api/now/close'
          ? { ok: true, status: 200, json: async () => ({ ok: true }) }
          : { status: 200, json: async () => ({ state: 'ok', now: { alertes: [alert(), alert({ type: 'idee-a-groomer', id: '2', titre: 'Idée' })], nonMesure: [] } }) };
      }),
    );
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(await screen.findByText('2', { selector: '.bcount' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer l’alerte : Bloquée' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    await waitFor(() => expect(screen.queryByText('Bloquée')).toBeNull());
    const [, init] = calls.find(([url]) => url === '/api/now/close') as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ projet: 'samplerz', type: 'fiche-bloquee', id: '20990101000000003' });
    expect(screen.getByText('Idée')).toBeTruthy();
    expect(screen.getByText('1', { selector: '.bcount' })).toBeTruthy();
  });

  it('un refus du serveur est dit, et l’alerte reste', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/now/close'
          ? { ok: false, status: 400, json: async () => ({ ok: false, error: "refusé : fiche-bloquee 9 n'est pas une alerte publiée" }) }
          : { status: 200, json: async () => ({ state: 'ok', now: { alertes: [alert()], nonMesure: [] } }) },
      ),
    );
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    await userEvent.click(screen.getByRole('button', { name: /^Fermer l’alerte/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/n'est pas une alerte publiée/);
    expect(screen.getByText('Bloquée')).toBeTruthy();
    expect(screen.getByText('1', { selector: '.bcount' })).toBeTruthy();
  });

  it('un contrat publié sans alerte : pas de chiffre, le panneau le dit', async () => {
    serve({ alertes: [], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Alertes' }));
    expect(screen.getByText(/aucune alerte publiée/i)).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('sans contrat : « non publié », jamais 0', async () => {
    serveUnavailable();
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    expect(await screen.findByText('non publié')).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('demande le contrat du projet au daemon', async () => {
    const fetchMock = serve({ alertes: [], nonMesure: [] });
    render(<AlertsBell project={project} onOpenFiche={() => undefined} onOpenTarget={() => undefined} />);
    await screen.findByRole('button', { name: 'Alertes' });
    expect(fetchMock).toHaveBeenCalledWith('/api/now/samplerz');
  });
});
