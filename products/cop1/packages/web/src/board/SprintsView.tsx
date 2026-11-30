/**
 * Board unifié cop1 — pages Sprints et Un sprint (fiche 20261126170000104).
 *
 * Un sprint est un lot de fiches livré d'un bloc ; à sa clôture, la méthode écrit un compte rendu.
 * La page liste les sprints que la méthode publie (`lastSprints`), du plus récent au plus ancien.
 * Mission control n'invente rien (ADR-086) : une donnée que la méthode ne publie pas s'écrit
 * « non publié » ou « non mesuré », jamais « 0 ».
 */
import { useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import { fmtDuree } from './helpers.js';
import type { OpenFile } from './FileView.js';
import { FicheLine, Unavailable, planUnavailable } from './PlanBits.js';
import { type RetroCapture, type RetroCaptures, RETROS_READING } from './retroCaptures.js';
import { RetroRequestDialog, usePendingRetroSprints } from './RetroDemande.js';
import { sprintChoices } from './demandeRetro.js';
import type { RetroFocus } from './RetrosView.js';
import { sessionOfSprint } from './sessionsModel.js';
import { type SprintJournal, journalOf, retroOf } from './sprintJournal.js';
import type { BoardProject, SprintSummary } from './types.js';
import { type ContractState, useDaemonContract } from './useDaemonContract.js';

const NOT_PUBLISHED = 'non publié';
const NOT_MEASURED = 'non mesuré';
const PAGE_SIZE = 10;
const LIST_INFO = 'Un sprint est un lot de fiches livré d’un bloc, scellé par un compte rendu que la méthode publie. Une donnée non publiée s’affiche « non publié » ou « non mesuré ».';
const DAY_MS = 86_400_000;

type Period = 'today' | '7' | 'all';
const PERIODS: { id: Period; label: string }[] = [
  { id: 'today', label: 'aujourd’hui' },
  { id: '7', label: '7 jours' },
  { id: 'all', label: 'tout' },
];

type State = 'all' | 'ok' | 'warn';
const STATES: { id: State; label: string }[] = [
  { id: 'all', label: 'tous' },
  { id: 'ok', label: 'ok' },
  { id: 'warn', label: 'attention' },
];

/** Le sprint est-il dans la période, comptée en jours avant `now` ? Un jour illisible n'y est jamais. */
export function inPeriod(jour: string, period: Period, now: Date): boolean {
  if (period === 'all') return true;
  const t = Date.parse(`${jour}T00:00:00Z`);
  if (Number.isNaN(t)) return false;
  if (period === 'today') return jour === now.toISOString().slice(0, 10);
  return now.getTime() - t <= Number(period) * DAY_MS;
}

/** D'où vient le nom d'un sprint : son but publié, les titres de ses fiches livrées, ou à défaut son nom de fichier. */
export type SprintNameKind = 'but' | 'fiches' | 'fichier';

export interface SprintName {
  kind: SprintNameKind;
  /** Le but, le titre de la première fiche livrée (tel que publié), ou le nom de fichier. */
  text: string;
  /** Les fiches livrées au-delà de la première ; 0 hors du cas `fiches`. */
  others: number;
}

/** La source du nom d'un sprint, dans l'ordre : le but publié, la première fiche livrée, le nom de fichier. */
export function sprintName(s: SprintSummary): SprintName {
  if (s.but) return { kind: 'but', text: s.but, others: 0 };
  const [first] = s.livrees;
  if (first) return { kind: 'fiches', text: first.title, others: s.livrees.length - 1 };
  return { kind: 'fichier', text: s.slug, others: 0 };
}

export const andOthers = (n: number): string => (n > 0 ? ` et ${n} ${n > 1 ? 'autres' : 'autre'}` : '');

/**
 * Le titre d'un sprint, en texte : « Sprint N — but » ; sans but publié, le titre de sa première fiche livrée
 * (« et N autres » s'il y en a d'autres) ; sans fiche non plus, son nom de fichier. Aucune devinette : un but
 * absent n'est jamais reconstitué depuis le nom de fichier.
 */
export function sprintTitle(s: SprintSummary): string {
  const { text, others } = sprintName(s);
  const name = `${text}${andOthers(others)}`;
  return s.numero !== undefined ? `Sprint ${s.numero} — ${name}` : name;
}

/** Ce que dit l'infobulle d'un sprint : le titre en entier, et, sans but publié, que le but manque. */
export function sprintTooltip(s: SprintSummary): string {
  const title = sprintTitle(s);
  return sprintName(s).kind === 'but' ? title : `${title} — but non publié (compte rendu ${s.fichier})`;
}

/**
 * Le titre d'un sprint à l'écran : comme `sprintTitle`, le nom de fichier en caractères de code. `withoutFiches`
 * retire du titre les fiches livrées quand le lieu les liste juste dessous : il reste « Sprint N ».
 */
export function SprintTitle({ s, withoutFiches = false }: { s: SprintSummary; withoutFiches?: boolean }): JSX.Element {
  const { kind, text, others } = sprintName(s);
  const numbered = s.numero !== undefined;
  if (withoutFiches && kind === 'fiches' && numbered) return <span className="sprint-name" title={sprintTooltip(s)}>Sprint {s.numero}</span>;
  return (
    <span className="sprint-name" title={sprintTooltip(s)}>
      {numbered && `Sprint ${s.numero} — `}
      {kind === 'fichier' ? <code>{text}</code> : text}
      {andOthers(others)}
    </span>
  );
}

/** Ce que la recherche lit d'un sprint : son titre, les titres de toutes ses fiches, son nom de fichier et sa branche. */
const searchText = (s: SprintSummary): string =>
  [sprintTitle(s), ...s.livrees.map((l) => l.title), s.slug, s.branche ?? ''].join(' ').toLowerCase();

/** Le titre du sprint de ce slug dans le projet ; le slug si la méthode ne le publie plus. */
export function sprintLabel(project: BoardProject, slug: string): string {
  const s = project.lastSprints?.find((x) => x.slug === slug);
  return s ? sprintTitle(s) : slug;
}

/**
 * La rétro d'un sprint dans la liste : celle que la méthode publie (`retro`), « non publié » sinon. « faite »
 * ouvre la page de la rétro, mais seulement quand cette page existe : la capture est dans celles que la
 * méthode publie. Pendant la lecture, ou si la capture manque, la pastille reste du texte.
 */
function RetroChip({ s, captures, onOpenRetro }: { s: SprintSummary; captures: RetroCapture[] | null; onOpenRetro?: (focus: RetroFocus) => void }): JSX.Element {
  if (s.retro === undefined) return <span className="chip spr off sprint-retro">rétro : {NOT_PUBLISHED}</span>;
  if (s.retro === null) return <span className="chip spr off sprint-retro">rétro : aucune capture</span>;
  const capture = captures?.find((c) => c.file === s.retro);
  if (!capture || !onOpenRetro) return <span className="chip spr sprint-retro">rétro : faite</span>;
  return (
    <button type="button" className="chip spr sprint-retro sprint-retro-link" title={capture.theme} onClick={() => onOpenRetro({ file: capture.file, title: capture.theme })}>
      rétro : faite
    </button>
  );
}

/** L'état d'un sprint d'après ses blocages ; `null` = blocages non mesurés, ni ok ni attention. */
function sprintState(s: SprintSummary): 'ok' | 'warn' | null {
  if (s.blocages === null) return null;
  return s.blocages === 0 ? 'ok' : 'warn';
}

/** L'heure d'un instant ISO, telle que l'en-tête d'un sprint l'écrit ; « non publié » sans instant. */
export const heure = (iso: string | null): string => (iso ? iso.slice(11, 16) : NOT_PUBLISHED);
const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;
const nbFiches = (n: number): string => plural(n, 'fiche', 'fiches');
const tokens = (n: number | null): string => (n === null ? NOT_MEASURED : String(n));

function StateTag({ s }: { s: SprintSummary }): JSX.Element {
  const state = sprintState(s);
  if (state === null) return <span className="chip idea">{NOT_MEASURED}</span>;
  return <span className={`chip ${state}`}>{state === 'ok' ? 'ok' : 'attention'}</span>;
}

/** Des morceaux de ligne séparés par des points médians, comme la maquette. */
function Dotted({ parts }: { parts: React.ReactNode[] }): JSX.Element {
  return (
    <>
      {parts.map((part, i) => (
        <span key={i} className="dotted">
          {i > 0 && <span className="sprint-dot" aria-hidden="true">·</span>}
          {part}
        </span>
      ))}
    </>
  );
}

/**
 * La session d'un sprint : son nom (la branche, sinon le jour de la session) ouvre CETTE session, celle dont la
 * page liste ce sprint. Aucune session publiée ne le réclame : le nom reste du texte, sans lien mort.
 */
function SessionLink({ sprint, project, onOpenSession }: { sprint: SprintSummary; project: BoardProject; onOpenSession?: (index: number) => void }): JSX.Element {
  const session = sessionOfSprint(project.pilotage?.sessions, sprint);
  const name = sprint.branche ?? (session ? `du ${session.date}` : null);
  if (name === null) return <span>session non publiée</span>;
  if (!session || !onOpenSession) return <span>session {name}</span>;
  return (
    <button type="button" className="doclink linkbtn sprint-link" onClick={() => onOpenSession(session.index)}>
      session {name}
    </button>
  );
}

export interface SprintsViewProps {
  project: BoardProject;
  onOpenFiche: (id: string) => void;
  /** Le sprint à ouvrir d'entrée, quand une autre page y mène (page d'une session). */
  initialOpen?: string | null;
  /** Ouvre la page d'une session close (son rang dans les sessions publiées). Absent : la session s'écrit sans lien. */
  onOpenSession?: (index: number) => void;
  /** Ouvre la page d'un fichier Markdown (le compte rendu). Absent : le chemin s'écrit sans bouton. */
  onOpenFile?: OpenFile;
  /** Ouvre la page d'une rétro (sa capture). Absent : la rétro s'écrit sans lien. */
  onOpenRetro?: (focus: RetroFocus) => void;
  /** Dit à la page parente quel sprint est ouvert (`null` = la liste), pour son fil d'Ariane. */
  onFocusChange?: (slug: string | null) => void;
  now?: Date;
}

export function SprintsView({ project, onOpenFiche, initialOpen = null, onOpenSession, onOpenFile, onOpenRetro, onFocusChange, now = new Date() }: SprintsViewProps): JSX.Element {
  const [open, setOpen] = useState<string | null>(initialOpen);
  const openSprint = (slug: string): void => {
    setOpen(slug);
    onFocusChange?.(slug);
  };
  const [period, setPeriod] = useState<Period>('all');
  const [state, setState] = useState<State>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  // Une seule lecture des rétros pour la liste et pour la page d'un sprint.
  const retros = useDaemonContract<RetroCaptures>(project.name, RETROS_READING);
  const sprints = project.lastSprints;
  const reason =
    planUnavailable(project) ??
    (sprints ? null : 'la méthode installée ne publie pas les derniers sprints (mettre ezk à jour)');
  if (reason !== null || !sprints) {
    return (
      <>
        <PageHead title="Sprints" />
        <Unavailable what="sprints" reason={reason ?? ''} />
      </>
    );
  }
  const sprint = open ? sprints.find((s) => s.slug === open) : undefined;
  if (sprint) {
    return (
      <SprintPage
        sprint={sprint}
        project={project}
        onOpenFiche={onOpenFiche}
        retros={retros}
        onOpenSession={onOpenSession}
        onOpenFile={onOpenFile}
        onOpenRetro={onOpenRetro}
      />
    );
  }
  const captures = retros.kind === 'ok' ? retros.contract.captures : null;
  const total = project.metrics.sprints;
  const needle = query.trim().toLowerCase();
  const filtered = sprints.filter(
    (s) =>
      inPeriod(s.jour, period, now) &&
      (state === 'all' || sprintState(s) === state) &&
      (needle === '' || searchText(s).includes(needle)),
  );
  const visible = filtered.slice(0, limit);
  return (
    <>
      <PageHead title="Sprints" />
      <section className="card" aria-label="Liste des sprints">
        <h3>
          Sprints
          <InfoButton text={LIST_INFO} />
        </h3>
        <div className="sprint-body">
        <div className="sprint-filters">
          <span className="sprint-fl">Type :</span>
          <span className="sprint-group" role="group" aria-label="Type">
            <button type="button" className="tgl on" aria-pressed="true">
              sprints
            </button>
          </span>
          <span className="sprint-dot" aria-hidden="true">·</span>
          <span className="sprint-fl">État :</span>
          <span className="sprint-group" role="group" aria-label="État">
            {STATES.map((st) => (
              <button key={st.id} type="button" className={state === st.id ? 'tgl on' : 'tgl'} aria-pressed={state === st.id} onClick={() => setState(st.id)}>
                {st.label}
              </button>
            ))}
          </span>
          <span className="sprint-dot" aria-hidden="true">·</span>
          <span className="sprint-fl">Période :</span>
          <span className="sprint-group" role="group" aria-label="Période">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" className={period === p.id ? 'tgl on' : 'tgl'} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
                {p.label}
              </button>
            ))}
          </span>
          <input
            type="search"
            className="sprint-search"
            placeholder="Rechercher…"
            aria-label="Rechercher un sprint"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <ul className="sprint-list" aria-label="Sprints">
          {visible.map((s) => (
            <li key={s.slug} className="sprint-item" {...openable(() => openSprint(s.slug), sprintTitle(s))}>
              <div className="sprint-main">
                <div className="sprint-head">
                  <span className="chip spr">sprint</span>
                  <span className="sprint-title"><SprintTitle s={s} /></span>
                </div>
                <div className="sprint-meta meta">
                  <Dotted
                    parts={[
                      `${s.jour} ${heure(s.fin)}`,
                      fmtDuree(s.dureeMs),
                      <span key="fiches">{nbFiches(s.livrees.length)}</span>,
                      <SessionLink key="session" sprint={s} project={project} onOpenSession={onOpenSession} />,
                    ]}
                  />
                </div>
              </div>
              <div className="sprint-tags">
                <RetroChip s={s} captures={captures} onOpenRetro={onOpenRetro} />
                <StateTag s={s} />
              </div>
            </li>
          ))}
        </ul>
        <div className="sprint-foot">
          {typeof total === 'number' && total > sprints.length ? (
            <span className="meta sprint-note" role="note">
              La méthode ne publie que les {sprints.length} derniers sprints sur {total}.
            </span>
          ) : (
            <span />
          )}
          {visible.length < filtered.length ? (
            <button type="button" className="btn ghost sm more-btn" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              Afficher plus
            </button>
          ) : (
            <span />
          )}
          <span className="meta" role="status">
            {visible.length} sur {filtered.length} sprints
          </span>
        </div>
        </div>
      </section>
    </>
  );
}

