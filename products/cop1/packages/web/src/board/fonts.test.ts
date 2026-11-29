import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Fiche 20261129155450030 : mission control embarque IBM Plex, et seulement les sept graisses
 * de la maquette (Sans 400/500/600/700, Mono 400/500/600) en latin et latin étendu. Ce test lit
 * le fichier d'import et refuse une graisse, un alphabet ou une adresse extérieure de trop.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = join(HERE, '..', '..');
const read = (path: string) => readFileSync(path, 'utf8');

const fontsCss = read(join(HERE, 'fonts.css'));

interface FontFace {
  family: string;
  weight: string;
  src: string;
  unicodeRange: string | undefined;
}

function parseFontFaces(css: string): FontFace[] {
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  return blocks.map((block) => {
    const field = (name: string) => new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(block)?.[1].trim();
    return {
      family: (field('font-family') ?? '').replace(/['"]/g, ''),
      weight: field('font-weight') ?? '',
      src: field('src') ?? '',
      unicodeRange: field('unicode-range'),
    };
  });
}

const faces = parseFontFaces(fontsCss);
const key = (face: FontFace) => `${face.family} ${face.weight} ${face.src.includes('latin-ext') ? 'latin-ext' : 'latin'}`;

const EXPECTED = [
  ...[400, 500, 600, 700].flatMap((w) => ['latin', 'latin-ext'].map((s) => `IBM Plex Sans ${w} ${s}`)),
  ...[400, 500, 600].flatMap((w) => ['latin', 'latin-ext'].map((s) => `IBM Plex Mono ${w} ${s}`)),
];

describe('polices embarquées (fiche 20261129155450030)', () => {
  it('livre exactement les sept graisses de la maquette, en latin et latin étendu', () => {
    expect(faces.map(key).sort()).toEqual([...EXPECTED].sort());
  });

  it('ne livre que du woff2, tiré des paquets @fontsource, sans adresse extérieure', () => {
    for (const face of faces) {
      const urls = [...face.src.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));
      expect(urls).toHaveLength(1);
      expect(urls[0]).toMatch(/^@fontsource\/ibm-plex-(sans|mono)\/files\/.+-normal\.woff2$/);
      expect(face.src).toContain("format('woff2')");
    }
    expect(fontsCss).not.toMatch(/https?:|\/\//);
    expect(fontsCss).not.toContain('@import');
  });

  it('porte un unicode-range par face, pour que latin et latin étendu ne se couvrent pas', () => {
    for (const face of faces) expect(face.unicodeRange, key(face)).toMatch(/^U\+/);
  });

  it("lie chaque face à un fichier réellement présent dans le paquet installé", () => {
    for (const face of faces) {
      const path = /url\(['"]?([^'")]+)['"]?\)/.exec(face.src)![1];
      expect(existsSync(join(WEB_ROOT, 'node_modules', path)), path).toBe(true);
    }
  });

  it("déclare les deux paquets en version exacte dans le package.json de l'écran", () => {
    const deps = JSON.parse(read(join(WEB_ROOT, 'package.json'))).dependencies as Record<string, string>;
    expect(deps['@fontsource/ibm-plex-sans']).toMatch(/^\d+\.\d+\.\d+$/);
    expect(deps['@fontsource/ibm-plex-mono']).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("importe le fichier de polices une fois, depuis main.tsx, sans rien ajouter à board.css", () => {
    expect(read(join(HERE, '..', 'main.tsx'))).toContain("import './board/fonts.css';");
    const boardCss = read(join(HERE, 'board.css'));
    expect(boardCss).not.toContain('@font-face');
    expect(boardCss).not.toMatch(/url\(\s*['"]?https?:/);
    expect(boardCss).not.toMatch(/@import\s+url/);
  });

  it('garde la police du système en repli, dans le même ordre', () => {
    const boardCss = read(join(HERE, 'board.css'));
    expect(boardCss).toContain('--font-ui: "IBM Plex Sans", system-ui, -apple-system, sans-serif;');
    expect(boardCss).toContain('--font-data: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;');
  });

  it('cite la licence OFL à côté de la dépendance', () => {
    const notice = read(join(WEB_ROOT, 'THIRD-PARTY-FONTS.md'));
    expect(notice).toContain('SIL Open Font License');
    expect(notice).toContain('@fontsource/ibm-plex-sans');
    expect(notice).toContain('@fontsource/ibm-plex-mono');
  });
});
