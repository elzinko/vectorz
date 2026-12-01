---
id: verifie-avant-de-dire-impossible
level: SHOULD
title: Vérifier la maquette et la donnée publiée avant de déclarer un écran « non publié » ou « impossible »
---

**En clair.** Avant de conclure qu'un écran ne peut pas montrer une donnée (« non publié »)
ou qu'un élément de la maquette est impossible à implémenter, le vérifier à DEUX sources :
la maquette elle-même (son `.dc.html` : l'affiche-t-elle aussi en « non publié » ?) et la
donnée que la méthode publie (`ezk <domaine> show --json`). Ne jamais conclure de mémoire.

**Symptôme.** Run « maquette totale » (sprints 29-40) : sous le garde-fou du /goal, le pilote
a déclaré trois fois un écran impossible à remplir. Deux fois il se trompait. L'étape d'une
règle dans le process était déjà publiée par `ezk process show --json` ; le nom de deux
objectifs était écrit dans la maquette (page Milestones). Seul « Installer » était vraiment
sans objet. Pendant de la règle `mission control n'invente aucune donnée` (ADR-086) : ne pas
inventer, mais ne pas conclure trop vite au manque non plus.

**Mesure (removability).** Sur les 5 prochains « non publié » ou « impossible » déclarés, 0 cas
où la donnée était en fait publiée par la méthode ou l'élément présent dans la maquette.

Origine : capture `docs/captures/2026-12-01-retro-run-maquette-totale.md` (proposition 1).
