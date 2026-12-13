/**
 * Contrat du skill `ezk-retro` sur la capture (fiche 0080).
 *
 * En clair : le texte du skill est ce que lit l'agent qui tient la rétro. Ce test vérifie que le
 * skill exige la capture, pointe vers son gabarit et son extracteur, nomme les cibles d'une règle,
 * et que le gabarit existe, ouvre par « En clair » et décrit les mêmes valeurs que l'extracteur.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RETRO_KINDS, RETRO_STATUSES } from '../core/retro-capture.js';

const here = dirname(fileURLToPath(import.meta.url));
const mega = resolve(here, '../..');
const skillDir = join(mega, 'skills', 'ezk-retro');
const skill = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');
const templatePath = join(skillDir, 'references', 'capture-template.md');

describe('ezk-retro — la capture est obligatoire', () => {
  it('exige la capture au temps 5, avec son gabarit et sa validation', () => {
    expect(skill).toContain('La capture (obligatoire)');
    expect(skill).toContain('references/capture-template.md');
    expect(skill).toContain('retro captures --check');
    expect(skill).toMatch(/PR de\s+rangement\s+\*\*cite la capture\*\*/);
  });

  it('déclare la règle du trio gabarit + extracteur + rendu', () => {
    const head = skill.slice(0, skill.indexOf('\n---', 4));
    expect(head).toContain('documentation-guidelines/readable-deliverable-trio');
  });

  it('nomme les cibles d’une règle et le lien explicite qui porte la portée', () => {
    for (const word of ['global', 'agent:<nom>', 'skill:<nom>', 'interactions:', 'applies:']) {
      expect(skill, word).toContain(word);
    }
  });

  it('range une règle de projet dans le projet, par défaut, et dit sa portée en mots au PO', () => {
    for (const word of ['`projet`', '.vectorz/rules/', 'rules apply', 'Par défaut, `projet`']) {
      expect(skill, word).toContain(word);
    }
    for (const reach of ['« ce projet seulement »', '« tous tes projets »']) {
      expect(skill, reach).toContain(reach);
    }
  });

  it('dit quand proposer une feature et ne pré-remplit jamais la case du PO', () => {
    expect(skill).toContain('Quand proposer une `feature`');
    expect(skill).toMatch(/jamais pré-remplie/);
  });
});

describe('le gabarit de capture', () => {
  const template = readFileSync(templatePath, 'utf8');

  it('existe et ouvre par « En clair »', () => {
    expect(existsSync(templatePath)).toBe(true);
    expect(template).toContain('**En clair :**');
  });

  it('liste la cible projet, celle par défaut', () => {
    expect(template).toContain('`projet` (le défaut)');
  });

  it('décrit le champ promesse, ses règles et ses deux horloges (fiche 20261212140709207)', () => {
    for (const mot of ['promesse', 'metrique', 'seuil', 'fenetre', 'depart', 'juge', 'raison_juge', '`clotures`', '`jours`', '(n+1)', 'ezk mesure check']) {
      expect(template, mot).toContain(mot);
    }
  });

  it('décrit les mêmes natures et les mêmes statuts que l’extracteur', () => {
    for (const kind of RETRO_KINDS) expect(template, kind).toContain(`\`${kind}\``);
    for (const status of RETRO_STATUSES) expect(template, status).toContain(status);
  });
});

describe('les sprints relus (fiche 20261114131614801)', () => {
  const template = readFileSync(templatePath, 'utf8');
  const productBuild = readFileSync(join(mega, 'skills', 'ezk-product-build', 'SKILL.md'), 'utf8');

  it('le gabarit décrit sprints: et relectures:, facultatifs', () => {
    expect(template).toContain('| `sprints` | non |');
    expect(template).toContain('| `relectures` | non |');
    expect(template).toContain('`[]` ou absent : sprints non tracés');
  });

  it('le skill nomme le périmètre --sprints, le refus d’un sprint déjà relu et --relire', () => {
    for (const word of ['run --sprints', 'retro reports --sprints', '--relire', 'relectures:']) {
      expect(skill, word).toContain(word);
    }
  });

  it('la cérémonie prend d’abord les demandes en attente, publiées par la cloche', () => {
    for (const word of ['retro-demandee', '--type demande', 'now --json', 'note.sh verse']) {
      expect(skill, word).toContain(word);
    }
    expect(productBuild).toContain('retro-demandee');
  });

  it('le lancement autonome passe les slugs des sprints construits, pas un texte libre', () => {
    expect(productBuild).toContain('--sprints');
    expect(productBuild).not.toContain('"itération <slug/dates>"');
  });
});

