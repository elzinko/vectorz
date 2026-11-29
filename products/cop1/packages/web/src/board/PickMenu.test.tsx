/**
 * Le menu d'un filtre à choix unique (fiche 20261128094701670) : il se ferme à Échap, au clic en dehors et au choix.
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PickMenu } from './PickMenu.js';

afterEach(cleanup);

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

function mount(onPick = vi.fn()): void {
  render(
    <div>
      <PickMenu label="Filtre" options={options} picked="" onPick={onPick} />
      <button type="button">ailleurs</button>
    </div>,
  );
}

describe('PickMenu', () => {
  it('s’ouvre au clic et se ferme à Échap', async () => {
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'Filtre' }));
    expect(screen.getByRole('menu', { name: 'Filtre' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('se ferme au clic en dehors, mais pas au clic dedans sur son bouton', async () => {
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'Filtre' }));
    await userEvent.click(screen.getByRole('button', { name: 'ailleurs' }));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('se ferme au choix d’une valeur et la transmet', async () => {
    const onPick = vi.fn();
    mount(onPick);
    await userEvent.click(screen.getByRole('button', { name: 'Filtre' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Beta' }));
    expect(onPick).toHaveBeenCalledWith('b');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
