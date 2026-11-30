/**
 * Le rendu d'un document Markdown entier (fiche 20261128093846710) : titres, listes, tableaux, blocs
 * de code, liens. Aucun HTML n'est interprété : une balise dans le texte reste du texte.
 */
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { markdownDocument } from './markdownDocument.js';

afterEach(cleanup);

const show = (text: string): HTMLElement =>
  render(<div>{markdownDocument(text)}</div>).container.firstElementChild as HTMLElement;

describe('markdownDocument', () => {
  it('rend les titres de niveau 1 à 4 comme des titres, sans leurs dièses', () => {
    const doc = show('# Un\n\n## Deux\n\n### Trois\n\n#### Quatre');
    expect(doc.querySelector('h1')?.textContent).toBe('Un');
    expect(doc.querySelector('h2')?.textContent).toBe('Deux');
    expect(doc.querySelector('h3')?.textContent).toBe('Trois');
    expect(doc.querySelector('h4')?.textContent).toBe('Quatre');
    expect(doc.textContent).not.toContain('#');
  });

  it('rend une liste à puces et une liste numérotée', () => {
    const doc = show('- a\n- b\n\n1. un\n2. deux');
    expect([...doc.querySelectorAll('ul > li')].map((li) => li.textContent)).toEqual(['a', 'b']);
    expect([...doc.querySelectorAll('ol > li')].map((li) => li.textContent)).toEqual(['un', 'deux']);
  });

  it('rend un tableau avec son en-tête et ses lignes', () => {
    const doc = show('| Nom | État |\n| --- | :-: |\n| a | **ok** |\n| b | `ko` |');
    expect([...doc.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Nom', 'État']);
    const rows = [...doc.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent));
    expect(rows).toEqual([
      ['a', 'ok'],
      ['b', 'ko'],
    ]);
    expect(doc.querySelector('tbody b')?.textContent).toBe('ok');
  });

  it('rend un bloc de code tel quel, sans mise en forme à l’intérieur', () => {
    const doc = show('```ts\nconst a = **1**;\n# pas un titre\n```');
    const code = doc.querySelector('pre code');
    expect(code?.textContent).toBe('const a = **1**;\n# pas un titre');
    expect(doc.querySelector('h1')).toBeNull();
    expect(doc.querySelector('b')).toBeNull();
  });

  it('un bloc de code jamais refermé garde tout le reste du texte', () => {
    expect(show('```\nligne 1\nligne 2').querySelector('pre code')?.textContent).toBe('ligne 1\nligne 2');
  });

  it('rend un lien absolu cliquable, qui s’ouvre ailleurs sans donner l’origine', () => {
    const a = show('voir [la doc](https://example.com/doc) ici').querySelector('a');
    expect(a?.textContent).toBe('la doc');
    expect(a?.getAttribute('href')).toBe('https://example.com/doc');
    expect(a?.getAttribute('target')).toBe('_blank');
    expect(a?.getAttribute('rel')).toContain('noopener');
  });

  it('un lien relatif reste du texte : le fichier cité n’est pas ouvrable d’ici', () => {
    const doc = show('voir [la fiche](features/0001-x.md)');
    expect(doc.querySelector('a')).toBeNull();
    expect(doc.textContent).toBe('voir la fiche (features/0001-x.md)');
  });

  it('un lien javascript: ne devient jamais un lien', () => {
    const doc = show('[clic](javascript:alert(1))');
    expect(doc.querySelector('a')).toBeNull();
  });

  it('n’interprète aucune balise HTML : elle s’affiche en texte', () => {
    const doc = show('<script>alert(1)</script> et <b>gras</b>\n\n<img src=x onerror=alert(1)>');
    expect(doc.querySelector('script')).toBeNull();
    expect(doc.querySelector('img')).toBeNull();
    expect(doc.querySelector('b')).toBeNull();
    expect(doc.textContent).toContain('<script>alert(1)</script>');
  });

  it('rend une citation et un filet', () => {
    const doc = show('> une citation\n\n---\n\nAprès');
    expect(doc.querySelector('blockquote')?.textContent).toBe('une citation');
    expect(doc.querySelector('hr')).not.toBeNull();
  });

  it('met en forme le gras, l’italique et le code dans un paragraphe, et garde les sauts de paragraphe', () => {
    const doc = show('un **gras** et du `code`\n\nsecond paragraphe');
    expect(doc.querySelectorAll('p')).toHaveLength(2);
    expect(doc.querySelector('p b')?.textContent).toBe('gras');
  });

  it('saute le front-matter YAML d’en-tête pour le montrer en bloc de métadonnées', () => {
    const doc = show('---\nid: "1"\ntitle: Un titre\n---\n\n# Corps');
    expect(doc.querySelector('h1')?.textContent).toBe('Corps');
    expect(doc.querySelector('pre.md-meta')?.textContent).toBe('id: "1"\ntitle: Un titre');
  });

  it('avec `hideMeta`, le front-matter n’est pas rendu et le corps reste entier (page de revue)', () => {
    const { container } = render(<div>{markdownDocument('---\nverdict: GO\n---\n\n# Corps\n\nUn paragraphe.', { hideMeta: true })}</div>);
    expect(container.querySelector('pre.md-meta')).toBeNull();
    expect(container.textContent).not.toContain('verdict: GO');
    expect(container.querySelector('h1')?.textContent).toBe('Corps');
    expect(container.querySelector('p')?.textContent).toBe('Un paragraphe.');
  });

  it('un fichier piégé ne fige pas le rendu : 300 000 « [ » d’affilée s’affichent tels quels, vite', () => {
    const hostile = '['.repeat(300_000);
    const start = performance.now();
    const doc = show(hostile);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(doc.textContent).toBe(hostile);
    expect(doc.querySelector('a')).toBeNull();
  });

  it('beaucoup de paragraphes de « [ » sous la borne restent rapides, et un vrai lien y est toujours reconnu', () => {
    const hostile = `${Array.from({ length: 25 }, () => '['.repeat(19_000)).join('\n\n')}\n\n[site](https://exemple.test)`;
    const start = performance.now();
    const doc = show(hostile);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(doc.querySelector('a')?.getAttribute('href')).toBe('https://exemple.test');
  });

  it('rend « - [ ] » et « - [x] » comme des cases en lecture seule, suivies du texte', () => {
    const doc = show('- [ ] à faire\n- [x] fait\n- [X] fait aussi\n- simple');
    const items = Array.from(doc.querySelectorAll('li'));
    expect(items).toHaveLength(4);
    const boxes = Array.from(doc.querySelectorAll('[role="checkbox"]'));
    expect(boxes.map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'true', 'true']);
    expect(doc.querySelector('input')).toBeNull();
    expect(items.map((li) => li.textContent)).toEqual(['à faire', 'fait', 'fait aussi', 'simple']);
    expect(items[3]?.querySelector('[role="checkbox"]')).toBeNull();
  });

  it('une case n’est reconnue qu’en tête d’item : « [ ] » au milieu du texte reste du texte', () => {
    const doc = show('- voir [ ] ici');
    expect(doc.querySelector('[role="checkbox"]')).toBeNull();
    expect(doc.textContent).toBe('voir [ ] ici');
  });

  it('un texte vide ne donne rien', () => {
    expect(show('').childElementCount).toBe(0);
  });

  describe('les images (fiche 20261129163317060)', () => {
    const withImages = (text: string): HTMLElement =>
      render(<div>{markdownDocument(text, { image: (alt, src) => <i data-src={src}>{alt}</i> })}</div>).container.firstElementChild as HTMLElement;

    it('confie `![texte](cible)` au rendu de l’appelant, sans le « ! » ni les crochets', () => {
      const doc = withImages('Avant : ![la liste](../docs/a.png) puis ![le détail](b.png) fin');
      expect([...doc.querySelectorAll('i')].map((i) => [i.textContent, i.getAttribute('data-src')])).toEqual([
        ['la liste', '../docs/a.png'],
        ['le détail', 'b.png'],
      ]);
      expect(doc.querySelector('p')?.textContent).toBe('Avant : la liste puis le détail fin');
    });

    it('un lien ordinaire garde son rendu, une image à côté d’un lien aussi', () => {
      const doc = withImages('[site](https://exemple.test) ![x](y.png)');
      expect(doc.querySelector('a')?.getAttribute('href')).toBe('https://exemple.test');
      expect(doc.querySelectorAll('i')).toHaveLength(1);
    });

    it('un lien dont l’appelant dit que la cible est une image se rend comme une image ; sans ce signal, c’est un lien', () => {
      const render2 = (imageLink?: (t: string) => boolean): HTMLElement =>
        render(<div>{markdownDocument('[a](x.png) et [b](https://e.test/y.png)', { image: (alt) => <i>{alt}</i>, imageLink })}</div>).container
          .firstElementChild as HTMLElement;
      const doc = render2((t) => t.startsWith('x'));
      expect([...doc.querySelectorAll('i')].map((i) => i.textContent)).toEqual(['a']);
      expect(doc.querySelector('a')?.getAttribute('href')).toBe('https://e.test/y.png');
      expect(render2().querySelector('i')).toBeNull();
    });

    it('sans rendu d’image, `![texte](cible)` reste du texte lisible : rien ne se charge', () => {
      const doc = show('![avant](a.png)');
      expect(doc.querySelector('img')).toBeNull();
      expect(doc.textContent).toContain('avant (a.png)');
    });

    it('une image dans une liste et dans une citation se rend aussi', () => {
      expect(withImages('- ![a](a.png)\n- ![b](b.png)').querySelectorAll('li i')).toHaveLength(2);
      expect(withImages('> ![a](a.png)').querySelectorAll('blockquote i')).toHaveLength(1);
    });

    it('dans un bloc de code, une image reste du texte', () => {
      const doc = withImages('```\n![a](a.png)\n```');
      expect(doc.querySelector('i')).toBeNull();
      expect(doc.querySelector('pre code')?.textContent).toBe('![a](a.png)');
    });
  });
});

// fiche 20261130170402136 — aucune clé en double dans les vrais fichiers de la méthode
describe('markdownDocument — clés uniques', () => {
  const repoFile = (path: string): string =>
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../../../..', path), 'utf8');

  const keyWarnings = (text: string): string[] => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<div>{markdownDocument(text)}</div>);
      return spy.mock.calls.map((call) => String(call[0]) + String(call[1] ?? ''));
    } finally {
      spy.mockRestore();
    }
  };

  it('le SKILL.md de /ezk-sprint se rend sans avertissement de clé', () => {
    expect(keyWarnings(repoFile('products/mega-city/skills/ezk-sprint/SKILL.md'))).toEqual([]);
  });

  it('un paragraphe qui mêle gras, lien et gras ne répète aucune clé', () => {
    expect(keyWarnings('**a** [l](https://e.test) **b** `c` [m](https://e.test) *d*')).toEqual([]);
  });

  it('des listes à plusieurs puces avec gras et liens ne répètent aucune clé', () => {
    expect(keyWarnings('- **a** [l](https://e.test) **b**\n- **c** [m](https://e.test) **d**\n\n1. **e** [n](x) **f**')).toEqual([]);
  });
});
