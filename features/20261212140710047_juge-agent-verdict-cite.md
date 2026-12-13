---
id: "20261212140710047"
title: "Le juge agent rend un verdict cité et vérifié"
type: feature
priority: P3
product: mega-city
milestone: promesses-mesurees
labels: [mesure]
status: idea
blocked:
depends: ["20261212140709207", "20261212140709314"]
pr:
evidence: none # outil de la méthode, aucun écran ; l'étiquette s'affiche par les fiches de mission control
created: 2026-12-12
split_from: "0165"
---

# 20261212140710047 — Le juge agent rend un verdict cité et vérifié

**En clair.** Certaines promesses ne se comptent pas : il faut juger, par exemple, si une gate rouge
venait de la charge d'un autre run. Un agent juge alors chaque cas que la sonde a listé, en citant ses
preuves, et le mesureur refuse le jugement si une citation est fausse. Le verdict s'affiche « jugé par
un agent » : tu vois qu'il n'est ni compté par une sonde, ni tranché par toi.

**Si tu arrives frais.** La méthode vérifie les promesses de ses rétros avec un outil, le mesureur
(`ezk mesure`). D'habitude, une sonde compte dans les traces du travail. Ici, un agent juge à sa place,
sous contrôle. Les mots nouveaux sont définis dans le glossaire, en bas.

## Contexte / Problème

- **Trois juges.** L'[ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md)
  (point 4) prévoit trois juges pour une promesse : une sonde (« mesuré »), un agent (« jugé par un
  agent »), le PO (« jugé par le PO »). Le PO a accepté le juge agent le 2026-12-12 : un niveau
  intermédiaire, toujours étiqueté, dans une seconde étape.
- **Le cas vécu.** La rétro du 2026-12-01 promet « 0 gate rouge due à un délai dépassé sous la charge
  d'un autre run » ([capture](../docs/captures/2026-12-01-retro-run-donnees-justes.md), action 3). Ce
  jour-là, 48 processus `ezk` tournaient en même temps. Des gates sont passées au rouge sans défaut de
  code. Une sonde sait trouver les gates rouges. Elle ne sait pas dire si un autre run les a causées. Le
  [brainstorm du 2026-12-12](../docs/captures/2026-12-12-brainstorm-mesurer-la-methode.md) la classe
  comme la promesse qui demande un juge agent.
- **Sans juge agent, tout revient au PO.** Une promesse qui demande un jugement passe en « jugé par le
  PO ». Or le PO l'a dit le 2026-12-12 : « je préférerais ne pas être l'arbitre ».
- **Une preuve d'agent n'est jamais vérifiée aujourd'hui.** `ezk review emit` reçoit déjà le verdict
  d'un agent et une preuve par critère. Mais cette preuve est du texte libre. `parseCriteres`
  (`products/mega-city/src/review/pack-from-args.ts`) lit le JSON des critères, et `validateReviewPack`
  (`products/mega-city/src/review/contract.ts`) vérifie seulement que la preuve est un texte. Rien ne
  vérifie que la trace citée existe.

## Valeur

- **Pour le PO.** Les promesses qui demandent un jugement ne lui reviennent plus toutes. Il garde
  celles que rien ne peut juger. La part jugée par le PO baisse, comme le veut l'ADR-091.
- **Pour la rétro.** Un verdict jugé se relit en suivant ses citations, une par une.

## Proposition

```
  sonde ─────► la liste bornée des éléments à juger (chacun avec sa référence)
                    │
                    ▼
  agent ─────► une réponse fermée par élément (oui / non), avec ses citations
                    │
                    ▼
  mesureur ──► chaque citation existe-t-elle, mot pour mot ?
                    ├─ oui ──► verdict compté, étiqueté « jugé par un agent »
                    └─ non ──► jugement refusé ; la promesse reste « à juger »
```

1. **Une métrique jugée** déclare, en plus de sa sonde, une question fermée : oui ou non, pour chaque
   élément. La sonde borne le corpus. Elle liste les éléments à juger dans la fenêtre, par exemple les
   gates rouges. Sans élément, la valeur vaut 0 et aucun agent n'est appelé. Sinon, la valeur est le
   nombre d'éléments jugés « oui ». Les cas rouge et vert prouvent toujours la sonde. Une promesse au
   juge `agent` exige une métrique jugée : sinon, le mesureur la refuse. C'est ce qui borne le corpus,
   comme le veut l'ADR-091 (point 4).
   Pour le juge `agent`, cette fiche resserre donc la fiche du verdict. Là-bas, la métrique est
   facultative, et la promesse passe « à juger » à la fin de la fenêtre. Ici, elle porte une métrique
   jugée, et elle est « à juger » dès qu'un élément attend son jugement. Sinon, elle suit les règles
   d'une promesse mesurée par une sonde : « en cours », « tenue » ou « ratée ».
2. **Une commande reçoit le jugement** : `ezk mesure judge <promesse>`, déclarée dans
   `products/mega-city/ezk-manifest.yml` avec les autres verbes du domaine `mesure`. L'agent passe sa
   réponse et ses citations en arguments, comme le relecteur le fait déjà avec `ezk review emit`. La
   commande vérifie, puis écrit dans le journal du mesureur. Rien d'autre n'écrit un jugement.
