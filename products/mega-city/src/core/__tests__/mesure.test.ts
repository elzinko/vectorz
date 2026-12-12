/**
 * Le cœur du mesureur (fiche 20261212140709101) : le motif de chemin, les deux sondes pures, la
 * validation d'une métrique (chaque refus nomme le fichier et le champ) et la preuve par les cas.
 */
import { describe, expect, it } from 'vitest';
import {
  type Cas,
  type CommitLu,
  type Metrique,
  motifVersRegex,
  parseCas,
  parseMetrique,
  prouverMetrique,
  sondeFichiers,
  sondeGit,
} from '../mesure.js';

const commit = (sha: string, jour: string, sujet: string, chemins: string[]): CommitLu => ({ sha, jour, sujet, chemins });
const sansBorne = { depuis: null, jusqu_a: null };

describe('motifVersRegex — le motif de chemin', () => {
  it('« * » couvre un seul segment', () => {
    const m = motifVersRegex('docs/sprints/*.json');
    expect(m.test('docs/sprints/2026-12-09-sprint-x.json')).toBe(true);
    expect(m.test('docs/sprints/sous/x.json')).toBe(false);
    expect(m.test('docs/sprints/x.md')).toBe(false);
  });

  it('« ** » couvre plusieurs segments, et zéro quand il est suivi d’un « / »', () => {
    expect(motifVersRegex('features/reviews/features/**').test('features/reviews/features/a.md/REVIEW.md')).toBe(true);
    expect(motifVersRegex('features/reviews/features/**').test('features/reviews/a/REVIEW.md')).toBe(false);
    expect(motifVersRegex('a/**/b.md').test('a/b.md')).toBe(true);
    expect(motifVersRegex('a/**/b.md').test('a/x/y/b.md')).toBe(true);
  });

  it('les caractères spéciaux d’une expression régulière restent littéraux', () => {
    expect(motifVersRegex('a.b(c)').test('a.b(c)')).toBe(true);
    expect(motifVersRegex('a.b(c)').test('aXb(c)')).toBe(false);
  });
});

describe('sonde git', () => {
  const commits = [
    commit('s1', '2026-12-09', 'style(sprints): format the sprint 107 report json', ['docs/sprints/a.json']),
    commit('s2', '2026-12-10', 'style: format', ['biome.json']),
    commit('s3', '2026-12-12', 'docs(sprints): compte rendu', ['docs/sprints/b.json']),
    commit('s4', '2026-11-01', 'style(cop1): lint', ['docs/sprints/c.json', 'x.ts']),
  ];
  const parametres = { sujet: '^style(\\(|:)', chemins: ['docs/sprints/*.json'] };

  it('compte les commits dont le sujet ET un chemin suivent les paramètres, preuves = les sha', () => {
    expect(sondeGit.mesurer({ commits }, parametres, sansBorne)).toEqual({ valeur: 2, preuves: ['s1', 's4'] });
  });

  it('borne la fenêtre aux jours, bornes comprises', () => {
    expect(sondeGit.mesurer({ commits }, parametres, { depuis: '2026-11-02', jusqu_a: '2026-12-09' })).toEqual({ valeur: 1, preuves: ['s1'] });
    expect(sondeGit.mesurer({ commits }, parametres, { depuis: '2026-11-01', jusqu_a: '2026-11-01' })).toEqual({ valeur: 1, preuves: ['s4'] });
  });

  it('les bornes à l’instant (de inclus, avant exclu) ne jugent que les commits qui portent leur instant', () => {
    const a = (sha: string, instant?: string) => ({ sha, jour: '2026-11-01', ...(instant !== undefined && { instant }), sujet: 'style: x', chemins: [] as string[] });
    const fenetre = { depuis: null, jusqu_a: null, de: new Date('2026-11-01T10:00:00Z'), avant: new Date('2026-11-01T12:00:00Z') };
    const lus = [a('avant-de', '2026-11-01T09:59:59Z'), a('pile-de', '2026-11-01T10:00:00Z'), a('pile-avant', '2026-11-01T12:00:00Z'), a('sans-instant')];
    expect(sondeGit.mesurer({ commits: lus }, { sujet: '^style' }, fenetre)).toEqual({ valeur: 2, preuves: ['pile-de', 'sans-instant'] });
  });

  it('un seul paramètre suffit, et il filtre seul', () => {
    expect(sondeGit.mesurer({ commits }, { sujet: '^style' }, sansBorne)).toMatchObject({ valeur: 3 });
    expect(sondeGit.mesurer({ commits }, { chemins: ['docs/sprints/*.json'] }, sansBorne)).toMatchObject({ valeur: 3 });
  });

  it('refuse des paramètres vides, inconnus ou un sujet qui n’est pas une expression régulière', () => {
    expect(sondeGit.parametres.safeParse({}).success).toBe(false);
    expect(sondeGit.parametres.safeParse({ sujet: 'x', motif: 'y' }).success).toBe(false);
    expect(sondeGit.parametres.safeParse({ sujet: '(' }).success).toBe(false);
  });

  it('un instantané d’arbre rend « sans donnée », jamais 0', () => {
    expect(sondeGit.mesurer({ chemins: [] }, parametres, sansBorne)).toHaveProperty('sans_donnee');
  });
});

