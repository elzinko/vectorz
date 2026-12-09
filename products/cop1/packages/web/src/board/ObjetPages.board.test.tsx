/**
 * Dans la coque : les pages d'une compétence, d'un agent et d'une règle s'ouvrent depuis l'Annuaire et
 * depuis les Règles, se lient entre elles, et le fil d'Ariane ramène à la page d'où l'on vient
 * (fiche 20261128093846655).
 */
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderBoardOn } from './testing/renderBoard.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';
import { openAnnuaire } from './testing/openAnnuaire.js';
import { processShowExample } from './testing/processShowExample.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const law = {
  comptes: { total: 1, partout: 1, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 0 },
  regles: [
    {
      id: 'a/x',
      titre: 'Une règle',
      niveau: 'MUST',
      categorie: 'a',
      fichier: 'x.md',
      bundles: ['base', 'dod'],
      profils: [],
      appliqueePar: ['skill:ezk-sprint'],
      verifieePar: ['ezk-reviewer'],
      portee: 'partout',
    },
  ],
  objets: [
    { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: true, regles: ['a/x'] },
    { id: 'agent:ezk-reviewer', type: 'agent', litSesRegles: true, regles: [] },
    { id: 'bundle:dod', type: 'bundle', litSesRegles: false, regles: ['a/x'] },
  ],
};
const help = {
  commandes: [],
  skills: [{ id: 'ezk-sprint', description: 'Chef d’atelier.', fichier: 'skills/ezk-sprint/SKILL.md' }],
  agents: [{ id: 'ezk-reviewer', description: 'Relecteur adverse.' }],
};

async function openBoard(): Promise<void> {
  await renderBoardOn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.startsWith('/api/law/')
        ? { state: 'ok', law }
        : url.startsWith('/api/help/')
          ? { state: 'ok', help }
          : url.startsWith('/api/process/')
            ? { state: 'ok', process: processShowExample() }
            : BOARD_DATA;
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
}
const crumb = (): string => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent ?? '';

describe('Board — le panneau d’une étape mène aux définitions (fiche 20261209070145805)', () => {
  const processCrumbs = (): string[] =>
    within(screen.getByRole('navigation', { name: "Fil d'Ariane du process" }))
      .getAllByText(/./, { selector: '.pr-crumb' })
      .map((b) => b.textContent ?? '');

  it('Process › Revue adverse › ezk-reviewer ouvre l’agent ; revenir rouvre le schéma zoomé, l’étape sélectionnée', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Process' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Zoomer sur Le sprint' }));
    await userEvent.click(screen.getByRole('button', { name: 'Le sprint, étape 7 : Revue adverse' }));
    const panel = screen.getByRole('complementary', { name: "Détail de l'étape" });
    await userEvent.click(await within(panel).findByRole('button', { name: 'ezk-reviewer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'ezk-reviewer' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Process › ezk-reviewer');

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Process' }));
    expect(await screen.findByRole('complementary', { name: "Détail de l'étape" })).toBeTruthy();
    expect(processCrumbs()).toEqual(['Process', 'Le sprint', 'Revue adverse']);

    // Le menu, lui, rouvre Process sur sa vue d'ensemble.
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Navigation du board' })).getByRole('button', { name: 'Process' }));
    await screen.findByRole('button', { name: 'Zoomer sur Le sprint' });
    expect(processCrumbs()).toEqual(['Process']);
  });
});

