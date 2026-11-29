/**
 * Ferme un menu ouvert à Échap et à un clic posé en dehors de lui (fiche 20261129191417470). Partagé par les menus
 * de filtre des Fiches et par `PickMenu`. Échap est pris en capture et arrêté : le menu se ferme sans que la
 * cloche d'alertes, ou un autre écouteur d'Échap, se ferme avec lui.
 */
import { useEffect, type RefObject } from 'react';

export function useDismiss(open: boolean, root: RefObject<HTMLElement | null>, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    const onDown = (e: MouseEvent): void => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, root, close]);
}
