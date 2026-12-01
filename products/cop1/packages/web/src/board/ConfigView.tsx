/**
 * Board unifié cop1 — config projet (fiches 20261012231419250 et 20261126170000110).
 *
 * La page « Configuration » d'un projet, en lecture, rangée en quatre blocs : Projet, Process (dans
 * l'ordre du flux), Niveaux (performant / standard / économe → modèle → effort) et Plugins. Un seul
 * « i » par ligne de réglage, à droite. Un réglage que la méthode sait écrire (niveaux, grooming, revue
 * adverse, gate de release) porte un geste qui MONTRE sa commande (`CommandHint`, fiches 20261128093846682
 * et 20261130184136504) ; les autres (critères de la DoR, contrôles de la gate, qui sont des tables) se
 * lisent seulement, avec leur fichier nommé. La ligne GitHub ouvre la page du plugin (`PluginView`).
 *
 * Pour un projet surveillé, la config vient de la méthode (`ezk config show --json`, contrat v2, ADR-086) :
 * les contrôles de la gate, la commande de tests et les libellés français des niveaux y sont publiés.
 * Tant qu'elle n'est pas arrivée, la page dit pourquoi : elle ne conclut jamais que le fichier
 * manque. Ce que la méthode ne publie pas s'écrit « non publié », jamais un chiffre inventé.
 * Le mapping tier → modèle de l'outil ne sert que pour un projet d'exemple (assistant d'ajout).
 */
import type { ReactNode } from 'react';
import {
  PASS_IDS,
  ROLE_ORDER,
  TIERS,
  effortLabel,
  projectFolder,
  resolveRole,
  resolveTier,
  tierLabel,
  type AgentModel,
  type GroomingTechniques,
  type Level,
  type ProjectConfig,
  type ReleaseData,
  type ReleasePass,
  type Role,
  type Tier,
  type ToolConfig,
} from './configModel.js';
import { DOD_REF, DOR_REF, type ObjetRef, ajoutsDor, comptesDod, reglesDod } from './objetModel.js';
import { LAW_READING } from './annuaireModel.js';
import type { LawData } from './lawModel.js';
import { isDorData } from './onDemandModel.js';
import { useDaemonContract } from './useDaemonContract.js';
import { dorUrl, useOnDemand } from './useOnDemand.js';
import type { BoardProject, PlanState } from './types.js';
import { InfoButton, PageHead } from './Chrome.js';
import { NonPublieParce } from './ObjetView.js';
import { CommandHint } from './PlanBits.js';
import { PROCESS_GESTES, githubSettingCount, githubState, levelGeste } from './pluginModel.js';

interface ConfigViewProps {
  project: BoardProject;
  tool: ToolConfig;
  /** Tier effectif par rôle (remonté dans la coque pour survivre à la navigation). */
  roles: Partial<Record<Role, Tier>>;
  onSetRole: (role: Role, tier: Tier) => void;
  onGotoTool: () => void;
  /** Ouvre la page DoD ou DoR depuis les lignes du process. */
  onOpenObjet: (ref: ObjetRef) => void;
  /** Ouvre la page du plugin GitHub depuis le bloc Plugins. */
  onOpenPlugin: () => void;
  /** Ouvre la vue Process depuis l'en-tête de la carte Process. */
  onOpenProcess: () => void;
}

const NOT_PUBLISHED = 'non publié';

function TierSeg({ value, onChange }: { value: Tier; onChange: (t: Tier) => void }): JSX.Element {
  return (
    <span className="seg" role="group" aria-label="Niveau du rôle">
      {TIERS.map((t) => (
        <button key={t} type="button" className={value === t ? 'on' : undefined} aria-pressed={value === t} onClick={() => onChange(t)}>
          {tierLabel(t)}
        </button>
      ))}
    </span>
  );
}

/** D'où vient la valeur d'un agent, en mots (contrat `ezk config show --json`). */
const SOURCE_LABEL: Record<string, string> = {
  defaut: 'défaut de la méthode',
  'tier-projet': 'niveau du projet',
  agent: 'réglé pour cet agent',
};

/**
 * Le message quand la config n'est pas là : chargement, indisponible (avec la raison). Sans aucun
 * état, le serveur ne connaît pas encore la config : il tourne sur un code plus ancien que la page.
 */
