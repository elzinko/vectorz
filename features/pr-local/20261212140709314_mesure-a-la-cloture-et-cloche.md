> 🗎 Rendu de la fiche [features/20261212140709314_mesure-a-la-cloture-et-cloche.md](../done/20261212140709314_mesure-a-la-cloture-et-cloche.md)

# 20261212140709314 — La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche

**En clair.** Un mesureur qu'il faut penser à lancer ne se lance pas. Cette fiche le branche sur le
cycle : chaque clôture de sprint prend un relevé et le range avec son compte rendu, et chaque rétro
commence par lire les verdicts. Une promesse ratée, ou qui attend le jugement du PO, fait sonner la
cloche de mission control.

**Si tu arrives frais.** La **clôture** est `sprint.sh close`, du skill `ezk-sprint` : elle scelle le
sprint, puis écrit et committe son compte rendu par `products/mega-city/bin/commit-doc-via-worktree.sh`.
La **rétro** est le skill `ezk-retro`. La **cloche** est la liste d'alertes de mission control : la
méthode la publie par `ezk now --json`, et le serveur de mission control, le daemon, la relaie à
l'écran. Les **verdicts** et les **relevés** viennent de la fiche
[Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](../done/20261212140709207_promesse-de-retro-et-verdict.md).
Les mots sont définis dans le glossaire, en bas. Plus bas, un chemin qui commence par `src/`, `bin/` ou
`skills/` part de `products/mega-city/`.

```text
clôture de sprint ──► ezk mesure check --write ──► relevé, dans le même commit que le compte rendu
                                                        │
rétro ◄──────────── ezk mesure show ◄───────────────────┤
                                                        │
cloche ◄─────────── ezk now --json ◄── promesse ratée ou à juger
```

## Contexte / Problème

- **Une mesure qu'on doit penser à lancer ne se lance pas.** Les neuf promesses du 1er et du
  9 décembre n'ont jamais été recomptées. La rétro du 2026-12-09 a déclaré « a tenu » trois règles du
  1er décembre, sur le souvenir d'un seul run
  ([capture](../../docs/captures/2026-12-09-retro-run-process-et-regles.md), section 6). Deux de leurs
  mesures parlaient pourtant de cinq runs.
- **L'ADR-091 fixe deux moments.** Le mesureur tourne à chaque clôture de sprint et au début de chaque
  rétro. Une promesse ratée ou à juger sonne la cloche. La rétro propose alors de retirer, d'ajuster
  ou d'outiller, et jamais rien n'est retiré tout seul
  ([ADR-091](../../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md), point 5).
- **La clôture sait committer deux fichiers, pas trois.** Vérifié le 2026-12-12 :
  `commit-doc-via-worktree.sh` prend un document, plus un seul second document par `--also-file`. La
  clôture y met le compte rendu Markdown et son JSON.
- **Le daemon refuse un type d'alerte qu'il ne connaît pas.** Vérifié le 2026-12-12 dans
  `products/cop1/packages/app/src/features/board/ezkNowSource.ts` : un type inconnu fait refuser tout
  le contrat, et la cloche entière passe à « non publié ». Le test `ezkNowSource.test.ts` garde ce
  refus. L'écran, lui, sait déjà afficher un type inconnu.

## Valeur

- **Pour le PO.** Il n'a rien à lancer. Une promesse ratée vient à lui, dans la cloche, avec sa valeur
  face au seuil.
- **Pour la rétro.** Sa section de suivi part de verdicts datés, plus de souvenirs. Une règle qui a
  tenu peut être retirée sur preuve. Une règle qui rate peut devenir une feature.
- **Pour l'historique.** Chaque clôture laisse un relevé dans git, à côté de son compte rendu. On
  relit l'état des promesses à n'importe quel sprint passé.

## Proposition

**1. La clôture prend un relevé.** Dans `emit_sprint_report`, la fonction de
`skills/ezk-sprint/scripts/sprint.sh` qui écrit le compte rendu, la clôture lance le mesureur une fois
le compte rendu produit dans le dossier temporaire. Elle l'appelle directement, comme elle appelle
déjà `bin/sprint-report.ts` :

```bash
"$tsx" "$MC/bin/ezk-mesure.ts" check --write --root "$repo_main" \
  --out "$tmp/mesures" --contexte "cloture-$slug" --compte-rendu "$report_json"
```

L'appel est borné à 20 secondes par `bin/run-bounded.sh`. Cette fiche ajoute deux options à
`ezk mesure check` :

