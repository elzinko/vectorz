> 🗎 Rendu de la fiche [features/20261129175149019_regle-texte-decoupe-et-ses-deux-lois.md](../done/20261129175149019_regle-texte-decoupe-et-ses-deux-lois.md)

# 20261129175149019 — La page d'une règle découpe son texte et nomme ses deux lois

**En clair.** La page d'une règle montre son texte d'un seul bloc, sans repère. Et la ligne « Lois qui la
portent » dit « non publié », suivi d'un long chemin de dossier. On découpe le texte en sections titrées, et on
nomme les deux lois avec des chemins courts.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Une règle de la méthode est un petit texte
Markdown. Elle agit quand elle est écrite dans une « loi » : la loi globale du poste, lue par toutes les
sessions, ou la loi d'un projet.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code et par commande :

- **Le texte.** `ezk law show regle:<id> --json` publie le champ `texte`. La page le rend en Markdown d'un seul
  tenant (`ObjetView.tsx`, `RuleText`). Une partie des règles porte pourtant des repères en tête de
  paragraphe : « En clair. », « Symptôme fondateur », « Frontière. », « Mesure (removability). », « Origine : ».
  Les règles plus anciennes écrivent « Origin: », « Measure (removability): », « Rationale: ». Sur 96 règles,
  18 ont un « En clair » et une trentaine disent leur mesure. La maquette en fait des sections titrées.
- **Les lois.** `ezk law show --json` publie `lois.globale` et `lois.projet` : pour chacune, son chemin et si
  elle est installée. Il publie aussi la portée de chaque règle (`portee`). « partout » veut dire : son titre
  est dans la loi globale installée. « projet » veut dire : dans la loi du projet, pas dans la globale.
- **Ce que la page affiche** : « non publié », puis le chemin absolu de la loi du projet (`ObjetView.tsx`,
  ligne « Lois qui la portent »). La loi globale n'est pas nommée.
- **Un trou de la donnée.** Pour une règle « partout », la méthode ne dit pas si la loi du projet la porte
  aussi : son calcul s'arrête à la première loi trouvée (`law-show.ts`).

## Proposition

1. **Le texte en sections.** Quand un paragraphe ou une puce commence par un repère en gras, ou par l'un des
   mots connus suivis de deux points, la page en fait une section avec ce repère pour titre. Les repères
   français et anglais donnent les mêmes titres français : « En clair », « Symptôme fondateur », « Frontière »,
   « Mesure », « Origine ». Le texte avant le premier repère reste en tête, sans titre.
2. Un texte sans aucun repère s'affiche comme aujourd'hui. Rien n'est réécrit ni traduit : seuls les titres
   de section sont posés.
3. **« Lois qui la portent » nomme deux lignes** : la loi globale et la loi du projet. Chaque ligne donne un
   chemin court, « installée » ou « absente », et « la porte » ou « ne la porte pas », d'après la portée
   publiée.
4. Pour une règle « partout », la ligne de la loi du projet dit « non publié » sur ce seul point. Pour une
   règle qui n'est dans aucune loi, les deux lignes disent « ne la porte pas ».
5. **Des chemins courts.** La loi globale s'écrit depuis le dossier personnel : `~/.claude/rules/iamthelaw.md`.
   La loi du projet s'écrit depuis la racine du projet : `.iamthelaw/ENTRY.md`. Le serveur local fait ce
   raccourci : lui seul connaît ces deux dossiers.

## Critères d'acceptation

- [x] Une règle dont le texte porte « En clair. », « Symptôme fondateur » et « Mesure » s'affiche en trois
  sections titrées. Un test le vérifie sur le texte d'une règle réelle.
- [x] Une règle qui écrit « Origin: » et « Measure (removability): » reçoit les titres « Origine » et
  « Mesure » ; son texte n'est pas modifié.
- [x] Une règle sans repère s'affiche en un bloc, comme avant.
- [x] « Lois qui la portent » montre deux lignes avec les chemins `~/.claude/rules/iamthelaw.md` et
  `.iamthelaw/ENTRY.md`. Aucun chemin absolu de dossier personnel n'apparaît. Un test du serveur local le prouve.
- [x] Pour une règle « partout », la loi globale « la porte » et la loi du projet dit « non publié ». Pour une
  règle « projet », l'inverse est dit en clair.
- [x] Capture avant / après jointe, sur une règle « partout » et une règle sans loi.

## Comment vérifier

