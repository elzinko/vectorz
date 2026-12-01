---
composes: [ezk-commits]
applies: [documentation-guidelines/human-facing-lisibility, documentation-guidelines/next-step-affordance, development/acceptance-criteria-before-merge, token-economy/fiche-tient-dans-un-sprint]
name: ezk-backlog
layout_version: 5
argument-hint: "[help|init|list|add|groom|ready|next|plan|review|reconcile|ship|regen|aggregate|version]"
description: >-
  Suit le backlog de features/bugs d'un projet en markdown versionné, pour ne
  jamais les perdre entre worktrees ni entre sessions. A utiliser quand
  l'utilisateur demande « c'est quoi la suite / les prochaines features »,
  veut initialiser le suivi des features d'un projet, ajouter/noter une idée ou
  un bug (avec dédoublonnage), groomer une fiche vers la Definition of Ready
  (« elle est ready ? »), passer le backlog en revue (sanity check), demander la
  prochaine fiche tirable, regrouper des fiches, marquer une feature livrée,
  réconcilier le statut des fiches avec l'état réel des PRs mergées (merges faits
  hors du flux, ex. UI GitHub), (re)prioriser, cibler une version/jalon, dire où
  en est une version et la clore, ou voir l'état du backlog.
  Pilotable par sous-commandes : help, init, list, add, groom, ready, next,
  plan, review, reconcile, ship, regen, aggregate, version. A la
  première invocation dans un projet, INITIALISE la structure (dossier features/,
  sous-dossier done/, fichier de suivi index) ; ensuite charge le backlog trié
  par priorité en contexte de session. Format léger : une fiche markdown par
  sujet, front-matter YAML = source de vérité du statut, index régénéré. Se
  branche sur ezk-sprint (qui pioche la prochaine fiche) et
  ezk-commits. Si le repo a déjà sa convention (roadmap/, docs/specs…),
  l'épouser plutôt que d'en imposer une.
---

# ezk-backlog

**Avant d'agir, lis tes règles :** `ezk --root "$(git rev-parse --show-toplevel)" law show skill:ezk-backlog`. Elle affiche le texte complet des règles de ce skill que ta loi installée ne porte pas.

> **Pas `ezk-pr`.** Ici = pile de **fiches** (*quoi* construire). `ezk-pr` =
> stock de **PRs** (*comment* valider/merger). Intersection : `ship` /
> `reconcile` autour du done — objets différents (ADR-0022). **Intention** :
> `init` absorbe aussi la convention Validation (`docs/PR_VALIDATION.md` +
> template) aujourd'hui encore sur `ezk-pr init`.

Tu maintiens le **backlog d'un projet** en markdown versionné dans le repo : une liste
de features/bugs **stable, ordonnée par priorité, et qui ne se perd jamais** — ni entre
worktrees, ni entre sessions, ni quand une branche est abandonnée.

## Restitution humaine (MUST)

Toute réponse à l'humain (`list`, `next`, `review`, `reconcile`, `plan`, `help` avec
état) ouvre par **« En clair »** (≤ 3 phrases : où on en est / quoi faire / suite),
avant tables ou jargon (`DoR`, `ready`, ids seuls). Règle
[`human-facing-lisibility`](../../rules/documentation-guidelines/human-facing-lisibility.md).
Voir aussi [`docs/ezk-model-and-lisibility.md`](../../docs/ezk-model-and-lisibility.md).
**Chat** : Markdown seul — jamais `<details>`, `<summary>` ni HTML brut (le terminal les affiche
tels quels) ; le détail va en bas, sous un titre. Une fiche se cite par son **titre + lien**,
jamais par son id nu. Dans une liste, le lien reste sur l'id et le titre s'affiche à côté
(« Fiche cliquable » ci-dessous) ; hors liste, on cite par titre + lien.

**Fiche cliquable (MUST).** Dès que `list` / `next` / `review` / `reconcile` / `plan`
énumèrent des fiches, **l'id de chaque fiche est un lien** vers son fichier. Le chemin se
résout **là où l'humain lit** :
- **restitution en chat/CLI** (transitoire, lue depuis le terminal) → **relatif au cwd** :
  depuis la racine du projet, `[0050](features/0050-slug.md)` ;
- **index généré `features/BACKLOG.md`** (généré en local, non committé — ADR-0075) →
  **relatif à ce fichier** : `[0050](0050-slug.md)`, `[0000](done/0000-slug.md)` (jamais
  `features/…`, qui résoudrait `features/features/…`). C'est `regen` qui émet ces liens —
  l'index ne s'édite pas à la main.
Sans ce lien, l'humain ne peut pas ouvrir la fiche depuis la liste (règle
[`human-facing-lisibility`](../../rules/documentation-guidelines/human-facing-lisibility.md),
puce « Lists of file-backed items »).

## Et maintenant ?

La restitution se ferme par un bloc « Et maintenant ? » : 1 à 3 commandes, chacune avec une raison d'une ligne, la **suite logique** séparée des **pistes**. Le format est fixé par la règle [`documentation-guidelines/next-step-affordance`](../../rules/documentation-guidelines/next-step-affordance.md) : ne le recopie pas ici. Voici les successions d'`ezk-backlog`.

| Quand | Suite logique | Pistes |
|---|---|---|
| après `add` | `/ezk-backlog groom <id>` — la fiche naît « idée », elle n'est pas encore tirable | `/ezk-backlog list` — revoir le stock |
| après `groom <id>` | `/ezk-backlog ready <id>` — passer la porte « prête » quand les critères tiennent | aucune |
| après `ready <id>` accepté | `/ezk-backlog next --ready-only` — la fiche est tirable maintenant | `/ezk-sprint run` — la développer tout de suite |
| après `next --ready-only` | `/ezk-sprint run` — développer cette fiche | aucune |
| après `next --lot N` | `/ezk-sprint start --lot <ids>` — ouvrir le sprint, qui fige ce lot dans `SPRINT.md` | `/ezk-backlog groom <id>` — si le lot est incomplet ou sa tête bloquée |
| après `ship <id>` | `/ezk-backlog next --ready-only` — enchaîner sur la fiche suivante | `/ezk-backlog reconcile` — si des PRs ont été fusionnées hors du flux (ex. depuis GitHub) |
| `list`, `review`, `version`, `help` | aucun bloc | aucun |

## Préflight Skema (layout version) — à chaque commande

Avant `list` / `next` / `add` / `groom` / `ready` / `plan` / `review` /
`reconcile` / `ship` / `regen` (et après `init` pour confirmer) :

```bash
bash <skill>/scripts/check-layout-version.sh .
# → CURRENT=… INSTALLED=… PENDING=… STATUS=ok|behind|ahead|missing
```

- `STATUS=behind` → **propose** les migrations listées dans `PENDING` (lis
  `migrations/<id>.md`, résume, demande OK). N'applique **rien** sans accord.
  Helper mécanique pour 002 : `scripts/apply-002-readme-vs-backlog.sh`.
- `STATUS=ok` / `ahead` → continue normalement.
- `STATUS=missing` → enchaîne sur `init` si l'utilisateur veut un backlog.

Pattern réutilisable : **Skema** (*Skill Schema Migrations*) — voir
`migrations/README.md`. Version courante = `migrations/VERSION` (= `layout_version`
du front-matter de cette skill).

## Usage (sous-commandes)