- `--out <dossier>` écrit le relevé ailleurs que dans `docs/mesures/`. Un fichier posé dans le
  checkout principal le salirait, et l'intégration locale serait alors reportée (`LOCAL-DEFERRED`).
- `--compte-rendu <fichier.json>` compte un compte rendu pas encore rangé comme la dernière clôture.
  Sans elle, le relevé ne verrait pas la clôture qui le produit.

`--root "$repo_main"` vise le checkout principal. Les captures, les comptes rendus et les relevés
précédents y vivent. Un worktree de session peut être en retard sur `main`.

**2. Le relevé part dans le même commit.** `commit-doc-via-worktree.sh` accepte `--also-file` et
`--also-dest-rel` plusieurs fois. Chaque paire passe les mêmes gardes que la première : chemin
relatif, sans `..`, fichier présent. La clôture passe le relevé comme seconde paire, vers
`docs/mesures/<nom>.json`. Un seul commit range le compte rendu, son JSON et le relevé.
`skills/ezk-sprint/SKILL.md`, section « La clôture — `close` », le dit en une phrase.

**3. Jamais bloquant.** Une panne du mesureur imprime une ligne `MESURE: …`, puis la clôture continue.
Trois pannes sont prévues : le catalogue absent, comme dans une installation par copie ; une erreur ;
un délai dépassé, code 124. Le compte rendu part alors sans relevé, et le sprint reste scellé. Sans
compte rendu, aucun relevé n'est pris.

**4. La rétro part des verdicts.** Dans `skills/ezk-retro/SKILL.md`, l'étape 1, « Cadrer & rassembler
les signaux », commence par `ezk --root "$(git rev-parse --show-toplevel)" mesure show`. Si la commande
dit « aucun relevé », ou si son relevé est plus ancien que le dernier compte rendu de `docs/sprints/`,
la rétro lance `ezk … mesure check`, sans `--write`, et le dit. Les verdicts entrent dans la section
« 1 · Les faits de départ » de la capture. La section « 6 · Suivi des décisions de la rétro
précédente » du gabarit, `skills/ezk-retro/references/capture-template.md`, part d'eux :

| verdict, ou liste du relevé | ce que fait la rétro |
|---|---|
| ratée | Elle propose, en attente `⏳`, l'une des trois suites. Retirer la règle. Ajuster, par une nouvelle action avec une nouvelle promesse. Outiller : une règle de discipline qui ne tient pas devient une feature. Le PO tranche par `ezk retro decide`. Rien n'est retiré tout seul. |
| à juger | Elle demande son verdict au PO, et l'écrit dans la section 6. |
| tenue | Elle peut proposer de retirer la règle : elle a fait son travail. |
| en cours, pas commencée | Elle écrit « trop tôt », avec l'avancement de la fenêtre. |
| sans donnée | Elle dit quelle source manque. |
| à outiller | Elle cite la mesure. Sa conversion passe par une proposition, jamais en silence. |

**5. La cloche sonne.** Dans `src/core/now-contract.ts`, deux types rejoignent `ALERT_TYPES` :
`promesse-ratee` et `promesse-a-juger`. Ils se ferment comme les autres. `src/io/now-show.ts` lit les
promesses du dernier relevé, avec le lecteur de la fiche précédente. `buildNowShow` en fait une alerte
par promesse ratée ou à juger :

| champ de l'alerte | valeur |
|---|---|
| `id` | l'id de la promesse, `docs/captures/<nom>.md#<rang>` |
| `titre` | la phrase de mesure |
| `raison` | la valeur face au seuil, par exemple « 2 pour un maximum de 0 » ; pour « à juger », qui doit juger et pourquoi aucune sonde ne le fait, `raison_juge` |
| `decision` | la décision attendue du PO, comme pour les autres types : « relire la promesse dans une rétro : retirer, ajuster ou outiller (/ezk-retro run) » ; pour « à juger », « juger la promesse dans une rétro : tenue ou ratée (/ezk-retro run) » |
| `fichier` | la capture |
| `date` | le jour où le verdict est tombé, `tombe_le` |

Le champ `decision` garde son sens : le schéma le décrit comme « la décision attendue du PO », et la
cloche l'affiche tel quel. Y mettre la décision passée de l'action changerait son sens, donc la
version du contrat.

