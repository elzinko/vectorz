---
id: "20261213110612324"
title: "Rafraîchir les deux verrous : fermer les 75 alertes Dependabot du 13 décembre"
type: chore
priority: P1
product: mega-city
milestone:
version:
labels: [dependances, securite]
status: idea
pr:
evidence: none # fichiers de verrouillage seulement, pas d'écran
created: 2026-12-13
---

# 20261213110612324 — Rafraîchir les deux verrous : fermer les 75 alertes du 13 décembre

**En clair.** Le push du 13 décembre a levé 75 alertes Dependabot sur vectorz, dont 4 critiques.
Elles ne cachent que 7 problèmes, chacun compté deux fois, et aucun ne touche du code exposé. Une
mise à jour des deux fichiers de verrouillage, sans changer de version majeure, les ferme toutes.

**Si tu arrives frais.** *Dependabot* est le robot de GitHub qui signale les failles connues dans
les dépendances. Un *fichier de verrouillage* (`pnpm-lock.yaml`) fige la version exacte de chaque
dépendance installée. vectorz en a deux : un à la racine, un dans `products/mega-city`.

## Contexte / Problème

Constat du 2026-12-13, au push de `main` (sprint 113, commit `04ad1d45`). Lecture des alertes
ouvertes par `gh api repos/elzinko/vectorz/dependabot/alerts --paginate` : 75 alertes, 4 critiques,
22 hautes, 41 moyennes, 8 basses. 37 viennent du verrou racine, 38 du verrou de mega-city.

| Groupe | Alertes | Pire gravité | Tourne ? | Exposé ? |
|---|---|---|---|---|
| Express : `proxy-addr`, `body-parser`, `qs` | 6 | critique | Non, jamais chargé | Non |
| `cross-spawn` | 4 | critique | Oui, le client MCP stdio lance des processus avec | Non, la faille ne vise que Windows |
| SDK MCP `@modelcontextprotocol/sdk` | 12 | haute | Oui, supervision en stdio | Non, les failles visent HTTP et OAuth, inutilisés |
| `zod` | 2 | haute | Oui, valide le JSON publié | Faible, il ne lit que des fichiers locaux |
| Outils de dev : `vite`, `undici`, `@vitest/mocker`, `source-map-js` | 21 | haute | Non, tests et serveur de dev | Faible, tout reste local |
| `hono`, `@hono/node-server` | 18 | moyenne | Non, jamais chargé | Non |
| `fast-uri`, `ip-address` | 12 | moyenne | Non, jamais chargé | Non |

52 alertes arrivent par le SDK MCP. Il installe un serveur HTTP complet, avec Express et Hono. vectorz
ne s'en sert qu'en stdio : ce serveur est installé, mais il ne démarre jamais.

Chaque version corrigée existe sur npm et reste dans les bornes déjà déclarées :

| Paquet | Version actuelle | Version corrigée | Borne qui l'autorise |
|---|---|---|---|
| `@modelcontextprotocol/sdk` | 1.30.0 | 1.32.0 | `^1.30.0` |
| `zod` | 4.5.4 | 4.6.6 | `^4.5.4` |
| `hono` | 4.13.13 (racine) / 4.13.5 (mega-city) | 4.13.16 | SDK MCP `^4.11.4` |
| `@hono/node-server` | 2.1.1 | 2.1.6 | SDK MCP `^2.0.5` |
| `proxy-addr` | 2.0.7 | 2.0.8 | express `^2.0.7` |
| `body-parser` | 2.3.0 | 2.4.0 | express `^2.2.1` |
| `qs` | 6.16.0 | 6.16.1 | express `^6.14.0` |
| `cross-spawn` | 7.0.6 | 7.1.0 | SDK MCP `^7.0.5` |
| `fast-uri` | 3.1.8 / 3.1.7 | 3.1.9 | ajv |
| `ip-address` | 10.7.0 (mega-city seul) | 10.7.4 | express-rate-limit |
| `vite` | 6.4.3 (racine) / 8.1.0 (mega-city) | 6.4.4 / 8.1.6 | web `^6.4.3`, vitest 4 |
| `@vitest/mocker` | 4.1.11 | 4.1.12 | vitest `^4.1.11` |
| `undici` | 7.30.0 (racine seul) | 7.30.1 | jsdom |
| `source-map-js` | 1.2.1 | 1.2.2 | vite, postcss |

## Proposition

1. Rafraîchir les deux verrous dans les bornes, comme la purge du 3 septembre (PR #206) : à la racine,
   puis dans `products/mega-city`.
2. Relever deux planchers dans `products/mega-city/package.json`, pour qu'un futur verrouillage ne
   redescende pas sous la version corrigée : `@modelcontextprotocol/sdk` à `^1.32.0` et `zod` à
   `^4.6.6`.
3. Ne toucher à aucun code. Aucune montée majeure n'est nécessaire.
4. Jouer la gate complète quand aucun autre run ne construit sur le dépôt (règle
   `un-seul-run-construit-a-la-fois`).

## Critères d'acceptation

- [ ] `pnpm audit` ne signale plus aucune vulnérabilité, à la racine comme dans `products/mega-city`.
- [ ] Les deux verrous portent le SDK MCP en 1.32.0 ou plus, et zod en 4.6.6 ou plus.
- [ ] `products/mega-city/package.json` déclare `@modelcontextprotocol/sdk` `^1.32.0` et zod `^4.6.6`.
- [ ] La gate locale est verte : lint, build, tests racine, tests web, tests mega-city, `test:scripts`.

**Mesure de suivi** — après le push de `main`, la page Dependabot du dépôt n'affiche plus aucune des
75 alertes. Dependabot les ferme seul : aucune n'est à fermer à la main.

## Comment vérifier

```bash
pnpm audit
pnpm --dir products/mega-city audit --ignore-workspace
pnpm build && pnpm test && pnpm lint
pnpm --dir products/mega-city test && pnpm --dir products/mega-city test:scripts
gh api 'repos/elzinko/vectorz/dependabot/alerts?state=open' --jq length   # après le push : 0
```

## Notes / décisions

- Création demandée par le PO le 2026-12-13, après le tri des alertes. Priorité P1 proposée.
- C'est la troisième vague : 48 alertes le 2026-09-03 (PR #206), 20 le 2026-10-04
  ([Corriger les 20 dépendances vulnérables de vectorz](done/20261004175528673_dependances-vulnerables-vitest-4.md)),
  75 le 2026-12-13. Chaque fois, on les découvre au push.
- Voisine, sans doublon : [Santé des dépendances : audit local activable](20260816194833618_deps-sante-audit-local-par-profil.md),
  parquée. Elle porte l'outillage qui verrait ces alertes avant le push, pas la correction d'aujourd'hui.
- Question ouverte au PO : mega-city s'installe-t-il encore seul, hors de vectorz ? Sinon, supprimer
  `products/mega-city/pnpm-lock.yaml` diviserait les alertes par deux.
