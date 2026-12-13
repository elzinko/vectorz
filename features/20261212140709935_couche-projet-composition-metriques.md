---
id: "20261212140709935"
title: "Un projet déclare ses métriques, et une métrique en compose d'autres"
type: feature
priority: P2
product: mega-city
milestone: promesses-mesurees
labels: [mesure]
status: idea
blocked:
depends: ["20261212140709207"]
pr:
evidence: none # commande de la méthode, aucun écran
created: 2026-12-12
split_from: "0165"
---

# 20261212140709935 — Un projet déclare ses métriques, et une métrique en compose d'autres

**En clair.** Les fiches d'avant ne laissent déclarer des métriques qu'à la méthode, et chacune compte
seule. Un projet ne peut pas ajouter les siennes, et aucune métrique n'en combine d'autres. Cette idée
ouvre les deux, range au catalogue les mesures de l'ancien mesureur, et suit la part des promesses que
le PO doit encore juger lui-même.

**Si tu arrives frais.** Le **catalogue** de la méthode vit dans `products/mega-city/metrics/`. La
**couche projet** est le dossier `.vectorz/` d'un projet : il y ajoute déjà ses règles, à côté de
celles de la méthode. Sonde, métrique et promesse sont définies par
l'[ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md). Plus bas, un chemin qui
commence par `src/` part de `products/mega-city/`.

## Contexte / Problème

- **Deux couches sont décidées, une seule se construit.** L'ADR-091 (point 2) veut deux couches, un
  seul format : un projet ajoute des métriques, il ne redéfinit pas celles de la méthode. La fiche
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md)
  ne construit que le catalogue.
- **Un projet a déjà des règles à mesurer chez lui.** La fiche
  [Les mesures des règles deviennent des promesses](20261212140710153_mesures-des-regles-en-promesses.md)
  relève trois règles nées dans le projet samplerz. Les mesurer dans samplerz attend cette fiche.
- **La composition est promise, pas construite.** L'ADR-091 (point 1) permet à une métrique de
  composer d'autres métriques par somme ou par ratio. Aucune fiche ne le fait.
