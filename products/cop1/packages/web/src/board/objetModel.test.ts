import { describe, expect, it } from 'vitest';
import type { LawData, LawRule } from './lawModel.js';
import { acteurRef, appliqueursDe, regleRef, reglesAppliquees, reglesVerifiees, skillRef, verificateursDe } from './objetModel.js';

const rule = (id: string, over: Partial<LawRule> = {}): LawRule => ({
  id,
  titre: id,
  niveau: 'SHOULD',
  categorie: 'c',
  fichier: 'f.md',
  bundles: [],
  profils: [],
  appliqueePar: [],
  verifieePar: [],
  portee: 'partout',
  ...over,
});
const law: LawData = {
  comptes: { total: 2, partout: 2, projet: 0, demarrage: 0, citee: 0, rangee: 0, orpheline: 0 },
  regles: [rule('a/x', { verifieePar: ['ezk-reviewer', 'agent:ezk-reviewer'] }), rule('a/y')],
  objets: [{ id: 'skill:s', type: 'skill', litSesRegles: true, regles: ['a/x', 'a/absente'] }],
};

describe('objetModel', () => {
  it('acteurRef lit le préfixe ; sans préfixe connu, aucun lien', () => {
    expect(acteurRef('skill:ezk-sprint')).toEqual(skillRef('ezk-sprint'));
    expect(acteurRef('agent:ezk-dev')).toEqual({ kind: 'agent', id: 'ezk-dev', label: 'ezk-dev' });
    expect(acteurRef('ezk-dev')).toBeNull();
  });

  it('regleRef prend le titre en clair comme dernier maillon du fil', () => {
    expect(regleRef(rule('a/une-regle-claire')).label).toBe('une regle claire');
  });

  it('reglesAppliquees : les règles publiées de l’objet, null quand la loi ou l’objet manque', () => {
    expect(reglesAppliquees(law, 'skill', 's')?.map((r) => r.id)).toEqual(['a/x']);
    expect(reglesAppliquees(law, 'skill', 'inconnu')).toBeNull();
    expect(reglesAppliquees(null, 'skill', 's')).toBeNull();
  });

  it('reglesVerifiees : les règles qui nomment l’agent, avec ou sans préfixe', () => {
    expect(reglesVerifiees(law, 'ezk-reviewer')?.map((r) => r.id)).toEqual(['a/x']);
    expect(reglesVerifiees(law, 'ezk-dev')).toEqual([]);
    expect(reglesVerifiees(null, 'ezk-reviewer')).toBeNull();
  });

  it('appliqueursDe et verificateursDe : sans doublon', () => {
    expect(appliqueursDe(rule('a', { appliqueePar: ['skill:s', 'skill:s', 'agent:a'] }))).toEqual(['skill:s', 'agent:a']);
    expect(verificateursDe(law.regles[0] as LawRule)).toEqual(['ezk-reviewer']);
  });
});
