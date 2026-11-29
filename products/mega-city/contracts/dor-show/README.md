# Le contrat de `ezk dor show --json`

## En clair

`ezk dor show --json` dit ce qu'une fiche doit avoir pour être « prête ». Il liste le socle de la
méthode, les critères que le projet y ajoute dans `.vectorz/dor.yml`, et le seuil de lot. Mission
control l'affiche tel quel, sans recopier aucun critère.

**Si tu arrives frais.** La « DoR » (Definition of Ready) est la porte « prête » : le grooming remplit
ses cases, et la commande `ezk backlog ready` refuse une fiche tant qu'il en manque une. Le socle est le
même pour tous les projets. Un projet peut y ajouter des critères dans `.vectorz/dor.yml`. La décision qui
fait de la méthode le seul lecteur de ces fichiers est
l'[ADR-086](../../../../docs/adr/ADR-086-la-methode-seul-lecteur-des-fiches-contrat-json.md).

## Ce qu'il y a ici

- `v1/schema.json` : le schéma JSON du format, version 1. Il tolère un champ ajouté.
- `v1/example.json` : la sortie de la commande sur un faux projet qui ajoute un critère et un seuil.

Les deux fichiers sont **générés**. Ne les modifie pas à la main :

```bash
pnpm --dir products/mega-city board:contract --write
```

Le test `src/__tests__/dor-contract.test.ts` échoue s'ils ne sont plus à jour.

## Les règles du format

1. **`schema_version` vaut `1`.** Il monte quand un champ disparaît ou change de sens. Un consommateur le
   lit d'abord et refuse une autre valeur en le disant.
2. **`socle` ne change pas d'un projet à l'autre.** Chaque critère porte sa `condition` (`null` quand il
   vaut pour toute fiche) et `verifie_par` : `script` pour le mécanique que `ezk dor check` range,
   `agent` pour le fond que `groom` et `ready` jugent.
3. **`fichier` vaut `null` quand le projet n'a pas de manifeste.** `ajouts` est alors vide et
   `seuil_de_lot` vaut `null` : ce n'est pas une erreur, c'est « le socle seul ».
4. **Un manifeste invalide fait échouer la commande** (code 1, la raison sur stderr). Un consommateur
   affiche alors « non publié » avec cette raison.
5. **`emplacement` dit où un projet déclare ses ajouts**, qu'il ait ce fichier ou non. Aucune commande
   n'écrit ce fichier : un ajout se fait en l'éditant à la main. Un consommateur ne montre donc pas de
   bouton « Modifier » : il nomme le fichier.
