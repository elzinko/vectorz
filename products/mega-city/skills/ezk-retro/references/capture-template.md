# Gabarit de la capture de rétro — SOURCE UNIQUE

Ce gabarit est lu par `ezk-retro` au temps 5 de la cérémonie. Il fixe le **format** de la capture.
Il ne doit exister **qu'ici** : le recopier dans `SKILL.md` ferait diverger les deux copies.

La règle de clarté [`human-facing-lisibility`](../../../rules/documentation-guidelines/human-facing-lisibility.md)
garantit le **texte** dans ce format : ouvrir par « En clair », phrases courtes, jargon en annexe.
Le gabarit seul ne rend rien lisible.

**En clair :** chaque rétro laisse un fichier dans `docs/captures/`. Son **en-tête** liste les
décisions, pour qu'un script les relise sans deviner. Son **récit** raconte le débat, pour que le PO
le relise des mois plus tard. Le PO remplit lui-même la case de chaque décision.

---

## Le fichier

Nom : `docs/captures/AAAA-MM-JJ-retro-<slug>.md`. Le préfixe date + `-retro-` est ce qui permet à
`ezk retro captures` de la retrouver.

## L'en-tête (lu par le script)

```yaml
---
type: retro
date: AAAA-MM-JJ
theme: "le sujet de la rétro, en une ligne"
scope: "ce qui a été passé en revue"
participants: [architecture, qualite, dev, produit, juge, po]
sprints: [slug-du-premier-sprint, slug-du-second]
actions:
  - proposition: "la proposition, en mots simples"
    kind: regle
    target: projet
    by: [architecture, qualite]
    mesure: "le chiffre qui dira si ça a marché"
    status: ⏳
---
```

