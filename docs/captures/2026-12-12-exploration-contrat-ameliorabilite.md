---
type: exploration
date: 2026-12-12
theme: "Le contrat d'améliorabilité : ce qu'il promet, ce qui existe déjà, trois tailles possibles"
scope: "Exploration demandée à la revue du backlog du 2026-12-12, sans rien construire. Relu : la fiche 0165, la fiche des garde-fous 20260813131259846, l'ADR-030 (proposé), la fiche livrée 0044 et le code de tools/outcomes, la rétro outillée (ezk retro, gabarit de capture), les comptes rendus de sprint. Chiffres relevés sur le dépôt le 2026-12-12."
participants: [exploration]
---

# Le contrat d'améliorabilité : trois tailles possibles (2026-12-12)

**En clair :** la rétro propose déjà des améliorations chiffrées, et tu les tranches. Ce qui manque,
c'est le retour : personne ne revient vérifier si la mesure promise a été tenue. Je propose de
commencer par ce retour, en un sprint, sans nouveau registre ni anti-triche. Le contrat complet des
deux fiches reste la troisième marche, à tirer seulement si les deux premières servent.

> **Suite du même jour.** Le PO ne veut pas être l'arbitre : chaque promesse doit se mesurer par un
> outil de la méthode, et lui n'arbitre que le non-mesurable. La version 1 ci-dessous est donc
> écartée. La forme retenue pour la suite est dans le
> [brainstorm](2026-12-12-brainstorm-mesurer-la-methode.md) et dans
> l'[ADR-091](../adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md). Le reste de cette note,
> état des lieux et questions de l'ADR-030, reste valable.

## 1 · Ce que le contrat promet

Le contrat dit comment la méthode s'améliore sans se mentir. Il tient en quatre promesses.

- **Partir d'un chiffre.** Une amélioration naît d'une faiblesse mesurée, pas d'une impression.
- **Ton accord d'abord.** Rien ne change dans la méthode sans ton accord. L'ADR-030 veut une preuve
  de cet accord qu'un agent ne peut pas fabriquer.
- **Une mesure et une échéance.** Chaque amélioration dit comment on saura qu'elle a marché, et quand.
- **Un arbitre extérieur.** Ce n'est pas la méthode qui dit « ça a marché ». C'est un tiers : le
  mesureur, ou toi.

Analogie : un élève ne note pas sa propre copie. La rétro, c'est l'élève qui rend un devoir. La mesure,
c'est le barème. Le verdict, c'est la note, et elle vient de quelqu'un d'autre.

La boucle complète, et l'endroit où elle s'arrête aujourd'hui :

```
mesurer → proposer → tu tranches → on applique → l'échéance tombe → verdict → garder / ajuster / retirer
   ✅         ✅          ✅             ✅               ❌               ❌                 ❌
                                                  ^
                                   aujourd'hui, la boucle s'arrête ici
```

## 2 · Ce qui existe déjà

La moitié aller de la boucle existe. Elle a été construite après l'ADR-030, sous le nom de rétro.

- **La rétro.** Elle propose, avec un symptôme et souvent une mesure. Tu tranches par
  `ezk retro decide`. La capture garde tout dans git : 67 captures, 219 propositions, 147 retenues.
- **Le champ `mesure:` des captures.** Il est récent : 9 propositions le remplissent, toutes retenues,
  datées du 1er et du 9 décembre.
- **Les mesures des règles.** 21 règles du catalogue sur 99, et les 3 règles du projet, portent une
  « Mesure (removability) » en prose. Mission control l'affiche.
- **Les comptes rendus de sprint.** `docs/sprints/` en garde 111, committés. Les 17 derniers ont
  aussi leur JSON : durée, fiches livrées, blocages, intégrations. Les jetons y sont
  souvent à zéro.
