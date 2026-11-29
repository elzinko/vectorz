/**
 * La page d'une fiche rend son Markdown, ses preuves d'écran et toutes ses sections (fiche
 * 20261129163317060) : « Contexte », « Proposition », « Comment vérifier » et « Notes / décisions » passent
 * par le rendu Markdown sûr ; une capture citée se lit par la route d'image du serveur local ; la pastille
 * de l'objectif ouvre la page de l'objectif.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FichePage, type FichePageProps, pathFromFiche } from './FichePage.js';
import { BOARD_DATA } from './testing/sampleBoard.js';
import type { BoardProject, FicheDetail } from './types.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = BOARD_DATA.vectorz as BoardProject;
const FICHE_FILE = 'features/done/20261102123552181_une-fiche.md';

const fiche: FicheDetail = {
  id: '20261102123552181',
  title: 'Une fiche à juger',
  prio: 'P2',
  status: 'ready',
  ver: '',
  enclair: 'Le résumé',
  ctx: 'Le contexte',
  crit: ['un critère'],
  verif: 'pnpm test',
  file: FICHE_FILE,
};

function page(over: Partial<FicheDetail> = {}, props: Partial<FichePageProps> = {}) {
  const handlers = { onOpenSprint: vi.fn(), onOpenObjectif: vi.fn(), onOpenRevue: vi.fn(), onOpenFile: vi.fn() };
  const view = render(<FichePage project={project} fiche={{ ...fiche, ...over }} {...handlers} {...props} />);
  return { ...view, ...handlers };
}

const region = (name: string): HTMLElement => screen.getByRole('region', { name });
const imgOf = (name: string): HTMLImageElement => region(name).querySelector('img') as HTMLImageElement;

describe('FichePage — le Markdown des sections', () => {
  it('« Comment vérifier » montre ses commandes en blocs de code, sans barrière visible', () => {
    page({ verif: '- une vue\n\n```bash\npnpm --dir products/mega-city gate\n```\n\n`pnpm build` puis la suite' });
    const card = region('Comment vérifier');
    expect(card.querySelector('pre code')?.textContent).toBe('pnpm --dir products/mega-city gate');
    expect(card.textContent).not.toContain('```');
    expect(within(card).getByText('pnpm build', { selector: 'code' })).toBeTruthy();
  });

  it('le contexte, la proposition et les notes passent par le même rendu Markdown', () => {
    page({ ctx: '- un\n- deux', proposition: '1. **Méthode**\n2. Écran', notes: '> décidé\n\n```\nuneCommande\n```' });
    expect(region('Contexte / problème').querySelectorAll('ul > li')).toHaveLength(2);
    expect(within(region('Proposition')).getByText('Méthode').tagName).toBe('B');
    expect(region('Proposition').querySelectorAll('ol > li')).toHaveLength(2);
    expect(region('Notes / décisions').querySelector('blockquote')?.textContent).toBe('décidé');
    expect(region('Notes / décisions').querySelector('pre code')?.textContent).toBe('uneCommande');
  });

  it('une fiche sans « Proposition » ni « Notes » le dit : non publié', () => {
    page({ proposition: undefined, notes: undefined });
    for (const name of ['Proposition', 'Notes / décisions']) expect(within(region(name)).getByText('non publié')).toBeTruthy();
  });

  it('aucun HTML ni lien dangereux d’une fiche n’est exécuté', () => {
    const hostile = [
      '<script>window.pwned = 1</script>',
      '<img src=x onerror="window.pwned = 2">',
      '<a href="javascript:window.pwned = 3">html</a>',
      '[clic](javascript:window.pwned=4)',
      '[données](data:text/html,<script>1</script>)',
      '![piège](javascript:window.pwned=5)',
      '![pixel](https://evil.test/pixel.png)',
      '![autre](//evil.test/pixel.png)',
    ].join('\n\n');
    page({ verif: hostile, ctx: hostile, proposition: hostile, notes: hostile });
    for (const name of ['Contexte / problème', 'Proposition', 'Comment vérifier', 'Notes / décisions']) {
      const card = region(name);
      expect(card.querySelector('script'), name).toBeNull();
      expect(card.querySelector('[onerror]'), name).toBeNull();
      expect(card.querySelector('a[href^="javascript"], a[href^="data"]'), name).toBeNull();
      expect(card.querySelector('img'), name).toBeNull();
      expect(card.textContent, name).toContain('<script>window.pwned = 1</script>');
      expect(within(card).getAllByText(/adresse hors du projet/), name).toHaveLength(3);
    }
    expect((window as unknown as { pwned?: number }).pwned).toBeUndefined();
  });
});

describe('FichePage — les captures citées', () => {
  it('une capture citée s’affiche par la route d’image du serveur local, son chemin lu depuis le dossier de la fiche', () => {
    page({ verif: '![avant](../../docs/pr-evidence/20261102123552181/avant.png)\n\n![après](../../docs/pr-evidence/20261102123552181/apres.png)' });
    const imgs = [...region('Comment vérifier').querySelectorAll('img')];
    expect(imgs.map((i) => i.getAttribute('alt'))).toEqual(['avant', 'après']);
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual([
      '/api/image/vectorz?path=docs%2Fpr-evidence%2F20261102123552181%2Favant.png',
      '/api/image/vectorz?path=docs%2Fpr-evidence%2F20261102123552181%2Fapres.png',
    ]);
  });

  it('une capture citée par un lien `[texte](x.png)` s’affiche aussi, avec son texte en légende ; un lien absolu reste un lien', () => {
    page({
      verif: '- Preuves : [liste Fiches](../../docs/pr-evidence/x/liste.png) · [une fiche](../../docs/pr-evidence/x/fiche.png)\n- voir [le site](https://exemple.test/a.png) et [la note](../../docs/note.md)',
    });
    const card = region('Comment vérifier');
    expect([...card.querySelectorAll('img')].map((i) => i.getAttribute('alt'))).toEqual(['liste Fiches', 'une fiche']);
    expect(card.querySelector('.fp-proof-cap')?.textContent).toBe('liste Fiches');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('https://exemple.test/a.png');
    expect(card.textContent).toContain('la note (../../docs/note.md)');
  });

  it('une fiche encore dans features/ cite ses captures par `../docs/…`', () => {
    page({ file: 'features/20261102123552181_une-fiche.md', verif: '![avant](../docs/pr-evidence/x/avant.png)' });
    expect(imgOf('Comment vérifier').getAttribute('src')).toBe('/api/image/vectorz?path=docs%2Fpr-evidence%2Fx%2Favant.png');
  });

  it('une cible qui remonte au-delà du projet n’est pas redressée : le serveur local la refuse, et l’écran dit pourquoi', async () => {
    const message = 'Ce chemin sort du projet et de la méthode : il ne se lit pas.';
    const fetchMock = vi.fn(async () => ({ status: 403, json: async () => ({ error: 'hors_racine', message }) }) as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);
    page({ verif: '![dehors](../../../../etc/secret.png)' });
    const img = imgOf('Comment vérifier');
    expect(img.getAttribute('src')).toBe('/api/image/vectorz?path=..%2F..%2Fetc%2Fsecret.png');
    fireEvent.error(img);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(message);
    expect(alert.textContent).toContain('dehors');
    expect(imgOf('Comment vérifier')).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('/api/image/vectorz?path=..%2F..%2Fetc%2Fsecret.png');
  });

  it('un serveur qui ne répond pas : la raison le dit, la page reste debout', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('réseau'))));
    page({ verif: '![x](a.png)' });
    fireEvent.error(imgOf('Comment vérifier'));
    expect((await screen.findByRole('alert')).textContent).toContain('ne répond pas');
  });

  it('un encodage « %2e%2e » est décodé avant d’être envoyé : le serveur voit la vraie remontée', () => {
    page({ verif: '![x](%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/secret.png)' });
    expect(imgOf('Comment vérifier').getAttribute('src')).toBe('/api/image/vectorz?path=..%2F..%2Fetc%2Fsecret.png');
  });

  it('un chemin absolu est envoyé tel quel, jamais ramené sous le projet', () => {
    page({ verif: '![x](/etc/passwd.png)' });
    expect(imgOf('Comment vérifier').getAttribute('src')).toBe('/api/image/vectorz?path=%2Fetc%2Fpasswd.png');
  });

  it('sans chemin de fiche publié, l’image ne peut pas être située : « non publié » avec la raison', () => {
    page({ file: undefined, verif: '![avant](a.png)' });
    const card = region('Comment vérifier');
    expect(card.querySelector('img')).toBeNull();
    expect(card.textContent).toContain('non publié');
    expect(card.textContent).toContain('avant');
  });

  it('pathFromFiche lit la cible depuis le dossier de la fiche et ne redresse jamais une remontée', () => {
    expect(pathFromFiche('features/done/f.md', '../../docs/a.png')).toBe('docs/a.png');
    expect(pathFromFiche('features/f.md', './x/../y.png')).toBe('features/y.png');
    expect(pathFromFiche('features/f.md', '../../../a.png')).toBe('../../a.png');
    expect(pathFromFiche('f.md', 'a%20b.png')).toBe('a b.png');
    expect(pathFromFiche('features/f.md', '%E0%A4%A.png')).toBe('features/%E0%A4%A.png');
  });
});

describe('FichePage — la pastille de l’objectif', () => {
  it('ouvre la page de l’objectif, et seulement elle', async () => {
    const { onOpenObjectif, onOpenSprint, onOpenFile } = page({ objectif: 'board' });
    await userEvent.click(screen.getByRole('button', { name: 'board' }));
    expect(onOpenObjectif).toHaveBeenCalledExactlyOnceWith('board');
    expect(onOpenSprint).not.toHaveBeenCalled();
    expect(onOpenFile).not.toHaveBeenCalled();
  });

  it('sans objectif publié, aucune pastille', () => {
    const { container } = page();
    expect(container.querySelector('.chip.ms')).toBeNull();
  });
});
