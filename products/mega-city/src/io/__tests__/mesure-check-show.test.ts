/**
 * `ezk mesure check` et `ezk mesure show` (fiche 20261212140709207) : le relevé immuable, les codes
 * de sortie 0 / 1 / 2, et un `show` qui lit sans rien recalculer.
 */
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ReleveSchema } from '../../core/mesure-contract.js';
import { releveVide } from '../../core/mesure-releve.js';
import { type MesureRun, runMesure } from '../mesure-command.js';

const dossiers: string[] = [];
afterAll(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

const CAPTURE = `---
type: retro
date: 2026-12-09
theme: "Un thème"
scope: "Un périmètre"
actions:
  - proposition: "Le compte rendu sort formaté"
    kind: feature
    by: [qualite]
    mesure: "Sur les 5 prochaines clôtures, 0 lint rouge."
    promesse:
      metrique: formatage-json-compte-rendu
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20990101000000001" }
      juge: sonde
    status: ✅
    decision: "Retenue"
    date: 2026-12-09
  - proposition: "Une autre correction"
    kind: feature
    by: [dev]
    mesure: "Sur les 5 prochains runs, 0 branche recréée."
    status: ✅
    decision: "Retenue"
    date: 2026-12-09
---

**En clair :** un thème.
`;

let root: string;
const ecrire = (fichier: string, texte: string): void => {
  mkdirSync(dirname(join(root, fichier)), { recursive: true });
  writeFileSync(join(root, fichier), texte);
};

/** Un projet jetable, hors git : la fiche de départ existe mais n'est pas livrée. */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'mesure-check-'));
  dossiers.push(root);
  ecrire('docs/captures/2026-12-09-retro-x.md', CAPTURE);
  ecrire('features/20990101000000001_compte-rendu-formate.md', '---\nid: "20990101000000001"\ntitle: "x"\nstatus: ready\n---\n');
});

const MAINTENANT = new Date(2026, 11, 12, 15, 4, 5);

function lancer(verb: string, args: string[], options: Partial<MesureRun> = {}): { code: number; out: string; err: string } {
  let out = '';
  let err = '';
  const code = runMesure({
    verb,
    args,
    root,
    out: (t) => {
      out += t;
    },
    err: (t) => {
      err += t;
    },
    maintenant: MAINTENANT,
    lire: () => ({ sans_donnee: 'source de test' }),
    ...options,
  });
  return { code, out, err };
}

const releves = (): string[] => (existsSync(join(root, 'docs/mesures')) ? readdirSync(join(root, 'docs/mesures')) : []);

