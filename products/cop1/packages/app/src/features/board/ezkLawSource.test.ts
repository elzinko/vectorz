/**
 * La loi d'un projet vient de la méthode (`ezk law show --json`, fiche 20260826222044335). Mission
 * control traduit sans recompter, et répond tout de suite depuis la mémoire, même quand `ezk` tourne.
 * Les tests lisent l'exemple rangé par la méthode et injectent un faux runner.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { EzkLawSource } from './ezkLawSource.js';
import { translateLaw } from './ezkLawTranslator.js';
import { EzkContractError } from './ezkPlanTranslator.js';
import type { EzkRunner } from './ezkSource.js';

const EXAMPLE = readFileSync(
  fileURLToPath(
    new URL('../../../../../../mega-city/contracts/law-show/v1/example.json', import.meta.url),
  ),
  'utf8',
);
// biome-ignore lint/suspicious/noExplicitAny: les tests modifient librement l'exemple du contrat
const example = (): any => JSON.parse(EXAMPLE);

describe('translateLaw — les comptes et la portée viennent de la méthode', () => {
  it('les six comptes et le total valent ceux du contrat', () => {
    const { total, partout, projet, demarrage, citee, rangee, orpheline } = example().comptes;
    expect(translateLaw(example()).comptes).toEqual({
      total,
      partout,
      projet,
      demarrage,
      citee,
      rangee,
      orpheline,
    });
  });

  it('chaque règle garde sa portée, ses bundles, ses profils et qui l’applique', () => {
    const law = translateLaw(example());
    expect(law.regles).toHaveLength(example().regles.length);
    for (const r of example().regles) {
      const t = law.regles.find((x) => x.id === r.id);
      expect(t).toMatchObject({ portee: r.portee, bundles: r.bundles, profils: r.profils });
      expect(t?.appliqueePar).toEqual(r.appliqueePar.map((a: { objet: string }) => a.objet));
    }
  });

  it('les objets portent les skills, les agents, les paquets et les profils, avec « lit ses règles »', () => {
    const law = translateLaw(example());
    expect(law.objets.map((o) => o.id)).toEqual(example().objets.map((o: { id: string }) => o.id));
    expect(law.objets.some((o) => o.type === 'profile')).toBe(true);
    for (const o of example().objets) {
      expect(law.objets.find((x) => x.id === o.id)).toMatchObject({
        type: o.type,
        litSesRegles: o.litSesRegles,
      });
    }
  });

  it('chaque règle garde sa catégorie', () => {
    const law = translateLaw(example());
    for (const r of example().regles) {
      expect(law.regles.find((x) => x.id === r.id)?.categorie).toBe(r.categorie);
    }
  });

  it('un paquet garde les ids de ses règles', () => {
    const bundle = example().objets.find((o: { type: string }) => o.type === 'bundle');
    const t = translateLaw(example()).objets.find((o) => o.id === bundle.id);
    expect(t?.regles).toEqual(bundle.regles.map((r: { id: string }) => r.id));
  });

  it('la loi du projet : installée ou non, telle que publiée', () => {
    expect(translateLaw(example()).lois?.projet?.installee).toBe(true);
    const j = example();
    j.lois.projet.installee = false;
    expect(translateLaw(j).lois?.projet?.installee).toBe(false);
    const k = example();
    k.lois = undefined;
    expect(translateLaw(k).lois).toBeUndefined();
  });

  it('un format inconnu est refusé, jamais deviné', () => {
    expect(() => translateLaw({ ...example(), schema_version: 2 })).toThrow(EzkContractError);
    const j = example();
    j.regles[0].portee = 'ailleurs';
    expect(() => translateLaw(j)).toThrow(EzkContractError);
    const k = example();
    k.comptes = { total: 1 };
    expect(() => translateLaw(k)).toThrow(EzkContractError);
    const l = example();
    l.objets[0].type = 'gadget';
    expect(() => translateLaw(l)).toThrow(EzkContractError);
    const m = example();
    m.objets[0].litSesRegles = 'oui';
    expect(() => translateLaw(m)).toThrow(EzkContractError);
  });
});

describe('EzkLawSource — jamais d’attente, relue toutes les cinq minutes', () => {
  it('appelle `<commande> --root <racine> law show --json`, puis sert la loi traduite', async () => {
    const calls: string[][] = [];
    const run: EzkRunner = async (args) => {
      calls.push(args);
      return EXAMPLE;
    };
    const source = new EzkLawSource({ command: ['ezk'], run });
    expect(source.get('/p').state).toBe('loading');
    await vi.waitFor(() => expect(source.get('/p').state).toBe('ok'));
    expect(calls).toEqual([['--root', '/p', 'law', 'show', '--json']]);
  });

  it('répond en moins de 100 ms pendant qu’un appel à ezk tourne', () => {
    const source = new EzkLawSource({ command: ['ezk'], run: () => new Promise<string>(() => {}) });
    const t0 = performance.now();
    expect(source.get('/p').state).toBe('loading');
    expect(performance.now() - t0).toBeLessThan(100);
  });

  it('ne relit pas avant cinq minutes', async () => {
    let t = 1; // 0 vaut « jamais lue » pour la source
    const run = vi.fn<EzkRunner>(async () => EXAMPLE);
    const source = new EzkLawSource({ command: ['ezk'], run, now: () => t });
    source.get('/p');
    await vi.waitFor(() => expect(source.get('/p').state).toBe('ok'));
    t = 60_001;
    source.get('/p');
    expect(run).toHaveBeenCalledTimes(1);
    t = 6 * 60_000 + 1;
    source.get('/p');
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('les chemins des lois — courts, jamais un dossier personnel (fiche 20261129175149019)', () => {
  const HOME = '/Users/moi';
  const ROOT = '/Users/moi/git/mon-projet';
  const publie = (globale: string, projet: string) => {
    const j = example();
    j.lois.globale.chemin = globale;
    j.lois.projet.chemin = projet;
    return j;
  };

  it('la loi du poste s’écrit depuis le dossier personnel, celle du projet depuis sa racine', () => {
    const j = publie(`${HOME}/.claude/rules/iamthelaw.md`, `${ROOT}/.iamthelaw/ENTRY.md`);
    const { lois } = translateLaw(j, { home: HOME, root: ROOT });
    expect(lois?.globale?.chemin).toBe('~/.claude/rules/iamthelaw.md');
    expect(lois?.projet?.chemin).toBe('.iamthelaw/ENTRY.md');
  });

  it('un projet rangé sous le dossier personnel garde le chemin depuis sa racine, pas depuis ~', () => {
    const { lois } = translateLaw(publie('/etc/loi.md', `${ROOT}/.iamthelaw/ENTRY.md`), {
      home: HOME,
      root: ROOT,
    });
    expect(lois?.projet?.chemin).toBe('.iamthelaw/ENTRY.md');
    expect(lois?.globale?.chemin).toBe('/etc/loi.md');
  });

  it('un chemin hors de la racine et du dossier personnel reste tel que publié', () => {
    const { lois } = translateLaw(
      publie('/opt/loi/iamthelaw.md', '/ailleurs/.iamthelaw/ENTRY.md'),
      { home: HOME, root: ROOT },
    );
    expect(lois?.globale?.chemin).toBe('/opt/loi/iamthelaw.md');
    expect(lois?.projet?.chemin).toBe('/ailleurs/.iamthelaw/ENTRY.md');
  });

  it('un dossier voisin au même préfixe n’est pas pris pour la racine', () => {
    const { lois } = translateLaw(
      publie(`${HOME}x/.claude/rules/iamthelaw.md`, `${ROOT}-bis/.iamthelaw/ENTRY.md`),
      { home: HOME, root: ROOT },
    );
    expect(lois?.globale?.chemin).toBe(`${HOME}x/.claude/rules/iamthelaw.md`);
    expect(lois?.projet?.chemin).toBe(`${ROOT}-bis/.iamthelaw/ENTRY.md`);
  });

  it('sans dossier connu, rien n’est raccourci', () => {
    const { lois } = translateLaw(
      publie(`${HOME}/.claude/rules/iamthelaw.md`, `${ROOT}/.iamthelaw/ENTRY.md`),
    );
    expect(lois?.globale?.chemin).toBe(`${HOME}/.claude/rules/iamthelaw.md`);
    expect(lois?.projet?.chemin).toBe(`${ROOT}/.iamthelaw/ENTRY.md`);
  });

  it('la source raccourcit avec la racine qu’elle a lue et le dossier personnel de la machine', async () => {
    const run: EzkRunner = async () =>
      JSON.stringify(publie(`${HOME}/.claude/rules/iamthelaw.md`, `${ROOT}/.iamthelaw/ENTRY.md`));
    const source = new EzkLawSource({ command: ['ezk'], run, home: HOME });
    source.get(ROOT);
    await vi.waitFor(() => expect(source.get(ROOT).state).toBe('ok'));
    const reading = source.get(ROOT);
    if (reading.state !== 'ok') throw new Error('lecture attendue');
    expect(Object.values(reading.law.lois ?? {}).map((l) => l.chemin)).toEqual([
      '~/.claude/rules/iamthelaw.md',
      '.iamthelaw/ENTRY.md',
    ]);
    expect(JSON.stringify(reading)).not.toContain(`${HOME}/`);
  });
});
