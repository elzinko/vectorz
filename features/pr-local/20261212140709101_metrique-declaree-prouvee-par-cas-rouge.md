> 🗎 Rendu de la fiche [features/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md](../done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md)

# 20261212140709101 — Une métrique se déclare, et sa sonde se prouve par un cas rouge

**En clair.** Les rétros promettent des chiffres, comme « 0 lint rouge dû au JSON du compte rendu »,
mais rien ne les compte : le PO doit s'en souvenir. Cette fiche pose le premier étage du mesureur : une
métrique se déclare dans un petit fichier, et une sonde la compte dans git. Une métrique n'est acceptée
que si sa sonde trouve le symptôme dans un cas tiré d'un vrai incident, et ne le trouve pas dans un cas
sain.

**Si tu arrives frais.** L'[ADR-091](../../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md),
accepté le 2026-12-12, fait mesurer les promesses de la méthode par la méthode elle-même. Trois objets
s'empilent :

```text
sonde ───────────► métrique ──────────────► promesse
lit une source     une sonde réglée         une métrique + un seuil + une fenêtre,
(ici git)          pour un symptôme         posée sur une décision de rétro
```

Cette fiche livre les deux premiers. La promesse vient avec la fiche
[Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](../done/20261212140709207_promesse-de-retro-et-verdict.md).
Les mots sont définis dans le glossaire, en bas. Plus bas, un chemin qui commence par `src/`, `bin/`
ou `method/` part de `products/mega-city/`.

## Contexte / Problème

- **Des promesses que rien ne compte.** La rétro du 2026-12-09 a retenu cinq décisions, chacune avec
  une phrase de mesure ([capture](../../docs/captures/2026-12-09-retro-run-process-et-regles.md)). La
  première promet : « Sur les 5 prochaines clôtures de sprint, 0 lint rouge dû au JSON du compte
  rendu. » La deuxième promet « 0 dossier features/reviews/features/ dans le dépôt ». Aucun outil ne
  calcule ces chiffres. Le PO doit les juger de mémoire, et il a refusé ce rôle le 2026-12-12.
- **Le premier symptôme continue.** Depuis le sprint 107, chaque clôture laisse un commit qui
  reformate son compte rendu JSON après coup : `43d15745` (sprint 107), `1ba78c14` (sprint 108),
  `ccbaa174` (sprint 109), et `7b3ea961` le 2026-12-12 (sprint 110). La cause :
  `products/mega-city/bin/sprint-report.ts`, ligne 117, écrit `JSON.stringify(report, null, 2)`, et le
  lint du dépôt veut les tableaux courts sur une seule ligne.
  La correction est la fiche
  [Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint](../20261209213344236_compte-rendu-de-sprint-sort-formate.md),
  pas encore livrée.
- **Le deuxième symptôme est encore dans le dépôt.** Deux revues d'octobre dorment dans
  `features/reviews/features/`. Les commits `f0a5b0a9` (2026-10-05) et `807fdd95` (2026-10-06) les y
  ont mises. La correction est la fiche
  [Une revue se range toujours sous le numéro de sa fiche, même quand on lui donne son chemin](../20261209213344327_revue-rangee-sous-le-numero-de-sa-fiche.md).
- **Une sonde non prouvée ment.** L'essai du 2026-12-12
  ([brainstorm](../../docs/captures/2026-12-12-brainstorm-mesurer-la-methode.md)) cherchait une commande
  interdite par une règle. Chercher son texte la trouvait dans 443 sessions. Ne lire que les commandes
  vraiment lancées la trouvait dans 11. Le texte de la règle, injecté dans chaque session, gonflait le
  compte. Une sonde doit donc se prouver sur un cas connu avant de compter.

## Valeur

- **Pour le PO.** Une promesse devient un nombre, calculé par une commande, avec ses preuves : des sha
  de commits, des chemins de fichiers. Il les ouvre s'il doute. Il n'a plus à se souvenir.
