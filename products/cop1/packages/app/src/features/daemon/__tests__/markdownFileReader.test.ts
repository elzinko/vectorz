/**
 * La lecture gardée d'un fichier Markdown (fiche 20261128093846710). La fonction est une frontière de
 * confinement : elle est testée sur de vrais fichiers et de vrais liens symboliques, dans un dossier
 * temporaire, jamais avec un faux système de fichiers. Un test par refus.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MAX_MARKDOWN_BYTES, readMarkdownFile } from '../infrastructure/markdownFileReader.js';

let sandbox: string;
let project: string;
let method: string;
let outside: string;

const roots = (): { projectRoot: string; methodRoot: string | null } => ({
  projectRoot: project,
  methodRoot: method,
});

beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-md-')));
  project = join(sandbox, 'projet');
  method = join(sandbox, 'methode');
  outside = join(sandbox, 'dehors');
  for (const dir of [project, method, outside, join(project, 'docs')])
    mkdirSync(dir, { recursive: true });
  writeFileSync(join(project, 'docs', 'sprint.md'), '# Sprint\n\nTexte.\n');
  writeFileSync(join(method, 'SKILL.md'), '# Skill\n');
  writeFileSync(join(outside, 'secret.md'), '# Secret\n');
  writeFileSync(join(outside, 'secret.txt'), 'secret');
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

const refusal = async (path: string | null, base = 'projet', r = roots()) =>
  readMarkdownFile(r, { path, base });

describe('readMarkdownFile — ce qui se lit', () => {
  it('rend le texte d’un .md relatif à la racine du projet', async () => {
    const res = await refusal('docs/sprint.md');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: 'sprint.md',
      path: 'docs/sprint.md',
      text: '# Sprint\n\nTexte.\n',
    });
  });

  it('rend un .md du dossier de la méthode quand la base est « methode »', async () => {
    const res = await refusal('SKILL.md', 'methode');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'SKILL.md', text: '# Skill\n' });
  });

  it('accepte un chemin absolu situé sous la racine du projet', async () => {
    const res = await refusal(join(project, 'docs', 'sprint.md'));
    expect(res.status).toBe(200);
  });

  it('accepte un lien symbolique qui reste sous la racine', async () => {
    symlinkSync(join(project, 'docs', 'sprint.md'), join(project, 'alias.md'));
    expect((await refusal('alias.md')).status).toBe(200);
  });

  it('accepte une extension en majuscules', async () => {
    writeFileSync(join(project, 'LISEZ.MD'), '# Lisez\n');
    expect((await refusal('LISEZ.MD')).status).toBe(200);
  });
});

describe('readMarkdownFile — refus', () => {
  it('un chemin qui sort par « .. » : 403 hors_racine', async () => {
    const res = await refusal('../dehors/secret.md');
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'hors_racine' });
    expect(JSON.stringify(res.body)).not.toContain('# Secret');
  });

  it('une remontée cachée dans le chemin (docs/../../dehors) : 403', async () => {
    expect((await refusal('docs/../../dehors/secret.md')).status).toBe(403);
  });

  it('un chemin absolu hors des racines : 403 hors_racine', async () => {
    const res = await refusal(join(outside, 'secret.md'));
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'hors_racine' });
  });

  it('un chemin absolu hors des racines qui n’existe pas : 403, jamais « introuvable »', async () => {
    expect((await refusal(join(outside, 'absent.md'))).status).toBe(403);
  });

  it('un lien symbolique vers un fichier hors des racines : 403', async () => {
    symlinkSync(join(outside, 'secret.md'), join(project, 'fuite.md'));
    const res = await refusal('fuite.md');
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('# Secret');
  });

  it('un lien symbolique vers un dossier hors des racines : 403', async () => {
    symlinkSync(outside, join(project, 'docs', 'dehors'));
    expect((await refusal('docs/dehors/secret.md')).status).toBe(403);
  });

  it('un lien symbolique en chaîne qui finit dehors : 403', async () => {
    symlinkSync(join(outside, 'secret.md'), join(project, 'etape2.md'));
    symlinkSync(join(project, 'etape2.md'), join(project, 'etape1.md'));
    expect((await refusal('etape1.md')).status).toBe(403);
  });

  it('un lien symbolique dont le nom est .md mais la cible ne l’est pas : 415', async () => {
    writeFileSync(join(project, 'notes.txt'), 'texte');
    symlinkSync(join(project, 'notes.txt'), join(project, 'faux.md'));
    expect((await refusal('faux.md')).status).toBe(415);
  });

  it('une autre extension : 415 pas_markdown', async () => {
    writeFileSync(join(project, 'notes.txt'), 'texte');
    const res = await refusal('notes.txt');
    expect(res.status).toBe(415);
    expect(res.body).toMatchObject({ error: 'pas_markdown' });
  });

  it('un fichier sans extension : 415', async () => {
    writeFileSync(join(project, 'LICENSE'), 'texte');
    expect((await refusal('LICENSE')).status).toBe(415);
  });

  it('un dossier : 400 pas_un_fichier', async () => {
    mkdirSync(join(project, 'dossier.md'));
    const res = await refusal('dossier.md');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'pas_un_fichier' });
  });

  it('un fichier absent : 404 introuvable', async () => {
    const res = await refusal('docs/absent.md');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'introuvable' });
  });

  it('un fichier trop gros : 413 trop_gros', async () => {
    writeFileSync(join(project, 'gros.md'), 'a'.repeat(MAX_MARKDOWN_BYTES + 1));
    const res = await refusal('gros.md');
    expect(res.status).toBe(413);
    expect(res.body).toMatchObject({ error: 'trop_gros' });
  });

  it('un fichier à la borne exacte se lit', async () => {
    writeFileSync(join(project, 'borne.md'), 'a'.repeat(MAX_MARKDOWN_BYTES));
    expect((await refusal('borne.md')).status).toBe(200);
  });

  it('un fichier qui n’est pas du texte : 415 pas_du_texte', async () => {
    writeFileSync(join(project, 'binaire.md'), Buffer.from([0x23, 0x00, 0x01, 0x02]));
    const res = await refusal('binaire.md');
    expect(res.status).toBe(415);
    expect(res.body).toMatchObject({ error: 'pas_du_texte' });
  });

  it('un chemin vide, absent ou portant un octet nul : 400 chemin_manquant', async () => {
    expect((await refusal(null)).status).toBe(400);
    expect((await refusal('')).status).toBe(400);
    expect((await refusal('docs/sprint.md\u0000.txt')).status).toBe(400);
  });

  it('une base inconnue : 400 base_inconnue', async () => {
    const res = await refusal('docs/sprint.md', 'ailleurs');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'base_inconnue' });
  });

  it('la base « methode » sans dossier de méthode localisé : 404 methode_introuvable', async () => {
    const res = await refusal('SKILL.md', 'methode', { projectRoot: project, methodRoot: null });
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'methode_introuvable' });
  });

  it('une racine de projet qui n’existe pas : 404 projet_introuvable', async () => {
    const res = await refusal('docs/sprint.md', 'projet', {
      projectRoot: join(sandbox, 'disparu'),
      methodRoot: method,
    });
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'projet_introuvable' });
  });

  it('le dossier de la méthode ne donne pas accès à un frère hors de lui', async () => {
    expect((await refusal('../dehors/secret.md', 'methode')).status).toBe(403);
  });

  it('un préfixe commun n’est pas un contenu : projet-voisin/ n’est pas sous projet/', async () => {
    mkdirSync(join(sandbox, 'projet-voisin'));
    writeFileSync(join(sandbox, 'projet-voisin', 'a.md'), '# Voisin\n');
    expect((await refusal('../projet-voisin/a.md')).status).toBe(403);
  });
});
