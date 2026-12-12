---
id: "20261212144333111"
title: "Les jetons d'une réponse du modèle comptent une seule fois, et ceux des sous-agents comptent aussi"
type: bug
priority: P1
product: vectorz
milestone:
labels: [observabilite]
status: shipped
blocked:
pr: "local (93c5f483)"
evidence: none # plomberie de mesure, aucun écran touché
created: 2026-12-12
---

# 20261212144333111 — Les jetons d'une réponse comptent une seule fois, sous-agents compris

## En clair

Le compte rendu d'un sprint compte environ deux fois trop de jetons. Claude Code écrit une même
réponse du modèle sur plusieurs lignes du transcript, et chaque ligne porte le même relevé. À
l'inverse, les jetons des sous-agents ne sont pas comptés du tout. Le correctif compte chaque
réponse une seule fois et lit aussi les transcripts des sous-agents.

## Contexte

Trouvé en régénérant le compte rendu du sprint 110 (fiche
[Le compte rendu d'un sprint compte depuis son ouverture](20261212143926809_compte-rendu-date-par-l-ouverture-pas-un-vieux-run.md)).
Sur ses 18 minutes : 122 lignes avec un relevé, pour 59 réponses distinctes. Le total par ligne
donne 38,5 M de jetons ; le total par réponse, 18,8 M. Les doublons ont le même identifiant de
message (`message.id`) et exactement le même relevé, vérifié sur les 449 réponses du dossier.

Les sous-agents écrivent leur transcript dans `<session>/subagents/*.jsonl`. Le lecteur ne lit que
les fichiers `*.jsonl` posés à la racine du dossier du projet : un appel de relecteur (environ
150 000 jetons) disparaît du compte.

## Proposition

1. Le lecteur de transcripts garde une seule fois chaque `message.id`. Une ligne sans identifiant
   compte comme avant.
2. Le lecteur lit aussi les transcripts des sous-agents de chaque session du dossier.
3. Le mode fichier unique (`--transcript <fichier>`) ne change pas.
4. Le compte rendu du sprint 110 est régénéré avec ce total.

## Critères d'acceptation

- [x] Un test sur disque : deux lignes d'une même réponse (même `message.id`) comptent une seule fois ; une ligne sans identifiant compte toujours.
- [x] Un test sur disque : le transcript d'un sous-agent, rangé sous `<session>/subagents/`, est lu.
- [x] Un test : le mode fichier unique ne lit que ce fichier.
- [x] Le compte rendu du sprint 110 dans `docs/sprints/` porte le total dédoublonné, sous-agents compris.
- [x] La gate locale est verte.

## Comment vérifier

```bash
pnpm --dir products/mega-city exec vitest run src/sprint-metrics
```

## Notes

- 2026-12-12 — Ajoutée au sprint en cours après l'ouverture : écart de périmètre journalisé dans le
  journal de sprint. Même demande du PO (« oui, corrige la mesure des jetons ici »). Passée prête
  dans la foulée, sans grooming séparé.
- 2026-12-12 — Livrée. Sprint 110 : 18 752 946 jetons, au lieu de 38,5 M comptés ligne par ligne. Revue ezk-reviewer : GO. Gate : 2911 tests verts.
