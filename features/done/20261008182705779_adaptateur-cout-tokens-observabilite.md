---
id: "20261008182705779"
title: "Les jetons d'un sprint sont vraiment mesurés : le compte rendu trouve les transcripts de la session"
type: feature
priority: P1
product: vectorz
milestone:
labels: [observabilite]
status: shipped
blocked:
pr: "local (e1431abe)"
evidence: none # plomberie de mesure ; l'écran est la fiche 0056
created: 2026-10-08
---

# 20261008182705779 — Les jetons d'un sprint sont vraiment mesurés

## En clair

La mesure des jetons existe déjà, mais elle rend toujours zéro. Chaque compte rendu de sprint a une
case « jetons », et cette case vaut 0 depuis des semaines. La cause est un nom de dossier mal
calculé : le code cherche les transcripts de la session au mauvais endroit. Cette fiche corrige la
recherche, pour que chaque sprint dise enfin ce qu'il a consommé.

## Contexte / Problème

**Ce qui existe.** Le module `products/mega-city/src/sprint-metrics/` lit les transcripts de Claude
Code et additionne les jetons de la fenêtre du sprint (fiche
[jetons par mode](20261017110956989_jetons-par-mode-local-vs-pr-codex.md)). `sprint.sh close`
range le résultat dans `docs/sprints/<date>-sprint-<slug>.json`, champ `tokens`. Le stockage par
sprint est donc fait.

**Le symptôme, daté.** Le 2026-12-12, les six derniers comptes rendus ont tous `totalTokens: 0`.
Leur note dit « fenêtrage sprint vide (aucun message.usage dans la fenêtre) » ou « jetons non mesurés ».

**La cause, constatée le 2026-12-12.** Claude Code range les transcripts d'une session dans
`~/.claude/projects/<dossier>/`. Le nom de ce dossier ne garde que les lettres, les chiffres et les
tirets : tout autre caractère devient un tiret. `projectPathToClaudeSlug`
(`src/supervision/analyze.ts:87-91`) ne remplace que les `/`. Or nos sessions tournent dans
`.claude/worktrees/<nom>` : le point de `.claude` reste un point dans le nom calculé.

```
chemin   /Users/…/vectorz/.claude/worktrees/awesome-wiles-fbbedd
calculé  -Users-…-vectorz-.claude-worktrees-awesome-wiles-fbbedd    → absent
réel     -Users-…-vectorz--claude-worktrees-awesome-wiles-fbbedd    → existe
```

Aucun transcript n'est trouvé. La somme vaut zéro, et rien ne le signale comme une panne.

## Valeur

La mesure de la méthode commence par son coût. Sans ce chiffre, la rétro ne peut pas dire quel
sprint a brûlé le budget, ni si un réglage (mode `lean`, modèle d'un agent) a payé. Les ordres de
grandeur actuels (~85k jetons par appel d'agent) restent des anecdotes.

## Proposition

1. `projectPathToClaudeSlug` remplace tout caractère autre que lettre, chiffre ou tiret par un
   tiret, comme Claude Code.
2. Quand aucun dossier de transcripts n'est trouvé, le compte rendu le dit en clair : « aucun
   transcript dans `<dossier>` », jamais un zéro muet.

**Cœur ou module ?** Le chiffre fait partie du cœur : la rétro et le bilan de run en ont besoin, et
il vit déjà dans le compte rendu de sprint. La **source** du chiffre, elle, dépend de l'outil :
c'est un adaptateur derrière le port `TranscriptSource`. Un autre hôte que Claude Code brancherait
son propre adaptateur. Rien de plus à décider ici.

## Critères d'acceptation

- [x] Pour un chemin qui contient `.claude/worktrees/`, le nom de dossier calculé est celui que
      Claude Code crée (test unitaire sur ce chemin).
- [x] Un compte rendu de sprint fermé dans un worktree d'une vraie session porte `totalTokens > 0`.
- [x] Sans dossier de transcripts, la note du compte rendu nomme le dossier cherché.
- [x] La gate locale est verte.

## Comment vérifier

```bash
pnpm --dir products/mega-city exec vitest run src/supervision src/sprint-metrics
```

Puis fermer un sprint dans un worktree et lire `tokens.totalTokens` dans le JSON rangé sous
`docs/sprints/`.

## Hors périmètre

- **Les jetons par fiche.** Une fois les chiffres réels par sprint, on découpera la fenêtre par
  story. Une fiche à part, à créer quand cette correction est livrée.
- Le tableau de bord des coûts (fiche 0056) et le reste du lot observabilité.

## Notes / décisions

- Créée le 2026-10-08 (PO : « c'est vraiment important, cette histoire de consommation »).
- 2026-12-12 — Réécrite après la revue du backlog. Le PO croyait la mesure déjà faite : elle l'est,
  sauf la lecture des transcripts. Le corps d'origine proposait un nouveau port `MetricSink` vers
  `.quality/` ; le module `sprint-metrics` a été construit autrement depuis. Le corps d'origine reste
  dans l'historique git. Drapeau `deferred` retiré : la correction est petite et concrète.
- 2026-12-12 — Passée « prête » sur décision du PO (« oui, corrige la mesure des jetons ici »), contrôle d'entrée vert.
- 2026-12-12 — Livrée. Preuve réelle : le compte rendu calculé sur la session de ce worktree passe de 0 à 5 804 159 jetons (dont 5,77 M de cache lu). Revue ezk-reviewer : GO. Gate : 2902 tests verts.