function Block({ title, info, count, wide, flush, children }: { title: string; info: string; count?: number; wide?: boolean; flush?: boolean; children: React.ReactNode }): JSX.Element {
  return (
    <section className={wide ? 'card sprint-block wide' : 'card sprint-block'}>
      <h3>
        <span>{title}</span>
        {count !== undefined && <span className="lnk">{count}</span>}
        <InfoButton text={info} />
      </h3>
      {flush ? children : <div className="sprint-bd">{children}</div>}
    </section>
  );
}

/** Une ligne « libellé · valeur » d'une carte, comme la maquette ; `act` tient le côté droit (bouton). */
function Line({ label, children, act }: { label: string; children: React.ReactNode; act?: React.ReactNode }): JSX.Element {
  return (
    <div className="srow">
      <span className="lab">{label}</span>
      <span className="val">{children}</span>
      <span className="act">{act}</span>
    </div>
  );
}

/** Le fichier du compte rendu : son chemin, et « Afficher » quand la page sait l'ouvrir. */
function FileLine({ path, onOpenFile }: { path: string | null | undefined; onOpenFile?: OpenFile }): JSX.Element {
  if (!path) return <Line label="Fichier">{NOT_PUBLISHED}</Line>;
  return (
    <Line
      label="Fichier"
      act={
        onOpenFile ? (
          <button type="button" className="btn ghost sm" onClick={() => onOpenFile(path)}>
            Afficher
          </button>
        ) : undefined
      }
    >
      <code className="cmd">{path}</code>
    </Line>
  );
}

