/**
 * Le glossaire publié par la méthode (fiche 20261114131616634).
 *
 * En clair : `method/glossaire.yml` est la source unique des définitions. Le compilateur refuse un
 * terme en double, sans définition ou au verdict inconnu, et un renvoi vers un terme absent. La
 * sortie publiée garde chaque terme, et le vrai fichier porte les quatorze mots d'écran.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  GLOSSAIRE_SCHEMA_VERSION,
  GlossaireShowSchema,
  buildGlossaireShow,
  glossaireInClear,
  validateGlossaire,
} from '../core/glossaire.js';
import { loadGlossaireDoc } from '../loaders/method.js';

const megaCity = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const terme = (over: Record<string, unknown> = {}) => ({
  terme: 'Lot',
  en_clair: "L'ensemble des fiches d'un sprint.",
  ou_il_joue: 'écran Sprint',
  verdict: 'garder',
  ...over,
});

describe('validateGlossaire — la déclaration refusée à voix haute', () => {
  it('accepte un terme complet et complète les champs facultatifs', () => {
    const [t] = validateGlossaire({ termes: [terme({ scrum: 'Sprint Backlog' })] });
    expect(t).toEqual({ ...terme(), scrum: 'Sprint Backlog', conseil: '', renvois: [] });
  });

  it('refuse un terme en double, sans tenir compte de la casse', () => {
    expect(() => validateGlossaire({ termes: [terme(), terme({ terme: 'lot' })] })).toThrow(/en double.*lot/i);
  });

  it('refuse un terme sans définition', () => {
    expect(() => validateGlossaire({ termes: [terme({ en_clair: '  ' })] })).toThrow(/Lot.*définition/);
  });

  it('refuse un terme sans lieu', () => {
    expect(() => validateGlossaire({ termes: [terme({ ou_il_joue: undefined })] })).toThrow(/Lot.*ou_il_joue/);
  });

  it('refuse un verdict inconnu', () => {
    expect(() => validateGlossaire({ termes: [terme({ verdict: 'peut-être' })] })).toThrow(/Lot.*verdict/);
  });

  it('refuse un renvoi vers un terme absent', () => {
    expect(() => validateGlossaire({ termes: [terme({ renvois: ['Fantôme'] })] })).toThrow(/Lot.*Fantôme/);
  });

  it('refuse un document sans liste de termes', () => {
    expect(() => validateGlossaire({})).toThrow(/termes/);
    expect(() => validateGlossaire(null)).toThrow(/termes/);
  });

  it('nomme toutes les erreurs d’un coup', () => {
    expect(() => validateGlossaire({ termes: [terme({ en_clair: '' }), terme({ terme: 'Autre', verdict: 'x' })] })).toThrow(
      /Lot[\s\S]*Autre/,
    );
  });
});

describe('buildGlossaireShow et glossaireInClear', () => {
  const show = buildGlossaireShow(validateGlossaire({ termes: [terme(), terme({ terme: 'Sprint', scrum: 'Sprint' })] }));

  it('ouvre par schema_version 1 et respecte le schéma', () => {
    expect(Object.keys(show)[0]).toBe('schema_version');
    expect(show.schema_version).toBe(GLOSSAIRE_SCHEMA_VERSION);
    expect(GlossaireShowSchema.safeParse(show).success).toBe(true);
  });

  it('rend la même liste en texte, ouverte par « En clair »', () => {
    const text = glossaireInClear(show);
    expect(text).toMatch(/^En clair : le glossaire compte 2 termes/);
    expect(text).toContain('Lot — garder');
    expect(text).toContain("L'ensemble des fiches d'un sprint.");
    expect(text).toContain('Sprint (Scrum : Sprint)');
  });
});

describe('method/glossaire.yml — le vrai glossaire', () => {
  const show = buildGlossaireShow(validateGlossaire(loadGlossaireDoc(megaCity)));
  const names = show.termes.map((t) => t.terme.toLowerCase());

  it('est valide et garde les 64 entrées d’origine', () => {
    expect(show.termes.length).toBeGreaterThanOrEqual(64 + 13);
  });

  it('porte les quatorze mots d’écran', () => {
    const mots = ['sprint', 'but du sprint', 'lot', 'incrément', 'rétro', 'version', 'objectif', 'jalon', 'session', 'lancement', 'module', 'compétence', 'agent', 'commande'];
    for (const mot of mots) expect(names, mot).toContain(mot);
  });

  it('chaque mot d’écran tient en une phrase', () => {
    const mots = new Set(['sprint', 'but du sprint', 'lot', 'incrément', 'rétro', 'version', 'objectif', 'jalon', 'session', 'lancement', 'module', 'compétence', 'agent', 'commande']);
    for (const t of show.termes.filter((x) => mots.has(x.terme.toLowerCase()))) {
      expect(t.en_clair.match(/[.!?](\s|$)/g)?.length, t.terme).toBeLessThanOrEqual(1);
    }
  });
});
