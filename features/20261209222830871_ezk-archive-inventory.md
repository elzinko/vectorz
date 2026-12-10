---
id: "20261209222830871"
title: "ezk archive inventory et ezk archive check : le ménage et la clôture se lancent par la commande ezk"
type: feature
priority: P2
product: mega-city
milestone: qualite
version:
labels: [dette]
status: ready
blocked:
depends: []
pr:
evidence: none # commande en ligne, sans écran
created: 2026-12-09
---

# 20261209222830871 — Le ménage et la clôture se lancent par la commande ezk

**En clair.** Pour lister les branches et les worktrees à ranger, il faut aujourd'hui taper le
chemin complet d'un script : `bash ~/.claude/skills/ezk-archive/scripts/check.sh --inventory`. Aucune
commande `ezk` ne le fait. Le PO pilote par des commandes `ezk`, pas par des chemins de fichiers. La
proposition : deux commandes, `ezk archive inventory` et `ezk archive check`, qui lancent le même
script. Le script garde son travail ; il apprend seulement à viser un autre dépôt.

**Si tu arrives frais.** La commande `ezk` est le guichet de la méthode. Chacun de ses verbes est
déclaré dans `products/mega-city/ezk-manifest.yml` : un domaine, un verbe, le script lancé, une
phrase d'aide. Le manifeste branche déjà des scripts de skill, par exemple `ezk pr ship-in-pr`, qui
lance `skills/ezk-pr/scripts/ship-in-pr.sh`. Le **portier** d'`ezk-archive` est le script
`skills/ezk-archive/scripts/check.sh` : il contrôle la clôture d'une session (`--gate`) et liste ce
qu'on peut ranger (`--inventory`). Il est en lecture seule.

## Contexte / Problème

- Constaté le 2026-12-09, à la clôture d'une session. Le contrôle signale 15 branches déjà intégrées,
  à ranger. Pour les lister, l'agent donne au PO la commande
  `bash ~/.claude/skills/ezk-archive/scripts/check.sh --inventory`. Le PO : « normalement on devrait
  avoir une commande ezk pour ça, plutôt qu'un appel de script à la dur ».
- Vérifié le même jour : `ezk help` ne connaît aucun domaine `archive` ; `ezk help archive` répond
  « ni un domaine ni un skill ».
- Le skill `ezk-archive` cite son script par chemin, à quatre endroits de son `SKILL.md`. Un chemin
  dépend de l'endroit où le skill est installé, et casse en silence si le script bouge. Une commande
  `ezk` est listée dans `ezk help` et reste stable.

## Valeur

Le PO lance le ménage et la clôture comme le reste de la méthode, sans connaître l'emplacement d'un
script. La commande apparaît dans `ezk help`, donc on la trouve sans la connaître d'avance. C'est
l'objectif « La méthode tient debout ».

## Proposition

- **Deux entrées dans le manifeste.** `archive inventory` lance `check.sh --inventory`. `archive check`
  lance `check.sh --gate` et transmet ses options (`--shipped`, `--worked`). Les deux sont en lecture
  seule. Elles se déclarent `root: none` et `project: true` : elles partent du dossier où tu tapes
  la commande, et acceptent `--root <projet>` pour viser un autre dépôt.
- **Une ligne change dans le script.** Aujourd'hui, `check.sh` se place toujours à la racine du dépôt
  du dossier courant. Il doit d'abord regarder la variable `EZK_ROOT`, que le guichet lui passe quand
  on donne `--root`. Sans ce changement, `ezk --root <autre dépôt> archive inventory` listerait en
  silence le mauvais dépôt.
- **Le skill cite les commandes.** Dans le `SKILL.md` d'`ezk-archive`, les appels à `check.sh` que le
  PO peut avoir à taper deviennent `ezk archive inventory` et `ezk archive check`.
- **Hors périmètre.** Les autres scripts d'`ezk-archive` (`handoff.sh`, `archive-progress.sh`,
  `archive-commit.sh`) restent des gestes internes du skill. On ne les expose pas ici.