describe('Board — les pages d’objet', () => {
  it('Règles › tout le catalogue › une règle › son agent, puis le fil d’Ariane ramène en arrière', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Règles' }));
    await userEvent.click(await screen.findByRole('tab', { name: /^Tout le catalogue/ }));
    await userEvent.click(within(screen.getByRole('table', { name: 'Règles de la méthode' })).getByRole('row', { name: 'Ouvrir Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Règles › Une règle');

    await userEvent.click(within(await screen.findByRole('region', { name: 'Vérifiée par' })).getByRole('button', { name: 'ezk-reviewer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'ezk-reviewer' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Règles › Une règle › ezk-reviewer');

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Règles › Une règle');

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Règles' }));
    expect(screen.getByRole('heading', { name: 'Règles' })).toBeTruthy();
  });

  it('Annuaire › une compétence : sa page, avec ses règles', async () => {
    await openBoard();
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir /ezk-sprint' }));
    expect(await screen.findByRole('heading', { level: 2, name: '/ezk-sprint' })).toBeTruthy();
    expect(within(await screen.findByRole('region', { name: 'Règles appliquées' })).getByRole('row', { name: 'Ouvrir Une règle' })).toBeTruthy();
  });

  it('Annuaire › un agent : sa page', async () => {
    await openBoard();
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('tab', { name: /^Agents/ }));
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir ezk-reviewer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'ezk-reviewer' })).toBeTruthy();
    expect(screen.getByText('agent')).toBeTruthy();
  });

  it('Règles › paquet dod › page DoD : le fil d’Ariane suit la maquette (fiche 20261128093846669)', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Règles' }));
    const paquets = await screen.findByRole('table', { name: 'Paquets' });
    await userEvent.click(within(paquets).getByRole('button', { name: 'Ouvrir' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'DoD — ce que « fini » veut dire' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Règles › DoD');
    expect(await screen.findByText('1 règle · 1 MUST, 0 SHOULD')).toBeTruthy();
  });

  it('Configuration › DoD et DoR : les deux pages, fil d’Ariane Configuration › …', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Configuration' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir DoD' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'DoD — ce que « fini » veut dire' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Configuration › DoD');
    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Configuration' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir DoR' }));
    expect(screen.getByRole('heading', { level: 2, name: "DoR — ce qu'une fiche doit avoir pour être tirée" })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Configuration › DoR');
  });

  it('Règles › une règle : le fil d’Ariane passe par le projet et les Règles', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Règles' }));
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Règles › Une règle');
    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Règles' }));
    expect(screen.getByRole('heading', { name: 'Règles' })).toBeTruthy();
  });

  it('Règles › « Annuaire de la méthode → » ouvre l’Annuaire (fiche 20261129163317024)', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Règles' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Annuaire de la méthode →' }));
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'L’annuaire' }).getAttribute('aria-selected')).toBe('true');
    expect(crumb()).toBe('Projets › vectorz › Process › L’annuaire');
  });

  it('DoD › « Le paquet dod dans les Règles → » ouvre les Règles, filtrées sur le paquet dod', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Règles' }));
    const paquets = await screen.findByRole('table', { name: 'Paquets' });
    await userEvent.click(within(paquets).getByRole('button', { name: 'Ouvrir' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Le paquet dod dans les Règles →' }));
    expect(crumb()).toBe('Projets › vectorz › Règles');
    const pastille = within(await screen.findByRole('group', { name: 'Paquet :' })).getByRole('button', { name: 'dod' });
    expect(pastille.getAttribute('aria-pressed')).toBe('true');
  });

  it('DoR › « voir → » ouvre les Fiches, filtrées sur « prête »', async () => {
    const data = { ...BOARD_DATA, vectorz: { ...(BOARD_DATA.vectorz as BoardProject), plan: { state: 'ok' as const } } };
    await renderBoardOn(data);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const dor = { state: 'ok', dor: { socle: [], fichier: null, emplacement: '.vectorz/dor.yml', ajouts: [], seuilDeLot: null } };
        const body = url.startsWith('/api/dor/') ? dor : data;
        return { ok: true, status: 200, json: async () => body } as Response;
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Configuration' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir DoR' }));
    const voir = await screen.findByRole('button', { name: 'voir →' });
    const annonce = Number(/(\d+)/.exec(voir.parentElement?.textContent ?? '')?.[1]);
    expect(annonce).toBeGreaterThan(0);
    await userEvent.click(voir);
    expect(crumb()).toBe('Projets › vectorz › Fiches');
    expect(screen.getByRole('button', { name: 'Retirer le filtre Étape : prête' })).toBeTruthy();
    // La liste ouverte montre exactement le nombre de fiches annoncé à côté du lien, jamais une liste vide.
    expect(screen.getByText(`${annonce} résultats`)).toBeTruthy();
    expect(screen.queryByText('aucune fiche')).toBeNull();
  });

  it('un agent › « Réglé dans Configuration » ouvre Configuration', async () => {
    const data = {
      ...BOARD_DATA,
      vectorz: {
        ...(BOARD_DATA.vectorz as BoardProject),
        config: {
          ...(BOARD_DATA.vectorz as BoardProject).config,
          agents: [{ agent: 'ezk-reviewer', tier: 'high', model: 'claude-opus-4-8', effort: 'high', source: 'defaut' }],
          niveaux: [{ id: 'high', libelle: 'performant', model: 'claude-opus-4-8', effort: 'high', effortLibelle: 'élevé', source: 'defaut' }],
        },
      },
    } as unknown as typeof BOARD_DATA;
    await renderBoardOn(data);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const body = url.startsWith('/api/law/') ? { state: 'ok', law } : url.startsWith('/api/help/') ? { state: 'ok', help } : data;
        return { ok: true, status: 200, json: async () => body } as Response;
      }),
    );
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('tab', { name: /^Agents/ }));
    await userEvent.click(screen.getByRole('row', { name: 'Ouvrir ezk-reviewer' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Réglé dans Configuration' }));
    expect(crumb()).toBe('Projets › vectorz › Configuration');
  });

  it('un fichier › le bouton de retour ramène à la page d’où l’on vient', async () => {
    await openBoard();
    await openAnnuaire();
    await userEvent.click(await screen.findByRole('row', { name: 'Ouvrir /ezk-sprint' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Afficher' }));
    expect(screen.getByRole('heading', { level: 2, name: 'SKILL.md' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: '← /ezk-sprint' }));
    expect(screen.getByRole('heading', { level: 2, name: '/ezk-sprint' })).toBeTruthy();
  });
});