function configMessage(state: PlanState | undefined): string {
  if (state?.state === 'loading') return 'config en cours de chargement';
  if (state?.state === 'unavailable') return `config indisponible : ${state.reason}`;
  return 'le serveur de mission control n’envoie pas la config : il tourne sur un code plus ancien que la page. Relance-le (pnpm cop1:dev).';
}

/** Le grooming pré-réglé par la config, en mots. */
function groomingText(g: GroomingTechniques | undefined): string {
  if (!g) return NOT_PUBLISHED;
  switch (g.mode) {
    case 'menu':
      return 'menu à chaque grooming';
    case 'all':
      return 'toutes les techniques';
    case 'none':
      return 'aucune technique';
    case 'selection':
      return g.ids.join(' · ');
    case 'error':
      return `config invalide : ${g.error}`;
  }
}

/** « oui » / « non » en pastille ; une valeur que la méthode ne publie pas reste « non publié ». */
function YesNo({ value }: { value: boolean | undefined }): JSX.Element {
  if (value === undefined) return <span className="note">{NOT_PUBLISHED}</span>;
  return <span className={`chip ${value ? 'ok' : 'warn'}`}>{value ? 'oui' : 'non'}</span>;
}

/** Une ligne de réglage : le nom, la valeur, et un seul « i » à droite. */
export function SettingRow({ lab, info, onOpen, children }: { lab: string; info: string; onOpen?: () => void; children: ReactNode }): JSX.Element {
  return (
    <div className="srow">
      <span className="lab">{lab}</span>
      <span className="val">{children}</span>
      <span className="act">
        {onOpen && (
          <button type="button" className="icnb" aria-label={`Ouvrir ${lab}`} title={`Ouvrir ${lab}`} onClick={onOpen}>
            ›
          </button>
        )}
        <InfoButton text={info} />
      </span>
    </div>
  );
}

function ProjectBlock({ config, name }: { config: ProjectConfig; name: string }): JSX.Element {
  return (
    <section className="card">
      <h3>
        Projet <InfoButton text="Les réglages du projet viennent de .vectorz/config.yml, qui voyage avec le dépôt. Source : ezk config show --json." />
      </h3>
      <SettingRow lab="Réglages" info={`Le fichier que la méthode a lu pour ${name}.`}>
        {config.file ? <span className="cmd">{config.file}</span> : <span className="note">aucun fichier · défauts de la méthode</span>}
      </SettingRow>
      <SettingRow lab="Dossier lu" info="Le dossier du projet, pas celui d'un worktree : un worktree est ramené à l'arbre principal.">
        <span className="cmd">{projectFolder(config.root)}</span>
      </SettingRow>
    </section>
  );
}

/** Une passe de la gate : jouée (« oui », d'où elle vient) ou absente (« non ») ; rien de publié, « non publié ». */
function PassRow({ lab, info, release, id, what }: { lab: string; info: string; release: ReleaseData | undefined; id: string; what: string }): JSX.Element {
  const pass = release?.passes.find((p) => p.id === id);
  return (
    <SettingRow lab={lab} info={info}>
      {release === undefined ? (
        <span className="note">{NOT_PUBLISHED}</span>
      ) : pass === undefined ? (
        <span className="chip warn">non</span>
      ) : (
        <>
          <span className="chip ok">oui</span>
          <span className="note"> · {pass.source === 'projet' ? 'contrôle du projet' : what}</span>
        </>
      )}
    </SettingRow>
  );
}

/** La commande de tests de la gate ; une passe « tests » déclarée sans commande publiée se dit par son origine. */
function TestsValue({ release }: { release: ReleaseData | undefined }): JSX.Element {
  if (release === undefined) return <span className="note">{NOT_PUBLISHED}</span>;
  if (release.tests !== null) {
    return (
      <>
        <span className="chip ok">oui</span>
        <span className="note"> · </span>
        <span className="cmd">{release.tests}</span>
      </>
    );
  }
  const declared = release.passes.find((p) => p.id === PASS_IDS.tests);
  if (declared) {
    return (
      <>
        <span className="chip ok">oui</span>
        <span className="note"> · contrôle du projet</span>
      </>
    );
  }
  return (
    <>
      <span className="chip warn">non</span>
      <span className="note"> · aucune commande de tests déclarée</span>
    </>
  );
}

