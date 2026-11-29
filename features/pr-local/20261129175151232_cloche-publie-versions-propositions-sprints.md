> 🗎 Rendu de la fiche [features/20261129175151232_cloche-publie-versions-propositions-sprints.md](../done/20261129175151232_cloche-publie-versions-propositions-sprints.md)

# 20261129175151232 — `ezk now --json` annonce aussi la version à poser, les propositions à trancher et les sprints sans rétro

**En clair.** La cloche de mission control ne sonne que pour deux choses : les fiches bloquées et les idées à
préparer. Elle se tait sur 61 fiches livrées sans numéro de version et sur des propositions de rétro que le PO
n'a pas tranchées. La méthode a pourtant ces chiffres. On lui fait publier ces alertes.

**Si tu arrives frais.** La méthode est la commande `ezk`. Elle publie des données ; mission control, l'écran,
les lit et n'invente rien (ADR-086). `ezk now --json` publie les alertes de la cloche : une alerte par élément
qui attend une décision. Cette fiche est le volet méthode. Sa sœur, côté écran, est
[La cloche range ses alertes par type et nomme le projet](../done/20261129175152332_cloche-triee-par-type-et-nommee-par-projet.md).

## Contexte / Problème

Le contrôle final du 29 novembre a compté des alertes de deux types seulement. `ezk now --json` le confirme (29 novembre au soir) :
58 alertes, 41 « idée à groomer » et 17 « fiche bloquée ». Rien d'autre.

Ce que fait le code (`products/mega-city/src/core/now-contract.ts`, `src/io/now-show.ts`) :

- **Version à poser.** Une alerte ne sort que pour un lot de version dont toutes les fiches sont livrées et
  qui n'a pas d'étiquette. Aucun lot n'est dans ce cas. Les 61 fiches livrées depuis `v0.23.0` ne déclenchent
  rien. Ce compte est pourtant publié ailleurs : `ezk board show --json`, `versions.prochaineCoupe`.
- **Propositions de rétro.** Seule la dernière capture est lue. Elle est toute tranchée. La capture du 24
  novembre garde 5 propositions en attente. En tout, `ezk retro captures --json` en compte 63, dans 28 captures.
- **Sprints sans rétro.** Le bloc « pas mesuré » dit : « pas encore calculables, le compte rendu d'un sprint ne
  dit pas s'il a eu sa rétro ». Ce n'est plus vrai : `ezk board show --json` publie `sprints[].retro`. 95
  sprints sur 97 y sont sans rétro. Mais 63 captures sur 64 ne nomment pas leurs sprints : beaucoup de ces 95
  ont été relus sans que la méthode le sache.
- **Questions de session.** Aucune source ne les mesure. Elles restent « pas mesuré ».

Le contrat `now-show/v1` connaît déjà ces types d'alerte. Seul le calcul manque.

## Proposition

1. **Version à poser.** Une alerte quand au moins 5 fiches sont livrées depuis la dernière étiquette. Elle dit le
   compte et l'étiquette : « 61 fiches livrées depuis v0.23.0 ». Son identifiant porte la dernière étiquette :
   une fois fermée, elle reste fermée jusqu'à la version suivante. L'alerte par lot complet reste.
2. **Propositions à trancher.** Une alerte par proposition en attente, dans les captures datées de moins de 14 jours avant la capture la plus récente, plus
   seulement la dernière. L'identifiant garde sa forme : fichier de la capture et rang.
3. **Sprints sans rétro.** Une alerte par sprint publié sans rétro et clos après la date de la capture la plus
   récente. Son identifiant est le nom du sprint. Un sprint déjà visé par une demande de rétro n'a pas cette
   alerte : la demande le dit déjà.
4. **Le bloc « pas mesuré » dit vrai.** Il garde les questions de session. Il remplace la phrase sur les
   sprints par celle-ci, en mots : les sprints plus anciens que la dernière rétro ne sont pas annoncés, parce
   que les anciennes captures ne nomment pas leurs sprints. Il ajoute une phrase sur les propositions : « N
   propositions plus anciennes attendent encore, non annoncées », avec N tiré de la même lecture que les alertes.
5. Le contrat reste en version 1 : aucun champ nouveau, aucun type nouveau. L'exemple rangé est régénéré.
6. Chaque alerte nouvelle se ferme et se rouvre par `ezk now close` et `ezk now reopen`, comme les autres.

## Critères d'acceptation

- [x] Avec au moins 5 fiches livrées depuis la dernière étiquette, `ezk now --json` publie une alerte
  `version-a-poser` qui dit le même compte que `versions.prochaineCoupe.livrees`. Avec 4 ou moins, aucune.
- [x] Une proposition en attente dans une capture de moins de 14 jours avant la plus récente sort en alerte
  `proposition-retro` ; une plus ancienne n'en a pas mais est comptée dans « pas mesuré ». Un test le prouve
  avec trois captures. Une capture illisible est nommée dans « pas mesuré », jamais ignorée.
- [x] Un sprint sans rétro, clos après la dernière capture, sort en alerte `sprint-sans-retro` ; un sprint
  plus ancien, ou déjà demandé, n'en a pas. Un test couvre les trois cas.
- [x] Le bloc « pas mesuré » ne dit plus que les sprints sans rétro sont incalculables, et dit le nombre des
  propositions anciennes non annoncées.
- [x] `ezk now close version-a-poser <id>` masque l'alerte, et le compte des alertes fermées monte de un.
- [x] Le schéma et l'exemple de `contracts/now-show/v1/` passent ; les tests du serveur local qui lisent ce
  contrat passent sans retouche.

## Comment vérifier

- `ezk now --json` dans vectorz : des alertes `version-a-poser`, `proposition-retro` et `sprint-sans-retro`
  apparaissent, à côté des deux types d'aujourd'hui