describe('ezk mesure check', () => {
  it('imprime les verdicts en mots et les mesures à outiller, et n’écrit rien sans --write', () => {
    const r = lancer('check', []);
    expect(r.code).toBe(0);
    expect(r.out).toContain('pas commencée');
    expect(r.out).toContain('Le compte rendu sort formaté');
    expect(r.out).toContain('À outiller');
    expect(r.out).toContain('Sur les 5 prochains runs, 0 branche recréée.');
    expect(releves()).toEqual([]);
  });

  it('sort 0 quels que soient les verdicts, y compris « sans donnée »', () => {
    ecrire('features/20990101000000001_compte-rendu-formate.md', '---\nid: "20990101000000001"\nstatus: superseded\n---\n');
    rmSync(join(root, 'features/20990101000000001_compte-rendu-formate.md'));
    const r = lancer('check', []);
    expect(r.code).toBe(0);
    expect(r.out).toContain('sans donnée');
  });

  it('--write range un relevé daté, conforme au schéma, nommé date-heure-contexte', () => {
    const r = lancer('check', ['--write', '--contexte', 'Après Clôture']);
    expect(r.code).toBe(0);
    expect(releves()).toEqual(['2026-12-12-150405-apres-cloture.json']);
    const releve = JSON.parse(readFileSync(join(root, 'docs/mesures', releves()[0] as string), 'utf8'));
    expect(ReleveSchema.safeParse(releve).success).toBe(true);
    expect(releve.releve.contexte).toBe('apres-cloture');
    expect(releve.promesses).toHaveLength(1);
    expect(releve.a_outiller).toHaveLength(1);
    expect(r.out).toContain('docs/mesures/2026-12-12-150405-apres-cloture.json');
  });

  it('le contexte vaut « manuel » par défaut', () => {
    lancer('check', ['--write']);
    expect(releves()).toEqual(['2026-12-12-150405-manuel.json']);
  });

  it('ne réécrit jamais un relevé : le fichier existe, rien n’est écrit, code 1', () => {
    lancer('check', ['--write']);
    const avant = readFileSync(join(root, 'docs/mesures/2026-12-12-150405-manuel.json'), 'utf8');
    const r = lancer('check', ['--write'], { lire: () => ({ instantane: { commits: [] } }) });
    expect(r.code).toBe(1);
    expect(r.err).toContain('2026-12-12-150405-manuel.json');
    expect(r.err).toMatch(/existe déjà/);
    expect(readFileSync(join(root, 'docs/mesures/2026-12-12-150405-manuel.json'), 'utf8')).toBe(avant);
    expect(releves()).toHaveLength(1);
  });

  it('une écriture impossible (droits, disque) se dit en une ligne, code 1, sans trace', () => {
    chmodSync(join(root, 'docs'), 0o555);
    const r = (() => {
      try {
        return lancer('check', ['--write']);
      } finally {
        chmodSync(join(root, 'docs'), 0o755);
      }
    })();
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/^écriture impossible : /);
    expect(r.err).not.toContain('    at ');
  });

  it('un compte rendu de sprint JSON illisible est signalé sur stderr', () => {
    ecrire('docs/sprints/2026-12-09-sprint-c.md', '# c\n');
    ecrire('docs/sprints/2026-12-09-sprint-c.json', '{ cassé');
    const r = lancer('check', []);
    expect(r.code).toBe(0);
    expect(r.err).toContain('2026-12-09-sprint-c.json');
    expect(r.err).toMatch(/illisible/);
  });

  it('reporte le verdict tombé du relevé précédent', () => {
    lancer('check', ['--write', '--contexte', 'un']);
    const nom = join(root, 'docs/mesures', releves()[0] as string);
    const releve = JSON.parse(readFileSync(nom, 'utf8'));
    Object.assign(releve.promesses[0], { verdict: 'ratee', valeur: 2, preuves: ['abc', 'def'], tombe_le: '2026-12-11', sans_donnee: null });
    writeFileSync(nom, JSON.stringify(releve));
    const r = lancer('check', ['--write', '--contexte', 'deux'], { maintenant: new Date(2026, 11, 13, 9, 0, 0) });
    expect(r.code).toBe(0);
    const suivant = JSON.parse(readFileSync(join(root, 'docs/mesures/2026-12-13-090000-deux.json'), 'utf8'));
    expect(suivant.promesses[0]).toMatchObject({ verdict: 'ratee', valeur: 2, tombe_le: '2026-12-11' });
  });

  it('un relevé précédent illisible : code 1, le fichier est nommé, rien n’est écrit', () => {
    ecrire('docs/mesures/2026-12-01-100000-manuel.json', '{ cassé');
    const r = lancer('check', ['--write']);
    expect(r.code).toBe(1);
    expect(r.err).toContain('docs/mesures/2026-12-01-100000-manuel.json');
    expect(releves()).toEqual(['2026-12-01-100000-manuel.json']);
  });

  it('--out range le relevé dans un autre dossier, et rien dans docs/mesures (fiche 20261212140709314)', () => {
    const ailleurs = mkdtempSync(join(tmpdir(), 'mesure-out-'));
    dossiers.push(ailleurs);
    const r = lancer('check', ['--write', '--contexte', 'cloture-x', '--out', ailleurs]);
    expect(r.code).toBe(0);
    expect(readdirSync(ailleurs)).toEqual(['2026-12-12-150405-cloture-x.json']);
    expect(releves()).toEqual([]);
    expect(r.out).toContain(join(ailleurs, '2026-12-12-150405-cloture-x.json'));
    expect(ReleveSchema.safeParse(JSON.parse(readFileSync(join(ailleurs, '2026-12-12-150405-cloture-x.json'), 'utf8'))).success).toBe(true);
  });

  it('--compte-rendu compte un compte rendu pas encore rangé comme la dernière clôture', () => {
    ecrire(
      'docs/captures/2026-12-09-retro-x.md',
      CAPTURE.replace('depart: { livraison: "20990101000000001" }', 'depart: decision'),
    );
    const sans = lancer('check', ['--write', '--contexte', 'sans']);
    expect(sans.code).toBe(0);
    const lu = (nom: string) => JSON.parse(readFileSync(join(root, 'docs/mesures', nom), 'utf8'));
    expect(lu('2026-12-12-150405-sans.json').promesses[0].fenetre.ecoule).toBe(0);
    const enCours = join(mkdtempSync(join(tmpdir(), 'mesure-cr-')), '2026-12-12-sprint-x.json');
    dossiers.push(dirname(enCours));
    writeFileSync(enCours, '{ "generatedAt": "2026-12-12T14:00:00.000Z" }\n');
    const avec = lancer('check', ['--write', '--contexte', 'avec', '--compte-rendu', enCours]);
    expect(avec.code).toBe(0);
    expect(lu('2026-12-12-150405-avec.json').promesses[0].fenetre.ecoule).toBe(1);
  });

  it('--out sans --write : code 2, l’usage le dit', () => {
    const r = lancer('check', ['--out', root]);
    expect(r.code).toBe(2);
    expect(r.err).toMatch(/--out ne sert qu’avec --write/);
  });

  it('--compte-rendu illisible ou sans generatedAt : code 1, le fichier est nommé, rien n’est écrit', () => {
    const cassé = join(root, 'cr-casse.json');
    writeFileSync(cassé, '{ cassé');
    const sansDate = join(root, 'cr-sans-date.json');
    writeFileSync(sansDate, '{}');
    for (const fichier of [cassé, sansDate]) {
      const r = lancer('check', ['--write', '--compte-rendu', fichier]);
      expect(r.code).toBe(1);
      expect(r.err).toContain(fichier);
    }
    expect(releves()).toEqual([]);
  });

  it.each([
    [['--contexte']],
    [['--contexte', '']],
    [['--contexte', '!!!']],
    [['--bruit']],
    [['quelque-chose']],
    [['--json']],
    [['--out']],
    [['--compte-rendu']],
    [['--compte-rendu', '--write']],
  ])('une erreur d’usage (%j) : code 2, rien d’écrit', (args) => {
    const r = lancer('check', [...args, '--write']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('usage');
    expect(releves()).toEqual([]);
  });
});

