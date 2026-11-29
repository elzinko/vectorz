#!/usr/bin/env tsx
/**
 * glossaire-show — le glossaire publié par la méthode (fiche 20261114131616634).
 *
 *   ezk glossaire show           # en clair : chaque terme, sa définition, où il joue, son verdict
 *   ezk glossaire show --json    # le contrat JSON versionné (contracts/glossaire/)
 *
 * Les définitions sont celles de `method/glossaire.yml`. Une déclaration que le compilateur refuse
 * (terme en double, sans définition…) sort en erreur, code 1.
 */
import { glossaireInClear } from '../src/core/glossaire.js';
import { glossaireShowData } from '../src/io/glossaire-show.js';

const args = process.argv.slice(2).filter((a) => a !== '--');
const unknown = args.find((a) => a !== '--json');

// Pas de `process.exit` après la sortie : il couperait le JSON à 64 Ko dans un tuyau (constat du 2026-11-01).
if (unknown) {
  console.error(`option inconnue : ${unknown} — usage : ezk glossaire show [--json]`);
  process.exitCode = 2;
} else {
  try {
    const data = glossaireShowData();
    console.log(args.includes('--json') ? JSON.stringify(data, null, 1) : glossaireInClear(data));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}