| Champ | Obligatoire | Valeurs |
|---|---|---|
| `type` | oui | `retro` |
| `date`, `theme`, `scope` | oui | date `AAAA-MM-JJ`, deux textes non vides |
| `participants` | non | liste de lentilles ou de rôles |
| `sprints` | non | les sprints relus, un **slug** par sprint : le nom du compte rendu `docs/sprints/AAAA-MM-JJ-sprint-<slug>.md`, sans la date ni `sprint-`. Chaque slug doit avoir son compte rendu (`--check` le vérifie). `[]` ou absent : sprints non tracés (les captures d'avant le champ restent valides). Une rétro **qui nomme ses sprints les renseigne toujours** |
| `relectures` | non | parmi `sprints`, ceux qu'une capture a déjà relus et que cette rétro relit **exprès** (`--relire`) : la trace d'une relecture volontaire |
| `actions` | oui, au moins une | une entrée par proposition retenue ou écartée |
| `proposition` | oui | texte non vide, en mots simples |
| `kind` | oui | `regle`, `feature`, `action`, `spike` ou `recette` |
| `target` | oui pour une `regle` | `projet` (le défaut), `global`, `agent:<nom>` ou `skill:<nom>` |
| `by` | non | qui a proposé : les lentilles du tour 1 |
| `mesure` | non | le chiffre qui dira si la proposition a marché, en un texte. Publié par `ezk retro captures --json` ; absent, la valeur publiée est vide. Une valeur qui n'est pas un texte est refusée par `--check` |
| `promesse` | non | la `mesure` rendue lisible par la machine (fiche 20261212140709207). Un bloc `metrique`, `seuil`, `fenetre`, `depart`, `juge`, décrit juste sous ce tableau. Absent : la phrase `mesure` reste « à outiller » |
| `status` | oui | `⏳` en attente, `✅` retenue, `❌` écartée |
| `decision` | oui si `✅` ou `❌`, **interdite** si `⏳` | ce que le PO a décidé, et où cela atterrit |
| `date` (de l'action) | oui si `✅` ou `❌`, **interdite** si `⏳` | date de la décision |

### Le champ `promesse:` (facultatif, à côté de `mesure:`)

```yaml
    mesure: "Sur les 5 prochaines clôtures de sprint, 0 lint rouge dû au JSON du compte rendu."
    promesse:
      metrique: formatage-json-compte-rendu
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20261209213344236" }
      juge: sonde
```

| Champ | Règle |
|---|---|
| `promesse` | seulement si `mesure` est une phrase non vide |
| `metrique` | l'id d'une métrique du catalogue (`products/mega-city/metrics/`) ; obligatoire si le juge est `sonde`. `--check` vérifie qu'elle existe |
| `seuil` | `{ max: n }` ou `{ min: n }`, n entier positif ou nul ; obligatoire si le juge est `sonde` |
| `fenetre` | `{ n, horloge }` : n entier positif ; horloge `clotures` ou `jours` |
| `depart` | `decision` (le lendemain de la décision, à 0 h), ou `{ livraison: "<id de fiche>" }` (l'instant où la fiche est rangée dans `features/done/`). L'id va **entre guillemets** : sans eux, YAML le lit comme un nombre et perd des chiffres. `--check` vérifie que la fiche existe |
| `juge` | `sonde` (le défaut : la machine tranche), `agent` ou `po` |
| `raison_juge` | obligatoire si le juge n'est pas `sonde` : pourquoi la sonde ne suffit pas |

Les deux horloges : en `jours`, la fenêtre se ferme n jours après le départ. En `clotures`, elle
couvre les n clôtures de sprint qui suivent le départ et **se ferme à la (n+1)-ième** : le symptôme
d'une clôture se voit juste après elle. `ezk mesure check` rend le verdict de chaque promesse, et
`ezk mesure check --write` le range dans un relevé daté. `ezk retro decide` ne touche jamais au champ.

## Le récit (lu par l'humain)

```markdown
**En clair :** <≤ 3 phrases : le symptôme vécu, ce qui a été retenu, ce que le PO doit trancher>

## 1 · Les faits de départ
Une ligne par symptôme observé, vérifiable dans l'historique.
D'abord les verdicts du mesureur (`ezk mesure show`) : une ligne par promesse, avec son verdict
et la date du relevé.

## 2 · Tour 1 — chaque lentille propose
Qui a proposé quoi, par lentille.

## 3 · Tour 2 — confrontation et convergence
Ce qui a fusionné, ce que son auteur a retiré, ce qui a été écarté et pourquoi.

## 4 · Le juge de cohérence
Un verdict par proposition : cohérente, doublon ou contradiction.

## 5 · Ce qui est proposé au PO
Pour chaque proposition : le fait vécu, la proposition, la mesure.
Pour une règle, sa portée en mots : « ce projet seulement », « tous tes projets »…

## 6 · Suivi des décisions de la rétro précédente
Part des verdicts du mesureur (`ezk mesure show`), jamais d'un souvenir. Une ligne par promesse :
| verdict, ou liste du relevé | ce que fait la rétro |
|---|---|
| ratée | Propose, en attente ⏳, l'une des trois suites : retirer la règle ; ajuster, par une nouvelle action avec une nouvelle promesse ; outiller, car une règle de discipline qui ne tient pas devient une feature. Le PO tranche par `ezk retro decide`. Rien n'est retiré tout seul. |
| à juger | Demande son verdict au PO, et l'écrit ici. |
| tenue | Peut proposer de retirer la règle : elle a fait son travail. |
| en cours, pas commencée | Écrit « trop tôt », avec l'avancement de la fenêtre. |
| sans donnée | Dit quelle source manque. |
| à outiller | Cite la mesure. Sa conversion passe par une proposition, jamais en silence. |
Une décision sans promesse ne se déclare jamais « a tenu » sans un verdict du mesureur.
(Première rétro : « sans objet ».)

## 7 · Décisions du PO
| Proposition | Décision | Date |
|---|---|---|
(Reflète l'en-tête. Remplie par le PO, jamais pré-remplie.)

## 8 · Glossaire
Les termes d'équipe, traduits.
```

## Les quatre règles qui comptent

1. **La case du PO n'est jamais pré-remplie.** Une action naît `⏳`, sans décision ni date.
   Le PO tranche, puis on passe à `✅` ou `❌`, avec sa décision et la date. Le script refuse un
   `✅` ou `❌` sans décision ni date, et un `⏳` qui porte déjà l'une ou l'autre.
2. **L'en-tête et le tableau « Décisions du PO » disent la même chose.** L'en-tête est la source
   pour le script, le tableau est la lecture pour l'humain. Si l'un bouge, l'autre bouge.
3. **Une règle porte une cible, et le PO lit sa portée en mots.** `projet` est le défaut : la
   règle reste dans le projet de la rétro, sous `.vectorz/rules/`, puis `ezk rules apply` l'écrit
   pour Claude. Portée : « ce projet seulement ». Les trois autres cibles changent la méthode
   elle-même. Leur fichier entre dans `rules/<catégorie>/` et dans un bundle : le bundle
   **déploie le texte**. Le bundle `base` va dans tous tes projets ; un autre bundle, dans les
   projets dont le profil le prend. `global` : rien de plus. `agent:<nom>` : l'id de la règle
   s'ajoute à `interactions:` de l'agent. `skill:<nom>` : il s'ajoute à `applies:` du skill. Ce lien
   dit **qui** suit la règle : `graph:query applique <règle> --inverse` ne rend que la cible.
4. **Une `feature` se propose quand le symptôme est structurel** : il revient, et une règle de
   discipline ne suffit pas à l'éteindre. Elle part au backlog par `ezk-backlog add`. L'écarter se
   trace aussi : la capture dit pourquoi.

## Valider avant la PR de rangement

```bash
# `--lens` vérifie AUSSI la lisibilité du récit : ouverture « En clair », pas de code interne nu dedans.
ezk --root "$(git rev-parse --show-toplevel)" retro captures --check docs/captures/AAAA-MM-JJ-retro-<slug>.md --lens
```

La PR de rangement **cite la capture** dans son corps : c'est la trace qui relie chaque règle au
débat qui l'a produite.
