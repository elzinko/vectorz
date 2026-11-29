> 🗎 Rendu de la fiche [features/20261128093846682_page-plugin-et-gestes-de-configuration.md](../done/20261128093846682_page-plugin-et-gestes-de-configuration.md)

# 20261128093846682 — La page d'un plugin, et chaque réglage de Configuration montre comment le changer

**En clair.** La page Configuration est en lecture seule : on voit « GitHub : coupé », sans page pour le
plugin ni moyen de savoir comment changer un réglage. La maquette donne une page au plugin GitHub et un
geste à chaque ligne. On construit la page, et chaque réglage montre la commande qui le change.

**Si tu arrives frais.** Un plugin est un module optionnel de la méthode : GitHub en est un, avec trois
réglages (pull requests, tests GitHub, revue Codex). Mission control lit ce que la méthode publie et ne
lance pas ses commandes (ADR-086). `CommandHint` est le composant qui montre une commande à lancer, sans
l'exécuter. La maquette est la référence d'écran du PO : pages « Configuration » et « Un plugin — GitHub ».

## Contexte / Problème

La maquette dessine Configuration « façon réglages » : un geste par ligne. Dans l'app, aucune ligne ne
propose de geste, et la ligne « GitHub » du bloc Plugins ne mène nulle part. La méthode publie les réglages
(`ezk config show --json` : `github.pr`, `github.ci`, `github.codexReview`, `integration`,
`adverseReview`, `releaseGate`, `groomingTechniques`, `agents[]`). Elle a aussi des commandes d'écriture
(`ezk config …`).

## Proposition

1. **Page du plugin GitHub.** En-tête : « GitHub », puce « activé » ou « coupé ». Carte « Réglages » : une
   ligne par réglage publié (« Pull requests », « Tests GitHub », « Revue Codex », « Intégration sans PR »),
   avec sa valeur et son explication derrière le « i ».
2. **Le lien.** Dans Configuration, la ligne « GitHub » du bloc Plugins ouvre cette page. Fil d'Ariane :
   Configuration › Plugins › GitHub.
3. **Un geste par réglage.** Sur la page du plugin et dans Configuration, chaque réglage que la méthode
   sait écrire porte un bouton en mots (« oui », « non », « Activer », « Désactiver », un crayon). Le clic
   montre la commande exacte avec `CommandHint`. Mission control n'exécute rien.
4. **Pas de geste sans commande.** Un réglage que la méthode ne sait pas écrire n'a pas de bouton. Les
   commandes montrées sont vérifiées contre `ezk help --json` : un test échoue si l'une d'elles n'existe
   pas.

Hors périmètre : exécuter la commande depuis l'écran ; ajouter un contrôle de gate ou une technique de
grooming (aucune commande n'existe pour cela).

## Critères d'acceptation

- [x] La ligne « GitHub » de Configuration ouvre la page du plugin, avec ses réglages publiés.
- [x] Chaque réglage dont une commande d'écriture existe porte un geste ; le clic montre cette commande,
  sans rien exécuter.
- [x] Aucun geste n'apparaît pour un réglage sans commande.
- [x] Un test vérifie que chaque commande montrée existe dans la liste publiée par la méthode.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Configuration : http://localhost:5274 → Configuration
- vue Plugin : http://localhost:5274 → Configuration → GitHub
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261128093846682/` (Configuration avant → après, page du plugin)

## Notes / décisions

- 2026-11-28 — La maquette dessine des champs « Enregistrer ». Tant que mission control n'écrit pas les
  réglages d'un projet, le geste montre la commande. Voir la fiche « Régler un projet ne change que ce
  projet, et le réglage est enregistré ».
- 2026-11-29 — Livrée. Chaque commande montrée a été rejouée sur une copie jetable du dépôt, par le développeur puis par le relecteur. Sans commande côté méthode (intégration sans PR, revue adverse, gate de release, grooming), l'écran nomme le fichier et la clé, sans bouton. La commande d'un niveau montre le modèle et l'effort entre chevrons, à choisir. Écarts avec la maquette : pas de champ « Enregistrer », pas de « Ajouter », pas de « Installer » — mission control n'écrit rien et la méthode ne publie pas de liste de plugins. Dette notée par la revue : les trois valeurs GitHub sont relues dans un texte du serveur local ; un champ structuré serait plus sûr.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 653 tests |
| Revue adverse | ✅ ezk-reviewer GO (commandes rejouées sur un clone jetable) |
| Before / after (UI) | ✅ Configuration [avant](../../docs/pr-evidence/20261128093846682/configuration-before.jpg) → [après](../../docs/pr-evidence/20261128093846682/configuration-after.jpg) · [page du plugin](../../docs/pr-evidence/20261128093846682/plugin-after.jpg) |
