---
id: "20261213110612324"
title: "Rafraîchir le verrou racine et retirer celui de mega-city : fermer les 75 alertes Dependabot du 13 décembre"
type: chore
priority: P1
product: mega-city
milestone:
version:
labels: [dependances, securite]
status: shipped
pr: "local (caf93080)"
evidence: none # fichiers de verrouillage seulement, pas d'écran
created: 2026-12-13
---

# 20261213110612324 — Rafraîchir le verrou racine et retirer celui de mega-city : fermer les 75 alertes du 13 décembre

**En clair.** Le push du 13 décembre a levé 75 alertes Dependabot sur vectorz, dont 4 critiques.
Elles ne cachent que 7 problèmes, chacun compté deux fois, et aucun ne touche du code exposé. On
retire le verrou de mega-city, que plus personne ne lit, et on rafraîchit celui de la racine, sans
changer de version majeure. Les 75 alertes se ferment.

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

## Valeur

Ne rien faire coûte cher en attention, pas en risque immédiat. Chaque push affiche 75 alertes, dont
4 critiques : le vrai signal se noie dans le bruit. Une vraie faille future passerait inaperçue au
milieu de celles-ci. Retirer le verrou mort divise aussi par deux le bruit des prochaines vagues.

## Proposition

1. Supprimer `products/mega-city/pnpm-lock.yaml`. Plus personne ne le lit (voir l'enquête plus bas).
   Ce geste ferme à lui seul les 38 alertes de ce verrou.
2. Rafraîchir le verrou racine dans les bornes, comme la purge du 3 septembre (PR #206).
3. Relever deux planchers dans `products/mega-city/package.json`, pour qu'un futur verrouillage ne
   redescende pas sous la version corrigée : `@modelcontextprotocol/sdk` à `^1.32.0` et `zod` à
   `^4.6.6`.
4. Ne toucher à aucun code. Aucune montée majeure n'est nécessaire.
5. Jouer la gate complète quand aucun autre run ne construit sur le dépôt (règle
   `un-seul-run-construit-a-la-fois`).

## Critères d'acceptation

- [x] `products/mega-city/pnpm-lock.yaml` n'existe plus, et `pnpm install --frozen-lockfile` passe
      à la racine.
- [x] `pnpm audit` ne signale plus aucune vulnérabilité à la racine : il affiche « No known
      vulnerabilities found » et rend le code 0. Point de départ mesuré le 2026-12-13 : 48
      vulnérabilités (2 critiques, 15 hautes, 26 moyennes, 5 basses).
- [x] Le verrou racine porte le SDK MCP en 1.32.0 ou plus, et zod en 4.6.6 ou plus.
- [x] `products/mega-city/package.json` déclare `@modelcontextprotocol/sdk` `^1.32.0` et zod `^4.6.6`.
- [x] La gate locale est verte : lint, build, tests racine, tests web, tests mega-city, `test:scripts`.

**Mesure de suivi** — après le push de `main`, la page Dependabot du dépôt n'affiche plus aucune des
75 alertes. Dependabot les ferme seul : aucune n'est à fermer à la main.

## Comment vérifier

```bash
test ! -f products/mega-city/pnpm-lock.yaml && echo "verrou mega-city retiré"
pnpm install --frozen-lockfile
pnpm audit
pnpm build && pnpm test && pnpm lint
pnpm --dir products/mega-city test && pnpm --dir products/mega-city test:scripts
gh api 'repos/elzinko/vectorz/dependabot/alerts?state=open' --jq length   # après le push : 0
```

## Dépendances

- GitHub, l'API des alertes Dependabot du dépôt `elzinko/vectorz` (lue par `gh`), pour la mesure de
  suivi seulement — accès constaté le 2026-12-13 (`gh api …/dependabot/alerts` rend 75 alertes ouvertes).
- Le registre npm, pour le rafraîchissement du verrou — accès constaté le 2026-12-13 (`pnpm audit`
  l'interroge et répond).

## Notes / décisions

- Grooming sans opérateur, 2026-12-13. Une technique par slot faible : « Mesurer le coût de ne rien
  faire » pour la valeur ; « Rendre chaque critère testable » pour le critère `pnpm audit` (code de
  sortie et point de départ chiffré) ; « Constater les dépendances » pour GitHub et npm. Le problème
  et les autres critères étaient déjà complets.

- Création demandée par le PO le 2026-12-13, après le tri des alertes. Priorité P1 proposée.
- C'est la troisième vague : 48 alertes le 2026-09-03 (PR #206), 20 le 2026-10-04
  ([Corriger les 20 dépendances vulnérables de vectorz](20261004175528673_dependances-vulnerables-vitest-4.md)),
  75 le 2026-12-13. Chaque fois, on les découvre au push.
- Voisine, sans doublon : [Santé des dépendances : audit local activable](../20260816194833618_deps-sante-audit-local-par-profil.md),
  parquée. Elle porte l'outillage qui verrait ces alertes avant le push, pas la correction d'aujourd'hui.

## Le verrou de mega-city : plus personne ne le lit (enquête du 2026-12-13)

**En clair.** `products/mega-city/pnpm-lock.yaml` ne sert plus à rien. Toute installation passe par
le verrou de la racine. Seul Dependabot le lit encore, et il double chaque alerte.

Le PO a répondu « Je ne sais pas » à la question « mega-city s'installe-t-il encore seul ? ». Voici
ce que l'enquête a trouvé.

- **L'installation dans `products/mega-city` utilise le verrou racine.** mega-city fait partie de
  l'espace de travail pnpm (`pnpm-workspace.yaml`). Un `pnpm install` lancé dans ce dossier remonte à
  la racine et lit `pnpm-lock.yaml` de la racine. Aucun `.npmrc` ne coupe ce partage.
- **L'`ezk` installé sur le poste ne l'utilise pas.** `~/.local/bin/ezk` est un lien vers
  `products/mega-city/bin/ezk.mjs` du checkout principal. Ses dépendances
  (`products/mega-city/node_modules`) sont des liens vers le magasin de la racine.
- **La CI ne l'utilise pas.** Les trois `pnpm install --frozen-lockfile` de `.github/workflows/`
  tournent à la racine, sans `working-directory`.
- **Aucun script ni aucune doc ne l'utilise.** Aucune occurrence de `--ignore-workspace`, ni du chemin
  de ce verrou, dans les scripts, les skills ou le README de mega-city. Les messages « lance pnpm
  install » des scripts retombent sur le verrou racine.
- **Le dépôt mega-city autonome est gelé.** Les ADR-025 et ADR-027 l'ont figé à l'import dans
  vectorz. Ce verrou est un reste de cet import du 2026-07-14. Il n'a été touché qu'une fois depuis,
  par la purge du 2026-09-03.

Le seul usage possible serait un `pnpm install --ignore-workspace` lancé à la main, ou une copie de
mega-city hors de vectorz. Rien n'en garde la trace.

**Recommandation.** Supprimer ce verrou dans cette fiche plutôt que le rafraîchir. Les alertes
passeraient de 75 à 37, et les prochaines vagues seraient deux fois moins bruyantes. C'est
réversible : git garde le fichier.

**Décision du PO, 2026-12-13.** À la question « On ajoute la suppression du verrou de mega-city à
cette fiche ? », le PO a répondu : « oui, ajoute la suppression du verrou ». La proposition et les
critères ci-dessus en tiennent compte.