- **Le mesureur de la fiche 0044.** `pnpm outcomes:measure` calcule le temps de cycle et « PR sans
  retouche » sur les 30 dernières PR. Son registre est gitignoré : il n'existe sur aucun checkout
  aujourd'hui. Sa métrique de PR s'assèche, car le flux est local (`github: false`). Et il ne sait pas
  dire si une retouche vient d'un humain : agents et PO partagent la même identité git.
- **Le carnet `journal/learnings.md`.** Il ne contient toujours que sa ligne d'exemple.

**Ce qui manque, c'est le retour.** Je n'ai trouvé aucune capture qui relit la mesure d'une rétro
passée. Aucune règle n'a été retirée sur sa mesure. Le moment est bon : les plus anciennes promesses
chiffrées datent du 1er décembre, et aucune n'est encore échue.

**Ce que ça change au contrat de juillet.** L'ADR-030 a été écrit avant la rétro outillée. Il invente
un circuit à côté : un type de fiche `amelioration`, un fichier `lifecycle.jsonl`, un kit émetteur. La
rétro fait déjà ce travail, avec ses captures et `retro decide`. On peut greffer le contrat sur la
rétro, au lieu de construire à côté.

## 3 · Trois tailles possibles

### Version 1 — « Le bilan des promesses » (un sprint)

Elle ferme la boucle à la main, avec ce qui existe.

- Chaque proposition retenue avec une mesure reçoit une échéance. L'échéance est une date, ou un
  nombre de clôtures de sprint. Les clôtures se comptent sur `docs/sprints/`. Les runs autonomes, eux,
  ne laissent pas de trace fiable : le journal de supervision compte les sprints.
- Une commande en lecture seule liste les promesses : en cours, échues, jugées.
- Au début de chaque rétro, les promesses échues passent devant toi. Tu dis : tenue, ratée, ou on ne
  sait pas. Ta réponse s'écrit dans la capture d'origine, par la même voie que `retro decide`.
- Une promesse ratée devient une proposition « retirer ou ajuster ». Jamais un retrait automatique.
- Pas de nouveau registre : tout reste dans les captures, committées.

L'arbitre, c'est toi. Ton accord reste « sur l'honneur » : un agent pourrait l'écrire à ta place, et
la note le dit. La version 1 se mesure elle-même : sur les 3 prochaines rétros, chaque promesse échue
reçoit un bilan, et au moins un bilan mène à une décision. Sinon, on la retire.

### Version 2 — « Un script rend le verdict quand il le peut » (deux à trois sprints)

Elle remplace ton jugement par un calcul, là où un calcul est possible.

- Une mesure peut s'écrire sous forme calculable : une métrique, un seuil, une fenêtre.
- Le mesureur de la fiche 0044 se rebranche sur les comptes rendus de sprint et sur git, plus
  seulement sur les PR.
- Quand la mesure est calculable, le script rend le verdict. Sinon, tu restes l'arbitre.
- Le script écrit ses verdicts dans un fichier à lui, committé.
- Le texte court du contrat s'écrit alors, sur du vécu. L'ADR-030 est amendé puis accepté.

À mon estimation, 3 des 9 mesures écrites aujourd'hui se calculent avec les données de la méthode : le
lint rouge après une clôture, le dossier de revue mal rangé, la fiche du portier passée « prête ».
Correction du même jour : en lisant aussi les transcripts des agents, 7 des 9 se mesurent. Le détail
est dans le brainstorm.

### Version 3 — « Le contrat complet, anti-triche » (quatre à six sprints)

C'est le contenu actuel des deux fiches : un guichet d'écriture qui refuse sans preuve, une copie
témoin hors du projet, un réveil calendaire, une preuve d'accord infalsifiable, un registre des
parties gelées de la méthode, un panel adverse.

Elle se justifie si une triche ou une dérive est constatée. Ou si la méthode tourne un jour hors de ta
machine, sans toi pour relire. Aucun des deux n'est vrai aujourd'hui.

### Ma recommandation

Version 1 maintenant. Version 2 si, après 3 rétros, les bilans sont donnés et mènent à des décisions.
Version 3 reste parquée.