/** La carte « Session » : toute la carte ouvre la session que le sprint a mené, la même que le lien de la liste. */
function SessionCard({ sprint, project, onOpenSession }: { sprint: SprintSummary; project: BoardProject; onOpenSession?: (index: number) => void }): JSX.Element {
  const session = sessionOfSprint(project.pilotage?.sessions, sprint);
  if (!session) {
    return sprint.branche === undefined ? (
      <span className="meta">{NOT_PUBLISHED}</span>
    ) : (
      <div className="vig">
        <div className="t">{sprint.branche}</div>
        <div className="m">aucune session publiée ne range ce sprint</div>
      </div>
    );
  }
  const open = onOpenSession ? openable(() => onOpenSession(session.index), session.title) : {};
  return (
    <div className="vig" {...open}>
      <div className="t">{session.title}</div>
      <div className="m">{sprint.branche ?? `session close le ${session.date}`}</div>
    </div>
  );
}

function SprintPage({
  sprint: s,
  project,
  onOpenFiche,
  retros,
  onOpenSession,
  onOpenFile,
  onOpenRetro,
}: {
  sprint: SprintSummary;
  project: BoardProject;
  onOpenFiche: (id: string) => void;
  retros: ContractState<RetroCaptures>;
  onOpenSession?: (index: number) => void;
  onOpenFile?: OpenFile;
  onOpenRetro?: (focus: RetroFocus) => void;
}): JSX.Element {
  const lot = s.livrees.length === 1 ? 'lot d’une fiche' : `lot de ${s.livrees.length} fiches`;
  const blocages = s.blocages === null ? 'blocages non mesurés' : plural(s.blocages, 'blocage', 'blocages');
  const compteRendu: [string, string][] = [
    ['Lot scellé', `${plural(s.livrees.length, 'fiche livrée', 'fiches livrées')}`],
    ['Durée', fmtDuree(s.dureeMs)],
    ['Jetons', tokens(s.tokens)],
    ['Retouches de PR', NOT_PUBLISHED],
    ['Étapes', NOT_PUBLISHED],
  ];
  return (
    <>
      <PageHead title={<SprintTitle s={s} />} info="Le compte rendu d’un sprint : ce que la méthode a publié à sa clôture. Une donnée absente s’affiche « non publié » ou « non mesuré ».">
        <StateTag s={s} />
      </PageHead>
      <p className="sprint-summary" aria-label="Résumé du sprint">
        <Dotted
          parts={[
            `${s.jour} · ${heure(s.fin)}`,
            fmtDuree(s.dureeMs),
            lot,
            `incrément : ${NOT_PUBLISHED}`,
            <SessionLink key="session" sprint={s} project={project} onOpenSession={onOpenSession} />,
            blocages,
            `jetons : ${tokens(s.tokens)}`,
            `objectif : ${NOT_PUBLISHED}`,
          ]}
        />
      </p>
      <div className="sprint-grid">
        <Block count={s.livrees.length} title="Fiches livrées" info="Les fiches du lot scellé, avec leur priorité. L’objectif et l’intégration de chaque fiche ne sont pas publiés.">
          {s.livrees.map((f) =>
            project.fiches?.[f.id] ? (
              <FicheLine key={f.id} id={f.id} project={project} onOpenFiche={onOpenFiche} tile />
            ) : (
              <div key={f.id} className="vig">
                <div className="t">{f.title}</div>
                <div className="m">livrée</div>
              </div>
            ),
          )}
        </Block>
        <Block title="Session" info="La session qui a mené ce sprint.">
          <SessionCard sprint={s} project={project} onOpenSession={onOpenSession} />
        </Block>
        <Block wide flush title="Compte rendu" info="Ce que le compte rendu du sprint dit, tel que la méthode le publie.">
          {compteRendu.map(([k, v]) => (
            <Line key={k} label={k}>
              {v}
            </Line>
          ))}
          <FileLine path={s.fichier} onOpenFile={onOpenFile} />
        </Block>
        <JournalBlock journal={journalOf(s, project.chantiers ?? [])} />
        <RetroBlock sprint={s} project={project} state={retros} onOpenRetro={onOpenRetro} />
      </div>
    </>
  );
}