describe('ezk mesure show', () => {
  it('sans relevé : releve null, listes vides, et la phrase qui dit quoi lancer', () => {
    const json = lancer('show', ['--json']);
    expect(json.code).toBe(0);
    expect(JSON.parse(json.out)).toEqual(releveVide());
    const texte = lancer('show', []);
    expect(texte.code).toBe(0);
    expect(texte.out).toContain('aucun relevé : lance `ezk mesure check --write`');
  });

  it('rend le dernier relevé tel quel en --json, sans rien recalculer', () => {
    lancer('check', ['--write', '--contexte', 'un']);
    const premier = join(root, 'docs/mesures/2026-12-12-150405-un.json');
    const faux = { ...JSON.parse(readFileSync(premier, 'utf8')), releve: { date: '2026-12-12T15:04:05+01:00', contexte: 'un' } };
    faux.promesses[0].verdict = 'tenue';
    faux.promesses[0].valeur = 0;
    writeFileSync(premier, JSON.stringify(faux));
    // Un projet qui a changé depuis : sans recalcul, rien ne bouge.
    rmSync(join(root, 'docs/captures/2026-12-09-retro-x.md'));
    const r = lancer('show', ['--json']);
    expect(r.code).toBe(0);
    expect(JSON.parse(r.out)).toEqual(faux);
  });

  it('prend le dernier relevé par ordre de nom', () => {
    lancer('check', ['--write', '--contexte', 'ancien'], { maintenant: new Date(2026, 11, 1, 8, 0, 0) });
    lancer('check', ['--write', '--contexte', 'recent'], { maintenant: new Date(2026, 11, 12, 8, 0, 0) });
    expect(JSON.parse(lancer('show', ['--json']).out).releve.contexte).toBe('recent');
  });

  it('en texte : la date du relevé, une ligne par promesse, puis les mesures à outiller', () => {
    lancer('check', ['--write', '--contexte', 'essai']);
    const r = lancer('show', []);
    expect(r.code).toBe(0);
    expect(r.out).toContain('2026-12-12T15:04:05');
    expect(r.out).toContain('essai');
    expect(r.out).toMatch(/pas commencée — Le compte rendu sort formaté/);
    expect(r.out).toContain('À outiller (1)');
  });

  it('un relevé illisible : code 1, le message nomme le fichier', () => {
    ecrire('docs/mesures/2026-12-01-100000-manuel.json', '{ cassé');
    const r = lancer('show', ['--json']);
    expect(r.code).toBe(1);
    expect(r.err).toContain('docs/mesures/2026-12-01-100000-manuel.json');
    expect(r.out).toBe('');
  });

  it('un relevé qui ne respecte pas le contrat : code 1, le fichier est nommé', () => {
    ecrire('docs/mesures/2026-12-01-100000-manuel.json', '{"schema_version": 1}');
    const r = lancer('show', []);
    expect(r.code).toBe(1);
    expect(r.err).toContain('docs/mesures/2026-12-01-100000-manuel.json');
  });

  it('une option inconnue : code 2', () => {
    expect(lancer('show', ['--bruit']).code).toBe(2);
    expect(lancer('show', ['abc']).code).toBe(2);
  });
});

describe('ezk mesure — le verbe', () => {
  it('un verbe inconnu : code 2, et l’usage liste run, check et show', () => {
    const r = lancer('truc', []);
    expect(r.code).toBe(2);
    expect(r.err).toMatch(/run.*check.*show/s);
  });
});
