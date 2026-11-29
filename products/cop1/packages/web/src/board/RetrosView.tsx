/**
 * Board unifié cop1 — pages Rétros et Une rétro (fiches 20260826072532537 et 20261128094701657).
 *
 * Une rétro est un temps où l'équipe relit des sprints et propose des améliorations ; le PO tranche
 * chaque proposition. La page lit `ezk retro captures --json`, relayé par le daemon (`/api/retros/<projet>`).
 * La méthode ne publie ni le récit de la capture ni les sprints relus : la page lit le récit (« En clair »,
 * faits de départ, déroulé) dans le fichier, par la lecture gardée du daemon, et dit « non tracés » pour
 * les sprints tant qu'une capture ne les nomme pas. Aucun bouton « Lancer une rétro » ni « Trancher » :
 * aucune commande de la méthode ne les porte.
 */
import { useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import { type DerouleStep, captureSections, sprintsNamedBy } from './captureSections.js';
import { type FileState, FileRow, type OpenFile, useFile } from './FileView.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { markdownDocument } from './markdownDocument.js';
import { Unavailable } from './PlanBits.js';
import {
  type RetroAction,
  type RetroCapture,
  type RetroCaptures,
  type RetroStatus,
  RETROS_READING,
  decidedCount,
  newestFirst,
  proposalsPhrase,
} from './retroCaptures.js';
import { namingText } from './sprintJournal.js';
import { sprintTitle } from './SprintsView.js';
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
  return <RetrosList retros={retros} onOpenChange={onOpenChange} />;
}

function RetrosList({ retros, onOpenChange }: { retros: RetroCapture[]; onOpenChange: RetrosViewProps['onOpenChange'] }): JSX.Element {
  const [limit, setLimit] = useState(PAGE);
  const shown = retros.slice(0, limit);
  return (
    <>
      <PageHead title="Rétros" info="Les rétros capturées, la plus récente d’abord. Non publié par la méthode : les sprints relus." />
      <section className="card" aria-label="Rétros capturées">
        {retros.length === 0 ? (
          <div className="row">
            <span className="meta">aucune rétro capturée</span>
          </div>
        ) : (
          <ul className="sess-list">
            {shown.map((c) => {
              const decided = decidedCount(c.actions);
              return (
                <li key={c.file} className="sess-row" {...openable(() => onOpenChange(focusOf(c)))}>
                  <span className="chip rt">rétro</span>
                  <span className="sess-main">
                    <button type="button" className="doclink linkbtn sess-link" onClick={() => onOpenChange(focusOf(c))}>
                      {c.theme}
                    </button>
                    <span className="meta">
                      {c.date} · {NO_SPRINTS} · {proposalsPhrase(c.actions)}
                    </span>
                  </span>
                  {decided > 0 ? <span className="chip warn">{decided > 1 ? `${decided} décisions PO` : '1 décision PO'}</span> : <span />}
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

function ProposalRow({ index, action }: { index: number; action: RetroAction }): JSX.Element {
  const { word, tag } = STATE[action.status];
  const by = action.by.length > 0 ? `proposée par ${action.by.join(', ')}` : null;
  const pending = action.status === '⏳' ? 'à trancher : la décision s’écrit dans la capture' : null;
  const facts = [action.kind, by, action.decision || null, pending].filter((f): f is string => f !== null);
  return (
    <div className="row">
      <span className="ttl">
        {index} · {action.proposition}
      </span>
      <span className={`chip ${tag}`}>{word}</span>
      <span className="meta retro-facts">{facts.join(' · ')}</span>
      <span className="meta">{action.date ?? ''}</span>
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
      <div className="md-doc retro-faits">{markdownDocument(text)}</div>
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
        <InfoButton text="Les tours, le juge, les mesures et les décisions de la capture : le début de chaque section." />
      </h3>
      {steps.map((step) => (
        <div key={step.title} className="srow">
          <span className="lab">{step.title}</span>
          <span className="val">{inlineMarkdown(step.text)}</span>
        </div>
      ))}
    </section>
  );
}

/** Les sprints que la capture nomme, chacun menant à sa page ; sinon la page dit que la méthode ne les trace pas. */
function SprintsRelus({ capture, sprints, onOpenSprint }: { capture: RetroCapture; sprints: SprintSummary[]; onOpenSprint?: (slug: string) => void }): JSX.Element {
  const named = sprintsNamedBy(namingText(capture), sprints);
  return (
    <section className="card" aria-label="Sprints relus">
      <h3>
        Sprints relus
        {named.length > 0 && <span className="lnk">{named.length}</span>}
      </h3>
      {named.length === 0 ? (
        <div className="row">
          <span className="meta">{NO_SPRINTS} : la méthode ne publie pas encore quels sprints une rétro relit</span>
        </div>
      ) : (
        named.map((s) => (
          <div key={s.slug} className="row">
            {onOpenSprint ? (
              <button type="button" className="doclink linkbtn" onClick={() => onOpenSprint(s.slug)}>
                {sprintTitle(s)}
              </button>
            ) : (
              <span>{sprintTitle(s)}</span>
            )}
            <span className="meta">{s.jour}</span>
            <span />
          </div>
        ))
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
  const waiting = c.actions.filter((a) => a.status === '⏳').length;
  const file = useFile(project.name, c.file, 'projet');
  const { enClair, faits, deroule } = file.kind === 'ok' ? captureSections(file.text) : { enClair: null, faits: null, deroule: [] };
  return (
    <>
      <PageHead title={c.theme}>
        {waiting > 0 && <span className="chip warn">{waiting > 1 ? `${waiting} décisions PO en attente` : '1 décision PO en attente'}</span>}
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
          c.actions.map((a, i) => <ProposalRow key={`${i}-${a.proposition}`} index={i + 1} action={a} />)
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
