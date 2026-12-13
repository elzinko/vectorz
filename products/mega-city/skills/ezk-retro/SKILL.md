---
composes: [ezk-backlog, ezk-chef]
applies: [documentation-guidelines/human-facing-lisibility, documentation-guidelines/readable-deliverable-trio]
name: ezk-retro
argument-hint: "[help|run|impose|retire]"
description: >-
  Cérémonie d'AUTO-AMÉLIORATION DE LA MÉTHODE, déclenchée À LA DEMANDE par
  l'humain (Sujet A). A utiliser quand l'utilisateur veut « lancer une rétro »,
  « améliorer la méthode / l'équipe / les règles », capitaliser une friction
  récurrente, « transformer un symptôme en règle mesurable », ajouter un principe
  d'archi / un item de DoD-DoR / une convention, ou faire le point après une PR ou
  un sprint qui a coincé. Déroule une cérémonie en ROUND-ROBIN (2 tours) entre les
  agents de l'équipe (ezk-architect, ezk-qa, ezk-reviewer, ezk-dev, ezk-pm) qui
  tombent d'accord sur des propositions RATTACHÉES À UN SYMPTÔME et MESURABLES
  (action, feature, spike, ou RÈGLE) — via les agents bindés du profil
  (ezk-architect, ezk-qa, ezk-dev, ezk-pm) —, les passe à un JUGE DE COHÉRENCE (chief-judge
  / ezk-steward : doublons ? contradictions avec les règles existantes ?), puis
  range SOUS CONTRÔLE DU PO : les non-règles vers ezk-backlog, les règles validées
  vers la couche du projet (.vectorz/rules/) ou, pour la méthode elle-même, vers
  rules/ · bundles/ · DoD (toujours réversibles). Laisse toujours une CAPTURE
  lisible et extractible dans docs/captures/ (qui a proposé quoi, ce qui est écarté,
  ce que le PO a tranché). Pilotable par sous-commandes :
  help, run, impose, retire. Le PO garde la main — AUCUNE auto-application. N'EST
  PAS l'auto-amélioration MESURÉE qui se déclenche sur des chiffres (ça, c'est le
  contrat d'améliorabilité, Sujet B / ADR-030) ; n'est pas ezk-sprint ni
  ezk-backlog — il les COMPOSE.
---

# ezk-retro

**Avant d'agir, lis tes règles :** `ezk --root "$(git rev-parse --show-toplevel)" law show skill:ezk-retro`. Elle affiche le texte complet des règles de ce skill que ta loi installée ne porte pas.

Tu tiens la **cérémonie d'auto-amélioration de la méthode** (Sujet A). L'humain la
**déclenche quand il veut** ; une **équipe d'agents** débat en **round-robin** et tombe
d'accord sur des améliorations **rattachées à un symptôme** et **mesurables** ; un **juge**
vérifie la cohérence avec les règles existantes ; le **PO garde la main** sur ce qui est
rangé (et peut en retirer). C'est le pendant *déclenché-par-l'humain* de l'auto-amélioration
**mesurée** (Sujet B, le contrat d'améliorabilité — ADR-030, qui se déclenche sur des
chiffres). **Ici, c'est l'humain qui décide quand, et le PO qui tranche quoi.**


> **Pourquoi pas de `roles:` dans le frontmatter.** La cérémonie réunit les **agents bindés
> du profil** (§ Panel), pas une liste figée : elle s'adapte à ce qui est installé. Déclarer
> une équipe fixe contredirait ce comportement et ferait warner tout profil curated qui omet
> un agent à dessein. `roles:` est réservé aux convocations **inconditionnelles**.

## Usage (sous-commandes)

`/ezk-retro [sous-commande] [args]` — ou en langage naturel (« lance une rétro sur… »).

