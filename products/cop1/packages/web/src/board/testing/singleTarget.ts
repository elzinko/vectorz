/**
 * Une ligne ou une tuile cliquable n'a qu'UNE cible (fiche 20261129160038195) : la ligne. Son titre est du
 * texte, ni lien ni bouton ; Tab s'arrête sur la ligne, qui dit à un lecteur d'écran ce qu'elle ouvre.
 */
import { within } from '@testing-library/react';
import { expect } from 'vitest';

/** Vérifie que `row` est la seule cible de son objet, et que `title` s'y lit comme du texte. */
export function expectRowIsTheOnlyTarget(row: HTMLElement, title: string): void {
  expect(row.getAttribute('tabindex')).toBe('0');
  expect(row.hasAttribute('data-openable')).toBe(true);
  expect(row.getAttribute('aria-label')).toBe(`Ouvrir ${title}`);
  // Aucun bouton ni lien ne porte le titre.
  expect(within(row).queryByRole('button', { name: title })).toBeNull();
  expect(within(row).queryByRole('link', { name: title })).toBeNull();
  // Le titre est bien lisible dans la ligne, et rien de cliquable ne l'enveloppe.
  const text = within(row).getAllByText(title)[0] as HTMLElement;
  expect(text.closest('a, button')).toBeNull();
}
