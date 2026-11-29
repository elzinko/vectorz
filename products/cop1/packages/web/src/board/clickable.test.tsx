/**
 * Lignes et tuiles cliquables (fiche 20261128124923433) : un clic n'importe où ouvre l'objet ; un lien ou un
 * bouton posé dedans garde son action propre ; Tab atteint la ligne, Entrée l'ouvre.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openable } from './clickable.js';

afterEach(cleanup);

function Sample({ onOpen, onInner }: { onOpen: () => void; onInner: () => void }): JSX.Element {
  return (
    <table>
      <tbody>
        <tr {...openable(onOpen, 'Une fiche')} data-testid="ligne">
          <td>Une fiche</td>
          <td>
            <button type="button" onClick={onInner}>
              Groomer
            </button>
            <a href="#x">lien</a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

describe('openable', () => {
  it('un clic sur une cellule ouvre l’objet', async () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    await userEvent.click(screen.getByText('Une fiche'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('un bouton de la ligne garde son action, sans ouvrir l’objet', async () => {
    const onOpen = vi.fn();
    const onInner = vi.fn();
    render(<Sample onOpen={onOpen} onInner={onInner} />);
    await userEvent.click(screen.getByRole('button', { name: 'Groomer' }));
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('un lien de la ligne garde son action, sans ouvrir l’objet', async () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    await userEvent.click(screen.getByRole('link', { name: 'lien' }));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('la ligne s’atteint par Tab et s’ouvre par Entrée', async () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByTestId('ligne'));
    await userEvent.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('Entrée sur un bouton de la ligne n’ouvre pas la ligne en plus', async () => {
    const onOpen = vi.fn();
    const onInner = vi.fn();
    render(<Sample onOpen={onOpen} onInner={onInner} />);
    screen.getByRole('button', { name: 'Groomer' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('la ligne dit à un lecteur d’écran ce qu’elle ouvre, par le titre de l’objet', () => {
    render(<Sample onOpen={vi.fn()} onInner={vi.fn()} />);
    expect(screen.getByRole('row', { name: 'Ouvrir Une fiche' })).toBe(screen.getByTestId('ligne'));
  });

  it('Espace ouvre la ligne, comme Entrée', () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    fireEvent.keyDown(screen.getByTestId('ligne'), { key: ' ' });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('sélectionner du texte dans la ligne ne l’ouvre pas', () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    const selection = vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'Une fiche' } as Selection);
    fireEvent.click(screen.getByText('Une fiche'));
    selection.mockRestore();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('une autre touche n’ouvre rien', () => {
    const onOpen = vi.fn();
    render(<Sample onOpen={onOpen} onInner={vi.fn()} />);
    fireEvent.keyDown(screen.getByTestId('ligne'), { key: 'a' });
    expect(onOpen).not.toHaveBeenCalled();
  });
});
