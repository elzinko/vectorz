/**
 * La lecture gardée d'une déclaration de métrique (fiche 20261212140709423). Un `.yml` peut porter un secret :
 * seul se lit celui dont le chemin RÉEL tombe sous `products/mega-city/metrics/` de la méthode. Testé sur de
 * vrais fichiers et de vrais liens symboliques, dans un dossier temporaire. Un test par refus.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_METRIC_BYTES,
  METRICS_DIR,
  isYamlPath,
  readMetricFile,
} from '../infrastructure/metricFileReader.js';
import { readTextFile } from '../infrastructure/textFileReader.js';

let sandbox: string;
let project: string;
let method: string;

const DECLARATION = 'id: formatage-json-compte-rendu\nsonde: git\n';
const roots = (methodRoot: string | null = method) => ({ projectRoot: project, methodRoot });

beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-metric-')));
  project = join(sandbox, 'projet');
  method = join(sandbox, 'methode');
  mkdirSync(join(method, METRICS_DIR), { recursive: true });
  mkdirSync(join(project, '.vectorz'), { recursive: true });
  writeFileSync(join(method, METRICS_DIR, 'formatage-json-compte-rendu.yml'), DECLARATION);
  writeFileSync(join(method, METRICS_DIR, 'autre.yaml'), 'id: autre\n');
  writeFileSync(join(method, 'config.yml'), 'token: secret\n');
  writeFileSync(join(project, '.vectorz', 'config.yml'), 'token: secret\n');
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

const PATH = `${METRICS_DIR}/formatage-json-compte-rendu.yml`;

describe('readMetricFile — ce qui se lit', () => {
  it('rend le texte YAML d’une déclaration de la méthode, tel quel', async () => {
    const res = await readMetricFile(roots(), { path: PATH, base: 'methode' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      path: PATH,
      name: 'formatage-json-compte-rendu.yml',
      text: DECLARATION,
    });
  });

  it('accepte aussi l’extension .yaml', async () => {
    const res = await readMetricFile(roots(), {
      path: `${METRICS_DIR}/autre.yaml`,
      base: 'methode',
    });
    expect(res.status).toBe(200);
  });
});

describe('readMetricFile — ce qui est refusé', () => {
  it('un YAML du projet hors du dossier des métriques : refusé, sans le contenu', async () => {
    const res = await readMetricFile(roots(), { path: '.vectorz/config.yml', base: 'projet' });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'pas_une_metrique' });
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('un YAML de la méthode hors du dossier des métriques : refusé', async () => {
    const res = await readMetricFile(roots(), { path: 'config.yml', base: 'methode' });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'pas_une_metrique' });
  });

  it('un lien posé dans le dossier des métriques qui pointe vers un autre YAML : refusé', async () => {
    symlinkSync(join(method, 'config.yml'), join(method, METRICS_DIR, 'fuite.yml'));
    const res = await readMetricFile(roots(), {
      path: `${METRICS_DIR}/fuite.yml`,
      base: 'methode',
    });
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('une remontée par « .. » qui sort du dossier des métriques : refusée', async () => {
    const res = await readMetricFile(roots(), {
      path: `${METRICS_DIR}/../../../config.yml`,
      base: 'methode',
    });
    expect(res.status).toBe(403);
  });

  it('un chemin absolu vers un YAML de la méthode hors du dossier des métriques : refusé', async () => {
    const res = await readMetricFile(roots(), {
      path: join(method, 'config.yml'),
      base: 'methode',
    });
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('un dossier voisin dont le nom prolonge celui des métriques : refusé', async () => {
    mkdirSync(join(method, `${METRICS_DIR}-x`), { recursive: true });
    writeFileSync(join(method, `${METRICS_DIR}-x`, 'a.yml'), 'token: secret\n');
    const res = await readMetricFile(roots(), { path: `${METRICS_DIR}-x/a.yml`, base: 'methode' });
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('sans dossier de la méthode localisé : rien ne se lit', async () => {
    const res = await readMetricFile(roots(null), { path: PATH, base: 'methode' });
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'methode_introuvable' });
  });

  it('une déclaration trop grosse : refusée', async () => {
    writeFileSync(join(method, METRICS_DIR, 'gros.yml'), 'x'.repeat(MAX_METRIC_BYTES + 1));
    const res = await readMetricFile(roots(), { path: `${METRICS_DIR}/gros.yml`, base: 'methode' });
    expect(res.status).toBe(413);
  });
});

describe('readTextFile — la route choisit son lecteur par l’extension', () => {
  it('un .yml passe par le lecteur des métriques, un .md par le lecteur Markdown', async () => {
    writeFileSync(join(project, 'notes.md'), '# Notes\n');
    expect((await readTextFile(roots(), { path: PATH, base: 'methode' })).status).toBe(200);
    expect((await readTextFile(roots(), { path: 'notes.md', base: 'projet' })).status).toBe(200);
    expect(
      (await readTextFile(roots(), { path: '.vectorz/config.yml', base: 'projet' })).status,
    ).toBe(403);
  });

  it('isYamlPath ne reconnaît que .yml et .yaml', () => {
    expect([PATH, 'a.YAML', 'a.md', 'a.yml.md', null].map(isYamlPath)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});
