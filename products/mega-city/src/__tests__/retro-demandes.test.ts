/**
 * retro-demandes — une rétro demandée (fiche 20261114131617010). `ezk retro note --type demande` dépose
 * une note au carnet hors git ; la méthode la relit pour publier l'alerte `retro-demandee`. Cœur PUR.
 */
import { describe, expect, it } from 'vitest';
import { buildNowShow, NowShowSchema } from '../core/now-contract.js';
import { demandesEnAttente, parseDemande } from '../core/retro-demandes.js';

const note = (type: string, body: string): string =>
  `---\ndate: 2026-11-05\nsession: "feat/x / wt"\ntype: ${type}\n---\n\n# Rétro demandée : a, b\n\n${body}\n`;

describe('parseDemande', () => {
  it('lit le titre, la date et un slug par ligne ; l’id est le nom de la note sans extension', () => {
    expect(parseDemande('20261105100000000-retro-demandee-a-b.md', note('demande', 'a\nb\n'))).toEqual({
      id: '20261105100000000-retro-demandee-a-b',
      titre: 'Rétro demandée : a, b',
      date: '2026-11-05',
      slugs: ['a', 'b'],
    });
  });

  it('ignore une note qui n’est pas une demande', () => {
    expect(parseDemande('x.md', note('friction', 'a'))).toBeUndefined();
  });

  it('ignore une demande sans aucun slug lisible : elle ne dit rien à relire', () => {
    expect(parseDemande('x.md', note('demande', '../x\n  \n'))).toBeUndefined();
  });
});

describe('demandesEnAttente', () => {
  const demande = (id: string, slugs: string[]) => ({ id, titre: id, date: '2026-11-05', slugs });

  it('garde les sprints qu’aucune capture valide ne cite, et retire une demande sans reste', () => {
    const cited = new Map([['a', 'docs/captures/2026-11-06-retro-x.md']]);
    expect(demandesEnAttente([demande('d1', ['a', 'b']), demande('d2', ['a'])], cited)).toEqual([demande('d1', ['b'])]);
  });
});

describe('buildNowShow — l’alerte retro-demandee', () => {
  const input = {
    actives: [],
    lots: [],
    dates: new Map<string, string>(),
    captures: [],
      sprints: [],
      coupe: { derniereEtiquette: null, nombre: null },
    suites: [],
  };

  it('publie une alerte par demande en attente, avec ses sprints, et rien dans la liste « non mesuré »', () => {
    const out = buildNowShow({ ...input, demandes: [{ id: 'd1', titre: 'Rétro demandée : b', date: '2026-11-05', slugs: ['b'] }] });
    expect(NowShowSchema.safeParse(out).success).toBe(true);
    expect(out.alertes).toEqual([
      {
        type: 'retro-demandee',
        id: 'd1',
        titre: 'Rétro demandée : b',
        raison: 'rétro demandée, en attente d’une session',
        decision: 'jouer la rétro dans une session : /ezk-retro run prend cette demande',
        fichier: '',
        date: '2026-11-05',
        sprints: ['b'],
      },
    ]);
  });

  it('sans demande, aucune alerte de ce type : la clé sprints n’existe que sur elle', () => {
    expect(buildNowShow(input).alertes).toEqual([]);
  });
});