`/ezk-backlog [sous-commande] [args]` — ou en langage naturel (« c'est quoi la suite ? »).

| Sous-commande | Effet |
|---|---|
| `help` (ou **sans argument**) | Affiche ce tableau d'usage + l'état du backlog s'il existe |
| `init` | Initialise le suivi : `features/` + `done/` + README curé + `BACKLOG.md` (helper `init.sh`) |
| `list` / `next` | Charge le backlog **trié par priorité** (P0→P3) en contexte de session |
| `add <description>` | Crée une fiche **après anti-doublon + cadrage** : vérifie qu'elle n'existe pas déjà, propose de regrouper / re-prioriser, fixe type & version (cadre via `product-brainstorming` si flou) |
| `groom <id> [--archi\|--no-archi] [--brainstorm\|--no-brainstorm]` | Fait mûrir UNE fiche vers la **DoR** (problème / valeur / critères, + les slots que le projet déclare dans `.vectorz/dor.yml`) par une **boucle guidée** : menu court de techniques (catalogue `groom-techniques.yml`), tu choisis, l'agent applique et re-propose ; l'architecte et le brainstorm en font partie — ne change pas le statut |
| `ready <id>` | **Gate DoR** : refuse si un slot manque (socle ou slot du projet) ; au vert passe la fiche en `status: ready` (la colonne — il n'y a plus de champ date `ready:`) + regen + commit |
| `next --ready-only` | Renvoie LA prochaine fiche **tirable** (ready, non-épic) — point d'entrée unique d'ezk-sprint / ezk-product-build (`next` seul reste l'alias de `list`) |
| `next --lot N` | Choisit le **lot** d'un sprint : N fiches **tirables** dans l'ordre du plan, tête bloquée signalée. Tend la ligne `sprint.sh start --lot` qui le fige dans `SPRINT.md` |
| `plan [set …]` | Persiste la **séquence décidée** (inter-sessions) dans `features/PLAN.md` (curé ; horizon proche et court) — distinct des buckets `priority` et du gate `ready`. Sans arg : affiche le plan. |
| `review [--delta]` | Sanity check du stock : rapport + propositions, arbitrage PO (jamais d'auto-modification) |
| `reconcile` | Croise les fiches **actives** avec les **PRs mergées** (via `gh`) → **propose** les fiches à `ship` (jamais de bascule auto). Détecte les merges hors-`ship` (UI GitHub, reviewer humain). Dégrade sans erreur si pas de remote/`gh`. |
| `ship <id> [#PR]` | Passe la fiche `shipped` en **une transaction** (`ezk backlog ship`) : `status` + `pr`, `git mv` vers `done/`, liens recalés, `BACKLOG.md` régénéré, entrée de `PLAN.md` barrée. Refuse sans rien écrire si un contrôle est rouge (`PORTFOLIO.md`, board, pilotage et runs ne sont plus committés : rien à y régénérer) |
| `regen` | Régénère `features/BACKLOG.md` depuis le front-matter des fiches. Les vues **non committées** (`PORTFOLIO.md`, données de la carte de la méthode) se construisent à part : `ezk views regen` (ADR-0055) ; mission control lit le reste par `ezk board show --json` |
| `aggregate [options]` | Grand ménage à la demande : cluster le stock actif (regrouper/splitter/épics), **propose** un rapport numéroté — jamais d'auto-modification |
| `version [list\|check\|close\|tag]` | Le niveau **version** : où en est chaque lot (champ `version:`), cohérence d'un lot, vérification qu'une version est complète (`close`), et la **coupe** (`tag` : étiquette locale, jamais poussée) |

> **Help** : invoquée sans sous-commande (ou avec `help`/`?`), affiche d'abord ce tableau, puis,
> si un backlog existe, son état trié par priorité. Sans sous-commande reconnue → traite la
> demande en prose (la skill reste pilotable naturellement).

**Outils : la commande `ezk`.** Ce skill appelle ses outils par `ezk`, installée sur le poste : il
marche depuis vectorz comme depuis un projet hôte. Une commande sur les fiches d'un projet reçoit
`--root "$(git rev-parse --show-toplevel)"`. `ezk` introuvable : installe-la une fois
(`cd <vectorz>/products/mega-city && pnpm link --global`), et ne conclus jamais que la méthode manque
au poste. Détail : [ezk depuis un projet hôte](../../docs/ezk-depuis-un-projet-hote.md).

## Comment ça s'« installe » dans un projet

La **skill elle-même est globale** : installée une seule fois dans `~/.claude/skills/`
(via le `install.sh` / cap global du repo), elle est dispo dans **tous** tes projets.
Tu ne « l'installes » donc pas par projet — ce qui se crée **par projet**, c'est la
**structure de suivi**, scaffoldée par `init` à la première invocation. Les upgrades
de layout passent par **Skema** (migrations proposées, pas un rescan manuel).

## Invariant n°1 — le backlog vit sur `main`, commité

La cause des pertes « entre worktrees », ce n'est pas le format, c'est de stocker le
backlog dans un fichier **non-commité** (scratch local à un worktree). Donc : le dossier
de suivi et son index sont **commités**, la référence vit sur `main`, et on lit « la
prochaine feature » depuis là (visible depuis n'importe quel worktree). Un éventuel
« sprint en cours » (genre `SPRINT.md`) peut rester éphémère par-branche — **mais la
liste des features, elle, est sur main**. Les comptes-rendus de session **commités**
vivent dans `docs/sessions/` (snapshot à la clôture via `ezk-archive run`).

## Layout par défaut (v2)

```
features/
  README.md            # guide humain CURÉ (marque layout_version) — pas l'index
  BACKLOG.md           # index/suivi auto-généré (id, titre, type, priorité, statut, PR)
  PLAN.md              # séquence décidée (curée) — horizon proche = prochaines N cartes
  20260810143052123_slug.md   # fiches ACTIVES (idea / ready / in-progress) — id horodaté AAAAMMDDHHMMSSmmm (fiche 0180)
  0002-autre-slug.md          # format historique 4 chiffres — toujours valide (bascule en avant, pas de renommage)
  done/                # fiches LIVRÉES (déplacées ici quand status: shipped)
    0000-vieux-slug.md
  feature-template.md
```

Chaque fiche commence par un **front-matter YAML = source de vérité** :

```yaml
---
id: 0002
title: Échec de connexion mobile invisible (caméra tourne, zéro erreur)
type: feature        # feature | bug | refactor | chore
priority: P0         # P0 | P1 | P2 | P3
product:             # obligatoire dans ce monorepo — vectorz | mega-city | … (ADR-0017 A14)
milestone:           # optionnel — jalon d'ordre (ADR-0017 A16), valeur libre propre au projet
version:             # optionnel — release ciblée, ex. "V1.1" (vide si non pertinent)
labels:              # optionnel — thèmes, en ligne : [a, b]
status: idea         # idea | ready | shipped | superseded | merged | split
blocked:             # optionnel — raison d'un blocage : un DRAPEAU posé par-dessus la colonne (une fiche peut être ready ET bloquée) ; un geste attendu du PO se nomme ici
pr:                  # ex. "#118" quand une PR existe
created: 2026-06-23
---
```

Puis le corps (cf. `templates/feature-template.md`) : **ouvre par « En clair »** (règle
`human-facing-lisibility`), puis Contexte/Problème, Proposition, Critères d'acceptation
(cases à cocher), **`## Comment vérifier`**, Notes. Le corps de PR **rendra cette fiche telle
quelle** ([ADR-0029](../../docs/adr/0029-fiche-est-le-document-pr-en-est-le-rendu.md)) —
écris-la pour être lue seule.
Statuts : 💡 idea · 🔵 ready · 🟠 in-progress · ✅ shipped · 🗑️ superseded · 🔀 merged · 🧩 split.

> ⚠️ **Garantis « En clair » + `## Comment vérifier` sur la fiche créée, même si le
> `feature-template.md` local du projet est antérieur à ADR-0029.** `init` **préserve** le
> template existant d'un projet déjà initialisé (il ne le ré-écrit pas) — donc ne t'y fie pas :
> ajoute ces deux sections à la fiche, template à jour ou non. *(La référence est unique :
> `templates/feature-template.md`. `init` signale l'écart avec le template local et donne la
> commande `cp` qui l'aligne — il ne l'écrase jamais.)*

> **Une seule source de vérité** : le **front-matter** de chaque fiche. L'index
> `BACKLOG.md` est **régénéré** (`regen`) — on ne l'édite jamais à la main.
> `README.md` est le **guide** du dossier (curé) ; il porte `layout_version`.

## Le statut `idea` — le cran « pas encore groomé » (Definition of Ready)

Tout ce qui arrive n'est pas une fiche **actionnable**. Une **direction**, une **question**
ouverte, une intuition à explorer = `status: idea` (pas encore `ready`). C'est le cran de
raffinement **d'avant le backlog** (l'« Icebox » Scrum / la colonne *Triage* de GitHub
Projects) : capturé **cheap** pour ne rien perdre, **sans polluer** la liste de travail
P0→P3. Le **grooming** (`groom <id>`, moteur `product-brainstorming`) le fait mûrir,
et le **gate `ready <id>`** le promeut en `ready` quand on le tire — c'est là
qu'on fixe problème/valeur/critères, pas à la capture (ADR-0016).

> **Rappel du gate (fiche 20261010114133469).** `ezk dor check <id>` ouvre sa liste de contrôle par :
> « tout ajout de comportement est une story, ou reçoit au moins un critère d'acceptation vérifiable
> avant le ship ». C'est le garde-fou du comportement greffé en cours de sprint (ex. des « filtres »
> ajoutés sans critère) : sans critère, rien ne le teste et un bug file jusqu'à la revue adverse. Il
> s'appuie sur la règle [`development/acceptance-criteria-before-merge`](../../rules/development/acceptance-criteria-before-merge.md) — pas un moteur de plus.

- `list` / `regen` **trient les `idea` à part**, sous l'actionnable (comme `blocked`) —
  ils ne comptent pas dans le flux P0→P3.
- `add` : si la demande est une **direction non mûre** plutôt qu'une fiche prête, crée-la
  directement en `status: idea` (au lieu de forcer une fiche `ready` creuse **ou** de tout
  brainstormer à froid maintenant). La priorité **situe** l'idée — on la demande, on ne
  l'invente pas.
- Volontairement **MVP** : un cran `question`/`spike` distinct est **différé** — un `idea`
  suffit pour l'instant.

## `init` — initialiser le suivi dans un projet

1. **Détecter une convention existante** (`roadmap/`, `docs/specs/`, `.lifefindsaway/`,
   GitHub Issues…). Si oui → l'épouser, **ne rien créer**.
2. Sinon, **scaffolder** via le helper de cette skill, à la racine du projet :
   `bash <skill>/init.sh [racine] [titre]` (crée `features/` + `features/done/` + `README.md` guide
   avec `layout_version` courant + `BACKLOG.md` + `feature-template.md`).
   Idempotent (n'écrase pas un `roadmap/` existant). Le `[titre]` de l'index s'écrit une fois,
   dans l'en-tête du README installé (`backlog_title:`) : voir [`regen`](#regen).
3. Commit `chore(features): init backlog`. Confirmer le chemin créé.

## Épouser une convention existante (NE PAS churner)

- **`roadmap/`** (ex. job-app : `roadmap.md` index + `backlog/` + `implemented/` + `adr/`)
  → opère DESSUS : `list` = `roadmap/backlog/*.md` triées par la table `roadmap.md` ;
  `ship` = `git mv` backlog→`implemented/` + retirer la ligne de `roadmap.md`.
- **`docs/specs/`, `.lifefindsaway/`, GitHub Issues…** → suis l'existant.
- Rien de tout ça → `init`.

Le but de la skill est la **discipline** (backlog commité, 1 fiche/sujet, statut unique en
front-matter, dossier `done/`, 1 PR/feature), pas un dossier précis.

## Liste unique + champ `product:` (monorepo vectorz — ADR-0017 A14 / fiche 0064)

Ce monorepo a **une seule** liste : `features/` à la racine. Le produit n'est plus
l'emplacement — c'est le champ front-matter **`product:`** (obligatoire ici :
`vectorz` | `mega-city` | …). Ids **continus et uniques** sur l'ensemble (actifs +
`done/`) ; `regen` warn si doublon. `PLAN.md` cite des ids nus (préfixe `mc-` legacy
toléré). `regen`, **sans titre** : le titre vient de `backlog_title:` dans l'en-tête de
`features/README.md` (voir [`regen`](#regen)) :

```bash
bash products/mega-city/bin/regen-backlog.sh .
```

Dans un **autre** repo qui aurait encore plusieurs dossiers de backlog, la règle
historique A13 (cwd le plus proche / demander si ambigu) peut s'appliquer — ce n'est
plus le cas de vectorz.

## Détail des sous-commandes

### `list` / `next` — « c'est quoi la suite ? »
1. Aucun suivi encore ? → `init`. 2. Localise le backlog. 3. Lis le front-matter de chaque
fiche **active** (hors `done/`), charge-les en contexte et **affiche-les triées par priorité**
(P0 d'abord), format court `Pn · id · titre · statut` (suffixe ` · vX.Y` si une version est ciblée).
`blocked` à part ; les `idea` **tout en bas** (non-groomées, hors flux P0→P3). Ne dump pas le contenu.

### `add <description>` — créer une fiche, SANS doublonner ni diluer le backlog

Avant de créer quoi que ce soit, **protéger la cohérence du backlog** (l'ordre des étapes compte ;
sur un backlog vide ou minuscule, les étapes 2-3 sont triviales — ne les sur-joue pas) :

1. **Clarté d'abord.** Si la demande est vague (une ligne floue, ni problème ni valeur claire),
   ne la marque PAS `ready` sans l'avoir cadrée. Deux issues : soit **cadrer** en invoquant
   **`product-management:product-brainstorming`** (problème réel, valeur, critères d'acceptation)
   puis revenir avec une description nette ; soit, si l'utilisateur veut juste **la garder**
   sans la cadrer maintenant, la **capturer telle quelle en `status: idea`** (le grooming
   viendra quand il la tirera). Saute cette étape si la demande est déjà précise.
2. **Anti-doublon.** Charge le backlog (fiches actives **+ `done/`**) et compare la demande aux
   fiches existantes **par intention** (pas juste par mots-clés). Si une fiche **équivalente existe** :
   - active → ne crée pas de doublon ; propose de l'**enrichir / re-prioriser** ;
   - `shipped` → signale-la ; ne rouvre que si c'est un **vrai** nouveau besoin (alors « suite de #id »).
   Montre la/les fiche(s) candidate(s) et **demande confirmation** avant de poursuivre.
3. **Regroupement.** Si la demande **recoupe partiellement** une/des fiche(s) (même domaine, ou
   sous-tâche d'un épic) → propose de **regrouper** (fusionner, ou rattacher comme sous-point/critère)
   plutôt que de multiplier les fiches. L'utilisateur tranche.
4. **Type, priorité, version.**
   - `type` ∈ {feature | bug | refactor | chore} — déduis, **demande si ambigu**.
   - `priority` ∈ {P0…P3} — **demande si absente**, ne l'invente jamais. Profite de l'ajout pour
     **proposer un re-classement** des priorités si la nouvelle fiche change l'ordre relatif (sans l'imposer).
   - `version` *(optionnel)* — si l'utilisateur cible un jalon (ex. `V1.1`), renseigne `version:` ; sinon laisse vide.
   - `evidence` *(optionnel)* — si la demande touche un **écran**, demande `before-after`
     (paire exigée) ou laisse `auto` (décidé par le diff à la PR) ; `none # raison` pour un
     sujet sans écran.
5. **Création.** Seulement maintenant : `id` = **horodatage `AAAAMMDDHHMMSSmmm`** (17 chiffres, ms, UTC),
   généré **inline** — aucune dépendance de script : en install globale *copy-mode* seul `SKILL.md` est
   déployé (`skillFolderFiles`), donc `add` porte lui-même la commande :
   `python3 -c 'import time; t=time.time(); print(time.strftime("%Y%m%d%H%M%S", time.gmtime(t)) + "%03d" % (int(t*1000)%1000))'`
   — **jamais `max+1`** (collisionne à coup sûr entre branches/sessions parallèles ; le timestamp se
   génère sans coordination, fiche 0180). *(Impl. de référence avec fallbacks `date`/`gdate`/`perl`,
   pour l'usage scripté dans le monorepo : `skills/ezk-backlog/scripts/mint-id.sh`.)* `slug`
   kebab court ; nom de fichier **`<id>_<slug>.md`** (underscore = séparateur id ↔ slug ; le slug
   reste en tirets). Fiche depuis `feature-template.md`, front-matter rempli (**`id: "<timestamp>"`
   entre guillemets** — 17 chiffres > `Number.MAX_SAFE_INTEGER` : non quoté, un parser YAML JS le
   corromprait en nombre ; `status: idea` (le gate `ready` le promeut plus tard, cf. étape 1) ; `created` = date du jour —
   demande-la si inconnue, ne l'invente pas). Puis `regen`. Commit `docs(features): add <id> <slug>`.
   *(Fiches historiques en `0001-slug.md` : inchangées, jamais renommées — les deux formats
   coexistent, l'outillage tolère 4 ou 17 chiffres.)*

### `groom <id>` — faire mûrir UNE fiche vers la DoR (ADR-0016, fiche 0056)

1. Charge la fiche ; identifie les slots **DoR** manquants — **problème** (contexte réel,
   reproduction si bug), **valeur** (pourquoi ça compte), **critères d'acceptation**
   (observables, vérifiables), **évidence d'écran** (`evidence:` — si la demande touche un
   écran, `before-after` ou `auto` motivé), et — si la fiche en référence — **dépendances
   externes** (repo hors monorepo, service, secret : chacune **constatée** accessible, avec une
   ligne datée « dépendance <nom> — accès constaté le AAAA-MM-JJ » dans la fiche ;
   rétro 2026-07-18, symptôme : une fiche ready dépendant d'un repo externe jamais vérifié),
   **plus les slots du projet** s'il en déclare (section suivante : `ezk dor show` les liste ;
   chacun a une section attendue dans la fiche, une question à trancher, une liste à balayer).
   **Fiche d'écran** : remplis la table « Données affichées et leur source » du gabarit, une ligne
   par donnée dessinée. Une donnée sans source publiée se signale dans la fiche : tu écris une
   dépendance (statut « à publier ») ou un retrait. Ce signalement ne bloque pas le passage à
   « prête ».
2. **Boucle de raffinement guidée** (fiche 20260825161522791). Au lieu d'un brainstorm libre,
   une boucle « propose, l'opérateur choisit, tu appliques, tu re-proposes ». Prior art : BMAD
   `advanced-elicitation` (50 méthodes, `methods.csv`) — voir le
   [rapport de benchmark](../../docs/benchmarks/2026-08-25-bmad-vs-ezk.md). Le catalogue est une
   **donnée** éditable : [`groom-techniques.yml`](groom-techniques.yml) (10 techniques).
   - **La config pré-règle le menu** (fiche 20261009104401282). Avant tout menu, lis
     `ezk --root "$(git rev-parse --show-toplevel)" config show`, ligne `grooming.techniques`.
     `menu` : la boucle ci-dessous, inchangée. `all`, `none` ou une liste d'ids du catalogue :
     applique ces techniques **sans afficher de menu**, avec ou sans opérateur ; `none` saute la
     passe de raffinement. `ERREUR` : arrête le groom et cite le message, sans deviner la technique
     voulue. Les slots du projet restent dus : une sélection qui ne les couvre pas ne les dispense
     pas de la DoR. Un paramètre donné à la commande (`--archi`, `--no-archi`, `--brainstorm`,
     `--no-brainstorm`) l'emporte sur la config pour sa technique.
   - **Menu court.** Propose 3 techniques (4 au plus), choisies sur le slot le plus faible :
     numérotées, une ligne chacune (titre + ce qu'elle va faire), plus `0 — terminer`. Si
     `ezk dor check <id>` nomme un **slot du projet** vide ou incomplet, propose d'office
     `slot-du-projet` : la technique de repli générique, qui reprend la `ask` et les `items` du
     slot déclaré (le catalogue ne peut pas connaître d'avance les slots d'un projet).
   - **Applique, remontre.** L'opérateur en choisit une. Applique-la à la section concernée, puis
     montre la section améliorée (avant, après).
   - **Valide.** « garder / retoucher / annuler ». N'écris dans la fiche que ce qui est gardé.
   - **Re-propose.** Un nouveau menu, sans les techniques déjà jouées, jusqu'à la
     **sortie explicite** (`0`, « ça suffit »). Sortir au premier tour est légitime : aucune passe
     n'est forcée, la fiche reste telle quelle.
   - **Sans opérateur interactif** : pas de menu, il bloquerait l'auto-groom. C'est le cas dès que
     personne ne peut répondre : appel d'un orchestrateur ou d'un run autonome (`ezk-product-build`,
     `ezk-pm`, `ezk-sprint` à l'intake sur une tête bloquée). Pour **chaque slot manquant** ou faible
     (le socle et les slots du projet), applique toi-même la technique la plus utile : une par slot,
     en une passe, et nomme-les dans ton compte rendu. Si la config pré-règle le menu (puce
     ci-dessus), ses techniques remplacent ce choix. Un slot qui ne se remplit pas sans arbitrage
     reste dit tel quel : la fiche n'est pas prête, et l'appelant retombe sur son checkpoint « aucune
     fiche ready ».
3. **Architecte et brainstorm** (fiche 20260812104022243). Deux techniques du catalogue APPELLENT un
   skill : `avis-architecte` → `engineering:architecture`, `brainstorm-cible` →
   `product-management:product-brainstorming`. Par défaut, l'architecte est proposé au menu quand la
   fiche est de type `feature` ou `refactor` ET porte une décision de structure (frontière de module,
   format ou contrat, dépendance) ; le brainstorm, quand le slot « problème » est faible. Les
   paramètres `groom <id> --archi` / `--no-archi` et `--brainstorm` / `--no-brainstorm` forcent la
   technique au premier menu, ou la retirent. Sans paramètre, c'est ton jugement. Le panel de
   challenge (fiche 0161) viendra comme une technique de plus.
4. Écris les enrichissements dans la fiche. **Ne change pas le statut** —
   c'est le job du gate.

### `groom-milestone <nom>` — groomer un lot d'un coup, avec rapport (fiche 20261015122120198)

Préparer une milestone, c'est groomer ses fiches une par une : fastidieux. Cette passe le fait **en
un geste**. Le script `ezk backlog groom-milestone <nom>` donne les deux faits ; toi, tu groomes.

1. **Sélection.** `ezk backlog groom-milestone <nom>` liste les fiches actives de la milestone :
   `~` à groomer (idées non bloquées), `!` à arbitrer par l'humain (bloquées / panel — elles
   **restent idée**, nommées avec leur raison), les prêtes déjà vertes. Il imprime aussi un
   **instantané** des statuts de départ : garde-le.
2. **Auto-groom.** Pour **chaque** fiche `~`, applique l'**auto-groom non-interactif** (section
   `groom <id>`, branche « Sans opérateur » : une technique par slot manquant). **Ne force jamais
   `ready`** — c'est le gate `ready <id>` qui promeut, fiche par fiche, quand les critères tiennent.
   Une fiche `!` : on ne la touche pas, elle attend l'humain.
3. **Rapport.** `ezk backlog groom-milestone <nom> --report --since "<instantané>"` rend le **delta** :
   prêtes (passées au gate) / toujours idée (+ raison) / découpées (filles ajoutées) / exclues
   (fermées sans livraison). Restitue-le en clair.

Garde-fou : la passe ne touche **qu'une** milestone (le script filtre), et rien ne passe `ready` sans
le gate. Best-effort : `ezk` absent → applique la règle à la main (sélectionne les idées de la
milestone, groome, nomme le delta).

Quand groomer : au moment de **tirer** la fiche (pas à la capture — une `idea` jamais
tirée ne mérite pas de grooming). Cadrer une demande floue à la création reste le job
d'`add` (étape 1).

### La DoR du projet — `.vectorz/dor.yml` (fiche 20260815080414006, ADR-0016 amendé)

Le socle (problème / valeur / critères + dépendances externes) est le même partout et vit ICI.
Un projet peut y **ajouter** des slots dans `.vectorz/dor.yml` (exemple : `.vectorz/dor.example.yml`
du dépôt vectorz) : un `heading` (la section attendue dans la fiche), une `ask` (la question à
trancher), des `items` (la liste à balayer — ex. les surfaces : doc, site, README, notes de
version), et un seuil de lot `health.min-ready`. **Absent = le socle seul, rien ne change.**

Frontière (ADR-0001) : le **script** range le mécanique, **toi** tu juges le fond.

| Commande | Ce qu'elle dit |
|---|---|
| `ezk dor show [--json]` | le socle, les slots déclarés et le seuil de lot ; `--json` = contrat `contracts/dor-show/` |
| `ezk dor check <id>` | pour chaque slot : section absente / vide / incomplète (item non mentionné) / OK — **code 1** si un slot manque **ou si le manifeste est invalide** (le message dit lequel : stdout = refus, stderr = manifeste cassé). Un item se cherche comme mot entier |
| `ezk dor health` | fiches tirables / pas prêtes ; **code 1** sous `health.min-ready` |

Depuis vectorz : `pnpm ezk dor …`. Ailleurs : le binaire `ezk` lié globalement, avec
`--root <projet>` si besoin. **Best-effort, jamais fatal** : si `ezk` est absent, lis
`.vectorz/dor.yml` toi-même et applique la même règle (la section existe, a du contenu,
mentionne chaque item).

### `ready <id>` — le gate DoR (bloquant)

1. Vérifie les slots DoR : les 3 de base (problème / valeur / critères) + le slot
   **conditionnel** dépendances externes (exigé seulement si la fiche référence un
   repo/service/secret hors du monorepo — ligne datée « accès constaté le AAAA-MM-JJ »),
   **puis les slots du projet** : `ezk dor check <id>` — s'il rend le code 1, c'est un
   **refus** et sa sortie dit déjà quel slot, quelle section, quel item. Juge ensuite le
   **fond** de chaque réponse : une section pleine de « oui » sans raison ne tient pas.
   **Un slot manque → REFUS motivé** (dis précisément quoi groomer) ; ne touche à rien.
   **Taille** : une fiche de plus de six critères, ou qui touche plus de deux surfaces (commande,
   serveur, écran, ADR), se découpe avant de passer, ou dit pourquoi elle reste entière (règle
   [`token-economy/fiche-tient-dans-un-sprint`](../../rules/token-economy/fiche-tient-dans-un-sprint.md)).
2. Au vert : passe la fiche en `status: ready` — c'est la colonne « tirable », il n'y a
   **plus de champ date `ready:`** (retiré par la migration 005 ; les dates historiques sont en note
   au bas des fiches), `regen`, commit `docs(features): ready <id>`.

Règles (ADR-0016 §2, amendé le 2026-09-30) : une fiche née via `add` (`idea`) n'est **pas présumée
ready** (pas `status: ready` = non tirable sans passage ici) ; **aucun grandfathering** des fiches
antérieures au gate ; `review` peut proposer la **révocation** d'un `status: ready` devenu faux
(retour en `idea`).

### `next --ready-only` — LA prochaine fiche tirable (point d'entrée unique)

**Ordre de parcours (0089) — PLAN.md d'abord.** Si un `features/PLAN.md` gouverne ce
backlog, l'ordre de travail vient de **LUI**, pas du tri priorité : la priorité est un
*seau* d'ex æquo, `PLAN.md` est la *séquence*. Pour obtenir l'ordre des ids **sans le lire
à l'œil** (doctrine ADR-0001), un helper déterministe existe **dans le monorepo mega-city** :
`ezk backlog plan-order <chemin/vers/PLAN.md>` → les ids **dans l'ordre du
document** (tous jalons confondus, quel que soit leur nom ; une entrée = puce commençant par
son id **ou** portant un marqueur `build|audit|ship|groom`). **Best-effort — jamais fatal** :
le helper vivant dans mega-city, dans **tout autre dépôt** où il est absent, **ne fais pas
échouer `next`** — lis le `PLAN.md` directement (au jugement) ou, à défaut, repli sur
`P0→P3 puis id`. Restreins aux ids **présents dans ce backlog**. **Sans `PLAN.md`**
du tout : tri `P0→P3 puis id`.

Parcours le backlog **dans cet ordre** et renvoie la **première fiche éligible** :
`status: ready`.

**Réponds toujours en deux parties** : (a) la fiche tirable (ou « aucune ») ET (b) la
**tête bloquée** — les fiches **`status: idea`** qui la **précèdent dans
l'ordre** (`PLAN.md` si présent, sinon la priorité) et sont sautées (et rien d'autre :
`blocked` et `in-progress` sont hors de ce signal — pas tirables par
nature, ne se groome-gatent pas à l'intake). **Ne saute jamais silencieusement une `idea`
de tête** : construire une fiche `ready` pendant qu'une `idea` **plus haut dans le
plan** attend est une inversion de séquence que l'appelant doit arbitrer (groomer la tête
d'abord, ou décision journalisée).

- Le type `epic` a été **retiré du modèle** (ADR-0017 A16) : plus de navigation épic. Les fiches
  se regroupent par **thème** (`labels: theme:`) et par **`milestone:`** ; le tirage reste `ready`,
  non bloquée, dans l'ordre du plan.
- Aucune fiche éligible → dis-le et **propose le groom de la fiche de tête** ; en run
  autonome, c'est le checkpoint bloquant « aucune fiche ready » d'ezk-product-build.
- **Seuil de lot** (fiche 20260815080414006, reprend la fiche 0100) : si le projet déclare
  `health.min-ready` dans `.vectorz/dor.yml`, lance `ezk dor health`. Sous le seuil (code 1),
  ajoute à ta réponse « seulement N fiche(s) tirable(s) pour un minimum de M » et **propose une
  session de groom** avant d'ouvrir un sprint. C'est un rappel, pas un refus : la soupape PO reste.
- **Soupape PO** : l'opérateur peut décider de tirer une fiche non-ready — décision
  explicite, **journalisée** (note dans la fiche + scratch de sprint).

**`backlog plan-head` (0097 → adapté 0064).** Sur la liste unique, `ezk --root "$(git rev-parse --show-toplevel)"
backlog plan-head` lit `features/` + le champ `product:` du front-matter : 1re carte
`ready` du plan, têtes bloquées, ids introuvables. Plus de routage cross-liste.

ezk-sprint et ezk-product-build passent par **ici**, ou par `next --lot N` qui applique les mêmes
règles à N fiches : aucune logique de gate réimplémentée en aval (test de séparabilité).

**Périmètre de version (ADR-0070).** Par défaut, `plan-head` ne regarde que la **version en cours** —
une version supérieure est écartée tant que les inférieures ne sont pas étiquetées. La soupape
`--all-versions` lève le périmètre. Détail : section « Le périmètre de version » ci-dessous.

### `next --lot N` — le lot d'un sprint (sprint backlog) et son incrément

**En clair.** `next --ready-only` tire **une** fiche. `next --lot N` en choisit **N** : le lot d'un
sprint. Les règles sont les mêmes : fiches prêtes seulement, ordre du plan, tête bloquée signalée,
aucune fiche sautée en silence. Le lot part ensuite dans `ezk-sprint start --lot`. C'est l'intake
d'ezk-product-build : il tire un lot de `--lot N` fiches par sprint, avec `next --lot` (défaut 1).

`ezk --root "$(git rev-parse --show-toplevel)" backlog plan-lot <N>` fait la sélection, dans l'ordre de
`<racine>/features/PLAN.md` (un autre plan se passe en argument). Il n'écrit rien. Il imprime :

- **le lot** : jusqu'à N fiches `status: ready`, ni épic ni drapeau `blocked:`, dans l'ordre du
  `PLAN.md`. Sans `PLAN.md` : `P0→P3 puis id` ;
- **« lot incomplet »** s'il y a moins de N fiches prêtes : le lot part quand même, plus court ;
- **la tête bloquée** : les fiches `idea` rencontrées avant que le lot soit plein. Groome-les
  d'abord, ou tranche par la soupape PO journalisée (même règle que `next --ready-only`) ;
- **les écartées** : une fiche prête passée parce qu'elle porte un drapeau `blocked:` ou est un épic.
  Un geste attendu du PO (une vidéo à tourner, un test sur une autre machine) se pose aussi en
  `blocked:`, qui nomme ce geste : la fiche reste prête. Les écartées bloquées par un geste
  humain forment la file du PO ; les épics écartés n'en font pas partie. Montre-la-lui à
  l'ouverture du sprint (rétro samplerz du 2026-10-03) ;
- **les prêtes hors plan** : avec un `PLAN.md`, une fiche prête absente du plan n'entre pas dans le
  lot, car la séquence, c'est le plan. Elle est listée : le PO l'y ajoute (`plan set`) s'il la veut ;
- **les introuvables** : ids du plan absents de `features/` ;
- **la ligne à copier** depuis la racine du projet : `bash <…>/sprint.sh start --lot <id,id…>`.
  Ajoute `--objective "<objectif>"` si tu veux nommer le sprint.

**Figer le lot, c'est `start --lot`.** `sprint.sh start --lot <ids>` (ezk-sprint) écrit le lot dans
`SPRINT.md`, une ligne par story : c'est le pointeur du sprint courant. `next --lot` ne fige rien et
ne modifie aucune fiche.

**L'incrément.** L'incrément d'un sprint, ce sont les fiches du lot passées `shipped`, donc leurs
squash-merges sur `main`. `sprint.sh close` le scelle dans `SPRINT.md`. Il n'existe pas d'objet
« sprint » persistant (ADR-0054, décision 8) : les fiches et l'historique git suffisent.

Hors du monorepo mega-city, le helper est absent : applique les mêmes règles à la main, comme pour
`next --ready-only`.

### Le périmètre de version — le tirage reste dans la version en cours (ADR-0070)

**En clair.** Par défaut, `next --ready-only` (`plan-head`) et `next --lot N` (`plan-lot`) ne tirent
que la **version en cours** : le train de versions se code **une version à la fois**. Avant, le
tirage suivait l'ordre du `PLAN.md` **sans regarder la version** — un lot pouvait proposer du v0.8
pendant que la v0.7 n'était pas finie. C'est corrigé par un filtre posé **avant** la sélection
(fiche 20261010215345931).

- **Version en cours** = le **plus bas lot qui ne porte pas encore son étiquette git** `vX.Y.Z`.
  Une version tout livré mais pas taguée **reste** en cours jusqu'au tag. « Taguée = validée par le
  PO », car pousser le tag est **son** geste.
- **En scope** : la version en cours **et les fiches sans `version:`** (petits correctifs hors train).
  **Écartées** : toute fiche d'une version **strictement supérieure** — signalées, jamais supprimées
  ni comptées « introuvables ».
- **Grooming inchangé** : `groom` / `ready` restent libres sur **n'importe quelle** version. On
  discipline le **tirage**, pas la préparation.
- **Soupape `--all-versions`** (bruyante) : `plan-head` / `plan-lot --all-versions` lève le périmètre
  et regarde au-delà, avec un avertissement. Décision à journaliser (fiche + scratch de sprint).
- **Deux fins de scope, aucun saut muet** : version en cours avec seulement des idées/bloquées →
  « groome la tête » ; version **tout livré mais pas étiquetée** → « coupe la version
  (`ezk backlog version tag --dry-run`, puis `ezk backlog version tag`) » pour débloquer la suivante.

Hors dépôt git ou sans étiquette : le calcul dégrade sans planter (la version la plus basse est « en
cours »). Les étiquettes sont lues en **local** (git les partage entre worktrees).

### `aggregate [options]` — le grand ménage à la demande (fiche 20260812104022240, ADR-0051)

Distinct de `review` (hygiène périodique, cadence bornée) : `aggregate` est le geste de
**restructuration délibéré**, lancé quand le stock a gonflé. Il **propose** ; le PO
**tranche** ; un geste séparé (`ezk backlog apply`, plus bas) **applique** — jamais d'auto-modification
(ADR-0001).

```bash
ezk backlog aggregate [--scope <all|<produit>|Pn>] \
  [--focus <merge|split|epics|dedup|reprioritize>] [--mode <script|llm|both>] [--proposals <fichier.json>]
```

- `--scope` restreint la passe : `all` (défaut, tout le stock actif), un `<produit>`,
  ou un seau de priorité `Pn`.
- `--focus` cible l'affichage sur un type de remaniement (`merge`, `split`, `epics`,
  `dedup`, `reprioritize`) ; sans arg, tout est montré. `split`/`reprioritize` ne sont
  **pas produits** par le moteur `script` : c'est le jugement du moteur `llm` — le dit sans planter.
- `--mode` choisit le moteur :
  - **`script`** (défaut) — clustering **mécanique et déterministe** sur `labels:`
    partagés (multi-appartenance) et 1er mot du titre.
    Rend toujours sa **couverture** (« N/M fiches taguées ») : jamais de crash sur
    des fiches sans tag, jamais de bascule silencieuse.
  - **`llm`** — le jugement par le sens est celui de **l'agent**, jamais du code (ADR-0051).
    Sans `--proposals` : imprime le **dossier** (fiches actives du scope : id, priorité, titre,
    labels) et le **format JSON** de la réponse. L'agent juge, écrit un tableau de propositions
    `{kind: merge|split, …, why}` dans un fichier, puis relance avec `--proposals <fichier>` : le
    script **valide** chaque proposition (id inventé, fiche déjà livrée ou close, résultante parmi
    les sources, `why` vide, recouvrement avec une proposition plus haute) — chaque rejet est
    **listé avec sa raison**, jamais abandonné en silence ; un fichier illisible est une erreur
    franche. Il rend ensuite les propositions valides, chacune avec son geste.
  - **`both`** — `script`, puis `llm`, puis le **croisement** : cluster confirmé par le llm ·
    cluster non retenu (faux positif possible) · proposition trouvée « par le sens seulement ».
- Chaque proposition nomme son **geste d'application** (`ezk backlog apply …`, prêt à copier)
  **sans l'exécuter** : `aggregate` n'écrit jamais rien.

#### Appliquer — `ezk backlog apply` (fiche 20260910231201744)

Après l'arbitrage du PO, un script applique (ADR-0001). C'est la transaction de `ship` (liens
recalés, entrée de `PLAN.md` barrée, un seul `git mv` vers `done/`, `BACKLOG.md` régénéré, retour
arrière au moindre échec), avec le statut `merged` ou `split` et la **provenance dans les deux sens** :

```bash
ezk backlog apply merge --into <résultante> <source>… [--dry-run]
ezk backlog apply split <source> --into <enfantA>,<enfantB>… [--dry-run]
```

- **Fusion** : chaque source passe `merged` (+ `merged_into`) et part dans `done/` ; la résultante
  reste active et cite ses sources (`merged_from`).
- **Découpage** : la source passe `split` (+ `split_into`) et part dans `done/` ; chaque enfant cite
  la source (`split_from`).
- La résultante (ou les enfants) doit **déjà exister** : créer une fiche, c'est `add`, avant l'apply.
- **Refus avant d'écrire** (code 1), toutes les raisons d'un coup : id inconnu, fiche déjà livrée ou
  close, résultante parmi les sources, découpage à moins de 2 enfants, liens cassés en hausse,
  entrée de `PLAN.md` laissée « à faire ». `--dry-run` décrit sans rien écrire.
- Ne committe ni ne pousse : le commit reste celui d'`ezk-commits`. `fiches:check` contrôle ensuite
  que la provenance se lit dans les deux sens.

### `review [--delta]` — le sanity check du stock (ADR-0016 §4, fiche 0071)

Deux modes, à **cadence bornée** :
- **complet** : après tout pivot structurant (ADR accepté qui invalide des fiches) et
  tous les **5 sprints** (défaut, réglable). Porte sur tout le stock actif
  (+ `done/` pour les doublons).
- **`--delta`** : avant les sprint plannings intermédiaires — uniquement les fiches
  modifiées depuis le dernier complet + le top P0/P1.

Contrôles (jugement LLM) :
1. **Validité** — la fiche est-elle encore vraie (code livré entre-temps, ADR
   postérieur qui contredit) ? **Appelle `reconcile`** pour le bras *mécanique* de ce
   contrôle (croiser les PRs mergées), en plus du jugement LLM (ADR-0018).
2. **Doublons / regroupements** par intention (même moteur que l'anti-doublon d'`add`).
   **Frontière avec `aggregate`** : au-delà de **40 fiches actives**, `review` **n'essaie
   pas** de dédoublonner en profondeur — il émet « stock actif = M (>40) → lance
   `aggregate` » et **s'arrête là** sur ce contrôle. Le dédoublonnage profond du stock
   entier appartient à `aggregate` (clustering outillé), pas au sanity-check périodique.
3. **Cohérence de l'ordre** P0→P3 sur l'ensemble (l'ordre relatif, pas juste les buckets).
4. **Staleness** — vieux `ready` jamais tirés → proposer rétrogradation en `idea` ou clôture.
5. **Cohérence épic/enfants** (ADR-0017) — épic `shipped` avec enfants actifs, épic
   `in-progress` aux enfants tous livrés, épic fourre-tout sans objectif livrable.
6. **Révocation** — `status: ready` devenus faux (le contexte a bougé depuis le gate).
7. **Cohérence des versions** — **lance `version check`** (bras *mécanique* : `version:` illisible,
   fiche parkée rangée dans une version, version rouverte, écart avec `PLAN.md`) ; le jugement LLM
   garde ce que le script ne voit pas : manque-t-il une fiche dans le lot ? y en a-t-il une hors sujet ?

Les **compteurs viennent du script** (`regen`, doctrine ADR-0001 — ne les recompte
jamais à la main) : fiches par statut, `ready`, création médiane des `ready`.
Sortie = **rapport + propositions numérotées** ; l'arbitrage est au **PO** — aucune
modification de fiche sans son accord explicite (jamais d'auto-suppression).

### `reconcile` — le statut des fiches ↔ l'état réel des PRs mergées (ADR-0018)

**Le problème.** `ship` est la **seule** commande qui passe une fiche à `shipped` — et elle
n'est appelée que par `ezk-sprint` (étape 10) et `ezk-pr` (`ship`). Dès qu'une PR est
mergée **autrement** (le PO clique « Squash & merge » dans l'UI GitHub, un reviewer humain
merge), personne n'appelle `ship` : la fiche reste `ready`/`in-progress` alors que le code est
sur `main`. Le `status` est un **cache** de la vérité GitHub (l'état *merged* de la PR), et
`reconcile` est son **rafraîchissement** — à cadence bornée, jamais sur `list`/`next`.

**Ce que ça fait.**
1. Liste les fiches **actives** (hors `done/`) — celles sans `pr:` posé
   sont les candidates prioritaires (une fiche `shipped` avec `pr:` n'est plus concernée).
2. **D'abord le guichet `ezk forge changes --merged`** (ADR-0061, fiche 20261013074251767) :
   si l'état est `off` (config `github: false`), dis « réconciliation sans objet : GitHub
   coupé par la config » et **arrête-toi** — aucun appel GitHub. Si `unavailable`, dis-le et
   retombe sur le mode local-only ci-dessous. Si `ok`, poursuis la lecture détaillée :
   `gh pr list --state merged --json number,headRefName,title,body,mergedAt` (fenêtre
   récente suffit ; `body` est nécessaire au repli LLM ci-dessous — sur un gros stock,
   ne le tirer qu'au besoin via `gh pr view <n> --json body` pour les candidats ambigus).
   **Rapproche** chaque PR mergée d'une fiche :
   - **mécanique** quand la branche porte l'id : convention `feat/<id>-<slug>` (ADR-0018) →
     l'id est dans `headRefName` (préfixe `\d+` avant le 1er tiret — 4 chiffres *ou* timestamp
     17 chiffres, fiche 0180). Match déterministe.
   - **jugement LLM** en repli (branches legacy sans id) : titre **et corps** de PR vs titre
     de fiche. Proposition seulement, jamais un match affirmé.
3. Sortie = **propositions numérotées** « fiche <id> semble mergée par PR #<n> (<branche>) →
   `ship <id> #<n>` ? ». **Ne bascule rien** : `reconcile` détecte/propose, **`ship`
   exécute** après accord PO (invariant `review` — aucune modification sans accord explicite).

**Dégradation local-only (sans erreur).** Pas de remote ou pas de `gh` disponible ⇒ dis-le
(« réconciliation PR indisponible — pas de remote/`gh` ») et **retombe** sur le jugement LLM
de `review` + le filet `ezk-archive`. C'est un **mode**, pas une panne.

**Qui l'appelle** (ADR-0018) : `ezk-sprint` à l'intake (avant `next`, primaire) ; `review`
(bras mécanique du contrôle #1) ; `ezk-pr` après un squash fait depuis l'UI GitHub.
Une seule brique, plusieurs appelants — aucun ne réimplémente le croisement.

### `ship <id> [#PR]` — la transition « livrée » (cible de `reconcile`)

C'est **la seule** commande qui fait passer une fiche à `shipped` (d'où l'importance de
`reconcile`, qui la propose quand un merge s'est fait hors du flux). Elle tient en **un seul
geste**, pas en une liste d'étapes à suivre de mémoire (fiche 20260830194601233) :

```bash
ezk --root "$(git rev-parse --show-toplevel)" backlog ship --pr '#<n>' features/<id>_<slug>.md [autres fiches du lot]
```

**Un autre dépôt que vectorz** (muti, samplerz… au même layout `features/` + `done/` +
`BACKLOG.md`) : la même commande, lancée depuis ce dépôt. `--root` vise la racine git du dossier
où tu la tapes. Tapée à la main, la forme courte suffit : sans `--root`, `ezk backlog ship` et
`ezk backlog regen` visent le dépôt git du dossier courant, et le disent.

Un `--root` relatif se lit depuis le dossier où tu tapes la commande. Les fiches se donnent
relatives au dépôt visé. Le reste ne change pas : mêmes contrôles, même retour arrière.
`BACKLOG.md` est régénéré dans **ce** dépôt, avec le titre déclaré par `backlog_title:` dans son
`features/README.md`. Seule l'option compte : une variable `EZK_ROOT` restée dans le shell ne
redirige pas les écritures.

La commande fait tout, dans l'ordre, **ou rien** :

1. **Front-matter** : pose `status: shipped` **et** `pr:`. En flux GitHub : le n° de PR `#<n>`
   (demande-le si inconnu, ne l'invente pas ; garde-fou n°1). **Livraison locale** (mode
   `github: false` / dépôt sans remote — fiche 20260916225506856) : **pas de PR à inventer**,
   `--pr 'local (<sha-du-squash>)'` (précédent : fiche 0183 shippée `local (main c45102b)`).
   Autre statut terminal : `--status superseded --pr 'superseded — <raison>'`.
2. **Un seul `git mv`** de `features/` vers `features/done/` — c'est ce déplacement qui sort la
   fiche du stock **actif** (donc de `list`/`next`/`reconcile` : une fiche dans `done/` n'est plus
   candidate, elle ne peut pas être re-tirée).
3. **Recale TOUS les liens relatifs** du markdown : sortants de la fiche, entrants, entre fiches du
   lot. Les liens sont lus comme `bin/check-links.sh` les lit.
4. **Régénère `features/BACKLOG.md`** (la fiche passe en « Livrées `done/` ») et **barre l'entrée de
   `PLAN.md`** (`~~…~~ — shipped #<n>`) : barrer un fait accompli, c'est ranger (ADR-0001). Rien
   d'autre à régénérer : `PORTFOLIO.md` et les données du board / pilotage / runs ne sont plus
   committés (ADR-0055).
5. **Refuse sans rien écrire** (exit 1) si les liens cassés augmenteraient, si l'entrée de `PLAN.md`
   ne peut pas être barrée (une ligne qui mêle plusieurs fiches est un jugement : à barrer à la
   main), ou si la fiche n'est pas directement sous `features/`. Un échec en cours de route remet le
   dépôt à l'état initial (exit 2). `--dry-run` montre le plan sans rien écrire.
6. **Commit** `docs(features): ship <id> #<PR>` (via `ezk-commits`, après `git add features`). La
   commande ne committe ni ne pousse.

**Où le ship se fait** ([ADR-0049](../../docs/adr/0049-ship-fiche-dans-la-pr-vues-post-merge.md)).
En flux PR, le ship d'une story est le **dernier commit de sa PR**, avant le merge :
`ezk-pr/scripts/ship-in-pr.sh add` lance la commande ci-dessus puis committe. La fiche arrive
en `done/` avec son code, quel que soit le canal de merge. Après un merge, `ship` ne sert plus
qu'au filet : une PR mergée **sans** son ship, que `reconcile` propose. Livraison locale
(`pr: false`) inchangée : squash local d'abord, puis `ship <id> local (<sha>)`.

**Filet** — `ezk board check` : signale toute
fiche `shipped` encore présentée comme à faire dans `PLAN.md` (et dans `PORTFOLIO.md` s'il traîne
en local). Reste utile pour un ship fait à la main ou hors flux.

**Conflit sur une vue committée.** `features/BACKLOG.md` est **sorti de git** (ADR-0075) : il ne
peut plus conflicter entre deux ships parallèles. La seule vue committée qui reste est
`features/PLAN.md` (curée) ; un conflit dessus se résout **à la main**. Jamais d'édition à la main
d'une vue générée.

`ship` **exécute** ce que `reconcile`/`review` ont **proposé** — jamais l'inverse (la
détection ne bascule rien seule ; l'arbitrage reste au PO).

### `version [list|check|close|tag]` — le niveau version (fiche 20260824204751403)

Le champ `version:` d'une fiche désigne son **lot de livraison** (`V0.3`). Cette sous-commande le
rend actif : tout se **calcule** depuis le front-matter (aucun objet milestone, aucun fichier de plus),
par un script déterministe (ADR-0001), jamais recompté à la main. Format attendu : `V<n>.<n>`.

```bash
ezk --root "$(git rev-parse --show-toplevel)" backlog version                # list : une ligne par version
ezk --root "$(git rev-parse --show-toplevel)" backlog version check [<X>] [--max <n>] [--no-plan]
ezk --root "$(git rev-parse --show-toplevel)" backlog version close <X>
ezk --root "$(git rev-parse --show-toplevel)" backlog version tag [<X>] [--dry-run] [--major] [--release-ok "<raison>"]
```

- **`list`** (défaut) — par version : fiches, livrées, à faire, prêtes, bloquées, intrus, et l'**état** :
  `en cours` · `à clore` (tout est livré, pas d'étiquette) · `livrée` (tout est livré **et** l'étiquette
  `vX.Y` existe) · `rouverte` (livrée, mais une fiche est revenue). Les fiches **sans** version sont
  comptées, jamais passées sous silence. Un **intrus** = une fiche parkée qui porte une version.
- **`check [<X>]`** — la cohérence d'un lot. **Erreurs** (code 1) : `format` (version illisible),
  `parkee`, `rouverte`, `plan-ecart` (`PLAN.md` range la fiche dans une autre version), `plan-ambigue`
  (une section du plan cite deux versions). **Alertes** : `bloquee`, `taille` (plus de 15 fiches à
  faire, calibrage provisoire), `plan-absente` (fiche de la version absente de sa section du plan).
  Il dit aussi ce qu'il **ne contrôle pas** : le séquencement (`depends:` n'est pas lu).
- **`close <X>`** — refuse (code 1) tant qu'une fiche reste à livrer, qu'une erreur de lot subsiste ou
  que `features/` porte des changements non commités. Sinon il déclare la version complète et
  **propose** `git tag -a vX.Y <HEAD>` puis `git push origin vX.Y`, **sans les exécuter**. L'étiquette
  vise `HEAD`, le commit dont les fiches ont été lues ; la proposition avertit si ce n'est pas la pointe
  de `origin/main`. `close` n'écrit rien : il renvoie vers `version tag` pour la coupe.
- **`tag [<X>]`** — la **coupe** : l'étiquette de version se pose sur ce qui a été livré depuis la
  précédente. Sans numéro, il en propose un (patch si tout est correctif, mineure sinon, majeure sur
  `--major`) ; `<X>` impose le numéro. `--dry-run` montre la coupe et le numéro **sans rien écrire** :
  il rend le code 1 s'il refuse, y compris quand il n'y a **rien à couper**. Sans `--dry-run`, il
  exige un verdict `ezk release` GO établi sur HEAD (soupape PO journalisée : `--release-ok "<raison>"`),
  une branche principale propre, puis écrit `version:` sur les fiches, committe et pose l’étiquette **en local**
  (réversible : `git tag -d`). Le `git push origin <étiquette>` reste un geste du PO.

Restitution : « En clair » d'abord (où en est la version, ce qui bloque), puis le tableau ou les
constats. Lance-le depuis un `main` à jour. `PLAN.md` n'est jamais modifié par cette sous-commande.

### `plan [set …]` — la séquence décidée, persistée entre sessions

Le problème : `priority` ne donne que des **buckets** (P0→P3) et `ready` n'est qu'un **gate**
booléen. La **séquence** effectivement décidée en `review`/planning (« d'abord 0043, puis 0017,
puis les bugs admin… ») ne vivait nulle part → perdue entre sessions. `plan` la
**fige** dans un fichier dédié.

- **Fichier** : `features/PLAN.md` — **curé** (le LLM rédige, le PO arbitre), **commité** sur
  `main` (comme le backlog). Son **contenu n'est jamais régénéré** par `regen` (ce n'est pas un
  index dérivé du front-matter, c'est une décision). En revanche le **lien** vers `PLAN.md`
  dans `features/BACKLOG.md` est **émis par `regen`** (quand `PLAN.md` existe).
- **Horizon** : la tête du plan = les **prochaines N cartes** (court, actionnable) — pas
  une encyclopédie de tout le stock. Une suite (« plus loin ») peut exister, mais rester mince ;
  les sections du plan portent des **intitulés libres** (par version, par chantier…), le parseur
  ne cherche aucun mot-clé imposé ;
  le détail vit dans les fiches.
- **Contenu** : une liste **ordonnée** d'entrées `‹id› — ‹intention en une ligne› ‹marqueur›`
  où le marqueur ∈ {`build` | `audit` | `ship` | `groom`} ; regroupées en **jalons** nommés si
  utile (ex. « A — finir 0005 », « B — bugs nav »). Daté en tête (« décidé le AAAA-MM-JJ »).
- **`plan`** (sans arg) : affiche `PLAN.md` (ou « aucun plan — lance `plan set` »).
- **`plan set …`** : met à jour la séquence **après arbitrage PO** (jamais d'auto-réordonnancement
  silencieux). Commit `docs(features): update plan`.
- **Rapport avec le gate** : `next --ready-only` **reste** le point d'entrée technique du tirage
  (ready + priorité). `PLAN.md` est la **vue humaine** de *quoi groomer/tirer ensuite* et *dans
  quel ordre* — il **guide** le prochain `groom`/`ready`, il ne **remplace** pas le gate. En cas de
  divergence : le gate `ready` prime pour *tirer maintenant*, la séquence `PLAN` prime pour *décider
  la suite*. `review` peut proposer de **réaligner** `PLAN.md` quand le stock a bougé.

### `regen`
Délègue au script **paramétré** de mega-city : `products/mega-city/bin/regen-backlog.sh
[racine] [titre]` depuis la racine du repo — il n'existe **pas** de `bin/` à la racine,
le script vit dans le produit (fiche 0072 — le MÊME script sert tous les backlogs, plus
d'« adaptation » manuelle). Il reconstruit `features/BACKLOG.md`
depuis le front-matter de **toutes** les fiches : colonnes
`# | Titre | Type | Prio | Statut | PR`, triées par priorité puis id, plus la
**colonne conditionnelle** (ADR-0017 A12) `Version` si au moins un `version:`. Section à part,
hors tri actionnable P0→P3 : « 💡 Idées (non groomées) ». (Le type `epic` est retiré du modèle,
ADR-0017 A16 : plus de colonne ni de section « Épics ».)
Le script émet aussi sur stdout les **compteurs déterministes** (par statut, `ready`,
création médiane des `ready`) — `review` les lit tels quels, le LLM ne
recompte jamais (ADR-0001 / ADR-0016 §5) — et un **warning d'intégrité** non
bloquant sur stderr : un id en double (collision structurelle).
**Titre de l'index** (sa ligne 1) : le `[titre]` passé, sinon la clé `backlog_title:` de
l'en-tête de `features/README.md`, sinon « Backlog features & bugs ». Un projet qui a
déclaré `backlog_title:` ne passe **jamais** de titre : sinon la ligne 1 change selon l'outil
qui régénère, et chaque PR parallèle se dispute cette ligne. vectorz déclare
« Backlog features & bugs — vectorz » : la liste unique couvre tous ses produits.
`init` et la migration 002 écrivent cette clé quand ils installent le README avec un titre ;
un README déjà là n'est jamais réécrit (une note dit la ligne à y ajouter). Valeur YAML entre
guillemets ou entre apostrophes ; entre apostrophes, une apostrophe s'écrit doublée.
DoD exécutable du script : `bin/test-regen-backlog.sh`.
**Ne touche jamais** à `features/README.md` (guide curé) : le script le lit, il ne l'écrit pas.

## Intégration

- **ezk-sprint** : à l'intake d'un sprint, ce skill fournit *la prochaine fiche tirable*
  (`next --ready-only`) ou *le lot du sprint* (`next --lot N`, que `start --lot` fige) — **précédée d'un `reconcile`** (rattraper les fiches mergées
  hors-`ship` avant d'en tirer une, ADR-0018) ; à la clôture, `ship`. ezk-backlog = le
  **quoi/où**, ezk-sprint = le **comment**. Convention de branche partagée : `feat/<id>-<slug>`
  (l'id rend le rapprochement fiche↔PR mécanique pour `reconcile`).
- **ezk-pr** : après un squash fait depuis l'UI GitHub, `reconcile` puis `ship` — sinon
  la fiche reste orpheline du merge (ADR-0018).
- **ezk-commits** : commits `chore(features): …` / `docs(features): …` ; 1 PR/feature.

## Garde-fous

- Ne jamais inventer une priorité, une date ou un n° de PR : demander si inconnu.
- Gate DoR **bloquant** : pas de tirage d'une fiche qui n'est pas `status: ready` — sauf soupape PO
  (décision explicite journalisée). Seul `ready <id>` pose ce statut.
- Une **direction non mûre** = `status: idea`, pas une fiche `ready` creuse (ne pas polluer l'actionnable ; groomer au moment de la tirer).
- **Avant tout `add` : anti-doublon obligatoire** — 1 sujet = 1 fiche ; regrouper plutôt que multiplier ; jamais de fiche creuse (cadrer via `product-brainstorming` si flou).
- Ne pas éditer `BACKLOG.md` à la main (toujours `regen`) ; ne pas laisser `regen` écraser le guide `README.md`.
- Préflight Skema : si `STATUS=behind`, **proposer** la migration — ne pas muter sans OK.
- Ne pas créer `features/` si le repo a déjà une convention → l'épouser.
- Le backlog est commité sur `main` ; un scratch de sprint peut rester par-branche.
- `reconcile` **propose**, il ne **ship** jamais tout seul (arbitrage PO) ; sans remote/`gh`
  il le dit et retombe sur le jugement LLM + `ezk-archive` — pas d'erreur (ADR-0018).
