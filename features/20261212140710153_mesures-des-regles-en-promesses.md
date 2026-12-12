---
id: "20261212140710153"
title: "Les mesures des règles deviennent des promesses"
type: feature
priority: P3
product: mega-city
milestone: promesses-mesurees
labels: [mesure]
status: idea
blocked:
depends: ["20261212140709207", "20261212140709636", "20261212140709747"]
pr:
evidence: none # promesses dans une capture et amendement d'ADR, aucun écran
created: 2026-12-12
split_from: "0165"
---

# 20261212140710153 — Les mesures des règles deviennent des promesses

**En clair.** Trente règles écrivent une mesure qui dirait si elles marchent, mais personne ne la
vérifie. Cette fiche en convertit vingt-sept en promesses, que le mesureur calcule : tu ne juges que
celles que rien ne mesure. Elle met aussi à jour l'ancienne décision sur ce sujet, que la nouvelle
remplace en partie.

**Si tu arrives frais.** Une règle est un fichier markdown de la loi de la méthode. Beaucoup finissent
par une phrase « Mesure (removability) » : le chiffre qui dirait, plus tard, si la règle peut être
retirée. Une promesse est la forme que le mesureur sait calculer. L'ancienne décision est l'ADR-030,
la nouvelle l'ADR-091. Les mots nouveaux sont définis dans le glossaire, en bas.

## Contexte / Problème

- **L'origine.** L'[exploration du 2026-12-12](../docs/captures/2026-12-12-exploration-contrat-ameliorabilite.md)
  a remis ces mesures à plus tard : « Les 24 règles à mesure en prose viendront plus tard, par une fiche
  à part. » Cette fiche est celle-là.
- **Le compte du 2026-12-12.** 30 règles portent une phrase de mesure : 32 phrases en tout, car la
  règle de lisibilité en porte 3. 24 règles la titrent « Mesure (removability) » ou « Measure
  (removability) » : 21 au catalogue de la méthode (`products/mega-city/rules/`), 3 dans les règles du
  projet (`.vectorz/rules/`). 4 l'écrivent « Mesure (retirabilité) ». 2 l'ajoutent au fil d'une puce,
  « Mesure : ». L'[ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md) en
  annonçait 24 : il ne comptait que le titre exact. L'inventaire complet est en annexe.
- **Aucune n'est vérifiée.** Aucun code de la méthode ne lit ces phrases. Seul mission control les
  découpe, pour les afficher (`products/cop1/packages/web/src/board/ruleSections.ts`). Les captures de
  rétro portent 219 actions ; 9 seulement ont un champ `mesure:`.
- **Trois sont déjà prises en charge.** Les règles `development/ouvrir-le-sprint-avant-de-construire`,
  `un-seul-run-construit-a-la-fois` et `arreter-instance-de-preuve` ont leur mesure dans la
  [rétro du 2026-12-01](../docs/captures/2026-12-01-retro-run-donnees-justes.md), actions 2, 3 et 4.
  La fiche
  [Les sondes du travail de sprint, et la conversion des promesses restantes](20261212140709747_sondes-du-travail-de-sprint.md)
  les convertit. Restent ici 27 règles et 29 phrases.
- **L'ADR-030 décrit encore le circuit retiré.** L'[ADR-030](../docs/adr/ADR-030-contrat-ameliorabilite.md)
  est au statut « proposé ». Il prévoit un type de fiche `amelioration`, un kit émetteur et un dossier
  `.improvement/`. Le registre des ADR (`docs/adr/README.md`) le dit encore « 27 arbitrages PO en
  attente ». Or l'ADR-091, accepté le 2026-12-12, retire ce circuit (point 7) et tranche la preuve de
  l'accord du PO (arbitrage 5).

## Valeur

- **Pour le PO.** Une règle devient retirable sur preuve. La rétro voit quelles règles tiennent leur
  promesse et lesquelles la ratent. Elle propose de retirer, d'ajuster ou d'outiller. Le PO ne juge que
  ce que rien ne mesure, et il voit combien il en reste.
