/** Aide de test : ouvre l'Annuaire de la méthode, c'est-à-dire l'onglet « L'annuaire » de la page Process. */
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export async function openAnnuaire(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Process' }));
  await userEvent.click(screen.getByRole('tab', { name: 'L’annuaire' }));
}
