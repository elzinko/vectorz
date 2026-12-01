/**
 * Mission control — fenêtre « Ajouter un projet » (fiche 20261129175142367).
 *
 * Elle ne crée rien : mission control n'invente aucune donnée (ADR-086) et ne lance aucune commande de la
 * méthode. Elle MONTRE la commande qui inscrit un projet au registre du siège, composée avec le nom et le
 * chemin saisis, et dit ce qui se passe ensuite. Les textes de la suite viennent d'un essai de la commande
 * sur un dossier jetable (voir la fiche) : la liste relit le registre à chaque lecture du board, donc le
 * projet apparaît sans relancer le serveur local.
 */
import { useEffect, useState } from 'react';

const COMMAND = 'ezk supervision registry-add';

/** L'avertissement de la commande depuis un dossier de travail secondaire, repris de sa sortie. */
const WORKTREE_WARNING =
  "c'est la copie d'un worktree : committe-la et merge-la, sinon mission control et le daemon cop1 lancés depuis le dossier principal ne verront pas ce projet.";

/** Une valeur que le shell lit telle quelle ; toute autre est mise entre guillemets simples. */
const SHELL_SAFE = /^[A-Za-z0-9._/~@%+=:,-]+$/;

export function shellQuote(value: string): string {
  return SHELL_SAFE.test(value) ? value : `'${value.replace(/'/g, "'\\''")}'`;
}

type Copy = 'idle' | 'done' | 'failed';

interface AddProjectModalProps {
  /** Les noms des projets que le serveur local liste : la commande refuse un nom déjà inscrit. */
  takenNames: string[];
  onClose: () => void;
}

export function AddProjectModal({ takenNames, onClose }: AddProjectModalProps): JSX.Element {
  const [name, setName] = useState('');
  const [folder, setFolder] = useState('');
  const [copy, setCopy] = useState<Copy>('idle');

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const cleanName = name.trim();
  const cleanFolder = folder.trim();
  const taken = cleanName !== '' && takenNames.includes(cleanName);
  // Un argument qui commence par un tiret serait lu comme une option par la commande : aucun guillemet n'y change rien.
  const dashed = cleanName.startsWith('-') ? 'nom' : cleanFolder.startsWith('-') ? 'chemin' : null;
  const refusal = taken
    ? `« ${cleanName} » est déjà dans la liste : la commande refuserait (projet déjà présent dans le registre). Choisis un autre nom.`
    : dashed === 'nom'
      ? 'Un nom qui commence par un tiret serait lu comme une option par la commande. Choisis un autre nom.'
      : dashed === 'chemin'
        ? 'Un chemin qui commence par un tiret serait lu comme une option par la commande. Écris-le autrement, par exemple « ./-dossier ».'
        : null;
  const complete = cleanName !== '' && cleanFolder !== '';
  const command = `${COMMAND} ${cleanName === '' ? '<nom>' : shellQuote(cleanName)} ${cleanFolder === '' ? '<chemin>' : shellQuote(cleanFolder)}`;

  function edit(set: (value: string) => void, value: string): void {
    set(value);
    setCopy('idle');
  }

  async function copyCommand(): Promise<void> {
    try {
      await navigator.clipboard.writeText(command);
      setCopy('done');
    } catch {
      setCopy('failed');
    }
  }

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Ajouter un projet"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet2">
        <div className="mh">
          <h3>Ajouter un projet</h3>
          <button type="button" className="x" onClick={onClose}>
            Fermer ✕
          </button>
        </div>

        <p className="addproj-lead">
          Un projet entre dans la liste quand la méthode l’inscrit au registre du siège. Mission control ne la lance
          pas : il te montre la commande.
        </p>
        <div className="cfgrow" style={{ borderTop: 0 }}>
          <label className="cfgk" htmlFor="addproj-name">
            Nom du projet
          </label>
          <input
            id="addproj-name"
            className="rootinput"
            value={name}
            placeholder="mon-projet"
            onChange={(e) => edit(setName, e.target.value)}
          />
        </div>
        <div className="cfgrow">
          <label className="cfgk" htmlFor="addproj-folder">
            Chemin du dossier
          </label>
          <input
            id="addproj-folder"
            className="rootinput"
            value={folder}
            placeholder="~/git/mon-projet"
            onChange={(e) => edit(setFolder, e.target.value)}
          />
        </div>

        {refusal !== null ? (
          <p className="addproj-refus" role="alert">
            {refusal}
          </p>
        ) : (
          <div className="addproj-cmd">
            <code data-testid="registry-add-command">{command}</code>
            {complete ? (
              <button type="button" className="btn ghost" onClick={() => void copyCommand()}>
                Copier la commande
              </button>
            ) : (
              <span className="faint">commande incomplète : remplis le nom et le chemin</span>
            )}
            {copy !== 'idle' && (
              <span role="status" className="faint">
                {copy === 'done' ? 'commande copiée' : 'copie impossible : sélectionne la commande à la main'}
              </span>
            )}
          </div>
        )}

        <div className="addproj-next">
          <p>
            Lance-la depuis le dépôt de la méthode, celui qui porte <code>supervision.registry.yaml</code> : ailleurs,
            la commande refuse.
          </p>
          <p>
            Le projet apparaît dans la liste à la lecture suivante du board, sans relancer le serveur local.
          </p>
          <p>
            La commande te dit aussi : <q>→ redémarre le daemon cop1 pour activer la surveillance (watchers).</q> Ce
            redémarrage ne concerne que la surveillance des lancements, pas la liste.
          </p>
          <p>
            Depuis un dossier de travail secondaire, elle écrit la copie de ce dossier et prévient : <q>{WORKTREE_WARNING}</q>
          </p>
          <p className="faint">
            La méthode vérifie le dossier (il doit exister) et refuse un dossier déjà inscrit : mission control ne peut
            pas le savoir à ta place.
          </p>
        </div>
      </div>
    </div>
  );
}
