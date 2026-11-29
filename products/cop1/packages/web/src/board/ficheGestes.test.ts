/**
 * Les gestes d'une fiche (fiche 20261128094956152) : chaque commande montrée existe côté méthode.
 */
import { describe, expect, it } from 'vitest';
import { gestesOf } from './ficheGestes.js';
import method from './ficheGestes.method.json';
import type { FicheStatus } from './types.js';

const fiche = (status: FicheStatus, blocked?: string) => ({ id: 'f1', status, blocked });
const labels = (status: FicheStatus, blocked?: string) => gestesOf(fiche(status, blocked)).map((g) => g.label);

/** La commande est publiée : `ezk <domaine> <verbe> …` est une commande, `/<skill> <sous-commande> …` une sous-commande d'un skill. */
function isPublished(command: string): boolean {
  const [head = '', second = '', third] = command.split(' ');
  if (head === 'ezk') {
    const [domaine, verbe] = [second, third];
    return method.commandes.some((c) => c.domaine === domaine && c.verbe === verbe);
  }
  const skill = method.skills.find((s) => `/${s.id}` === head);
  return skill !== undefined && skill.sousCommandes.includes(second);
}

describe('gestesOf', () => {
  it('une idée libre : Groomer, Marquer prête', () => {
    expect(labels('idea')).toEqual(['Groomer', 'Marquer prête']);
  });

  // La méthode refuse de parker une idée jamais groomée et une fiche prête (`parkGuard`, règle
  // « tenter avant de parker », prouvé côté méthode par `park-fiche.test.ts`) : le geste n'y est pas offert.
  it('une fiche libre ne propose jamais Parker : la méthode le refuserait', () => {
    expect(labels('idea')).not.toContain('Parker');
    expect(labels('ready')).toEqual([]);
  });

  it('une idée ou une fiche prête bloquée : Parker seul, avec la raison typée de son blocage', () => {
    expect(gestesOf(fiche('idea', 'panel')).map((g) => g.command)).toEqual(['ezk backlog park f1 --reason panel']);
    expect(gestesOf(fiche('ready', 'design — attend la maquette')).map((g) => g.command)).toEqual(['ezk backlog park f1 --reason design']);
  });

  it('un blocage hors des raisons typées : Parker pose la raison neutre « deferred »', () => {
    expect(gestesOf(fiche('idea', 'raison-inconnue')).map((g) => g.command)).toEqual(['ezk backlog park f1 --reason deferred']);
  });

  it('une fiche livrée, en cours ou parkée : aucun geste', () => {
    expect(labels('done')).toEqual([]);
    expect(labels('wip')).toEqual([]);
    expect(labels('parked')).toEqual([]);
  });

  it('« Lever le blocage » n’existe pas, faute de commande ; une fiche parkée ou livrée bloquée n’a aucun geste', () => {
    expect(gestesOf(fiche('idea', 'deferred')).some((g) => /blocage/i.test(g.label))).toBe(false);
    expect(labels('parked', 'deferred')).toEqual([]);
    expect(labels('done', 'deferred')).toEqual([]);
  });

  it('chaque commande montrée existe côté méthode, et porte l’id de la fiche', () => {
    const offerts = [fiche('idea'), fiche('idea', 'panel'), fiche('ready', 'deferred')].flatMap((f) => gestesOf(f));
    expect(offerts.map((g) => g.key).sort()).toEqual(['groom', 'park', 'park', 'ready']);
    for (const g of offerts) {
      expect(isPublished(g.command), g.command).toBe(true);
      expect(g.command).toContain(' f1');
    }
  });

  it('le contrôle d’existence refuse une commande inconnue', () => {
    expect(isPublished('ezk backlog lever-le-blocage f1')).toBe(false);
    expect(isPublished('/ezk-backlog debloquer f1')).toBe(false);
  });
});
