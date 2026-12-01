/**
 * Le contrôle des écrans de mission control (fiche 20261104204526516) : chaque route du daemon
 * est comparée à la sortie `ezk … --json` du même projet. Joué sur le projet témoin, sans démon.
 */
import { describe, expect, it } from 'vitest';
import {
  lancerEzkTemoin,
  lireRouteTemoin,
  reponsesDaemonTemoin,
  sortiesEzkTemoin,
} from './temoin.js';
import { formaterRapport, verifierEcrans } from './verifier.js';

const sansAttente = async (): Promise<void> => undefined;

describe('verifierEcrans sur le projet témoin', () => {
  it('passe quand le daemon sert ce que la méthode publie, et liste ce qu’il a couvert', async () => {
    const sorties = sortiesEzkTemoin();
    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin(reponsesDaemonTemoin(sorties)),
      lancerEzk: lancerEzkTemoin(sorties),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toEqual([]);
    expect(rapport.lignes.map((l) => [l.projet, l.route])).toEqual([
      ['temoin', 'board'],
      ['temoin', 'recipes'],
      ['temoin', 'process'],
      ['temoin', 'now'],
    ]);
    expect(rapport.projets).toEqual([
      { id: 'temoin', dossier: '/projets/temoin', worktree: false },
    ]);
  });

  it('échoue quand une recette n’existe que côté méthode, en disant route, projet, valeur servie et attendue', async () => {
    const methode = sortiesEzkTemoin();
    const recipes = methode['recipes --json'] as { projet: unknown[] };
    recipes.projet.push({ ...(recipes.projet[0] as object), id: 'd' });

    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin(reponsesDaemonTemoin(sortiesEzkTemoin())),
      lancerEzk: lancerEzkTemoin(methode),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toHaveLength(1);
    expect(rapport.ecarts[0]).toMatchObject({ projet: 'temoin', route: 'recipes' });
    const texte = formaterRapport(rapport).join('\n');
    expect(texte).toContain('✗ temoin · recipes');
    expect(texte).toContain('recettes du projet : servi 2, attendu 3');
  });

  it('signale un dossier lu sous .claude/worktrees/', async () => {
    const sorties = sortiesEzkTemoin();
    const reponses = reponsesDaemonTemoin(sorties);
    reponses['/api/supervision/projects'] = [
      { id: 'temoin', projectRoot: '/repo/.claude/worktrees/abc' },
    ];
    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin(reponses),
      lancerEzk: lancerEzkTemoin(sorties),
      attendre: sansAttente,
    });

    expect(rapport.projets[0]?.worktree).toBe(true);
    expect(formaterRapport(rapport).join('\n')).toContain('⚠ worktree');
  });

  it('attend qu’une route « loading » réponde, puis compare', async () => {
    const sorties = sortiesEzkTemoin();
    const reponses = reponsesDaemonTemoin(sorties);
    let appels = 0;
    const lireRoute = async (chemin: string) => {
      if (chemin === '/api/now/temoin' && appels++ < 2)
        return { status: 200, body: { state: 'loading' } };
      return lireRouteTemoin(reponses)(chemin);
    };
    const rapport = await verifierEcrans({
      lireRoute,
      lancerEzk: lancerEzkTemoin(sorties),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toEqual([]);
    expect(appels).toBe(3);
  });

  it('compte une route indisponible comme un écart, avec la raison', async () => {
    const sorties = sortiesEzkTemoin();
    const reponses = reponsesDaemonTemoin(sorties);
    reponses['/api/process/temoin'] = { state: 'unavailable', reason: 'ezk a échoué (code 1)' };
    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin(reponses),
      lancerEzk: lancerEzkTemoin(sorties),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toHaveLength(1);
    expect(formaterRapport(rapport).join('\n')).toContain('ezk a échoué (code 1)');
  });

  it('refuse de passer quand le daemon ne connaît aucun projet', async () => {
    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin({ '/api/supervision/projects': [] }),
      lancerEzk: lancerEzkTemoin(sortiesEzkTemoin()),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toHaveLength(1);
    expect(formaterRapport(rapport).join('\n')).toContain('aucun projet');
  });

  it('compte un échec d’ezk sans sortie comme un écart, jamais comme un succès', async () => {
    const sorties = sortiesEzkTemoin();
    const rapport = await verifierEcrans({
      lireRoute: lireRouteTemoin(reponsesDaemonTemoin(sorties)),
      lancerEzk: async () => ({ code: 1, stdout: '', stderr: 'boom' }),
      attendre: sansAttente,
    });

    expect(rapport.ecarts).toHaveLength(4);
    expect(formaterRapport(rapport).join('\n')).toContain('boom');
  });
});