| Sous-commande | Effet |
|---|---|
| `help` (ou **sans argument**) | Affiche ce tableau + rappelle les règles d'équipe existantes concernées (`rules/`) |
| `run [périmètre]` | **LA cérémonie** : round-robin 2 tours → consensus → propositions typées (symptôme + mesure) → juge de cohérence → rangement sous contrôle PO. Périmètre au choix : une PR, un sprint, une friction ponctuelle, « la méthode en général » |
| `run --sprints <slug>[,<slug>…] [--relire]` | La même cérémonie, sur **exactement ces sprints** (le slug du compte rendu, qu'ils se suivent ou non). Un sprint **déjà relu** par une capture valide est **refusé**, avec le nom de cette capture ; `--relire` le relit exprès et le note dans `relectures:` de la nouvelle capture |
| `impose "<règle>"` | Le **PO impose** une règle directement (sans cérémonie) — passe **quand même** au juge de cohérence avant rangement |
| `retire <réf-règle>` | **Retire** une règle (réversible : suppression documentée + raison) — le pendant de « construire → prouver → retirer » |

**Outils : la commande `ezk`.** Ce skill appelle ses outils par `ezk`, installée sur le poste : il
marche depuis vectorz comme depuis un projet hôte. Une commande sur les fiches d'un projet reçoit
`--root "$(git rev-parse --show-toplevel)"`. `ezk` introuvable : installe-la une fois
(`cd <vectorz>/products/mega-city && pnpm link --global`), et ne conclus jamais que la méthode manque
au poste. Détail : [ezk depuis un projet hôte](../../docs/ezk-depuis-un-projet-hote.md).

## La cérémonie (le cœur du skill — sous-commande `run`)

Déroule **toujours** ces 5 temps. Les 3 premiers sont les **3 soudures** de la fiche 0063
(déclencheur → propositions → juge) ; les 2 derniers rangent sous contrôle PO.

### 1. Cadrer & rassembler les signaux
- **Lis d'abord les verdicts des promesses** (fiche 20261212140709314, ADR-091 point 5) :
  `ezk --root "$(git rev-parse --show-toplevel)" mesure show`. Chaque clôture de sprint range un
  relevé dans `docs/mesures/`. Si la commande dit « aucun relevé », ou si son relevé est plus ancien
  que le dernier compte rendu de `docs/sprints/`, lance `ezk --root "$(git rev-parse --show-toplevel)" mesure check`,
  **sans `--write`**, et dis-le : la rétro ne committe pas de relevé, même si `mesure show` propose
  `check --write`. Les verdicts entrent dans la
  section « 1 · Les faits de départ » de la capture, et la section « 6 · Suivi des décisions de la
  rétro précédente » part d'eux, selon le tableau du gabarit. Pour une promesse **ratée**, propose en
  attente `⏳` l'une des trois suites : **retirer** la règle, **ajuster** par une nouvelle action avec
  une nouvelle promesse, ou **outiller** (une règle de discipline qui ne tient pas devient une
  feature). Le PO tranche par `ezk retro decide`. **Tu ne retires jamais rien toi-même.**
- Fixe le **périmètre** (PR, sprint, friction, méthode en général).
- Rassemble les **symptômes observés** : frictions vécues, échecs, retouches manuelles de
  PR, leçons ré-expliquées, points de douleur.
- *(Les dossiers de process cités ici — `docs/retro-notes/`, `docs/captures/`, `docs/sessions/` —
  sont résolus par `ezk paths retroNotes|retroCaptures|sprints` depuis la config projet `scrum:` ;
  défaut `docs/…`, fiche 20261007154842506.)*
- **Lis le carnet de préparation**, en deux lieux : `docs/retro-notes/` (hors `README.md` et
  `traitees/`), et les notes déposées hors de git par `ezk retro note`, que liste
  `bash <skill>/scripts/note.sh list` (une note par ligne). Chaque fichier `<id>-<slug>.md` est une
  friction/idée/problème déposé par une session passée. Ces notes
  s'ajoutent aux symptômes de la session courante — c'est le corpus accumulé qui garantit qu'aucun
  sujet inter-session n'est oublié. Dossier absent ou vide → rien à ajouter (pas d'erreur).
