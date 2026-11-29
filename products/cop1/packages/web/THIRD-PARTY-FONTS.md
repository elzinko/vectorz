# Polices embarquées

Mission control livre les polices de la maquette avec l'app. Le navigateur les charge depuis le poste,
sans appel à un site extérieur. Les fichiers sont ceux des deux paquets npm ci-dessous. Le déclaratif
(`@font-face`) est dans `src/board/fonts.css`.

| Paquet | Police | Graisses livrées | Alphabets |
|---|---|---|---|
| `@fontsource/ibm-plex-sans` | IBM Plex Sans | 400, 500, 600, 700 | latin, latin étendu |
| `@fontsource/ibm-plex-mono` | IBM Plex Mono | 400, 500, 600 | latin, latin étendu |

## Licence

IBM Plex est publiée par IBM Corp. sous la **SIL Open Font License, version 1.1**. Cette licence autorise
l'usage, la copie et la redistribution des fichiers de police avec une application, à condition de garder
l'avis de droit d'auteur et le texte de la licence, et de ne pas vendre les polices seules.

- Texte complet : <https://openfontlicense.org> (copie aussi dans `node_modules/@fontsource/ibm-plex-sans/LICENSE`
  et `node_modules/@fontsource/ibm-plex-mono/LICENSE`, livrée avec chaque paquet).
- Avis : Copyright 2019 IBM Corp. All rights reserved.

Ajouter une graisse ou un alphabet se fait dans `src/board/fonts.css` ; le test `src/board/fonts.test.ts`
refuse tout ce qui n'est pas dans la liste de la maquette.
