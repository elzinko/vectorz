/**
 * Board unifié cop1 — la page du plugin GitHub (fiche 20261128093846682).
 *
 * Une carte « Réglages » : une ligne par réglage que la méthode publie (`ezk config show --json` :
 * `github.pr`, `github.ci`, `github.codexReview`, `integration`), avec sa valeur et son explication
 * derrière le « i ». Les gestes montrent la commande de la méthode avec `CommandHint` : mission
 * control n'exécute rien (ADR-086). L'intégration sans PR n'a pas de commande : elle dit le fichier
 * et la clé. Une valeur que la méthode ne publie pas s'écrit « non publié », sans geste.
 */
import { InfoButton, PageHead } from './Chrome.js';
import { SettingRow } from './ConfigView.js';
import type { ProjectConfig } from './configModel.js';
import { CommandHint } from './PlanBits.js';
import {
  CAP_WORDS,
  FILE_SETTINGS,
  GITHUB_CAPS,
  fileSettingText,
  githubAllGestes,
  githubCapGeste,
  githubCaps,
  githubState,
  type GithubCaps,
} from './pluginModel.js';

const NOT_PUBLISHED = 'non publié';

/** Les deux stratégies que la méthode connaît, en mots ; une autre valeur reste telle quelle. */
const INTEGRATION_WORDS: Record<string, string[]> = {
  'local-squash': ['local', 'squash'],
  'push-ff': ['push', 'avance rapide'],
};

const INTEGRATION_INFO =
  'Une fiche finie est fusionnée sur le main local (local · squash) ou poussée en avance rapide sur le main GitHub (push · avance rapide). Ce réglage ne joue que quand les pull requests sont coupées.';

function CapRow({ cap, caps }: { cap: keyof GithubCaps; caps: GithubCaps | undefined }): JSX.Element {
  const { lab, info } = CAP_WORDS[cap];
  const value = caps?.[cap];
  return (
    <SettingRow lab={lab} info={info}>
      {value === undefined ? (
        <span className="note">{NOT_PUBLISHED}</span>
      ) : (
        <>
          <span className={`chip ${value ? 'ok' : 'idea'}`}>{value ? 'oui' : 'non'}</span>
          <CommandHint {...githubCapGeste(cap, value)} />
        </>
      )}
    </SettingRow>
  );
}

function IntegrationRow({ integration }: { integration: string | undefined }): JSX.Element {
  return (
    <SettingRow lab="Intégration sans PR" info={`${INTEGRATION_INFO} ${fileSettingText(FILE_SETTINGS.integration)}`}>
      {integration === undefined ? (
        <span className="note">{NOT_PUBLISHED}</span>
      ) : (
        (INTEGRATION_WORDS[integration] ?? [integration]).map((w) => (
          <span className="chip ok" key={w}>
            {w}
          </span>
        ))
      )}
    </SettingRow>
  );
}

export function PluginView({ config }: { config: ProjectConfig }): JSX.Element {
  const state = githubState(config.github);
  const caps = githubCaps(config.github);
  return (
    <>
      <PageHead title="GitHub" info="Un plugin branche la méthode sur un outil externe. Source : ezk config show --json.">
        <span className={`chip ${state.cls}`}>{state.tag}</span>
        {state.detail && <span className="note">{state.detail}</span>}
        {caps && (
          <div className="sp">
            {githubAllGestes(caps).map((g) => (
              <CommandHint key={g.label} {...g} />
            ))}
          </div>
        )}
      </PageHead>
      <div className="cfgcol">
        <section className="card">
          <h3>
            Réglages{' '}
            <InfoButton text="Source : ezk config show --json (github : pr, ci, codexReview · integration). Un bouton montre la commande ezk config github …, sans la lancer." />
          </h3>
          {GITHUB_CAPS.map((cap) => (
            <CapRow key={cap} cap={cap} caps={caps} />
          ))}
          <IntegrationRow integration={config.integration} />
        </section>
      </div>
    </>
  );
}
