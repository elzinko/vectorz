/**
 * Board unifié cop1 — pages Sessions et Une session (fiches 20261124111116042 et 20261128094701695).
 *
 * Une session est une séance de travail dans Claude Code, sur une branche. La page montre les
 * sessions en cours, lues dans le journal de supervision, puis les sessions closes, lues dans leurs
 * récits publiés par la méthode. Un lancement ou un sprint se range sous sa session par la branche quand
 * le journal la porte, sinon par la période (voir `sessionsModel.ts`) ; ce qui n'est pas publié s'écrit
 * « non publié », jamais 0.
 */
import { useState } from 'react';
import { openable } from './clickable.js';
import { FileCard, type OpenFile, useFile } from './FileView.js';
import { FicheLine, Unavailable, planUnavailable } from './PlanBits.js';
import { InfoButton, PageHead } from './Chrome.js';
import { fmtDuree } from './helpers.js';
import { momentPhrase } from './momentPhrase.js';
import type { FichesScope } from './FichesView.js';
import { type Launch, attach, branchGroup, branchOfLabel, citedInFiches, recitExcerpt, sprintRange, stageCounts } from './sessionsModel.js';
import { SprintTitle, andOthers, heure, sprintTitle } from './SprintsView.js';
import type { BoardChantier, BoardProject, PilotageSession, SessionState, SprintSummary } from './types.js';

const NOT_PUBLISHED = 'non publié';
const DAY_MS = 86_400_000;
/** Ce que la page dit du rangement, avec le nombre réel de sprints publiés. */
const attachNote = (published: number): string =>
  `Rangés par la branche quand le journal la porte, sinon par la période. Seuls les ${published} derniers sprints sont publiés : une session plus ancienne n’en montre aucun.`;

const STATE_WORDS: Record<SessionState, string> = {
  live: 'en cours',
  gate: 'à un point d’arrêt',
  done: 'terminé',
  dead: 'interrompu',
};

/** Une fin de sprint dans le journal. */
const isSprintEnd = (e: { title: string }): boolean => /^Jalon sprint-.+-checkpoint$/.test(e.title);

const dayMs = (day: string): number => Date.parse(`${day}T00:00:00Z`);

/** Un instant ISO en « 2026-11-03 10:53 », comme l'en-tête d'un sprint écrit le jour et l'heure. */
const dayAndHour = (iso: string | undefined | null): string => (iso ? `${iso.slice(0, 10)} ${heure(iso)}` : NOT_PUBLISHED);

/** Ce que la méthode a publié : au-delà, un nombre n'est pas « 0 », il est inconnu. */
export interface Coverage {
  /** Le plus ancien lancement du journal, en ms ; `null` si le journal est vide. */
  launchFrom: number | null;
  /** Le plus ancien sprint publié, en ms ; `null` si aucun. */
  sprintFrom: number | null;
}

export function coverage(chantiers: BoardChantier[], sprints: SprintSummary[]): Coverage {
  const starts = chantiers.flatMap((c) => c.sessions.map((s) => Date.parse(s.startedAt ?? ''))).filter((t) => !Number.isNaN(t));
  const days = sprints.map((sp) => dayMs(sp.jour)).filter((t) => !Number.isNaN(t));
  return {
    launchFrom: starts.length ? Math.min(...starts) : null,
    sprintFrom: days.length ? Math.min(...days) : null,
  };
}

/** Le nombre d'une session close, ou `null` quand sa période commence avant ce que la méthode publie. */
function counted(n: number, sessionDate: string, from: number | null, noun: string): string | null {
  const covered = from !== null && dayMs(sessionDate) + DAY_MS > from;
  if (!covered && n === 0) return null;
  return `${n} ${noun}${n > 1 ? 's' : ''}`;
}

type Period = 'all' | '7';
const PAGE = 20;
/** Les tuiles montrées d'entrée dans une carte de la page d'une session ; la suite se montre à la demande. */
const TILES = 6;
/** Les titres de fiches qu'une carte de sprint montre ; les suivantes se résument en « et N autres ». */
const TILE_FICHES = 2;
const PERIODS: { id: Period; label: string }[] = [
  { id: '7', label: '7 jours' },
  { id: 'all', label: 'tout' },
];