3. **Une citation désigne une trace que le mesureur sait relire** : un commit, une ligne d'un fichier
   du dépôt à un commit donné, une ligne d'un transcript, un événement du journal de supervision. Elle
   porte sa référence et l'extrait cité. La commande vérifie que la trace existe, et que l'extrait s'y
   trouve mot pour mot. Une seule citation fausse refuse tout le jugement : code 1, rien n'est écrit.
   Le mesureur relit chaque source par l'adaptateur de sa sonde : git et fichiers d'abord, transcripts
   et supervision quand leurs sondes sont livrées.
4. **Le verdict** suit les règles de la fiche
   [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md) :
   tenue, ratée, et les autres. Il porte le juge (`agent`), le nom de l'agent, la date du jugement et
   les références des citations. `ezk mesure show` l'écrit « jugé par un agent ». Mission control lit ce
   champ ; il ne le déduit pas. Deux fiches l'affichent :
   [Mission control montre les promesses et les métriques en place](done/20261212140709423_mission-control-page-mesures.md)
   et [Les pages Rétro et Règle montrent le verdict à côté de la mesure](20261212140709528_verdict-a-cote-de-la-mesure.md).
5. **Qui juge, et quand.** Un agent qui n'a pas produit le travail jugé : ni le développeur, ni le
   pilote du run. Recommandé : `ezk-reviewer`. Il tourne sur un autre modèle que le développeur, et il
   rend déjà des verdicts motivés. Le moment : le début de la rétro, où le mesureur tourne déjà
   (ADR-091, point 5). La fiche
   [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](done/20261212140709314_mesure-a-la-cloture-et-cloche.md)
   y branche la lecture de `ezk mesure show`. Cette fiche y ajoute le jugement des promesses « à
   juger », en premier.
6. **Ce que le juge agent ne fait pas.** Il ne choisit pas les éléments : la sonde le fait. Il ne compte
   pas : le mesureur le fait. Il ne retire jamais une règle : la rétro propose, le PO tranche.

## Critères d'acceptation

Provisoires : la fiche est une idée. Ils se fixent au groom.

- [ ] Une métrique jugée déclare sa question fermée, et sa sonde rend la liste bornée des éléments à
      juger, chacun avec sa référence. Le mesureur refuse une métrique jugée sans question, et une
      promesse au juge `agent` dont la métrique n'est pas jugée.
- [ ] Une promesse jugée par un agent reste « à juger » tant qu'un élément attend son jugement ; sans
      élément, elle vaut 0, sans appel à un agent.
- [ ] `ezk mesure judge` refuse un jugement dont une citation n'existe pas, ou dont l'extrait ne figure
      pas à l'endroit cité : code 1, rien n'est écrit. Deux cas d'essai le prouvent : une citation
      inventée, un extrait retouché.
- [ ] Un jugement accepté donne un verdict qui porte le juge `agent`, le nom de l'agent, sa date et les
      références des citations ; `ezk mesure show` l'écrit « jugé par un agent ».
- [ ] Le journal garde les références des citations, jamais le texte d'un transcript.
- [ ] Le skill de rétro fait juger les promesses « à juger » au juge `agent` dès son premier temps,
      avant les propositions, par un agent qui n'a pas produit le travail jugé.

**Mesure de suivi** — ce qui ne se prouve qu'après la livraison :

- une promesse réelle du dépôt reçoit un premier verdict jugé par un agent, citations vérifiées.
  Candidate : la promesse 3 de la rétro du 2026-12-01, si la fiche des sondes de sprint lui donne ce
  juge. Elle ne se coche qu'à la première gate rouge de sa fenêtre : sans élément à juger, aucun agent
  n'est appelé.

## Comment vérifier

Ces commandes existent quand le mesureur et cette fiche sont livrés.

```bash
pnpm --dir products/mega-city exec vitest run mesure   # les cas d'essai : citation inventée, extrait retouché
ezk help mesure                                        # le verbe judge est déclaré
ezk mesure show --json | jq '.promesses[] | select(.juge == "agent")'   # le juge, l'agent, les références citées
grep -n "mesure judge" products/mega-city/skills/ezk-retro/SKILL.md     # le premier temps de la rétro fait juger
pnpm --dir products/mega-city exec vitest run ezk-retro-capture-contract   # le test des mots du skill de rétro
```

- Dans un worktree jetable, lancer `ezk mesure judge` sur une promesse « à juger », avec une citation
  inventée. La commande sort en code 1, et `git status --short docs/mesures` ne montre rien.
- Relancer avec les vraies citations. Le relevé suivant porte le verdict, étiqueté « jugé par un agent ».

## Glossaire

- **sonde** — un petit programme de la méthode qui compte dans une trace du travail (git, fichiers,
  transcripts…) sur une fenêtre de temps ; il rend un nombre et ses preuves.
- **métrique** — la déclaration, dans un fichier YAML du catalogue, de ce qu'on compte et avec quelle
  sonde.