/** « Dans le journal » : les moments du lancement dans la fenêtre du sprint, ou ce que la méthode ne publie pas. */
function JournalBlock({ journal }: { journal: SprintJournal }): JSX.Element {
  const info = 'Les moments du lancement qui tombent dans la fenêtre du sprint, lus dans le journal de supervision : début, fin de sprint, reprise.';
  if (journal.kind === 'moments') {
    return (
      <Block flush title="Dans le journal" info={info}>
        {journal.lines.map((l, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: deux moments peuvent partager l'heure, l'ordre est fixe
          <div key={i} className="srow jrow">
            <span className="lab">{l.heure}</span>
            <span className="val">
              <span className="jkind">{l.label}</span>
              {l.detail !== '' && <span className="jdetail">{l.detail}</span>}
            </span>
            <span className="act meta">journal</span>
          </div>
        ))}
      </Block>
    );
  }
  return (
    <Block title="Dans le journal" info={info}>
      <span className="meta">{journal.kind === 'aucun' ? 'aucun moment du journal dans la fenêtre de ce sprint' : NOT_PUBLISHED}</span>
    </Block>
  );
}

/** « Rétro » : la capture que la méthode dit avoir relu ce sprint, la rétro d'avant, et la demande d'une rétro. */
function RetroBlock({ sprint, project, state, onOpenRetro }: { sprint: SprintSummary; project: BoardProject; state: ContractState<RetroCaptures>; onOpenRetro?: (focus: RetroFocus) => void }): JSX.Element {
  const info = 'La rétro de ce sprint, d’après le lien que la méthode publie (ezk board show --json, champ retro). Une capture d’avant le champ sprints: ne nomme pas ses sprints : un vieux sprint peut avoir été relu sans que la méthode le sache. « Lancer une rétro » dépose une demande : mission control ne joue pas la rétro, une session la jouera.';
  const pending = usePendingRetroSprints(project.name);
  const [requested, setRequested] = useState(false);
  const [asking, setAsking] = useState(false);
  if (state.kind !== 'ok') {
    const why = state.kind === 'loading' ? 'rétros en cours de lecture' : `${NOT_PUBLISHED} : ${state.reason}`;
    return (
      <Block flush title="Rétro" info={info}>
        <Line label="État">{why}</Line>
        <Line label="Précédente">{state.kind === 'loading' ? why : NOT_PUBLISHED}</Line>
      </Block>
    );
  }
  const { faite, published, precedente } = retroOf(sprint, state.contract.captures);
  // Le titre tient sur deux lignes au plus ; le titre entier est au survol.
  const link = (c: NonNullable<typeof faite>): JSX.Element => {
    const title = (
      <span className="clamp2" title={c.theme}>
        {c.theme}
      </span>
    );
    return onOpenRetro ? (
      <button type="button" className="doclink linkbtn" onClick={() => onOpenRetro({ file: c.file, title: c.theme })}>
        {title}
      </button>
    ) : (
      title
    );
  };
  const waiting = requested || pending.includes(sprint.slug);
  const sprints = project.lastSprints ?? [];
  const askable = sprint.retro === null && !waiting;
  let etat: React.ReactNode;
  if (faite) {
    etat = (
      <>
        <span className="chip ok">faite</span> {link(faite)}
      </>
    );
  } else if (typeof sprint.retro === 'string') {
    etat = (
      <>
        <span className="chip ok">faite</span> {sprint.retro}
      </>
    );
  } else if (!published) {
    etat = `${NOT_PUBLISHED} : la méthode ne publie pas quelle rétro a relu ce sprint`;
  } else if (waiting) {
    etat = <span className="chip warn retro-etat">rétro demandée, en attente d’une session</span>;
  } else {
    etat = (
      <span className="chip warn retro-etat" title="Aucune capture de rétro ne cite ce sprint">
        pas encore de rétro
      </span>
    );
  }
  return (
    <Block flush title="Rétro" info={info}>
      <Line
        label="État"
        act={
          askable ? (
            <button type="button" className="btn ghost sm" onClick={() => setAsking(true)}>
              Lancer une rétro
            </button>
          ) : undefined
        }
      >
        {etat}
      </Line>
      <Line label="Précédente">{precedente ? link(precedente) : 'aucune rétro avant ce sprint'}</Line>
      {asking && (
        <RetroRequestDialog
          projectName={project.name}
          choices={sprintChoices(sprints, state.contract.captures, new Set(pending), sprintTitle)}
          initial={[sprint.slug]}
          onClose={() => setAsking(false)}
          onRequested={() => setRequested(true)}
          onOpenRetro={onOpenRetro ? (file, title) => onOpenRetro({ file, title }) : undefined}
        />
      )}
    </Block>
  );
}
