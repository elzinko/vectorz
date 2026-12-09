/**
 * La vue Process, onglet « Le déroulé » (fiches 20261102123552183, 20261126170000108 et
 * 20261209070145541) : « En clair » et le schéma zoomable, rien d'autre. Le compte des fiches et le
 * détail des étapes vivent dans le schéma (testés par ProcessMap.test) ; les blocs hors flux ont
 * rejoint leur page (Fiches, Annuaire, Versions, Configuration). Les onglets sont testés par
 * ProcessTabs.test.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProcessView } from './ProcessView.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject } from './types.js';

// La carte a son propre test (ProcessMap.test.tsx) : ici, un repère suffit.
vi.mock('./ProcessMap.js', () => ({ ProcessMap: () => <div data-testid="process-map" /> }));

afterEach(cleanup);

const base = BOARD_DATA.vectorz as BoardProject;
const show = (): void => {
  render(
    <ProcessView
      project={{ ...base, name: 'vectorz' }}
      tab="deroule"
      onTabChange={vi.fn()}
      annuaire={{ onOpenGraph: vi.fn(), onOpenCatalogue: vi.fn(), onOpenRules: vi.fn(), onOpenObjet: vi.fn() }}
      deroule={{ initialFocus: null, onFocusChange: vi.fn(), onOpenObjet: vi.fn() }}
    />,
  );
};

describe('ProcessView — Le déroulé', () => {
  it('a « Process » comme titre de page', () => {
    show();
    expect(screen.getByRole('heading', { level: 2, name: 'Process' })).toBeTruthy();
  });

  it('ouvre sur « En clair », avec son « i »', () => {
    show();
    const clair = screen.getByRole('heading', { level: 3, name: /En clair/ }).closest('section') as HTMLElement;
    expect(within(clair).getByText(/Tout part d'une/)).toBeTruthy();
  });

  it('montre le schéma (la carte a son propre test)', () => {
    show();
    expect(screen.getByTestId('process-map')).toBeTruthy();
  });

  it.each(['Mes fiches par statut', 'Qui appelle qui', 'Livrer une version', 'Équipe — quel niveau', 'Étapes de chaque compétence'])(
    'ne montre plus le bloc « %s » : son contenu vit sur une autre page',
    (titre) => {
      show();
      expect(screen.queryByRole('heading', { name: new RegExp(titre) })).toBeNull();
    },
  );
});