- **L'ancien mesureur vit à part.** La fiche livrée
  [Mesureur d'outcomes métier + script d'append — l'évaluateur d'abord (contrat d'améliorabilité, MVP A)](done/0044-mesureur-outcomes-script-append-mvp-a.md)
  a posé `tools/outcomes/`. Il calcule trois mesures : le temps de cycle d'une fiche, la PR sans
  retouche et la reprise après fusion. Son registre, `.improvement/outcomes.jsonl`, est gitignoré :
  il n'existe sur aucun checkout du poste du PO. L'ADR-091 (point 7) veut « ses deux métriques » au
  catalogue, et son registre remplacé par le journal committé `docs/mesures/`. L'ADR oublie la
  troisième.
- **Le PO veut ne juger que le non-mesurable.** Rien ne montre aujourd'hui si la part qu'il juge
  baisse.
- **Deux sondes du tableau de l'ADR attendent une promesse.** `supervision` et `comptes-rendus` sont
  sorties de la fiche
  [Les sondes du travail de sprint, et la conversion des promesses restantes](20261212140709747_sondes-du-travail-de-sprint.md) :
  aucune des promesses converties n'en avait besoin.

## Valeur

- Un projet mesure ses propres promesses, avec le même outil et le même format que la méthode.
- Une métrique se construit à partir d'autres, sans nouvelle sonde.
- Un seul mesureur reste, et ses mesures sont committées.
- Le PO voit, en un chiffre, si la méthode le décharge.

## Proposition

Provisoire : la fiche est une idée, à groomer.

**1. La couche projet.** `.vectorz/metrics/<id>.yml`, avec ses cas sous `.vectorz/metrics/cases/<id>/`,
au format du catalogue. Le mesureur lit les deux couches. Une métrique du projet qui reprend l'id d'une
métrique du catalogue est une erreur, qui nomme les deux fichiers. Deux fichiers du projet au même id
aussi. Le précédent est la couche des règles : `src/core/project-rules.ts` refuse déjà une règle
déclarée deux fois, et `ezk rules check` le dit. Une différence demeure : une règle locale peut
reprendre l'id d'une règle globale pour la durcir. Une métrique, jamais : l'ADR-091 (point 2) interdit
de redéfinir une métrique de la méthode. Le relevé marque `couche: projet` dans `metriques[].couche`,
là où la fiche des promesses écrit `methode`. Mission control doit aussi pouvoir ouvrir ces fichiers :
la lecture gardée de la fiche
[Mission control montre les promesses et les métriques en place](done/20261212140709423_mission-control-page-mesures.md)
ne s'ouvre qu'à `products/mega-city/metrics/`. Cette fiche l'ouvre à `.vectorz/metrics/` ; sans cela,
la ligne d'une métrique de projet mène à un refus.

**2. La composition.** Une métrique composée n'a pas de sonde. Elle déclare ses composantes :

```yaml
id: part-des-promesses-jugees-par-le-po
en_clair: La part des promesses que le PO juge lui-même.
compose:
  ratio: [promesses-au-juge-po, promesses]
```

`somme: [a, b, …]` additionne. `ratio: [numérateur, dénominateur]` divise. Les composantes se mesurent
sur la même fenêtre. Un dénominateur nul, ou une composante « sans donnée », rend « sans donnée ».

**3. Les métriques de l'ancien mesureur.** `temps-de-cycle` et `pr-sans-retouche` entrent au
catalogue. La reprise après fusion entre aussi, ou part sur une décision écrite : à trancher au groom.
Ensuite, `tools/outcomes/`, le script `outcomes:measure` et l'entrée `.improvement/` du `.gitignore`
disparaissent. Ce retrait touche aussi deux endroits qui citent `tools/outcomes/` :

- l'entrée `tools/outcomes/sources.ts` de la liste figée du test
  `src/__tests__/fiche-read-via-loader-contract.test.ts`. Une fois le dossier retiré, le test échoue
  tant qu'elle reste ;
- les commentaires de `src/sprint-metrics/`, qui recopient des fonctions de `tools/outcomes/`. Une copie
  de `prSansRetouche` y vit déjà, dans `src/sprint-metrics/domain/kpi.ts`.

**4. La part des promesses jugées par le PO.** Une sonde `captures` compte les promesses des captures
de rétro, avec `parseRetroCapture`, de `src/core/retro-capture.ts`. Deux métriques simples, toutes les
promesses et celles au juge `po`, nourrissent le ratio du point 2. Ce chiffre doit baisser.

**5. Les sondes `supervision` et `comptes-rendus`.** Elles arrivent avec la première promesse qui en a
besoin. Exemples de l'ADR-091 : escalades par sprint, blocages par sprint.

## Critères d'acceptation

Provisoires, à confirmer au groom.

- [ ] **Un projet ajoute ses métriques.** Une métrique de `.vectorz/metrics/` se mesure comme une
  métrique du catalogue, avec ses deux cas. Un id déjà pris, au catalogue ou dans le projet, est refusé
  avec les deux fichiers nommés. Le relevé marque sa couche.
- [ ] **Une métrique compose par somme ou par ratio.** Une métrique composée n'a pas de sonde. Sa valeur
  vient de ses composantes, sur la même fenêtre. Un dénominateur nul ou une composante sans donnée rend
  « sans donnée ».
- [ ] **L'ancien mesureur rejoint le catalogue.** `temps-de-cycle` et `pr-sans-retouche` sont au
  catalogue. La reprise après fusion y est aussi, ou la fiche écrit pourquoi elle part.
  `tools/outcomes/` et le script `outcomes:measure` sont retirés, et le test de la liste figée passe.
- [ ] **La part jugée par le PO se lit.** La métrique `part-des-promesses-jugees-par-le-po` est au
  catalogue. Sur vectorz, elle rend la part des promesses au juge `po` parmi toutes les promesses des
  captures.
- [ ] **Les sondes de sprint arrivent avec leur promesse.** `supervision` et `comptes-rendus` sont
  construites avec une métrique qu'une promesse décidée utilise, jamais seules.

## Comment vérifier

Provisoire.

```bash
# Une métrique de projet, et le refus d'un id déjà pris
ezk --root . mesure check; echo "EXIT=$?"
# La part des promesses jugées par le PO, sur tout l'historique
ezk --root . mesure run part-des-promesses-jugees-par-le-po --json; echo "EXIT=$?"
# L'ancien mesureur a disparu, et la liste figée du test ne le cite plus
test ! -d tools/outcomes; echo "EXIT=$?"
pnpm --dir products/mega-city test -- fiche-read-via-loader-contract; echo "EXIT=$?"
```

## Glossaire

- `catalogue` — les métriques que la méthode livre à tous les projets.
- `couche projet` — le dossier `.vectorz/` d'un projet, où il ajoute ses règles et ses métriques.
- `métrique composée` — une métrique sans sonde, calculée à partir d'autres métriques.
- `temps de cycle` — le temps entre la création d'une fiche et la fusion de son travail.
- `PR sans retouche` — une PR fusionnée sans changement de fond après le dernier commit de l'agent.
- `reprise après fusion` — un correctif qui touche les mêmes fichiers ou la même fiche dans les 3 jours
  après une fusion. Il fait compter la fusion d'origine comme un problème revenu.

## Notes / décisions

- **À trancher : le temps de cycle ne se compose pas.** C'est une durée par fiche. Sur une fenêtre, il
  faut une médiane ou une moyenne, au-delà de la somme et du ratio. L'ADR-091 range ce point « à
  revisiter ». Un cas rouge qui « compte au moins 1 » ne prouve pas non plus une durée. Deux voies : une
  sonde qui rend directement la médiane, avec des cas à valeur attendue ; ou un troisième mode de
  composition.
- **À trancher : la PR sans retouche demande GitHub.** `prSansRetouche`, dans `tools/outcomes/metrics.ts`,
  juge les commits d'une PR, que `tools/outcomes/sources.ts` lit par `gh`. vectorz déclare
  `github: false` dans `.vectorz/config.yml`. Sur vectorz, la métrique rendrait « sans donnée ». Une
  variante locale reste à définir, par exemple une story livrée sans correction après sa revue.
- **À trancher : la reprise après fusion.** `reprisePostMerge`, dans `tools/outcomes/metrics.ts`, compare
  des PR fusionnées, lues elles aussi par `gh`. Sur vectorz, elle rendrait « sans donnée ». Une
  variante locale lirait les commits de la branche principale : l'id de fiche du sujet, et les fichiers
  touchés. Sinon, elle part, et la fiche le dit.
- **À vérifier au groom : la taille.** La fiche tient dans les bornes : 5 critères, une surface, la
  commande. Mais elle porte trois chantiers : la couche projet, la composition, et le transfert de
  l'ancien mesureur. Le groom dit s'il faut les séparer.
- **À trancher : la preuve d'une métrique composée.** La fiche des métriques refuse une métrique sans
  ses deux cas. Une métrique composée se prouve-t-elle par les cas de ses composantes, ou par ses
  propres cas ?
- **Piste : une trace pour les instances oubliées.** La fiche des sondes de sprint laisse une promesse
  au PO : « 0 instance de mission control de preuve encore ouverte à la fin d'un run ». Si la clôture
  notait dans son compte rendu les instances encore ouvertes, une sonde `comptes-rendus` la mesurerait.
- **Piste : une horloge `runs`.** Le journal de supervision garde 94 runs, avec leur méthode, dans ses
  événements `run.started`. Le compte est partiel : une session qui ne se déclare pas n'y figure pas.
  Une horloge `runs` rendrait aux promesses leur phrase d'origine, « sur les 5 prochains runs ».
- **Le juge agent attend l'adaptateur de supervision.** La fiche
  [Le juge agent rend un verdict cité et vérifié](20261212140710047_juge-agent-verdict-cite.md) cite des
  événements de supervision. L'adaptateur viendra avec la sonde `supervision` de cette fiche.
- **Précédent des couches.** `src/core/recipe-discovery.ts` range déjà les recettes du projet à côté de
  celles du catalogue.
- **Reçu de la revue de la sonde `git` (2026-12-12).** Les deux revues de la fiche
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md)
  ont laissé cinq remarques mineures. Cette fiche ouvre la couche du projet, qui les rend utiles.
  - Le chemin d'un fichier de cas n'est pas confiné au dossier du catalogue. Une métrique de projet
    pourrait lire hors de son dossier.
  - La regex `sujet` vient d'un fichier déclaré. Une regex mal écrite peut tourner très longtemps (ReDoS).
  - Un dossier racine absent sort « git introuvable sur ce poste », au lieu de « pas un dépôt git ».
    `execFileSync` lève `ENOENT` dans les deux cas (`src/io/mesure-git.ts`, `GitIntrouvable`).
  - `lireCommits` lit tout l'historique à chaque mesure, sans `--since` : 1,6 s pour 2 129 commits.
  - Les commits se lisent sur tout HEAD, l'arbre sur la seule ligne principale. Un commit d'une
    branche de côté, daté dans la fenêtre mais fusionné après, compte quand même. C'est voulu et sans
    effet sur les deux métriques actuelles ; une métrique de projet pourrait en souffrir.
- **Reçu de la revue du verdict (2026-12-12).** La revue de la fiche
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md)
  laisse deux constats P2, non bloquants :
  - Une date de commit vide donne `NaN`, et le commit est gardé sans le dire, jugé au seul jour
    (`src/io/mesure-git.ts`, `src/core/mesure.ts`, `dansInstants`). `%cI` la remplit toujours ; l'échec
    reste muet.
  - Le relevé affiche `fenetre.depuis` au jour du relevé précédent, alors que la sonde compte depuis
    son instant exact, plus 1 ms (`src/core/mesure-releve.ts`). L'affichage annonce plus que le compte.
