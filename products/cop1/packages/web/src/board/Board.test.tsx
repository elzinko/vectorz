import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderBoardOn } from './testing/renderBoard.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardData, BoardProject } from './types.js';
import { openAnnuaire } from './testing/openAnnuaire.js';

afterEach(cleanup);

/** Le projet vectorz avec une session en cours dont le lancement est le run « r1 » de l'échantillon. */
const vectorz = BOARD_DATA.vectorz as BoardProject;
const WITH_SESSION: BoardData = {
  ...BOARD_DATA,
  vectorz: {
    ...vectorz,
    plan: { state: 'ok' },
    pilotage: { milestones: [], sessions: [] },
    chantiers: [
      {
        key: 'r1',
        name: 'r1',
        state: 'live',
        age: 'il y a 12 min',
        merged: [],
        sessions: [{ id: 's1', label: 'claude/cadrage', state: 'live', events: [{ when: 'il y a 12 min', kind: 'lancement', title: 'Run démarré' }] }],
      },
    ],
  },
};

describe('Board — la coque', () => {
  it("affiche la marque et la version étiquetée du projet, plus celle du paquet", async () => {
    await renderBoardOn();
    expect(screen.getByText('Mission control')).toBeTruthy();
    expect(screen.queryByText('v0.17.0')).toBeNull();
  });

  it('ouvre sur la vue d’ensemble du projet par défaut (vectorz)', async () => {
    await renderBoardOn();
    expect(screen.getByText("Vue d'ensemble — vectorz")).toBeTruthy();
    const overviewNav = screen.getByRole('button', { name: "Vue d'ensemble" });
    expect(overviewNav.getAttribute('aria-current')).toBe('page');
  });

  it('le menu : Global ne garde que Projets, puis Projet jusqu’à Recettes (fiches 20261128093846641, 20261201120000302 et 20261212140709423)', async () => {
    await renderBoardOn();
    const nav = screen.getByRole('navigation', { name: 'Navigation du board' });
    expect([...nav.querySelectorAll('.grp')].map((g) => g.textContent)).toEqual(['Global', 'Projet · vectorz']);
    const entries = [...nav.querySelectorAll('button .lbl')].map((l) => l.textContent);
    expect(entries).toEqual([
      'Projets',
      "Vue d'ensemble",
      'Objectifs',
      'Fiches',
      'Sprints',
      'Sessions',
      'Rétros',
      'Mesures',
      'Versions',
      'Process',
      'Règles',
      'Configuration',
      'Recettes',
    ]);
    // Ni « Cartes », ni bloc « Archives », ni lien « v1 / archives ».
    expect(nav.textContent).not.toMatch(/Cartes|Archives|archives/);
    expect(nav.querySelector('a')).toBeNull();
    // Le menu ne nomme pas la méthode : ni groupe « Méthode », ni « mega-city ».
    expect(nav.textContent).not.toMatch(/Méthode\b(?! de)|mega-city/);
  });

  it('le menu n’a pas d’icônes, comme la maquette ; l’entrée active se repère par aria-current (fiche 20261128124923433)', async () => {
    await renderBoardOn();
    const nav = screen.getByRole('navigation', { name: 'Navigation du board' });
    expect(nav.querySelector('.ic')).toBeNull();
    for (const button of nav.querySelectorAll('button')) {
      expect(button.textContent).toBe(button.getAttribute('title'));
    }
    expect(nav.querySelector('button[aria-current="page"]')?.textContent).toBe("Vue d'ensemble");
  });

  it('l’Annuaire n’est plus au menu ; il est l’onglet « L’annuaire » de Process, sous le fil « Process › L’annuaire » (fiche 20261201120000302)', async () => {
    await renderBoardOn();
    expect(screen.queryByRole('button', { name: 'Annuaire de la méthode' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Process' }));
    expect(screen.getByRole('tab', { name: 'Le déroulé' }).getAttribute('aria-selected')).toBe('true');
    await userEvent.click(screen.getByRole('tab', { name: 'L’annuaire' }));
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent).toBe('Projets › vectorz › Process › L’annuaire');
    const menu = within(screen.getByRole('navigation', { name: 'Navigation du board' }));
    expect(menu.getByRole('button', { name: 'Process' }).getAttribute('aria-current')).toBe('page');
    // Le menu Process ramène au déroulé.
    await userEvent.click(menu.getByRole('button', { name: 'Process' }));
    expect(screen.getByRole('tab', { name: 'Le déroulé' }).getAttribute('aria-selected')).toBe('true');
  });

  it('le lien « Documentation » reste en pied de page', async () => {
    await renderBoardOn();
    expect(screen.getByText('Documentation')).toBeTruthy();
  });

  it('route vers les pages Objectifs et Versions (fiches 20261124111115865, 20261124111115783)', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: 'Objectifs' }));
    expect(screen.getByRole('heading', { name: 'Objectifs' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Versions' }));
    expect(screen.getByRole('heading', { name: 'Versions' })).toBeTruthy();
  });

  it('route vers la vue Process : plus de coquille « tranche à venir » (fiche 20261102123552183)', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: 'Process' }));
    expect(screen.getByRole('heading', { name: 'Process' })).toBeTruthy();
    expect(screen.queryByText('tranche à venir')).toBeNull();
  });

  it('la Carte de la méthode s’ouvre depuis l’Annuaire, et son fil d’Ariane y ramène (fiche 20261128093846641)', async () => {
    await renderBoardOn();
    await openAnnuaire();
    await userEvent.click(screen.getByRole('button', { name: 'Carte de la méthode' }));
    expect(screen.getByRole('heading', { name: /^Carte de la méthode — / })).toBeTruthy();
    const crumb = screen.getByRole('navigation', { name: "Fil d'Ariane" });
    expect(crumb.textContent).toBe('Projets › vectorz › Process › L’annuaire › Carte de la méthode');
    await userEvent.click(within(crumb).getByRole('button', { name: 'L’annuaire' }));
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
  });

  describe('le Catalogue des recettes (fiche 20261129163317140)', () => {
    const rec = (id: string, over: Record<string, unknown> = {}) => ({
      id,
      title: `Recette ${id}`,
      makes: `fabrique ${id}`,
      status: 'ready',
      source: 's',
      dir: `recipes/${id}.md`,
      complete: true,
      missing: [],
      ...over,
    });
    const serveRecipes = () =>
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) => ({
          ok: true,
          status: 200,
          json: async () => {
            if (!url.startsWith('/api/recipes/')) return BOARD_DATA;
            if (url.split('/').length > 4) return { state: 'unavailable', reason: 'page non servie ici' };
            return { state: 'ok', recipes: { catalogue: Array.from({ length: 9 }, (_, i) => rec(`r${i}`)), projet: [], comptes: null } };
          },
        })),
      );
    const crumb = () => screen.getByRole('navigation', { name: "Fil d'Ariane" });

    it('s’ouvre depuis l’Annuaire, et son fil d’Ariane y ramène', async () => {
      await renderBoardOn();
      serveRecipes();
      await openAnnuaire();
      await userEvent.click(screen.getByRole('button', { name: 'Catalogue des recettes' }));
      expect(await screen.findByRole('list', { name: 'Cartes des recettes' })).toBeTruthy();
      expect(crumb().textContent).toBe('Projets › vectorz › Process › L’annuaire › Catalogue des recettes');
      await userEvent.click(within(crumb()).getByRole('button', { name: 'L’annuaire' }));
      expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
    });

    it('s’ouvre depuis « Afficher plus » de la page Recettes, et une carte ouvre la page de la recette', async () => {
      await renderBoardOn();
      serveRecipes();
      await userEvent.click(screen.getByRole('button', { name: 'Recettes' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Afficher plus' }));
      const grid = await screen.findByRole('list', { name: 'Cartes des recettes' });
      expect(within(grid).getAllByRole('listitem')).toHaveLength(9);
      await userEvent.click(within(grid).getByText('Recette r3'));
      expect(crumb().textContent).toBe('Projets › vectorz › Recettes › Recette r3');
      expect(screen.queryByRole('list', { name: 'Cartes des recettes' })).toBeNull();
    });
  });

  it('« N règles de la catégorie recette » ouvre la page Règles sur ces N règles, pas sur une autre source (fiches 20261129175147914 et 20261209070145678)', async () => {
    await renderBoardOn();
    const rule = (id: string, categorie: string) => ({ id, titre: id, niveau: 'SHOULD', categorie, fichier: `${id}.md`, bundles: [], profils: [], appliqueePar: [], verifieePar: ['ezk-chef'], portee: 'orpheline' });
    // Deux sources possibles qui diffèrent : le préfixe de l'identifiant ne dit pas la catégorie.
    const regles = [rule('recipe/a', 'recipe'), rule('recipe/b', 'recipe'), rule('recipe/c', 'recipe'), rule('recipe/intrus', 'autre'), rule('x/y', 'x')];
    const law = { comptes: { total: 5, partout: 0, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 5 }, regles, objets: [] };
    const listed = { id: 'r1', title: 'Ranger', makes: '', status: 'ready', source: '', dir: 'recipes/r1.md', complete: true, missing: [] };
    const detail = { ...listed, source_resolue: null, composes: [], home: '', created: '', updated: '', sections: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        ok: true,
        status: 200,
        json: async () => {
          if (url.startsWith('/api/law/')) return { state: 'ok', law };
          if (url === '/api/recipes/vectorz') return { state: 'ok', recipes: { catalogue: [listed], projet: [], comptes: null } };
          if (url.startsWith('/api/recipes/')) return { state: 'ok', recipe: detail, implementedIn: [] };
          return BOARD_DATA;
        },
      })),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Recettes' }));
    await userEvent.click(await screen.findByText('Ranger'));
    const who = await screen.findByRole('region', { name: 'Qui en répond' });
    const link = await within(who).findByRole('button', { name: /règles de la catégorie recette$/ });
    const announced = Number(/^(\d+)/.exec(link.textContent ?? '')?.[1]);
    expect(announced).toBe(3);
    await userEvent.click(link);
    expect(await screen.findByRole('heading', { name: 'Règles' })).toBeTruthy();
    expect((await screen.findByRole('tab', { name: /^Tout le catalogue/ })).getAttribute('aria-selected')).toBe('true');
    const table = await screen.findByRole('table', { name: 'Règles de la méthode' });
    expect(within(table).getAllByRole('row').length - 1).toBe(announced);
    expect((screen.getByRole('combobox', { name: 'Catégorie' }) as HTMLSelectElement).value).toBe('recipe');
  });

  it('l’avertissement de santé de l’Annuaire ouvre la page Règles sur tout le catalogue (fiche 20261209070145678)', async () => {
    await renderBoardOn();
    const law = {
      comptes: { total: 1, partout: 0, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 1 },
      regles: [{ id: 'a/x', titre: 'Une règle', niveau: 'MUST', categorie: 'a', fichier: 'x.md', bundles: [], profils: [], appliqueePar: [], verifieePar: [], portee: 'orpheline' }],
      objets: [],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url.startsWith('/api/law/') ? { state: 'ok', law } : BOARD_DATA) }) as Response),
    );
    await openAnnuaire();
    expect(screen.queryByRole('tab', { name: /^Règles/ })).toBeNull();
    await userEvent.click(await screen.findByRole('button', { name: '1 avertissement' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /sans effet/ }));
    expect(await screen.findByRole('heading', { name: 'Règles' })).toBeTruthy();
    expect((await screen.findByRole('tab', { name: 'Tout le catalogue · 1' })).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent).toMatch(/vectorz\s*›\s*Règles$/);
  });

  it('le bouton ⚙ ouvre la configuration de l’outil', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: "Configuration de l'outil" }));
    expect(screen.getByText("Configuration de l'outil")).toBeTruthy();
  });

  it('change de projet par le sélecteur et met à jour la vue d’ensemble', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: /vectorz/ }));
    expect(screen.getByRole('dialog', { name: 'Choisir un projet' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /muti/ }));
    expect(screen.getByText("Vue d'ensemble — muti")).toBeTruthy();
    // La modale s'est refermée.
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ferme le sélecteur de projet avec Échap', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: /vectorz/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('la page Sessions ouvre le détail d’un lancement, puis la page de la fiche (fiches 20261124111116126, 20261128093846696)', async () => {
    await renderBoardOn(WITH_SESSION);
    await userEvent.click(screen.getByRole('button', { name: 'Sessions' }));
    await userEvent.click(screen.getByLabelText(/^Ouvrir le lancement /));
    expect(screen.getByText('Grooming du lot v0.11')).toBeTruthy();
    await userEvent.click(screen.getByText('Release-gate (skill ezk-release)'));
    expect(screen.getByRole('region', { name: "Gestes selon l'étape" })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Fiches' }));
    expect(screen.queryByRole('region', { name: "Gestes selon l'étape" })).toBeNull();
  });

  it('naviguer quitte la page de la fiche', async () => {
    await renderBoardOn(WITH_SESSION);
    await userEvent.click(screen.getByRole('button', { name: 'Sessions' }));
    await userEvent.click(screen.getByLabelText(/^Ouvrir le lancement /));
    await userEvent.click(screen.getByText('Release-gate (skill ezk-release)'));
    expect(screen.getByRole('region', { name: "Gestes selon l'étape" })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: "Vue d'ensemble" }));
    expect(screen.queryByRole('region', { name: "Gestes selon l'étape" })).toBeNull();
  });

  it('retour depuis le détail d’un lancement revient à la page Sessions', async () => {
    await renderBoardOn(WITH_SESSION);
    await userEvent.click(screen.getByRole('button', { name: 'Sessions' }));
    await userEvent.click(screen.getByLabelText(/^Ouvrir le lancement /));
    expect(screen.getByText('Étapes du run')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /retour/ }));
    expect(screen.getByText('En cours')).toBeTruthy();
  });

  it('la page d’une session n’a qu’un fil d’Ariane, celui de Board, qui ramène à la liste', async () => {
    const data: BoardData = {
      ...WITH_SESSION,
      vectorz: {
        ...(WITH_SESSION.vectorz as BoardProject),
        pilotage: { milestones: [], sessions: [{ date: '2026-11-04', title: 'Session du 4 novembre', file: 'a.md', fiches: [], prs: [] }] },
      },
    };
    await renderBoardOn(data);
    await userEvent.click(screen.getByRole('button', { name: 'Sessions' }));
    await userEvent.click(screen.getByRole('listitem', { name: 'Ouvrir Session du 4 novembre' }));
    const navs = screen.getAllByRole('navigation', { name: /Fil d'Ariane/ });
    expect(navs).toHaveLength(1);
    expect(navs[0]?.textContent).toBe('Projets › vectorz › Sessions › Session du 4 novembre');
    await userEvent.click(within(navs[0] as HTMLElement).getByRole('button', { name: 'Sessions' }));
    expect(screen.getByText('Closes')).toBeTruthy();
  });

  it('« Tous les objectifs » de la vue d’ensemble ouvre la page Objectifs', async () => {
    const objectifs = [{ slug: 'carte', nom: 'La carte', status: 'in-progress', total: 3, shipped: 1, counts: {}, aFaire: [], livrees: [], versions: [] }];
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, objectifs } });
    await userEvent.click(screen.getByRole('button', { name: /Tous les objectifs/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Objectifs' })).toBeTruthy();
  });
});