- vue Règle : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Annuaire de la méthode → Règles → « Une commande dont le code de sortie compte… »
- `ezk law show --json` : `lois` et `regles[].portee`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : règle récente [avant](../../docs/pr-evidence/20261129175149019/regle-recente-avant.png) / [après](../../docs/pr-evidence/20261129175149019/regle-recente-apres.png) · règle ancienne [avant](../../docs/pr-evidence/20261129175149019/regle-ancienne-avant.png) / [après](../../docs/pr-evidence/20261129175149019/regle-ancienne-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Incertitude : la liste des repères. La fiche en nomme cinq ; le développeur relève les repères
  réels des 96 règles avant de coder et note la liste retenue ici. Un repère inconnu reste du texte en gras.
  La majorité des règles n'a aucun repère : leur page ne change pas. La maquette titre aussi « Ce qu'elle
  impose » ; aucune règle n'écrit ce repère, la fiche ne l'invente pas.
- 2026-11-29 — Limite de la donnée : « la loi du projet porte-t-elle aussi une règle lue partout ? » n'est pas
  publié. Le combler est un volet méthode léger (`ezk law show` publie les deux appartenances). Non demandé ici.
- 2026-11-29 — Hors de cette fiche, réservé au PO : quel dossier montrer quand mission control tourne depuis
  un dossier de travail secondaire. La fiche raccourcit le chemin, elle ne change pas le dossier lu.
- 2026-11-29 — Le fil d'Ariane de la page et la place de la pastille de niveau ne sont pas traités ici.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE. Décision : une règle « partout » dit « la loi globale la porte » et, sur la ligne de la loi du projet, « non publié » (la méthode ne le dit pas, l'écran ne devine pas). Pas de volet méthode dans cette story. À CONFIRMER PAR LE PO. Suite : le pilote crée une fiche sœur d'idée « `ezk law show` publie les deux appartenances de chaque règle » (hors sprint 35).
- 2026-11-29 — [développeur R, sprint 36] Liste retenue après relevé des 96 règles : En clair, Symptôme fondateur, Frontière, Mesure (« Mesure (removability) », « Mesure (retirabilité) », « Measure (removability) »), Origine (« Origine », « Origin »). Un autre repère en gras (« La règle. », « Preuve mince. », « Mesurable : ») ne devient pas une section : son bloc reste du texte et coupe la section d'avant. « Rationale: » n'a pas d'équivalent dans la liste : il reste du texte. Un titre Markdown (`##`) reste un titre du texte. Résultat : 34 règles sur 96 gagnent des sections, 62 restent d'un seul bloc. La méthode publie les chemins des lois en absolu ; le serveur local les raccourcit (`~/…` pour la globale, depuis la racine pour la loi du projet) et laisse tel quel un chemin hors de ces deux dossiers.
- 2026-11-29 — [ezk-pm] La story touche aussi le serveur local (`products/cop1/packages/app`, route de la loi) : sa gate comprend `pnpm build` puis `npx vitest run products/cop1/packages/app`. Vague 4 (queue du lot).
2026-11-30 — Livrée. Sur les 96 règles : 34 gagnent des sections, 62 restent en un bloc, parce que leur texte ne porte aucun repère. Titres retenus : En clair, Symptôme fondateur, Frontière, Mesure, Origine ; « Origin » et « Measure (removability) » s'affichent « Origine » et « Mesure », le corps n'est jamais réécrit ; un repère hors liste reste du texte et ferme la section d'avant. « Ce qu'elle impose », que la maquette dessine, n'apparaît pas : aucune règle ne l'écrit. Le serveur local raccourcit les chemins des deux lois. Pour une règle lue partout, la loi du projet dit « non publié » (décision du contrôle « prête », à confirmer par le PO ; la fiche de méthode sur les deux appartenances comblera ce trou). Les captures « après » viennent du serveur du développeur, le seul à porter le changement côté serveur à ce moment-là.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran Tests 1083 passed (1083) · serveur local Tests 728 passed (728) (après fusion de main) |
| Revue adverse | ✅ ezk-reviewer GO (aucun texte perdu sur les 96 règles réelles, vérifié par test et à la main sur deux règles) |
| Before / after (UI) | [règle récente, avant](../../docs/pr-evidence/20261129175149019/regle-recente-avant.png) · [après](../../docs/pr-evidence/20261129175149019/regle-recente-apres.png) · [règle ancienne, avant](../../docs/pr-evidence/20261129175149019/regle-ancienne-avant.png) · [après](../../docs/pr-evidence/20261129175149019/regle-ancienne-apres.png) |