- **Pour la méthode.** La loi cesse de grossir sans contrôle. Un seul document de décision dit comment
  la méthode mesure ses améliorations.

## Proposition

```
  la règle, inchangée (sa phrase de mesure reste dans son texte)
     │
     ▼
  la capture de reprise : une action par promesse
     │   mesure:    la phrase de la règle, recopiée telle quelle
     │   promesse:  métrique, seuil, fenêtre, départ, juge, règle visée
     ▼
  la décision du PO (ezk retro decide) ──► ouvre la fenêtre
     │
     ▼
  le mesureur, à chaque clôture ──► le verdict
```

1. **Une capture de reprise.** Un seul fichier, au format des captures de rétro :
   `docs/captures/<date>-retro-reprise-des-mesures-de-regles.md`. Une action par promesse. Son champ
   `mesure:` recopie la phrase de la règle, telle quelle. Son champ `promesse:` porte la forme que le
   mesureur calcule. Elle nomme sa règle par son id, dans la clé `regle:` de la promesse, que pose la
   fiche
   [Les pages Rétro et Règle montrent le verdict à côté de la mesure](20261212140709528_verdict-a-cote-de-la-mesure.md).
   Une phrase qui promet deux choses donne deux actions. Exemple : « 0 commit partiel et 0 gate lue
   verte à tort ».
2. **Les fenêtres.** « Sur les 5 prochains runs » devient « sur les 5 prochaines clôtures » : aucune
   trace ne compte les runs autonomes. L'action le dit dans sa proposition.
3. **Le départ est la décision du PO sur l'action de reprise.** Ce n'est pas la date d'origine de la
   règle. L'horloge des clôtures lit les comptes rendus de sprint en JSON. Ils n'existent que depuis le
   2026-11-28 : 17 au 2026-12-12. Une fenêtre ouverte en juillet n'atteindrait sa cinquième clôture
   que fin novembre : elle mesurerait quatre mois, pas cinq sprints.
4. **Le juge.** `sonde` quand une sonde livrée lit la trace : celles des fiches
   [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md),
   [La sonde transcripts compte les commandes vraiment lancées par les agents](20261212140709636_sonde-transcripts.md)
   et celle des sondes de sprint. `agent` quand la mesure demande un jugement, si la fiche
   [Le juge agent rend un verdict cité et vérifié](20261212140710047_juge-agent-verdict-cite.md) est
   livrée. Sinon `po`, avec sa raison écrite. Cette fiche n'écrit aucune sonde. Une mesure qu'aucune
   sonde livrée ne lit passe au PO, raison écrite ; la sonde qui manque devient une fiche idée. Chaque
   métrique nouvelle arrive avec ses deux cas, rouge et vert, et passe en revue adverse.
5. **Le PO tranche chaque action** par `ezk retro decide`. C'est sa parole consignée, comme le veut
   l'arbitrage 5 de l'ADR-091. Tant qu'il n'a pas tranché, l'action reste en attente et rien n'est
   mesuré.
6. **Les règles ne changent pas.** Leur texte reste la loi. La promesse vit dans la capture, comme le
   veut l'ADR-091 (point 6). Une règle du catalogue garde sa phrase de mesure sur sa page Règle de
   mission control. Une règle du projet n'a pas de page Règle aujourd'hui : son verdict se lit sur les
   pages Mesures et Rétro.
