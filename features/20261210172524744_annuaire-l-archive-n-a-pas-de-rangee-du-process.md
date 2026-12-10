---
id: "20261210172524744"
title: "Annuaire : la page de l'archive ne la présente plus comme une étape du process"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, annuaire]
status: idea
blocked:
depends: []
pr:
evidence: before-after
created: 2026-12-10
---

# 20261210172524744 — La page de l'archive ne la présente plus comme une étape du process

**En clair.** Depuis le sprint 109, le schéma du Process ne dessine plus l'archive : c'est un outil,
pas une étape. Mais dans l'Annuaire, sa page dit encore le contraire. Elle affiche « Sa rangée du
process : 1 · Portier, 2 · Clôture », avec un lien « Voir le process → ». Ce lien ouvre un schéma où
l'archive n'apparaît pas. La proposition : pour un outil, la page dit en clair « outil de la méthode,
hors du process », sans étapes numérotées ni lien vers le schéma.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`).
L'onglet « L'annuaire » liste les compétences (skills) et les agents de la méthode. Chacun a sa page,
dessinée par `ObjetView.tsx`. Un **outil** est un skill que la méthode marque `outil: true` dans
`ezk process show --json`. Aujourd'hui, seule l'archive (`ezk-archive`) l'est. Ses deux étapes,
Portier et Clôture, restent publiées dans ce contrat : elles décrivent comment l'outil marche, pas une
place dans le flux.

## Contexte / Problème

- Constat du 2026-12-09, à la revue de la fiche
  [Process : l'archive sort du schéma, elle reste un outil listé dans l'Annuaire](done/20261209202801520_archive-hors-du-schema-process.md).
  Le relecteur relève que deux pages de l'Annuaire présentent encore l'archive comme une étape :
  - la page de la compétence `/ezk-archive`, carte « Sa rangée du process » :
    « 1 · Portier » et « 2 · Clôture », puis « Voir le process → » ;
  - la page de l'agent `ezk-archive`, carte « Où il intervient dans le process » :
    « ezk-archive · 2 · Clôture », puis « Voir le process → ».
- Vérifié le 2026-12-10 sur le vrai contrat : `ezk process show --json` publie l'archive avec
  `outil: true` et deux étapes. L'étape « Clôture » cite l'agent `ezk-archive`. Aucune règle n'est
  citée, donc les pages des règles ne sont pas touchées.
- Le test d'écran ne voit pas le défaut. Dans `ObjetView.test.tsx`, le cas « un outil sans étape
  (hors flux) » donne à l'archive une liste d'étapes vide. Le vrai contrat, lui, en publie deux.

Ce qu'on lit aujourd'hui, puis ce qu'on veut :

```
Aujourd'hui (page /ezk-archive)              Demain
Sa rangée du process                         Sa place dans la méthode
  1 · Portier                                  Outil de la méthode, hors du process.
  2 · Clôture                                  (pas d'étape, pas de lien vers le schéma)
  Voir le process →
```

## Valeur

L'écran dit la même chose partout. Le PO a tranché le 2026-11-17 que l'archive est un outil, pas une
étape. Le schéma l'applique depuis le sprint 109. La page de l'Annuaire doit l'appliquer aussi, sinon
le lecteur reçoit deux réponses à la même question. Le lien « Voir le process → » mène aujourd'hui à
un schéma où l'objet est absent : c'est une impasse.

## Proposition

- **Écran seulement.** Quand une compétence est marquée `outil: true`, sa page remplace la carte
  « Sa rangée du process » par une phrase : « Outil de la méthode, hors du process. » Pas d'étapes
  numérotées, pas de lien « Voir le process → ».
- **Même règle pour l'agent.** La carte « Où il intervient dans le process » ignore les étapes d'un
  outil. Si l'agent n'a pas d'autre étape, elle dit « outil de la méthode, hors du process » au lieu
  de lister « 2 · Clôture ».
- **La donnée ne change pas.** `ezk process show --json` garde l'archive, son drapeau et ses étapes.
  C'est la même ligne que la fiche du sprint 109 : le contrat dit déjà « ceci est un outil », seul
  l'écran doit en tirer la conséquence.
- **La maquette ne tranche pas ce cas.** Relue le 2026-12-10 au grooming. Les pages d'exemple
  « compétence » et « agent » montrent `/ezk-sprint` et `ezk-reviewer`, deux objets du flux. Aucune
  page ne montre un outil. La page Process de la maquette dessine encore l'archive comme une 4e phase,
  « Se lever ». Elle date du 5 novembre, avant la décision du PO du 17 novembre. Sur ce point, la
  décision du PO l'emporte, comme au sprint 109. La phrase ci-dessus fait donc foi, avec la forme
  des cartes existantes.
- **Fiche voisine.** La fiche
  [Les pages d'une compétence et d'un agent montrent leur usage dans le projet](20261129171614949_competence-et-agent-leur-usage-dans-le-projet.md)
  touche la même carte, pour les compétences du flux. Les deux fiches modifient `ObjetView.tsx` : à
  construire l'une après l'autre.

## Critères d'acceptation

- [ ] **Le test colle au vrai contrat.** Dans `ObjetView.test.tsx`, l'archive de l'exemple porte ses
  deux étapes publiées (Portier, Clôture), avec l'agent `ezk-archive` sur Clôture.
- [ ] **Page de la compétence.** Sur `/ezk-archive`, la page dit « Outil de la méthode, hors du
  process ». Elle n'affiche ni « 1 · Portier », ni « 2 · Clôture », ni « Voir le process → ».
- [ ] **Page de l'agent.** Sur l'agent `ezk-archive`, la carte du process n'affiche plus
  « 2 · Clôture » ni « Voir le process → ». Elle dit que l'agent sert un outil hors du process.
- [ ] **Le flux ne bouge pas.** Une compétence du flux, par exemple `/ezk-backlog`, garde sa rangée
  du process et son lien. Un agent du flux, par exemple `ezk-dev`, garde ses étapes et son lien. Les
  tests existants de ces cas passent sans changement.
- [ ] **Contrat inchangé.** `ezk process show --json` publie toujours l'archive avec `outil: true` et
  ses deux étapes.
- [ ] **Preuve avant/après.** Deux captures de la page `/ezk-archive` dans l'Annuaire : avant, les
  étapes et le lien ; après, la phrase « outil de la méthode ».

## Données affichées et leur source

| Donnée | Source | Statut |
|---|---|---|
| drapeau « outil » d'une compétence | `ezk process show --json` → `skills[].outil` | publié |
| étapes d'une compétence ou d'un agent | `ezk process show --json` → `skills[].etapes[]` | publié |
| liste des compétences et agents | `ezk help --json` → `skills[]`, `agents[]` | publié |

## Comment vérifier

```bash
ezk --root . process show --json | jq '.skills[] | select(.id=="ezk-archive") | {outil, etapes: [.etapes[].titre]}'
# → { "outil": true, "etapes": ["Portier", "Clôture"] }
pnpm --filter @cop1/web test -- ObjetView
```

Puis lancer mission control (`pnpm cop1:dev`), ouvrir L'annuaire, puis la compétence `/ezk-archive`
et l'agent `ezk-archive`. Aucune des deux pages ne montre d'étape numérotée ni de lien vers le
schéma du process.

## Mesure de suivi

- Le PO ne relève plus l'archive comme « étape du process », ni sur le schéma, ni dans l'Annuaire.

## Notes

- Origine : point de revue non bloquant de la fiche du sprint 109, relevé par le relecteur
  (`ObjetView.tsx`, cartes « Sa rangée du process » et « Où il intervient dans le process »).
- Fiche demandée par le PO le 2026-12-10 (« Oui, écris-la »).
- Priorité P2 posée par l'agent : défaut visible mais sans blocage. À confirmer par le PO.
