/**
 * Les trois alertes que la cloche gagne (fiche 20261129175151232) : version à poser, proposition de
 * rétro à trancher, sprint sans rétro.
 *
 * En clair : sur un clone de la fixture auquel on ajoute des fiches livrées, une vieille capture, une
 * capture cassée et un sprint récent, `ezk now --json` publie les trois alertes par les vrais lecteurs
 * (aucun fichier relu à la main), dit en mots ce qu'il n'annonce pas, et chaque alerte se ferme et se
 * rouvre par `ezk now close` / `ezk now reopen`.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { boardShowData } from '../io/board-show.js';
import { makeContractFixture } from '../io/contract-files.js';
import { runNowClose } from '../io/now-close.js';
import { nowShowData } from '../io/now-show.js';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const LIVREES = ['20990101100000001', '20990101100000002', '20990101100000003', '20990101100000004', '20990101100000005'];
const OLD_CAPTURE = 'docs/captures/2026-10-01-retro-ancienne.md';
const BROKEN_CAPTURE = 'docs/captures/2026-11-03-retro-cassee.md';

let root: string;
const write = (file: string, text: string) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
};
const git = (...args: string[]) =>
  execFileSync('git', ['-C', root, '-c', 'user.email=f@x', '-c', 'user.name=fixture', ...args], { stdio: 'ignore' });

beforeAll(() => {
  root = makeContractFixture();
  for (const id of LIVREES) write(`features/done/${id}_livree.md`, `---\nid: "${id}"\ntitle: Livrée ${id}\nstatus: shipped\n---\n`);
  write(
    OLD_CAPTURE,
    ['---', 'type: retro', 'date: 2026-10-01', 'theme: t', 'scope: s', 'actions:', '  - proposition: Vieille proposition', '    kind: action', '    status: ⏳', '---', ''].join('\n'),
  );
  write(BROKEN_CAPTURE, '# Pas d’en-tête\n');
  write('docs/sprints/2026-11-02-sprint-nouveau.md', '# Rapport de sprint — nouveau\n\n## Lot scellé\n\n- `20990101000000006` — Livrée — **livrée**\n');
  git('add', '-A');
  git('commit', '-qm', 'ajouts');
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const alertes = (type: string) => nowShowData(root).alertes.filter((a) => a.type === type);

describe('ezk now --json — les trois nouvelles alertes, par les vrais lecteurs', () => {
  it('version à poser : le compte est celui de prochaineCoupe.livrees, l’identifiant porte l’étiquette', () => {
    const { livrees, derniereEtiquette } = boardShowData(root).versions.prochaineCoupe;
    // Trois fiches de la fixture sont déjà rangées dans done/ depuis l'étiquette, dont une remplacée
    // (close, pas livrée) : avec les cinq ajoutées, sept livrées.
    expect(livrees).toHaveLength(7);
    const since = alertes('version-a-poser').filter((a) => a.id !== 'v1.5.0');
    expect(since).toHaveLength(1);
    expect(since[0].titre).toBe(`${livrees.length} fiches livrées depuis ${derniereEtiquette}`);
    expect(since[0].id).toBe(`depuis-${derniereEtiquette}`);
  });

  it('proposition de rétro : la capture du 31 octobre est annoncée, celle du 1er octobre est comptée sans l’être', () => {
    expect(alertes('proposition-retro').map((a) => a.id)).toEqual(['docs/captures/2026-10-31-retro-premiere.md#2']);
    expect(nowShowData(root).non_mesure.join(' ')).toContain('1 proposition de rétro plus ancienne attend encore, non annoncée');
  });

  it('une capture illisible est nommée dans « pas mesuré »', () => {
    expect(nowShowData(root).non_mesure.join(' ')).toContain(BROKEN_CAPTURE);
  });

  it('sprint sans rétro : seul le sprint clos après la dernière capture, ni le relu ni le demandé', () => {
    expect(alertes('sprint-sans-retro').map((a) => [a.id, a.date, a.fichier])).toEqual([
      ['nouveau', '2026-11-02', 'docs/sprints/2026-11-02-sprint-nouveau.md'],
    ]);
  });
});

describe('ezk now close / reopen — chaque nouvelle alerte', () => {
  const cases = [
    { type: 'version-a-poser', id: () => alertes('version-a-poser').find((a) => a.id !== 'v1.5.0')?.id ?? '' },
    { type: 'proposition-retro', id: () => alertes('proposition-retro')[0].id },
    { type: 'sprint-sans-retro', id: () => alertes('sprint-sans-retro')[0].id },
  ];

  for (const { type, id } of cases) {
    it(`${type} : publiée, fermée (le total monte de un), rouverte`, () => {
      const target = id();
      expect(target).not.toBe('');
      const before = nowShowData(root);
      const closed = runNowClose('close', root, [type, target]);
      expect(closed.code, closed.message).toBe(0);
      const after = nowShowData(root);
      expect(after.alertes.some((a) => a.type === type && a.id === target)).toBe(false);
      expect(after.fermees.total).toBe(before.fermees.total + 1);
      expect(runNowClose('close', root, [type, target]).code).toBe(0);
      const reopened = runNowClose('reopen', root, [type, target]);
      expect(reopened.code, reopened.message).toBe(0);
      expect(nowShowData(root).alertes.some((a) => a.type === type && a.id === target)).toBe(true);
      expect(nowShowData(root).fermees.total).toBe(before.fermees.total);
    });
  }

  it('l’alerte de version fermée reste fermée tant que l’étiquette ne change pas, et revient avec la suivante', () => {
    const since = () => alertes('version-a-poser').filter((a) => a.id !== 'v1.5.0');
    const [first] = since();
    expect(runNowClose('close', root, ['version-a-poser', first.id]).code).toBe(0);
    expect(since()).toEqual([]);
    git('tag', 'v0.10.0');
    git('commit', '-q', '--allow-empty', '-m', 'après v0.10.0');
    for (const id of ['20990101100000011', '20990101100000012', '20990101100000013', '20990101100000014', '20990101100000015']) {
      write(`features/done/${id}_suite.md`, `---\nid: "${id}"\ntitle: Suite ${id}\nstatus: shipped\n---\n`);
    }
    git('add', '-A');
    git('commit', '-qm', 'cinq de plus');
    const [next] = since();
    expect(next.id).toBe('depuis-v0.10.0');
    expect(next.id).not.toBe(first.id);
  });

  it('un identifiant inconnu est refusé (code 1) sans rien écrire', () => {
    expect(runNowClose('close', root, ['sprint-sans-retro', 'inconnu']).code).toBe(1);
    expect(runNowClose('close', root, ['proposition-retro', 'docs/captures/x.md#9']).code).toBe(1);
  });
});
