/**
 * `parseFichePr` (fiche 20261128120000209) : lit le `pr:` d'une fiche tel qu'il est écrit dans
 * `features/done/` — les formats réels vont de `#123` à `local (main c45102b)`.
 */
import { describe, expect, it } from 'vitest';
import { parseFichePr } from '../repoSource.js';

const fiche = (prLine: string) => `---\nid: "1"\nstatus: shipped\n${prLine}\nevidence: none\n---\n# corps\npr: ignoré\n`;

describe('parseFichePr — le `pr:` de la fiche, sans guillemets', () => {
  it.each([
    ['pr: "local (20d2e872)"', 'local (20d2e872)'],
    ['pr: local (main c45102b)', 'local (main c45102b)'],
    ['pr: "#123"', '#123'],
    ['pr: #123', '#123'],
  ])('%s → %s', (line, expected) => {
    expect(parseFichePr(fiche(line))).toBe(expected);
  });

  it('un `pr:` vide ou absent donne undefined', () => {
    expect(parseFichePr(fiche('pr:'))).toBeUndefined();
    expect(parseFichePr(fiche('pr: ""'))).toBeUndefined();
    expect(parseFichePr('---\nid: "1"\n---\n')).toBeUndefined();
  });
});