const SOCLE_IDS: readonly string[] = [PASS_IDS.coherence, PASS_IDS.bugs, PASS_IDS.tests];

/** Les contrôles que la gate joue en plus des trois que l'écran nomme, ou « aucun ». */
function OtherPasses({ release }: { release: ReleaseData | undefined }): JSX.Element {
  if (release === undefined) return <span className="note">{NOT_PUBLISHED}</span>;
  const others: ReleasePass[] = release.passes.filter((p) => !SOCLE_IDS.includes(p.id));
  if (others.length === 0) return <span className="note">aucun</span>;
  return (
    <>
      {others.map((p, i) => (
        <span key={p.id}>
          {i > 0 && <br />}
          {p.title}
          <span className="note"> · {p.source === 'projet' ? 'ajouté par le projet' : 'socle de la méthode'}</span>
        </span>
      ))}
    </>
  );
}

/** Ce que dit une ligne quand sa lecture n'a pas rendu de valeur : « lecture… », ou « non publié » avec la raison. */
function SansValeur({ state }: { state: { kind: string; reason?: string } }): JSX.Element {
  if (state.kind === 'unavailable') return <NonPublieParce reason={state.reason ?? NOT_PUBLISHED} />;
  return (
    <span className="note" role="status">
      lecture…
    </span>
  );
}

/**
 * Le compte de règles de la DoD vient de la même lecture et de la même fonction que la page DoD
 * (`reglesDod`, `comptesDod`) ; « socle seul » ou « socle + N ajouts » de la DoR vient de `ezk dor show --json`.
 */
function ProcessBlock({
  projet,
  config,
  onOpenObjet,
  onOpenProcess,
}: {
  projet: string;
  config: ProjectConfig;
  onOpenObjet: (ref: ObjetRef) => void;
  onOpenProcess: () => void;
}): JSX.Element {
  const law = useDaemonContract<LawData>(projet, LAW_READING);
  const dor = useOnDemand(dorUrl(projet), 'dor', isDorData);
  const dodTexte = law.kind === 'ok' ? comptesDod(reglesDod(law.contract)) : null;
  const dorTexte = dor.kind === 'ok' ? ajoutsDor(dor.value) : null;
  return (
    <section className="card">
      <h3>
        Process{' '}
        <button type="button" className="doclink linkbtn cfg-tool" onClick={onOpenProcess}>
          Voir le process →
        </button>
        <InfoButton text="Les étapes de la méthode que ce projet peut régler, dans l'ordre du process. Source : ezk config show --json." />
      </h3>
      <div className="psub">Préparer les fiches</div>
      <SettingRow lab="Grooming" info="Les techniques que l'agent applique quand il groome une fiche, telles que la config les pré-règle : toutes (all), aucune (none), ou une sélection par technique, qui s'écrit dans .vectorz/config.yml (clé grooming.techniques). Source : ezk config show --json.">
        {groomingText(config.groomingTechniques)}
        {config.groomingTechniques && <CommandHint {...PROCESS_GESTES.grooming} />}
      </SettingRow>
      <SettingRow lab="DoR" onOpen={() => onOpenObjet(DOR_REF)} info="Ce que « prête » veut dire pour une fiche : le socle de la méthode, plus les ajouts du projet. Source : ezk dor show --json (ajouts[]).">
        <span className="chip ok">oui</span>
        <span className="note"> · </span>
        {dorTexte ?? <SansValeur state={dor} />}
      </SettingRow>
      <div className="psub">Construire un sprint</div>
      <SettingRow lab="DoD" onOpen={() => onOpenObjet(DOD_REF)} info="Ce que « fini » veut dire pour une fiche. Source : ezk law show --json (règles du paquet dod), la même lecture que la page DoD.">
        <span className="chip ok">oui</span>
        <span className="note"> · </span>
        {dodTexte ?? <SansValeur state={law} />}
      </SettingRow>
      <SettingRow
        lab="Revue adverse"
        info="Un second agent cherche à casser le travail avant la livraison. « non » = mode POC (skip) : ce réglage AFFAIBLIT un contrôle, il appartient au PO et aucun agent d'un run autonome ne le lance. Il s'écrit dans .vectorz/config.yml (clé review.adverse)."
      >
        <YesNo value={config.adverseReview === undefined ? undefined : config.adverseReview === 'run'} />
        {config.adverseReview !== undefined && <CommandHint {...PROCESS_GESTES.adverseReview} />}
      </SettingRow>
      <div className="psub">Livrer une version</div>
      <SettingRow lab="Gate de release" info="La porte qui bloque l'étiquette d'une version tant qu'un contrôle échoue. « non » (off) AFFAIBLIT un contrôle : ce réglage appartient au PO et aucun agent d'un run autonome ne le lance. Il s'écrit dans .vectorz/config.yml (clé release.gate).">
        <YesNo value={config.releaseGate} />
        {config.releaseGate !== undefined && <CommandHint {...PROCESS_GESTES.releaseGate} />}
      </SettingRow>
      <PassRow
        lab="Cohérence du lot"
        info="Le contrôle de cohérence des fiches d'une version : la gate le joue d'abord. Source : ezk config show --json (releaseGate.passes)."
        release={config.release}
        id={PASS_IDS.coherence}
        what="contrôle de la méthode"
      />
      <PassRow
        lab="Chasse aux bugs"
        info="La chasse aux bugs avant l'étiquette : elle attend le feu vert d'une revue adverse de la version. Source : ezk config show --json (releaseGate.passes)."
        release={config.release}
        id={PASS_IDS.bugs}
        what="feu vert d'une revue adverse"
      />
      <SettingRow lab="Tests" info="La commande de tests que la gate de release joue. Sans commande déclarée (clé release.tests), la passe est sautée. Source : ezk config show --json (releaseGate.tests).">
        <TestsValue release={config.release} />
      </SettingRow>
      <SettingRow lab="Autres contrôles" info="Les contrôles que le projet ajoute à la gate (fichier .vectorz/release-passes.yml). Source : ezk config show --json (releaseGate.passes).">
        <OtherPasses release={config.release} />
      </SettingRow>
    </section>
  );
}