export interface SessionsViewProps {
  project: BoardProject;
  onOpenFiche: (id: string) => void;
  /** Ouvre la page d'un sprint. */
  onOpenSprint: (slug: string) => void;
  /** Ouvre le détail d'un lancement. */
  onViewRun: (runId: string) => void;
  /** Ouvre la page d'un fichier Markdown (le récit). Absent : le chemin s'écrit sans bouton. */
  onOpenFile?: OpenFile;
  /** Ouvre la page Fiches sur les fiches que la session cite. Absent : le compte s'écrit sans lien. */
  onSeeFiches?: (scope: FichesScope) => void;
  /** La session close à rouvrir d'entrée, au retour du détail d'un lancement. */
  initialOpen?: number | null;
  /** Dit quelle session close est ouverte, pour la retrouver au retour. */
  onOpenChange?: (index: number | null) => void;
  now?: Date;
}

export function SessionsView(props: SessionsViewProps): JSX.Element {
  const { project, now = new Date(), initialOpen = null, onOpenChange } = props;
  const [open, setOpenState] = useState<number | null>(initialOpen);
  const setOpen = (i: number | null): void => {
    setOpenState(i);
    onOpenChange?.(i);
  };
  const [period, setPeriod] = useState<Period>('all');
  const [group, setGroup] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const closed = project.pilotage?.sessions;
  const reason =
    planUnavailable(project) ??
    (closed ? null : 'la méthode installée ne publie pas les récits de session (mettre ezk à jour)');
  if (reason !== null || !closed) {
    return (
      <>
        <PageHead title="Sessions" />
        <Unavailable what="sessions" reason={reason ?? ''} />
      </>
    );
  }
  const chantiers = project.chantiers ?? [];
  const sprints = project.lastSprints ?? [];
  const cover = coverage(chantiers, sprints);
  if (open !== null && closed[open]) {
    return (
      <SessionPage
        {...props}
        session={closed[open]}
        attached={attach(closed, open, chantiers, sprints)}
        cover={cover}
      />
    );
  }
  const published = new Set(closed.flatMap((s) => (s.branche ? [s.branche] : [])));
  const current = chantiers.flatMap((chantier) =>
    chantier.sessions.filter((s) => s.state === 'live' || s.state === 'gate').map((session) => ({ chantier, session })),
  );
  const groups = [...new Set([...published].map(branchGroup))];
  const needle = query.trim().toLowerCase();
  const matching = closed
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => period === 'all' || now.getTime() - dayMs(s.date) <= Number(period) * DAY_MS)
    .filter(({ s }) => group === '' || (s.branche ? branchGroup(s.branche) === group : false))
    .filter(({ s }) => needle === '' || s.title.toLowerCase().includes(needle));
  const shown = matching.slice(0, limit);
  return (
    <>
      <PageHead title="Sessions" info="La session en cours, puis les sessions closes." />
      <section className="card">
        <h3>
          <span>
            En cours <span className="sess-count">{current.length}</span>
          </span>
        </h3>
        {current.length === 0 ? (
          <div className="row">
            <span className="meta">aucune session en cours dans le journal</span>
          </div>
        ) : (
          current.map(({ chantier, session }) => {
            const ends = session.events.filter(isSprintEnd);
            const last = ends[0];
            const branch = branchOfLabel(session.label, published);
            return (
              <div key={`${chantier.key}/${session.id}`} className="row" {...openable(() => props.onViewRun(chantier.key), `le lancement ${session.label}`)}>
                <span className="ttl">
                  <span className={`chip ${session.state === 'live' ? 'ok' : 'warn'}`}>{STATE_WORDS[session.state]}</span> {session.label}
                </span>
                <span className="meta">
                  {chantier.name} · depuis {dayAndHour(session.startedAt)}
                  {branch ? ` · ${branch}` : ''} · {ends.length} fins de sprint
                  {last ? ` · dernier terminé : ${momentPhrase(last)}, ${last.when}` : ''}
                  {session.events[0] ? ` · dernier moment : ${momentPhrase(session.events[0])}, ${session.events[0].when}` : ''}
                </span>
              </div>
            );
          })
        )}
      </section>
      <section className="card">
        <h3>
          <span>
            Closes <span className="sess-count">{closed.length}</span>
          </span>
          <InfoButton text={`Non publié par la méthode : la branche d’une session et ce qui précède ses lancements ou ses sprints publiés, omis de la ligne. ${attachNote(sprints.length)}`} />
        </h3>
        <div className="sprint-body">
          <div className="sprint-filters">
            <span className="sprint-fl">Période :</span>
            <span className="sprint-group" role="group" aria-label="Période">
              {PERIODS.map((p) => (
                <button key={p.id} type="button" className={period === p.id ? 'tgl on' : 'tgl'} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
                  {p.label}
                </button>
              ))}
            </span>
            {groups.length > 0 && (
              <>
                <span className="sprint-dot" aria-hidden="true">·</span>
                <span className="sprint-fl">Branche :</span>
                <span className="sprint-group" role="group" aria-label="Branche">
                  {['', ...groups].map((g) => (
                    <button key={g} type="button" className={group === g ? 'tgl on' : 'tgl'} aria-pressed={group === g} onClick={() => setGroup(g)}>
                      {g === '' ? 'toutes' : g}
                    </button>
                  ))}
                </span>
              </>
            )}
            <span className="meta sess-status" role="status">
              {shown.length} sur {closed.length} sessions
            </span>
            <input
              type="search"
              className="sprint-search"
              aria-label="Rechercher une session"
              placeholder="Rechercher…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <ul className="sess-list">
          {shown.map(({ s, i }) => {
            const a = attach(closed, i, chantiers, sprints);
            const facts = [
              s.debut && s.fin && s.debut.slice(0, 10) !== s.fin.slice(0, 10) ? `${s.debut.slice(0, 10)} → ${s.fin.slice(0, 10)}` : s.date,
              s.branche,
              counted(a.launches.length, s.date, cover.launchFrom, 'lancement'),
              counted(a.sprints.length, s.date, cover.sprintFrom, 'sprint'),
            ].filter((f): f is string => Boolean(f));
            return (
              <li key={s.file} className="sess-row" {...openable(() => setOpen(i), s.title)}>
                <span className="chip idea">close</span>
                <span className="sess-main">
                  <span className="sess-link">{s.title}</span>
                  <span className="meta">{facts.join(' · ')}</span>
                </span>
                <span className="chip ok">close</span>
              </li>
            );
          })}
        </ul>
        <div className="sessions-foot">
          <span />
          {matching.length > shown.length ? (
            <button type="button" className="btn ghost sm more-btn" onClick={() => setLimit(limit + PAGE)}>
              Afficher plus
            </button>
          ) : (
            <span />
          )}
          <span className="meta">
            {current.length} en cours · {closed.length} closes
          </span>
        </div>
      </section>
    </>
  );
}