Une alerte sonne tant qu'aucune capture de rétro n'est datée du jour du verdict ou d'après. C'est la
règle de `sprint-sans-retro`. Le PO peut aussi la fermer : `ezk now close promesse-ratee <id>`. Sans relevé,
aucune alerte de ces types n'est publiée, et `non_mesure` le dit en mots. `schema_version` reste 1 : un
type ajouté n'enlève rien et ne change aucun sens, selon la règle écrite en tête de `now-contract.ts`.
Le commit `97f096ea` a fait de même pour `retro-demandee`. L'exemple du contrat, régénéré, montre une
alerte `promesse-ratee` tirée du relevé de la fixture des contrats.

**6. Mission control ne casse pas.** Les deux types rejoignent la liste du daemon, dans
`ezkNowSource.ts`, avec un test. L'écran ne change pas. Il affiche déjà un type inconnu sous le nom
que la méthode publie, dans le groupe « Autres alertes », sans croix de fermeture ni lien
(`AlertsBell.tsx`, `nowAlerts.ts`). Les mots du type, sa croix et son lien viennent avec la fiche
[Mission control montre les promesses et les métriques en place](../done/20261212140709423_mission-control-page-mesures.md).

## Critères d'acceptation

- [x] **La clôture range un relevé avec son compte rendu.** Dans le test de cycle de vie du sprint,
  `close` produit un seul commit de trois fichiers : le compte rendu `.md`, son `.json`, et
  `docs/mesures/<date>-<heure>-cloture-<slug>.json`. Le relevé compte la clôture en cours. Le checkout
  principal reste propre.
- [x] **Le helper range plusieurs documents.** `commit-doc-via-worktree.sh` accepte plusieurs paires
  `--also-file` et `--also-dest-rel`, chacune gardée comme la première. Son test couvre trois fichiers
  dans un commit, et une seconde paire qui s'échappe par `..` : code 2, rien de committé.
- [x] **Une panne du mesureur ne bloque jamais le sceau.** Mesureur absent, en erreur ou hors délai :
  `close` imprime `MESURE: …`, scelle le sprint, et committe le compte rendu sans relevé. Le test de
  cycle de vie le montre.
- [x] **La rétro part des verdicts.** L'étape 1 d'`ezk-retro` lit `ezk mesure show` d'abord, avec le
  repli sur `check`. La section 6 du gabarit suit le tableau ci-dessus. Pour une promesse ratée, la
  rétro propose de retirer, d'ajuster ou d'outiller, en attente, et ne retire rien elle-même.
  `ezk-retro-capture-contract.test.ts` vérifie ces mots.
- [x] **La cloche sonne pour une promesse ratée ou à juger.** `ezk now --json` publie
  `promesse-ratee` et `promesse-a-juger` depuis le dernier relevé, avec les champs du tableau. L'alerte
  se tait dès qu'une capture est datée du jour du verdict ou d'après, ou quand le PO la ferme. Sans
  relevé, `non_mesure` le dit. `schema_version` reste 1, et le contrat régénéré est à jour.
- [x] **Mission control lit les deux types.** Le daemon les accepte, et son test le montre. Aucun
  fichier de l'écran ne change, hors tests. La preuve avant/après montre la nouvelle ligne de la
  cloche, sur un projet jetable.

**Mesure de suivi**

- Sur les 5 prochaines clôtures de sprint de vectorz, 5 relevés rangés dans `docs/mesures/`.
- Sur les 3 prochaines rétros, 0 décision déclarée « a tenu » dans la section 6 sans un verdict du
  mesureur.

## Comment vérifier

```bash
# La clôture et le helper, sur des dépôts jetables
bash products/mega-city/skills/ezk-sprint/scripts/test-sprint-lifecycle.sh; echo "EXIT=$?"
bash products/mega-city/bin/test-commit-doc-via-worktree.sh; echo "EXIT=$?"

# La cloche, le contrat et la rétro, côté méthode
pnpm --dir products/mega-city test -- now-contract now-show now-close ezk-retro-capture-contract
pnpm --dir products/mega-city board:contract; echo "EXIT=$?"

# Le daemon de mission control
pnpm --dir products/cop1/packages/app test -- ezkNowSource
git diff --name-only main...HEAD -- products/cop1/packages/web/src | grep -v '\.test\.'
# → aucune ligne : aucun fichier de l'écran ne change, hors tests
```

Puis une promesse ratée, de bout en bout, sur un projet jetable :

