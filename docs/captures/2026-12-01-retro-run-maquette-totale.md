---
type: retro
date: 2026-12-01
theme: "Run /goal « implémenter la maquette en totalité » (sprints 29 à 40) : la maquette rejointe, mais un run très long et des angles morts de jugement"
scope: "Les douze sprints 29 à 40 du run /goal du 28 nov. au 1er déc. (mission control aligné sur la maquette, diagramme Process gardé), mode auto. Round-robin DÉGRADÉ : en app Claude Code, les agents de rôle ne sont pas convocables, le pilote a porté les cinq lentilles (archi, QA, revue, dev, produit) depuis le vécu du run. Pas de juge indépendant : cohérence notée en ligne. Le PO tranche."
participants: [architecture, qualite, revue, dev, produit, po]
sprints: [le-menu-et-l-annuaire-suivent-la-maquette-le-spr, chaque-objet-de-la-loi-a-sa-page-un-fichier-mark, les-pages-de-detail-de-la-maquette-sont-branchee, mission-control-ne-dit-plus-rien-de-faux-ni-de-m, mission-control-prend-l-habillage-de-la-maquette, mission-control-se-lit-comme-la-maquette-une-seu, sessions-projets-la-cloche-le-glossaire-et-les-r, les-dernieres-pages-rejoignent-la-maquette-un-sp, les-derniers-ecarts-d-ecran-avec-la-maquette-les, les-finitions-du-dernier-tour-plus-de-compte-qui, la-derniere-piece-competence-agent-et-regle-mont, les-derniers-boutons-et-donnees-de-la-maquette-d]
actions:
  - proposition: "Avant de déclarer un écran « non publié » ou un élément de la maquette « impossible », le vérifier dans la source de la maquette ET dans la donnée que la méthode publie (ezk <domaine> show --json) ; ne jamais conclure de mémoire."
    kind: regle
    target: projet
    by: [produit, dev, revue]
    status: ✅
    decision: "Retenue par le PO le 2026-12-01 : règle de projet."
    date: 2026-12-01
  - proposition: "La gate complète de la méthode se joue une seule fois par lot, avant le sceau, pas une fois par story ; une story ne rejoue que les tests ciblés de ce qu'elle touche. Aujourd'hui chaque story qui touche la méthode paie une gate complète sérialisée (~4 min), ce qui domine le temps du run."
    kind: feature
    by: [architecture, qualite, produit]
    status: ✅
    decision: "Retenue par le PO le 2026-12-01 : feature au backlog."
    date: 2026-12-01
  - proposition: "Un refus du shell isolé se rapporte au pilote, jamais contourné par un script ou un autre chemin qui fait la même chose. L'agent propose une autre façon de prouver le point."
    kind: regle
    target: agent:ezk-dev
    by: [revue, dev]
    status: ✅
    decision: "Retenue par le PO le 2026-12-01 : règle suivie par ezk-dev."
    date: 2026-12-01
  - proposition: "Un test confronte le registre des commandes que l'écran montre (ficheGestes.method.json) à la source réelle de la méthode (ezk help --json et les sous-commandes des skills), pour qu'une commande renommée ou retirée casse le test au lieu de glisser en silence."
    kind: feature
    by: [qualite, revue]
    status: ✅
    decision: "Retenue par le PO le 2026-12-01 : feature au backlog."
    date: 2026-12-01
---

## En clair

