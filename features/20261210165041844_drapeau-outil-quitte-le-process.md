---
id: "20261210165041844"
title: "Le drapeau « outil » quitte le process : plus rien ne le porte"
type: refactor
priority: P3
product: mega-city
milestone: board
version:
labels: [theme:mission-control, dette]
status: idea
blocked:
depends: ["20261210172524744"]
pr:
evidence: none # aucun écran ne change : on retire un champ que plus rien n'utilise
created: 2026-12-10
---

# 20261210165041844 — Le drapeau « outil » quitte le process

**En clair.** Le process de la méthode porte un drapeau `outil`. Il a été ajouté le 17 novembre pour
une seule compétence : l'archive. Une fiche voisine retire l'archive du process. Après elle, plus
aucune compétence ne porte ce drapeau. Pourtant la méthode le valide encore, le contrat l'exige, et
l'écran le filtre. C'est du code qui ne sert plus. La proposition : retirer le drapeau partout.

**Si tu arrives frais.** La méthode publie son process par `ezk process show --json`. Le format de
cette sortie est un **contrat** versionné : `products/mega-city/contracts/process-show/v1/`.
Mission control (`products/cop1`) le lit en deux temps : le serveur (`packages/app`) le relaie, puis
l'écran (`packages/web`) le dessine.

## Contexte / Problème

- Le drapeau est né avec la fiche
  [L'écran Process se lit de gauche à droite, avec ses boucles](done/20261117223348250_ecran-process-en-ligne-avec-ses-boucles.md),
  pour marquer l'archive comme hors du flux.
- La fiche
  [L'archive sort du process de la méthode](20261210172524744_l-archive-sort-du-process-de-la-methode.md)
  retire l'archive du process. Elle laisse le drapeau en place, pour rester petite.
- Relevé du 2026-12-10, ce qui lit encore le drapeau :
  - la méthode : `src/core/process-show.ts` le valide, et refuse un lien ou une boucle qui touche un
    outil ;
  - le contrat : `v1/schema.json` l'exige (`required`) ; `v1/example.json` et le `README.md` le
    décrivent ;
  - le serveur de cop1 : `ezkProcessShowSource.ts` le relaie ; `verifier/temoin.ts` le pose à `false` ;
  - l'écran de cop1 : `processShow.ts` le type ; `processLayout.ts` filtre les compétences « outil ».
- Le drapeau fait doublon. `ezk help --json` classe déjà chaque compétence par étage : `methode`,
  `modules` ou `librairie`. Un module comme l'archive se reconnaît là, pas dans le process.
- Après la fiche voisine, tout cela ne traite plus aucun cas réel. La règle du projet interdit le
  code mort (`clean-code/no-dead-code`).

## Valeur

Le process redevient simple : des compétences, leurs étapes, leurs liens. Plus de cas spécial à
lire, à tester et à maintenir. Le prochain lecteur ne se demande plus à quoi sert ce drapeau.

## Proposition

- **Méthode.** `process-show.ts` ne lit plus `outil` : ni validation, ni refus des liens vers un
  outil. Les tests de ces cas sont retirés.
- **Contrat.** Le champ quitte le schéma, l'exemple et le README.
- **Serveur et écran de cop1.** Le champ quitte les types, la lecture et le filtre de la mise en page.
  Les tests qui le posent sont mis à jour.
- **Question à trancher au grooming : faut-il une version 2 du contrat ?** Le schéma v1 exige le
  champ. Le retirer casse un lecteur strict. Deux voies :
  - garder `v1`, en rendant d'abord le champ facultatif, puis en le retirant. Le lecteur de cop1
    tolère déjà son absence ;
  - ouvrir `v2` sans le champ.
  Le seul lecteur connu est mission control, dans ce dépôt.
- **Taille.** La fiche touche trois surfaces : la méthode avec son contrat, le serveur et l'écran.
  Elle reste entière : chaque changement est une suppression, sans comportement nouveau, et le
  contrat doit changer en même temps que ses lecteurs.

## Critères d'acceptation

- [ ] **La méthode ne connaît plus le drapeau.** `git grep -w outil products/mega-city/src/core/process-show.ts`
  ne trouve rien. Les tests de `process-show.test.ts` passent.
- [ ] **Le contrat ne le décrit plus.** `schema.json`, `example.json` et le `README.md` de
  `process-show` ne mentionnent plus `outil`, selon la voie de version tranchée au grooming.
- [ ] **Mission control ne le lit plus.** Le champ quitte `ezkProcessShowSource.ts`, `temoin.ts`,
  `processShow.ts` et `processLayout.ts`, ainsi que leurs tests.
- [ ] **Rien ne change à l'écran.** Les tests de `ProcessMap` et de l'Annuaire passent sans changer
  leurs attentes. `pnpm gate` est verte.

## Comment vérifier

```bash
git grep -n -w "outil" -- products/mega-city/src/core/process-show.ts products/mega-city/contracts/process-show \
  products/cop1/packages/app/src/features/board products/cop1/packages/web/src/board/process*
# → rien
ezk --root . process show --json | jq '[.skills[] | has("outil")] | any'
# → false
pnpm gate
```

## Mesure de suivi

- Aucune.

## Notes

- Coupée de la fiche voisine au grooming du 2026-12-10 : la retirer avec l'archive dépassait le
  seuil de taille d'une fiche (règle `token-economy/fiche-tient-dans-un-sprint`).
- Priorité P3 posée par l'agent : dette sans effet visible. confirmée par le PO le 2026-12-12 (décision relayée par la session de sprint 5c45cc, qui a passé le relais).
