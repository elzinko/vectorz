/**
 * Le rendu d'un document Markdown entier (fiche 20261128093846710) : titres, listes, tableaux, blocs de
 * code, citations, liens. Tout devient des éléments React ; aucun HTML n'est injecté, une balise dans
 * le texte reste du texte. Le gras, l'italique et le code en ligne passent par `inlineMarkdown`.
 *
 * Les liens : seul un lien absolu en http(s) ou mailto devient cliquable. Un lien relatif désigne un
 * fichier du dépôt que cette page n'ouvre pas : il reste lisible, suivi de sa cible entre parenthèses.
 */
import type { ReactNode } from 'react';
import { inlineMarkdown } from './inlineMarkdown.js';

// Libellé et cible bornés : sans borne, une suite de « [ » jamais refermée coûte un temps quadratique.
const LINK = /\[([^\]\n]{1,300})\]\(([^)\s]{1,2000})\)/g;
/** Au-delà, un paragraphe s'affiche tel quel, sans mise en forme : le rendu reste court sur un fichier piégé. */
const INLINE_MAX = 20_000;
const SAFE_URL = /^(https?:\/\/|mailto:)/i;
const HEADING = /^(#{1,4}) +(\S.*?)\s*#*\s*$/;
const FENCE = /^\s*```(.*)$/;
const BULLET = /^\s*[-*+] +(\S.*)$/;
const TASK = /^\[([ xX])\] +(\S.*)$/;
const ORDERED = /^\s*\d+[.)] +(\S.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^\s*> ?(.*)$/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_SEPARATOR = /^\s*\|(\s*:?-{1,}:?\s*\|)+\s*$/;

/**
 * Ce que l'appelant sait faire d'une image `![texte](cible)` : rendre l'élément, ou rien (l'image reste du
 * texte). Le rendu ne charge jamais une image de lui-même : une cible n'est jamais mise dans un `src` ici.
 */
export type ImageRenderer = (alt: string, src: string) => ReactNode;

export interface MarkdownOptions {
  image?: ImageRenderer;
  /**
   * Un lien `[texte](cible)` dont la cible désigne une image se rend comme une image quand cette fonction le
   * dit (une fiche cite souvent ses captures par un lien). Sans `image`, elle ne sert à rien.
   */
  imageLink?: (target: string) => boolean;
  /** L'en-tête YAML du fichier n'est pas rendu : la page qui l'affiche en montre déjà les champs utiles. */
  hideMeta?: boolean;
}

/** Le texte d'un paragraphe : images et liens d'abord, le reste par le rendu en ligne. */
function inline(text: string, options: MarkdownOptions): ReactNode[] {
  const { image, imageLink } = options;
  if (text.length > INLINE_MAX) return [text];
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label = '', url = ''] = match;
    let start = match.index ?? 0;
    const banged = image !== undefined && start > 0 && text[start - 1] === '!' && start - 1 >= last;
    if (banged) start -= 1; // le « ! » appartient à l'image, pas au texte qui précède
    if (start > last) out.push(...inlineMarkdown(text.slice(last, start), `t${last}-`));
    if (image !== undefined && (banged || imageLink?.(url) === true)) {
      out.push(<span key={`i${start}`}>{image(label, url)}</span>);
      last = start + whole.length + (banged ? 1 : 0);
      continue;
    }
    out.push(
      SAFE_URL.test(url) ? (
        <a key={`l${start}`} href={url} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <span key={`l${start}`}>{`${label} (${url})`}</span>
      ),
    );
    last = start + whole.length;
  }
  if (last < text.length) out.push(...inlineMarkdown(text.slice(last), `t${last}-`));
  return out;
}

const cells = (row: string): string[] =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** Sépare l'en-tête `---` … `---` du début de fichier (métadonnées) du corps du document. */
function splitFrontMatter(lines: string[]): { meta: string | null; body: string[] } {
  if (lines[0]?.trim() !== '---') return { meta: null, body: lines };
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end < 0) return { meta: null, body: lines };
  return { meta: lines.slice(1, end).join('\n'), body: lines.slice(end + 1) };
}

/** Un item de liste ; « [ ] » et « [x] » en tête d'une puce deviennent une case en lecture seule (aucun champ actif). */
function listItem(item: string, bullet: boolean, inline: (text: string) => ReactNode[]): ReactNode {
  const task = bullet ? TASK.exec(item) : null;
  if (!task) return inline(item);
  const checked = task[1] !== ' ';
  return (
    <>
      <span className={checked ? 'md-check on' : 'md-check'} role="checkbox" aria-checked={checked} aria-readonly="true" />
      {inline(task[2] ?? '')}
    </>
  );
}

export function markdownDocument(text: string, options: MarkdownOptions = {}): ReactNode[] {
  const inl = (t: string): ReactNode[] => inline(t, options);
  const { meta, body } = splitFrontMatter(text.replace(/\r\n?/g, '\n').split('\n'));
  const blocks: ReactNode[] = [];
  const push = (node: ReactNode): number => blocks.push(node);
  if (meta !== null && !options.hideMeta) push(<pre key="meta" className="md-meta">{meta}</pre>);

  let i = 0;
  while (i < body.length) {
    const line = body[i] ?? '';
    const key = blocks.length;
    const fence = FENCE.exec(line);
    const heading = HEADING.exec(line);
    if (line.trim() === '') {
      i++;
    } else if (fence) {
      const code: string[] = [];
      for (i++; i < body.length && !FENCE.test(body[i] ?? ''); i++) code.push(body[i] ?? '');
      i++; // la ligne fermante, si elle existe
      push(
        <pre key={key} className="md-code">
          <code>{code.join('\n')}</code>
        </pre>,
      );
    } else if (heading?.[1] !== undefined && heading[2] !== undefined) {
      const Tag = `h${heading[1].length}` as 'h1' | 'h2' | 'h3' | 'h4';
      push(<Tag key={key}>{inl(heading[2])}</Tag>);
      i++;
    } else if (RULE.test(line)) {
      push(<hr key={key} />);
      i++;
    } else if (TABLE_ROW.test(line) && TABLE_SEPARATOR.test(body[i + 1] ?? '')) {
      const head = cells(line);
      const rows: string[][] = [];
      for (i += 2; i < body.length && TABLE_ROW.test(body[i] ?? ''); i++) rows.push(cells(body[i] ?? ''));
      push(
        <div key={key} className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                {head.map((h, c) => (
                  <th key={c}>{inl(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {head.map((_, c) => (
                    <td key={c}>{inl(row[c] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (QUOTE.test(line)) {
      const quoted: string[] = [];
      for (; i < body.length && QUOTE.test(body[i] ?? ''); i++) quoted.push(QUOTE.exec(body[i] ?? '')?.[1] ?? '');
      push(<blockquote key={key}>{inl(quoted.join('\n'))}</blockquote>);
    } else if (BULLET.test(line) || ORDERED.test(line)) {
      const ordered = !BULLET.test(line);
      const pattern = ordered ? ORDERED : BULLET;
      const items: string[] = [];
      for (; i < body.length; i++) {
        const current = body[i] ?? '';
        const item = pattern.exec(current);
        if (item?.[1] !== undefined) items.push(item[1]);
        else if (items.length > 0 && /^\s+\S/.test(current) && !BULLET.test(current) && !ORDERED.test(current)) {
          items[items.length - 1] += `\n${current.trim()}`;
        } else break;
      }
      const List = ordered ? 'ol' : 'ul';
      push(
        <List key={key}>
          {items.map((item, n) => (
            <li key={n}>{listItem(item, !ordered, inl)}</li>
          ))}
        </List>,
      );
    } else {
      const paragraph: string[] = [];
      for (; i < body.length && isParagraphLine(body, i); i++) paragraph.push(body[i] ?? '');
      push(<p key={key}>{inl(paragraph.join('\n'))}</p>);
    }
  }
  return blocks;
}

/** Une ligne prolonge le paragraphe tant qu'elle n'ouvre pas un autre bloc. */
function isParagraphLine(lines: string[], i: number): boolean {
  const line = lines[i] ?? '';
  if (line.trim() === '') return false;
  if (FENCE.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line)) return false;
  if (BULLET.test(line) || ORDERED.test(line)) return false;
  return !(TABLE_ROW.test(line) && TABLE_SEPARATOR.test(lines[i + 1] ?? ''));
}