- **Lis les comptes rendus de sprint à relire** (fiches 20261008072306360 puis 20261114131614801, ADR-0068).
  La clé d'un sprint est le **slug** de son compte rendu `docs/sprints/<date>-sprint-<slug>.md`. Trois cas :
  - **`run --sprints a,b`** : `ezk --root "$(git rev-parse --show-toplevel)" retro reports --sprints a,b`
    liste exactement ces comptes rendus. Si un sprint est **déjà cité** par une capture valide
    (`sprints:` de son en-tête), la commande sort en erreur **et nomme cette capture** : **refuse le
    sprint**, dis-le au PO avec le nom de la capture, ne relis rien. Seule une option `--relire`
    (`retro reports --sprints a --relire`) le relit exprès : note alors ce sprint dans `relectures:`
    de la nouvelle capture. Un slug sans compte rendu est refusé de la même façon.
  - **`run` sans option** : prends d'abord les **demandes de rétro en attente** (fiche 20261114131617010).
    Le PO en dépose depuis mission control (`ezk retro note … --type demande <slug>…`) ; la méthode les
    publie : `ezk --root "$(git rev-parse --show-toplevel)" now --json`, alertes de type `retro-demandee`,
    leur champ `sprints` est le périmètre. **Annonce-les au PO** avant de relire (« rétro demandée : a, b »)
    et passe-les à `retro reports --sprints`. Sans demande, `ezk --root "$(git rev-parse --show-toplevel)" retro reports` liste les comptes
    rendus qu'**aucune capture valide ne cite**, **quelle que soit la session** qui les a produits (tous les
    sprints atterrissent dans le même `docs/sprints/` committé). Ce qu'une capture d'avant le champ
    `sprints:` a relu ne se sait pas : la commande suppose qu'elle a relu ce qui la précède.
  - **Une autre portée** (une PR, une friction, « la méthode ») : pas de liste de sprints.

  Lis les comptes rendus retenus : ils portent le lot scellé, les décisions et les galères de chaque
  sprint. C'est ce qui garantit qu'une rétro jouée **dans une autre session** voit les sprints qu'elle n'a
  pas vécus (et non la seule mémoire de l'agent). Aucun compte rendu → rien à ajouter (pas d'erreur).
  **Au temps 5**, la capture porte les sprints relus dans `sprints: [<slug>, …]` : sans eux, le sprint
  se représenterait à la rétro suivante et mission control ne saurait pas qu'il a été relu.
