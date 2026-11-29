/**
 * Les pages Rétros et Une rétro (fiche 20260826072532537) : la liste des rétros capturées, plus récente
 * d'abord, avec leurs propositions et les décisions du PO ; la page d'une rétro ; jamais de faux zéro ;
 * une capture sans proposition s'affiche en mode dégradé ; aucun bouton sans geste côté méthode.
 */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectRowIsTheOnlyTarget } from './testing/singleTarget.js';
import { RetrosView } from './RetrosView.js';
import { type RetroAction, type RetroCapture, proposalsPhrase } from './retroCaptures.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, SprintSummary } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = { ...(BOARD_DATA.vectorz as BoardProject), name: 'samplerz' };

const action = (over: Partial<RetroAction> = {}): RetroAction => ({
  proposition: 'Vérifier avant de citer',
  kind: 'regle',
  by: ['architecture'],
  status: '⏳',
  decision: '',
  ...over,
});

const capture = (over: Partial<RetroCapture> = {}): RetroCapture => ({
  file: 'docs/captures/2026-11-04-retro-sprints-29-30.md',
  date: '2026-11-04',
  theme: 'Rétro des sprints 29-30',
  scope: 'Les sprints 29 et 30 du run autonome',
  participants: ['dev', 'po'],
  actions: [
    action({ proposition: 'Reconnaître le dossier jetable', status: '❌', decision: 'Écartée : pas utile', date: '2026-11-05' }),
    action({ proposition: 'Préparer sans coder' }),
    action({ proposition: 'Déclarer un RECIPE.md' }),
  ],
  ...over,
});

/**
 * Le daemon : les captures sur `/api/retros/…`, et le texte d'une capture sur `/api/file/…` quand `files` le
 * donne ; sans texte pour ce chemin, la lecture gardée refuse comme un fichier introuvable.
 */
const serve = (captures: RetroCapture[], problems: unknown[] = [], files: Record<string, string> = {}) => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.startsWith('/api/file/')) {
      const path = new URL(url, 'http://x').searchParams.get('path') ?? '';
      const text = files[path];
      return text === undefined
        ? { status: 404, json: async () => ({ message: 'fichier introuvable' }) }
        : { status: 200, json: async () => ({ name: path.split('/').pop(), text }) };
    }
    return { status: 200, json: async () => ({ state: 'ok', retros: { captures, problems } }) };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const CAPTURE_TEXT = `---
type: retro
---

**En clair :** les sprints 29 et 30 ont livré trois fiches. Trois propositions attendent.

## 1 · Les faits de départ

- Trois stories livrées en local
- Une gate dans un dossier jetable

## 2 · Tour 1 — chaque lentille propose

Quatre agents ont travaillé chacun de leur côté.

## 3 · Décisions du PO

Le run s'est arrêté : les propositions attendent.
`;
const FILE = 'docs/captures/2026-11-04-retro-sprints-29-30.md';

const sprintOf = (slug: string, over: Partial<SprintSummary> = {}): SprintSummary => ({
  slug,
  fichier: `docs/sprints/2026-11-04-sprint-${slug}.md`,
  jour: '2026-11-04',
  fin: null,
  dureeMs: null,
  tokens: null,
  livrees: [],
  blocages: 0,
  ...over,
});
const SPRINT_A = sprintOf('recettes-par-projet', { numero: 29, but: 'Les recettes', retro: FILE });

/** La vue pilotée comme Board la pilote : la page ouverte vit dans le parent. */
function Harness({
  onFocus,
  onOpenFile,
  onOpenSprint,
  withProject = project,
}: {
  onFocus?: (f: unknown) => void;
  onOpenFile?: (path: string) => void;
  onOpenSprint?: (slug: string) => void;
  withProject?: BoardProject;
}): JSX.Element {
  const [open, setOpen] = useState<{ file: string; title: string } | null>(null);
  return (
    <RetrosView
      project={withProject}
      onOpenFile={onOpenFile}
      onOpenSprint={onOpenSprint}
      openFile={open?.file ?? null}
      onOpenChange={(f) => {
        onFocus?.(f);
        setOpen(f);
      }}
    />
  );
}

describe('proposalsPhrase', () => {
  it('compte les propositions par état, sans écrire de zéro', () => {
    const c = capture();
    expect(proposalsPhrase(c.actions)).toBe('3 propositions · 1 écartée par le PO · 2 en attente');
    expect(proposalsPhrase([action({ status: '✅', decision: 'ok', date: '2026-11-05' })])).toBe('1 proposition · 1 adoptée');
    expect(proposalsPhrase([])).toBe('propositions non publiées');
  });
});

