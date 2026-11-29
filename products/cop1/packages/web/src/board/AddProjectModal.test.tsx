import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AddProjectModal } from './AddProjectModal.js';
import { renderBoardOn } from './testing/renderBoard.js';

afterEach(cleanup);

const WARNING =
  "c'est la copie d'un worktree : committe-la et merge-la, sinon mission control et le daemon cop1 lancés depuis le dossier principal ne verront pas ce projet.";

function openModal(takenNames: string[] = ['vectorz']): void {
  render(<AddProjectModal takenNames={takenNames} onClose={() => {}} />);
}

/** La commande telle qu'elle est montrée (le texte du bloc `code`). */
function shownCommand(): string {
  return screen.getByTestId('registry-add-command').textContent ?? '';
}

describe('AddProjectModal — montre la commande, ne simule rien (fiche 20261129175142367)', () => {
  it('ne contient ni « simulé » ni bouton « Créer » ni réglage d’outil', () => {
    openModal();
    const dialog = screen.getByRole('dialog', { name: 'Ajouter un projet' });
    expect(dialog.textContent ?? '').not.toMatch(/simul/i);
    expect(screen.queryByRole('button', { name: /Créer/ })).toBeNull();
    expect(screen.queryByRole('group', { name: /Outil/ })).toBeNull();
    expect(screen.queryByText(/Config de départ/)).toBeNull();
  });

  it('propose deux champs : le nom et le chemin du dossier', () => {
    openModal();
    expect(screen.getByLabelText('Nom du projet')).toBeTruthy();
    expect(screen.getByLabelText('Chemin du dossier')).toBeTruthy();
  });

  it('laisse la commande incomplète, et visible comme telle, tant qu’un champ est vide', async () => {
    openModal();
    expect(shownCommand()).toBe('ezk supervision registry-add <nom> <chemin>');
    expect(screen.getByText(/commande incomplète/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Nom du projet'), 'mon-projet');
    expect(shownCommand()).toBe('ezk supervision registry-add mon-projet <chemin>');
    expect(screen.getByText(/commande incomplète/)).toBeTruthy();
  });

  it('met la commande à jour à la frappe', async () => {
    openModal();
    await userEvent.type(screen.getByLabelText('Nom du projet'), 'mon-projet');
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), '~/git/mon-projet');
    expect(shownCommand()).toBe('ezk supervision registry-add mon-projet ~/git/mon-projet');
    expect(screen.queryByText(/commande incomplète/)).toBeNull();
  });

  it('ignore les espaces autour des valeurs, comme la commande', async () => {
    openModal();
    await userEvent.type(screen.getByLabelText('Nom du projet'), '  mon-projet ');
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), ' /srv/mon-projet  ');
    expect(shownCommand()).toBe('ezk supervision registry-add mon-projet /srv/mon-projet');
  });

  it('protège pour le shell un nom ou un chemin qui s’y couperait ou s’y interpréterait', async () => {
    openModal();
    await userEvent.type(screen.getByLabelText('Nom du projet'), "l'été $(x)");
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), '/srv/mon projet');
    expect(shownCommand()).toBe("ezk supervision registry-add 'l'\\''été $(x)' '/srv/mon projet'");
  });

  it('refuse un nom déjà dans la liste : la méthode le refuserait, donc aucune commande trompeuse', async () => {
    openModal(['vectorz', 'samplerz']);
    await userEvent.type(screen.getByLabelText('Nom du projet'), 'samplerz');
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), '/srv/autre');
    expect(screen.getByRole('alert').textContent).toMatch(/« samplerz » est déjà dans la liste/);
    expect(screen.queryByTestId('registry-add-command')).toBeNull();
    expect(screen.queryByRole('button', { name: /Copier/ })).toBeNull();
  });

  it.each([
    ['Nom du projet', '--help', 'Chemin du dossier', '/srv/x', /Un nom qui commence par un tiret/],
    ['Chemin du dossier', '-rf', 'Nom du projet', 'demo', /Un chemin qui commence par un tiret/],
  ])('refuse un tiret en tête de « %s » : la commande le lirait comme une option', async (champ, valeur, autre, autreValeur, message) => {
    openModal();
    await userEvent.type(screen.getByLabelText(autre), autreValeur);
    await userEvent.type(screen.getByLabelText(champ), valeur);
    expect(screen.getByRole('alert').textContent).toMatch(message);
    expect(screen.queryByTestId('registry-add-command')).toBeNull();
    expect(screen.queryByRole('button', { name: /Copier/ })).toBeNull();
  });

  it('dit que la méthode validera le dossier et les doublons de chemin', () => {
    openModal();
    expect(screen.getByText(/La méthode vérifie le dossier/)).toBeTruthy();
  });

  it('ne lance rien : la fenêtre dit que mission control ne lance pas la commande', () => {
    openModal();
    expect(screen.getByText(/Mission control ne la lance pas/)).toBeTruthy();
  });

  it('dit où lancer la commande et ce qui se passe ensuite, d’après l’essai', () => {
    openModal();
    // Où : la commande refuse hors d'un dépôt de la méthode (essai du 29 nov. : « tu n'es dans aucun dépôt de la méthode »).
    expect(screen.getByText(/depuis le dépôt de la méthode/)).toBeTruthy();
    // Quand : la liste relit le registre à chaque lecture, sans relancer le serveur local (essai du 29 nov.).
    expect(screen.getByText(/sans relancer le serveur local/)).toBeTruthy();
    // La surveillance des lancements, elle, demande le redémarrage du daemon (sortie de la commande).
    expect(screen.getByText(/redémarre le daemon cop1 pour activer la surveillance/)).toBeTruthy();
    // L'avertissement de la commande est repris mot pour mot.
    expect(screen.getByText(new RegExp(WARNING.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeTruthy();
  });

  it('copie la commande complète, et seulement elle', async () => {
    const user = userEvent.setup();
    render(<AddProjectModal takenNames={[]} onClose={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Copier la commande' })).toBeNull();
    await user.type(screen.getByLabelText('Nom du projet'), 'mon-projet');
    await user.type(screen.getByLabelText('Chemin du dossier'), '/srv/mon-projet');
    await user.click(screen.getByRole('button', { name: 'Copier la commande' }));
    expect(await navigator.clipboard.readText()).toBe('ezk supervision registry-add mon-projet /srv/mon-projet');
    expect(screen.getByRole('status').textContent).toMatch(/copiée/);
  });

  it('dit quand la copie échoue, sans prétendre qu’elle a réussi', async () => {
    const user = userEvent.setup();
    render(<AddProjectModal takenNames={[]} onClose={() => {}} />);
    await user.type(screen.getByLabelText('Nom du projet'), 'mon-projet');
    await user.type(screen.getByLabelText('Chemin du dossier'), '/srv/mon-projet');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('refusé'));
    await user.click(screen.getByRole('button', { name: 'Copier la commande' }));
    expect(screen.getByRole('status').textContent).toMatch(/copie impossible/);
  });

  it('ferme par Échap et par le bouton Fermer', async () => {
    const onClose = vi.fn();
    render(<AddProjectModal takenNames={[]} onClose={onClose} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: /Fermer/ }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('Board — ajouter un projet (intégration)', () => {
  async function openFromProjectPicker(): Promise<void> {
    await renderBoardOn();
    await userEvent.click(screen.getByRole('button', { name: /vectorz/ }));
    await userEvent.click(screen.getByRole('button', { name: /Ajouter un projet/ }));
  }

  it('ouvre la fenêtre depuis le sélecteur de projet', async () => {
    await openFromProjectPicker();
    expect(screen.getByRole('dialog', { name: 'Ajouter un projet' })).toBeTruthy();
  });

  it('refuse, dans la fenêtre, le nom d’un projet que le serveur local liste déjà', async () => {
    await openFromProjectPicker();
    await userEvent.type(screen.getByLabelText('Nom du projet'), 'muti');
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), '/srv/muti');
    expect(screen.getByRole('alert').textContent).toMatch(/« muti » est déjà dans la liste/);
  });

  it('fermer la fenêtre n’ajoute aucun projet : la liste reste celle du serveur local', async () => {
    await openFromProjectPicker();
    await userEvent.type(screen.getByLabelText('Nom du projet'), 'mon-essai');
    await userEvent.type(screen.getByLabelText('Chemin du dossier'), '/srv/mon-essai');
    await userEvent.click(screen.getByRole('button', { name: /Fermer/ }));
    expect(screen.queryByRole('dialog', { name: 'Ajouter un projet' })).toBeNull();
    // Le board montre toujours le projet choisi, pas un nouveau.
    expect(screen.queryByText(/mon-essai/)).toBeNull();
    // Le sélecteur ne liste que les projets du serveur local.
    await userEvent.click(screen.getByRole('button', { name: /vectorz/ }));
    const picker = screen.getByRole('dialog', { name: 'Choisir un projet' });
    expect(picker.textContent ?? '').not.toMatch(/mon-essai/);
    expect(picker.textContent ?? '').toMatch(/muti/);
    expect(picker.textContent ?? '').toMatch(/samplerz/);
  });
});
