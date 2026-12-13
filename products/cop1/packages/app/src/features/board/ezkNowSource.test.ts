/**
 * La source de la cloche (fiche 20261126170000112) : `ezk now --json` publie le contrat `now-show/v1`.
 * Le daemon le vérifie et le relaie ; un format inconnu est refusé net, jamais deviné.
 */
import { describe, expect, it } from 'vitest';
import { nowOutput, translateNow } from './ezkNowSource.js';

const alerte = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  type: 'fiche-bloquee',
  id: '20990101000000003',
  titre: 'Bloquée',
  raison: 'panel',
  decision: 'attend un panel adverse',
  fichier: 'features/20990101000000003_bloquee.md',
  date: '2026-11-01',
  ...over,
});

const contrat = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  schema_version: 1,
  alertes: [alerte()],
  non_mesure: ['Sprints clos sans rétro : pas encore calculables.'],
  suites: [{ kind: 'suite', command: '/ezk-backlog list', reason: 'revois le stock' }],
  ...over,
});

describe('translateNow', () => {
  it('garde chaque alerte et chaque mot de « non mesuré », dans l’ordre publié', () => {
    const now = translateNow(
      contrat({
        alertes: [
          alerte(),
          alerte({ type: 'version-a-poser', id: 'v1.5.0', fichier: '', date: '' }),
        ],
      }),
    );
    expect(now.alertes.map((a) => a.type)).toEqual(['fiche-bloquee', 'version-a-poser']);
    expect(now.alertes[0]).toEqual(alerte());
    expect(now.nonMesure).toEqual(['Sprints clos sans rétro : pas encore calculables.']);
  });

  it('une liste vide d’alertes reste une liste vide : le contrat est publié', () => {
    expect(translateNow(contrat({ alertes: [] })).alertes).toEqual([]);
  });

  it('relaie le nombre d’alertes fermées ; absent ou mal formé = non publié (null), jamais 0', () => {
    expect(translateNow(contrat({ fermees: { total: 3 } })).fermees).toBe(3);
    expect(translateNow(contrat({ fermees: { total: 0 } })).fermees).toBe(0);
    expect(translateNow(contrat()).fermees).toBeNull();
    expect(translateNow(contrat({ fermees: { total: -1 } })).fermees).toBeNull();
    expect(translateNow(contrat({ fermees: { total: '3' } })).fermees).toBeNull();
    expect(translateNow(contrat({ fermees: 3 })).fermees).toBeNull();
  });

  it('refuse un format inconnu ou mal formé', () => {
    expect(() => translateNow(null)).toThrow(/ezk now --json/);
    expect(() => translateNow(contrat({ schema_version: 2 }))).toThrow(/schema_version 2 inconnu/);
    expect(() => translateNow(contrat({ schema_version: undefined }))).toThrow(/schema_version/);
    expect(() => translateNow(contrat({ alertes: undefined }))).toThrow(/champ alertes/);
    expect(() => translateNow(contrat({ alertes: [alerte({ type: 'inconnu' })] }))).toThrow(
      /type inconnu/,
    );
    expect(() => translateNow(contrat({ alertes: [alerte({ titre: undefined })] }))).toThrow(
      /champ titre absent/,
    );
    expect(() => translateNow(contrat({ non_mesure: 'x' }))).toThrow(/non_mesure/);
  });
});

describe('translateNow — les promesses de rétro (fiche 20261212140709314)', () => {
  it('relaie une promesse ratée et une promesse à juger, sans refuser le contrat', () => {
    const ratee = alerte({
      type: 'promesse-ratee',
      id: 'docs/captures/2026-12-01-retro-essai.md#1',
      titre: '0 commit de formatage du compte rendu sur 30 jours',
      raison: '1 pour un maximum de 0',
      decision: 'relire la promesse dans une rétro : retirer, ajuster ou outiller (/ezk-retro run)',
      fichier: 'docs/captures/2026-12-01-retro-essai.md',
      date: '2026-12-05',
    });
    const aJuger = alerte({
      type: 'promesse-a-juger',
      id: 'docs/captures/2026-12-01-retro-essai.md#2',
    });
    const now = translateNow(contrat({ alertes: [ratee, aJuger] }));
    expect(now.alertes.map((a) => a.type)).toEqual(['promesse-ratee', 'promesse-a-juger']);
    expect(now.alertes[0]).toEqual(ratee);
  });
});

describe('translateNow — la rétro demandée (fiche 20261114131617010)', () => {
  it('garde les sprints d’une alerte retro-demandee, et n’en invente pas aux autres', () => {
    const demandee = alerte({ type: 'retro-demandee', id: 'd1', fichier: '', sprints: ['a', 'b'] });
    const now = translateNow(contrat({ alertes: [alerte(), demandee] }));
    expect(now.alertes[0]).not.toHaveProperty('sprints');
    expect(now.alertes[1]?.sprints).toEqual(['a', 'b']);
  });
});

describe('nowOutput', () => {
  const failWith = (stdout: unknown) => () =>
    Promise.reject(Object.assign(new Error('ezk a échoué'), { stdout }));

  it('lance `ezk now --json` sur la racine du projet', async () => {
    let seen: string[] = [];
    const out = await nowOutput(async (args) => {
      seen = args;
      return '{}';
    }, '/p');
    expect(seen).toEqual(['--root', '/p', 'now', '--json']);
    expect(out).toBe('{}');
  });

  it('garde la sortie quand ezk sort en code non nul avec un stdout non vide', async () => {
    expect(await nowOutput(failWith('{"alertes":[]}'), '/p')).toBe('{"alertes":[]}');
  });

  it('sans sortie, l’échec remonte : la cloche dira « non publié »', async () => {
    await expect(nowOutput(failWith('  '), '/p')).rejects.toThrow(/ezk a échoué/);
    await expect(nowOutput(failWith(undefined), '/p')).rejects.toThrow(/ezk a échoué/);
  });
});
