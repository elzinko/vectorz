> 🗎 Rendu de la fiche [features/20261128094701695_sessions-lancements-fil-recit.md](../done/20261128094701695_sessions-lancements-fil-recit.md)

# 20261128094701695 — La page d'une session montre ses lancements, son fil, ses sprints et son récit

**En clair.** Sur la page d'une session, quatre cartes disent « non publié » : Lancements, Le fil, Sprints,
Le récit. Le journal de supervision, la liste des sprints et le fichier du récit existent. On branche ces
cartes sur ce qui est publié.

**Si tu arrives frais.** Une session est un ouvrier : une branche et son dossier de travail. Elle enchaîne
des lancements de la méthode. À sa clôture, elle laisse un récit dans `docs/sessions/`. Le journal de
supervision note les moments de chaque lancement. Mission control n'invente rien (ADR-086). La maquette
est la référence d'écran du PO : pages « Sessions » et « Une session ».

## Contexte / Problème

La maquette montre, pour une session : ses lancements (dates, fins de sprint, état), un fil « en clair »
des moments qui comptent, ses sprints, son récit rendu en sections, et les fiches citées. L'app n'a que
l'en-tête et les fiches citées.

## Proposition

1. **Le récit** : le fichier de la session, rendu en sections par la lecture gardée du daemon, avec
   « Ouvrir le récit complet ».
2. **Ses sprints** : les sprints publiés dont la branche et la période sont celles de la session.
3. **Ses lancements** et **Le fil** : les lancements du journal de supervision rattachés à la session, par
   branche quand le journal la porte, sinon par période. Le fil liste les moments qui comptent, du plus
   ancien au plus récent, en mots.
4. **Sessions en cours** : la page Sessions montre une session vivante quand le journal a un lancement
   ouvert, avec sa branche et son dernier moment.
5. Hors de ce que le journal et la méthode publient, chaque carte garde « non publié » et dit pourquoi.

## Critères d'acceptation

- [x] La carte « Le récit » rend le fichier de la session en sections ; sans fichier, « non publié ».
- [x] La carte « Ses sprints » liste les sprints publiés de la branche sur la période.
- [x] Les cartes « Ses lancements » et « Le fil » montrent les lancements du journal rattachés à la
  session, ou « non publié pour cette période » quand le journal ne les couvre pas.
- [x] Une session vivante apparaît dans « En cours ».
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Une session : http://localhost:5274 → Sessions → la session la plus récente
- `pnpm --dir products/cop1/packages/web exec vitest run`
- `pnpm --dir products/cop1/packages/app exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261128094701695/` (liste et page d'une session, avant → après)

## Notes / décisions

- 2026-11-28 — L'en-tête structuré du récit et la vue par session côté méthode sont deux autres fiches :
  « Le récit de session porte un en-tête structuré » et « `ezk board session <branche> --json` ».
- 2026-11-28 — Contrôle « prête » (ezk-pm) : GO. À tirer après l'en-tête structuré du récit et la liste complète des sprints. Les lancements se rattachent par période quand le journal n'a pas la branche.
- 2026-11-29 — Livrée. Un lancement réclamé par deux sessions n'est rangé dans aucune : la carte dit « non publié pour cette période ». Les 28 récits existants n'ont pas l'en-tête structuré : sur les données d'aujourd'hui, « Lancements » et « Le fil » restent « non publié », et la branche aussi ; ces cartes se rempliront au prochain récit, sans nouveau code. Cet affichage n'est donc prouvé que par les tests. Corrigé après revue : un récit sans section est borné ; la plage « sprints N à M » se lit sur les sprints affichés. Écarts avec la maquette : le fil n'a pas la colonne « source », les pastilles d'une tuile de fiche tiennent sur deux lignes. Le compte « X sur Y sessions » garde le total des sessions closes au dénominateur, même sous un filtre.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 796 tests |
| Revue adverse | ✅ ezk-reviewer GO (rattachement attaqué : chevauchements, périodes, branches) |
| Before / after (UI) | ✅ Sessions [avant](../../docs/pr-evidence/20261128094701695/sessions-before.jpg) → [après](../../docs/pr-evidence/20261128094701695/sessions-after.jpg) · Une session [avant](../../docs/pr-evidence/20261128094701695/session-before.jpg) → [après](../../docs/pr-evidence/20261128094701695/session-after.jpg) |