- **Pour la suite de la milestone.** Les verdicts des promesses s'appuient sur ces métriques. Les
  sondes suivantes, comme `transcripts` ou `backlog`, se branchent sur le même port.
- **Pour la confiance.** Une métrique dont la sonde ne voit pas son cas rouge est refusée. Le piège
  des 443 sessions ne peut pas revenir en silence.

## Proposition

**1. Une métrique est un fichier.** Un fichier YAML par métrique, `products/mega-city/metrics/<id>.yml` :

```yaml
id: formatage-json-compte-rendu
en_clair: Les commits qui reformatent un compte rendu de sprint JSON après coup.
sonde: git
parametres:
  sujet: "^style(\\(|:)"
  chemins: ["docs/sprints/*.json"]
cas:
  rouge: cases/formatage-json-compte-rendu/rouge.json
  vert: cases/formatage-json-compte-rendu/vert.json
```

Un fichier de cas tient un instantané figé de la source, et la fenêtre où le compter. Le chargeur lit
le YAML avec `yaml` et le valide avec `zod`, comme les autres fichiers de la méthode. Il trouve le
catalogue à partir de son propre emplacement, comme `src/io/glossaire-show.ts` trouve
`method/glossaire.yml`. Un projet hôte mesure donc avec le catalogue de la méthode.

**2. Le port des sondes.** Dans `products/mega-city/src/core/`, un port pur. Une sonde a un nom, un
schéma de paramètres et une fonction. La fonction reçoit l'instantané, les paramètres et la fenêtre.
Elle rend `{ valeur, preuves }`, ou `{ sans_donnee: raison }`. Jamais un zéro faute de source.

| sonde | ce qu'elle compte | preuves |
|---|---|---|
| `git` | Les commits de la fenêtre, hors fusions, dans l'historique de la branche courante du projet visé. Un commit compte si son sujet suit `sujet` et s'il touche au moins un chemin de `chemins`. Le sujet est la première ligne du message. Il faut au moins l'un des deux paramètres. La date d'un commit est sa date de commit. | les sha |
| `fichiers` | Les chemins suivis par git qui suivent `motif`, au dernier commit avant la fin de la fenêtre. C'est une sonde d'état : elle voit l'état en fin de fenêtre. | les chemins |

Deux adaptateurs, dans `products/mega-city/src/io/`, lisent git et produisent l'instantané. Ils rendent
« sans donnée » quand l'historique ne couvre pas la fenêtre : le dossier n'est pas un dépôt git, un
clone superficiel est coupé avant le début de la fenêtre, ou aucun commit n'existe avant sa fin.

**3. La preuve par les cas.** Une fonction joue les deux cas d'une métrique. Le cas rouge doit compter
au moins 1. Le cas vert doit compter 0. `ezk mesure run` joue les deux cas avant de mesurer : une
métrique qui rate un cas est refusée. Un seul test vitest joue toutes les métriques du catalogue.
Ajouter une métrique ne demande donc aucun code de test.

**4. La commande `ezk mesure run`.**

```text
ezk mesure run <metrique> [--depuis AAAA-MM-JJ] [--jusqu-a AAAA-MM-JJ] [--json] [--root <projet>]
```

- Un nouveau domaine `mesure` entre dans `products/mega-city/ezk-manifest.yml`, sur le modèle de
  `dor` : un seul script, `bin/ezk-mesure.ts`, reçoit le verbe en argument. L'entrée porte
  `project: true`.
- Une ligne `mesure: methode` entre dans `products/mega-city/taxonomie.yml`. Elle est obligatoire : une
  commande du manifeste sans étage fait échouer `ezk help --json`, et la gate avec.
- La fenêtre se compte en jours, à l'heure locale, bornes comprises. Par défaut, elle couvre tout
  l'historique, jusqu'à maintenant.