## 4 · Les décisions qui te reviennent

Trois questions pour lancer la version 1 :

1. **Greffer le contrat sur la rétro ?** Ma reco : oui. Le type de fiche `amelioration` et le fichier
   `lifecycle.jsonl` sont alors abandonnés : la capture est le registre de la méthode.
2. **Toi comme arbitre, sur l'honneur, en version 1 ?** Ma reco : oui. Le script arbitre en version 2.
3. **Par quoi commencer ?** Ma reco : les 9 promesses déjà chiffrées et les suivantes. Les 24 règles à
   mesure en prose viendront plus tard, par une fiche à part.

Les deux questions de l'ADR-030 :

4. **Un registre ou deux ?** Autrement dit : un carnet par auteur, ou un seul carnet où chaque ligne
   dit qui l'a écrite. Ma reco : deux, et ils existent presque. Les captures pour la méthode et tes
   décisions. Un fichier de verdicts pour le script, en version 2. Les deux committés dans git : le
   registre gitignoré du mesureur, lui, a été perdu.
5. **Quelle preuve de ton accord ?** Trois options :
   - **Ta parole consignée.** `retro decide`, puis un commit. Gratuite, mais un agent peut l'imiter.
   - **Une approbation GitHub**, l'option de l'ADR. Elle ne marche pas ici. Le flux est local. Et les
     PR partent de ton compte : GitHub ne te laisse pas approuver ta propre PR.
   - **Un commit signé par une clé qui demande ton doigt**, Touch ID ou clé USB. C'est la seule preuve
     qu'un agent ne peut pas produire. Coût : un réglage, puis un geste par décision. Aucune signature
     n'est configurée aujourd'hui.

   Ma reco : ta parole consignée, étiquetée « sur l'honneur », jusqu'à la version 3.

Deux questions pour plus tard :

6. **Le sort des fiches et de l'ADR.** Ma reco : la fiche 0165 est réécrite au périmètre de la
   version 1. La fiche des garde-fous reste parquée : elle devient la version 3. L'ADR-030 est amendé
   après la version 1 vécue, comme il le prévoit lui-même.
7. **Le mesureur de la fiche 0044.** Le rebrancher sur les comptes rendus de sprint en version 2, ou le
   laisser dormir. Ma reco : le rebrancher, c'est la pièce qui permet le verdict sans toi.

## 5 · Ce qu'il te reste à faire

Choisis une version, et réponds aux trois premières questions. Ensuite, je mets à jour la fiche 0165 :
découpe, critères, « Comment vérifier ». Rien n'est construit ni poussé d'ici là.

## Sources

- [Le contrat d'améliorabilité v0.1](../../features/done/0165-contrat-ameliorabilite-v01-mvp-b.md) (fiche 0165)
- [La méthode ne note pas ses propres améliorations](../../features/20260813131259846_ameliorabilite-surfaces-gelees-gated-adr030.md) (fiche 20260813131259846)
- [ADR-030 — Contrat d'améliorabilité v0.1](../adr/ADR-030-contrat-ameliorabilite.md)
- [Le mesureur d'outcomes](../../features/done/0044-mesureur-outcomes-script-append-mvp-a.md) (fiche 0044) et [son README](../../tools/outcomes/README.md)
- [Le gabarit de capture de rétro](../../products/mega-city/skills/ezk-retro/references/capture-template.md), champ `mesure`
- [La dernière rétro](2026-12-09-retro-run-process-et-regles.md), exemple de promesses chiffrées

Comment les chiffres ont été relevés :

- Captures, propositions, mesures : `ezk retro captures --json`, filtré sur le champ `mesure`.
- Règles à mesure : recherche de « removability » dans `products/mega-city/rules/` et `.vectorz/rules/`.
- Comptes rendus : fichiers `.md` et `.json` de `docs/sprints/`.
- Registre du mesureur : absence de `.improvement/` dans le checkout principal et dans ce worktree.
- Signature : `git config --get commit.gpgsign` ne renvoie rien.