describe('sonde fichiers', () => {
  it('compte les chemins qui suivent le motif, preuves = les chemins triés', () => {
    const chemins = ['features/reviews/features/b/REVIEW.md', 'features/reviews/1-a/REVIEW.md', 'features/reviews/features/a/REVIEW.md'];
    expect(sondeFichiers.mesurer({ chemins }, { motif: 'features/reviews/features/**' }, sansBorne)).toEqual({
      valeur: 2,
      preuves: ['features/reviews/features/a/REVIEW.md', 'features/reviews/features/b/REVIEW.md'],
    });
  });

  it('un instantané de commits rend « sans donnée »', () => {
    expect(sondeFichiers.mesurer({ commits: [] }, { motif: 'x' }, sansBorne)).toHaveProperty('sans_donnee');
  });
});

describe('parseMetrique — une métrique se déclare, ou elle est refusée en clair', () => {
  const base = {
    id: 'ma-metrique',
    en_clair: 'Ce que je compte.',
    sonde: 'git',
    parametres: { sujet: '^style' },
    cas: { rouge: 'cases/r.json', vert: 'cases/v.json' },
  };
  const erreurs = (brut: unknown, fichier = 'ma-metrique.yml'): string[] => {
    const r = parseMetrique(fichier, brut);
    return r.ok ? [] : r.erreurs;
  };

  it('accepte une déclaration juste', () => {
    const r = parseMetrique('ma-metrique.yml', base);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.metrique.sonde.nom).toBe('git');
  });

  it('refuse un id qui diffère du nom du fichier', () => {
    expect(erreurs(base, 'autre.yml')).toEqual([expect.stringMatching(/^autre\.yml : champ « id » — « ma-metrique » diffère du nom du fichier « autre »/)]);
  });

  it('refuse une phrase en clair vide', () => {
    expect(erreurs({ ...base, en_clair: '   ' })).toEqual([expect.stringMatching(/^ma-metrique\.yml : champ « en_clair » — .*vide/)]);
  });

  it('refuse une sonde inconnue', () => {
    expect(erreurs({ ...base, sonde: 'transcripts' })).toEqual([expect.stringMatching(/^ma-metrique\.yml : champ « sonde » — sonde inconnue « transcripts »/)]);
  });

  it('refuse des paramètres que la sonde refuse', () => {
    expect(erreurs({ ...base, parametres: { motif: 'x' } })).toContainEqual(expect.stringMatching(/^ma-metrique\.yml : champ « parametres » — la sonde git refuse : .*motif/));
    expect(erreurs({ ...base, sonde: 'fichiers', parametres: {} })).toEqual([expect.stringMatching(/^ma-metrique\.yml : champ « parametres\.motif » — la sonde fichiers refuse/)]);
  });

  it('refuse une déclaration sans cas, ou avec un champ inconnu', () => {
    const { cas: _cas, ...sansCas } = base;
    expect(erreurs(sansCas)).toEqual([expect.stringMatching(/^ma-metrique\.yml : champ « cas » — /)]);
    expect(erreurs({ ...base, seuil: 3 })).toEqual([expect.stringMatching(/^ma-metrique\.yml : champ « \(racine\) » — /)]);
  });
});

describe('parseCas — un fichier de cas', () => {
  it('accepte un instantané de commits, sans fenêtre = sans borne', () => {
    const r = parseCas('r.json', { instantane: { commits: [commit('a', '2026-12-09', 's', [])] } }, 'commits');
    expect(r).toEqual({ ok: true, cas: { fenetre: sansBorne, instantane: { commits: [commit('a', '2026-12-09', 's', [])] } } });
  });

  it('refuse un instantané qui n’est pas celui que la sonde lit', () => {
    expect(parseCas('r.json', { instantane: { chemins: ['a'] } }, 'commits')).toMatchObject({ ok: false, erreur: expect.stringContaining('commits') });
  });

  it('refuse un jour mal formé', () => {
    expect(parseCas('r.json', { instantane: { commits: [commit('a', '9 déc.', 's', [])] } }, 'commits')).toMatchObject({ ok: false });
  });
});

describe('prouverMetrique — la preuve par les cas', () => {
  const lue = parseMetrique('m.yml', {
    id: 'm',
    en_clair: 'Les commits de style.',
    sonde: 'git',
    parametres: { sujet: '^style' },
    cas: { rouge: 'rouge.json', vert: 'vert.json' },
  });
  if (!lue.ok) throw new Error('métrique de test invalide');
  const metrique: Metrique = lue.metrique;
  const cas = (commits: CommitLu[]): Cas => ({ fenetre: sansBorne, instantane: { commits } });
  const style = commit('a', '2026-12-09', 'style: x', []);
  const docs = commit('b', '2026-12-09', 'docs: x', []);

  it('rouge au moins 1 et vert 0 : la sonde mérite confiance', () => {
    expect(prouverMetrique(metrique, { rouge: cas([style, docs]), vert: cas([docs]) })).toEqual([]);
  });

  it('un cas rouge qui compte 0 est nommé', () => {
    expect(prouverMetrique(metrique, { rouge: cas([docs]), vert: cas([docs]) })).toEqual([expect.stringMatching(/^cas rouge \(rouge\.json\) : compte 0/)]);
  });

  it('un cas vert qui compte est nommé, avec ses preuves', () => {
    expect(prouverMetrique(metrique, { rouge: cas([style]), vert: cas([style]) })).toEqual([expect.stringMatching(/^cas vert \(vert\.json\) : compte 1.*\(a\)/)]);
  });
});
