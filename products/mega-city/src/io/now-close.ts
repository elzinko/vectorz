/**
 * now-close — fermer et rouvrir une alerte de la cloche (fiche 20261126170000113).
 *
 *   ezk now close  <type> <id> [--root <projet>]   range l'alerte dans `fermees[]`
 *   ezk now reopen <type> <id> [--root <projet>]   la retire : elle reparaît si elle existe encore
 *
 * Codes de sortie : 0 fait (ou déjà dans l'état demandé), 1 refusé (rien n'est écrit), 2 usage.
 * N'écrit que le fichier local des fermetures ; ne committe ni ne pousse jamais. Mission control lance
 * `close` à la demande du PO : seules les commandes `ezk` écrivent dans un projet (ADR-086).
 */
import type { Fermee } from '../core/alertes-fermees.js';
import { ALERT_TYPES, CLOSABLE_ALERT_TYPES, isClosable } from '../core/now-contract.js';
import { FermeesError, closeAlert, fermeesPath, readFermees, reopenAlert } from './alertes-fermees.js';
import { nowShowData } from './now-show.js';
import { localDay } from './verdicts.js';

export interface CloseOutcome {
  code: 0 | 1 | 2;
  message: string;
}

type Verb = 'close' | 'reopen';

const usage = (verb: Verb): string =>
  `usage : ezk now ${verb} <type> <id> [--root <projet>] (type : ${CLOSABLE_ALERT_TYPES.join(' | ')})`;

const isAlertType = (value: string): value is Fermee['type'] => (ALERT_TYPES as readonly string[]).includes(value);

/** Exécute `close` ou `reopen` sur le projet `root` ; `args` = `<type> <id>` (sans `--root`). */
export function runNowClose(verb: Verb, root: string, args: readonly string[]): CloseOutcome {
  try {
    return decide(verb, root, args);
  } catch (error) {
    if (error instanceof FermeesError) return { code: 1, message: `✗ ${error.message}` };
    throw error;
  }
}

function decide(verb: Verb, root: string, args: readonly string[]): CloseOutcome {
  const [type, id, extra] = args;
  if (type === undefined || id === undefined || id === '' || extra !== undefined) return { code: 2, message: usage(verb) };
  if (!isAlertType(type)) return { code: 1, message: `refusé : type d'alerte inconnu « ${type} » (${CLOSABLE_ALERT_TYPES.join(', ')})` };
  if (!isClosable(type)) {
    return { code: 1, message: `refusé : une alerte « ${type} » ne se ferme pas : c'est une demande en attente, elle sort quand une rétro la joue` };
  }

  if (fermeesPath(root) === null) {
    return { code: 1, message: `✗ ${root} n'est pas un dépôt git : le fichier des alertes fermées vit dans son dossier git commun` };
  }
  const read = readFermees(root);
  if (!read.ok) return { code: 1, message: `refusé : le fichier des alertes fermées est illisible (${read.reason})` };
  const alreadyClosed = read.file.fermees.some((f) => f.type === type && f.id === id);

  if (verb === 'reopen') {
    if (!alreadyClosed) return { code: 1, message: `refusé : l'alerte ${type} ${id} n'est pas fermée` };
    reopenAlert(root, type, id);
    return { code: 0, message: `Alerte rouverte : ${type} ${id}` };
  }
  if (alreadyClosed) return { code: 0, message: `Alerte déjà fermée : ${type} ${id}` };
  const published = nowShowData(root, { includeClosed: true }).alertes.some((a) => a.type === type && a.id === id);
  if (!published) return { code: 1, message: `refusé : ${type} ${id} n'est pas une alerte publiée par « ezk now --json »` };
  closeAlert(root, { type, id, fermee: localDay() });
  return { code: 0, message: `Alerte fermée : ${type} ${id} (pour la rouvrir : ezk now reopen ${type} ${id})` };
}