/** « 3 fins de sprint », « 1 question posée » : le compte et son nom accordé. */
const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** Les faits d'un lancement du journal : sa période, ses fins de sprint et ses questions posées. */
function launchFacts({ session }: Launch): string {
  const ends = session.events.filter(isSprintEnd).length;
  const questions = session.events.filter((e) => e.kind === 'gate' && !isSprintEnd(e) && e.title !== 'Reprise après le jalon').length;
  return [
    `${dayAndHour(session.startedAt)} → ${heure(session.lastAt ?? null)}`,
    plural(ends, 'fin de sprint', 'fins de sprint'),
    plural(questions, 'question posée', 'questions posées'),
  ].join(' · ');
}

/** Le récit de la session : le fichier lu par la lecture gardée et rendu en sections ; sinon « non publié », avec sa raison. */
function Recit({ project, file, onOpenFile }: { project: BoardProject; file: string; onOpenFile?: OpenFile }): JSX.Element {
  const read = useFile(project.name, file, 'projet');
  // Le texte montré est le début du récit, sans son en-tête de rangement, coupé entre deux sections.
  const excerpt = read.kind === 'ok' ? recitExcerpt(read.text) : null;
  const state = read.kind === 'ok' && excerpt ? { ...read, text: excerpt.text } : read;
  return (
    <section className="card sess-recit" aria-label="Le récit">
      <h3>
        <span>Le récit</span>
        <span className="meta">rendu en sections, pas en Markdown brut</span>
      </h3>
      {state.kind === 'refused' ? (
        <div className="row">
          <span className="meta">
            {NOT_PUBLISHED} : {state.message}
          </span>
        </div>
      ) : (
        <FileCard state={state} />
      )}
      {excerpt?.cut && <span className="meta sess-recit-more">La suite est dans le récit complet.</span>}
      <div className="sess-recit-foot">
        {onOpenFile && (
          <button type="button" className="btn ghost sm" onClick={() => onOpenFile(file)}>
            Ouvrir le récit complet
          </button>
        )}
        <code>{file}</code>
      </div>
    </section>
  );
}

/**
 * « N fiches citées » : le compte est celui que la page Fiches montre à l'ouverture (titre publié, parkées
 * masquées), lu par la même fonction que sa liste. Les fiches qu'elle ne montre pas sont dites à côté.
 */
