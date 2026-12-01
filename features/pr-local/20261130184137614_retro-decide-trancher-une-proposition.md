> 🗎 Rendu de la fiche [features/20261130184137614_retro-decide-trancher-une-proposition.md](../done/20261130184137614_retro-decide-trancher-une-proposition.md)

# 20261130184137614 — Trancher une proposition de rétro : une commande écrit la décision dans la capture, la page la montre

**En clair.** Une proposition de rétro attend ta décision : accepter ou écarter. La maquette pose un bouton « Trancher » à côté. Aujourd'hui rien n'écrit cette décision, sauf une édition à la main de la capture. On ajoute la commande, et la page d'une rétro la montre.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Il ne change rien lui-même : pour un réglage, il
MONTRE la commande de la méthode à lancer. Un bouton n'existe que si cette commande existe et aboutit.

## Contexte / Problème

Une capture de rétro (`docs/captures/AAAA-MM-JJ-retro-<slug>.md`) liste ses propositions dans son en-tête, chacune
avec un état : en attente, retenue ou écartée, puis la décision en clair et sa date. La page d'une rétro affiche
« en attente du PO », sans geste. La cloche compte ces décisions en attente.

## Proposition

1. `ezk retro decide <capture> <rang> accept|reject --decision "<phrase>"` écrit l'état, la phrase et la date du
   jour sur la proposition de ce rang. Elle ne touche à rien d'autre dans la capture.
2. Elle refuse, sans rien écrire : une capture inconnue, un rang hors liste, une proposition déjà tranchée
   (sauf `--force`), une phrase vide. La capture écrite passe `ezk retro captures --check`.
3. Elle n'applique rien : ni fiche créée, ni règle rangée. Le rangement reste le travail de la rétro.
4. La page d'une rétro pose « Trancher » sur chaque proposition en attente, et montre les deux commandes
   (accepter, écarter) avec le chemin de la capture et le rang déjà remplis. Mission control ne les lance pas.

## Critères d'acceptation

- [x] La commande écrit état, décision et date sur la bonne proposition ; le reste de la capture est identique à
  l'octet près ; la capture passe le contrôle des captures.
- [x] Les quatre refus sortent en erreur sans rien écrire ; un test par refus.
- [x] La page d'une rétro montre « Trancher » sur une proposition en attente, jamais sur une proposition tranchée ;
  les commandes montrées portent le bon chemin et le bon rang.
- [x] Les commandes montrées sont rejouées avec le vrai `ezk` sur un clone jetable (proposition en attente,
  proposition déjà tranchée) ; le tableau des essais est dans la note de livraison.
- [x] Après une décision, la cloche et la pastille « décisions PO » comptent une décision de moins.
- [x] `ezk help` liste la commande ; la gate complète de la méthode est verte ; capture avant / après de la page.

## Comment vérifier

- `pnpm --dir products/mega-city gate`
- sur un clone jetable : `ezk --root <clone> retro decide <capture> 1 accept --decision "Retenue."` puis
  `ezk --root <clone> retro captures --check <capture>`
- l'adresse de l'instance de mission control → Rétros → une rétro avec une proposition en attente
- Preuves d'écran : page d'une rétro [avant](../../docs/pr-evidence/20261130184137614/retro-avant.png) / [après](../../docs/pr-evidence/20261130184137614/retro-apres.png)

## Notes / décisions

- 2026-11-30 — Fiche née de l'inventaire des boutons de la maquette. La commande enregistre la décision du PO ;
  elle ne décide pas à sa place et n'applique rien. À confirmer par le PO.
- 2026-11-30 — Réserves du product-owner virtuel (DoR, GO). L'aide de la commande et le texte du skill `ezk-retro` disent que seul le PO tranche : aucun agent ne lance `ezk retro decide` de lui-même. Le compte de la cloche après une décision se prouve sur un clone.
2026-12-01 — Livrée. `ezk retro decide <capture> <rang> accept|reject --decision "<phrase>"` écrit l'état, la décision et la date sur la proposition de ce rang, et rien d'autre : rejouée sur 63 propositions réelles en attente, le reste de chaque capture est identique à l'octet près. Elle relit ce qu'elle va écrire et refuse si la capture ne se relit plus. Elle n'écrit que dans le dossier des captures, sur un fichier au nom d'une capture de rétro (chemin hors dossier, lien symbolique sortant, fichier mal nommé : refusés, code 1). Refus sans écriture : capture introuvable (1), rang hors liste (1), déjà tranchée sans `--force` (1), décision vide ou verbe inconnu (2). Sur un clone jetable, après une décision : cloche de 6 à 5, pastille de la capture de 5 à 4. L'aide et le skill de rétro disent que seul le PO tranche. La page d'une rétro montre « Trancher » sur chaque proposition en attente, avec les deux commandes prêtes ; mission control ne les lance pas. Limite connue, laissée telle quelle : un lien dur posé dans le dossier des captures vers un fichier extérieur passerait le contrôle (cas auto-infligé, relevé par la revue).


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ sur l'état fusionné avec main : écran 1144 tests, serveur local 728, gate complète de la méthode 2812 tests et 52 suites |
| Revue adverse | ✅ ezk-reviewer GO en seconde passe ; un premier NO-GO (une décision écrite sur plusieurs lignes abîmait la capture, cible non confinée) est corrigé et couvert par des tests |
| Before / after (UI) | page d'une rétro [avant](../../docs/pr-evidence/20261130184137614/retro-avant.png) / [après](../../docs/pr-evidence/20261130184137614/retro-apres.png) |