describe('RetrosView — la liste', () => {
  it('liste les rétros, la plus récente d’abord, avec date, comptes et décisions du PO', async () => {
    serve([
      capture({ file: 'docs/captures/2026-07-18-retro-a.md', date: '2026-07-18', theme: 'Cinq sprints', actions: [] }),
      capture(),
    ]);
    render(<Harness />);
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getByText('Rétro des sprints 29-30')).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByText(/2026-11-04/)).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByText(/3 propositions · 1 écartée par le PO · 2 en attente/)).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByText('1 décision PO')).toBeTruthy();
    expect(within(items[0] as HTMLElement).getByText(/sprints non tracés/)).toBeTruthy();
    expect(within(items[1] as HTMLElement).getByText('Cinq sprints')).toBeTruthy();
  });

  it('une rétro sans proposition : mode dégradé, pas de « 0 décision »', async () => {
    serve([capture({ actions: [] })]);
    render(<Harness />);
    const item = (await screen.findAllByRole('listitem'))[0] as HTMLElement;
    expect(within(item).getByText(/propositions non publiées/)).toBeTruthy();
    expect(within(item).queryByText(/décision/)).toBeNull();
  });

  it('« Afficher plus » ajoute des lignes, le compteur dit combien sont montrées', async () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      capture({ file: `docs/captures/2026-10-${String(i + 1).padStart(2, '0')}-retro-x.md`, date: `2026-10-${String(i + 1).padStart(2, '0')}`, theme: `Rétro ${i + 1}` }),
    );
    serve(many);
    render(<Harness />);
    await screen.findAllByRole('listitem');
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByText('20 sur 25 rétros')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher plus' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(25);
    expect(screen.getByText('25 rétros')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Afficher plus' })).toBeNull();
  });

  it('« Lancer une rétro » n’existe que si la méthode publie des sprints à cocher', async () => {
    serve([capture()]);
    render(<Harness withProject={{ ...project, lastSprints: undefined }} />);
    await screen.findAllByRole('listitem');
    expect(screen.queryByRole('button', { name: 'Lancer une rétro' })).toBeNull();
  });

  it('une capture qui nomme ses sprints les montre en pastilles ; sans sprints, « sprints non tracés »', async () => {
    serve([capture({ sprints: ['recettes-par-projet', 'inconnu'] }), capture({ file: 'docs/captures/2026-07-18-retro-a.md', date: '2026-07-18', theme: 'Ancienne' })]);
    render(<Harness withProject={{ ...project, lastSprints: [SPRINT_A] }} />);
    const [recent, ancienne] = await screen.findAllByRole('listitem');
    expect(within(recent as HTMLElement).getByText('S29')).toBeTruthy();
    expect(within(recent as HTMLElement).getByText('inconnu')).toBeTruthy();
    expect(within(recent as HTMLElement).queryByText(/non tracés/)).toBeNull();
    expect(within(ancienne as HTMLElement).getByText(/sprints non tracés/)).toBeTruthy();
  });

  it('les pastilles mènent à la page du sprint ; le bouton « Lancer une rétro » est à droite, avant le « i »', async () => {
    const onOpenSprint = vi.fn();
    serve([capture({ sprints: ['recettes-par-projet'] })]);
    const { container } = render(<Harness onOpenSprint={onOpenSprint} withProject={{ ...project, lastSprints: [SPRINT_A] }} />);
    await userEvent.click(await screen.findByRole('button', { name: 'S29' }));
    expect(onOpenSprint).toHaveBeenCalledWith('recettes-par-projet');
    const head = container.querySelector('.vh') as HTMLElement;
    const kids = Array.from(head.children);
    expect(kids[0]?.tagName).toBe('H2');
    expect(kids[1]?.className).toBe('ibtn');
    expect(kids[2]?.className).toBe('sp');
    expect(within(kids[2] as HTMLElement).getByRole('button', { name: 'Lancer une rétro' })).toBeTruthy();
  });

  it('dit pourquoi quand le daemon ne peut pas lire les rétros', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ state: 'unavailable', reason: 'ezk trop ancien' }) })));
    render(<Harness />);
    expect(await screen.findByText(/rétros indisponible : ezk trop ancien/)).toBeTruthy();
  });
});