describe('retro:captures --check — la commande', { timeout: 30_000 }, () => {
  const tsx = createRequire(import.meta.url).resolve('tsx/cli');
  const model = readFileSync(join(mega, '..', '..', 'docs', 'captures', '2026-07-18-retro-cinq-sprints.md'), 'utf8');
  const check = (path: string): { code: number | null; out: string; err: string } => {
    const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', 'retro-captures.ts'), '--check', path], { encoding: 'utf8', cwd: mega });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };

  it('valide une capture au bon nom et dit combien de décisions elle porte', () => {
    const dir = mkdtempSync(join(tmpdir(), 'retro-'));
    const file = join(dir, '2026-10-01-retro-essai.md');
    writeFileSync(file, model);
    const r = check(file);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^OK .*2026-10-01-retro-essai\.md \(7 décisions\)/);
  });

  it('accepte un slug de sprint qui a son compte rendu, refuse celui qui n’en a pas', () => {
    const root = mkdtempSync(join(tmpdir(), 'retro-sprints-'));
    mkdirSync(join(root, 'docs', 'sprints'), { recursive: true });
    writeFileSync(join(root, 'docs', 'sprints', '2026-10-01-sprint-vrai.md'), '# r\n');
    const withSprints = (list: string): string => model.replace('---\ntype: retro', `---\ntype: retro\nsprints: ${list}`);
    const file = join(root, '2026-10-01-retro-essai.md');
    const run = (list: string): { code: number | null; out: string; err: string } => {
      writeFileSync(file, withSprints(list));
      const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', 'retro-captures.ts'), '--root', root, '--check', file], { encoding: 'utf8', cwd: mega });
      return { code: r.status, out: r.stdout, err: r.stderr };
    };
    expect(run('[vrai]').code).toBe(0);
    const bad = run('[vrai, invente]');
    expect(bad.code).toBe(1);
    expect(bad.err).toMatch(/sprints — « invente » n'a pas de compte rendu/);
  });

  describe('la promesse (fiche 20261212140709207)', () => {
    const CAPTURE = `---
type: retro
date: 2026-12-09
theme: "Un thème"
scope: "Un périmètre"
actions:
  - proposition: "Le compte rendu sort formaté"
    kind: feature
    mesure: "Sur 5 clôtures, 0 lint rouge."
    promesse:
      metrique: METRIQUE
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "FICHE" }
      juge: sonde
    status: ✅
    decision: "Retenue."
    date: 2026-12-09
---

**En clair :** un thème.
`;
    const projet = (metrique: string, fiche: string): { root: string; file: string } => {
      const root = mkdtempSync(join(tmpdir(), 'retro-promesse-'));
      mkdirSync(join(root, 'features'), { recursive: true });
      writeFileSync(join(root, 'features', '20261209213344236_x.md'), '---\nid: "20261209213344236"\nstatus: ready\n---\n');
      const file = join(root, '2026-12-09-retro-essai.md');
      writeFileSync(file, CAPTURE.replace('METRIQUE', metrique).replace('FICHE', fiche));
      return { root, file };
    };
    const run = (root: string, ...args: string[]): { code: number | null; out: string; err: string } => {
      const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', 'retro-captures.ts'), '--root', root, ...args], { encoding: 'utf8', cwd: mega });
      return { code: r.status, out: r.stdout, err: r.stderr };
    };

    it('accepte une métrique du catalogue et une fiche de départ du backlog', () => {
      const { root, file } = projet('formatage-json-compte-rendu', '20261209213344236');
      const r = run(root, '--check', file);
      expect(r.code, r.err).toBe(0);
    });

    it('refuse une métrique absente du catalogue, en nommant l’action et le champ', () => {
      const { root, file } = projet('metrique-inventee', '20261209213344236');
      const r = run(root, '--check', file);
      expect(r.code).toBe(1);
      expect(r.err).toMatch(/actions\[0\] \(« Le compte rendu sort formaté »\)\.promesse\.metrique — la métrique « metrique-inventee » n'est pas au catalogue/);
    });

    it('refuse une fiche de départ inconnue, en nommant l’action et le champ', () => {
      const { root, file } = projet('formatage-json-compte-rendu', '20269999999999999');
      const r = run(root, '--check', file);
      expect(r.code).toBe(1);
      expect(r.err).toMatch(/promesse\.depart\.livraison — la fiche « 20269999999999999 » n'existe pas au backlog/);
    });

    it('--json publie la promesse', () => {
      const { root, file } = projet('formatage-json-compte-rendu', '20261209213344236');
      mkdirSync(join(root, 'docs', 'captures'), { recursive: true });
      writeFileSync(join(root, 'docs', 'captures', '2026-12-09-retro-essai.md'), readFileSync(file, 'utf8'));
      const r = run(root, '--json');
      expect(r.code, r.err).toBe(0);
      expect(JSON.parse(r.out).captures[0].actions[0].promesse).toEqual({
        metrique: 'formatage-json-compte-rendu',
        seuil: { max: 0 },
        fenetre: { n: 5, horloge: 'clotures' },
        depart: { livraison: '20261209213344236' },
        juge: 'sonde',
      });
    });
  });

  it('refuse une capture valide au mauvais nom : elle resterait invisible de la liste', () => {
    const dir = mkdtempSync(join(tmpdir(), 'retro-'));
    const file = join(dir, 'retro.md');
    writeFileSync(file, model);
    const r = check(file);
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/nom du fichier — AAAA-MM-JJ-retro-<slug>\.md attendu/);
    expect(r.out).not.toMatch(/^OK/);
  });
});

describe('retro:captures --check --lens — la lentille de lisibilité (fiche 20261010213353647)', { timeout: 30_000 }, () => {
  const tsx = createRequire(import.meta.url).resolve('tsx/cli');
  const vectorz = resolve(mega, '..', '..');
  const lens = (path: string): { code: number | null; out: string; err: string } => {
    const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', 'retro-captures.ts'), '--check', path, '--lens'], { encoding: 'utf8', cwd: mega });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };

  it('laisse passer une capture récente qui ouvre par « En clair » (pas de faux positif)', () => {
    const r = lens(join(vectorz, 'docs', 'captures', '2026-10-13-retro-run-v012.md'));
    expect(r.code).toBe(0);
    expect(r.err).not.toMatch(/En clair/);
  });

  it('signale une capture sans ouverture « En clair » (code 1)', () => {
    const r = lens(join(vectorz, 'docs', 'captures', '2026-07-18-retro-cinq-sprints.md'));
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/doit ouvrir par « En clair »/);
  });

  it('--lens sans --check est refusé (usage)', () => {
    const r = spawnSync(process.execPath, [tsx, join(mega, 'bin', 'retro-captures.ts'), '--lens'], { encoding: 'utf8', cwd: mega });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/usage/);
  });
})

describe('ezk-retro — la rétro part des verdicts du mesureur (fiche 20261212140709314)', () => {
  const template = readFileSync(templatePath, 'utf8');
  const etape1 = skill.slice(skill.indexOf('### 1. Cadrer & rassembler les signaux'), skill.indexOf('### 2.'));
  const section6 = template.slice(template.indexOf('## 6 · Suivi des décisions'), template.indexOf('## 7 · Décisions du PO'));

  it('l’étape 1 lit `ezk mesure show` d’abord, avec le repli sur `check` sans `--write`', () => {
    expect(etape1.indexOf('mesure show')).toBeGreaterThan(-1);
    expect(etape1.indexOf('mesure show')).toBeLessThan(etape1.indexOf('Fixe le **périmètre**'));
    expect(etape1).toContain('aucun relevé');
    expect(etape1).toMatch(/mesure check`,\s+\*\*sans `--write`\*\*/);
  });

  it('pour une promesse ratée : retirer, ajuster ou outiller, en attente, et rien n’est retiré tout seul', () => {
    for (const mot of ['**retirer**', '**ajuster**', '**outiller**', '⏳', 'ezk retro decide', 'Tu ne retires jamais rien toi-même']) {
      expect(etape1, mot).toContain(mot);
    }
  });

  it('la section 6 du gabarit part des verdicts, une ligne par verdict du tableau', () => {
    expect(section6).toContain('ezk mesure show');
    for (const verdict of ['| ratée |', '| à juger |', '| tenue |', '| en cours, pas commencée |', '| sans donnée |', '| à outiller |']) {
      expect(section6, verdict).toContain(verdict);
    }
    expect(section6).toContain('Rien n\'est retiré tout seul.');
    expect(section6).toMatch(/jamais « a tenu » sans un verdict du mesureur/);
  });
});