- En texte, la commande imprime la phrase en clair, la fenêtre, la valeur et les preuves.
- En `--json`, elle imprime `{ metrique, en_clair, sonde, fenetre: { depuis, jusqu_a }, valeur, preuves }`.
  `depuis` vaut `null` quand la fenêtre part du début de l'historique. Sans donnée, `sans_donnee`
  remplace `valeur` et `preuves`.
- Codes de sortie : 0 quand la commande répond, « sans donnée » compris ; 1 pour une métrique inconnue
  ou refusée ; 2 pour une erreur d'usage.

**5. Deux métriques au catalogue.** Leurs cas viennent des vrais incidents.

| métrique | sonde et paramètres | cas rouge, compte au moins 1 | cas vert, compte 0 |
|---|---|---|---|
| `formatage-json-compte-rendu` | `git`, sujet d'un commit de style, chemins `docs/sprints/*.json` | les commits `43d15745`, `1ba78c14` et `ccbaa174`, des sprints 107 à 109 | `0f690c10` touche un compte rendu, mais n'est pas un commit de style. `cbbfe6d4` est un commit de style, sur `biome.json`. `d7d0d865` et `ea504b54` ne citent le formatage que dans leur texte. |
| `revue-dans-mauvais-dossier` | `fichiers`, motif `features/reviews/features/**` | l'arbre du 2026-12-11, avec les deux revues d'octobre sous `features/reviews/features/` | le même arbre, où ces deux revues sont rangées sous leur numéro : `features/reviews/<id>-<slug>/REVIEW.md` |

