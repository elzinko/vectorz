> 🗎 Rendu de la fiche [features/20261209202801520_archive-hors-du-schema-process.md](../done/20261209202801520_archive-hors-du-schema-process.md)

# 20261209202801520 — L'archive sort du schéma du process

**En clair.** Le schéma de la page Process dessine encore l'archive. Elle est rangée dans une
« Boîte à outils · hors du flux », mais elle a la même forme qu'une phase, avec ses étapes
numérotées. Le lecteur la lit donc comme une quatrième étape du process. Or l'archive n'est pas une
étape : c'est un outil de la méthode, qu'on lance à côté du flux pour clore une session. La
proposition : le schéma ne dessine plus que le flux (backlog, sprint, rétro). L'archive reste visible
là où vivent les outils : l'onglet « L'annuaire ».

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). Le
schéma est `ProcessMap.tsx`, sa mise en page `processLayout.ts`. Une **phase** est une boîte du
schéma. Un **outil** est un skill que la méthode marque `outil: true` dans `ezk process show --json` :
aujourd'hui, seule l'archive (`ezk-archive`).

## Contexte / Problème

- Le 2026-11-17, le PO a tranché : « l'archive n'est pas une étape du process, c'est un outil ».
  La fiche [Écran Process en ligne avec ses boucles](../done/20261117223348250_ecran-process-en-ligne-avec-ses-boucles.md)
  a retiré le lien sprint → archive et a marqué l'archive `outil: true`. Mais l'écran l'a gardée,
  dans une boîte à part sous le flux.
- Constat du PO, le 2026-12-09 : « ezk-archive est considéré comme une étape du process. Or ce n'est
  pas le cas, c'est censé être un outil de la méthode ezk simplement. » Il veut qu'elle
  n'apparaisse plus dans le diagramme.
- Pourquoi la boîte à outils ne suffit pas : elle a le style d'une phase, un titre, des étapes
  numérotées (Portier, Clôture), et elle se zoome comme une phase. Seule une petite étiquette
  « outil » la distingue. L'œil voit quatre boîtes, donc quatre phases.

Schéma de ce qu'on voit aujourd'hui, puis de ce qu'on veut :

```
Aujourd'hui                                    Demain
[Backlog] → [Sprint] → [Rétro]                 [Backlog] → [Sprint] → [Rétro]
Boîte à outils · hors du flux : [Archive]      (rien d'autre)
```

## Valeur

Le schéma montre le flux et rien d'autre. Le PO pilote par le séquencement des étapes : une boîte
qui n'en est pas une brouille cette lecture. L'archive ne disparaît pas de mission control : elle
reste listée avec les autres skills dans l'Annuaire, qui est la page des outils.

## Proposition

- **Écran seulement.** Le schéma ignore les skills marqués `outil: true` : pas de boîte, pas de titre
  « Boîte à outils », pas de zoom possible dessus. La mise en page ne réserve plus de place pour eux.
- **La donnée ne change pas.** `ezk process show --json` continue de publier l'archive avec
  `outil: true`. Retirer l'archive du contrat toucherait la méthode, son contrat et ses tests, pour
  un gain nul : le drapeau dit déjà « ceci n'est pas une étape ». Seul l'écran doit en tirer la
  conséquence.
- **Où la trouver.** L'onglet « L'annuaire » liste déjà `ezk-archive` (source : `ezk help --json`).
  Rien à ajouter.
- **Fiche sœur.** La fiche
  [Process : un compte par phase, le détail au zoom](../done/20261209070145541_process-vue-d-ensemble-compte-par-phase.md)
  prévoyait un compte d'étapes pour la boîte à outils. Ce critère tombe avec cette fiche : il est
  recalé là-bas. Les deux fiches touchent `ProcessMap.tsx` : à construire l'une après l'autre, ou
  dans le même lot.

## Critères d'acceptation