- **Fiche voisine.** La fiche
  [La commande ezk fait ce que ses skills promettent](20261201102628432_commande-ezk-tient-les-promesses-des-skills.md)
  vérifie que chaque verbe `ezk` cité par un skill existe. Celle-ci crée deux verbes qui manquaient :
  les deux se complètent, sans doublon.

## Critères d'acceptation

- [ ] `ezk archive inventory` rend la même sortie que `check.sh --inventory`, et le même code de sortie.
- [ ] `ezk archive check --shipped none --worked none` rend le même bloc que `check.sh --gate` avec les
  mêmes options.
- [ ] `ezk help` liste les deux commandes, chacune avec sa phrase d'aide. `ezk help archive` ne répond
  plus « ni un domaine ni un skill ».
- [ ] `ezk --root <autre dépôt> archive inventory`, lancé depuis vectorz, liste les branches de
  l'autre dépôt, pas celles de vectorz. Un test du portier le prouve.
- [ ] Le `SKILL.md` d'`ezk-archive` ne demande plus au PO de taper le chemin de `check.sh` : il cite
  `ezk archive inventory` et `ezk archive check`.
- [ ] Les tests existants du portier (`test-check-gate.sh`, `test-cleanup.sh`) passent toujours.

## Comment vérifier

```bash
ezk help | grep "archive"
ezk --dry-run archive inventory                                                         # montre le script lancé
ezk archive inventory; echo "EXIT=$?"
bash products/mega-city/skills/ezk-archive/scripts/check.sh --inventory; echo "EXIT=$?"   # même sortie
ezk archive check --shipped none --worked none
(cd /tmp && ezk --root "$OLDPWD" archive inventory)                                      # vise le dépôt donné, pas /tmp
grep -n "scripts/check.sh" products/mega-city/skills/ezk-archive/SKILL.md                 # plus de commande à taper par le PO
bash products/mega-city/skills/ezk-archive/scripts/test-check-gate.sh
bash products/mega-city/skills/ezk-archive/scripts/test-cleanup.sh
```

## Dépendances

Vérifiées dans le code le 2026-12-10. Toutes sont dans le monorepo, aucune n'est externe.

- **Le guichet transmet les options** — constaté le 2026-12-10. Le routeur `bin/ezk.ts` passe les
  arguments au script tels quels (en-tête de `ezk-manifest.yml`). `--shipped` et `--worked`
  arriveront donc à `check.sh` sans travail en plus.
- **Le nom « archive » est libre** — constaté le 2026-12-10. `ezk help <sujet>` cherche d'abord un
  domaine, puis un skill (`showHelp` dans `bin/ezk.ts`). Le skill s'appelle `ezk-archive`, pas
  `archive` : le nouveau domaine ne cache rien.
- **Le script marche depuis n'importe quel dossier** — constaté le 2026-12-10. `check.sh` trouve ses
  scripts voisins par son propre chemin, puis se place à la racine git du dossier courant. Une entrée
  `root: none` le lance depuis ton dossier : c'est le bon comportement.
- **`--root` n'arrive pas jusqu'au script** — constaté le 2026-12-10. C'est le seul trou trouvé. Le
  routeur traduit `--root` en variable `EZK_ROOT`, mais `check.sh` ne la lit pas. D'où la ligne à
  changer dans la Proposition et le critère dédié.

## Mesure de suivi

- À la prochaine clôture qui propose un ménage, l'agent donne `ezk archive inventory`, pas un chemin
  de script.

## Notes

- Demande du PO du 2026-12-09, après la clôture de la session « archive hors du schéma Process ».
- Priorité P2 posée par l'agent : à confirmer par le PO.
- La règle `agent-ops/verify-access-before-asking` demande de vérifier une commande de méthode dans
  `ezk help` avant de la donner au PO. Pour le ménage, il n'y avait rien à vérifier : la commande
  n'existait pas.
