---
id: "20261128120000207"
title: "Un test commun vérifie que chaque commande --json sort en entier au-delà de 64 Ko"
type: feature
priority: P2
product: mega-city
milestone: donnees-justes
version:
labels: [theme:outillage-methode, origine:retro-2026-11-28]
status: ready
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
appel à `process.exit`, où qu'il soit. Il ne cherche pas l'écriture voisine : une écriture faite
cinquante lignes plus haut, ou dans une autre fonction, est coupée tout autant. Le bon motif est
`process.exitCode = …`, puis laisser le processus finir. C'est le motif déjà posé dans `backlog show`
et `retro captures`. Le test de tuyau existant (`json-output-large.test.ts`) reste la preuve de bout
en bout pour les deux grosses sorties.

Le test fonctionne comme un cliquet. Les appels qui existent aujourd'hui sont gelés dans une liste de
dette, avec leur nombre par fichier. Le test refuse tout appel en plus. Quand un appel est retiré, il
demande de baisser le nombre : la dette ne peut que descendre.

```text
aujourd'hui : 164 appels connus  → le test passe
une commande en ajoute un        → 165 → le test échoue et nomme le fichier et la ligne
quelqu'un en retire un           → 163 → le test échoue tant que la liste n'est pas baissée
```

Le test de la branche `wip/20261128120000207-no-exit-apres-ecriture` (commit `b5201e37`, fichier
`products/mega-city/src/__tests__/no-exit-after-stdout-write.test.ts` ; elle s'appelait
`feat/20261128120000207-no-exit-apres-ecriture` avant le 2026-12-12) sert de point de départ : son
parcours des sources et son cliquet se reprennent. Sa règle de détection, elle, change (voir les notes
du 2026-12-10).

## Critères d'acceptation

- [ ] Le test lit toutes les sources des commandes `ezk` (`bin` et `src`, hors tests), sans liste de
  commandes à tenir, et passe sur `main`.
- [ ] Il refuse tout appel à `process.exit` dans ces sources, commentaires exceptés, sauf ceux de la
  liste de dette. `process.exitCode` reste permis.
- [ ] Il attrape les deux défauts réels : les versions d'avant correction de `backlog show` (parent du
  commit `f13f1491`) et de `retro captures` (parent du commit `952e7d7a`), gardées comme exemples dans
  le test, sont refusées.
- [ ] La dette est gelée fichier par fichier et recomptée sur `main` au moment du build (au
  2026-12-10 : 164 appels dans 53 fichiers). Un fichier hors liste n'a droit à aucun appel.
- [ ] Un appel ajouté fait échouer le test, dans une commande neuve comme dans un fichier déjà listé.
  L'échec nomme le fichier et la ligne.
- [ ] Un appel retiré fait échouer le test tant que son nombre n'est pas baissé dans la liste.

## Comment vérifier

- `pnpm --dir products/mega-city test no-exit` : le test passe sur `main`.
- Ajouter un `process.exit(0)` dans une commande, même loin de toute écriture : le test échoue et nomme
  la ligne.
- Retirer un appel listé (le remplacer par `process.exitCode`) : le test échoue et demande de baisser
  son nombre.
- Lire les deux exemples historiques dans le test : chacun est refusé.

## Hors périmètre

- Retirer la règle existante : elle reste, le test la rend vérifiable.

## Notes / décisions

- 2026-11-28 — Née de [la rétro du 28 novembre](../docs/captures/2026-11-28-retro-run-migration-maquette.md), proposition retenue par le PO.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Coupe : l'aide de `ezk` ne cite que 10 fois `--json` et faire produire 64 Ko à chaque commande est coûteux ; le test vérifie donc la cause (un `process.exit()` après écriture) dans les sources, pour toutes les commandes. Trois critères, une surface : tient dans un sprint.
- 2026-12-01 — Essai de construction (branche `feat/20261128120000207-no-exit-apres-ecriture`, renommée `wip/20261128120000207-no-exit-apres-ecriture` le 2026-12-12, non intégrée) : un test par lecture des sources trouve 33 `process.exit()` après écriture dans 17 commandes de `main`. Ce sont surtout des messages d'usage courts, sans risque de coupure à 64 Ko : le critère « tout `process.exit` après écriture » donne de fausses alertes. Repassée en idée. À regroomer : ne viser que les écritures de sortie machine (`--json`), ou corriger les 33 cas d'abord.
- 2026-12-10 — Regroomée avec le PO (technique « rendre chaque critère testable », consigne : « il
  faut un outil fiable »). Deux constats :
  - Le critère « passe sur `main` » ne tenait pas face aux cas existants. D'où le cliquet, qui gèle
    la dette et refuse tout cas nouveau, plutôt que tout corriger d'abord.
  - Le test de la branche ne regarde que les 6 lignes avant `process.exit`. Rejoué sur la version
    d'avant correction de `retro captures`, il ne la refuse pas : l'écriture fautive est plus haut,
    dans un autre bloc. Il aurait donc laissé passer le défaut même qui a fait naître cette fiche.
    Un outil fiable refuse tout `process.exit`, sans chercher l'écriture. La dette passe de 33 cas
    (règle de voisinage) à 164 appels dans 53 fichiers (tout appel), comptés sur `main` ce jour.
  - Limite connue : dans un fichier listé, retirer un appel et en ajouter un autre garde le même
    nombre. La revue le voit dans le diff ; geler par ligne serait trop fragile, car les lignes bougent.
- 2026-12-12 — Passée « prête » (porte DoR verte : problème, valeur, 6 critères testables, une seule surface — le test).
