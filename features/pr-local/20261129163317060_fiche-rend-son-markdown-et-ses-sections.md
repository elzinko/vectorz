> 🗎 Rendu de la fiche [features/20261129163317060_fiche-rend-son-markdown-et-ses-sections.md](../done/20261129163317060_fiche-rend-son-markdown-et-ses-sections.md)

# 20261129163317060 — La page d'une fiche rend son Markdown, ses preuves d'écran et toutes ses sections

**En clair.** Sur la page d'une fiche, « Comment vérifier » s'affiche en texte brut : on voit les barrières de
code et le texte des images, pas les captures avant / après. Et « Proposition » et « Notes » disent « non
publié » alors que la fiche les contient. On rend le Markdown, on montre les captures, et la méthode publie
les deux sections qui manquent.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Le contrôle final du 29 novembre l'a relevé sur une fiche livrée et sur une idée. La commande
`ezk backlog show <id> --json` publie « En clair », le contexte, les critères et « Comment vérifier », mais ni
« Proposition » ni « Notes / décisions ». L'écran a déjà un rendu Markdown sûr (`markdownDocument`), que la
carte « Comment vérifier » n'emploie pas. Les preuves d'écran d'une fiche vivent dans
`docs/pr-evidence/<id>/` : ce sont elles que le PO veut voir sans ouvrir le fichier.

## Proposition

1. **Méthode** : `backlog show --json` publie `proposition` et `notes` pour chaque fiche, en texte. Le contrat
   reste en version 1 : champs ajoutés. Une fiche sans la section donne une valeur vide, jamais un texte
   inventé.
2. **Écran** : les cartes « Contexte », « Proposition », « Comment vérifier » et « Notes / décisions » passent
   par le rendu Markdown : blocs de code, listes, liens sûrs.
3. **Preuves d'écran** : une image citée dans « Comment vérifier » s'affiche, lue par le serveur local dans le
   dossier du projet, avec la même garde que la lecture d'un fichier Markdown : chemin borné au projet, types
   d'image seulement, taille bornée. Une image refusée ou absente dit pourquoi.
4. La pastille de l'objectif mène à la page de l'objectif (ce geste n'est plus dans la fiche des liens manquants).

## Critères d'acceptation

- [x] `backlog show --json` publie `proposition` et `notes` ; schéma et exemple régénérés ; les fiches
  existantes passent sans erreur. La sortie de la liste complète est mesurée avant et après (`| wc -c`, 484 Ko
  aujourd'hui) et reste sous 1 Mo, sans être coupée ; sinon les deux sections ne sortent que dans la forme
  par fiche (`backlog show <id> --json`).
- [x] « Comment vérifier » montre ses commandes en blocs de code, sans barrière visible ; aucun HTML ni lien
  dangereux d'une fiche n'est exécuté (un test le prouve).
- [x] Une capture avant / après citée par la fiche s'affiche dans la page ; un chemin hors du projet est
  refusé, et un test du serveur local le prouve.
- [x] « Proposition » et « Notes / décisions » montrent le texte publié ; une fiche sans ces sections dit
  « non publié ».
- [x] La pastille de l'objectif ouvre la page de l'objectif.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Fiche : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → une fiche livrée qui a des preuves d'écran
- `pnpm --dir products/mega-city gate`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : fiche livrée [avant](../../docs/pr-evidence/20261129163317060/fiche-livree-avant.png) / [après](../../docs/pr-evidence/20261129163317060/fiche-livree-apres.png) · idée [avant](../../docs/pr-evidence/20261129163317060/fiche-idee-avant.png) / [après](../../docs/pr-evidence/20261129163317060/fiche-idee-apres.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Trois volets liés (méthode, serveur local, écran) dans une story, comme `config-show` v2. La garde de chemin des images est le point à faire passer par `ezk-reviewer` en attaque : `..`, lien symbolique, extension trompeuse, fichier trop gros.

- 2026-11-29 — Fiche née du contrôle final. Servir une image est une lecture de plus par le serveur local :
  la garde de chemin est le point à faire relire.
2026-11-29 — Livrée. La liste complète de `backlog show --json` passe de 483 Ko à 715 Ko : sous la barre du Mo, donc les deux sections sortent dans la liste et dans la forme par fiche. Un lien relatif vers une image s'affiche comme une capture, parce que les fiches citent leurs preuves par lien. La garde de lecture est partagée avec le lecteur de fichiers Markdown (`guardedFile.ts`) : chemin réel sous la racine du projet seule, cinq types d'image, pas de svg, signature du format vérifiée, 4 Mo au plus. Dettes relevées par la revue, antérieures à cette fiche et partagées avec `/api/file` : une route de lecture n'est gardée que par l'hôte, pas par l'origine (une page tierce peut faire charger une image du projet, sans pouvoir la lire) ; un dossier intermédiaire remplacé par un lien entre le contrôle et l'ouverture tromperait la garde (il faut déjà écrire dans le projet). Mineur : ouvrir en non bloquant pour ne jamais attendre sur un tube nommé. Cosmétique : un point isolé entre deux captures citées sur la même ligne.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran 937 tests · serveur local 720 tests · gate complète de la méthode : 2759 tests, 52 suites de scripts, code 0 |
| Revue adverse | ✅ ezk-reviewer GO (route d'image attaquée sous dix angles, 285 tests ciblés rejoués ; code mort retiré après revue) |
| Before / after (UI) | [fiche livrée, avant](../../docs/pr-evidence/20261129163317060/fiche-livree-avant.png) · [après](../../docs/pr-evidence/20261129163317060/fiche-livree-apres.png) · [idée, avant](../../docs/pr-evidence/20261129163317060/fiche-idee-avant.png) · [après](../../docs/pr-evidence/20261129163317060/fiche-idee-apres.png) |