```bash
d=$(mktemp -d); git -C "$d" init -q
mkdir -p "$d/docs/captures" "$d/docs/sprints" "$d/features"
cat > "$d/docs/captures/2026-12-01-retro-essai.md" <<'EOF'
---
type: retro
date: 2026-12-01
theme: essai
scope: essai
actions:
  - proposition: "Le compte rendu sort formaté"
    kind: action
    mesure: "0 commit de formatage du compte rendu sur 30 jours"
    promesse: { metrique: formatage-json-compte-rendu, seuil: { max: 0 }, fenetre: { n: 30, horloge: jours }, depart: decision, juge: sonde }
    status: ✅
    decision: "Retenue"
    date: 2026-12-01
---

**En clair :** essai.
EOF
printf '{ "generatedAt": "2026-12-05T08:00:00.000Z" }\n' > "$d/docs/sprints/2026-12-05-sprint-essai.json"
git -C "$d" add -A
GIT_AUTHOR_DATE=2026-12-05T10:00:00 GIT_COMMITTER_DATE=2026-12-05T10:00:00 \
  git -C "$d" commit -qm "style(sprints): format the sprint report json"
ezk --root "$d" mesure check --write --contexte essai; echo "EXIT=$?"
ezk --root "$d" now --json > "$d/now.json"; echo "EXIT=$?"
jq -c '.alertes[] | select(.type == "promesse-ratee") | [.id, .raison, .decision]' "$d/now.json"
# → ["docs/captures/2026-12-01-retro-essai.md#1","1 pour un maximum de 0","relire la promesse dans une rétro : …"]
```

Enfin, la preuve avant/après, sur le même projet jetable. Mission control se lance depuis ce
worktree, sur d'autres ports que l'instance du PO :

```bash
pnpm --dir products/mega-city supervision:registry-add essai "$d"   # écrit la copie du registre de CE worktree
COP1_DAEMON_PORT=4344 COP1_WEB_PORT=5274 pnpm cop1:dev
# → avant le changement : la cloche du projet « essai » n'a aucune ligne de promesse
# → après : une ligne « promesse-ratee », sous « Autres alertes », avec la valeur et la décision attendue
# Puis arrête l'instance, et rends le registre :
git checkout -- supervision.registry.yaml
```

**Avant / après** (règle `development/pr-before-after-media`), pris le 2026-12-13 sur le projet jetable
« essai » ci-dessus. Avant : mission control lancé depuis `main`, la cloche est vide. Après : la même
cloche, depuis la branche de la story, montre la ligne `promesse-ratee` sous « Autres alertes ».

| Vue | Avant | Après |
|---|---|---|
| cloche | ![cloche avant](../../docs/pr-evidence/20261212140709314/cloche-before.png) | ![cloche après](../../docs/pr-evidence/20261212140709314/cloche-after.png) |

## Données affichées et leur source

La cloche montre une ligne de plus, sans code d'écran nouveau.

| donnée affichée | commande et champ publiés | statut (publié / à publier / retiré) |
|---|---|---|
| type de l'alerte, sous son nom publié | `ezk now --json` → `alertes[].type` : `promesse-ratee` ou `promesse-a-juger` | à publier (cette fiche) |
| phrase de mesure | `ezk now --json` → `alertes[].titre` | à publier (cette fiche) |
| valeur face au seuil, ou raison du juge | `ezk now --json` → `alertes[].raison` | à publier (cette fiche) |
| décision attendue du PO | `ezk now --json` → `alertes[].decision` | à publier (cette fiche) |
| jour du verdict | `ezk now --json` → `alertes[].date` | à publier (cette fiche) |
| mot du type, croix de fermeture, lien vers la rétro | `ezk now --json` → `alertes[].type`, `alertes[].id` et `alertes[].fichier`, sans champ de plus | à publier (cette fiche) ; l'écran les montre avec la fiche [Mission control montre les promesses et les métriques en place](../done/20261212140709423_mission-control-page-mesures.md) |

## Glossaire

- **clôture** — la fin d'un sprint, par `sprint.sh close`. Le sprint est scellé, puis son compte rendu
  est écrit et committé.
- **sceller** — fermer le sprint et figer son incrément dans le journal de sprint.
- **relevé** — un fichier de `docs/mesures/` qui fige les verdicts de toutes les promesses à un
  instant. Il n'est jamais réécrit.
- **verdict** — l'état d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à juger.
- **cloche** — la liste d'alertes de mission control, publiée par `ezk now --json`.
- **daemon** — le serveur local de mission control. Il lance les commandes `ezk` et relaie leur JSON à
  l'écran.
- **checkout principal** — le dossier du dépôt où la branche `main` est extraite. Les worktrees de
  session vivent à côté.
