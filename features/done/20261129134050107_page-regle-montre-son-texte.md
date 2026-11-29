---
id: "20261129134050107"
title: "La page d'une règle, d'un paquet et d'un profil montre ce que la méthode en publie"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, loi, annuaire]
status: shipped
blocked:
depends: ["20261114131615350", "20261128124923463"]
pr: "local (df8db61e)"
evidence: before-after
created: 2026-11-29
---

# 20261129134050107 — La page d'une règle, d'un paquet et d'un profil montre ce que la méthode en publie

**En clair.** Sur la page d'une règle, la carte « Le texte » dit « non publié ». Depuis le 29 novembre, la
méthode publie ce texte, et le détail d'un paquet et d'un profil. Le serveur local de mission control ne le
relaie pas encore. On branche le relais et on remplit les cartes.

**Si tu arrives frais.** Une règle est un texte que les agents doivent suivre. Un paquet range des règles.
Un profil choisit des paquets pour un poste. Mission control n'invente rien (ADR-086) : il lit ce que la
méthode publie par ses commandes, à travers son serveur local. La maquette est la référence d'écran du PO :
pages « Une règle » et « Annuaire, onglet Profils ».

## Contexte / Problème

La commande `ezk law show regle:<id> --json` rend le texte complet d'une règle. Les commandes
`ezk law show bundle:<id> --json` et `ezk law show profile:<id> --json` rendent le détail d'un paquet et
d'un profil. Le serveur local ne connaît que `ezk law show --json`, la liste. La page d'une règle garde
donc « non publié » sur « Le texte ». L'onglet Profils de l'Annuaire dit « à publier » sur trois colonnes.

## Proposition

1. **Relais** : une route de lecture du serveur local rend un objet de la loi, à la demande, par
   `ezk law show <genre>:<id> --json`. Le genre est borné à `regle`, `bundle`, `profile`. L'identifiant
   est validé avant d'être passé à la commande.
2. **Page d'une règle** : la carte « Le texte » rend le texte publié, par le rendu Markdown déjà en place.
3. **Onglet Profils** : les colonnes « paquets · agents · skills » montrent ce que le profil publie.
4. Hors de ce que la méthode publie, chaque carte garde « non publié » et dit pourquoi.

## Critères d'acceptation

- [x] La route rend l'objet publié pour une règle, un paquet, un profil ; un genre ou un identifiant mal
  formé rend un refus clair, sans lancer de commande.
- [x] La carte « Le texte » d'une règle rend le texte publié ; méthode plus ancienne : « non publié ».
- [x] L'onglet Profils montre les paquets, agents et skills publiés d'un profil.
- [x] Les tests du serveur local et de l'écran passent.
- [x] Capture avant / après jointe pour la page d'une règle.

## Comment vérifier

- vue Règle : http://localhost:5274 → Loi → un clic sur une règle → carte « Le texte »
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261129134050107/` (règle avant → après, onglet Profils)

## Notes / décisions

- 2026-11-29 — Suite de « `ezk law show` par objet », livrée côté méthode le 29 novembre. Fiche née pendant
  le run « maquette en totalité ».
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Le serveur local lance la commande sans shell ; l'identifiant passe par une liste blanche de caractères, le genre par une liste fermée.
- 2026-11-29 — Livrée. Le relais lance la commande sans shell ; une seule fonction valide l'identifiant ; le genre est une liste fermée. Un cache en mémoire de 5 minutes évite de relancer six commandes à chaque ouverture de l'onglet Profils. Restent « non publié » : hôte cible et « lié à » d'un profil (la méthode publie `null`). Le détail d'un paquet est relayé mais aucun écran ne le montre encore. Dette notée par la revue : le message d'erreur renvoie la première ligne de l'erreur de la méthode.
