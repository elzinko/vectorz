/**
 * Le rendu en ligne du Markdown d'une fiche (fiche 20261103191932074) : gras, italique et code mis en
 * forme, jamais de HTML interprété, un signe sans partenaire laissé tel quel.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { FichePage } from './FichePage.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

const PROJECT = BOARD_DATA.vectorz as BoardProject;

afterEach(cleanup);

const show = (text: string) =>
  render(<p>{inlineMarkdown(text)}</p>).container.firstElementChild as HTMLElement;

describe('inlineMarkdown', () => {
  it('met en forme le gras, l’italique et le code, sans leurs signes', () => {
    const p = show('un **gras**, un *italique* et du `code`');
    expect(p.textContent).toBe('un gras, un italique et du code');
    expect(p.querySelector('b')?.textContent).toBe('gras');
    expect(p.querySelector('i')?.textContent).toBe('italique');
    expect(p.querySelector('code')?.textContent).toBe('code');
  });

  it('un gras qui passe à la ligne reste du gras, pas d’un paragraphe à l’autre', () => {
    expect(show('**comment une\nméthode**').querySelector('b')?.textContent).toBe('comment une\nméthode');
    expect(show('**début\n\nfin**').querySelector('b')).toBeNull();
  });

  it('un glob ou un calcul écrit hors code reste du texte', () => {
    for (const text of ['lance src/**/*.ts ici', 'vaut 5*4*3', 'a/*.md et b/*.ts', 'mot*colle*mot']) {
      const p = show(text);
      expect(p.querySelector('i')).toBeNull();
      expect(p.textContent).toBe(text);
    }
    expect(show('(le *pourquoi*)').querySelector('i')?.textContent).toBe('pourquoi');
  });

  it('laisse les astérisques du code intacts', () => {
    const p = show('lance `ls *.md` ici');
    expect(p.querySelector('code')?.textContent).toBe('ls *.md');
    expect(p.querySelector('i')).toBeNull();
  });

  it('un signe sans partenaire reste affiché', () => {
    expect(show('a * b et un ` seul').textContent).toBe('a * b et un ` seul');
    expect(show('**ouvert sans fin').textContent).toBe('**ouvert sans fin');
  });

  it('un texte qui contient du HTML l’affiche comme du texte', () => {
    const p = show('<img src=x onerror=alert(1)> et <b>pas du gras</b>');
    expect(p.querySelector('img')).toBeNull();
    expect(p.querySelector('b')).toBeNull();
    expect(p.textContent).toBe('<img src=x onerror=alert(1)> et <b>pas du gras</b>');
  });
});

// fiche 20261130170402136 — un gras qui contient du code reste du gras
describe('inlineMarkdown — gras qui contient du code', () => {
  it('rend la phrase réelle de la règle « Human-Facing Artefact Lisibility »', () => {
    const file = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../../../../..',
      'products/mega-city/rules/documentation-guidelines/human-facing-lisibility.md',
    );
    const phrase = readFileSync(file, 'utf8')
      .split('\n')
      .find((line) => line.startsWith('La **fiche'));
    expect(phrase).toBeDefined();
    const p = show(phrase ?? '');
    expect([...p.querySelectorAll('b')].map((b) => b.textContent)).toEqual([
      'fiche features/<id>_*.md est la source unique',
      'corps de PR en est le RENDU',
    ]);
    expect(p.querySelector('b code')?.textContent).toBe('features/<id>_*.md');
    expect(p.textContent).not.toContain('**');
  });

  it('un gras avec un code, un glob dans le code, et un signe sans partenaire', () => {
    expect(show('un **gras `a*b` fin** ok').querySelector('b code')?.textContent).toBe('a*b');
    expect(show('**un ` seul** ok').querySelector('b')?.textContent).toBe('un ` seul');
    expect(show('**gras `ouvert** sans fin').querySelector('b')?.textContent).toBe('gras `ouvert');
  });

  it('un <script> dans un gras reste du texte', () => {
    const p = show('**<script>alert(1)</script> et `x*y`**');
    expect(p.querySelector('script')).toBeNull();
    expect(p.querySelector('b')?.textContent).toBe('<script>alert(1)</script> et x*y');
  });
});

describe('FichePage — le Markdown de la fiche', () => {
  const fiche: FicheDetail = {
    id: '20261103191932074',
    title: 'Une fiche',
    prio: 'P3',
    status: 'idea',
    ver: '',
    enclair: 'le **gras** compte',
    ctx: 'un *mot* et du `code`',
    crit: ['un critère **fort**'],
    verif: 'pnpm `brut` **brut**',
  };

  it('met en forme « En clair », le contexte, les critères et « Comment vérifier »', () => {
    render(<FichePage project={PROJECT} fiche={fiche} onOpenSprint={() => {}} onOpenObjectif={() => {}} onOpenRevue={() => {}} onOpenFile={() => {}} />);
    expect(screen.getByText('gras').tagName).toBe('B');
    expect(screen.getByText('mot').tagName).toBe('I');
    expect(screen.getByText('code').tagName).toBe('CODE');
    expect(screen.getByText('fort').tagName).toBe('B');
    const verifier = screen.getByRole('region', { name: 'Comment vérifier' });
    expect(within(verifier).getByText('brut', { selector: 'code' })).toBeTruthy();
    expect(within(verifier).getByText('brut', { selector: 'b' })).toBeTruthy();
  });
});

// fiche 20261103203943912 — les paragraphes et les listes à puces du contexte
