/**
 * Le glossaire de la méthode (fiche 20261129144920465) : `ezk glossaire show --json`, contrat
 * `glossaire/v1`. Le relais fait passer l'exemple rangé du contrat et vérifie que chaque champ ressort ;
 * un format inconnu est refusé, jamais deviné.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { EzkGlossaireSource, translateGlossaire } from './ezkGlossaireSource.js';
import { EzkContractError } from './ezkPlanTranslator.js';
import type { EzkRunner } from './ezkSource.js';

const EXAMPLE = readFileSync(
  fileURLToPath(
    new URL('../../../../../../mega-city/contracts/glossaire/v1/example.json', import.meta.url),
  ),
  'utf8',
);
// biome-ignore lint/suspicious/noExplicitAny: les tests modifient librement l'exemple du contrat
const example = (): any => JSON.parse(EXAMPLE);

describe('translateGlossaire — chaque champ de l’exemple du contrat ressort', () => {
  it('chaque terme garde sa définition, son lieu, son verdict, son mot Scrum, son conseil et ses renvois', () => {
    const view = translateGlossaire(example());
    expect(view.termes).toHaveLength(example().termes.length);
    expect(view.termes).toEqual(
      example().termes.map((t: Record<string, unknown>) => ({
        terme: t.terme,
        enClair: t.en_clair,
        ouIlJoue: t.ou_il_joue,
        verdict: t.verdict,
        scrum: t.scrum,
        conseil: t.conseil,
        renvois: t.renvois,
      })),
    );
  });

  it('un format inconnu est refusé, jamais deviné', () => {
    expect(() => translateGlossaire({ ...example(), schema_version: 2 })).toThrow(EzkContractError);
    const a = example();
    a.termes[0].en_clair = undefined;
    expect(() => translateGlossaire(a)).toThrow(EzkContractError);
    const b = example();
    b.termes[0].renvois = 'Lot';
    expect(() => translateGlossaire(b)).toThrow(EzkContractError);
    const c = example();
    c.termes = 'aucun';
    expect(() => translateGlossaire(c)).toThrow(EzkContractError);
    const d = example();
    d.termes[0].verdict = 'jeter';
    expect(() => translateGlossaire(d)).toThrow(EzkContractError);
  });
});

describe('EzkGlossaireSource — jamais d’attente', () => {
  it('appelle `<commande> --root <racine> glossaire show --json`, puis sert le glossaire traduit', async () => {
    const calls: string[][] = [];
    const run: EzkRunner = async (args) => {
      calls.push(args);
      return EXAMPLE;
    };
    const source = new EzkGlossaireSource({ command: ['ezk'], run });
    expect(source.get('/p').state).toBe('loading');
    await vi.waitFor(() => expect(source.get('/p').state).toBe('ok'));
    expect(calls).toEqual([['--root', '/p', 'glossaire', 'show', '--json']]);
    const snap = source.get('/p');
    expect(snap.state === 'ok' && snap.glossaire.termes).toHaveLength(example().termes.length);
  });

  it('une méthode plus ancienne (commande en échec) : indisponible, avec la raison', async () => {
    const run: EzkRunner = async () => {
      throw new Error('ezk : domaine inconnu « glossaire »');
    };
    const source = new EzkGlossaireSource({ command: ['ezk'], run });
    source.get('/p');
    await vi.waitFor(() => expect(source.get('/p').state).toBe('unavailable'));
  });
});
