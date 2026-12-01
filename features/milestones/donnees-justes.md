---
milestone: donnees-justes
nom: "Mission control dit vrai"
created: 2026-12-01
---

# Objectif « donnees-justes » — Mission control dit vrai

**En clair.** Chaque chiffre et chaque liste de mission control doit être ce que la méthode publie,
pour le bon projet, lu dans le bon dossier. Cet objectif réunit les fiches qui le prouvent par un
contrôle rejouable, plutôt que par une relecture humaine.

Créé le 2026-12-01 par le run /goal du PO (« il faut vraiment que la méthode affiche des données
correctes sur mission control »). Il passe en tête de l'ordre de marche, devant « Mission control
lisible ». La méthode lit ce fichier (`loaders/milestones.ts`) et publie le nom par
`ezk board show --json`.
