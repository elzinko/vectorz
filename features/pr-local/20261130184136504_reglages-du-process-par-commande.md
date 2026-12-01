> 🗎 Rendu de la fiche [features/20261130184136504_reglages-du-process-par-commande.md](../done/20261130184136504_reglages-du-process-par-commande.md)

# 20261130184136504 — Les réglages du process se changent par une commande, et la Configuration la montre

**En clair.** Quatre réglages d'un projet se changent encore à la main dans un fichier : la revue adverse, la gate de release, les techniques de grooming et le seuil de lot de la DoR. La maquette pose un crayon sur chaque ligne. On ajoute une commande par réglage, et l'écran la montre.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Il ne change rien lui-même : pour un réglage, il
MONTRE la commande de la méthode à lancer. Un bouton n'existe que si cette commande existe et aboutit.

## Contexte / Problème

La page Configuration dit pour ces lignes : « Aucune commande de la méthode ne change ce réglage ». Les niveaux
et le plugin GitHub ont déjà leur commande (`ezk config modeles set`, `ezk config github`). Les autres non.
La page DoR dit de même pour le seuil de lot.

## Proposition

1. La méthode gagne quatre écritures, sur le modèle de `ezk config github on|off` (même écrivain de
   `.vectorz/config.yml`, même refus d'une valeur inconnue, rien d'autre n'est touché dans le fichier) :
   - `ezk config review adverse run|skip`
   - `ezk config release gate on|off`
   - `ezk config grooming all|none`
   - `ezk dor threshold <n>|none` (écrit `health.min-ready` dans `.vectorz/dor.yml`, crée le fichier s'il manque)
2. `ezk config show --json` et `ezk dor show --json` relisent la valeur écrite. Aucun contrat ne change de forme.
3. La page Configuration pose le geste « Modifier » sur ces trois lignes ; la page DoR sur « Seuil de lot ».
   Le geste montre la commande exacte, avec ses valeurs possibles. Mission control ne la lance pas.
4. Restent en lecture, avec le fichier nommé : les critères ajoutés de la DoR et les autres contrôles de la gate
   (leur forme est une table, pas une valeur). La fiche le dit ; ce n'est pas un bouton inventé.

## Critères d'acceptation

- [x] Chaque commande écrit sa valeur, garde le reste du fichier, et sort en 2 sur une valeur inconnue sans rien
  écrire ; un test par commande, sur un dépôt jetable.
- [x] Après chaque écriture, `ezk config show --json` ou `ezk dor show --json` publie la nouvelle valeur.
- [x] La page Configuration montre « Modifier » et la commande exacte pour revue adverse, gate de release et
  grooming ; la page DoR pour le seuil de lot. Plus aucune de ces lignes ne dit « aucune commande ».
- [x] Chaque commande montrée est rejouée avec le vrai `ezk` sur un clone jetable, dans l'état où l'écran l'offre
  (fichier présent, fichier absent) ; le tableau des essais est dans la note de livraison.
- [x] `ezk help` liste les nouvelles écritures ; la gate complète de la méthode est verte.
- [x] Capture avant / après des pages Configuration et DoR.

## Comment vérifier

- `pnpm --dir products/mega-city gate`
- sur un clone jetable : `ezk --root <clone> config review adverse skip` puis `ezk --root <clone> config show --json`
- l'adresse de l'instance de mission control → Configuration → Process ; Configuration → DoR
- Preuves d'écran : Configuration [avant](../../docs/pr-evidence/20261130184136504/config-avant.png) / [après](../../docs/pr-evidence/20261130184136504/config-apres.png) · DoR [avant](../../docs/pr-evidence/20261130184136504/dor-avant.png) / [après](../../docs/pr-evidence/20261130184136504/dor-apres.png)

## Notes / décisions

- 2026-11-30 — Fiche née de l'inventaire des boutons de la maquette. La maquette dit « mission control lance la
  commande » ; ici l'écran la montre, comme pour tous les réglages déjà livrés. À confirmer par le PO.
- 2026-11-30 — Réserves du product-owner virtuel (DoR, GO). `grooming all` active toutes les techniques du catalogue, `none` n'en active aucune. `dor threshold none` retire le seuil. L'aide de `ezk` dit que `release gate off` et `review adverse skip` affaiblissent un contrôle. Ces commandes sont des réglages du PO : aucun agent d'un run autonome ne les lance.
2026-12-01 — Livrée. Quatre commandes nouvelles règlent un projet sans éditer le YAML à la main : `ezk config review adverse run|skip`, `ezk config release gate on|off`, `ezk config grooming all|none`, `ezk dor threshold <n>|none`. Chacune garde les commentaires et les clés voisines du fichier (même écrivain que `config github`), refuse une valeur inconnue en code 2 sans rien écrire, et refuse un YAML malformé en code 1 sans l'écraser. L'aide dit que `release gate off` et `review adverse skip` affaiblissent un contrôle, et qu'aucun run autonome ne les lance. La page Configuration pose « Modifier » sur revue adverse, gate de release et grooming ; la page DoR sur le seuil de lot ; chaque geste montre la commande exacte, mission control ne la lance pas. Vingt essais rejoués sur un clone jetable, tous conformes ; les valeurs montrées sont confrontées par test au source de la méthode.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ sur l'état fusionné avec main : écran 1149 tests, serveur local 728, gate complète de la méthode 2842 tests et 52 suites |
| Revue adverse | ✅ ezk-reviewer GO ; deux retouches de message après revue (threshold none sur fichier sans seuil, grooming qui remplace une sélection fine) |
| Before / after (UI) | Configuration [avant](../../docs/pr-evidence/20261130184136504/config-avant.png) / [après](../../docs/pr-evidence/20261130184136504/config-apres.png) · DoR [avant](../../docs/pr-evidence/20261130184136504/dor-avant.png) / [après](../../docs/pr-evidence/20261130184136504/dor-apres.png) |
