import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Fiche 20261128111349544 : le lint racine a pourri sur main parce qu'aucune gate ne le jouait.
// La gate d'une story de vectorz (`pnpm gate` depuis products/mega-city, aussi `release.tests`)
// commence donc par le lint racine, et s'arrête au premier rouge.
const megaCity = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('la gate de vectorz joue le lint racine', () => {
  it('pnpm gate commence par le lint de la racine, chaîné par &&', () => {
    const pkg = JSON.parse(readFileSync(join(megaCity, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.gate?.startsWith('pnpm --dir ../.. lint && ')).toBe(true);
  });

  it('le lint racine échoue sur un avertissement', () => {
    const root = JSON.parse(readFileSync(join(megaCity, '..', '..', 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(root.scripts.lint).toContain('--error-on-warnings');
  });
});
