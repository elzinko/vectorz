---
schema: method-review@0.2
fiche: "20261212140709423"
branch: "feat/20261212140709423-mission-control-page-mesures"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "65ec7f1d"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-13"
criteres:
  - n: 1
    prouve: true
    preuve: "Board.test.tsx:59 menu Rétros puis Mesures (vert) ; MesuresView.tsx:50 lit /api/mesures seul ; ezkMesureShowSource.test.ts:83,142 version 2/9 refusée, page « indisponible » avec « schema_version 9 inconnu » (vert) ; sonde daemon state ok, 2 promesses"
  - n: 2
    prouve: true
    preuve: "MesuresView.test.tsx:103-146 (vert) : 6 badges mot+classe, valeur/seuil, fenêtre, départ, juge+raison, À outiller ; capture mesures-after.png"
  - n: 3
    prouve: true
    preuve: "MesuresView.test.tsx:148-161 (vert) : id, phrase, sonde, couche, valeur+fenêtre ou sans donnée, nombre de promesses ; capture mesures-after.png"
  - n: 4
    prouve: true
    preuve: "MesuresView.test.tsx:165-191 ligne sans lien ni bouton ; FileView/FileBoard tests YAML en bloc + fil d'Ariane ; metricFileReader.test.ts + HttpServerFile.test.ts:83-95 + sondes pas_une_metrique ; AlertsBell.groups.test.tsx + alertCloser.test.ts ; CLOSABLE_ALERT_TYPES now-contract.ts:32-40"
  - n: 5
    prouve: true
    preuve: "MesuresView.test.tsx:195-225 (vert) : sans relevé + commande, indisponible + raison, 3 phrases de liste vide, capture illisible nommée ; ezk-mesure.ts:6 check --write existe"
  - n: 6
    prouve: true
    preuve: "3 PNG lus (menu-before, mesures-after, fichier-metrique-after) ; pnpm test racine 1201/1201, web ciblé 117/117, typecheck web 0 ; après correctifs : racine 1204/1204, lint 0, typecheck 0"
created: "2026-12-13"
---

# Review — 20261212140709423

## Résumé

Page Mesures de mission control : promesses, À outiller, métriques, page Fichier d'une déclaration, alertes de promesse dans la cloche. GO, 6 critères prouvés. 6 constats non bloquants : 4 corrigés (couche inconnue refusée, refus chemin absolu et dossier voisin, doc DaemonService, commandes de test de la fiche) ; 2 laissés (tests daemon câblé ok/indisponible, test positif d'une ligne À outiller).

## Rendus

N.A.

## Matrice de validation

tests racine 1204/1204 ; web 1191 (ciblé 117/117) ; typecheck 0 ; lint 0 ; gate mega-city verte ; before/after 3 PNG

## À tester

Mission control, projet vectorz, menu Mesures : les deux sections ; clic sur une métrique → son YAML

## Qualité

N.A.

## Provisioning / preview

pnpm build puis pnpm cop1:dev

## Trouvailles

N.A.
