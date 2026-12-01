/**
 * Board unifié cop1 — pages Rétros et Une rétro (fiches 20260826072532537 et 20261128094701657).
 *
 * Une rétro est un temps où l'équipe relit des sprints et propose des améliorations ; le PO tranche
 * chaque proposition. La page lit `ezk retro captures --json`, relayé par le daemon (`/api/retros/<projet>`).
 * La méthode publie les sprints que chaque capture a relus (`sprints:`, fiche 20261114131614801) ; elle ne
 * publie pas le récit : la page le lit (« En clair », faits de départ, déroulé) dans le fichier, par la
 * lecture gardée du daemon, et dit « non tracés » pour une capture qui ne nomme aucun sprint. « Lancer une
 * rétro » dépose une demande par la commande de la méthode (fiche 20261114131617010). « Trancher » MONTRE les
 * deux commandes `ezk retro decide` d'une proposition en attente (fiche 20261130184137614) : mission control ne
 * lance rien, seul le PO tranche.
 */
import { useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import { type DerouleStep, type MeasurePairing, captureSections, pairMeasures } from './captureSections.js';
import { type FileState, FileRow, type OpenFile, useFile } from './FileView.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { markdownDocument } from './markdownDocument.js';
import { Unavailable } from './PlanBits.js';
import { RetroRequestDialog, RetroRequestedBanner, usePendingRetroSprints } from './RetroDemande.js';
import {
  type RetroAction,
  type RetroCapture,
  type RetroCaptures,
  type RetroStatus,
  RETROS_READING,
  decideCommands,
  decisionsChip,
  newestFirst,
  proposalsPhrase,
} from './retroCaptures.js';
import { sprintChoices } from './demandeRetro.js';
import { sprintLabel, sprintTitle } from './SprintsView.js';
import type { BoardProject, SprintSummary } from './types.js';
import { useDaemonContract } from './useDaemonContract.js';

const NOT_PUBLISHED = 'non publié';
const NO_SPRINTS = 'sprints non tracés';
const PAGE = 20;

const STATE: Record<RetroStatus, { word: string; tag: string }> = {
  '✅': { word: 'adoptée', tag: 'ok' },
  '❌': { word: 'écartée', tag: 'idea' },
  '⏳': { word: 'en attente', tag: 'warn' },
};

/** La rétro ouverte : son fichier, et le titre que le fil d'Ariane affiche. */
export interface RetroFocus {
  file: string;
  title: string;
}

export interface RetrosViewProps {
  project: BoardProject;
  /** Le fichier de la rétro ouverte, ou `null` pour la liste : l'état vit dans Board, qui dessine le fil d'Ariane. */
  openFile: string | null;
  onOpenChange: (focus: RetroFocus | null) => void;
  /** Ouvre la page d'un fichier Markdown (la capture). Absent : le chemin s'écrit sans bouton. */
  onOpenFile?: OpenFile;
  /** Ouvre la page d'un sprint relu. Absent : le sprint s'écrit sans lien. */
  onOpenSprint?: (slug: string) => void;
}

const focusOf = (c: RetroCapture): RetroFocus => ({ file: c.file, title: c.theme });

export function RetrosView({ project, openFile, onOpenChange, onOpenFile, onOpenSprint }: RetrosViewProps): JSX.Element {
  const state = useDaemonContract<RetroCaptures>(project.name, RETROS_READING);
  const pending = usePendingRetroSprints(project.name);
  // Les sprints que ce navigateur vient de demander : la cloche les publiera à sa prochaine lecture.
  const [requested, setRequested] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  if (state.kind !== 'ok') {
    return (
      <>
        <PageHead title="Rétros" />
        {state.kind === 'loading' ? (
          <section className="card">
            <div className="row">
              <span className="meta" role="status">rétros en cours de lecture</span>
            </div>
          </section>
        ) : (
          <Unavailable what="rétros" reason={state.reason} />
        )}
      </>
    );
  }
  const retros = newestFirst(state.contract.captures);
  const index = retros.findIndex((c) => c.file === openFile);
  const open = retros[index];
  if (open) {
    return (
      <RetroPage
        project={project}
        capture={open}
        previous={retros[index + 1]}
        problems={state.contract.problems.filter((p) => p.file === open.file).map((p) => p.message)}
        onOpenChange={onOpenChange}
        onOpenFile={onOpenFile}
        onOpenSprint={onOpenSprint}
      />
    );
  }
  const sprints = project.lastSprints ?? [];
  const waiting = new Set([...pending, ...requested]);
  return (
    <>
      <RetrosList
        retros={retros}
        sprints={sprints}
        onOpenChange={onOpenChange}
        onAsk={sprints.length > 0 ? () => setAsking(true) : undefined}
        onOpenSprint={onOpenSprint}
        requested={<RetroRequestedBanner titles={[...waiting].map((slug) => sprintLabel(project, slug))} />}
      />
      {asking && (
        <RetroRequestDialog
          projectName={project.name}
          choices={sprintChoices(sprints, state.contract.captures, waiting, sprintTitle)}
          initial={[]}
          onClose={() => setAsking(false)}
          onRequested={(slugs) => setRequested((now) => [...new Set([...now, ...slugs])])}
          onOpenRetro={(file, title) => {
            setAsking(false);
            onOpenChange({ file, title });
          }}
        />
      )}
    </>
  );
}

/** Les sprints qu'une capture a relus, en pastilles « S29 » ; « sprints non tracés » quand elle n'en nomme aucun. */
function SprintChips({ capture, sprints, onOpenSprint }: { capture: RetroCapture; sprints: SprintSummary[]; onOpenSprint?: (slug: string) => void }): JSX.Element {
  const slugs = capture.sprints ?? [];
  if (slugs.length === 0) return <span>{NO_SPRINTS}</span>;
  // Dans l'ordre des sprints (le numéro continu quand la méthode le publie), pas dans celui de l'en-tête.
  const rank = (slug: string): number => sprints.find((x) => x.slug === slug)?.numero ?? Number.MAX_SAFE_INTEGER;
  return (
    <>
      {[...slugs]
        .sort((a, b) => rank(a) - rank(b))
        .map((slug) => {
          const s = sprints.find((x) => x.slug === slug);
          const label = s?.numero !== undefined ? `S${s.numero}` : slug;
          const title = s ? sprintTitle(s) : slug;
          return onOpenSprint && s ? (
            <button key={slug} type="button" className="chip spr linkbtn" title={title} onClick={() => onOpenSprint(slug)}>
              {label}
            </button>
          ) : (
            <span key={slug} className="chip spr" title={title}>
              {label}
            </span>
          );
        })}
    </>
  );
}

function RetrosList({
  retros,
  sprints,
  onOpenChange,
  onAsk,
  requested,
  onOpenSprint,
}: {
  retros: RetroCapture[];
  sprints: SprintSummary[];
  onOpenChange: RetrosViewProps['onOpenChange'];
  /** Ouvre la fenêtre « sur quels sprints ? » ; absent quand la méthode ne publie aucun sprint. */
  onAsk?: () => void;
  /** Le bandeau « rétro demandée », sous le titre de la page. */
  requested: React.ReactNode;
  /** Ouvre la page d'un sprint relu. Absent : les pastilles s'écrivent sans lien. */
  onOpenSprint?: (slug: string) => void;
}): JSX.Element {
  const [limit, setLimit] = useState(PAGE);
  const shown = retros.slice(0, limit);
  return (
    <>
      <PageHead title="Rétros" info="Les rétros capturées, la plus récente d’abord, avec les sprints que chacune a relus. « Lancer une rétro » dépose une demande : une session la jouera.">
        {onAsk && (
          <div className="sp">
            <button type="button" className="btn sm" onClick={onAsk}>
              Lancer une rétro
            </button>
          </div>
        )}
      </PageHead>
      {requested}
      <section className="card" aria-label="Rétros capturées">
        {retros.length === 0 ? (
          <div className="row">
            <span className="meta">aucune rétro capturée</span>
          </div>
        ) : (
          <ul className="sess-list">
            {shown.map((c) => {
              const decisions = decisionsChip(c.actions);
              return (
                <li key={c.file} className="sess-row" {...openable(() => onOpenChange(focusOf(c)), c.theme)}>
                  <span className="chip rt">rétro</span>
                  <span className="sess-main">
                    <span className="sess-link">{c.theme}</span>
                    <span className="meta retro-meta">
                      {c.date} · <SprintChips capture={c} sprints={sprints} onOpenSprint={onOpenSprint} /> · {proposalsPhrase(c.actions)}
                    </span>
                  </span>
                  {decisions ? <span className="chip warn" title={decisions.title}>{decisions.text}</span> : <span />}
                </li>
              );
            })}
          </ul>
        )}
        <div className="sessions-foot">
          <span />
          {retros.length > shown.length ? (
            <button type="button" className="btn ghost sm more-btn" onClick={() => setLimit(limit + PAGE)}>
              Afficher plus
            </button>
          ) : (
            <span />
          )}
          <span className="meta">{retros.length > shown.length ? `${shown.length} sur ${retros.length} rétros` : `${retros.length} rétros`}</span>
        </div>
      </section>
    </>
  );
}

/**
 * La mesure d'une proposition, faute de mesure publiée : lue dans le texte de la capture, rattachée par le rang,
 * ou « non publié » avec sa raison.
 */
type MeasureReading = MeasurePairing | { kind: 'loading' };

/** La mesure publiée par la méthode (fiche 20261201223349166) ; vide ou absente : on la cherche dans le texte. */
const publishedMeasure = (action: RetroAction): string | null => (action.mesure?.trim() ? action.mesure : null);

/** `rank` : le rang de la proposition, à partir de 1 (le même que son numéro affiché). */
function MeasureText({ published, reading, rank }: { published: string | null; reading: MeasureReading; rank: number }): JSX.Element {
  if (published !== null) return <span className="retro-mesure">mesure : {inlineMarkdown(published)}</span>;
  if (reading.kind === 'loading') return <span className="retro-mesure">mesure : lecture…</span>;
  if (reading.kind === 'unpaired') return <span className="retro-mesure" title={reading.reason}>mesure : {NOT_PUBLISHED}</span>;
  return <span className="retro-mesure">mesure : {inlineMarkdown(reading.measures[rank - 1] ?? '')}</span>;
}

/**
 * « Trancher » : posé sur une proposition EN ATTENTE, jamais sur une proposition tranchée (la méthode refuse de
 * réécrire sans `--force`). Il MONTRE les deux commandes ; mission control ne lance rien (ADR-086), et seul le PO
 * tranche. `rank` est celui que la commande attend.
 */
function TrancherButton({ open, onToggle }: { open: boolean; onToggle: () => void }): JSX.Element {
  return (
    <button type="button" className="btn po sm" aria-expanded={open} title="Accepter ou écarter la proposition : montre la commande qui écrit la décision dans la capture" onClick={onToggle}>
      Trancher
    </button>
  );
}

function TrancherCommands({ file, rank }: { file: string; rank: number }): JSX.Element {
  const { accept, reject } = decideCommands(file, rank);
  return (
    <span role="status" className="retro-trancher">
      <span className="meta">À lancer dans le projet une fois la décision prise : seul le PO tranche, aucun agent ne lance cette commande de lui-même. Complète la phrase de la décision.</span>
      <span>
        accepter : <code>{accept}</code>
      </span>
      <span>
        écarter : <code>{reject}</code>
      </span>
    </span>
  );
}

function ProposalRow({ file, index, action, measure }: { file: string; index: number; action: RetroAction; measure: MeasureReading }): JSX.Element {
  const { word, tag } = STATE[action.status];
  const [shown, setShown] = useState(false);
  return (
    <div className="row">
      <span className="ttl">
        {index} · {action.proposition}
      </span>
      <span className="r">
        <span className={`chip ${tag}`}>{word}</span>
        {action.status === '⏳' && <TrancherButton open={shown} onToggle={() => setShown((now) => !now)} />}
      </span>
      <span className="meta retro-facts">
        <span className="chip nt">{action.kind}</span>
        {action.by.length > 0 && <span>proposée par</span>}
        {action.by.map((who) => (
          <span key={who} className="chip ag">
            {who}
          </span>
        ))}
        {action.decision && <span>· {action.decision}</span>}
        <MeasureText published={publishedMeasure(action)} reading={measure} rank={index} />
      </span>
      <span className="meta">{action.date ?? ''}</span>
      {shown && <TrancherCommands file={file} rank={index} />}
    </div>
  );
}

/** Le texte d'une capture lu dans son fichier : chaque section absente est omise, jamais remplacée par un texte inventé. */
function EnClair({ text }: { text: string }): JSX.Element {
  return (
    <section className="card" aria-label="En clair">
      <h3>
        En clair
        <InfoButton text="Le bloc « En clair » de la capture, écrit par la rétro." />
      </h3>
      <p className="retro-enclair">{inlineMarkdown(text)}</p>
    </section>
  );
}

function Faits({ text }: { text: string }): JSX.Element {
  return (
    <section className="card" aria-label="Les faits de départ">
      <h3>
        Les faits de départ
        <InfoButton text="La section « Les faits de départ » de la capture, telle qu’elle est écrite." />
      </h3>
      <div className="md-doc">{markdownDocument(text)}</div>
    </section>
  );
}

/** Pourquoi le texte de la capture manque : lecture en cours, ou fichier refusé. */
function CaptureTextStatus({ state }: { state: FileState }): JSX.Element | null {
  if (state.kind === 'loading') return <span className="meta" role="status">lecture de la capture…</span>;
  if (state.kind === 'ok') return null;
  return (
    <section className="card" aria-label="Texte de la capture">
      <h3>Texte de la capture</h3>
      <div className="row">
        <span className="meta">
          {NOT_PUBLISHED} : {state.message}
        </span>
      </div>
    </section>
  );
}

function Deroule({ steps }: { steps: DerouleStep[] }): JSX.Element {
  return (
    <section className="card" aria-label="Déroulé">
      <h3>
        Déroulé
        <InfoButton text="Les tours, le juge, les mesures et les décisions de la capture, chaque section telle qu’elle est écrite." />
      </h3>
      {steps.map((step) => (
        <div key={step.title} className="retro-step">
          <div className="retro-step-title">{step.title}</div>
          <div className="md-doc in-card">{markdownDocument(step.body)}</div>
        </div>
      ))}
    </section>
  );
}

/** Les sprints que la capture a relus (`sprints:` de son en-tête), chacun menant à sa page quand la méthode le publie. */
function SprintsRelus({ capture, sprints, onOpenSprint }: { capture: RetroCapture; sprints: SprintSummary[]; onOpenSprint?: (slug: string) => void }): JSX.Element {
  const slugs = capture.sprints ?? [];
  return (
    <section className="card" aria-label="Sprints relus">
      <h3>
        Sprints relus
        {slugs.length > 0 && <span className="lnk">{slugs.length}</span>}
      </h3>
      {slugs.length === 0 ? (
        <div className="row">
          <span className="meta">{NO_SPRINTS} : cette capture ne nomme aucun sprint dans son en-tête</span>
        </div>
      ) : (
        slugs.map((slug) => {
          const s = sprints.find((x) => x.slug === slug);
          return (
            <div key={slug} className="row">
              {s && onOpenSprint ? (
                <button type="button" className="doclink linkbtn" onClick={() => onOpenSprint(slug)}>
                  {sprintTitle(s)}
                </button>
              ) : (
                <span>{s ? sprintTitle(s) : slug}</span>
              )}
              <span className="meta">{s ? s.jour : `${NOT_PUBLISHED} : le sprint n’est plus dans la liste publiée`}</span>
              <span />
            </div>
          );
        })
      )}
    </section>
  );
}

function RetroPage({
  project,
  capture: c,
  previous,
  problems,
  onOpenChange,
  onOpenFile,
  onOpenSprint,
}: {
  project: BoardProject;
  capture: RetroCapture;
  previous: RetroCapture | undefined;
  problems: string[];
  onOpenChange: RetrosViewProps['onOpenChange'];
  onOpenFile?: OpenFile;
  onOpenSprint?: (slug: string) => void;
}): JSX.Element {
  const facts = [
    c.date,
    c.participants.length > 0 ? `avec ${c.participants.join(', ')}` : null,
    proposalsPhrase(c.actions),
  ].filter((f): f is string => f !== null);
  const decisions = decisionsChip(c.actions);
  const file = useFile(project.name, c.file, 'projet');
  const { enClair, faits, deroule, measures } = file.kind === 'ok' ? captureSections(file.text) : { enClair: null, faits: null, deroule: [], measures: [] };
  const measure: MeasureReading =
    file.kind === 'loading'
      ? { kind: 'loading' }
      : file.kind === 'ok'
        ? pairMeasures(measures, c.actions.length)
        : { kind: 'unpaired', reason: `le texte de la capture ne se lit pas : ${file.message}` };
  return (
    <>
      <PageHead title={c.theme}>
        {decisions && <span className="chip warn" title={decisions.title}>{decisions.text}</span>}
        {onOpenFile && (
          <div className="sp">
            <button type="button" className="btn ghost sm" title={c.file} onClick={() => onOpenFile(c.file)}>
              Ouvrir le fichier
            </button>
          </div>
        )}
      </PageHead>
      <div className="sess-summary" data-testid="retro-summary">
        <span className="meta">{facts.join(' · ')}</span>
      </div>
      <CaptureTextStatus state={file} />
      {enClair !== null && <EnClair text={enClair} />}
      <section className="card" aria-label="Propositions">
        <h3>Propositions — {c.actions.length > 0 ? c.actions.length : NOT_PUBLISHED}</h3>
        {c.actions.length === 0 ? (
          <div className="row">
            <span className="meta">
              aucune proposition publiée pour cette capture{problems.length > 0 ? ` · ${problems.join(' · ')}` : ''}
            </span>
          </div>
        ) : (
          <>
            {measure.kind === 'unpaired' && c.actions.some((a) => publishedMeasure(a) === null) && (
              <div className="row">
                <span className="meta">
                  mesures : {NOT_PUBLISHED} — {measure.reason}
                </span>
              </div>
            )}
            {c.actions.map((a, i) => (
              <ProposalRow key={`${i}-${a.proposition}`} file={c.file} index={i + 1} action={a} measure={measure} />
            ))}
          </>
        )}
      </section>
      {(faits !== null || deroule.length > 0) && (
        <div className="sess-two">
          {faits !== null && <Faits text={faits} />}
          {deroule.length > 0 && <Deroule steps={deroule} />}
        </div>
      )}
      <div className="sess-two">
        <SprintsRelus capture={c} sprints={project.lastSprints ?? []} onOpenSprint={onOpenSprint} />
        <section className="card" aria-label="Capture">
          <h3>Capture</h3>
          <FileRow path={c.file} onOpenFile={onOpenFile} />
          <div className="row">
            <span className="meta">Périmètre</span>
            <span>{c.scope || NOT_PUBLISHED}</span>
            <span />
          </div>
          {previous && (
            <div className="row">
              <span className="meta">Précédente</span>
              <button type="button" className="doclink linkbtn retro-prev" onClick={() => onOpenChange(focusOf(previous))}>
                {previous.theme}
              </button>
              <span />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