- **contrat** — le format versionné d'une sortie `--json`, rangé dans `products/mega-city/contracts/`.
- **promesse** — la mesure chiffrée d'une décision de rétro : une métrique, un seuil, une fenêtre, un
  départ et un juge.
- **mesureur** — l'outil de la méthode qui calcule les verdicts. On le lance par `ezk mesure`.
- **worktree** — une copie de travail du dépôt, sur sa propre branche, à côté du checkout principal.
- **run** — une suite de sprints menée d'affilée par un agent.
- **milestone** — un groupe de fiches qui servent le même but, ici `promesses-mesurees`.
- **gabarit** — le modèle de capture que la rétro remplit, `skills/ezk-retro/references/capture-template.md`.
- **fixture des contrats** — les données d'essai d'où sortent les exemples des contrats, dans
  `src/io/contract-files.ts`.

## Notes / décisions

- **Précision : la rétro relit, elle ne recalcule pas d'abord.** L'ADR-091 dit que le mesureur
  « tourne » au début de chaque rétro. Le modèle de la milestone dit que la rétro lit
  `ezk mesure show`. Cette fiche tient les deux. La rétro lit le dernier relevé. Elle ne relance
  `check` que si le relevé manque ou date d'avant la dernière clôture. Ce `check` n'écrit rien : la
  rétro ne committe pas de relevé.
- **Le helper aujourd'hui.** Vérifié le 2026-12-12 : il prend une seule paire `--also-file` et
  `--also-dest-rel`, pour « un SECOND document, rangé dans le MÊME commit ». Son test,
  `bin/test-commit-doc-via-worktree.sh`, couvre déjà cette paire et ses refus.
- **Le cas `LOCAL-DEFERRED`.** Quand le checkout principal est sale, le helper laisse le commit sur une
  branche `docs/sprint-report-*`. Le relevé y reste avec le compte rendu, et `ezk mesure show` sur
  `main` ne le voit pas encore. C'est déjà le cas du compte rendu ; cette fiche ne le change pas.
- **Ajouter un type d'alerte.** Pour le contrat, c'est un ajout : `schema_version` reste 1. Mais le
  daemon refuse un type inconnu. Les deux listes changent donc ensemble, comme au commit `97f096ea`.
  Rendre le daemon tolérant aux types inconnus supprimerait ce couplage. C'est une décision à part,
  pour le PO.
- **La fermeture depuis l'écran.** Le serveur de fermeture de mission control, `alertCloser.ts`, a sa
  propre liste de types. Il ne connaîtra les deux nouveaux qu'avec la page Mesures, qui ajoute la
  croix. D'ici là, la fermeture passe par `ezk now close`.
- **Preuve avant/après.** `evidence: before-after`. Aucun fichier d'écran ne change, mais la cloche
  montre une ligne nouvelle : le changement se voit. La loi
  `development/pr-before-after-media` réserve l'exception aux changements sans effet visible. Sur
  vectorz, aucune promesse ne sera ratée avant la livraison des deux fiches de correction. La preuve
  se prend donc sur le projet jetable de « Comment vérifier », inscrit dans la copie du registre du
  worktree, jamais committée.
- **Hors de cette fiche.** Écrire une promesse pour chaque nouvelle proposition, dès la rétro, demande
  des métriques nouvelles : ce sont les tranches suivantes de la milestone. Une promesse « à juger »
  par un agent se juge en premier au début de la rétro, avec la fiche
  [Le juge agent rend un verdict cité et vérifié](../20261212140710047_juge-agent-verdict-cite.md).
- **Taille.** 6 critères, deux surfaces : la commande, avec la clôture, la rétro et `ezk now` ; et le
  serveur, avec le daemon. La fiche reste entière. Le daemon doit connaître un type dès que la
  méthode le publie, sinon toute la cloche tombe. Les trois branchements lisent ou écrivent un seul
  objet, le relevé, et chacun tient en peu de code : un appel et deux options dans la clôture, deux
  paragraphes du skill de rétro, deux types d'alerte. Si le build déborde, la rétro, qui ne touche
  que du texte de skill, se détache la première.
- **Priorité.** P1, donnée par le plan de la milestone.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ lint, typecheck, vitest 3109/3109, test:scripts 52 suites |
| App cop1 | ✅ 755/755 |
| Revue adverse ezk-reviewer | ✅ GO (après une passe NO-GO corrigée) |
| Before / after (UI) | ✅ docs/pr-evidence/20261212140709314/cloche-before.png, cloche-after.png |
