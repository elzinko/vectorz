/**
 * La page Règles, ex-vue Loi (fiches 20261126170000109 et 20261209070145678) : « ce qui s'applique ici » — quatre compteurs, les règles en
 * vigueur avec leurs filtres, les paquets et leur état. Page en lecture ; jamais de faux zéro.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LawView } from './LawView.js';
import type { LawData, LawRule } from './lawModel.js';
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
  categorie: 'cat',
  fichier: `products/mega-city/rules/${id}.md`,
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee,
  ...over,
});
const regles: LawRule[] = [
  rule('clean-code/no-dead-code', 'partout', { niveau: 'MUST', bundles: ['base', 'dod'], verifieePar: ['ezk-reviewer'] }),
  rule('agent-ops/pipe-garde-le-code-de-sortie', 'partout', { titre: 'Une commande dont le code compte garde son statut', bundles: ['base'] }),
  rule('testing/philosophy', 'demarrage', {
    niveau: 'MUST',
    titre: 'Testing Philosophy',
    bundles: ['dod'],
    appliqueePar: ['agent:ezk-dev', 'agent:ezk-reviewer'],
  }),
  rule('docs/une-regle-rangee', 'rangee', { bundles: ['docs'] }),
  rule('docs/une-orpheline', 'orpheline'),
];
const objets: LawData['objets'] = ['base', 'dod', 'docs'].map((n) => ({
  id: `bundle:${n}`,
  type: 'bundle' as const,
  litSesRegles: false,
  regles: regles.filter((r) => r.bundles.includes(n)).map((r) => r.id),
}));
const law: LawData = {
  lois: { projet: { chemin: '.iamthelaw/ENTRY.md', installee: true } },
  comptes: { total: 5, partout: 2, projet: 0, demarrage: 1, citee: 0, rangee: 1, orpheline: 1 },
  regles,
  objets: [...objets, { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: false, regles: [] }],
};

function serve(body: unknown) {
  const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => body }) as Response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const renderLaw = async (data: LawData = law) => {
  const fetchMock = serve({ state: 'ok', law: data });
  render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} />);
  await screen.findByRole('table', { name: 'Règles en vigueur' });
  return fetchMock;
};
const rulesTable = () => screen.getByRole('table', { name: 'Règles en vigueur' });
const titles = () => within(rulesTable()).getAllByRole('row').slice(1).map((r) => r.querySelector('td')?.textContent);

describe('LawView — ce qui s’applique ici', () => {
  it('quatre compteurs tirés de la loi publiée, et le contrat du projet non publié', async () => {
    const fetchMock = await renderLaw();
    expect(fetchMock).toHaveBeenCalledWith(`/api/law/${project.name}`);
    const box = screen.getByLabelText("Ce qui s'applique ici");
    expect(within(box).getByLabelText('règles en vigueur : 3')).toBeTruthy();
    expect(within(box).getByLabelText('installées : 2')).toBeTruthy();
    expect(within(box).getByLabelText('propres au projet : 0')).toBeTruthy();
    expect(within(box).getByLabelText('paquets en vigueur : 2')).toBeTruthy();
    expect(within(box).getByText(/loi du projet : oui/)).toBeTruthy();
    expect(within(box).getByText(/profil non publié/)).toBeTruthy();
    expect(within(box).getByText(/Contrat du projet/).parentElement?.textContent).toContain('non publié');
  });

  it('une loi sans aucune règle publiée affiche « — », jamais 0', async () => {
    serve({ state: 'ok', law: { ...law, regles: [], objets: [] } });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} />);
    const box = await screen.findByLabelText("Ce qui s'applique ici");
    expect(within(box).getByLabelText('règles en vigueur : —')).toBeTruthy();
    expect(within(box).getByLabelText('installées : —')).toBeTruthy();
    expect(within(box).getByLabelText('paquets en vigueur : —')).toBeTruthy();
  });
});

describe('LawView — les règles en vigueur', () => {
  it('liste seulement les règles en vigueur, titre en clair, et dit « N ici · M au catalogue »', async () => {
    await renderLaw();
    expect(titles()).toEqual(['no dead code', 'Une commande dont le code compte garde son statut', 'Testing Philosophy']);
    expect(screen.getByText('3 ici · 5 au catalogue')).toBeTruthy();
  });

  it('chaque ligne dit niveau, réglé par, d’où, paquets et vérificateur', async () => {
    await renderLaw();
    const row = within(rulesTable()).getAllByRole('row')[3] as HTMLElement;
    const cells = [...row.querySelectorAll('td')].map((c) => c.textContent);
    expect(cells).toEqual(['Testing Philosophy', 'MUST', 'méthode', 'lue au démarrage par ezk-dev, ezk-reviewer', 'dod', 'méthode', '—']);
    const first = [...(within(rulesTable()).getAllByRole('row')[1] as HTMLElement).querySelectorAll('td')].map((c) => c.textContent);
    expect(first).toEqual(['no dead code', 'MUST', 'profil lié', 'installée', 'basedod', 'méthode', 'ezk-reviewer']);
  });

  it('aucun bouton Appliquer, Contrôler ou Ajouter : la page lit', async () => {
    await renderLaw();
    expect(screen.queryByRole('button', { name: /appliquer|contrôler|ajouter/i })).toBeNull();
  });

  it('le filtre « d’où » réduit la liste et le compteur dit « X sur N ici »', async () => {
    await renderLaw();
    await userEvent.click(screen.getByRole('button', { name: /^lues au démarrage · 1/ }));
    expect(titles()).toEqual(['Testing Philosophy']);
    expect(screen.getByText('1 sur 3 ici · 5 au catalogue')).toBeTruthy();
  });

  it('le filtre de niveau garde les MUST', async () => {
    await renderLaw();
    await userEvent.click(screen.getByRole('button', { name: 'MUST' }));
    expect(titles()).toEqual(['no dead code', 'Testing Philosophy']);
  });

  it('le filtre de paquet garde les règles du paquet', async () => {
    await renderLaw();
    await userEvent.click(within(screen.getByRole('group', { name: 'Paquet :' })).getByRole('button', { name: 'dod' }));
    expect(titles()).toEqual(['no dead code', 'Testing Philosophy']);
    expect(screen.getByText('2 sur 3 ici · 5 au catalogue')).toBeTruthy();
  });

  it('la recherche filtre sur le titre', async () => {
    await renderLaw();
    await userEvent.type(screen.getByLabelText('Rechercher une règle'), 'commande');
    expect(titles()).toEqual(['Une commande dont le code compte garde son statut']);
  });

  it('le filtre « Paquet » est une rangée de pastilles, sans liste déroulante', async () => {
    await renderLaw();
    expect(screen.queryByRole('combobox')).toBeNull();
    const group = within(screen.getByRole('group', { name: 'Paquet :' }));
    expect(group.getAllByRole('button').map((b) => b.textContent)).toEqual(['tous', 'base', 'dod']);
    await userEvent.click(group.getByRole('button', { name: 'base' }));
    expect(group.getByRole('button', { name: 'base' }).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(group.getByRole('button', { name: 'tous' }));
    expect(titles()).toHaveLength(3);
  });

  it('s’ouvre sur le paquet demandé (le lien de la page DoD)', async () => {
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} initialPaquet="dod" />);
    await screen.findByRole('table', { name: 'Règles en vigueur' });
    expect(titles()).toEqual(['no dead code', 'Testing Philosophy']);
    expect(screen.getByText('2 sur 3 ici · 5 au catalogue')).toBeTruthy();
  });

  it('trie les règles comme la maquette : installées, lues au démarrage, puis MUST avant SHOULD, puis identifiant', async () => {
    const mixte: LawData = {
      ...law,
      regles: [
        rule('z/dem-should', 'demarrage', { titre: 'dem should' }),
        rule('b/inst-should', 'partout', { titre: 'inst should b' }),
        rule('a/dem-must', 'demarrage', { niveau: 'MUST', titre: 'dem must' }),
        rule('a/inst-should', 'partout', { titre: 'inst should a' }),
        rule('c/inst-must', 'partout', { niveau: 'MUST', titre: 'inst must' }),
      ],
      objets: [],
    };
    await renderLaw(mixte);
    expect(titles()).toEqual(['inst must', 'inst should a', 'inst should b', 'dem must', 'dem should']);
  });

  it('« Annuaire de la méthode → » ouvre l’Annuaire', async () => {
    const onOpenAnnuaire = vi.fn();
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={onOpenAnnuaire} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Annuaire de la méthode →' }));
    expect(onOpenAnnuaire).toHaveBeenCalledTimes(1);
  });
});

describe('LawView — une seule page Règles : en vigueur ici, ou tout le catalogue (fiche 20261209070145678)', () => {
  const scopeTab = (name: RegExp) => screen.getByRole('tab', { name });

  it('la page s’appelle « Règles » et s’ouvre sur « En vigueur ici »', async () => {
    await renderLaw();
    expect(screen.getByRole('heading', { name: 'Règles' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Loi' })).toBeNull();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['En vigueur ici · 3', 'Tout le catalogue · 5']);
    expect(scopeTab(/^En vigueur ici/).getAttribute('aria-selected')).toBe('true');
    expect(titles()).toEqual(['no dead code', 'Une commande dont le code compte garde son statut', 'Testing Philosophy']);
  });

  it('les deux comptes du bouton sont ceux que publie la méthode, pas un recomptage de l’écran', async () => {
    await renderLaw({ ...law, comptes: { ...law.comptes, total: 99, partout: 10, demarrage: 20 } });
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['En vigueur ici · 30', 'Tout le catalogue · 99']);
  });

  it('« Tout le catalogue » montre toutes les règles avec leur effet ici ; les paquets restent en bas', async () => {
    await renderLaw();
    await userEvent.click(scopeTab(/^Tout le catalogue/));
    expect(scopeTab(/^Tout le catalogue/).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByRole('table', { name: 'Règles en vigueur' })).toBeNull();
    const catalogue = screen.getByRole('table', { name: 'Règles de la méthode' });
    const effets = within(catalogue)
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.querySelectorAll('td')[3]?.textContent);
    expect(effets).toEqual(["s'applique · lue partout", "s'applique · lue partout", "s'applique · lue au démarrage", 'paquet non pris', 'dans aucun paquet']);
    expect(screen.getByRole('table', { name: 'Paquets' })).toBeTruthy();
  });

  it('s’ouvre sur le catalogue filtré sur une catégorie (le lien d’une recette)', async () => {
    serve({ state: 'ok', law: { ...law, regles: regles.map((r) => (r.id.startsWith('docs/') ? { ...r, categorie: 'docs' } : r)) } });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} initialScope="catalogue" initialCategorie="docs" />);
    const catalogue = await screen.findByRole('table', { name: 'Règles de la méthode' });
    expect(within(catalogue).getAllByRole('row')).toHaveLength(3);
    expect((screen.getByLabelText('Catégorie') as HTMLSelectElement).value).toBe('docs');
  });

  it('sans règle publiée, le bouton ne montre aucun compte, jamais 0', async () => {
    serve({ state: 'ok', law: { ...law, regles: [], objets: [] } });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} />);
    await screen.findByLabelText("Ce qui s'applique ici");
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['En vigueur ici', 'Tout le catalogue']);
  });
});

describe('LawView — les paquets', () => {
  it('une ligne par paquet avec son état ici, de l’installé au disponible', async () => {
    await renderLaw();
    const table = screen.getByRole('table', { name: 'Paquets' });
    const rows = within(table).getAllByRole('row').slice(1).map((r) => [...r.querySelectorAll('td')].slice(0, 4).map((c) => c.textContent));
    expect(rows).toEqual([
      ['base', '2', 'profil lié', 'installé par la loi'],
      ['dod', '2', 'méthode', '2 règles sur 2 en vigueur'],
      ['docs', '1', '—', 'disponible'],
    ]);
  });

  it('« Ouvrir » déplie les règles du paquet sur place', async () => {
    await renderLaw();
    const table = screen.getByRole('table', { name: 'Paquets' });
    expect(within(table).queryByText('docs/une-regle-rangee')).toBeNull();
    await userEvent.click(within(table).getAllByRole('button', { name: 'Ouvrir' })[0] as HTMLElement);
    expect(within(table).getByRole('button', { name: 'no dead code' })).toBeTruthy();
  });

  it('le paquet dod : « Ouvrir » ouvre la page DoD au lieu de déplier', async () => {
    const onOpenObjet = vi.fn();
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={onOpenObjet} onOpenAnnuaire={() => {}} />);
    const table = await screen.findByRole('table', { name: 'Paquets' });
    const dodRow = within(table).getAllByRole('row').find((r) => r.querySelector('.chip.pk')?.textContent === 'dod') as HTMLElement;
    await userEvent.click(within(dodRow).getByRole('button', { name: 'Ouvrir' }));
    expect(onOpenObjet).toHaveBeenCalledWith({ kind: 'dod', id: 'dod', label: 'DoD' });
    expect(within(table).queryByRole('table', { name: 'Règles du paquet dod' })).toBeNull();
  });

  it('le nom d’une règle est du texte dans la liste : la ligne est la seule cible (fiche 20261129160038195)', async () => {
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={vi.fn()} onOpenAnnuaire={() => {}} />);
    const table = within(await screen.findByRole('table', { name: 'Règles en vigueur' }));
    const row = table.getByRole('row', { name: 'Ouvrir Testing Philosophy' });
    expectRowIsTheOnlyTarget(row, 'Testing Philosophy');
    expect(within(row).queryAllByRole('button')).toHaveLength(0);
  });

  it('la ligne d’une règle ouvre sa page ; dans le détail d’un paquet, son nom est un lien', async () => {
    const onOpenObjet = vi.fn();
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={onOpenObjet} onOpenAnnuaire={() => {}} />);
    await userEvent.click(await within(await screen.findByRole('table', { name: 'Règles en vigueur' })).findByRole('row', { name: 'Ouvrir Testing Philosophy' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'regle', id: 'testing/philosophy', label: 'Testing Philosophy' });
    await userEvent.click(within(screen.getByRole('table', { name: 'Paquets' })).getAllByRole('button', { name: 'Ouvrir' })[0] as HTMLElement);
    await userEvent.click(within(screen.getByRole('table', { name: 'Paquets' })).getByRole('button', { name: 'no dead code' }));
    expect(onOpenObjet).toHaveBeenLastCalledWith({ kind: 'regle', id: 'clean-code/no-dead-code', label: 'no dead code' });
  });
});

describe('LawView — jamais de faux chiffre', () => {
  it('la méthode ne répond pas : la raison, et aucun compteur', async () => {
    serve({ state: 'unavailable', reason: 'ezk a échoué (code 127)' });
    render(<LawView project={project} onOpenObjet={() => {}} onOpenAnnuaire={() => {}} />);
    await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('loi indisponible : ezk a échoué (code 127)'));
    expect(screen.queryByLabelText(/règles en vigueur/)).toBeNull();
  });
});

describe('LawView — la ligne d’une règle ouvre sa page (fiche 20261128124923433)', () => {
  it('un clic sur n’importe quelle cellule ouvre la règle ; Entrée sur la ligne aussi', async () => {
    const onOpenObjet = vi.fn();
    serve({ state: 'ok', law });
    render(<LawView project={project} onOpenObjet={onOpenObjet} onOpenAnnuaire={() => {}} />);
    await screen.findByLabelText("Ce qui s'applique ici");
    const row = within(rulesTable()).getAllByRole('row')[1] as HTMLElement;
    await userEvent.click(within(row).getAllByRole('cell')[2] as HTMLElement);
    expect(onOpenObjet).toHaveBeenCalledTimes(1);
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpenObjet).toHaveBeenCalledTimes(2);
  });
});
