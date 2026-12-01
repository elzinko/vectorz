/**
 * Loader — lit le manifeste de DoR du projet `.vectorz/dor.yml` (ou `.yaml`) — frontière entrante
 * (ADR-0003). Même couche que `config.yml` et `rules.yml` (ADR-0050).
 *
 * - Fichier absent → `undefined` : le projet n'a pas de slot, le socle 3+1 seul (non-régression).
 * - YAML MALFORMÉ → erreur explicite avec le chemin : un manifeste cassé est une erreur à SIGNALER,
 *   jamais à masquer en le prenant pour « pas de slot » (ce serait éteindre le gate en silence).
 * - La FORME du contenu est jugée par le cœur pur (`core/dor-manifest.ts`), pas ici.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { PROJECT_CONFIG_DIR, openYamlDocument, saveYamlDocument, setNestedKey } from './project-config.js';

/** Noms acceptés ; `.yml` prioritaire s'il coexiste avec `.yaml`. */
export const DOR_FILE_NAMES = ['dor.yml', 'dor.yaml'] as const;

export interface LoadedDor {
  /** Chemin absolu du fichier lu. */
  readonly file: string;
  /** Le YAML parsé, brut. */
  readonly raw: unknown;
}

export function loadDor(projectRoot: string): LoadedDor | undefined {
  for (const name of DOR_FILE_NAMES) {
    const file = join(projectRoot, PROJECT_CONFIG_DIR, name);
    if (!existsSync(file)) continue;
    try {
      return { file, raw: parseYaml(readFileSync(file, 'utf8')) };
    } catch (cause) {
      throw new Error(`Manifeste DoR illisible (YAML malformé) : ${file}`, { cause });
    }
  }
  return undefined;
}

/** Le fichier du manifeste : l'existant (`.yml` prioritaire), sinon `.vectorz/dor.yml`. */
function dorFile(projectRoot: string): string {
  const files = DOR_FILE_NAMES.map((name) => join(projectRoot, PROJECT_CONFIG_DIR, name));
  return files.find((file) => existsSync(file)) ?? (files[0] as string);
}

/**
 * Écrit le seuil de lot (`health.min-ready`) dans `.vectorz/dor.yml`, sans toucher aux critères ajoutés ni
 * aux commentaires. `null` retire le seuil (et la table `health` si elle devient vide) ; sans fichier il n'y
 * a rien à retirer (fichier absent, ou sans seuil) : rien n'est créé ni réécrit et la fonction rend `undefined`. Un YAML malformé lève sans rien écraser.
 * Renvoie le chemin écrit. La valeur (entier ≥ 1) est validée par l'appelant.
 */
export function writeDorThreshold(projectRoot: string, threshold: number | null): string | undefined {
  const file = dorFile(projectRoot);
  if (threshold === null && !existsSync(file)) return undefined;
  const doc = openYamlDocument(file, 'Manifeste DoR illisible');
  if (threshold === null && doc.getIn(['health', 'min-ready']) === undefined) return undefined;
  setNestedKey(doc, 'health', 'min-ready', threshold ?? undefined);
  saveYamlDocument(file, doc);
  return file;
}
