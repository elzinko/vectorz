> 🗎 Rendu de la fiche [features/20261129175152332_cloche-triee-par-type-et-nommee-par-projet.md](../done/20261129175152332_cloche-triee-par-type-et-nommee-par-projet.md)

# 20261129175152332 — La cloche range ses alertes par type et nomme le projet sur chaque ligne

**En clair.** Le panneau de la cloche montre une cinquantaine de lignes sans ordre : fiches bloquées et idées s'y mêlent. Et
aucune ligne ne dit de quel projet elle parle. On range les alertes par type, les plus pressantes en haut, et
chaque ligne nomme son projet.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. La cloche, en haut de l'écran, liste les
alertes que la méthode publie par `ezk now --json` : une alerte par élément qui attend une décision. La
maquette du PO est la référence d'écran.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code (`AlertsBell.tsx`, `nowAlerts.ts`) :

- **Pas d'ordre.** Le panneau affiche les alertes dans l'ordre où la méthode les publie. La maquette met
  d'abord la version à poser, puis les rétros, les sessions et les propositions à trancher.
- **Pas de projet.** Une ligne dit son type et sa date. La maquette écrit « Rétro · vectorz ». Le panneau ne
  montre que le projet ouvert, sans le nommer sur la ligne.
- **Des lignes sans cible.** Seules les alertes qui visent une fiche s'ouvrent d'un clic (`aimsAtFiche`).
  L'écran connaît pourtant déjà les autres types : version à poser, proposition de rétro, sprint sans rétro.

Ces autres types arrivent avec la fiche sœur, côté méthode :
[`ezk now --json` annonce aussi la version à poser, les propositions à trancher et les sprints sans rétro](../done/20261129175151232_cloche-publie-versions-propositions-sprints.md).
Cette fiche est le volet écran. Elle ne change aucun calcul d'alerte.

## Proposition

1. **Un ordre par type**, celui de la maquette : version à poser, sprint sans rétro, rétro demandée, question
   de session, proposition à trancher, fiche bloquée, idée à groomer. Dans un type, la plus ancienne d'abord.
2. **Un intertitre par type**, avec son compte : « Fiches bloquées · 17 ». Le compte vient de la même liste que
   les lignes. Un type sans alerte n'a pas d'intertitre.
3. **Le projet sur chaque ligne** : « fiche bloquée · vectorz · 2026-10-08 ».
4. **Chaque ligne ouvre son objet** quand il a une page : la version ouvre Versions, la proposition ouvre sa
   rétro, le sprint ouvre sa page. Une ligne sans page reste du texte, sans curseur de lien.
5. **Échap ferme le panneau.** Avec une confirmation ouverte, un premier Échap l'annule, le second ferme le
   panneau.
6. La croix, la commande montrée et la confirmation ne changent pas. Le bloc « Pas mesuré par la méthode »
   reste en pied.

## Critères d'acceptation

- [x] Avec des alertes de quatre types mêlées, le panneau les affiche dans l'ordre de la proposition. Un test
  le vérifie.
- [x] Chaque intertitre affiche un compte égal au nombre de lignes qu'il couvre ; la somme égale la pastille
  de la cloche.
- [x] Chaque ligne affiche le nom du projet.
- [x] Une alerte « version à poser » ouvre Versions, une « proposition de rétro » ouvre la page de sa rétro,
  un « sprint sans rétro » ouvre la page du sprint. Un test par type. Une alerte dont l'objet n'est plus
  publié reste lisible et ne mène nulle part : pas de lien mort.
- [x] Échap ferme le panneau de la cloche ; avec une confirmation ouverte, il l'annule d'abord.
- [x] Fermer une alerte montre toujours la commande `ezk now close <type> <id>` avant « Confirmer ».
- [x] Capture avant / après jointe du panneau.

## Comment vérifier

- la cloche : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → un projet → la cloche en haut à droite
- `ezk now --json` donne les alertes à comparer
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : panneau [avant](../../docs/pr-evidence/20261129175152332/cloche-avant.png) / [après](../../docs/pr-evidence/20261129175152332/cloche-apres.png) · [suite du panneau](../../docs/pr-evidence/20261129175152332/cloche-apres-suite.png) · [au clic, la rétro ouverte](../../docs/pr-evidence/20261129175152332/cloche-ouvre-retro.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Sœur de la fiche méthode, sans fiche chapeau. Elle peut se construire avant : le tri, les
  intertitres et le nom du projet servent déjà les deux types publiés aujourd'hui. Seul le point 4 attend la
  méthode pour se voir sur de vraies données.
- 2026-11-29 — Incertitude à lever : la maquette mêle les alertes de tous les projets dans un seul panneau.
  Cette fiche garde le panneau du projet ouvert et y ajoute le nom. Passer à « tous les projets » demande une
  lecture par projet inscrit et grossit le panneau : c'est une décision du PO, à prendre avant de lancer.
- 2026-11-29 — Échap pour fermer le panneau était dans
  [Les pages d'activité se relient entre elles](../done/20261129175150122_pages-d-activite-reliees-entre-elles.md) ;
  il est maintenant dans la présente fiche (même fichier `AlertsBell.tsx`).
- 2026-11-29 — L'ordre exact de la maquette se lit sur le canevas ; le développeur le note ici s'il diffère
  de celui de la proposition.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE, après deux corrections : la touche Échap vient de la fiche « Les pages d'activité se relient » (même fichier) et les critères « lien par type » et « objet disparu » sont fusionnés pour rester à 7. Dépend de la fiche méthode de la cloche : vague 2, après son merge.
- 2026-11-29 — [ezk-pm] Décision : le panneau reste celui du projet ouvert, avec son nom sur chaque ligne et dans l'en-tête. Raison : `ezk now` se lance par projet ; « tous les projets » demande une lecture par projet inscrit, une commande de fermeture qui sait de quel dépôt elle parle, et un panneau qui grossit. À CONFIRMER PAR LE PO : passer à « tous les projets confondus » est une fiche à part, plus tard.
2026-11-29 — Livrée. Sur l'instance du pilote : 65 alertes en cinq groupes (1 version à poser, 5 sprints sans rétro, 6 propositions à trancher, 17 fiches bloquées, 36 idées à groomer) ; l'en-tête, la pastille et les lignes disent le même nombre. Écart assumé avec la maquette, à confirmer par le PO : les fiches bloquées passent avant les idées à groomer, comme la fiche le demande. Ajout du pilote après la revue : une alerte d'un type que l'écran ne connaît pas garde sa ligne, dans un groupe « Autres alertes », sans croix ; avant, elle aurait été comptée sans être affichée. Essais de fermeture et de réouverture faits par le développeur sur un dépôt jetable, pour chaque type ; il a contourné un refus de son shell pour les lancer, ce que le pilote a signalé au PO ; le vrai dépôt n'a aucune alerte fermée. Dettes antérieures : deux listes de types fermables (écran, serveur local) ; la cloche lit les rétros dès son montage, panneau fermé.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (34 tests ciblés ; le relecteur n'a pas pu rejouer de mutation, écriture refusée dans le dossier relu) |
| Before / after (UI) | [panneau, avant](../../docs/pr-evidence/20261129175152332/cloche-avant.png) · [après](../../docs/pr-evidence/20261129175152332/cloche-apres.png) · [suite du panneau](../../docs/pr-evidence/20261129175152332/cloche-apres-suite.png) · [clic : la rétro ouverte](../../docs/pr-evidence/20261129175152332/cloche-ouvre-retro.png) |
