---
id: "20261210172524744"
title: "L'archive sort du process de la méthode : ce n'est pas une étape de Scrum"
type: feature
priority: P2
product: mega-city
milestone: board
version:
labels: [theme:mission-control, annuaire]
status: ready
blocked:
depends: []
pr:
evidence: before-after
created: 2026-12-10
---

# 20261210172524744 — L'archive sort du process de la méthode

**En clair.** La méthode déclare encore l'archive dans son process, avec deux étapes : Portier et
Clôture. Mission control recopie ce qu'elle publie. La page de l'archive, dans l'Annuaire, la montre
donc comme une étape du process. Or l'archive n'est pas une étape de la méthode agile. Elle range une
session de LLM, et le compte rendu de fin de sprint clôt déjà l'incrément. La proposition : la méthode
ne déclare plus l'archive dans son process. L'écran suit sans changer de code. L'archive reste
listée dans l'Annuaire, comme les autres compétences.

**Si tu arrives frais.** La méthode ezk publie son process par `ezk process show --json`. La source
est `products/mega-city/method/etapes.yml` : une liste de compétences (skills), chacune avec ses
étapes. Le fichier `products/mega-city/method/ceremonies.yml` relie les cérémonies de Scrum aux
commandes qui les jouent. Mission control (`products/cop1`) lit ces données et n'invente rien
(ADR-086). L'**Annuaire** est son onglet qui liste toutes les compétences et tous les agents.

## Contexte / Problème

- Constat du 2026-12-09, à la revue de la fiche
  [Process : l'archive sort du schéma, elle reste un outil listé dans l'Annuaire](done/20261209202801520_archive-hors-du-schema-process.md).
  Le schéma du Process ne dessine plus l'archive. Mais deux pages de l'Annuaire la présentent encore
  comme une étape :
  - la compétence `/ezk-archive`, carte « Sa rangée du process » : « 1 · Portier », « 2 · Clôture » ;
  - l'agent `ezk-archive`, carte « Où il intervient dans le process » : « ezk-archive · 2 · Clôture ».
- **La cause est dans la méthode, pas dans l'écran.** Vérifié le 2026-12-10 :
  - `etapes.yml` déclare l'archive avec `outil: true` et ses deux étapes. `ezk process show --json` les
    publie. L'écran les affiche parce qu'on les lui donne.
  - `ceremonies.yml` dit que la cérémonie « sprint » est jouée aussi par `ezk-archive:run`. Sa propre
    note dit pourtant que la clôture de session est « hors scrum ».
- **Décision du PO, le 2026-12-10.** « On ne doit pas voir les outils dans la méthode. » L'archive est
  une option liée à la gestion des sessions de LLM. Le compte rendu de fin de sprint suffit à clore un
  sprint. Cette étape n'a pas d'équivalent dans Scrum.
- **La méthode classe déjà l'archive hors de la méthode.** Vérifié le 2026-12-10 : `ezk help --json`
  range chaque compétence dans un étage. L'archive est à l'étage `modules`, famille `hote-llm`.
  Backlog, sprint et rétro sont à l'étage `methode`. Seul `etapes.yml` contredit ce classement.
- **Piste écartée au grooming.** On a envisagé de garder les étapes sous un titre « Comment l'outil se
  déroule ». Le PO l'a refusée : un outil n'a pas sa place dans la méthode, même présenté à part.
- **La maquette ne tranche pas.** Relue le 2026-12-10. Ses pages d'exemple « compétence » et « agent »
  montrent `/ezk-sprint` et `ezk-reviewer`, deux objets du flux. Sa page Process dessine encore
  l'archive comme une 4e phase, « Se lever ». Elle date du 5 novembre, avant la décision du PO du
  17 novembre. La décision du PO l'emporte.

Ce qu'on lit aujourd'hui, puis ce qu'on veut :

```
Aujourd'hui                                   Demain
etapes.yml : backlog, sprint, rétro, archive  etapes.yml : backlog, sprint, rétro
Page /ezk-archive                             Page /ezk-archive
  Sa rangée du process                          Sa rangée du process
    1 · Portier                                   cette compétence n'a pas d'étape
    2 · Clôture                                   dans le process publié
```

## Valeur

La méthode dit une seule chose, et l'écran la répète. Le process ne contient que la boucle agile :
backlog, sprint, rétro. Le PO lit le process sans se demander si l'archive en fait partie. On corrige
la source : aucun écran n'aura plus à filtrer l'archive.

## Proposition

- **Retirer l'archive de `etapes.yml`.** Le bloc `ezk-archive` disparaît. `ezk process show --json`
  ne publie plus que les trois compétences du flux.
- **Retirer l'archive de la cérémonie « sprint ».** Dans `ceremonies.yml`, `ezk-archive:run` sort de
  `implemente_par`. La note garde une phrase : la clôture de session est un outil, hors de la méthode.
