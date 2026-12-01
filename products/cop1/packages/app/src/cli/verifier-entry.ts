/**
 * `pnpm cop1:verifier` — colle mince autour du contrôle des écrans (fiche 20261104204526516) :
 * elle branche les deux ports réels (HTTP vers le daemon, `ezk` sur un dossier) et traduit le bilan
 * en code de sortie. Tout le jugement vit dans `features/verifier/verifier.ts`.
 */
import { parseArgs } from 'node:util';
import { execEzkRunner } from '../features/board/ezkExec.js';
import { formaterRapport, verifierEcrans } from '../features/verifier/verifier.js';

/** Le port que `scripts/cop1-dev.sh` donne au daemon (COP1_DAEMON_PORT, défaut 4343). */
const PORT_DE_COP1_DEV = process.env.COP1_DAEMON_PORT ?? '4343';

const { values } = parseArgs({
  options: {
    adresse: { type: 'string', default: `http://127.0.0.1:${PORT_DE_COP1_DEV}` },
    ezk: { type: 'string', default: 'ezk' },
  },
});

const adresse = (values.adresse ?? '').replace(/\/+$/, '');
const lancerEzkSur = execEzkRunner((values.ezk ?? 'ezk').split(/\s+/).filter(Boolean));

try {
  const rapport = await verifierEcrans({
    lireRoute: async (chemin) => {
      const reponse = await fetch(`${adresse}${chemin}`);
      return { status: reponse.status, body: await reponse.json().catch(() => null) };
    },
    lancerEzk: (dossier, args) => lancerEzkSur(['--root', dossier, ...args]),
  });
  for (const ligne of formaterRapport(rapport)) console.log(ligne);
  process.exitCode = rapport.ecarts.length === 0 ? 0 : 1;
} catch (erreur) {
  const detail = erreur instanceof Error ? erreur.message : String(erreur);
  console.error(
    `✗ le daemon ne répond pas à ${adresse} (${detail}). Lance « pnpm cop1:dev » d'abord.`,
  );
  process.exitCode = 1;
}