7. **L'amendement de l'ADR-030.** Une section datée, sur le modèle des amendements de l'ADR-086 :

   | Dans l'ADR-030 | Après l'amendement |
   |---|---|
   | Le type de fiche `amelioration` et le kit émetteur (décision A1) | Retirés : la rétro est l'émetteur. |
   | Le dossier `.improvement/`, ses deux fichiers, et l'alternative d'un registre unique (décision A2) | Retirés. Deux registres restent, comme le dit le point 6 de l'ADR-091 : la capture tient les décisions, `docs/mesures/` tient les mesures. |
   | La preuve d'accord du PO, une « preuve externe non-productible par un agent » (décision A3) | Sa parole consignée par `ezk retro decide`, étiquetée « sur l'honneur », tant qu'aucune triche n'est constatée (arbitrage 5). |
   | Les définitions des métriques, surface gelée (décision A1) | Les agents les écrivent, avec cas rouge et revue adverse (arbitrage 3). La fiche des surfaces gelées reste le recours. |
   | Le verdict rendu par un tiers, l'horloge lue dans des traces, le contrat retirable | Gardés : le mesureur rend le verdict ; les clôtures et git donnent l'horloge. |

   Le registre des ADR suit. Le statut de l'ADR-030 reste une décision du PO : accepté tel qu'amendé,
   ou remplacé par l'ADR-091.

## Critères d'acceptation

Provisoires : la fiche est une idée. Ils se fixent au groom.

- [ ] Chaque règle de l'inventaire a sa ou ses promesses dans une capture : mesurées par une sonde ou
      par un agent, ou jugées par le PO avec leur raison. Les trois règles de la fiche des sondes de
      sprint gardent leur promesse de la rétro du 2026-12-01 : aucune n'est comptée deux fois.
- [ ] Chaque métrique nouvelle arrive avec ses deux cas, rouge et vert, et sa revue adverse.
- [ ] Une mesure écrite en runs se lit en clôtures, et l'action le dit ; le départ de chaque promesse
      est la décision du PO sur son action.
- [ ] Le PO a tranché chaque action de reprise. `ezk mesure show --json` publie chaque action retenue
      dans `promesses[]`, avec son juge, et aucune action de la reprise dans `a_outiller[]`.
- [ ] L'ADR-030 porte un amendement daté qui reprend les points 6 et 7 et les arbitrages 3 et 5 de
      l'ADR-091 ; le registre des ADR suit.
- [ ] Le PO a tranché le statut de l'ADR-030 ; sa décision est consignée, datée, dans l'ADR.

## Comment vérifier

```bash
# L'inventaire : 30 règles au 2026-12-12, dont 24 au titre exact « (removability) »
grep -rlE "(Mesure|Measure) \((removability|retirabilité)\)|\. Mesure :" products/mega-city/rules .vectorz/rules | wc -l
grep -rlE "(Mesure|Measure) \(removability\)" products/mega-city/rules .vectorz/rules | wc -l
# La capture de reprise est valide
ezk retro captures --check docs/captures/<date>-retro-reprise-des-mesures-de-regles.md
# Les promesses de la reprise, comptées par juge, puis rien de la reprise « à outiller » (attendu : 0).
# Champs publiés par la fiche du verdict, tels que les lisent les fiches de mission control.
ezk mesure show --json | jq '[.promesses[] | select(.capture | test("retro-reprise-des-mesures-de-regles")) | .juge] | group_by(.) | map({juge: .[0], n: length})'
ezk mesure show --json | jq '[.a_outiller[] | select(.capture | test("retro-reprise-des-mesures-de-regles"))] | length'
# Aucune règle réécrite par la reprise
git diff --stat <commit-de-depart> -- products/mega-city/rules .vectorz/rules
# L'amendement, le registre, les liens
grep -n "Amendement du" docs/adr/ADR-030-contrat-ameliorabilite.md
grep -n "^| 030" docs/adr/README.md
ezk docs check-links
```

## Glossaire

- **règle** — un fichier markdown de la loi de la méthode ; un agent la lit et l'applique.
- **mesure (removability)** — la phrase d'une règle qui dit quel chiffre prouvera, plus tard, qu'on
  peut la garder ou la retirer.
- **sonde** — un petit programme de la méthode qui compte dans une trace du travail ; il rend un
  nombre et ses preuves.