- **Aligner l'exemple du contrat et les tests qui le lisent.** `contracts/process-show/v1/example.json`
  n'a plus l'archive. Les tests qui l'attendaient sont retournés. Le format du contrat ne change pas.
- **Aucun code d'écran.** La page d'une compétence absente du process affiche déjà « cette compétence
  n'a pas d'étape dans le process publié ». La page d'un agent sans étape affiche déjà « aucune étape
  publiée ne le cite ». Ces deux cas sont déjà testés.
- **Hors périmètre, dans une fiche à part.** Sans l'archive, plus aucune compétence ne porte le
  drapeau `outil`. Le retirer touche la méthode, le contrat, le serveur et l'écran de cop1 : trop
  pour cette fiche. C'est la fiche
  [Le drapeau « outil » quitte le process, plus rien ne le porte](20261210165041844_drapeau-outil-quitte-le-process.md).
- **Ce qui ne bouge pas.** L'archive reste une compétence et un agent de la méthode. `ezk help --json`
  la liste toujours, donc l'Annuaire aussi. `/ezk-archive` se lance comme avant.

## Critères d'acceptation

- [ ] **Le process ne contient plus l'archive.** `ezk process show --json` publie trois compétences :
  `ezk-backlog`, `ezk-sprint`, `ezk-retro`. Aucune étape `ezk-archive`. Les tests de
  `process-show.test.ts` passent.
- [ ] **La cérémonie « sprint » ne cite plus l'archive.** `ceremonies.yml` n'a plus `ezk-archive:run`
  dans `implemente_par` du sprint. Le test « le sprint est implémenté par start, close, run, check »
  de `ezk-sprint-lifecycle-contract.test.ts` est retourné : il vérifie que l'archive n'y est plus.
- [ ] **L'exemple du contrat et ses lecteurs suivent.** `example.json` n'a plus l'archive. Les tests
  qui l'attendaient sont retournés : `ezkProcessShowSource.test.ts` côté serveur,
  `processLayout.test.ts` et la fixture de `ObjetView.test.tsx` côté écran. `pnpm gate` est verte.
- [ ] **Aucun code d'écran ne change.** Seuls des tests bougent sous `products/cop1`. Sur la page
  `/ezk-archive`, la carte « Sa rangée du process » dit « cette compétence n'a pas d'étape dans le
  process publié ». Sur l'agent `ezk-archive`, la carte dit « aucune étape publiée ne le cite ». Ni
  « Portier » ni « Clôture » n'apparaissent.
- [ ] **L'archive reste trouvable.** `ezk help --json` liste toujours la compétence et l'agent
  `ezk-archive`. L'Annuaire les montre.
- [ ] **Preuve avant/après.** Deux captures de la page `/ezk-archive` dans l'Annuaire : avant, « 1 ·
  Portier » et « 2 · Clôture » ; après, la phrase « pas d'étape dans le process publié ».

## Données affichées et leur source

| Donnée | Source | Statut |
|---|---|---|
| étapes d'une compétence ou d'un agent | `ezk process show --json` → `skills[].etapes[]` | publié |
| liste des compétences et agents de l'Annuaire | `ezk help --json` → `skills[]`, `agents[]` | publié |

## Comment vérifier

```bash
ezk --root . process show --json | jq '[.skills[].id]'
# → ["ezk-backlog", "ezk-sprint", "ezk-retro"]
ezk --root . help --json | jq '[.skills[].id, .agents[].id] | map(select(. == "ezk-archive")) | length'
# → 2
grep -n "ezk-archive" products/mega-city/method/etapes.yml products/mega-city/method/ceremonies.yml
# → plus aucune référence jouée (une mention dans une note est permise)
git diff --stat main -- products/cop1 | grep -v "\.test\."
# → aucun fichier d'écran ou de serveur hors tests
pnpm gate
```

Puis lancer mission control (`pnpm cop1:dev`), ouvrir L'annuaire, puis la compétence `/ezk-archive`
et l'agent `ezk-archive`. Aucune des deux pages ne montre Portier ni Clôture.

## Mesure de suivi

- Le PO ne relève plus l'archive comme « étape du process », ni sur le schéma, ni dans l'Annuaire.

## Notes

- Origine : point de revue non bloquant de la fiche du sprint 109.
- Décisions du PO : l'archive est un outil, hors du flux (2026-11-17) ; elle sort du schéma
  (2026-12-09) ; elle sort de la méthode, et un outil n'a pas sa place dans le process (2026-12-10).
- Réécrite au grooming du 2026-12-10. La première version corrigeait l'écran seul. Elle filtrait
  dans l'écran une donnée que la méthode publiait à tort.
- Taille : 6 critères, deux surfaces touchées : la méthode, et les tests de cop1. Aucun code d'écran
  ni de serveur ne change.
- Priorité P2 posée par l'agent : défaut visible mais sans blocage. confirmée par le PO le 2026-12-12 (décision relayée par la session de sprint 5c45cc, qui a passé le relais).
