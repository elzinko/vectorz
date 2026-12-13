# ADR-091 — Les promesses de la méthode se mesurent : sondes, métriques, promesses

- Statut : accepté. Le PO l'a ratifié le 2026-12-12 : il a accepté les cinq arbitrages listés en bas.
  Aucun panel adverse n'a été joué : le PO a tranché sur le dossier et le brainstorm du même jour.
- Date : 2026-12-12
- Déciders : le PO (Thomas)
- Origine : revue du backlog du 2026-12-12 (fiche 0165 gardée, « super, mais complexe »), puis
  brainstorm du même jour. Le PO : « je préférerais ne pas être l'arbitre ». Il veut que chaque chose
  soit liée à une métrique mesurable, lancée par un outil de la méthode, contrôlée dans le cycle de la
  méthode, composable, extensible comme des plugins. Il ne reste l'arbitre que du non-mesurable.
- Compose : [ADR-030](ADR-030-contrat-ameliorabilite.md) (proposé, qu'il amende),
  [ADR-033](ADR-033-port-metrique-qualite-produit.md) (proposé, dont il reprend le port de métrique),
  [ADR-0050](../../products/mega-city/docs/adr/0050-couche-regles-projet-local.md) (accepté, dont il
  tient la responsabilité « Mesurer »).

## En clair

Une rétro promet : « sur les 5 prochains sprints, ce problème ne revient pas ». Aujourd'hui, personne
ne vérifie. Cet ADR propose un outil de la méthode qui vérifie à ta place. Il repose sur trois pièces :
une **sonde** compte dans les traces du travail, une **métrique** dit ce qu'on compte, une
**promesse** dit ce qu'on promet. Le verdict tombe tout seul, à la clôture des sprints. Tu le vois
dans mission control. Tu n'es appelé que si la promesse est ratée, ou si rien ne peut la mesurer.

Analogie : le tableau de bord d'une voiture. Chaque jauge a son capteur. Le garagiste peut poser une
jauge neuve en dix minutes, à condition de montrer qu'elle s'allume quand il faut. Toi, tu ne regardes
que les voyants.

## Contexte

**Ce qui existe déjà.** La rétro propose des améliorations. Chacune porte un symptôme et, de plus en
plus, une mesure : le champ `mesure:` des captures en compte 9, les règles 30, en prose. Le PO tranche
par `ezk retro decide`. Mais aucune mesure n'est jamais relue : la boucle s'arrête avant le verdict.

**Les traces existent, et elles se lisent.** Un essai du 2026-12-12 l'a montré :

- les transcripts des agents gardent chaque commande lancée : 1 150 fichiers depuis le 17 juillet,
  environ 200 sessions et 950 sous-agents, 2,1 Go, relus en 2,5 secondes ;
- le journal de supervision garde les runs qui se déclarent : 94 depuis le 29 juillet, dont 60
  lancés par `ezk-product-build`, avec leurs points d'arrêt et leurs escalades ;
- git garde chaque commit, et `docs/sprints/` chaque compte rendu ;
- le backlog et les captures se lisent en JSON par `ezk`.

**Une sonde naïve ment.** Le jour de l'essai, chercher le motif `git add … | tail` en texte brut le
trouve dans plus de 440 fichiers de transcript. Une sonde qui ne lit que les commandes vraiment lancées
en trouve 11. Seules 3 violent la règle : les 8 autres citent le motif entre guillemets. Le texte de
la règle elle-même, injecté dans chaque session, gonflait le compte. D'où la règle du cas rouge, plus
bas.

**Les pièces sont posées, mais éparses.** L'ADR-030 veut un verdict rendu par un tiers.
L'ADR-033 dessine un port de métrique avec des adaptateurs par outil. L'ADR-0050 prévoit une
responsabilité « Mesurer » pour les règles, jamais construite. Le mesureur de la fiche 0044 calcule trois
mesures, mais son registre est gitignoré et n'existe sur aucun checkout. La cloche de mission control
(`ezk now`) sait déjà porter une alerte au PO. Cet ADR assemble ces pièces.

**La question de forme du PO.** Faut-il des règles qui déclarent leurs outils ? Ou des règles propres
au monitoring, sur des métriques ajoutées ? Et ces métriques sont-elles celles de la méthode, ou des
métriques sur mesure ?

## Décision

### 1. Trois objets, chacun à sa place

```
  sonde ───────────► métrique ───────────► promesse ◄─────────── la décision
  (du code)          (une déclaration)      (ce qu'on promet)     (proposition de rétro,
  compte dans        dit ce qu'on compte,   seuil + fenêtre +      règle ou fiche qui en naît)
  une source         avec quelle sonde      point de départ
```

- **La sonde** est un petit programme. Il lit une source sur une fenêtre de temps. Il rend un nombre,
  et les preuves de ce nombre : les commits, lignes ou événements comptés. Sans source, il rend « sans
  donnée », jamais zéro. C'est l'adaptateur du port de métrique de l'ADR-033. **La sonde est la pièce
  qu'on branche**, à la manière d'un plugin. Au sens de l'ADR-0039, c'est un branchement de la famille
  « observabilité » ; le mot « plugin » y désigne autre chose, une surcharge déclarative.
- **La métrique** est une déclaration, pas du code. Elle porte un identifiant, une phrase « En clair »,
  sa sonde et ses paramètres. Elle peut composer d'autres métriques par somme ou
  par ratio.
- **La promesse** porte une métrique, un seuil, une fenêtre et un point de départ. La fenêtre se
  compte sur une horloge : des clôtures de sprint ou des jours.
  Exemple : « `formatage-json-compte-rendu` = 0 sur les 5 clôtures qui suivent la livraison de la fiche ».
  Une marge est permise : « au plus 1 sur 5 ».

Le point de départ compte. Une règle s'applique dès la décision. Une fiche, seulement à sa livraison.
Exemple vécu : la rétro du 9 décembre promet « 0 commit de formatage du JSON de compte rendu ». Git en
montre un le 10 décembre, mais la fiche qui corrige n'est pas encore livrée. Ce n'est donc pas un échec.

Le mot « objectif » n'est pas employé pour une promesse. Mission control nomme déjà « Objectifs » les
milestones. Précision du 2026-12-12, posée en écrivant les fiches.

### 2. Deux couches, un seul format

Les métriques vivent en deux couches, comme les règles et les recettes. Le catalogue de la méthode
porte les métriques communes à tous les projets. Le dossier `.vectorz/` du projet porte ses métriques
sur mesure. Un projet ajoute des métriques. Il ne redéfinit pas celles de la méthode. Une métrique sur
mesure qui sert ailleurs monte au catalogue, comme une règle.

Les sondes suivent la même logique. La méthode livre des sondes génériques à paramètres :

| Sonde | Ce qu'elle lit | Exemple de métrique |
|---|---|---|
| `git` | les commits, par sujet et par chemin | commits de formatage après une clôture |
| `fichiers` | la présence d'un fichier ou d'un dossier | dossier de revue mal rangé |
| `comptes-rendus` | un champ des comptes rendus de sprint | blocages par sprint |
| `supervision` | les événements du journal de supervision | escalades par sprint |
| `transcripts` | les commandes lancées par les agents | `git add … \| tail` sans `pipefail` |
| `backlog` | le front-matter des fiches | fiche passée « prête » avant une date |

Un projet peut écrire sa propre sonde. Elle respecte le même contrat que les sondes de la méthode.

### 3. Une sonde se prouve par un cas rouge

Chaque métrique arrive avec deux cas d'essai, rangés à côté d'elle. Le **cas rouge** contient le
symptôme : la sonde doit compter au moins 1. Le **cas vert** ne le contient pas, ou seulement cité dans du texte :
la sonde doit compter 0. Une métrique sans cas rouge est refusée. C'est le garde-fou contre la sonde qui
ment, et contre celle qui ne voit rien.

### 4. Qui juge : trois niveaux, toujours affichés

| Juge | Quand | Garantie affichée |
|---|---|---|
| `sonde` | une sonde compte dans des traces | « mesuré » |
| `agent` | il faut un jugement : un agent répond à une question fermée, sur un corpus borné, en citant ses preuves ; le mesureur vérifie que les citations existent | « jugé par un agent » |
| `po` | rien ne peut mesurer ; la proposition dit pourquoi | « jugé par le PO » |

`sonde` est le défaut. Le niveau `agent` vient dans une seconde étape. La part des promesses jugées par
le PO devient elle-même une métrique de la méthode : elle doit baisser.

### 5. Le mesureur contrôle, dans le cycle

Le mesureur est l'outil de la méthode qui calcule. Il généralise celui de la fiche 0044. Il se lance
par `ezk mesure` :

- `ezk mesure show` lit le dernier relevé : les promesses ouvertes et leur verdict, sans rien recalculer ;
- `ezk mesure check` calcule tout, écrit un relevé et rend les verdicts ;
- `ezk mesure run` lance une seule métrique à la main, sur une fenêtre donnée.

Il tourne à deux moments du cycle. À la clôture de chaque sprint, il écrit un relevé. Au début de
chaque rétro, la rétro lit le dernier relevé, et le recalcule s'il date d'avant la dernière clôture.
Le verdict d'une promesse prend six valeurs :

| Verdict | Ce qu'il dit |
|---|---|
| pas commencée | la fenêtre n'est pas ouverte : par exemple, la fiche qui corrige n'est pas encore livrée |
| en cours | la fenêtre court, et le seuil tient pour l'instant |
| tenue | la fenêtre est close, et le seuil a tenu |
| ratée | le seuil est dépassé, même avant la fin de la fenêtre |
| sans donnée | la source manque, ou rien de ce que la promesse juge n'est arrivé dans la fenêtre ; ce n'est jamais un zéro |
| à juger | le juge est un agent ou le PO, et son verdict est attendu |

Un verdict « ratée » ou « à juger » sonne la cloche de mission control : deux nouveaux types d'alerte.
La rétro suivante part de ces verdicts. Pour une promesse ratée, elle propose de retirer, d'ajuster,
ou d'outiller : une règle de discipline qui ne tient pas devient une feature. Jamais de retrait
automatique.

**Les règles de calcul**, précisées le 2026-12-12 en écrivant les fiches :

- Le verdict « pas commencée » vient de l'exemple du 9 décembre, plus haut.
- Le départ d'une décision est son lendemain. Le départ d'une fiche est sa livraison.
- Une fenêtre de n clôtures couvre les n clôtures qui suivent le départ. Elle se ferme à la
  (n+1)-ième, car le symptôme d'une clôture tombe souvent juste après elle.
- Un verdict tombé, « tenue » ou « ratée », ne bouge plus : chaque relevé le reporte.
- Une promesse se nomme par sa capture et son rang, `docs/captures/<capture>.md#<rang>`, comme les
  alertes de rétro de la cloche.
- Le verdict d'un agent ou du PO s'enregistre par une commande de la méthode, jamais à la main dans un
  relevé.

### 6. Deux registres, un auteur chacun, tous deux dans git

- **Les décisions** vivent dans les captures de rétro : la proposition, ta décision, et désormais la
  promesse. Elle tient dans un champ `promesse:` structuré, posé à côté de la phrase `mesure:`. Une
  action qui n'a que la phrase s'affiche « à outiller ».
- **Les mesures** vivent dans le journal du mesureur. Il en est le seul auteur. Ce journal est le
  dossier `docs/mesures/` du projet : un relevé par passage, jamais réécrit, committé avec le compte
  rendu de sprint. Il garde les nombres et les références des preuves, jamais le texte des
  transcripts.

C'est la réponse à la question « un registre ou deux » de l'ADR-030 : deux, et le premier existe déjà.

### 7. Ce que cet ADR change aux ADR voisins

- **ADR-030.** Le circuit parallèle disparaît : type de fiche `amelioration`, fichier
  `lifecycle.jsonl`, kit émetteur. La rétro est l'émetteur, la capture le registre des décisions. Les
  principes restent : verdict rendu par un tiers, horloge lue dans des traces que la méthode ne réécrit
  pas, contrat lui-même retirable. La preuve de l'accord du PO est tranchée par l'arbitrage 5.
- **ADR-033.** Le port de métrique devient commun. La couverture de code et les autres métriques de
  qualité produit des fiches 0052 à 0056 rejoindront le même catalogue, comme d'autres sondes.
- **ADR-0050.** Sa responsabilité « Mesurer » est tenue ici. Un gate déclaré par un projet pourra
  devenir une sonde de type commande.
- **Fiche 0044.** Ses trois mesures deviennent des métriques du catalogue : temps de cycle, PR sans
  retouche, reprise après fusion. Son registre gitignoré
  est remplacé par le journal committé.

### 8. Mission control montre les mesures

Exigence ajoutée par le PO le 2026-12-12 : voir les métriques en place dans mission control. Le
canal suit l'ADR-086 : la méthode publie `ezk mesure show --json`, mission control l'affiche et n'en
déduit rien.

- Une page « Mesures » montre deux listes. Les **promesses** : leur verdict, la valeur face au seuil,
  l'avancement de la fenêtre, le juge. Les **métriques** en place : leur phrase en clair, leur sonde,
  leur couche, leur dernière valeur. Une troisième liste montre les mesures encore « à outiller ».
- Les pages Rétro et Règle montrent le verdict à côté de la phrase de mesure qu'elles affichent déjà.
- Une ligne mène à une seule cible : une promesse vers sa rétro, une métrique vers sa déclaration.
- La maquette d'abord, comme pour tout écran nouveau depuis le 17 novembre : la planche est dessinée
  et validée par le PO avant le build.

## Options considérées

### Option A — La règle outillée

Chaque règle déclare dans son front-matter la commande qui la mesure, comme le binding `gate:` de
l'ADR-0050.

| Dimension | Évaluation |
|---|---|
| Complexité | faible : un champ de plus |
| Lien avec la décision | direct, mais seulement pour les règles |
| Réutilisation et composition | nulle : deux règles qui mesurent la même chose dupliquent leur script |
| Évolutivité | faible : un script sur mesure par règle |
| Charge du PO | moyenne : les fiches et les actions de rétro n'ont pas de règle où se loger |

**Pour :** simple, proche de l'existant. **Contre :** ne couvre que les règles, mélange le texte de la
règle et le code de mesure, ne compose pas.

### Option B — Une couche de monitoring à part

Un catalogue de métriques et des règles d'alerte sur ces métriques, comme dans Prometheus. Les règles
de la méthode ignorent qu'elles sont surveillées.

| Dimension | Évaluation |
|---|---|
| Complexité | moyenne |
| Lien avec la décision | perdu : aucune alerte ne dit quelle promesse elle vérifie |
| Réutilisation et composition | forte |
| Évolutivité | forte |
| Charge du PO | moyenne : un verdict sans décision liée ne mène à aucune suite |

**Pour :** propre, composable. **Contre :** une deuxième sorte de « règle » qui brouille le
vocabulaire, et la rétro ne sait pas quoi faire d'une alerte.

### Option C — Sondes, métriques, promesses sur les décisions (retenue)

La composition de B, plus le lien de A : la promesse est attachée à la décision.

| Dimension | Évaluation |
|---|---|
| Complexité | moyenne : trois objets, un outil |
| Lien avec la décision | direct, pour toute décision de rétro |
| Réutilisation et composition | forte : une sonde sert plusieurs métriques, une métrique plusieurs promesses |
| Évolutivité | forte : une sonde est un plugin |
| Charge du PO | faible : verdicts calculés, PO seulement sur `po` et sur les échecs |

### Option D — Un outil de monitoring externe

OpenTelemetry, Prometheus, Grafana. Claude Code sait exporter des métriques OpenTelemetry.

| Dimension | Évaluation |
|---|---|
| Complexité | forte : une pile à faire tourner sur le poste |
| Lien avec la décision | à construire |
| Réutilisation et composition | forte |
| Charge du PO | inchangée |

**Pour :** outillage mûr. **Contre :** les symptômes vivent dans les commandes des agents et dans git,
pas dans des compteurs de serveur. Gardée comme une future sonde `otel`, pas comme socle.

## Analyse des compromis

C l'emporte parce que le PO demande deux choses que A et B séparent : composer les mesures, et savoir
quelle décision chacune vérifie. Le prix est un vocabulaire de trois mots, et un outil de plus.

Le vrai coût est ailleurs : **la boucle écrit le code qui la mesure**. L'ADR-030 voulait un mesureur
hors d'atteinte de la boucle. Cet ADR accepte que les agents écrivent les métriques et leurs cas
d'essai, car c'est ce qui rend « tout mesurable » abordable. Trois garde-fous le compensent : le cas
rouge obligatoire, la revue adverse de toute métrique nouvelle, et plus tard l'empreinte de la sonde
gelée à l'ouverture de la promesse. Si une triche est constatée, la fiche des surfaces gelées
redevient le recours.

Le verdict dit si la promesse est tenue. Il ne prouve pas que la règle en est la cause : sur un seul
projet, avec peu de sprints, aucune statistique ne le permet. Le texte le dit, pour ne rien promettre
de plus.

## Conséquences

- **Plus facile.** Le PO ne juge plus que le non-mesurable et les échecs. Chaque rétro part de
  verdicts, plus d'impressions. Ajouter une mesure revient à déclarer une métrique, et parfois à écrire
  une sonde. Une règle devient retirable sur preuve.
- **Plus difficile.** Chaque proposition coûte une métrique et ses cas d'essai. Les sondes sur les
  transcripts lisent des fichiers locaux au poste du PO : un autre poste ne mesure pas pareil. Le
  journal snapshote donc les nombres à chaque clôture.
- **Contrainte d'horloge.** Les promesses actuelles disent « 5 prochains runs ». Le journal de
  supervision ne compte que les runs qui se déclarent, et il vit hors de git. Les fenêtres s'écrivent
  donc en clôtures ou en jours. Une horloge `runs` reste une piste.
- **À revisiter.** La composition au-delà de la somme et du ratio. Le juge `agent`. Une sonde `otel`.
  Les garde-fous anti-triche complets, si un cas réel les justifie.

## Arbitrages du PO — tranchés le 2026-12-12

Le PO a accepté les cinq recommandations, telles quelles.

1. **La forme.** Option C : sondes, métriques, promesses. Accepté.
2. **Métriques de la méthode ou sur mesure.** Les deux, un seul format, deux couches. Accepté.
3. **Qui écrit les métriques.** Les agents, à la rétro, avec cas rouge et revue adverse. Accepté :
   c'est le prix pour que le PO ne soit plus l'arbitre.
4. **Le juge `agent`.** Un niveau intermédiaire, toujours étiqueté, dans une seconde étape. Accepté.
5. **La preuve de l'accord du PO**, question de l'ADR-030. Sa parole consignée par `retro decide`,
   étiquetée « sur l'honneur ». Accepté, tant qu'aucune triche n'est constatée.

Le PO a ajouté une exigence le même jour : voir les métriques en place dans mission control (point 8).

## Découpe — la milestone `promesses-mesurees`

Les fiches vivent dans `features/` et partagent la milestone `promesses-mesurees`, sans fiche chapeau.
L'ordre est celui du plan. Elles reprennent la fiche 0165, l'ancien MVP du contrat.

**Tranche 1 — le mesureur, la cloche et la vue.**

1. [Une métrique se déclare, et sa sonde se prouve par un cas rouge](../../features/done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md) (P1)
2. [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](../../features/done/20261212140709207_promesse-de-retro-et-verdict.md) (P1)
3. [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](../../features/done/20261212140709314_mesure-a-la-cloture-et-cloche.md) (P1)
4. [Mission control montre les promesses et les métriques en place](../../features/done/20261212140709423_mission-control-page-mesures.md) (P1, maquette d'abord)
5. [Les pages Rétro et Règle montrent le verdict à côté de la mesure](../../features/20261212140709528_verdict-a-cote-de-la-mesure.md) (P2, maquette d'abord)

**Tranche 2 — les sondes lisent le travail des agents.**

6. [La sonde transcripts compte les commandes vraiment lancées par les agents](../../features/20261212140709636_sonde-transcripts.md) (P2)
7. [Les sondes du travail de sprint, et la conversion des promesses restantes](../../features/20261212140709747_sondes-du-travail-de-sprint.md) (P2)
8. [Un projet déclare ses métriques, et une métrique en compose d'autres](../../features/20261212140709935_couche-projet-composition-metriques.md) (P2)

**Tranche 3 — le juge agent et la reprise des règles.**

9. [Le juge agent rend un verdict cité et vérifié](../../features/20261212140710047_juge-agent-verdict-cite.md) (P3)
10. [Les mesures des règles deviennent des promesses](../../features/20261212140710153_mesures-des-regles-en-promesses.md) (P3)
11. [L'empreinte d'une sonde est gelée à l'ouverture d'une promesse](../../features/20261212140710340_empreinte-de-sonde-gelee.md) (P3)

Les fiches confirment l'estimation, le 2026-12-12. Les 9 promesses actuelles sont toutes converties :
7 se mesurent par une sonde, 1 par un juge agent, 1 par le PO, avec sa raison écrite. Les fiches 2, 6
et 7 font la conversion.
