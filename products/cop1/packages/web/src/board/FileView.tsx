/**
 * La page « Un fichier Markdown » (fiche 20261128093846710). Le daemon lit le fichier par sa route
 * gardée ; la page montre son nom, son chemin, la commande pour l'ouvrir dans l'éditeur (montrée, jamais
 * lancée : ADR-086) et le Markdown rendu. Un fichier qui ne se lit pas donne une phrase, jamais une
 * page vide.
 */
import { useEffect, useState } from 'react';
import { PageHead } from './Chrome.js';
import { markdownDocument } from './markdownDocument.js';
import { CommandHint } from './PlanBits.js';

/** La racine contre laquelle le chemin se lit : le projet, ou le dossier de la méthode. */
export type FileBase = 'projet' | 'methode';

/** Ouvre la page d'un fichier ; la racine par défaut est celle du projet. */
export type OpenFile = (path: string, base?: FileBase) => void;

export type FileState =
  | { kind: 'loading' }
  | { kind: 'ok'; name: string; text: string }
  | { kind: 'refused'; message: string };

const UNREACHABLE = 'serveur de mission control injoignable';
const UNREADABLE = 'réponse illisible du serveur de mission control';

/** La commande qui ouvre le fichier dans l'éditeur, depuis la racine du dépôt. */
const editorCommand = (path: string): string => `code ${/\s/.test(path) ? `"${path}"` : path}`;

async function fetchFile(projet: string, path: string, base: FileBase): Promise<FileState> {
  try {
    const res = await fetch(`/api/file/${encodeURIComponent(projet)}?path=${encodeURIComponent(path)}&base=${base}`);
    let body: { name?: unknown; text?: unknown; message?: unknown };
    try {
      body = (await res.json()) as typeof body;
    } catch {
      return { kind: 'refused', message: UNREADABLE };
    }
    if (res.status === 200 && typeof body?.text === 'string') {
      return { kind: 'ok', name: typeof body.name === 'string' ? body.name : path, text: body.text };
    }
    if (res.status === 200) return { kind: 'refused', message: UNREADABLE };
    return { kind: 'refused', message: typeof body?.message === 'string' ? body.message : `fichier refusé (HTTP ${res.status})` };
  } catch {
    return { kind: 'refused', message: UNREACHABLE };
  }
}

/** Lit le fichier par la route gardée du daemon ; relit quand le projet, le chemin ou la racine changent. */
export function useFile(projet: string, path: string, base: FileBase): FileState {
  const [state, setState] = useState<FileState>({ kind: 'loading' });
  useEffect(() => {
    let alive = true;
    setState({ kind: 'loading' });
    void fetchFile(projet, path, base).then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, [projet, path, base]);
  return state;
}

/** Un fichier YAML (la déclaration d'une métrique, fiche 20261212140709423) se montre tel quel, jamais lu comme du Markdown. */
export const isYamlPath = (path: string): boolean => /\.ya?ml$/i.test(path);

/**
 * Le fichier lu et rendu dans sa carte ; un fichier qui ne se lit pas donne une phrase, jamais une carte vide.
 * `asCode` : le texte en bloc de code, à chasse fixe, sans mise en forme.
 */
export function FileCard({ state, hideMeta = false, asCode = false }: { state: FileState; hideMeta?: boolean; asCode?: boolean }): JSX.Element {
  return (
    <section className="card md-doc" aria-label="Contenu du fichier">
      {state.kind === 'loading' && (
        <span className="meta" role="status">
          lecture du fichier…
        </span>
      )}
      {state.kind === 'refused' && (
        <p className="md-error" role="alert">
          {state.message}
        </p>
      )}
      {state.kind === 'ok' &&
        (state.text.trim() === '' ? (
          <span className="meta" role="status">
            Ce fichier est vide.
          </span>
        ) : asCode ? (
          <pre aria-label="Texte du fichier">
            <code>{state.text}</code>
          </pre>
        ) : (
          markdownDocument(state.text, { hideMeta })
        ))}
    </section>
  );
}

export function FileView({
  projet,
  path,
  base,
  backLabel,
  onBack,
}: {
  projet: string;
  path: string;
  base: FileBase;
  /** Le nom de la page d'où l'on vient. */
  backLabel: string;
  /** Revient à cette page. */
  onBack: () => void;
}): JSX.Element {
  const state = useFile(projet, path, base);
  const name = state.kind === 'ok' ? state.name : (path.split('/').pop() ?? path);
  const asCode = isYamlPath(path);
  const rendu = asCode ? 'montré tel quel' : 'rendu en Markdown';
  return (
    <>
      <PageHead title={name} info={`Le fichier tel que le dépôt le porte, ${rendu}. Mission control le lit, il ne l'écrit jamais.`}>
        <div className="sp">
          <button type="button" className="btn ghost sm" title={`Revenir à la page ${backLabel}`} onClick={onBack}>
            ← {backLabel}
          </button>
        </div>
      </PageHead>
      <div className="sess-summary">
        <code>{path}</code>
        <CommandHint label="Ouvrir dans l’éditeur" command={editorCommand(path)} />
      </div>
      <FileCard state={state} asCode={asCode} />
    </>
  );
}

/**
 * La ligne « Fichier » d'une page : le chemin que la méthode publie, et « Afficher » qui ouvre la page du
 * fichier. Sans chemin publié la ligne le dit, et il n'y a rien à afficher.
 */
export function FileRow({
  path,
  base,
  onOpenFile,
}: {
  path: string | null | undefined;
  base?: FileBase;
  onOpenFile?: OpenFile;
}): JSX.Element {
  if (!path) {
    return (
      <div className="row">
        <span className="meta">Fichier</span>
        <span className="meta">non publié</span>
        <span />
      </div>
    );
  }
  return (
    <div className="row">
      <span className="meta">Fichier</span>
      <code>{path}</code>
      {onOpenFile ? (
        <button type="button" className="btn ghost sm" onClick={() => onOpenFile(path, base)}>
          Afficher
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