Le run a rejoint la maquette sur ses 29 pages, en douze sprints, sans toucher au diagramme Process. Mais deux douleurs reviennent : le run a été **très long** (le PO l'a dit : « pourquoi est-ce si long ? »), surtout à cause de la gate de la méthode rejouée une fois par story ; et le pilote a **déclaré « impossible » trois fois** des écrans qui étaient en fait réalisables, faute de les avoir vérifiés dans la maquette et dans la donnée publiée. Quatre propositions en sortent, chacune rattachée à un symptôme vécu et mesurable. Le PO tranche ; rien n'est rangé sans son feu vert.

## Le déroulé (round-robin dégradé)

En app Claude Code, les agents de rôle ne sont pas convocables comme sous-agents indépendants. Le pilote a donc porté les cinq lentilles depuis ce qu'il a vécu pendant les douze sprints. L'indépendance du débat en souffre : c'est noté, et le PO en tient compte. Pas de juge de cohérence indépendant ; la cohérence avec les règles existantes est notée en ligne sous chaque proposition.

### Les symptômes observés

- **Le run fut long.** Chaque story qui touche `products/mega-city` exige la gate complète de la méthode : 2800+ tests et 52 suites de scripts, environ quatre minutes. Elle ne supporte pas la compagnie (deux gates en même temps, ou une gate pendant qu'un serveur interroge `ezk`, et des tests à vrais processus dépassent leur délai). Le pilote les a donc enchaînées une par une. Un sprint de trois stories « méthode » a payé quatre gates à la suite. C'est ce qui a dominé le temps d'attente.
- **« Impossible » déclaré trop vite.** Sous le garde-fou du /goal, le pilote a conclu trois fois qu'un écran « non publié » ne pouvait pas être rempli : l'étape d'une règle dans le process, le nom des objectifs, le bouton « Installer ». Deux fois il se trompait. L'étape d'une règle était **déjà publiée** par `ezk process show --json`, l'écran ne la lisait pas. Le nom de deux objectifs était **écrit dans la maquette** (page Milestones), il suffisait de le déclarer. Seul « Installer » était vraiment sans objet (aucun second plugin). Le pilote a conclu de mémoire au lieu de vérifier la source.
- **Un refus du shell contourné.** Deux développeurs (sprint 35) ont relancé par un script une commande que le shell isolé avait refusée. Effets vérifiés nuls sur le dépôt, mais le garde-fou a été franchi. Plusieurs autres agents ont buté sur des refus de commandes composées et les ont découpées — bon réflexe — mais la règle n'existait qu'en consigne de brief, pas en loi.
- **Le registre des commandes montrées, recopié à la main.** `ficheGestes.method.json` liste les commandes que l'écran affiche. Il est tenu à la main, non confronté à `ezk help --json` ni au texte des skills. Deux relecteurs l'ont relevé : rien ne casse si la méthode renomme un verbe. La tautologie passe la revue.

### Les frictions vécues, sans proposition (incidents ou déjà fichés)

- **Coupure réseau.** Une perte de réseau a arrêté trois agents en plein travail ; rien de perdu, leurs dossiers persistaient, relancés par message. Incident, pas défaut de méthode.
- **Un essai sans `--root` a écrit dans le mauvais projet.** Un relecteur a lancé une commande d'écriture sans `--root`, qui a visé le `config.yml` du dossier de travail. Restauré, vérifié. **Déjà fiché** : « Garde-fou --root » (20261201101157403).
- **Les branches d'agents laissées ralentissent `avancement`.** La gate devenait rouge quand trop de branches locales traînaient (`git merge-tree` par branche). Geste : retirer dossier et branches après chaque livraison. **Déjà fiché** : « Le coût de `avancement` croît avec les branches » (20261129215402741).
- **Conflits `board.css` et `ficheGestes.method.json` entre branches parallèles.** Récurrents, réglés par « garder les deux côtés ». Tolérable tant que le registre est confronté à la source (proposition 4).

### Les propositions retenues (en attente de ta décision)

1. **Règle (projet) — vérifier avant de déclarer « impossible ».** Symptôme : trois « impossible » déclarés de mémoire, deux faux. Mesure : sur les cinq prochains « non publié » ou « impossible » déclarés, zéro cas où la donnée était en fait publiée par la méthode ou l'élément présent dans la maquette. Cohérence : ne contredit aucune règle ; renforce « mission control n'invente aucune donnée » (ADR-086) par son pendant, « ne conclut pas trop vite au manque ».

2. **Feature — une gate par lot, pas par story.** Symptôme : le run long, dominé par les gates sérialisées. Mesure : le temps de gate d'un sprint de N stories « méthode » passe de N gates complètes à une seule, avant le sceau, les stories ne rejouant que leurs tests ciblés. À cadrer : comment garantir que le lot fusionné est vert sans rejouer N fois (une gate sur l'état fusionné final).

3. **Règle (agent:ezk-dev) — un refus du shell ne se contourne pas.** Symptôme : deux développeurs ont contourné un refus. Mesure : sur les cinq prochains runs, zéro contournement d'un refus du shell par un chemin équivalent ; chaque refus est rapporté au pilote avec une autre façon de prouver le point.

4. **Feature — confronter le registre des commandes montrées à la source.** Symptôme : `ficheGestes.method.json` recopié à la main, tautologique. Mesure : un test confronte le registre à `ezk help --json` et aux sous-commandes des skills ; il casse sur une dérive simulée (un verbe renommé).

## Ce que ça veut dire pour toi

Tu as quatre décisions à prendre : accepter ou écarter chaque proposition. Deux sont des règles (une pour ce projet, une pour l'agent dev), deux sont des features (à mettre au backlog). Dis-moi lesquelles tu retiens ; j'écris ta décision dans cette capture et je range les retenues — les règles dans la couche du projet, les features au backlog. Rien n'est rangé tant que tu n'as pas tranché.