/** Un niveau : ce qu'il vaut ici (modèle, effort, en mots du contrat) et ce qui le porte, pour l'infobulle. */
interface LevelRow {
  tier: Tier;
  libelle: string;
  models: string;
  efforts: string;
  who: string;
}

type ResolvedAgent = Extract<AgentModel, { tier: string }>;

/** Les agents d'un niveau, avec d'où vient leur réglage ; un agent réglé à part dit aussi son modèle. */
function agentsAt(tier: Tier, agents: AgentModel[]): string {
  const here = agents.filter((a): a is ResolvedAgent => 'tier' in a && a.tier === tier);
  if (here.length === 0) return 'aucun agent à ce niveau';
  return here.map((a) => `${a.agent} (${SOURCE_LABEL[a.source] ?? a.source}${a.source === 'agent' ? ` : ${a.model}` : ''})`).join(', ');
}

/** Les niveaux tels que la méthode les publie : ses libellés, son modèle, son effort. Rien n'est écrit ici. */
function levelsFromContract(niveaux: Level[], agents: AgentModel[]): LevelRow[] {
  return niveaux.map((n) =>
    'error' in n
      ? { tier: n.id, libelle: n.libelle, models: NOT_PUBLISHED, efforts: NOT_PUBLISHED, who: `config invalide : ${n.error}` }
      : {
          tier: n.id,
          libelle: n.libelle,
          models: n.model,
          efforts: n.effortLibelle,
          who: `${n.source === 'projet' ? 'Réglé par le projet' : 'Défaut de la méthode'}. ${agentsAt(n.id, agents)}`,
        },
  );
}

/** Projet d'exemple : le mapping de l'outil dit ce que vaut chaque niveau. */
function levelsFromTool(tool: ToolConfig): LevelRow[] {
  return TIERS.map((tier) => {
    const r = resolveTier(tool, tier);
    return { tier, libelle: tierLabel(tier), models: r.model, efforts: effortLabel(r.effort), who: `Résolu par ${tool.ide}.` };
  });
}

