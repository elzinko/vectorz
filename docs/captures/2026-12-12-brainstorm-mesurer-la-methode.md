---
type: brainstorm
date: 2026-12-12
theme: "Mesurer les promesses de la méthode sans que le PO soit l'arbitre : quelle forme ?"
scope: "Suite de l'exploration du contrat d'améliorabilité du même jour. Le PO refuse d'être l'arbitre et veut un outil façon monitoring, composable, extensible. Brainstorm puis passe d'architecture ; un essai de sonde sur les vraies traces du dépôt, en lecture seule. Rien n'est construit."
participants: [produit, architecture]
---

# Brainstorm — mesurer les promesses de la méthode (2026-12-12)

**En clair :** oui, c'est du monitoring, mais sur les traces du travail des agents, pas sur des
serveurs. La forme qui ressort : des sondes qui comptent, des métriques qui disent quoi compter, et des
promesses attachées aux décisions de rétro. Un essai sur les vraies traces montre que c'est faisable et
rapide, et qu'une sonde naïve ment : d'où l'obligation d'un cas rouge. La proposition détaillée est
l'[ADR-091](../adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md). Le même jour, le mot « objectif »
est devenu « promesse » : mission control nomme déjà « Objectifs » les milestones.

## 1 · Le cadre

- **Le besoin du PO.** Ne plus arbitrer. Chaque amélioration liée à une métrique, lancée par un outil
  de la méthode, contrôlée dans le cycle. Le PO n'arbitre que le non-mesurable.
- **Sa question de forme.** Des règles qui déclarent leurs outils ? Des règles de monitoring sur des
  métriques ajoutées ? Des métriques de la méthode, ou sur mesure ?
- **Ce qui change par rapport à la note du matin.** La
  [version 1 de l'exploration](2026-12-12-exploration-contrat-ameliorabilite.md) faisait du PO
  l'arbitre. Elle est écartée.

## 2 · Ce qu'on a regardé

1. **La règle outillée.** La règle porte sa commande de mesure. Simple, mais ne couvre que les règles,
   et rien ne se réutilise.
2. **Une couche de monitoring à part**, façon Prometheus. Propre et composable, mais l'alerte ne sait
   plus quelle décision elle vérifie.
3. **Sondes, métriques, promesses sur les décisions.** La composition de 2, le lien de 1. Retenue.
4. **Les mesures comme des tests de la méthode**, joués à chaque clôture. Bien pour un contrôle
   ponctuel, mal pour une fenêtre de 5 sprints. On en garde une idée : une sonde se prouve par un cas
   rouge, comme un test.
5. **Un outil externe**, OpenTelemetry et Grafana. Trop lourd pour une trentaine de mesures, et les
   symptômes ne sont pas dans des compteurs. Gardé comme future sonde.
6. **L'agent écrit la sonde.** Au moment où la rétro propose une mesure, l'agent écrit la métrique et
   ses cas d'essai. Le coût d'une jauge neuve tombe presque à zéro. C'est ce qui rend « tout
   mesurable » réaliste. Retenue, avec un garde-fou.
7. **La règle à péremption.** Une règle non mesurable expire après N sprints, sauf si le PO la
   renouvelle. Le PO n'agit que pour garder. Mise de côté, mais à rouvrir si la part « jugé par le
   PO » reste haute.

**En quoi c'est « du monitoring en mode LLM ».** Trois différences avec un monitoring classique :

- les journaux surveillés sont les traces des agents : commandes lancées, commits, journal de
  supervision ;
- les sondes sont écrites par des agents, au moment de la promesse ;
- certaines mesures demandent un jugement. Un agent peut juger, mais son verdict est étiqueté et cite
  ses preuves.

Le lecteur des alertes est aussi un agent : la rétro suivante part des verdicts.

## 3 · L'hypothèse la plus risquée, et son essai

**L'hypothèse.** La plupart des symptômes laissent une trace qu'une sonde peut lire.

**L'essai.** Une sonde d'essai de 40 lignes a relu les transcripts des agents. Elle a cherché les
`git add … | tail` sans `pipefail`, que vise la règle « le tuyau garde le code de sortie » du
1er novembre.

| Mois | `git add` lancés | Avec tuyau, sans `pipefail` |
|---|---|---|
| juillet | 97 | 0 |
| août | 493 | 0 |
| septembre | 252 | 0 |
| octobre | 1 017 | 5 |
| novembre | 731 | 4 |
| décembre, au 12 | 131 | 2 |

Ce qu'on en tire :

- **C'est rapide.** 2,1 Go de transcripts, 1 150 sessions, relus en 2,5 secondes.
- **Une sonde naïve ment.** Chercher le motif dans le texte des sessions le trouve dans 443 sessions.
  La sonde qui ne lit que les commandes lancées en trouve 11. Le texte de la règle, injecté dans chaque
  session, gonflait le compte. D'où le cas rouge et le cas vert obligatoires.
- **La règle tient presque.** Après le 1er novembre, 4 commandes à risque en six semaines, sur environ
  860 `git add`. Deux datent d'aujourd'hui. Une promesse « 0 » serait ratée. La rétro proposerait alors
  d'outiller la règle, par exemple un garde-fou qui refuse le tuyau. C'est exactement la boucle voulue.

Deux autres essais, sur git et les fichiers :

- trois commits « format the sprint N report json » existent, pour les sprints 107, 108 et 109 ;
- le dossier `features/reviews/features/` existe toujours.

Les deux corrections ne sont pas encore livrées. Ce ne sont donc pas des promesses ratées. Cela montre
que chaque promesse a besoin d'un point de départ : la décision pour une règle, la livraison pour une
fiche.

**Verdict de l'essai.** L'hypothèse tient. À mon estimation, 7 des 9 promesses actuelles se mesurent
par une sonde. Une demande un juge agent : « une gate rouge due à la charge d'un autre run ». Une
demande une trace qui n'existe pas encore : « une instance de mission control restée ouverte à la fin
d'un run ».

## 4 · Les autres hypothèses à surveiller

- **Les agents écriront des sondes honnêtes.** Garde-fous : le cas rouge, la revue adverse, plus tard
  l'empreinte gelée de la sonde.
- **Le PO agira sur les alertes.** Risque faible : la cloche existe déjà et il la lit.
- **Un « 0 sur 5 sprints » veut dire quelque chose.** Avec peu de sprints, le verdict dit si la promesse
  tient, pas si la règle en est la cause. On l'écrit tel quel.
- **Les transcripts restent disponibles.** Ils vivent sur le poste du PO, ici depuis le 17 juillet. Le
  journal du mesureur garde les nombres à chaque clôture, au cas où ils seraient purgés.

## 5 · Mis de côté

- La pile de monitoring externe, gardée comme future sonde `otel`.
- La causalité et toute forme d'A/B.
- Le retrait automatique d'une règle ratée : c'est toujours la rétro qui propose.
- Les garde-fous anti-triche complets de la fiche des surfaces gelées, tant qu'aucune triche n'est
  constatée.
- Les métriques de jetons, qui attendent la fiche de l'adaptateur de coût.

## 6 · La suite

- Le PO tranche les arbitrages de l'[ADR-091](../adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md).
- Ensuite, la fiche 0165 est réécrite sur la découpe de l'ADR : trois fiches liées par une milestone,
  la première tenant dans un sprint.
- La sonde d'essai n'est pas gardée. La tranche 2 de l'ADR l'écrira proprement, avec ses cas d'essai.