- **métrique** — la déclaration, dans un fichier YAML du catalogue, de ce qu'on compte et avec quelle
  sonde.
- **promesse** — ce qu'une décision promet : une métrique, un seuil, une fenêtre, un point de départ,
  un juge.
- **juge** — qui rend le verdict d'une promesse : une sonde, un agent ou le PO.
- **mesureur** — l'outil de la méthode qui calcule les promesses (`ezk mesure`).
- **capture de rétro** — le compte rendu d'une rétro, dans `docs/captures/` ; son en-tête liste les
  propositions et les décisions du PO.
- **clôture** — la fin d'un sprint, qui écrit un compte rendu dans `docs/sprints/`.
- **run** — une session autonome de la méthode, qui enchaîne des sprints sans le PO.
- **ADR** — un document de décision, numéroté, rangé dans `docs/adr/`.

## Notes / décisions

- 2026-12-12 — Écrite au statut idée, en P3 : troisième tranche de l'ADR-091 (le juge agent et la
  reprise des règles). Dépend des fiches
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md),
  de la sonde transcripts et des sondes de sprint, citées plus haut.
- 2026-12-12 — Relue en revue adverse. Le départ se justifie par l'horloge : une fenêtre ancienne
  s'étirerait sur des mois. La règle nomme sa promesse par la clé `regle:` de la fiche des pages Rétro
  et Règle. Une règle du projet n'a pas de page Règle. Le registre unique de l'ADR-030 est l'alternative
  de sa décision A2.
- Pourquoi 30 et pas 24 : quatre règles du 2026-10-19 écrivent « Mesure (retirabilité) », le même mot
  en français ; deux règles portent une « Mesure : » ajoutée à une clause. Les laisser de côté
  laisserait six mesures sans aucune fiche. La troisième mesure de la règle de lisibilité (« Measure:
  under the cap… ») ressemble plus à un test d'outil qu'à une mesure de retrait : la reprise peut la
  proposer comme test plutôt que comme promesse. Le PO tranche.
- Pourquoi une capture de reprise, plutôt que les captures d'origine. Les promesses des rétros des 1er
  et 9 décembre se posent sur leur action d'origine : leur départ est récent. Pour les règles, non. Le
  départ d'une action ancienne tombe des semaines avant le premier compte rendu en JSON. Avec la règle
  de départ de la fiche du verdict, quatorze des seize fenêtres seraient déjà closes, jugées après coup
  sur des mois sans horloge. Et onze
  règles n'ont aucune action tranchée : quatre attendent leur décision, sept n'ont aucune action dans
  les captures de rétro de vectorz. Option écartée : poser `promesse:` sur l'action d'origine quand
  elle existe, soit 16 cas. Elle change le résultat.
- Fait relevé : la capture du 2026-10-10 garde ses 12 actions « en attente », et sa table de décisions
  du PO est vide. Quatre règles en sont pourtant nées, et sont en vigueur. La reprise leur donne enfin
  une décision consignée. Corriger la capture d'origine reste hors de cette fiche.
