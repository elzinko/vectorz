/**
 * Les blocages en français (fiche 20261128124923433) : une table fermée dans l'écran traduit les
 * raisons que la méthode publie. Une raison inconnue s'affiche telle quelle, en pastille neutre.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BLOCKED_LABEL, BlockedChip, blockedLabel } from './Blocked.js';

afterEach(cleanup);

describe('blockedLabel — la table fermée des blocages', () => {
  it.each([
    ['deferred', 'différée'],
    ['panel', 'attend un panel'],
    ['design', 'attend un design'],
    ['review', 'attend une revue'],
    ['github', 'attend GitHub'],
    ['dependency', 'attend une dépendance'],
    ['oversized', 'trop grosse'],
    ['risky', 'risquée'],
  ])('traduit « %s » en « %s »', (raw, french) => {
    expect(blockedLabel(raw)).toBe(french);
  });

  it('rend une valeur absente de la table telle quelle, sans la deviner', () => {
    expect(blockedLabel('raison-inconnue')).toBe('raison-inconnue');
    expect(blockedLabel('attend la décision du PO')).toBe('attend la décision du PO');
    expect(Object.keys(BLOCKED_LABEL)).not.toContain('raison-inconnue');
  });

  it('ne confond pas une raison avec une propriété héritée de l’objet', () => {
    expect(blockedLabel('constructor')).toBe('constructor');
  });
});

describe('BlockedChip', () => {
  it('une raison connue : pastille de blocage en français, jamais le mot brut', () => {
    const { container } = render(<BlockedChip reason="deferred" />);
    expect(container.querySelector('.chip.crit')?.textContent).toBe('différée');
    expect(screen.queryByText('deferred')).toBeNull();
  });

  it('une raison inconnue : pastille neutre avec la valeur brute, jamais masquée', () => {
    const { container } = render(<BlockedChip reason="raison-inconnue" />);
    expect(container.querySelector('.chip.nt')?.textContent).toBe('raison-inconnue');
    expect(container.querySelector('.chip.crit')).toBeNull();
  });

  it('une longue raison reste entière et peut revenir à la ligne', () => {
    const long = 'runbook de release piloté par le PO — attend la recette DAW';
    const { container } = render(<BlockedChip reason={long} />);
    expect(container.querySelector('.chip.nt.wrap')?.textContent).toBe(long);
  });
});
