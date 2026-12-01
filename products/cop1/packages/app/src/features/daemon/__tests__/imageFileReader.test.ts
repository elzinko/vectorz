/**
 * La lecture gardée d'une image de preuve d'écran (fiche 20261129163317060). Comme la lecture d'un fichier
 * Markdown, la fonction est une frontière de confinement : on l'attaque sur de vrais fichiers et de vrais
 * liens symboliques, dans un dossier temporaire. Un test par refus : `..`, chemin absolu, lien sortant,
 * encodage, extension trompeuse, contenu qui n'est pas une image, fichier trop gros.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, readImageFile } from '../infrastructure/imageFileReader.js';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(16),
]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(16)]);
const GIF = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(16)]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBP'),
  Buffer.alloc(8),
]);
const SECRET = Buffer.from('SECRET-DEHORS');

let sandbox: string;
let project: string;
let outside: string;

beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'cop1-img-')));
  project = join(sandbox, 'projet');
  outside = join(sandbox, 'dehors');
  for (const dir of [join(project, 'docs', 'pr-evidence', 'x'), outside])
    mkdirSync(dir, { recursive: true });
  writeFileSync(join(project, 'docs', 'pr-evidence', 'x', 'avant.png'), PNG);
  writeFileSync(join(outside, 'secret.png'), PNG);
  writeFileSync(join(outside, 'secret.txt'), SECRET);
  writeFileSync(join(outside, 'secret.md'), SECRET);
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

const read = (path: string | null) => readImageFile({ projectRoot: project }, { path });
const bodyText = (res: Awaited<ReturnType<typeof read>>): string =>
  JSON.stringify('body' in res ? res.body : '');

describe('readImageFile — ce qui se lit', () => {
  it('rend les octets d’un png du projet avec son type', async () => {
    const res = await read('docs/pr-evidence/x/avant.png');
    expect(res).toMatchObject({ status: 200, image: { contentType: 'image/png' } });
    expect('image' in res && res.image.bytes.equals(PNG)).toBe(true);
  });

  it.each([
    ['photo.jpg', JPEG, 'image/jpeg'],
    ['photo.jpeg', JPEG, 'image/jpeg'],
    ['anim.gif', GIF, 'image/gif'],
    ['web.webp', WEBP, 'image/webp'],
    ['MAJ.PNG', PNG, 'image/png'],
  ])('rend %s en %s', async (name, bytes, contentType) => {
    writeFileSync(join(project, name), bytes);
    expect(await read(name)).toMatchObject({ status: 200, image: { contentType } });
  });

  it('accepte un chemin absolu situé sous la racine du projet', async () => {
    expect((await read(join(project, 'docs', 'pr-evidence', 'x', 'avant.png'))).status).toBe(200);
  });

  it('accepte un lien symbolique qui reste sous la racine', async () => {
    symlinkSync(join(project, 'docs', 'pr-evidence', 'x', 'avant.png'), join(project, 'alias.png'));
    expect((await read('alias.png')).status).toBe(200);
  });
});

describe('readImageFile — attaques de chemin', () => {
  it('« .. » qui sort du projet : 403, sans le contenu', async () => {
    const res = await read('../dehors/secret.png');
    expect(res.status).toBe(403);
    expect(bodyText(res)).not.toContain('SECRET');
  });

  it('une remontée cachée dans le chemin : 403', async () => {
    expect((await read('docs/../../dehors/secret.png')).status).toBe(403);
  });

  it('un chemin absolu hors du projet : 403, qu’il existe ou non', async () => {
    expect((await read(join(outside, 'secret.png'))).status).toBe(403);
    expect((await read(join(outside, 'absent.png'))).status).toBe(403);
    expect((await read('/etc/hosts.png')).status).toBe(403);
  });

  it('un « .. » encodé en pourcentage n’est pas décodé par la lecture : c’est un nom de fichier, introuvable', async () => {
    const res = await read('%2e%2e/dehors/secret.png');
    expect(res.status).toBe(404);
    expect(bodyText(res)).not.toContain('SECRET');
  });

  it('un lien symbolique vers une image hors du projet : 403', async () => {
    symlinkSync(join(outside, 'secret.png'), join(project, 'fuite.png'));
    expect((await read('fuite.png')).status).toBe(403);
  });

  it('un lien symbolique vers un dossier hors du projet : 403', async () => {
    symlinkSync(outside, join(project, 'docs', 'dehors'));
    expect((await read('docs/dehors/secret.png')).status).toBe(403);
  });

  it('une chaîne de liens qui finit dehors : 403', async () => {
    symlinkSync(join(outside, 'secret.png'), join(project, 'etape2.png'));
    symlinkSync(join(project, 'etape2.png'), join(project, 'etape1.png'));
    expect((await read('etape1.png')).status).toBe(403);
  });

  it('un préfixe commun n’est pas un contenu : projet-voisin/ n’est pas sous projet/', async () => {
    mkdirSync(join(sandbox, 'projet-voisin'));
    writeFileSync(join(sandbox, 'projet-voisin', 'a.png'), PNG);
    expect((await read('../projet-voisin/a.png')).status).toBe(403);
  });

  it('un chemin vide, absent ou portant un octet nul : 400', async () => {
    expect((await read(null)).status).toBe(400);
    expect((await read('')).status).toBe(400);
    expect((await read('docs/pr-evidence/x/avant.png\u0000.txt')).status).toBe(400);
  });

  it('un fichier absent du projet : 404 introuvable', async () => {
    const res = await read('docs/absent.png');
    expect(res.status).toBe(404);
    expect('body' in res && res.body).toMatchObject({ error: 'introuvable' });
  });

  it('un dossier nommé .png : 400', async () => {
    mkdirSync(join(project, 'dossier.png'));
    expect((await read('dossier.png')).status).toBe(400);
  });
});

describe('readImageFile — extension et contenu trompeurs', () => {
  it('un svg est refusé : il peut porter du script', async () => {
    writeFileSync(
      join(project, 'a.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const res = await read('a.svg');
    expect(res.status).toBe(415);
    expect('body' in res && res.body).toMatchObject({ error: 'pas_une_image' });
  });

  it.each([
    'notes.txt',
    'page.html',
    'LICENSE',
    'arch.tar.gz',
    'faux.png.md',
    'image.bmp',
    'image.ico',
  ])('l’extension de %s n’est pas une image acceptée : 415', async (name) => {
    writeFileSync(join(project, name), PNG);
    expect((await read(name)).status).toBe(415);
  });

  it('un fichier .png qui est en fait du HTML : 415, jamais servi', async () => {
    writeFileSync(join(project, 'piege.png'), '<html><script>alert(1)</script></html>');
    const res = await read('piege.png');
    expect(res.status).toBe(415);
    expect('image' in res).toBe(false);
  });

  it('un .png dont le contenu est celui d’un autre format d’image : 415', async () => {
    writeFileSync(join(project, 'jpeg-en-png.png'), JPEG);
    expect((await read('jpeg-en-png.png')).status).toBe(415);
  });

  it('un lien .png vers une cible qui n’est pas une image : 415', async () => {
    symlinkSync(join(outside, 'secret.txt'), join(project, 'faux.png'));
    expect((await read('faux.png')).status).toBe(403);
    writeFileSync(join(project, 'notes.txt'), 'texte');
    symlinkSync(join(project, 'notes.txt'), join(project, 'faux2.png'));
    expect((await read('faux2.png')).status).toBe(415);
  });
});

describe('readImageFile — taille', () => {
  it('un fichier trop gros : 413 trop_gros', async () => {
    writeFileSync(join(project, 'gros.png'), Buffer.concat([PNG, Buffer.alloc(MAX_IMAGE_BYTES)]));
    const res = await read('gros.png');
    expect(res.status).toBe(413);
    expect('body' in res && res.body).toMatchObject({ error: 'trop_gros' });
  });

  it('un fichier à la borne exacte se lit', async () => {
    writeFileSync(
      join(project, 'borne.png'),
      Buffer.concat([PNG, Buffer.alloc(MAX_IMAGE_BYTES - PNG.length)]),
    );
    expect((await read('borne.png')).status).toBe(200);
  });
});

describe('readImageFile — racine', () => {
  it('une racine de projet qui n’existe pas : 404 projet_introuvable', async () => {
    const res = await readImageFile({ projectRoot: join(sandbox, 'disparu') }, { path: 'a.png' });
    expect(res.status).toBe(404);
    expect('body' in res && res.body).toMatchObject({ error: 'projet_introuvable' });
  });
});