- Fait : trois règles sont nées dans le projet samplerz (voir l'annexe). Hypothèse : leur promesse se
  mesure ici, sur les traces de vectorz. Les mesurer dans samplerz attend la fiche
  [Un projet déclare ses métriques, et une métrique en compose d'autres](20261212140709935_couche-projet-composition-metriques.md).
- La page Règle retrouve la promesse d'une règle par la clé `regle:` : la reprise la remplit pour
  chaque promesse. Une règle du projet n'est publiée que par `ezk rules show --json`, que mission
  control ne lit pas : elle n'a pas de page Règle. Ici, c'est
  `verifie-avant-de-dire-impossible`.
- Ordre : la clé `regle:` n'existe qu'une fois la fiche des pages Rétro et Règle livrée. Si la reprise
  passe avant, à trancher au groom : attendre cette fiche, ou poser la clé plus tard. Une clé ajoutée
  après coup ne doit pas compter comme un changement de la promesse : la fiche du verdict ne reporte un
  verdict tombé que si la promesse n'a pas changé.
- À trancher au groom : `kind: regle`, avec sa cible de rangement (`global`, `projet`, `agent:<nom>`
  ou `skill:<nom>`), ou `kind: action`, puisque la reprise ne crée aucune règle.
- Volume : 29 phrases, donc au moins 29 promesses, davantage quand une phrase promet deux choses. Pour
  chaque promesse mesurée : une métrique et deux cas. Une métrique sert plusieurs règles quand elles
  lisent la même trace. La fiche reste sous le seuil de taille : six critères, une surface, l'ADR ; les
  promesses sont des données. Si l'estimation du groom dépasse un sprint, découper : d'abord les
  promesses à sonde, puis les autres.
- Le PO tranche une action à la fois (`ezk retro decide` prend un rang). Pour une trentaine d'actions,
  la rétro de reprise les présente groupées par juge.
- L'amendement de l'ADR-030 ne dépend d'aucune sonde. Le pilote peut le faire plus tôt, avec la mise à
  jour de l'ADR-091 : les critères 5 et 6 se cochent alors sur sa preuve.
- Écart relevé dans l'ADR-091, à corriger par son auteur : son point 7 dit encore « La question de la
  preuve d'accord du PO reste ouverte », alors que son arbitrage 5 la tranche. L'amendement de
  l'ADR-030 suit l'arbitrage.

## Annexe — l'inventaire du 2026-12-12

Trente règles, rangées selon l'endroit où vit leur décision d'origine.

**Converties par la fiche des sondes de sprint, pas ici (3).**

- [development/ouvrir-le-sprint-avant-de-construire](../products/mega-city/rules/development/ouvrir-le-sprint-avant-de-construire.md) — [rétro du 2026-12-01](../docs/captures/2026-12-01-retro-run-donnees-justes.md), action 2
- [un-seul-run-construit-a-la-fois](../.vectorz/rules/un-seul-run-construit-a-la-fois.md), règle du projet — même rétro, action 3
- [arreter-instance-de-preuve](../.vectorz/rules/arreter-instance-de-preuve.md), règle du projet — même rétro, action 4

**Action d'origine tranchée, sans champ `mesure:` (16).**

- [agent-ops/pipe-garde-le-code-de-sortie](../products/mega-city/rules/agent-ops/pipe-garde-le-code-de-sortie.md) — [rétro du 2026-11-01](../docs/captures/2026-11-01-retro-run-contrats-json-light.md), action 2
- [agent-ops/push-nomme-les-commits-d-autrui](../products/mega-city/rules/agent-ops/push-nomme-les-commits-d-autrui.md) — même rétro, action 8
- [development/story-dans-un-worktree-dedie](../products/mega-city/rules/development/story-dans-un-worktree-dedie.md) — même rétro, action 1
- [testing/sortie-machine-verifiee-par-un-tuyau](../products/mega-city/rules/testing/sortie-machine-verifiee-par-un-tuyau.md) — même rétro, action 4
- [development/acceptance-criteria-before-merge](../products/mega-city/rules/development/acceptance-criteria-before-merge.md) — [rétro de la session du 2026-10-02](../docs/captures/2026-10-03-retro-session-2026-10-02.md), action 2
- [token-economy/retro-due-choix-chiffre](../products/mega-city/rules/token-economy/retro-due-choix-chiffre.md) — [rétro de la v0.5](../docs/captures/2026-10-03-retro-iteration-v0-5.md), action 4
- [development/host-project-proof-before-ship](../products/mega-city/rules/development/host-project-proof-before-ship.md) — [rétro légère de la v0.5](../docs/captures/2026-10-04-retro-iteration-v0-5-legere.md), action 3
- [token-economy/fiche-tient-dans-un-sprint](../products/mega-city/rules/token-economy/fiche-tient-dans-un-sprint.md) — [rétro du cockpit v0.6](../docs/captures/2026-10-04-retro-run-cockpit-v0-6-legere.md), action 3
- [verifie-avant-de-dire-impossible](../.vectorz/rules/verifie-avant-de-dire-impossible.md), règle du projet — [rétro « maquette totale »](../docs/captures/2026-12-01-retro-run-maquette-totale.md), action 1
- [agent-ops/refus-shell-pas-de-contournement](../products/mega-city/rules/agent-ops/refus-shell-pas-de-contournement.md) — même rétro, action 3
- [documentation-guidelines/proven-outbound-references](../products/mega-city/rules/documentation-guidelines/proven-outbound-references.md) — [rétro du 2026-07-18](../docs/captures/2026-07-18-retro-cinq-sprints.md), action 1
- [agent-ops/verify-access-before-asking](../products/mega-city/rules/agent-ops/verify-access-before-asking.md) — [rétro du 2026-10-11](../docs/captures/2026-10-11-retro-outillage-et-autonomie-agent.md), action 1 : l'amendement qui a ajouté la mesure
- [development/tenter-avant-de-parker](../products/mega-city/rules/development/tenter-avant-de-parker.md), « Mesure (retirabilité) » — [rétro du 2026-10-19](../docs/captures/2026-10-19-retro-run-parking-frilosite.md), action 1
- [development/machine-ne-tranche-pas-version-ni-depark](../products/mega-city/rules/development/machine-ne-tranche-pas-version-ni-depark.md), « Mesure (retirabilité) » — même rétro, action 2
- [development/decision-informee-au-depart](../products/mega-city/rules/development/decision-informee-au-depart.md), « Mesure (retirabilité) » — même rétro, action 3
- [development/tenter-decoupage-et-local-avant-ecarter](../products/mega-city/rules/development/tenter-decoupage-et-local-avant-ecarter.md), « Mesure (retirabilité) » — même rétro, action 4

**Action d'origine restée en attente, règle pourtant en vigueur (4).** Toutes viennent de la
[rétro du 2026-10-10](../docs/captures/2026-10-10-retro-vue-process-worktree-silences.md).

- [clean-code/no-silent-mutation](../products/mega-city/rules/clean-code/no-silent-mutation.md) — action 2
- [testing/capped-list-filter-scenario](../products/mega-city/rules/testing/capped-list-filter-scenario.md) — action 6
- [testing/confinement-contract-at-boundary](../products/mega-city/rules/testing/confinement-contract-at-boundary.md) — action 7
- [development/one-story-one-commit-local](../products/mega-city/rules/development/one-story-one-commit-local.md) — action 8

**Aucune action d'origine dans les captures de rétro de vectorz (7).**

- [agent-ops/preuve-mince-question-pas-veto](../products/mega-city/rules/agent-ops/preuve-mince-question-pas-veto.md) — panel des recettes du 2026-10-27
- [documentation-guidelines/human-facing-lisibility](../products/mega-city/rules/documentation-guidelines/human-facing-lisibility.md) — demandes et décisions du PO d'août 2026 ; trois phrases de mesure
- [documentation-guidelines/next-step-affordance](../products/mega-city/rules/documentation-guidelines/next-step-affordance.md) — demande du PO du 2026-08-25
- [documentation-guidelines/readable-deliverable-trio](../products/mega-city/rules/documentation-guidelines/readable-deliverable-trio.md) — retour du PO du 2026-08-25
- [testing/test-prouve-capable-d-echouer](../products/mega-city/rules/testing/test-prouve-capable-d-echouer.md) — une rétro du projet samplerz, le 2026-12-01
- [development/test-philosophy](../products/mega-city/rules/development/test-philosophy.md), « Mesure : » — une rétro du projet samplerz, le 2026-10-03
- [development/adversarial-review-before-merge](../products/mega-city/rules/development/adversarial-review-before-merge.md), « Mesure : » — une rétro du projet samplerz, le 2026-10-03