function CitedFiches({ project, session, onSeeFiches }: { project: BoardProject; session: PilotageSession; onSeeFiches?: (scope: FichesScope) => void }): JSX.Element {
  const { shown, parked, noTitle } = citedInFiches(project, session.fiches);
  const total = new Set(session.fiches).size;
  const noun = (n: number): string => `fiche${n > 1 ? 's' : ''} citée${n > 1 ? 's' : ''}`;
  const hidden = [parked > 0 ? `${parked} parkée${parked > 1 ? 's' : ''}, masquée${parked > 1 ? 's' : ''} dans la liste des Fiches` : null, noTitle > 0 ? `${noTitle} sans titre publié` : null].filter(Boolean).join(', ');
  if (total === 0) return <span>0 fiche citée</span>;
  if (shown === 0) return <span>{`${total} ${noun(total)}, aucune montrée par Fiches (${hidden})`}</span>;
  const aside = hidden === '' ? '' : ` (sur ${total} : ${hidden})`;
  if (!onSeeFiches) return <span>{`${shown} ${noun(shown)}${aside}`}</span>;
  return (
    <>
      <button type="button" className="doclink linkbtn" onClick={() => onSeeFiches({ label: `citées par ${session.title}`, ids: session.fiches })}>
        {`${shown} ${noun(shown)}`}
      </button>
      {aside}
    </>
  );
}

