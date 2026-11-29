# Gabarit du récit de session — SOURCE UNIQUE

**En clair.** Un récit de session est le fichier `docs/sessions/AAAA-MM-JJ-<slug>.md` que `ezk-archive`
écrit quand une session se ferme. Il ouvre par un **en-tête structuré** (un bloc YAML) que
`ezk board show --json` publie à mission control : l'écran lit la branche, la période et les sprints
sans les deviner dans la prose. Ce gabarit dit quoi écrire, et où.

Ce gabarit est la source unique du récit : le skill le **lie**, il ne le recopie pas. C'est la troisième
pièce d'un trio (règle [`readable-deliverable-trio`](../../../rules/documentation-guidelines/readable-deliverable-trio.md)) :
le gabarit (ici), l'extracteur `bin/recit-entete.ts` (les faits), le rendu (`SKILL.md`, point « Archive
session »). Règle d'écriture du texte : [`human-facing-lisibility`](../../../rules/documentation-guidelines/human-facing-lisibility.md).

---

## L'en-tête (tête du fichier, avant le titre)

Les faits viennent de l'extracteur, jamais de ta mémoire :

```bash
pnpm --dir products/mega-city recit:entete --root "$(git rev-parse --show-toplevel)" \
  --journal "<git-common-dir>/ezk/sprints/<branche>.md" --fiches <ids de --worked, ou none>
```

```yaml
---
fiches: <id>, <id>        # les ids de --worked ; session sans fiche : laisse vide
branche: <branche>        # lue du journal de sprint
debut: AAAA-MM-JJ         # « Ouvert: » du journal
fin: AAAA-MM-JJ           # « Clos: » du journal
sprints: [<n>, <n>]       # numéros continus (ceux de `ezk board show --json` → sprints[])
comptesRendus: [docs/sprints/AAAA-MM-JJ-sprint-<slug>.md]   # un chemin par sprint de la session
---
```

- **Mets** : le bloc tel que l'extracteur le sort. Une donnée qu'il ne trouve pas reste **vide**.
- **Bannis** : inventer une date, un numéro de sprint ou un chemin. Un champ vide vaut « non dit » ;
  l'écran affiche alors un manque, jamais un faux chiffre. La durée n'est pas écrite : `board show`
  la calcule depuis `debut` et `fin`.

## Le corps

```markdown
# <titre court de la session>

## En clair
<1 à 3 phrases : ce que la session a fait, où elle s'arrête>

## Ce qui a été livré
- <titre de la fiche> — <lien vers la fiche> (PR #<n> si elle existe)

## Comptes rendus de sprint
- [<but du sprint>](../sprints/AAAA-MM-JJ-sprint-<slug>.md)

## Galères & gestes (labo)
<reprise telle quelle du journal, seulement s'il y a du contenu>
```

- **En clair** — mets l'essentiel avant tout détail. Bannis les codes internes comme porteurs de sens.
- **Ce qui a été livré** — mets le titre en clair avec son lien. Bannis l'id nu.
- **Comptes rendus de sprint** — mets les liens ; **renvoie, ne recopie pas** le journal de sprint
  (ADR-0068). Même liste que `comptesRendus` de l'en-tête.
- **Galères & gestes** — section absente quand elle est vide : rien à retenir, on n'écrit rien.

## Mode dégradé

Un récit écrit à la main, ou d'avant cet en-tête, n'a pas de bloc : il reste publié, avec `branche`,
`debut`, `fin` et `dureeMs` à `null`, `sprints` et `comptesRendus` à `[]`. Le portier de clôture
(`check.sh`, point 5) signale seulement un récit **neuf** sans en-tête ; les anciens passent sans erreur.
