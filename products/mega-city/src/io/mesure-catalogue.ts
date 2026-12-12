/**
 * Le catalogue des métriques de la méthode (fiche 20261212140709101) : `products/mega-city/metrics/`,
 * un fichier YAML par métrique et ses fichiers de cas.
 *
 * Le catalogue se trouve à partir de l'emplacement de ce module, comme le glossaire : un projet hôte
 * mesure donc avec le catalogue de la méthode. Ce bord lit les fichiers ; le cœur (`src/core/mesure.ts`)
 * les valide.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { type Cas, type Metrique, parseCas, parseMetrique } from '../core/mesure.js';

export const CATALOGUE_METHODE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'metrics');

/** Une métrique prête à jouer : validée, avec ses deux cas chargés. */
export interface MetriqueChargee {
  metrique: Metrique;
  cas: { rouge: Cas; vert: Cas };
}

export type Chargement = { ok: true; chargee: MetriqueChargee } | { ok: false; erreurs: string[] };

/** Les ids du catalogue : un par fichier `.yml`, dans l'ordre alphabétique. */
export function idsDuCatalogue(dossier: string = CATALOGUE_METHODE): string[] {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier)
    .filter((f) => f.endsWith('.yml'))
    .map((f) => f.slice(0, -'.yml'.length))
    .sort();
}

function lireYaml(fichier: string): unknown {
  return parse(readFileSync(fichier, 'utf8'));
}

/**
 * Charge la métrique `<id>` du catalogue. `null` : aucun fichier de ce nom (métrique inconnue). Sinon,
 * la métrique et ses cas, ou les refus, chacun nommant le fichier et le champ.
 */
export function chargerMetrique(id: string, dossier: string = CATALOGUE_METHODE): Chargement | null {
  const nom = `${id}.yml`;
  const fichier = join(dossier, nom);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !existsSync(fichier)) return null;
  let brut: unknown;
  try {
    brut = lireYaml(fichier);
  } catch (error) {
    return { ok: false, erreurs: [`${nom} : YAML illisible — ${error instanceof Error ? error.message : String(error)}`] };
  }
  const lue = parseMetrique(nom, brut);
  if (!lue.ok) return lue;
  const { metrique } = lue;
  const erreurs: string[] = [];
  const cas: Partial<Record<'rouge' | 'vert', Cas>> = {};
  for (const couleur of ['rouge', 'vert'] as const) {
    const chemin = metrique.cas[couleur];
    const complet = resolve(dossier, chemin);
    if (!existsSync(complet)) {
      erreurs.push(`${nom} : champ « cas.${couleur} » — fichier de cas absent : ${chemin}`);
      continue;
    }
    let contenu: unknown;
    try {
      contenu = JSON.parse(readFileSync(complet, 'utf8'));
    } catch (error) {
      erreurs.push(`${nom} : champ « cas.${couleur} » — ${chemin} n'est pas un JSON lisible (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }
    const lu = parseCas(chemin, contenu, metrique.sonde.source);
    if (lu.ok) cas[couleur] = lu.cas;
    else erreurs.push(`${nom} : champ « cas.${couleur} » — ${lu.erreur}`);
  }
  if (erreurs.length > 0 || cas.rouge === undefined || cas.vert === undefined) return { ok: false, erreurs };
  return { ok: true, chargee: { metrique, cas: { rouge: cas.rouge, vert: cas.vert } } };
}
