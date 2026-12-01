---
id: "20261201120000304"
title: Quand la méthode tarde à répondre, mission control garde les dernières fiches lues ou dit « indisponible », jamais « 0 fiche »
type: bug
priority: P1
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control]
status: shipped
pr: "local (ba9c7111)"
evidence: before-after
created: 2026-12-01
---

# 20261201120000304 — Mission control ne montre plus « 0 fiche » quand la méthode tarde

**En clair.** Le 2026-12-01 à 13 h 25, la page Fiches de l'instance du PO affichait « 0 affichées sur
0 » pour vectorz. La méthode, elle, publie 645 fiches. Le serveur de mission control avait lancé
`ezk board show --json`, qui a dépassé son délai de 30 secondes sous la charge de plusieurs sessions.
Il a alors jeté les fiches et dit « indisponible »… mais la page Fiches n'affiche pas cet état : elle
compte zéro. Deux corrections. Le serveur garde la dernière lecture réussie pendant qu'il relit. La
page dit « indisponible » quand il n'y a vraiment rien, jamais « 0 ».

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`), servie
par un démon (`products/cop1/packages/app`). Le démon relaie `ezk board show --json` (ADR-086) par sa
source de plan (`features/board/ezkPlanSource.ts`, `boardProvider.ts`) ; `ezkExec.ts` coupe une
commande au bout de 30 secondes.

## Contexte / Problème

- Instance du PO, 2026-12-01 13 h 25 : `/api/board` donne `vectorz: 0 fiches`, `muti: 0 fiches`, avec
  `plan: { state: unavailable, reason: "ezk a mis trop longtemps à répondre (délai dépassé)" }` et
  `refreshing: true`. Quelques minutes plus tôt, la même instance servait 645 fiches pour vectorz.
- `ezk board show --json` sur vectorz prend 13,5 s à charge 6 (mesuré à 13 h 26). À la charge 19 vue le
  même jour, il dépasse 30 s.
- `boardProvider.ts` vide l'entonnoir, les versions et les fiches quand le plan n'est pas là, et le dit
  dans `plan` : c'est voulu (« jamais un faux chiffre »). Mais une relecture qui échoue efface la
  lecture précédente, qui était juste.
- `FichesView.tsx` ne lit pas `plan.state` : sans fiches, il écrit « 0 affichées sur 0 » et « aucune
  fiche ». C'est un faux chiffre à l'écran.
- `cop1:verifier` a relevé le même délai le 2026-12-01 (3 écarts sur 12, tous des délais).

## Valeur

C'est la panne la plus visible de « Mission control dit vrai » : le PO ouvre la page Fiches et lit
qu'il n'a plus rien. Garder la dernière lecture juste et nommer l'indisponibilité rend l'écran honnête
même quand la machine est chargée.

## Proposition

1. Le démon garde la dernière lecture réussie du plan d'un projet. Si une relecture échoue (délai,
   erreur), il continue de servir cette lecture avec `refreshing: true` et la raison de l'échec, au lieu
   de la vider. Sans aucune lecture réussie, rien ne change : `unavailable` et la raison.
2. La page Fiches lit `plan.state` : `loading` dit « lecture en cours », `unavailable` dit
   « indisponible : <raison> ». Jamais « 0 affichées sur 0 » quand le plan n'est pas là.

## Critères d'acceptation

- [x] Après une lecture réussie, une relecture en délai dépassé laisse les fiches servies ; un test du
  démon le prouve.
- [x] Sans lecture réussie, le démon sert `unavailable` et sa raison, comme aujourd'hui ; un test le
  garde.
- [x] La page Fiches affiche « indisponible » et la raison quand `plan.state` vaut `unavailable`, et
  « lecture en cours » pour `loading` ; un test web chacun.
- [x] La page Fiches ne montre jamais « 0 affichées sur 0 » quand le plan n'est pas `ok` ; un test le
  prouve.
- [x] `pnpm build`, `pnpm test` à la racine et `pnpm vitest run` du web sont verts.

## Comment vérifier

- `pnpm test` et `pnpm --dir products/cop1/packages/web exec vitest run`.
- vue fiches : sur une instance chargée, la page Fiches garde ses fiches, ou dit « indisponible ».

## Notes

- Capturée puis groomée le 2026-12-01 par le run /goal du PO, sur la panne vue en direct. Cinq
  critères, deux surfaces (le démon, l'écran) : tient dans un sprint.
- La lenteur de `ezk board show` elle-même n'est pas traitée ici. Voisine :
  [Le coût de `avancement` ne croît plus avec le nombre de branches](../20261129215402741_avancement-cout-croit-avec-les-branches.md).