- **promesse** — ce qu'une décision de rétro promet : une métrique, un seuil, une fenêtre, un point de
  départ, un juge.
- **juge** — qui rend le verdict d'une promesse : une sonde, un agent ou le PO.
- **verdict** — l'état d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à juger.
- **mesureur** — l'outil de la méthode qui calcule les promesses (`ezk mesure`).
- **relevé** — un fichier du dossier `docs/mesures/`, écrit par le mesureur, jamais réécrit.
- **corpus borné** — la liste finie des éléments qu'un agent juge ; la sonde la choisit, jamais l'agent.
- **citation** — la référence d'une trace que le mesureur sait relire, avec l'extrait cité.
- **transcript** — le fichier où Claude Code garde chaque échange d'une session, sur le poste du PO.
- **gate** — le contrôle de qualité joué avant d'intégrer une story : lint, types, tests.
- **run** — une session autonome de la méthode, qui enchaîne des sprints sans le PO.

## Notes / décisions

- 2026-12-12 — Écrite au statut idée, en P3. C'est la troisième tranche de l'ADR-091 : le juge agent
  vient en seconde étape, arbitrage accepté par le PO. Dépend de la fiche
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md),
  et de la fiche de la clôture, qui branche le mesureur au début de la rétro.
- 2026-12-12 — Relue en revue adverse. Le premier verdict réel passe en mesure de suivi : il attend
  une vraie gate rouge dans la fenêtre, et la PR ne peut pas la prouver. Le jugement au début de la
  rétro reçoit son critère : sans lui, aucune promesse « à juger » ne serait jamais jugée. Le juge
  devient « un agent qui n'a pas produit le travail jugé » : `ezk-reviewer` relit chaque story, il a
  donc travaillé dans toute fenêtre.
- Hypothèse : le mesureur n'appelle jamais un modèle lui-même. L'agent juge dans sa session, puis passe
  sa réponse à la commande. C'est la frontière de
  l'[ADR-0001](../products/mega-city/docs/adr/0001-monorepo-composable-coeur-deterministe.md) : le
  script range, le modèle juge aux bords. `ezk mesure check` reste déterministe, et ne coûte aucun jeton.
- Précision du modèle partagé : la question fermée est un champ de plus dans la déclaration de métrique
  de la fiche
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md).
  Elle vit dans la déclaration : l'empreinte de la fiche
  [L'empreinte d'une sonde est gelée à l'ouverture d'une promesse](20261212140710340_empreinte-de-sonde-gelee.md)
  la couvre donc.
- Les citations de transcript et de supervision relisent leur source par les adaptateurs des fiches
  [La sonde transcripts compte les commandes vraiment lancées par les agents](20261212140709636_sonde-transcripts.md)
  et [Un projet déclare ses métriques, et une métrique en compose d'autres](20261212140709935_couche-projet-composition-metriques.md),
  qui porte la sonde `supervision`. Sans elles, une métrique jugée ne cite que des commits et des
  fichiers.
- À trancher au groom : où s'écrit le jugement (un relevé à part dans `docs/mesures/`, ou un jugement
  repris par le `check` suivant), selon le format de relevé de la fiche du verdict ; le nom du verbe
  (`judge` suit `run`, `check` et `show`) ; l'agent qui juge.
- Une promesse au juge `agent` posée avant cette fiche, sans métrique, reste valide pour la fiche du
  verdict. À la livraison, elle reçoit sa métrique jugée, ou passe au juge `po` avec sa raison.
- La fiche du verdict laisse un trou à placer : rien n'enregistre la parole du PO sur une promesse
  `juge: po`. Elle propose que `ezk mesure judge` la reçoive aussi, « sur l'honneur », comme le veut
  l'arbitrage 5 de l'ADR-091. Le pilote tranche. Si oui, un jugement du PO n'a pas de citation à
  vérifier, et il s'affiche « jugé par le PO ».
- Limite : les transcripts vivent sur le poste du PO (`~/.claude/projects/`). Une citation de transcript
  ne se vérifie que là. Ailleurs, la commande refuse le jugement faute de source ; elle ne l'accepte
  jamais sans vérification.
- Limite : une citation vérifiée prouve que la trace existe. Elle ne prouve pas que l'agent a bien jugé.
  La rétro relit les citations ; une erreur de jugement constatée se traite comme une triche.
- Risque de coût : un appel d'agent par élément à juger. La sonde borne la liste ; sans élément, aucun
  appel.
- Taille : six critères, une surface, la commande. Le texte du skill de rétro compte avec elle.
- Voisines. La fiche des sondes de sprint décide si la promesse 3 du 2026-12-01 passe au juge agent.
  La fiche
  [Les mesures des règles deviennent des promesses](20261212140710153_mesures-des-regles-en-promesses.md)
  peut en avoir besoin. Exemple : la règle de lisibilité promet qu'un tiers reformule le besoin d'une
  PR en une phrase, 3 fois sur 3. La
  [lentille nouveau venu](../products/mega-city/docs/newcomer-readability-lens.md) d'`ezk-reviewer` le
  juge déjà, mais sans citation vérifiée.
