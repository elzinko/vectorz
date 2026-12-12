/**
 * Le VRAI manifeste `ezk-manifest.yml` (fiche 20260903134906920) : il ne doit rien oublier
 * et ne rien inventer.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { entryStep, parseManifest, route, uncoveredScripts } from '../core/ezk-cli.js';

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = parseManifest(readFileSync(join(megaCity, 'ezk-manifest.yml'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(megaCity, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
  bin?: Record<string, string>;
};

describe('ezk-manifest.yml', () => {
  it('couvre tout script de bin/ exposé en script pnpm (routé, ou interne avec sa raison)', () => {
    expect(uncoveredScripts(manifest, pkg.scripts)).toEqual([]);
  });

  it('ne vise que des scripts qui existent', () => {
    const targets = manifest.commands.map((e) => entryStep(e).script);
    const missing = [...targets, ...manifest.internal.map((i) => i.script)].filter(
      (s) => !existsSync(join(megaCity, s)),
    );
    expect(missing).toEqual([]);
  });

  it('ne range pas un script à la fois dans le routeur et dans internal', () => {
    const routed = new Set(manifest.commands.map((e) => entryStep(e).script));
    expect(manifest.internal.filter((i) => routed.has(i.script))).toEqual([]);
  });

  it('garde chaque résumé court : une ligne lisible dans « ezk help »', () => {
    const long = manifest.commands.filter((e) => e.summary.length > 90).map((e) => e.summary);
    expect(long).toEqual([]);
  });

  it('un ancien nom renvoie vers un domaine qui existe', () => {
    const domains = new Set(manifest.commands.map((e) => e.domain));
    for (const e of manifest.commands.filter((c) => c.deprecated)) {
      expect(domains.has((e.deprecated ?? '').split(' ')[0] ?? ''), e.domain).toBe(true);
    }
  });

  it('« ezk views regen » lance le script unique des vues générées (ADR-0055), jamais cinq commandes', () => {
    const regen = manifest.commands.find((e) => e.domain === 'views' && e.verb === 'regen');
    expect(regen && entryStep(regen).script).toBe('bin/views-regen.ts');
  });

  it('les documents de la méthode (« board maps »), qui ne servent que les fichiers de son dépôt, marchent de partout', () => {
    const maps = manifest.commands.find((e) => e.domain === 'board' && e.verb === 'maps');
    expect(maps?.root).toBe('none');
  });

  it('les commandes qui travaillent sur un projet désigné sont exactement celles-ci (fiches 20260826173221323, 20260910152227744, 20261002155911257, 20261003200945204, 20261003105820077 et 20261110191135802 et 20261114131616266)', () => {
    const labels = manifest.commands
      .filter((e) => e.project)
      .map((e) => `${e.domain}${e.verb ? ` ${e.verb}` : ''}`)
      .sort();
    expect(labels).toEqual([
      'adr new',
      'backlog aggregate',
      'backlog apply',
      'backlog check',
      'backlog groom-milestone',
      'backlog park',
      'backlog plan-head',
      'backlog plan-lot',
      'backlog regen',
      'backlog ship',
      'backlog show',
      'backlog version',
      'board check',
      'board process',
      'board show',
      'carto record',
      'carto status',
      'config',
      'design check',
      'docs check-links',
      'dor check',
      'dor health',
      'dor show',
      'dor threshold',
      'forge changes',
      'forge integrate',
      'journal add',
      'law show',
      'mesure check',
      'mesure run',
      'mesure show',
      'now',
      'now close',
      'now reopen',
      'paths',
      'pr emit-local',
      'process show',
      'recipes',
      'recipes add',
      'recipes show',
      'release',
      'retro captures',
      'retro decide',
      'retro note',
      'retro reports',
      'review emit',
      'review verdict',
      'rules apply',
      'rules check',
      'rules show',
      'run context',
      'run eligibility',
      'run report',
      'scout extract',
      'sprint show',
    ]);
  });

  it('les commandes qui ÉCRIVENT dans le projet désigné sont exactement celles-ci (fiches 20261002155911257, 20261003200945204 et 20261003105820077)', () => {
    const labels = manifest.commands
      .filter((e) => e.writes)
      .map((e) => `${e.domain}${e.verb ? ` ${e.verb}` : ''}`)
      .sort();
    expect(labels).toEqual([
      'adr new',
      'backlog apply',
      'backlog park',
      'backlog regen',
      'backlog ship',
      'backlog version',
      'carto record',
      'config',
      'design check',
      'dor threshold',
      'journal add',
      'mesure check',
      'now close',
      'now reopen',
      'pr emit-local',
      'recipes add',
      'release',
      'retro decide',
      'retro note',
      'review emit',
      'review verdict',
    ]);
  });

  it('toute commande « project » lit la racine désignée (jamais une promesse en l’air)', () => {
    // Deux façons de tenir la promesse : le routeur passe la racine en argument ({root}), ou le script
    // la lit lui-même (--root, EZK_ROOT) par projectRootOrExit.
    for (const entry of manifest.commands.filter((e) => e.project)) {
      if (entry.run.includes('{root}')) continue;
      const script = readFileSync(join(megaCity, entryStep(entry).script), 'utf8');
      expect(script, entry.domain).toContain('projectRootOrExit');
    }
  });

  it('expose la commande « ezk » par le champ bin du paquet, via un lanceur qui existe', () => {
    expect(pkg.bin?.ezk).toBe('bin/ezk.mjs');
    expect(existsSync(join(megaCity, 'bin', 'ezk.mjs'))).toBe(true);
  });
});

// ADR-0062 (fiche 20261004192802828) : le cockpit lit la config d'un autre projet par la même voie
// que le terminal. Le routeur est testé sur le VRAI manifeste : c'est l'entrée « config » qui décide.
describe('ezk config — lire un autre projet par --root, écrire seulement par --root (ADR-0062)', () => {
  const own = '/vectorz';
  const muti = { root: '/muti', hasFeatures: true };

  it('`ezk --root <projet> config show` lit le projet désigné', () => {
    const r = route(manifest, ['config', 'show'], {
      ownRoot: own,
      cwdRepo: muti,
      rootFlag: '/samplerz',
    });
    expect(r).toMatchObject({ kind: 'run', projectRoot: '/samplerz' });
  });

  it('sans --root, `ezk config show` lit le projet du dossier courant', () => {
    const r = route(manifest, ['config', 'show'], { ownRoot: own, cwdRepo: muti });
    expect(r).toMatchObject({ kind: 'run', projectRoot: '/muti' });
  });

  it('une EZK_ROOT restée dans le shell ne redirige pas `config github off` : le dossier courant gagne', () => {
    const r = route(manifest, ['config', 'github', 'off'], {
      ownRoot: own,
      cwdRepo: muti,
      envRoot: '/samplerz',
    });
    expect(r).toMatchObject({ kind: 'run', projectRoot: '/muti' });
  });
});
