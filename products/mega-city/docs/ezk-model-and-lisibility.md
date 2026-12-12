# Méthode ezk — modèles & restitutions lisibles (0181)

Politique courte pour les **skills / agents mega-city** (hôte natif = **Claude Code**).
Cursor n'est qu'un hôte de délégation éventuel.

## Modèles

| Rôle | Agents | `model` | `model_spare` |
|---|---|---|---|
| Jugement / restitution PO | `ezk-architect`, `ezk-reviewer`, `ezk-pm` | **`claude-opus-4-8`** (pin — **jamais** l'alias `opus`, qui peut dériver vers Opus 5) | `sonnet` |
| Mécanique / exécution | `ezk-dev`, `ezk-qa`, `ezk-steward` | `sonnet` | — (pas de spare obligatoire) |
| Mécanique, jugement ponctuel | `ezk-archive` | `sonnet` par défaut ; l'appelant passe `claude-opus-4-8` **seulement** pour juger une branche réelle (brouillon jetable ou travail à récupérer ?) | `sonnet` |

> **Pourquoi le pin.** Les alias Claude Code (`opus`, `sonnet`, …) suivent la
> version *recommandée* et bougent dans le temps. Pour rester sur Opus **4.8** et
> **éviter Opus 5**, le frontmatter porte l'id complet `claude-opus-4-8`
> ([model-config](https://code.claude.com/docs/en/model-config)).

### Le projet peut choisir un autre modèle

Le tableau ci-dessus donne le **défaut de la méthode**. Un projet le change dans
`.vectorz/config.yml`, par la commande `ezk config modeles set <niveau> <modèle> [effort]`
(ou `roles` / `agents`). `ezk config show` affiche alors la source `projet`.

Exemple : vectorz règle le niveau performant sur `claude-opus-5-5`, effort élevé
(décision PO du 2026-12-12). Opus 5.5 coûte 20 % de moins par jeton qu'Opus 4.8
(4 $ / 20 $ le million contre 5 $ / 25 $), avec le même découpage en jetons. C'est aussi le
modèle Opus le plus récent.

Quand l'appelant délègue :

1. Préférer le modèle **du projet** (`config show`, source ≠ `defaut`). L'outil Agent de
   Claude Code n'accepte qu'un alias de famille : passe `opus` pour `claude-opus-5-5`, et
   vérifie que l'alias désigne ce modèle dans la session (sinon, le dire en une ligne).
2. Sinon, `model` du frontmatter (`claude-opus-4-8`).
3. Si l'hôte refuse ce modèle → `model_spare` (`sonnet`) + le dire en une ligne.
4. **Ne jamais** substituer un autre Opus (Opus 5, alias `opus`) « pour dépanner » : seul un
   réglage du projet change de modèle.
5. **Cursor Task** : mappe vers le slug catalogue **`claude-opus-4-8-thinking-high`**
   (ou équivalent 4.8 listé) ; sinon spare → Sonnet. **Grok / autres familles**
   uniquement sur demande humaine explicite.

Option host (Claude Code) si tu veux aussi figer l'alias session :
`export ANTHROPIC_DEFAULT_OPUS_MODEL='claude-opus-4-8'` — ne remplace pas le pin
frontmatter des agents, mais évite qu'un `opus` ailleurs remonte en 5.

## Lisibilité (« En clair »)

Toute restitution à un humain (checkpoint sprint, backlog `list`/`next`/`review`,
archive, plan PR, product-builder, harvest ezk-ezk…) ouvre par **« En clair »**
(≤ 3 phrases : fait / à faire / suite) avant tableaux et jargon.

Règle MUST :
[`rules/documentation-guidelines/human-facing-lisibility.md`](../rules/documentation-guidelines/human-facing-lisibility.md).

## Skills POC couverts (0181)

| Skill | En clair | Note |
|---|---|---|
| `ezk-archive` | oui (gabarit + skill) | amorce #91 |
| `ezk-sprint` | oui (checkpoint) | + délégation modèles |
| `ezk-backlog` | oui | section Restitution |
| `ezk-product-build` | oui | checkpoints |
| `ezk-pr` | oui | plan/run/report |
| `ezk-retro` | oui | déjà |
| `ezk-ezk` | oui | harvest/create/deploy |

## Hors scope / suite

Balayer d'éventuels skills satellites non listés ; remonter le pin si Anthropic
retire 4.8 (alors décision PO explicite — pas un saut silencieux vers 5).
