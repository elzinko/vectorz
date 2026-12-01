---
id: testing/test-prouve-capable-d-echouer
kind: disposition
level: SHOULD
title: Un test se prouve capable d'échouer avant la revue
enforcements:
  - type: agent-check
    agent: ezk-reviewer
---

- **En clair.** Un test qui ne peut pas échouer ne prouve rien. Avant d'envoyer un changement en
  revue, on vérifie que chaque test écrit tombe quand le code qu'il garde est faux. On le casse
  exprès, ou on cite l'erreur qu'il attrape. Même chose pour une option de test censée changer le
  comportement : on constate qu'elle agit vraiment avant d'en faire une preuve.
- **Le geste.** Pour chaque test nouveau : on retire le correctif, ou on inverse la condition, et on
  voit le test passer au rouge. Un test qui ne vérifie que sa propre installation (le nom d'une
  fixture, la présence d'une variable posée par le test lui-même) est refusé. Une option comme
  `-p no:randomly` se vérifie : le plugin est-il installé, l'ordre change-t-il vraiment ?
- **Frontière.** Ne remplace pas la revue adverse (`ezk-reviewer`) : elle reste le plancher. Ne
  double pas `testing/sortie-machine-verifiee-par-un-tuyau`, qui vise la sortie d'une commande lue
  par un autre programme.
- **Symptôme fondateur** (samplerz, run autonome du 2026-11-30) : la revue adverse a trouvé deux
  tests faibles écrits pendant le sprint. Un test SEO ne prouvait pas le message attendu, et un test
  d'hygiène vérifiait seulement que sa fixture figurait dans `request.fixturenames`. Il a fallu un
  tour de revue de plus. Au même run, la fiche demandait de vérifier en ordre aléatoire avec
  `-p no:randomly` ; `pytest-randomly` n'était pas installé et l'option ne faisait rien, en silence.
- **Pourquoi le skill et pas un agent.** Dans ce run, l'orchestrateur du sprint a écrit les tests
  lui-même, sans passer par `ezk-dev`. La règle suit donc `skill:ezk-sprint`, qui tient la boucle.
- **Mesure (removability).** Sur les 5 prochaines revues adverses : 0 test faible trouvé après coup,
  et 0 option de test sans effet servant de preuve.

Origine : rétro légère du 2026-12-01, capture samplerz
`docs/captures/2026-12-01-retro-run-autonome-3-sprints.md` (proposition 2, lentilles qualité et dev).
Appliquée par `skill:ezk-sprint`.