describe('Board — les tuiles de la carte ouvrent la page de leur objet (fiche 20261128094701615)', () => {
  it('le dernier sprint de la Vue d’ensemble ouvre la page de ce sprint', async () => {
    const sprint = { slug: 'le-dernier', fichier: 'docs/sprints/x.md', jour: '2026-11-24', fin: null, dureeMs: null, tokens: null, livrees: [], blocages: null, numero: 7, but: 'Un but publié' };
    await renderBoardOn({ ...BOARD_DATA, vectorz: { ...vectorz, plan: { state: 'ok' }, lastSprints: [sprint] } });
    await userEvent.click(screen.getByLabelText('Ouvrir Dernier sprint : Sprint 7 — Un but publié'));
    expect(screen.getByRole('heading', { name: 'Sprint 7 — Un but publié' })).toBeTruthy();
  });

  it('« fiches prêtes » et « bloquées » ouvrent la page Process du projet (fiche 20261128094701601)', async () => {
    await renderBoardOn();
    await userEvent.click(screen.getByText('fiches prêtes'));
    expect(screen.getByRole('button', { name: 'Process' }).getAttribute('aria-current')).toBe('page');
  });
});

describe('Board — le sélecteur de projet montre la dernière version étiquetée, et elle seule (fiche 20261213181623703)', () => {
  function withVersions(etiquette: string | null, courante: string | null): BoardData {
    return {
      ...BOARD_DATA,
      vectorz: {
        ...vectorz,
        plan: { state: 'ok' },
        versions: {
          ...vectorz.versions,
          current: courante ? { ver: courante, name: 'Lot en préparation', done: 0, wip: 0, ready: 1, idea: 0, total: 1 } : null,
          past: [],
        },
        versionsPage: {
          lots: [],
          prochaineCoupe: { derniereEtiquette: etiquette, livrees: [], nombre: null, gate: null, numeroPropose: null },
        },
      },
    };
  }

  function projectButton(): HTMLElement {
    const btn = document.querySelector<HTMLElement>('.projbtn');
    if (!btn) throw new Error('bouton du projet absent');
    return btn;
  }

  async function vectorzCard(): Promise<HTMLElement> {
    await userEvent.click(projectButton());
    const dialog = screen.getByRole('dialog', { name: 'Choisir un projet' });
    return within(dialog).getByRole('button', { name: /^vectorz/ });
  }

  /** La version vit à droite du bouton, hors de lui (retour du PO du 2026-12-13). */
  function versionBesideButton(): HTMLElement {
    const ver = document.querySelector<HTMLElement>('.top .bv');
    if (!ver) throw new Error('version absente à côté du bouton');
    expect(projectButton().contains(ver)).toBe(false);
    expect(projectButton().nextElementSibling).toBe(ver);
    return ver;
  }

  it('affiche l’étiquette à droite du bouton, hors de lui, et dans sa carte ; jamais le lot en préparation', async () => {
    await renderBoardOn(withVersions('v0.23.0', 'v9.9.9'));
    expect(versionBesideButton().textContent).toBe('v0.23.0');
    expect(projectButton().textContent).not.toContain('v0.23.0');
    const top = document.querySelector('.top') as HTMLElement;
    expect(top.textContent).not.toContain('v9.9.9');
    // Un seul numéro en haut : pas de doublon dans le bouton.
    expect(within(top).getAllByText('v0.23.0')).toHaveLength(1);
    const card = await vectorzCard();
    expect(card.textContent).toContain('v0.23.0');
    expect(card.textContent).not.toContain('v9.9.9');
  });

  it('écrit « pas encore de version » pour un projet sans étiquette, jamais un tiret seul', async () => {
    await renderBoardOn(withVersions(null, null));
    expect(versionBesideButton().textContent).toBe('pas encore de version');
    expect(projectButton().textContent).not.toMatch(/[–—]|version/);
    const card = await vectorzCard();
    expect(card.textContent).toContain('pas encore de version');
    expect(card.textContent).not.toMatch(/[–—]/);
  });
});
