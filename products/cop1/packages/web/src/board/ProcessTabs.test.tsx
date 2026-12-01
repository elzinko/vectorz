/**
 * La page Process porte deux onglets : « Le déroulé » (le contenu de Process) et « L'annuaire » (l'Annuaire
 * de la méthode, ses six onglets). Fiche 20261201120000302.
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type ComponentProps, useState } from 'react';
import { type ProcessTab, ProcessView } from './ProcessView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';

// La carte du déroulé a son propre test : ici, un repère suffit.
vi.mock('./ProcessMap.js', () => ({ ProcessMap: () => <div data-testid="process-map" /> }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = BOARD_DATA.vectorz as BoardProject;
const help = { skills: [{ id: 'ezk-sprint', description: 'Chef d’atelier.' }], agents: [{ id: 'ezk-dev', description: 'Dev TDD.' }], commandes: [] };
const law = {
  comptes: { total: 1, partout: 1, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 0 },
  regles: [{ id: 'a/x', titre: 'Une règle', niveau: 'MUST', categorie: 'a', fichier: 'x.md', bundles: [], profils: [], appliqueePar: [], verifieePar: [], portee: 'partout' }],
  objets: [],
};

const serve = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.startsWith('/api/help/') ? { state: 'ok', help } : url.startsWith('/api/law/') ? { state: 'ok', law } : url.startsWith('/api/glossaire/') ? { state: 'ok', glossaire: { termes: [] } } : { state: 'unavailable', reason: 'x' };
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );

/** Un hôte minimal : il garde l'onglet, comme le fait le board. */
function Host({ first, annuaire }: { first: ProcessTab; annuaire: ComponentProps<typeof ProcessView>['annuaire'] }): JSX.Element {
  const [tab, setTab] = useState<ProcessTab>(first);
  return <ProcessView project={project} onOpenConfig={() => {}} onSeeFiches={() => {}} annuaire={annuaire} tab={tab} onTabChange={setTab} />;
}

const renderProcess = (first: ProcessTab = 'deroule', extra: { initialRulesCategorie?: string } = {}) => {
  serve();
  const annuaire = { onOpenGraph: vi.fn(), onOpenCatalogue: vi.fn(), onOpenLaw: vi.fn(), onOpenObjet: vi.fn(), ...extra };
  render(<Host first={first} annuaire={annuaire} />);
  return annuaire;
};

describe('Process — les deux onglets', () => {
  it('montre « Le déroulé » et « L’annuaire », le déroulé ouvert par défaut avec le contenu de Process', () => {
    renderProcess();
    const tabs = screen.getByRole('tablist', { name: 'Onglets de Process' });
    expect([...tabs.querySelectorAll('[role="tab"]')].map((t) => t.textContent)).toEqual(['Le déroulé', 'L’annuaire']);
    expect(screen.getByRole('tab', { name: 'Le déroulé' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'L’annuaire' }).getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('heading', { name: 'Process' })).toBeTruthy();
    expect(screen.getByTestId('process-map')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeNull();
  });

  it('« L’annuaire » montre les six onglets de l’Annuaire avec leurs données', async () => {
    renderProcess();
    await userEvent.click(screen.getByRole('tab', { name: 'L’annuaire' }));
    expect(screen.getByRole('heading', { name: 'Annuaire de la méthode mega-city' })).toBeTruthy();
    expect(screen.queryByTestId('process-map')).toBeNull();
    const inner = screen.getByRole('tablist', { name: 'Onglets de l\'Annuaire' });
    expect([...inner.querySelectorAll('[role="tab"]')].map((t) => (t.textContent ?? '').split(' · ')[0])).toEqual(['Compétences', 'Agents', 'Règles', 'Profils', 'Commandes', 'Glossaire']);
    expect(await screen.findByRole('tab', { name: 'Compétences · 1' })).toBeTruthy();
    expect(await screen.findByRole('tab', { name: 'Règles · 1' })).toBeTruthy();
  });

  it('revient au déroulé en recliquant sur « Le déroulé »', async () => {
    renderProcess();
    await userEvent.click(screen.getByRole('tab', { name: 'L’annuaire' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Le déroulé' }));
    expect(screen.getByTestId('process-map')).toBeTruthy();
  });

  it('peut s’ouvrir d’emblée sur « L’annuaire », onglet Règles sur une catégorie', async () => {
    renderProcess('annuaire', { initialRulesCategorie: 'a' });
    expect(screen.getByRole('tab', { name: 'L’annuaire' }).getAttribute('aria-selected')).toBe('true');
    expect((await screen.findByRole('tab', { name: /^Règles/ })).getAttribute('aria-selected')).toBe('true');
    expect((screen.getByRole('combobox', { name: 'Catégorie' }) as HTMLSelectElement).value).toBe('a');
  });

  it('la Carte et le Catalogue s’ouvrent depuis l’annuaire du Process', async () => {
    const annuaire = renderProcess('annuaire');
    await userEvent.click(screen.getByRole('button', { name: 'Carte de la méthode' }));
    await userEvent.click(screen.getByRole('button', { name: 'Catalogue des recettes' }));
    expect(annuaire.onOpenGraph).toHaveBeenCalledTimes(1);
    expect(annuaire.onOpenCatalogue).toHaveBeenCalledTimes(1);
  });
});
