/**
 * ezkLawSource — la lecture de la LOI d'un projet (fiche 20260826222044335, ADR-086) :
 * `ezk law show --json`, traduit pour la vue « Loi ». La loi bouge rarement : relue au plus toutes
 * les cinq minutes, et servie tout de suite depuis la dernière réponse.
 *
 * La méthode publie les chemins des lois en absolu. Le serveur local, seul à connaître la racine du
 * projet et le dossier personnel, les raccourcit (fiche 20261129175149019).
 */
import { homedir } from 'node:os';
import { type LawViewData, translateLaw } from './ezkLawTranslator.js';
import { EzkSource, type EzkSourceOptions, type SourceReading } from './ezkSource.js';

export type LawSnapshot = SourceReading<{ law: LawViewData }>;

const LAW_TTL_MS = 5 * 60_000;

export interface EzkLawSourceOptions extends EzkSourceOptions {
  /** Le dossier personnel (défaut : celui de la machine) — injectable pour les tests. */
  home?: string;
}

export class EzkLawSource extends EzkSource<{ law: LawViewData }> {
  constructor({ home = homedir(), ...options }: EzkLawSourceOptions) {
    super({ ttlMs: LAW_TTL_MS, ...options }, async (root, run) => ({
      law: translateLaw(JSON.parse(await run(['--root', root, 'law', 'show', '--json'])), {
        root,
        home,
      }),
    }));
  }
}
