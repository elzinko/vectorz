/**
 * glossaire-show — le bord qui assemble le contrat de `ezk glossaire show --json` (fiche 20261114131616634).
 *
 * Le glossaire est celui de la méthode : `method/glossaire.yml`, validé avant d'être publié.
 * `bin/glossaire-show.ts` et le générateur d'exemples passent tous deux par ici.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type GlossaireShow, buildGlossaireShow, validateGlossaire } from '../core/glossaire.js';
import { loadGlossaireDoc } from '../loaders/method.js';

const MEGA_CITY = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Le glossaire de la méthode. Une déclaration fausse lève l'erreur qui la situe. */
export function glossaireShowData(): GlossaireShow {
  return buildGlossaireShow(validateGlossaire(loadGlossaireDoc(MEGA_CITY)));
}
