---
id: "20261129191418574"
title: "`ezk retro captures --json` publie la mesure de chaque proposition"
type: feature
priority: P3
product: mega-city
milestone: donnees-justes
version:
labels: [theme:mission-control, contrat]
status: shipped
blocked:
depends: []
pr: "local (e0d0a17e)"
evidence: none # sortie de commande, aucun écran dans cette fiche
created: 2026-11-29
---

# 20261129191418574 — `ezk retro captures --json` publie la mesure de chaque proposition

**En clair.** Chaque proposition d'une rétro porte une mesure : le chiffre qui dira si elle a marché. Cette mesure n'existe que dans le texte de la capture. La commande qui publie les rétros ne la donne pas, donc l'écran doit la deviner par son rang. On la publie.

**Si tu arrives frais.** La méthode publie ses données par des commandes `ezk … --json`. Mission control,
l'écran des projets, lit ces sorties et n'invente rien (ADR-086) : ce qui n'est pas publié s'affiche
« non publié ». Publier un champ de plus, c'est ce qui permet à l'écran de le montrer.

## Contexte / Problème

La page d'une rétro, dans mission control, montre la mesure sous chaque proposition. Faute de champ publié, elle la lit dans le texte de la capture, par le rang de la proposition. Si les comptes diffèrent, elle dit « non publié ». Voir
[La page d'une rétro se lit sans effort](20261129175144587_page-retro-se-lit-sans-effort.md).
Les 64 captures déjà archivées n'ont pas de champ `mesure` dans leur en-tête.

## Valeur

La page d'une rétro devine la mesure d'une proposition par son rang dans le texte. Un rang décalé affiche la mesure d'une autre proposition : une donnée fausse sans alerte. Publier le champ supprime la devinette.

## Proposition

1. `ezk retro captures --json` publie un champ `mesure` par proposition, lu dans l'en-tête de la capture quand il y est.
2. Le gabarit de capture reçoit le champ. Les captures anciennes ne sont pas réécrites : sans champ, la valeur est vide.
3. Le contrat reste dans sa version : champ ajouté.

## Critères d'acceptation

- [x] Une capture qui porte `mesure` dans son en-tête la publie ; une capture ancienne publie une valeur vide, sans erreur.
- [x] Le gabarit de capture et `retro captures --check` connaissent le champ.
- [x] Schéma et exemple du contrat régénérés ; `board:contract --check` passe.
- [x] Les 64 captures existantes passent sans modification.

## Comment vérifier

- `ezk retro captures --json` sur le dépôt : une capture récente porte `mesure`, une ancienne non
- `pnpm --dir products/mega-city gate`

## Notes / décisions

- 2026-11-29 — Idée née du contrôle « prête » du sprint 35 (ezk-pm). Décision du même jour : l'écran lit d'abord la mesure dans le texte ; ce champ viendra ensuite. À confirmer par le PO.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Quatre critères, une surface (la commande et son gabarit) : tient dans un sprint.
