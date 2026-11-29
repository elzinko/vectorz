/**
 * Un filtre à bouton et à menu, comme dans la maquette (fiche 20261128094701670) : le bouton dit le filtre
 * (« État ▾ »), le menu s'ouvre dessous et choisit UNE valeur. Même habillage que les filtres de la vue Fiches
 * (`fmenu`, `dd`, `fpop`) ; la vue Fiches garde son menu à choix multiples, celui-ci n'en pose qu'un.
 */
import { useEffect, useRef, useState } from 'react';

export interface PickOption {
  value: string;
  label: string;
}

export function PickMenu({
  label,
  options,
  picked,
  onPick,
}: {
  label: string;
  options: PickOption[];
  /** La valeur choisie ; une chaîne vide = aucun choix. */
  picked: string;
  /** Choisit une valeur ; re-choisir la valeur posée la retire (chaîne vide). */
  onPick: (value: string) => void;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  // Ouvert, le menu se ferme à Échap et à un clic posé en dehors de lui.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e: MouseEvent): void => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);
  return (
    <span className="fmenu" ref={root}>
      <button type="button" className="dd" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label} <span className="car" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="fpop" role="menu" aria-label={label}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={picked === o.value}
              className={picked === o.value ? 'on' : undefined}
              onClick={() => {
                onPick(picked === o.value ? '' : o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
