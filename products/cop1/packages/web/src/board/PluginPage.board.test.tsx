/**
 * Dans la coque : la ligne GitHub de Configuration ouvre la page du plugin, le fil d'Ariane suit la
 * maquette (Configuration › Plugins › GitHub) et ramène à Configuration (fiche 20261128093846682).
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

const crumb = (): string => screen.getByRole('navigation', { name: "Fil d'Ariane" }).textContent ?? '';

describe('Board — la page du plugin GitHub', () => {
  it('Configuration › GitHub : la page du plugin, puis le fil d’Ariane ramène à Configuration', async () => {
    await renderBoardOn();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => BOARD_DATA }) as Response));
    await userEvent.click(screen.getByRole('button', { name: 'Configuration' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir GitHub' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'GitHub' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Configuration › Plugins › GitHub');
    expect(screen.getByText('Pull requests', { selector: '.lab' })).toBeTruthy();

    await userEvent.click(within(screen.getByRole('navigation', { name: "Fil d'Ariane" })).getByRole('button', { name: 'Configuration' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Configuration' })).toBeTruthy();
    expect(crumb()).toBe('Projets › vectorz › Configuration');
  });

  it('quitter la page par le menu referme le plugin : Configuration revient à sa liste', async () => {
    await renderBoardOn();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => BOARD_DATA }) as Response));
    await userEvent.click(screen.getByRole('button', { name: 'Configuration' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir GitHub' }));
    await userEvent.click(screen.getByRole('button', { name: 'Process' }));
    await userEvent.click(screen.getByRole('button', { name: 'Configuration' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Configuration' })).toBeTruthy();
  });
});