function SessionPage({
  session: s,
  attached,
  cover,
  project,
  onOpenFiche,
  onOpenSprint,
  onViewRun,
  onOpenFile,
  onSeeFiches,
}: SessionsViewProps & {
  session: PilotageSession;
  attached: { launches: Launch[]; sprints: SprintSummary[] };
  cover: Coverage;
}): JSX.Element {
  const fil = attached.launches.flatMap(({ session }) => [...session.events].reverse().map((e) => ({ e, label: session.label })));
  const filCount = counted(fil.length, s.date, cover.launchFrom, 'moment');
  // Les plus récents d'abord.
  const sprintsRecent = [...attached.sprints].sort((a, b) => b.jour.localeCompare(a.jour));
  const duree = s.dureeMs === null || s.dureeMs === undefined ? null : fmtDuree(s.dureeMs);
  const [sprintLimit, setSprintLimit] = useState(TILES);
  const [ficheLimit, setFicheLimit] = useState(TILES);
  // Les fiches dont le titre est publié d'abord, les autres à la fin : le compte et les tuiles se lisent sur cette liste.
  const cited = [...s.fiches.filter((id) => project.fiches?.[id]), ...s.fiches.filter((id) => !project.fiches?.[id])];
  const citedShown = cited.slice(0, ficheLimit);
  const citedCounts = stageCounts(cited.map((id) => project.fiches?.[id]?.status ?? null));
  const facts: React.ReactNode[] = [
    s.debut ? `ouverte le ${dayAndHour(s.debut)}` : null,
    s.fin ? `close le ${dayAndHour(s.fin)}` : `close le ${s.date}`,
    `durée : ${duree ?? 'non publiée'}`,
    `branche : ${s.branche ?? 'non publiée'}`,
    <CitedFiches key="fiches" project={project} session={s} onSeeFiches={onSeeFiches} />,
    `PR : ${s.prs.length > 0 ? s.prs.map((n) => `#${n}`).join(' ') : 'aucune (flux local)'}`,
  ].filter((f) => f !== null);
  const launchCount = counted(attached.launches.length, s.date, cover.launchFrom, 'lancement');
  const sprintCount = counted(attached.sprints.length, s.date, cover.sprintFrom, 'sprint');
  // La plage se lit sur les sprints RANGÉS dans la carte, pas sur les numéros déclarés : un numéro que la
  // méthode ne publie pas comme sprint n'élargit pas le titre au-delà des tuiles.
  const range = s.sprints && s.sprints.length > 0 ? sprintRange(attached.sprints.flatMap((sp) => (sp.numero === undefined ? [] : [sp.numero]))) : null;
  return (
    <>
      <PageHead title={s.title} />
      <div className="sess-summary" data-testid="session-summary">
        <span className="chip ok">close</span>
        <span className="meta">
          {facts.map((f, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: les faits ont un ordre fixe
            <span key={i}>
              {i > 0 && ' · '}
              {f}
            </span>
          ))}
        </span>
      </div>
      <div className="sess-what">
        <InfoButton text="Une session est un ouvrier : une branche et son dossier de travail. Elle enchaîne des lancements de la méthode et laisse un récit à sa clôture." />
        <span className="meta">ce qu’est une session</span>
      </div>
      <section className="card">
        <h3>
          <span>Lancements — {launchCount ?? NOT_PUBLISHED}</span>
          <InfoButton text={attachNote(project.lastSprints?.length ?? 0)} />
        </h3>
        {attached.launches.length === 0 ? (
          <div className="row">
            <span className="meta">{launchCount === null ? 'non publié pour cette période' : 'aucun lancement du journal dans sa période'}</span>
          </div>
        ) : (
          attached.launches.map((launch) => {
            const { chantier, session } = launch;
            return (
              <div key={`${chantier.key}/${session.id}`} className="row" {...openable(() => onViewRun(chantier.key), `le lancement ${chantier.name}`)}>
                <span className="ttl">{chantier.name}</span>
                <span className="meta">
                  {session.label} · {launchFacts(launch)}
                </span>
                <span className="r">
                  <span className={`chip ${session.state === 'done' ? 'ok' : 'warn'}`}>{STATE_WORDS[session.state]}</span>
                </span>
              </div>
            );
          })
        )}
      </section>
      <section className="card">
        <h3>Le fil — {filCount ?? NOT_PUBLISHED}</h3>
        {fil.length === 0 ? (
          <div className="row">
            <span className="meta">{filCount === null ? 'non publié pour cette période' : 'aucun moment du journal dans sa période'}</span>
          </div>
        ) : (
          fil.map(({ e, label }, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: le fil n'a pas d'identifiant stable, son ordre est fixe
            <div key={i} className="row">
              <span className="meta">{e.at ? dayAndHour(e.at) : e.when}</span>
              <span>{momentPhrase(e)}</span>
              <span className="meta">{label}</span>
            </div>
          ))
        )}
      </section>
      <section className="card">
        <h3>
          <span>Sprints — {sprintCount ?? NOT_PUBLISHED}</span>
          <span className="meta">
            {range ?? null}
            {range && sprintsRecent.length > 0 ? ' · ' : ''}
            {sprintsRecent.length > 0 ? `${Math.min(sprintLimit, sprintsRecent.length)} montrés, les plus récents` : ''}
          </span>
        </h3>
        {sprintsRecent.length === 0 ? (
          <div className="row">
            <span className="meta">{sprintCount === null ? 'non publié pour cette période' : 'aucun sprint publié dans sa période'}</span>
          </div>
        ) : (
          <div className="sess-tiles">
            {sprintsRecent.slice(0, sprintLimit).map((sp) => (
              <div key={sp.slug} className="sess-tile" {...openable(() => onOpenSprint(sp.slug), sprintTitle(sp))}>
                <span className="sess-tile-title">
                  <SprintTitle s={sp} withoutFiches />
                </span>
                {sp.livrees.slice(0, TILE_FICHES).map((l) => (
                  <span key={l.id} className="sess-tile-fiche">
                    {l.title}
                  </span>
                ))}
                {sp.livrees.length > TILE_FICHES && <span className="meta">{andOthers(sp.livrees.length - TILE_FICHES).trim()}</span>}
                <span className="meta">
                  {sp.jour} · {plural(sp.livrees.length, 'fiche', 'fiches')}
                </span>
              </div>
            ))}
          </div>
        )}
        {sprintsRecent.length > sprintLimit && (
          <div className="sess-more">
            <button type="button" className="btn ghost sm more-btn" onClick={() => setSprintLimit(sprintLimit + TILES)}>
              Afficher plus
            </button>
          </div>
        )}
      </section>
      <div className="sess-two">
        <Recit project={project} file={s.file} onOpenFile={onOpenFile} />
        <section className="card sprint-block" id="sess-fiches">
          <h3>
            <span>
              Les fiches citées — {cited.length}
              {citedCounts !== '' ? ` : ${citedCounts}` : ''}
            </span>
            {cited.length > 0 && <span className="meta">{citedShown.length} montrées</span>}
          </h3>
          <div className="sprint-bd">
            {citedShown.map((id) => (
              <FicheLine key={id} id={id} project={project} onOpenFiche={onOpenFiche} tile />
            ))}
            {cited.length > ficheLimit && (
              <div className="sess-more">
                <button type="button" className="btn ghost sm more-btn" onClick={() => setFicheLimit(ficheLimit + TILES)}>
                  Afficher plus
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