function LevelsBlock({ rows, errors, onGotoTool, gestes }: { rows: LevelRow[]; errors: string[]; onGotoTool?: () => void; gestes: boolean }): JSX.Element {
  return (
    <section className="card">
      <h3>
        Niveaux — ce que vaut chaque niveau ici
        {onGotoTool && (
          <button type="button" className="doclink linkbtn cfg-tool" onClick={onGotoTool}>
            régler l'outil →
          </button>
        )}
        <InfoButton text="Un niveau choisit le modèle et l'effort d'un agent. Source : ezk config show --json." />
      </h3>
      <div className="tblwrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Niveau</th>
              <th>Modèle</th>
              <th>Effort</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.tier}>
                <th scope="row">{r.libelle}</th>
                <td>{r.models === NOT_PUBLISHED ? <span className="note">{r.models}</span> : <span className="cmd">{r.models}</span>}</td>
                <td>{r.efforts}</td>
                <td className="cfg-i">
                  {gestes && <CommandHint {...levelGeste(r.tier)} />}
                  <InfoButton text={r.who} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {errors.map((e) => (
        <div className="note pc-note" key={e}>
          {e}
        </div>
      ))}
    </section>
  );
}

function PluginsBlock({ config, onOpenPlugin }: { config: ProjectConfig; onOpenPlugin: () => void }): JSX.Element {
  const g = githubState(config.github);
  const count = githubSettingCount(config);
  return (
    <section className="card">
      <h3>
        Plugins <InfoButton text="Les plugins que ce projet branche. Source : ezk config show --json." />
      </h3>
      <SettingRow lab="GitHub" onOpen={onOpenPlugin} info="Pull requests, CI et revue Codex. « coupé » = 100 % local.">
        <span className={`chip ${g.cls}`}>{g.tag}</span>
        {g.detail && <span className="note"> {g.detail}</span>}
        {count > 0 && <span className="note">{count === 1 ? '1 réglage' : `${count} réglages`}</span>}
      </SettingRow>
      <p className="bd pc-pad faint" role="note">
        GitHub est le seul plugin de la méthode. En installer un autre n'est pas encore possible.
      </p>
    </section>
  );
}

/** Projet d'exemple : le niveau de chaque rôle, modifiable, avec le modèle que l'outil en tire. */
function RolesCard({ roles, tool, onSetRole }: Pick<ConfigViewProps, 'roles' | 'tool' | 'onSetRole'>): JSX.Element {
  return (
    <section className="card">
      <h3>
        Niveau par rôle <InfoButton text={`Niveau → modèle résolu par ${tool.ide}.`} />
      </h3>
      {ROLE_ORDER.map((role) => {
        const resolved = resolveRole(roles, role, tool);
        return (
          <div className="cfgrow" key={role}>
            <span className="cfgk mono">{role}</span>
            <TierSeg value={resolved.tier} onChange={(t) => onSetRole(role, t)} />
            <span className="rarr">→</span>
            <span className="rmodel">{resolved.model}</span>
            <span className="reff">{effortLabel(resolved.effort)}</span>
          </div>
        );
      })}
    </section>
  );
}

export function ConfigView({ project, tool, roles, onSetRole, onGotoTool, onOpenObjet, onOpenPlugin, onOpenProcess }: ConfigViewProps): JSX.Element {
  const c = project.config;

  if (!c) {
    return (
      <>
        <PageHead title="Configuration" info="Les réglages du projet, tels que la méthode les publie." />
        <section className="card">
          <div className="row">
            <span className="ttl">{configMessage(project.configState)}</span>
          </div>
        </section>
      </>
    );
  }

  const levels = c.niveaux ? levelsFromContract(c.niveaux, c.agents ?? []) : levelsFromTool(tool);
  const agentErrors = (c.agents ?? []).flatMap((a) => ('error' in a ? [`${a.agent} · config invalide : ${a.error}`] : []));

  return (
    <>
      <PageHead
        title="Configuration"
        info="Les réglages viennent de .vectorz/config.yml, qui voyage avec le dépôt. Cette page les montre en lecture."
      />
      <div className="cfgcol">
        <ProjectBlock config={c} name={project.name} />
        <ProcessBlock projet={project.name} config={c} onOpenObjet={onOpenObjet} onOpenProcess={onOpenProcess} />
        <LevelsBlock rows={levels} errors={agentErrors} onGotoTool={c.niveaux ? undefined : onGotoTool} gestes={Boolean(c.niveaux)} />
        {!c.niveaux && <RolesCard roles={roles} tool={tool} onSetRole={onSetRole} />}
        <PluginsBlock config={c} onOpenPlugin={onOpenPlugin} />
      </div>
    </>
  );
}
