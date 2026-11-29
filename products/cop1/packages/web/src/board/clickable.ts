/**
 * Lignes et tuiles cliquables (fiche 20261128124923433). Toute la ligne d'un objet l'ouvre, comme dans la
 * maquette ; un lien, un bouton ou un champ posé dedans garde sa propre action. Au clavier, Tab atteint
 * la ligne, Entrée ou Espace l'ouvre. Une sélection de texte à la souris n'ouvre rien.
 */
import type { KeyboardEvent, MouseEvent } from 'react';

/** Les éléments qui gardent leur action propre : un clic sur eux (ou dedans) n'ouvre pas la ligne. */
const OWN_ACTION = 'a, button, input, select, textarea, summary, label, [role="menuitem"], [role="menuitemcheckbox"]';

function startedOnOwnAction(event: { target: EventTarget; currentTarget: Element }): boolean {
  const hit = (event.target as Element).closest(OWN_ACTION);
  return hit !== null && event.currentTarget.contains(hit);
}

/**
 * Les props à poser sur une ligne ou une tuile pour qu'elle ouvre `onOpen`. `title` est le titre de l'objet
 * ouvert : la ligne n'a pas de bouton de titre, c'est son nom accessible qui dit ce qu'elle ouvre.
 */
export function openable(onOpen: () => void, title: string): {
  tabIndex: 0;
  'aria-label': string;
  'data-openable': '';
  onClick: (e: MouseEvent<HTMLElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
} {
  return {
    tabIndex: 0,
    'aria-label': `Ouvrir ${title}`,
    'data-openable': '',
    onClick: (e) => {
      // Sélectionner du texte dans la ligne pour le copier n'est pas un clic : on n'ouvre rien.
      if (window.getSelection()?.toString()) return;
      if (!startedOnOwnAction(e)) onOpen();
    },
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter') onOpen();
      if (e.key === ' ') {
        e.preventDefault(); // Espace ouvre, sans faire défiler la page.
        onOpen();
      }
    },
  };
}