- `pnpm --dir products/mega-city gate`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Coupée en deux fiches sœurs, sans fiche chapeau : celle-ci publie, l'autre affiche. Trois
  calculs, un contrat et leurs tests remplissent déjà une séance.
- 2026-11-29 — Incertitude 1, le volume. Les 63 propositions en attente sortiront d'un coup, dont beaucoup
  d'anciennes. Le PO peut les fermer une à une. Le pilote peut préférer une borne, par exemple les captures
  des 30 derniers jours, dite dans « pas mesuré ».
- 2026-11-29 — Incertitude 2, la borne des sprints. « Clos après la dernière capture » est un choix de cette
  fiche, pour ne pas sortir 95 alertes dont la plupart seraient fausses. Aujourd'hui il donnerait les sprints
  du 28 et du 29 novembre. À confirmer par le PO.
- 2026-11-29 — Incertitude 3, le seuil de la version. La fiche alerte dès une fiche livrée. Un seuil plus haut
  est possible ; aucune règle de la méthode ne le fixe aujourd'hui.
- 2026-11-29 — L'infobulle de la cloche promet déjà « proposition de rétro ou version à poser ». Cette fiche
  rend la promesse vraie.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE, après trois bornes tranchées (ci-dessous) et chiffres remis à jour. Vague 1, seule fiche de méthode du lot : sa gate complète (`pnpm --dir products/mega-city gate`) tourne seule, sans autre story de méthode en même temps.
- 2026-11-29 — [ezk-pm] Borne (a), propositions : seulement celles des captures datées de moins de 14 jours avant la capture la plus récente (aujourd'hui : 6 propositions, celles du 17 et du 24 novembre). Les 57 autres ne sont pas annoncées, mais le bloc « pas mesuré » dit leur nombre, tiré de la même lecture. Raison : une alerte que le PO n'a plus le contexte de trancher est du bruit ; 63 lignes d'un coup noieraient la cloche. La borne est une constante nommée, facile à élargir. À CONFIRMER PAR LE PO.
- 2026-11-29 — [ezk-pm] Borne (b), sprints : seulement les sprints dont le jour est strictement après la date de la capture la plus récente, hors sprints déjà demandés (aujourd'hui : 4 sprints, ceux du 29 novembre). Raison : 95 alertes sur d'anciens sprints seraient fausses, 63 captures sur 64 ne nomment pas leurs sprints. Le bloc « pas mesuré » le dit. À CONFIRMER PAR LE PO.
- 2026-11-29 — [ezk-pm] Borne (c), version : au moins 5 fiches livrées depuis la dernière étiquette (aujourd'hui : 61). Raison : l'identifiant porte l'étiquette, donc une alerte fermée reste fermée jusqu'à la version suivante, et 5 évite de sonner après la première fiche d'un cycle. La méthode ne pose pas de numéro de version : elle annonce seulement. Constante nommée. À CONFIRMER PAR LE PO.
- 2026-11-29 — [ezk-pm] Chiffres remis à jour au 29 novembre au soir (le rédacteur avait 56, 29 et 46) : 61 fiches livrées depuis v0.23.0, 58 alertes (41 idées à groomer, 17 fiches bloquées).
- 2026-11-29 — [ezk-dev] Construit. Les trois bornes vivent en haut de `src/core/now-contract.ts` : `PROPOSITION_FENETRE_JOURS` (14, stricte : une capture à 14 jours pile n'est plus annoncée), `VERSION_SEUIL_FICHES` (5) et la règle des sprints (strictement après la capture la plus récente, dans `sprintAlerts`).
- 2026-11-29 — [ezk-dev] Les trois nouveaux types sont FERMABLES par `ezk now close`, sans exception à `CLOSABLE_ALERT_TYPES` (seule la demande de rétro ne l'est pas). Identifiants : `<capture>#<rang>` pour une proposition, le slug du compte rendu pour un sprint, `depuis-<étiquette>` pour la version (distinct de l'id d'un lot, qui est le numéro de version non posé) : fermée, elle ne revient qu'avec une nouvelle étiquette.
- 2026-11-29 — [ezk-dev] Choix à confirmer : sans aucune capture lisible, tous les sprints sans rétro sont annoncés (la borne « après la dernière capture » n'a pas de repère). Une capture illisible est nommée dans « pas mesuré » ; la phrase sur les propositions anciennes n'apparaît que s'il y en a.
2026-11-29 — Livrée. Sur le dépôt vectorz : 53 alertes avant, 65 après (6 propositions de rétro, 5 sprints sans rétro, 1 version à poser : « 64 fiches livrées depuis v0.23.0 ») ; « pas mesuré » dit que 57 propositions plus anciennes ne sont pas annoncées. Les trois types se ferment par `ezk now close`. Choix du développeur, à confirmer par le PO avec les trois bornes : sans aucune capture lisible, tous les sprints sans rétro sont annoncés. Limites notées par la revue : `now show` relit maintenant toutes les captures, trois fois par appel (1,2 s mesurée) ; l'identifiant d'une proposition porte son rang dans la capture, donc réordonner une capture déjà fermée décalerait l'alerte fermée ; une capture datée dans le futur masquerait les alertes réelles. Dette antérieure : la liste des types d'alerte vit à trois endroits (méthode, deux fichiers du serveur local).


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran 980 tests · serveur local 721 tests · gate complète de la méthode : 2777 tests, 52 suites de scripts, code 0 |
| Revue adverse | ✅ ezk-reviewer GO (bornes, identifiants, fermeture et réouverture attaqués ; aucun bloquant) |
| Before / after (UI) | N.A. — sortie de commande, aucun écran dans cette fiche ; l'affichage est une fiche à part |
