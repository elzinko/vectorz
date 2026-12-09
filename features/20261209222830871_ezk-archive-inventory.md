---
id: "20261209222830871"
title: "ezk archive inventory et ezk archive check : le ménage et la clôture se lancent par la commande ezk"
type: feature
priority: P2
product: mega-city
milestone: qualite
version:
labels: [dette]
status: idea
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
script. Rien ne change dans ce qu'il fait.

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
  seule. Le script ne change pas.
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
- [ ] Le `SKILL.md` d'`ezk-archive` ne demande plus au PO de taper le chemin de `check.sh` : il cite
  `ezk archive inventory` et `ezk archive check`.
- [ ] Les tests existants du portier (`test-check-gate.sh`, `test-cleanup.sh`) passent sans
  modification.

## Comment vérifier

```bash
ezk help | grep "archive"
ezk archive inventory; echo "EXIT=$?"
bash products/mega-city/skills/ezk-archive/scripts/check.sh --inventory; echo "EXIT=$?"   # même sortie
ezk archive check --shipped none --worked none
grep -n "scripts/check.sh" products/mega-city/skills/ezk-archive/SKILL.md                 # plus de commande à taper par le PO
bash products/mega-city/skills/ezk-archive/scripts/test-check-gate.sh
bash products/mega-city/skills/ezk-archive/scripts/test-cleanup.sh
```

## Mesure de suivi

- À la prochaine clôture qui propose un ménage, l'agent donne `ezk archive inventory`, pas un chemin
  de script.

## Notes

- Demande du PO du 2026-12-09, après la clôture de la session « archive hors du schéma Process ».
- Priorité P2 posée par l'agent : à confirmer par le PO.
- La règle `agent-ops/verify-access-before-asking` demande de vérifier une commande de méthode dans
  `ezk help` avant de la donner au PO. Pour le ménage, il n'y avait rien à vérifier : la commande
  n'existait pas.