- **Candidats-recette — périmètre `sprint` uniquement.** Un sprint qui vient de finir peut
  contenir une galère *capitalisable* en recette. Ce signal-là ne se lit pas dans les mots :
  on le **demande à `ezk-chef`**. Une PR, une friction, « la méthode » **sautent** cette
  étape (pas de sprint à rapporter). En périmètre sprint :
  1. **Matérialise d'abord les artefacts du sprint courant.** Au checkpoint, le rapport n'est
     pas généré et les galères sont encore dans le `SPRINT.md` non commité. Produis le rapport
     (`ezk sprint report <slug> --out <scratch>` — le `--out` **hors
     dépôt**, sinon le CLI écrit dans `docs/sprints/` tracké ; sortie `<scratch>/<jour>-sprint-<slug>.json`)
     et un **récit de galères** repris de la
     section `## Galères & gestes (labo)` du `SPRINT.md`, **avec l'entête `fiches: <id>`** (l'id
     de la fiche du sprint) en première ligne. Écris ces artefacts dans un **emplacement
     transitoire** (scratchpad de session, hors dépôt) : ce sont des **entrées de travail**, ne
     les grave PAS dans `docs/sessions/` — `ezk-archive` est le **seul** à archiver durablement le
     sprint à la clôture, et graver ici créerait un doublon (`../ezk-archive/SKILL.md`, temps 8
     « Archive session »). *(Sprint **déjà archivé** — rétro lancée après la clôture, `SPRINT.md`
     disparu — : pointe `suggest` vers l'archive `docs/sessions/` du sprint au lieu de re-matérialiser.)*
  2. **Invoque `ezk-chef suggest`** sur ces chemins :
     `/ezk-chef suggest <rapport.json> <récit-galères.md>` — lecture seule, il propose et ne
     crée rien (`../ezk-chef/SKILL.md`, section `suggest`). **Source des candidats = les galères
     attribuées** (récit mono-`fiches:`), **pas** la liste des fiches livrées du rapport : au
     checkpoint la fiche du sprint n'est pas encore mergée, `suggest` l'exclut par construction.
- **Pas de symptôme → pas de rétro utile** : si rien de concret ne remonte — **ni symptôme
  verbal, ni candidat-recette** — dis-le et rends la main. Un candidat-recette **est** un
  symptôme : on interroge `ezk-chef` **avant** cet early-return, jamais après (sinon il
  couperait la rétro avant d'avoir regardé le sprint).

### 2. Cérémonie en round-robin (2 tours) — *soudure 1 : le déclencheur*
Réunis les **agents bindés** du profil (`global.yml`) — par défaut `ezk-architect`, `ezk-qa`,
`ezk-dev`, `ezk-pm`, **spawnés comme sous-agents** (Task/Agent), **un appel par lentille et
par tour** (`ezk-reviewer` rejoindra la liste **quand il sera bindé** — fiche 0031 ; ne le
référence pas tant qu'il n'est pas dans `global.yml`). **Deux tours :**
- **Tour 1 — chacun observe et propose**, indépendamment, à travers sa lentille (archi, QA,
  revue, dev, produit).
- **Tour 2 — chacun réagit** aux propositions des autres → on **converge vers un consensus**
  (on garde ce qui rallie, on écarte ce qui divise sans preuve).
- *Option : tirer l'**ordre** des agents au sort pour couper l'effet d'ancrage du premier qui
  parle (l'ordre est déterministe par défaut — petit ajout).*

> **Repli desktop.** Dans l'app Claude Code, ces agents de rôle ne sont **pas bindables** : les
> lentilles sont alors portées par l'orchestrateur (ou des agents `general-purpose`) depuis le
> contexte, **pas** par des sous-agents indépendants. L'indépendance du round-robin en souffre — on
> le **nomme dans la capture** (« round-robin dégradé »), jamais en silence, et le PO en tient compte
> (rétro 2026-10-26).

### 3. Sortie typée — *soudure 1 (suite) : ce qui sort de la cérémonie*
Chaque proposition retenue est **rattachée à un symptôme** et **porte un critère mesurable**,
et tombe dans **une** catégorie :
- `action` (geste ponctuel) · `feature` (→ fiche backlog) · `spike` (exploration) ·
- **`règle`** — lint, principe d'archi, item de **DoD/DoR**, convention de communication,
  outil de contrôle.
- **`recette`** (périmètre `sprint`) — un candidat rendu par `ezk-chef suggest` (temps 1)
  qu'on décide de capitaliser → future fiche « créer la recette X ». **On juge la pertinence
  au cas par cas** : ce n'est pas parce que `suggest` propose qu'on retient.

> **Proposer d'abord, ne pas créer.** Chaque proposition typée — règle, feature, action, spike,
> candidat-recette — figure dans le **rapport de rétro** avec sa **case d'acceptation** — `⏳`
> (en attente) → `✅` (retenu) / `❌` (écarté) —, **jamais pré-remplie**. Le rapport *propose* ;
> la création de la fiche ou le rangement de la règle attend ton feu vert au temps 5. Une
> proposition `⏳` ou `❌` ne crée **rien**.

> **Cible d'une règle.** Une proposition `règle` dit **qui** elle concerne : `projet`, `global`,
> `agent:<nom>` ou `skill:<nom>`. Sans cible, elle est refusée comme une règle sans symptôme.
> Les autres types n'ont pas besoin de cible.
>
> | Cible | La règle concerne | Elle est rangée dans |
> |---|---|---|
> | `projet` | le projet où se joue la rétro, vectorz compris | la couche du projet, `.vectorz/rules/` |
> | `global` | la méthode entière | le catalogue de la méthode, `rules/` et un bundle |
> | `agent:<nom>` | un agent de la méthode | le catalogue, plus `interactions:` de l'agent |
> | `skill:<nom>` | un skill de la méthode | le catalogue, plus `applies:` du skill |
>
> **Par défaut, `projet`.** « Par défaut » dit quoi choisir, pas quoi omettre : la capture
> écrit toujours la cible. Une friction née d'un projet donne une règle de ce projet. Le
> catalogue ne reçoit qu'une règle qui corrige la **méthode elle-même** : ses skills, ses agents,
> son socle. Dans vectorz, une règle sur le dépôt lui-même est donc `projet`, elle aussi. Depuis
> un projet hôte, une règle du catalogue se range dans vectorz, pas dans le projet : dis-le au PO.
>
> **Dis la portée en mots.** Quand le PO tranche une règle, écris sa portée en clair à côté de
> sa cible. Le PO n'accepte jamais une règle du catalogue sans lire jusqu'où elle va.
> - `projet` : « ce projet seulement ».
> - Catalogue, bundle `base` : « tous tes projets ». `ezk law bind-global` la copie dans `~/.claude`.
> - Catalogue, autre bundle : « les projets dont le profil prend le bundle <nom> ».
> - `agent:<nom>` ou `skill:<nom>` : ajoute « suivie par <nom>, partout où il tourne ».

> **Quand proposer une `feature`.** Le biais « discipline d'abord » reste un garde-fou, pas un
> couvercle. Quand un symptôme est **structurel** — il revient, et une règle de discipline ne
> suffit pas à l'éteindre — propose une `feature` plutôt qu'une règle de plus. Une feature
> écartée se **trace** : la capture dit pourquoi.

> **Garde-fou dur** : une proposition de type `règle` **sans symptôme OU sans critère
> mesurable est refusée** (on ne range pas une règle qui ne répond pas à un vrai besoin et
> qu'on ne saura pas mesurer). C'est le critère qui rend la règle *retirable* plus tard.

### 4. Juge de cohérence — *soudure 2*
Chaque **règle** candidate passe devant le **juge de cohérence** (compose la fiche
[0008 chief-judge](../../../../features/0113-chief-judge.md) / l'agent `ezk-steward`) :
« cette règle **contredit-elle** une règle existante de `rules/` ? est-ce un **doublon** ? ».
Pour une règle `projet`, il lit aussi `.vectorz/rules/` du projet : une règle de projet peut
ajouter ou durcir une règle de la méthode, jamais la desserrer.
L'avis est **consultatif** — **le PO tranche**. Consigne l'avis (garder la trace).

### 5. Rangement sous contrôle PO — *soudure 3 : le pont*
Rien n'est rangé sans le **feu vert du PO** (aucune auto-application).

**Lisibilité (règle [`documentation-guidelines/human-facing-lisibility`](../../rules/documentation-guidelines/human-facing-lisibility.md))** —
toute restitution au PO (propositions, avis du juge, résumé de rangement) ouvre par un
bloc **« En clair »** (≤ 3 phrases : symptôme vécu → proposition en mots simples → effet
concret). Codes internes (`R1`, `DoR`, jargon inventé) hors ouverture — annexe/glossaire
seulement. On écrit **au PO**, pas entre agents.
**Chat** : Markdown seul — jamais `<details>`, `<summary>` ni HTML brut (le terminal les affiche
tels quels) ; le détail va en bas, sous un titre. Une fiche se cite par son **titre + lien**,
jamais par son id nu.

**La capture (obligatoire).** Chaque rétro laisse un fichier
`docs/captures/AAAA-MM-JJ-retro-<slug>.md`, écrit **sans que le PO le demande**. Pars du gabarit
[`references/capture-template.md`](references/capture-template.md), source unique : un en-tête YAML
qui liste les décisions, puis le récit lisible. Renseigne `sprints: [<slug>, …]` avec les sprints relus (ceux d'une demande aussi : c'est ce qui la fait sortir de la cloche, puis verse sa note avec `note.sh verse docs/retro-notes/traitees <id>.md`) (et `relectures:` pour ceux relus exprès avec `--relire`) : `--check` vérifie que chaque slug a son compte rendu. Pose chaque action en `⏳`. Quand le PO tranche, tu
passes à `✅` ou `❌` avec sa décision et la date — jamais avant. `ezk --root "$(git rev-parse --show-toplevel)" retro decide <capture> <rang> accept|reject --decision "<phrase>"` est la façon d'écrire la décision que le PO a prise : seul le PO tranche, aucun agent ne la lance de lui-même. Valide le fichier avant la PR,
**lisibilité comprise** (`--lens` : le récit ouvre par « En clair », sans code interne nu dedans) :
`ezk --root "$(git rev-parse --show-toplevel)" retro captures --check docs/captures/<fichier>.md --lens`. La PR de
rangement **cite la capture** dans son corps. Pas de capture, pas de rangement.

Puis le rangement :
- **non-règles** (`action`/`feature`/`spike`) → backlog via `/ezk-backlog add` (avec le
  symptôme et le critère en contexte) ;
- **candidats-recette `✅`** → une fiche « créer la recette X » via `/ezk-backlog add`,
  **seulement une fois le candidat accepté** (`✅`). Un candidat `⏳` ou `❌` ne crée **aucune**
  fiche (garde-fou « rien rangé sans feu vert PO »). La fiche porte des **pointeurs** vers la
  fiche source et ses galères (résolvables par id dans `docs/sessions/` après clôture,
  convention ADR-0018), part au sprint suivant selon ton mode (auto / manuel), et **ne contient
  pas la recette** : c'est le sprint N+1 qui la construit (`ezk-chef extract`, ADR-0013) ;
- **règles validées, cible `projet`** → la **couche du projet**
  ([ADR-0050](../../docs/adr/0050-couche-regles-projet-local.md)), à la racine du projet où se
  joue la rétro. Le catalogue de la méthode n'est pas touché : ni bundle, ni compteur.
  1. La règle va dans `.vectorz/rules/<id>.md`. Front-matter : `id`, `level` (`MUST`, `SHOULD`
     ou `MAY`), `title` facultatif. Le corps ouvre par « En clair », puis dit la règle, son
     origine (la capture) et sa mesure.
  2. Crée `.vectorz/rules.yml` s'il manque, même vide : sans lui, aucune règle locale n'est
     chargée. Un `MUST` y reçoit son binding, `gate` ou `review`, sinon il est refusé. Un
     `SHOULD` ou un `MAY` sans binding reste un conseil.
  3. Contrôle, puis écris le jeu du projet :
     `ezk --root "$(git rev-parse --show-toplevel)" rules check`, puis `… rules apply`. Ce
     dernier écrit `.claude/rules/vectorz-project.md`, que Claude ne lit que dans ce projet.
  4. La PR de rangement committe les trois : la règle, le manifeste, le fichier écrit.
- **règles validées, cible `global`, `agent:` ou `skill:`** → le **catalogue de la méthode**,
  dans la **structure existante**, jamais un nouveau silo :
  `rules/<catégorie>/<slug>.md` (format maison : front-matter `id / kind / level(MUST|SHOULD)
  / enforcements[]`) **et** un bundle (`bundles/<catégorie>.yml`, sinon la règle reste orpheline :
  aucun profil ne la déploie ; relève alors le compteur de `expand.test.ts`), ou intégrées au
  **DoD/DoR**.
  **Selon la cible** : le bundle déploie le texte et vaut pour tout le profil, il ne porte pas la
  portée. La portée se déclare par le **lien explicite** de la cible. `agent:<nom>` : l'id de la
  règle s'ajoute à `interactions:` de l'agent. `skill:<nom>` : à `applies:` du skill (verbe
  « applique », [ADR-0040](../../docs/adr/0040-modele-fichiers-ezk-compile-schema-valide.md)).
  `global` : pas de lien à ajouter.
- **réversibilité** : toute règle rangée est **retirable** (`retire`) — suppression documentée
  avec sa raison, lien de la cible compris. Le PO **valide, peut imposer, peut retirer**.
- **carnet de rétro** : chaque note lue au temps 1 est **marquée dans la capture** (traitée, ou
  écartée + raison) puis **déplacée** — `git mv docs/retro-notes/<note>.md docs/retro-notes/traitees/`
  — sous feu vert PO, comme le reste. Une note déposée hors de git se **verse** dans le même dossier,
  en la nommant : `bash <skill>/scripts/note.sh verse docs/retro-notes/traitees <note>.md…` ; la PR
  de rangement la committe. Ne verse que les notes lues au temps 1 : une note arrivée pendant la
  cérémonie attend la rétro suivante. Une note écartée est déplacée aussi (avec sa raison) : elle ne
  doit pas remonter à la rétro suivante.

> Frontière ADR-0001 : **le LLM rédige et juge** (cérémonie, propositions, avis de cohérence) ;
> le **rangement suit la structure déterministe** existante. *MVP : la fiche de règle est
> écrite au format `rules/` documenté ci-dessus ; un script de rangement déterministe est un
> durcissement post-MVP.*

## Contrôle direct du PO — `impose` / `retire`

Hors cérémonie, le PO garde la main sur la liste des règles :

- **`impose "<règle>"`** — le PO ajoute une règle **directement** (sans round-robin), mais
  elle passe **quand même** par le **juge de cohérence** (temps 4) puis le **rangement**
  (temps 5). Une règle imposée porte tout de même un **critère mesurable** (sinon on ne saura
  ni la prouver ni la retirer).
- **`retire <réf-règle>`** — retire une règle. **Réversible et tracé** : supprime le fichier
  `rules/<cat>/<slug>.md` (ou l'entrée de `bundle`), retire son id de `interactions:` ou
  `applies:` s'il y figure. Pour une règle de projet : supprime `.vectorz/rules/<id>.md` et son
  binding dans `.vectorz/rules.yml`, puis relance `ezk rules apply`. Dans les deux cas,
  **consigne la raison dans le message de
  commit** (`chore(rules): retire <slug> — <raison>`) ; l'archive git conserve la version
  retirée (réintroduction = décision PO). *Post-MVP : un `rules/CHANGELOG.md` daté si le volume
  le justifie.*

## Ce que le skill compose (il ne réinvente rien)

- **Juge de cohérence** : fiche [0008 chief-judge](../../../../features/0113-chief-judge.md) + agent `ezk-steward`.
- **Stockage des règles** : `rules/<cat>/` + `bundles/` pour la méthode (LA LOI ; 53 règles déjà
  migrées, fiche `done/0006`) ; la couche du projet `.vectorz/rules/` et la commande `ezk rules`
  pour un projet ([ADR-0050](../../docs/adr/0050-couche-regles-projet-local.md)).
- **Rangement des non-règles** : skill [`ezk-backlog`](../ezk-backlog/) (`add`).
- **Capture de la rétro** : gabarit [`references/capture-template.md`](references/capture-template.md)
  et extracteur `ezk retro captures` (pattern gabarit + extracteur + rendu, fiche 0080).
- **Détection des candidats-recette** : skill [`ezk-chef`](../ezk-chef/) (`suggest`, lecture
  seule) ; l'archivage durable du sprint reste à `ezk-archive` (seul graveur
  de `docs/sessions/`).
- **Agents de la cérémonie** : `ezk-architect`, `ezk-qa`, `ezk-reviewer`, `ezk-dev`, `ezk-pm`.

## Quand l'utiliser / quand NE PAS

- **Utiliser** : rétro de méthode déclenchée par l'humain, post-mortem d'une friction, envie
  de transformer un symptôme récurrent en règle mesurable, faire évoluer le DoD/DoR/les principes.
- **Ne pas utiliser** : l'auto-amélioration **mesurée** qui se déclenche sur des **chiffres**
  (une PR retouchée, un cycle trop long) — ça, c'est le **Sujet B**, le contrat
  d'améliorabilité (ADR-030), pas cette cérémonie. Ni pour dérouler un sprint (`ezk-sprint`)
  ou gérer le backlog (`ezk-backlog`) : `ezk-retro` les **compose**, il ne les remplace pas.

## Garde-fous

- **Le PO garde la main** : aucune auto-application ; toute règle passe par sa validation.
- **Pas de rétro sans capture** (temps 5), et **la case du PO n'est jamais pré-remplie** : un
  `✅` ou un `❌` porte sa décision et sa date, un `⏳` n'en porte aucune. Le script le vérifie.
- **Pas de règle sans symptôme + critère mesurable** (refus dur, étape 3).
- **Réversibilité** : une règle est toujours retirable (`retire`), c'est le pendant de
  « construire → prouver → retirer ».
- **Consensus, pas vote majoritaire brut** : on garde ce qui rallie *avec preuve/argument*,
  pas ce qui gagne au nombre.
- **Ne range jamais dans un nouveau silo** : `rules/`, `bundles/`, `.vectorz/rules/` du projet,
  DoD/DoR ou backlog existants.
- **Une règle de projet reste dans son projet** : la cible `projet` est le défaut, et le PO lit
  la portée en mots avant de trancher.
