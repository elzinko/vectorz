/**
 * Dans la coque : les pages d'une compétence, d'un agent et d'une règle s'ouvrent depuis l'Annuaire et
 * depuis la Loi, se lient entre elles, et le fil d'Ariane ramène à la page d'où l'on vient
 * (fiche 20261128093846655).
 */
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderBoardOn } from './testing/renderBoard.js';
import { BOARD_DATA } from './testing/sampleBoard.js';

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
      bundles: ['base'],
      profils: [],
      appliqueePar: ['skill:ezk-sprint'],
      verifieePar: ['ezk-reviewer'],
      portee: 'partout',
    },
  ],
  objets: [
    { id: 'skill:ezk-sprint', type: 'skill', litSesRegles: true, regles: ['a/x'] },
    { id: 'agent:ezk-reviewer', type: 'agent', litSesRegles: true, regles: [] },
  ],
};
const help = {
  commandes: [],
  skills: [{ id: 'ezk-sprint', description: 'Chef d’atelier.' }],
  agents: [{ id: 'ezk-reviewer', description: 'Relecteur adverse.' }],
};

async function openBoard(): Promise<void> {
  await renderBoardOn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.startsWith('/api/law/') ? { state: 'ok', law } : url.startsWith('/api/help/') ? { state: 'ok', help } : BOARD_DATA;
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
}
const crumb = (): string => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent ?? '';

describe('Board — les pages d’objet', () => {
  it('Annuaire › une règle › son agent, puis le fil d’Ariane ramène en arrière', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Annuaire de la méthode' }));
    await userEvent.click(await screen.findByRole('tab', { name: 'Règles · 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › Annuaire de la méthode › Une règle');

    await userEvent.click(within(await screen.findByRole('region', { name: 'Vérifiée par' })).getByRole('button', { name: 'ezk-reviewer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'ezk-reviewer' })).toBeTruthy();
    expect(crumb()).toBe('Projets › Annuaire de la méthode › Une règle › ezk-reviewer');

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › Annuaire de la méthode › Une règle');

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Annuaire de la méthode' }));
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
  });

  it('Annuaire › une compétence : sa page, avec ses règles', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Annuaire de la méthode' }));
    await userEvent.click(await screen.findByRole('button', { name: '/ezk-sprint' }));
    expect(await screen.findByRole('heading', { level: 2, name: '/ezk-sprint' })).toBeTruthy();
    expect(within(await screen.findByRole('region', { name: 'Règles appliquées' })).getByRole('button', { name: 'Une règle' })).toBeTruthy();
  });

  it('Annuaire › un agent : sa page', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Annuaire de la méthode' }));
    await userEvent.click(await screen.findByRole('tab', { name: /^Agents/ }));
    await userEvent.click(screen.getByRole('button', { name: 'ezk-reviewer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'ezk-reviewer' })).toBeTruthy();
    expect(screen.getByText('agent')).toBeTruthy();
  });

  it('Loi › une règle : le fil d’Ariane passe par le projet et la Loi', async () => {
    await openBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Loi' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Une règle' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Une règle' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Loi › Une règle');
    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Loi' }));
    expect(screen.getByRole('heading', { name: 'Loi' })).toBeTruthy();
  });
});
