/**
 * now-show — le bord qui assemble `ezk now --json` d'un projet (fiche 20261114131612944).
 *
 * Réutilise ce que la méthode publie déjà : le plan, les sprints et la prochaine coupe (`board show`), les
 * captures de rétro et les suites de la boussole. Seule donnée lue en plus : la date de création des
 * fiches qui alertent. Il ne fait que lire : rien n'est écrit. `bin/ezk-now.ts --json` et le générateur d'exemples
 * (`io/contract-files.ts`) passent tous deux par ici.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type NowShow, buildNowShow } from '../core/now-contract.js';
import { suggestNow } from '../core/now.js';
import { readField } from '../loaders/fiches.js';
import { closedKeys } from './alertes-fermees.js';
import { boardShowData } from './board-show.js';
import { dernierReleve } from './mesure-releves.js';
import { nowState } from './now-state.js';
import { pendingDemandes } from './retro-demandes-load.js';
import { readCaptures } from './retro-sprints-load.js';

/** La date de création (`created:`) de chaque fiche du plan qui peut alerter ; absente = rien dans la table. */
function createdDates(root: string, files: ReadonlyMap<string, string>): Map<string, string> {
  const dates = new Map<string, string>();
  for (const [id, file] of files) {
    const created = readField(readFileSync(join(root, file), 'utf8'), 'created');
    if (created !== '') dates.set(id, created);
  }
  return dates;
}

/**
 * Le contrat JSON de la boussole du projet `root`. Les alertes fermées par le PO n'y sont pas
 * republiées ; `includeClosed` les rend toutes (pour que `ezk now close` sache ce qui est publié).
 */
export function nowShowData(root: string, options: { includeClosed?: boolean } = {}): NowShow {
  const board = boardShowData(root);
  const closed = options.includeClosed ? undefined : closedKeys(root);
  const dates = createdDates(root, new Map(board.actives.map((f) => [f.id, f.file])));
  const { captures, illisibles } = readCaptures(root);
  const releve = dernierReleve(root);
  return buildNowShow({
    actives: board.actives,
    lots: board.versions.lots,
    dates,
    captures,
    capturesIllisibles: illisibles,
    coupe: board.versions.prochaineCoupe,
    sprints: board.sprints,
    ...(closed && 'keys' in closed ? { fermees: closed.keys } : {}),
    ...(closed && 'illisible' in closed ? { fermeesIllisible: closed.illisible } : {}),
    demandes: pendingDemandes(root),
    ...(releve.ok ? { promesses: releve.releve?.promesses ?? null } : { releveIllisible: releve.fichier }),
    suites: suggestNow(nowState(root)),
  });
}
