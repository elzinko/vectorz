> 🗎 Rendu de la fiche [features/20261130170401032_comptes-qui-se-contredisent-fiche-version-configuration.md](../done/20261130170401032_comptes-qui-se-contredisent-fiche-version-configuration.md)

# 20261130170401032 — Trois comptes ne se contredisent plus : une idée sans « Livrée par », une version qui explique son total, la DoD de la Configuration

**En clair.** Le dernier tour des pages a trouvé trois endroits où l'écran dit deux choses. Une idée affiche un bloc « Livrée par ». Une version annonce 118 fiches livrées, ses objectifs en comptent 87. La page Configuration dit « règles : non publié » pour la DoD, dont la page affiche 5 règles. On les met d'accord.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un compte posé à côté d'une liste vient de la
même source que la liste. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé du contrôle du 30 novembre, sur l'état final du chantier :

- **Page d'une fiche « idée »** : le bloc « Livrée par » s'affiche, avec « Sprint non publié » et « Revue adverse non
  publié ». La maquette réserve ce bloc aux fiches livrées. Ces deux « non publié » sont faux : la donnée n'existe
  pas encore, puisque la fiche n'est pas livrée.
- **Page d'une version** : « Contenu : 118 livrées ». Les tuiles d'objectifs disent 54, 2, 3, 2, 2, 10, 10 et 4 fiches
  « ici », soit 87. Les 31 autres n'ont pas d'objectif, et rien ne le dit. Les lignes « Fiches livrées » n'ont pas
  la pastille de leur objectif, que la maquette montre.
- **Page Configuration** : la ligne DoD dit « règles : non publié ». La page DoD, ouverte par la flèche de cette
  ligne, dit « 5 règles · 4 MUST, 1 SHOULD ». La ligne DoR dit en dur « sans champ ajouté par le projet », ce qui
  est faux pour un projet qui en a (la page DoR lit `ezk dor show --json`).

## Proposition

1. **Fiche** : le bloc « Livrée par » ne s'affiche que pour une fiche livrée. Une fiche d'une autre étape ne le
   montre pas.
2. **Version** : sous les tuiles d'objectifs, une ligne dit combien de fiches livrées de la version n'ont pas
   d'objectif. La somme des tuiles et de cette ligne égale le total annoncé, par la même fonction. Chaque ligne
   de « Fiches livrées » porte la pastille de son objectif quand la fiche en a un ; la pastille ouvre l'objectif.
3. **Configuration, ligne DoD** : le compte de règles vient de la même lecture que la page DoD. Pendant la
   lecture : « lecture… ». Si la lecture échoue : « non publié » et la raison.
4. **Configuration, ligne DoR** : elle dit ce que `ezk dor show --json` publie : « socle seul », ou « socle + N
   ajouts ». Plus de phrase en dur.

## Critères d'acceptation

- [x] La page d'une idée n'affiche pas « Livrée par » ; celle d'une fiche livrée l'affiche. Un test couvre les
  deux cas.
- [x] Sur la page d'une version, la somme des tuiles d'objectifs et de la ligne « sans objectif » égale le
  total « N livrées ». Un test le vérifie avec des fiches sans objectif.
- [x] Une fiche livrée d'une version porte la pastille de son objectif ; un clic ouvre la page de cet objectif.
  La ligne reste une seule cible pour la fiche.
- [x] La ligne DoD de la Configuration affiche le même nombre de règles que la page DoD. Un test donne aux
  deux la même source et compare.
- [x] La ligne DoR de la Configuration dit « socle seul » sans ajout, et nomme le nombre d'ajouts quand le projet
  en a. Un test couvre les deux cas.
- [x] Capture avant / après jointe pour la page d'une idée, la page d'une version et la page Configuration.

## Comment vérifier

- l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → une idée ; Versions → v0.23.0 ; Configuration
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : idée [avant](../../docs/pr-evidence/20261130170401032/idee-avant.png) / [après](../../docs/pr-evidence/20261130170401032/idee-apres.png) · version [avant](../../docs/pr-evidence/20261130170401032/version-avant.png) / [après](../../docs/pr-evidence/20261130170401032/version-apres.png) · Configuration [avant](../../docs/pr-evidence/20261130170401032/configuration-avant.png) / [après](../../docs/pr-evidence/20261130170401032/configuration-apres.png)

## Notes / décisions

- 2026-11-30 — Fiche née du dernier tour des 29 pages (rapports du 30 novembre). Écran seul : aucune donnée nouvelle à publier.
2026-11-30 — Livrée. Sur l'instance du pilote, la version v0.23.0 compte 118 fiches livrées : 87 rangées sous un de ses huit objectifs, 31 sans objectif ; le total était juste, il manquait la ligne qui explique l'écart. Les tuiles d'objectifs comptent maintenant les seules fiches LIVRÉES de la version ; les fiches à faire restent dans « Contenu ». Une fiche listée par deux objectifs est comptée une fois, au premier objectif de la liste publiée. La ligne DoD de la Configuration affiche « 5 règles · 4 MUST, 1 SHOULD », lu comme la page DoD ; la ligne DoR dit « socle seul », lu dans `ezk dor show --json`. Le cas « socle + N ajouts » n'est prouvé que par test : vectorz n'a aucun ajout.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, Tests 1106 passed (1106) |
| Revue adverse | ✅ ezk-reviewer GO (229 tests ciblés ; la somme des tuiles et de « sans objectif » égale le total, prouvé par test) |
| Before / after (UI) | [idée, avant](../../docs/pr-evidence/20261130170401032/idee-avant.png) · [après](../../docs/pr-evidence/20261130170401032/idee-apres.png) · [version, avant](../../docs/pr-evidence/20261130170401032/version-avant.png) · [après](../../docs/pr-evidence/20261130170401032/version-apres.png) · [Configuration, avant](../../docs/pr-evidence/20261130170401032/configuration-avant.png) · [après](../../docs/pr-evidence/20261130170401032/configuration-apres.png) |