- [x] **Mise en page.** Dans `processLayout.test.ts`, le test « pose les trois phases du flux
  en ligne, dans l'ordre, et l'archive à part » est retourné. Sur le vrai contrat publié, la
  mise en page n'a ni boîte ni étape `ezk-archive`. Le flux ne bouge pas. Les autres tests du
  fichier passent ; seul le test « range les étapes de chaque phase en rang » est restreint aux
  skills du flux, puisque l'archive n'a plus d'étape posée. Preuve du relecteur : l'ancienne et la
  nouvelle mise en page, sur le vrai contrat, donnent les mêmes phases, étapes et arcs du flux.
- [x] **Écran.** Dans `ProcessMap.test.tsx`, le test « les trois phases du flux, et l'archive
  dans la boîte à outils » est retourné. Les trois phases sont affichées. « L'archive »,
  « Boîte à outils · hors du flux » et le bouton « Zoomer sur L'archive » sont absents.
- [x] **Pas de code mort.** Ce qui ne servait qu'à l'outil est supprimé : `tools` et
  `toolsLabel` dans la mise en page, le titre de la boîte à outils, l'étiquette « outil », la
  teinte d'outil et le libellé « Outil » du panneau. Preuve : la commande de la section
  « Comment vérifier » ne trouve plus rien.
- [x] **Contrat inchangé.** `ezk process show --json` publie toujours `ezk-archive` avec
  `outil: true`. La branche ne touche ni la commande ni son contrat.
- [x] **L'archive reste trouvable.** `ezk help --json` liste toujours `ezk-archive`. C'est la
  source de l'onglet « L'annuaire ».
- [x] **Preuve avant/après.** Deux captures de Process › Le déroulé, à la vue d'ensemble, sont
  jointes : avant, quatre boîtes ; après, les trois phases du flux seulement.

## Données affichées et leur source

| Donnée | Source | Statut |
|---|---|---|
| phases du flux, leurs étapes et boucles | `ezk process show --json` → `skills[]` où `outil` est faux, `liens[]`, `boucles[]` | publié |
| drapeau « outil » (pour l'exclure) | `ezk process show --json` → `skills[].outil` | publié |
| l'archive dans l'Annuaire | `ezk help --json` → `skills[]` | publié |

## Comment vérifier

```bash
ezk --root . process show --json | jq '.skills[] | select(.id=="ezk-archive") | .outil'   # → true
ezk --root . help --json | jq '[.skills[].id] | index("ezk-archive") != null'               # → true
grep -rn "toolsLabel\|Boîte à outils\|pr-p-tag" products/cop1/packages/web/src/board        # → rien
pnpm --filter @cop1/web test -- processLayout ProcessMap
```

Puis lancer mission control (`pnpm cop1:dev`) et ouvrir Process › Le déroulé : trois boîtes,
aucune archive. C'est l'écran des deux captures.

- Captures avant / après dans `docs/pr-evidence/20261209202801520/` (Process › Le déroulé, vue d'ensemble) :
  - [avant : quatre boîtes, l'archive dans la « Boîte à outils · hors du flux »](../../docs/pr-evidence/20261209202801520/deroule-before.png)
  - [après : les trois phases du flux seulement](../../docs/pr-evidence/20261209202801520/deroule-after.png)

## Mesure de suivi

- Le PO ne relève plus l'archive comme « étape du process » sur la page Process.

## Notes

- Décision PO du 2026-11-17 (archive = outil, hors du flux) prolongée le 2026-12-09 (hors du
  schéma tout court).
- Priorité P1 posée par l'agent, alignée sur la fiche sœur : à confirmer par le PO.
- Groom du 2026-12-09, passe « critères testables » gardée par le PO : tests à retourner nommés,
  code mort à retirer, preuve avant/après exigée.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale (pnpm gate + tests web + typecheck web) | ✅ |
| Revue adverse ezk-reviewer | ✅ GO |
| Before / after (UI) | ✅ docs/pr-evidence/20261209202801520/ |