**6. Ce qui ne change pas.** Le mesureur de la fiche
[Mesureur d'outcomes métier + script d'append — l'évaluateur d'abord (contrat d'améliorabilité, MVP A)](../done/0044-mesureur-outcomes-script-append-mvp-a.md),
`tools/outcomes/`, reste en place. Ses deux métriques rejoindront le catalogue plus tard (ADR-091,
point 7). La couche du projet, `.vectorz/metrics/`, vient avec la fiche
[Un projet déclare ses métriques, et une métrique en compose d'autres](../20261212140709935_couche-projet-composition-metriques.md).
Ni promesse, ni verdict, ni journal ici.

## Critères d'acceptation

- [x] **Une métrique se déclare, ou elle est refusée en clair.** Le chargeur lit
  `products/mega-city/metrics/*.yml`. Il refuse, en nommant le fichier et le champ : un `id` qui
  diffère du nom du fichier, une phrase `en_clair` vide, une sonde inconnue, des paramètres que la sonde
  refuse, un fichier de cas absent. Un test couvre chaque refus.
- [x] **Sa sonde se prouve par ses deux cas.** Avant de mesurer, `ezk mesure run` joue le cas rouge,
  qui doit compter au moins 1, et le cas vert, qui doit compter 0. Sinon, la métrique est refusée avec
  le code 1, et le message nomme le cas raté. Un seul test joue toutes les métriques du catalogue.
- [x] **Les sondes `git` et `fichiers` sont pures.** Elles vivent dans `src/core/` et ne lisent ni
  disque ni git. Leurs adaptateurs vivent dans `src/io/`. Une source absente rend « sans donnée » avec
  sa raison, jamais 0. Un test le montre pour un dossier qui n'est pas un dépôt git, et pour un clone
  superficiel coupé avant la fenêtre.
- [x] **La commande répond en texte et en JSON.** `ezk help mesure` liste `run`. `--depuis` et
  `--jusqu-a` bornent la fenêtre, bornes comprises. `--json` rend la forme de la proposition. Les codes
  de sortie sont 0, 1 et 2, comme dit plus haut. `ezk-manifest.test.ts` compte `mesure run` parmi les
  commandes qui travaillent sur un projet désigné.
- [x] **Deux métriques réelles au catalogue.** `formatage-json-compte-rendu` et
  `revue-dans-mauvais-dossier` existent, avec les cas rouge et vert du tableau.
- [x] **Elles voient les vrais incidents.** Sur vectorz, du 2026-11-01 au 2026-12-11,
  `formatage-json-compte-rendu` compte 4 commits : `ccbaa174`, `1ba78c14`, `43d15745` et `df543278`.
  Au 2026-12-11, `revue-dans-mauvais-dossier` compte 2 chemins : les deux revues d'octobre.

## Comment vérifier

```bash
pnpm --dir products/mega-city test -- mesure
ezk --root . help mesure

# La taxonomie range le nouveau domaine, sinon `ezk help --json` échoue
t=$(mktemp -d)
ezk --root . help --json > "$t/help.json"; echo "EXIT=$?"
jq -c '.commandes[] | select(.domaine == "mesure") | [.verbe, .etage]' "$t/help.json"
# → EXIT=0, puis ["run","methode"]

ezk --root . mesure run formatage-json-compte-rendu --depuis 2026-11-01 --jusqu-a 2026-12-11
# → 4 commits : ccbaa174, 1ba78c14, 43d15745, df543278
ezk --root . mesure run revue-dans-mauvais-dossier --jusqu-a 2026-12-11
# → 2 chemins, les deux REVIEW.md rangés sous features/reviews/features/

# Une source absente n'est jamais un zéro
vide=$(mktemp -d)
ezk --root "$vide" mesure run formatage-json-compte-rendu --json > "$vide/r.json"; echo "EXIT=$?"
jq .sans_donnee "$vide/r.json"
# → EXIT=0, puis une raison en mots, par exemple « pas un dépôt git »

# Une métrique inconnue est refusée
ezk --root . mesure run inconnue; echo "EXIT=$?"
# → EXIT=1
```

## Glossaire

- **sonde** — un petit programme qui compte dans une source, ici git, sur une fenêtre de temps. Il rend
  le nombre et ses preuves.
- **métrique** — une sonde réglée pour un symptôme précis. C'est une déclaration en YAML, pas du code.
- **promesse** — une métrique avec un seuil et une fenêtre, posée sur une décision de rétro. Elle vient
  avec la fiche suivante.
- **cas rouge, cas vert** — deux instantanés figés. Le rouge contient le symptôme. Le vert ne le
  contient pas, ou seulement cité dans du texte.
- **instantané** — ce qu'un adaptateur a lu de la source : une liste de commits, ou une liste de
  chemins.
- **fenêtre** — la période où la sonde compte, du jour `--depuis` au jour `--jusqu-a`.
- **port, adaptateur** — le port est la forme pure d'une sonde, sans accès au disque. L'adaptateur lit
  la vraie source et la lui passe ([ADR-0003](../../products/mega-city/docs/adr/0003-moteur-bind-plan-pur-coquille-io.md)).
- **catalogue** — les métriques livrées par la méthode, dans `products/mega-city/metrics/`.
- **sans donnée** — la réponse d'une sonde qui n'a pas pu lire sa source. Ce n'est jamais un zéro.
- **mesureur** — l'outil de la méthode qui calcule les mesures. On le lance par `ezk mesure`.
- **lint** — le contrôle automatique du format du code (`pnpm lint`, outil biome). « Lint rouge » :
  il a trouvé une faute.
- **gate** — le contrôle complet du dépôt avant une intégration (`pnpm gate`).
- **clone superficiel** — une copie du dépôt qui ne garde que les derniers commits
  (`git clone --depth`). Les commits plus anciens y manquent.
- **milestone** — un groupe de fiches qui servent le même but, ici `promesses-mesurees`. Mission
  control l'appelle « objectif ».

## Notes / décisions

- **Dépendances.** Aucune : cette fiche ouvre la milestone. Les deux fiches de correction citées plus
  haut ne la bloquent pas : la métrique compte le symptôme, que la correction soit livrée ou non.
- **Précision : l'horloge vit dans la promesse.** L'ADR-091, point 1, range « une unité d'horloge »
  dans la métrique. Le modèle de la milestone la range dans la promesse, `promesse.fenetre.horloge`.
  Cette fiche suit le modèle : une sonde compte entre deux dates, et la promesse traduit ses clôtures
  ou ses jours en dates. Une même métrique sert ainsi une promesse en clôtures et une autre en jours.
- **Précision : au moins 1.** L'ADR écrit que la sonde doit compter 1 sur le cas rouge. Cette fiche
  demande au moins 1 : le cas rouge de `formatage-json-compte-rendu` compte 3 commits.
- **`df543278` compte aussi.** Ce commit du 2026-12-01 corrige le lint du dépôt, et reformate au
  passage cinq comptes rendus JSON. C'est le même symptôme, vu plus tôt. Il entre dans la valeur, pas
  dans le cas rouge.
- **Le sujet seul ne suffit pas.** `7b3ea961` dit « format the token sprint report json », pas
  « format the sprint N report json ». La métrique suit donc le type du commit et le chemin touché,
  jamais une phrase précise.
- **Limite : la sonde voit la correction, pas le lint rouge.** Un lint rouge jamais corrigé lui
  échappe. Le lint ne laisse aucune trace dans git ; le commit de formatage, si. C'est la meilleure
  trace disponible aujourd'hui.
- **Le nom.** L'ADR-091 prend pour exemple `lint-rouge-apres-cloture`. La métrique s'appelle
  `formatage-json-compte-rendu`, car elle compte les commits de formatage, pas le lint rouge lui-même.
- **Limite : une sonde d'état voit la fin de la fenêtre.** Un dossier fautif créé puis supprimé entre
  deux mesures échappe à `fichiers`. La sonde `git` le voit, par le chemin touché. Une métrique qui en
  a besoin choisira cette sonde-là.
- **Déjà là ?** Vérifié le 2026-12-12. `tools/outcomes/` reconnaît déjà les commits de formatage, par
  `classifyCommitMessage`. Mais il vit hors du paquet de la méthode, sans cas d'essai ni fenêtre, avec
  un registre ignoré par git. Dans `products/cop1/packages/quality-intelligence/`, `retro-metrics` et
  `improvement-kpi` calculent des scores, pas des sondes. Le port de métrique de
  l'[ADR-033](../../docs/adr/ADR-033-port-metrique-qualite-produit.md) n'existe pas
  dans le code : la fiche
  [Socle vertical — port de métrique + 1er adaptateur (couverture) + remontée build PR + silo](../0052-socle-metrique-port-adaptateur-silo.md)
  est une idée. Le port de cette fiche est celui que l'ADR-091 rend commun, à son point 7.
- **Le motif de chemin.** Le paquet n'a aucun outil de motif : ni minimatch, ni picomatch. Ici, `*`
  couvre un seul segment de chemin, et `**` plusieurs. Le build choisit comment l'écrire. Piste
  vérifiée le 2026-12-12 : Node fournit `path.matchesGlob`, présent depuis Node 20.17 et 22.5. Le poste
  tourne en Node 22.18, mais le dépôt accepte Node 20.0 (`engines`).
- **L'ancien contrat.** Cette fiche reprend une part de
  [Contrat d'améliorabilité v0.1 — texte, registre des surfaces, kit émetteur, extension ezk-backlog, première boucle fermée (MVP B)](../done/0165-contrat-ameliorabilite-v01-mvp-b.md),
  que le pilote découpe. La fiche
  [Le contrat d'améliorabilité devient infalsifiable : la méthode ne note pas ses propres améliorations](../20260813131259846_ameliorabilite-surfaces-gelees-gated-adr030.md)
  reste le recours si une triche est constatée.
- **Taille.** 6 critères, une surface : la commande. Le catalogue, le port et la commande vont
  ensemble : sans commande, une métrique ne se lance pas ; sans ses cas, elle ne mérite pas confiance.
- **Priorité.** P1, donnée par le plan de la milestone : tout le reste en dépend.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ lint, typecheck, 2958 tests, 52 suites de scripts |
| Revue ezk-reviewer | ✅ GO après correction du NO-GO |
| Before / after (UI) | N.A. — commande de la méthode, aucun écran |