describe('RetrosView — la page d’une rétro', () => {
  it('ouvre la page : propositions avec leur état, périmètre, sprints non tracés, fichier de la capture', async () => {
    const onFocus = vi.fn();
    serve([capture()]);
    render(<Harness onFocus={onFocus} />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
    expect(onFocus).toHaveBeenCalledWith({ file: 'docs/captures/2026-11-04-retro-sprints-29-30.md', title: 'Rétro des sprints 29-30' });
    expect(screen.getByRole('heading', { name: 'Rétro des sprints 29-30' })).toBeTruthy();
    const props = within(screen.getByRole('region', { name: 'Propositions' }));
    expect(props.getAllByText('écartée')).toHaveLength(1);
    expect(props.getAllByText('en attente')).toHaveLength(2);
    expect(props.getByText(/Écartée : pas utile/)).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Capture' })).getByText('Les sprints 29 et 30 du run autonome')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Sprints relus' })).getByText(/sprints non tracés/)).toBeTruthy();
    expect(screen.getByText('docs/captures/2026-11-04-retro-sprints-29-30.md')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Lancer/ })).toBeNull();
  });

  it('« Précédente » mène à la rétro d’avant ; la plus ancienne n’en a pas', async () => {
    serve([capture({ file: 'docs/captures/2026-07-18-retro-a.md', date: '2026-07-18', theme: 'Cinq sprints' }), capture()]);
    render(<Harness />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cinq sprints' }));
    expect(screen.getByRole('heading', { name: 'Cinq sprints' })).toBeTruthy();
    expect(screen.queryByText('Précédente')).toBeNull();
  });

  it('une capture sans proposition : mode dégradé avec le défaut de lisibilité publié', async () => {
    serve([capture({ actions: [] })], [{ file: 'docs/captures/2026-11-04-retro-sprints-29-30.md', where: 'actions', message: 'tableau absent' }]);
    render(<Harness />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
    const props = within(screen.getByRole('region', { name: 'Propositions' }));
    expect(props.getByText(/aucune proposition publiée/)).toBeTruthy();
    expect(props.getByText(/tableau absent/)).toBeTruthy();
    expect(screen.getByText('docs/captures/2026-11-04-retro-sprints-29-30.md')).toBeTruthy();
  });

  it('un champ vide n’est pas un zéro : périmètre vide = « non publié »', async () => {
    serve([capture({ scope: '' })]);
    render(<Harness />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
    const row = within(screen.getByRole('region', { name: 'Capture' })).getByText('Périmètre').parentElement as HTMLElement;
    expect(within(row).getByText('non publié')).toBeTruthy();
  });
});

describe('RetrosView — la capture lue dans son fichier (fiche 20261128094701657)', () => {
  const open = async (files: Record<string, string>, over: Partial<RetroCapture> = {}, extra: Parameters<typeof Harness>[0] = {}): Promise<void> => {
    serve([capture(over)], [], files);
    render(<Harness {...extra} />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
  };
  const headings = (): string[] => screen.getAllByRole('heading', { level: 3 }).map((h) => (h.textContent ?? '').replace(/i$/, ''));

  it('montre « En clair », « Les faits de départ » et « Déroulé » quand la capture les contient, avant et après les propositions comme la maquette', async () => {
    await open({ [FILE]: CAPTURE_TEXT });
    expect(await screen.findByText(/ont livré trois fiches/)).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Les faits de départ' })).getByText('Une gate dans un dossier jetable')).toBeTruthy();
    const deroule = within(screen.getByRole('region', { name: 'Déroulé' }));
    expect(deroule.getByText('Tour 1 — chaque lentille propose')).toBeTruthy();
    expect(deroule.getByText('Quatre agents ont travaillé chacun de leur côté.')).toBeTruthy();
    expect(deroule.getByText('Décisions du PO')).toBeTruthy();
    expect(headings()).toEqual(['En clair', expect.stringMatching(/^Propositions/), 'Les faits de départ', 'Déroulé', 'Sprints relus', 'Capture']);
  });

  it('une capture sans ces sections n’affiche ni bloc vide ni texte inventé', async () => {
    await open({ [FILE]: '---\ntype: retro\n---\n\nUn texte libre sans section.\n' });
    await screen.findByRole('region', { name: 'Capture' });
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(headings().map((h) => h.replace(/ —.*/, ''))).toEqual(['Propositions', 'Sprints relus', 'Capture']);
  });

  it('un fichier illisible donne « non publié » avec la raison, sans les trois blocs', async () => {
    await open({});
    expect(await screen.findByText(/non publié : fichier introuvable/)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'En clair' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Déroulé' })).toBeNull();
  });

  it('« Afficher » ouvre la capture rendue ; « Précédente » mène à la rétro d’avant', async () => {
    const onOpenFile = vi.fn();
    serve([capture({ file: 'docs/captures/2026-07-18-retro-a.md', date: '2026-07-18', theme: 'Cinq sprints' }), capture()], [], { [FILE]: CAPTURE_TEXT });
    render(<Harness onOpenFile={onOpenFile} />);
    await userEvent.click(await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' }));
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));
    expect(onOpenFile).toHaveBeenCalledWith(FILE, undefined);
    await userEvent.click(screen.getByRole('button', { name: 'Cinq sprints' }));
    expect(screen.getByRole('heading', { name: 'Cinq sprints' })).toBeTruthy();
  });

  it('aucun bouton « Trancher » : sans commande côté méthode, la ligne dit que la décision s’écrit dans la capture', async () => {
    await open({ [FILE]: CAPTURE_TEXT });
    await screen.findByText(/ont livré trois fiches/);
    expect(screen.queryByRole('button', { name: /Trancher/ })).toBeNull();
    const props = within(screen.getByRole('region', { name: 'Propositions' }));
    expect(props.getAllByText(/la décision s’écrit dans la capture/)).toHaveLength(2);
    expect(screen.getByText('2 décisions PO en attente')).toBeTruthy();
  });

  it('« Sprints relus » liste les sprints de l’en-tête de la capture, chacun menant à sa page', async () => {
    const onOpenSprint = vi.fn();
    const sprintsProject = { ...project, lastSprints: [SPRINT_A, sprintOf('autre-sprint', { jour: '2026-11-05' })] };
    await open({ [FILE]: CAPTURE_TEXT }, { sprints: ['recettes-par-projet'] }, { onOpenSprint, withProject: sprintsProject });
    const relus = within(screen.getByRole('region', { name: 'Sprints relus' }));
    await userEvent.click(relus.getByRole('button', { name: 'Sprint 29 — Les recettes' }));
    expect(onOpenSprint).toHaveBeenCalledWith('recettes-par-projet');
    expect(relus.queryByText('autre-sprint')).toBeNull();
    expect(relus.getByRole('heading').textContent).toContain('1');
  });

  it('un texte de capture qui écrit le nom d’un sprint ne le fait pas relire : seul l’en-tête compte', async () => {
    const sprintsProject = { ...project, lastSprints: [SPRINT_A] };
    await open({ [FILE]: CAPTURE_TEXT }, { scope: 'relit le sprint recettes-par-projet du 4 nov.' }, { withProject: sprintsProject });
    const relus = within(screen.getByRole('region', { name: 'Sprints relus' }));
    expect(relus.queryByRole('button', { name: /recettes/i })).toBeNull();
    expect(relus.getByText(/sprints non tracés/)).toBeTruthy();
  });

  it('un sprint cité mais absent de la liste publiée garde son slug, sans lien', async () => {
    await open({ [FILE]: CAPTURE_TEXT }, { sprints: ['disparu'] }, { onOpenSprint: vi.fn() });
    const relus = within(screen.getByRole('region', { name: 'Sprints relus' }));
    expect(relus.getByText('disparu')).toBeTruthy();
    expect(relus.queryByRole('button', { name: 'disparu' })).toBeNull();
  });
});

describe('RetrosView — la ligne entière ouvre la rétro (fiche 20261128124923433)', () => {
  it('un clic sur la date ouvre la page, Entrée sur la ligne aussi', async () => {
    serve([capture()]);
    const onFocus = vi.fn();
    render(<Harness onFocus={onFocus} />);
    const item = await screen.findByRole('listitem');
    await userEvent.click(within(item).getByText(/2026-11-04/));
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('la ligne s’atteint au clavier', async () => {
    serve([capture()]);
    const onFocus = vi.fn();
    render(<Harness onFocus={onFocus} />);
    const item = await screen.findByRole('listitem');
    item.focus();
    await userEvent.keyboard('{Enter}');
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('le thème d’une rétro est du texte : la ligne est la seule cible ; les sprints relus gardent leur lien propre (fiche 20261129160038195)', async () => {
    serve([capture()]);
    render(<Harness />);
    const item = await screen.findByRole('listitem', { name: 'Ouvrir Rétro des sprints 29-30' });
    expectRowIsTheOnlyTarget(item, 'Rétro des sprints 29-30');
    for (const button of within(item).queryAllByRole('button')) expect(button.className).toContain('spr');
  });
});
