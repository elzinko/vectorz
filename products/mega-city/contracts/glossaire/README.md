# Le contrat de `ezk glossaire show --json`

## En clair

`ezk glossaire show --json` sort le glossaire de la méthode : chaque mot, sa définition en une
phrase, l'endroit où il joue, son verdict (garder, traduire ou supprimer) et, s'il existe, son mot
Scrum. Mission control s'en sert pour les boutons « i » et pour l'onglet Glossaire de l'Annuaire,
sans recopier aucune définition.

**Si tu arrives frais.** Les définitions vivent dans `method/glossaire.yml`. Le compilateur de la
méthode refuse un terme en double, sans définition, sans lieu, au verdict inconnu, ou un renvoi vers
un terme absent. La décision qui fait de la méthode le seul lecteur de ses fichiers est
l'[ADR-086](../../../../docs/adr/ADR-086-la-methode-seul-lecteur-des-fiches-contrat-json.md).

## Ce qu'il y a ici

- `v1/schema.json` : le schéma JSON du format, version 1. Il tolère un champ ajouté.
- `v1/example.json` : la sortie de la commande sur trois termes écrits pour l'exemple. Il ne bouge
  pas quand un mot entre dans le vrai glossaire.

Les deux fichiers sont **générés**. Ne les modifie pas à la main :

```bash
pnpm --dir products/mega-city board:contract --write
```

Le test `src/__tests__/glossaire-contract.test.ts` échoue s'ils ne sont plus à jour. Un mot se
change dans `method/glossaire.yml`, jamais dans l'écran.
