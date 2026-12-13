/**
 * La page « Un fichier Markdown » (fiche 20261128093846710) : le nom et le chemin du fichier, le geste
 * « Ouvrir dans l'éditeur » qui MONTRE sa commande sans rien lancer, le Markdown rendu (jamais le texte
 * brut), et une phrase claire quand le fichier ne se lit pas — jamais une page vide.
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileRow, FileView } from './FileView.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const answer = (status: number, body: unknown) => {
  const fetchMock = vi.fn(async () => ({ status, ok: status < 400, json: async () => body }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('FileView', () => {
  it('demande le fichier au daemon, avec le projet, le chemin et la racine', async () => {
    const fetchMock = answer(200, { name: 'a.md', path: 'docs/a.md', text: '# T' });
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    await screen.findByRole('heading', { level: 1, name: 'T' });
    expect(fetchMock).toHaveBeenCalledWith('/api/file/vectorz?path=docs%2Fa.md&base=projet');
  });

  it('montre le nom et le chemin du fichier, puis son Markdown rendu', async () => {
    answer(200, { name: 'SKILL.md', path: 'products/mega-city/skills/ezk-sprint/SKILL.md', text: '# Chef d’atelier\n\n- start\n- close' });
    render(<FileView projet="vectorz" path="products/mega-city/skills/ezk-sprint/SKILL.md" base="methode" backLabel="Sprints" onBack={() => {}} />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Chef d’atelier' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'SKILL.md' })).toBeTruthy();
    expect(screen.getByText('products/mega-city/skills/ezk-sprint/SKILL.md')).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['start', 'close']);
    expect(screen.queryByText(/# Chef/)).toBeNull();
  });

  it('la déclaration YAML d’une métrique se montre telle quelle, en bloc de code, jamais lue comme du Markdown', async () => {
    const yaml = '# commentaire\nid: tuyau-sans-pipefail\nsonde: transcripts\n';
    answer(200, { name: 'tuyau-sans-pipefail.yml', path: 'products/mega-city/metrics/tuyau-sans-pipefail.yml', text: yaml });
    render(<FileView projet="vectorz" path="products/mega-city/metrics/tuyau-sans-pipefail.yml" base="methode" backLabel="Mesures" onBack={() => {}} />);
    const bloc = await screen.findByLabelText('Texte du fichier');
    expect(bloc.tagName).toBe('PRE');
    expect(bloc.textContent).toBe(yaml);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('« Ouvrir dans l’éditeur » montre la commande sans rien lancer', async () => {
    const fetchMock = answer(200, { name: 'a.md', path: 'docs/a.md', text: 'x' });
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    await screen.findByText('x');
    expect(screen.queryByText(/à lancer/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir dans l’éditeur' }));
    expect(screen.getByRole('status').textContent).toContain('code docs/a.md');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('met entre guillemets un chemin qui porte une espace', async () => {
    answer(200, { name: 'a b.md', path: 'docs/a b.md', text: 'x' });
    render(<FileView projet="vectorz" path="docs/a b.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    await screen.findByText('x');
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir dans l’éditeur' }));
    expect(screen.getByRole('status').textContent).toContain('code "docs/a b.md"');
  });

  it('un refus du daemon s’affiche avec sa phrase, pas une page vide', async () => {
    answer(403, { error: 'hors_racine', message: 'Ce chemin sort du projet et de la méthode : il ne se lit pas.' });
    render(<FileView projet="vectorz" path="../x.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('Ce chemin sort du projet et de la méthode');
  });

  it('un fichier absent s’affiche avec sa phrase', async () => {
    answer(404, { error: 'introuvable', message: 'Ce fichier n’existe pas.' });
    render(<FileView projet="vectorz" path="docs/absent.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('Ce fichier n’existe pas.');
  });

  it('un daemon injoignable donne une phrase claire', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('réseau'); }));
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('serveur de mission control injoignable');
  });

  it('une réponse illisible donne une phrase claire', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, ok: true, json: async () => { throw new Error('json'); } })));
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('réponse illisible');
  });

  it('une réponse sans texte donne une phrase claire', async () => {
    answer(200, { name: 'a.md', path: 'docs/a.md' });
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('réponse illisible');
  });

  it('un fichier vide le dit, au lieu d’une page vide', async () => {
    answer(200, { name: 'a.md', path: 'docs/a.md', text: '  \n' });
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Ce fichier est vide.'));
  });

  it('dit « lecture du fichier… » pendant le chargement', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => undefined)));
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="Sprints" onBack={() => {}} />);
    expect(screen.getByRole('status').textContent).toContain('lecture du fichier');
  });
});

describe('FileRow', () => {
  it('montre le chemin publié et un « Afficher » qui ouvre le fichier, avec sa racine', async () => {
    const open = vi.fn();
    render(<FileRow path="docs/a.md" onOpenFile={open} />);
    expect(screen.getByText('docs/a.md')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Afficher' }));
    expect(open).toHaveBeenCalledWith('docs/a.md', undefined);
  });

  it('sans chemin publié, la ligne dit « non publié » et n’a aucun bouton', () => {
    render(<FileRow path={null} onOpenFile={vi.fn()} />);
    expect(screen.getByText('non publié')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('un chemin vide compte comme non publié', () => {
    render(<FileRow path="" onOpenFile={vi.fn()} />);
    expect(screen.getByText('non publié')).toBeTruthy();
  });

  it('sans geste d’ouverture branché, le chemin s’écrit sans bouton', () => {
    render(<FileRow path="docs/a.md" />);
    expect(screen.getByText('docs/a.md')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('FileView — le retour (fiche 20261129163317024)', () => {
  it('le bouton nomme la page d’où l’on vient et y ramène', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, json: async () => ({ name: 'a.md', text: '# A' }) }) as Response));
    const onBack = vi.fn();
    render(<FileView projet="vectorz" path="docs/a.md" base="projet" backLabel="/ezk-sprint" onBack={onBack} />);
    await userEvent.click(screen.getByRole('button', { name: '← /ezk-sprint' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
