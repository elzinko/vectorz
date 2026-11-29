/**
 * Les trois suites possibles d'une version étiquetée (fiche 20261128094701684). Le calcul est le seul que fait
 * l'écran : le numéro vient de la dernière étiquette publiée par la méthode, jamais d'une valeur inventée.
 */

export interface NextVersion {
  kind: 'mineure' | 'correctif' | 'majeure';
  number: string;
}

const SEMVER = /^v(\d+)\.(\d+)\.(\d+)$/;

/** Mineure, correctif, majeure après `last` (« v0.23.0 ») ; `null` sans étiquette ou si elle n'est pas `vX.Y.Z`. */
export function nextVersions(last: string | null): NextVersion[] | null {
  const m = last ? SEMVER.exec(last) : null;
  if (!m) return null;
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return [
    { kind: 'mineure', number: `v${major}.${minor + 1}.0` },
    { kind: 'correctif', number: `v${major}.${minor}.${patch + 1}` },
    { kind: 'majeure', number: `v${major + 1}.0.0` },
  ];
}
