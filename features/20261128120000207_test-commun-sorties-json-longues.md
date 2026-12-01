---
id: "20261128120000207"
title: "Un test commun vérifie que chaque commande --json sort en entier au-delà de 64 Ko"
type: feature
priority: P2
product: mega-city
milestone: donnees-justes
version:
labels: [theme:outillage-methode, origine:retro-2026-11-28]
status: idea
blocked:
depends: []
pr:
evidence: none
created: 2026-11-28
---

# 20261128120000207 — Un test commun vérifie que chaque commande --json sort en entier au-delà de 64 Ko

**En clair.** Le 26 novembre, `ezk retro captures --json` coupait sa sortie à 64 Ko. C'est le deuxième cas, après `ezk backlog show --json` le 1er novembre. Une règle existe depuis ce premier cas, mais le défaut est revenu. Cette fiche remplace la vigilance par un test commun à toutes les commandes.

## Contexte / Problème

Cause : un `process.exit()` juste après l'écriture coupe la sortie quand elle part dans un tuyau. La règle `testing/sortie-machine-verifiee-par-un-tuyau` le dit, et un test existe pour `backlog show` (`json-output-large.test.ts`). Rien ne couvre automatiquement une commande `--json` nouvelle.

## Valeur

Le défaut est revenu deux fois, et chaque fois mission control a lu un JSON coupé, donc des écrans vides ou faux. Un test qui couvre toute commande, sans liste à tenir, empêche le troisième retour.

## Proposition

Un test parcourt les sources des commandes `ezk` (`products/mega-city/bin` et `src`). Il refuse tout
`process.exit()` appelé juste après une écriture sur la sortie standard, sans attendre que la sortie
soit vidée. Il s'appuie sur le motif déjà corrigé dans `backlog show`. Le test de tuyau existant
(`json-output-large.test.ts`) reste la preuve de bout en bout pour les deux grosses sorties.

## Critères d'acceptation

- [ ] Le test parcourt toutes les sources des commandes `ezk` et passe sur `main`.
- [ ] Réintroduire un `process.exit()` juste après une écriture dans une commande le fait échouer, en
  nommant le fichier et la ligne.
- [ ] Une commande nouvelle est couverte sans qu'on l'ajoute à une liste.

## Comment vérifier

- `pnpm --dir products/mega-city test` : le test passe sur `main`.
- Ajouter un `process.exit(0)` après un `console.log` dans une commande : le test échoue et nomme la ligne.

## Hors périmètre

- Retirer la règle existante : elle reste, le test la rend vérifiable.

## Notes / décisions

- 2026-11-28 — Née de [la rétro du 28 novembre](../docs/captures/2026-11-28-retro-run-migration-maquette.md), proposition retenue par le PO.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Coupe : l'aide de `ezk` ne cite que 10 fois `--json` et faire produire 64 Ko à chaque commande est coûteux ; le test vérifie donc la cause (un `process.exit()` après écriture) dans les sources, pour toutes les commandes. Trois critères, une surface : tient dans un sprint.
- 2026-12-01 — Essai de construction (branche `feat/20261128120000207-no-exit-apres-ecriture`, non intégrée) : un test par lecture des sources trouve 33 `process.exit()` après écriture dans 17 commandes de `main`. Ce sont surtout des messages d'usage courts, sans risque de coupure à 64 Ko : le critère « tout `process.exit` après écriture » donne de fausses alertes. Repassée en idée. À regroomer : ne viser que les écritures de sortie machine (`--json`), ou corriger les 33 cas d'abord.
