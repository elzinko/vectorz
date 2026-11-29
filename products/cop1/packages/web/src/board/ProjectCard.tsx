/**
 * La carte de projet de la maquette (fiche 20261126170000102), partagée par « Projets » (une par
 * projet) et « Vue d'ensemble » (celle du projet courant) : en-tête, compteurs « depuis le début »,
 * trois tuiles, trois vignettes. Mission control n'invente rien (ADR-086) : une donnée que la méthode
 * ne publie pas se dit « non publié » ou « — », jamais « 0 ».
 */
import type { BoardProject, Objectif } from './types.js';
import { openable } from './clickable.js';
import { sprintTitle } from './SprintsView.js';
import { fmtDuree } from './helpers.js';
import { InfoButton, latestTaggedVersion } from './Chrome.js';
import { type RetroCaptures, RETROS_READING, newestFirst } from './retroCaptures.js';
import { useDaemonContract } from './useDaemonContract.js';
import { NOW_READING, type NowContract } from './nowAlerts.js';

const NOT_PUBLISHED = 'non publié';
const RETRO_LABEL = 'Dernière rétro';
const UNKNOWN = '—';

const SOURCE_INFO =
  'Chiffres publiés par la méthode : fiches, objectifs, comptes rendus de sprint. ' +
  'Une donnée qu’elle ne publie pas s’affiche « non publié » ou « — ».';

const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** Le plan est reçu (ou sans état) : sinon aucun compte n'est connu. */
const planKnown = (p: BoardProject): boolean => !p.plan || p.plan.state === 'ok';

/** Le dernier objectif dont toutes les fiches sont livrées. */
function lastReachedObjectif(objectifs: Objectif[]): Objectif | undefined {
  return objectifs.filter((o) => o.total > 0 && o.shipped === o.total).at(-1);
}

type Tone = 'ok' | 'warn' | 'idea' | 'done';

/** Ce qu'un clic sur une tuile ouvre : la page de son objet. */
export type TileTarget =
  | { kind: 'objectif'; slug: string }
  | { kind: 'sprint'; slug: string }
  | { kind: 'retro'; file: string; title: string }
  /** Un compteur ouvre sa page : les fiches, ou les versions. */
  | { kind: 'page'; view: 'fiches' | 'versions' | 'sprints' | 'retros' | 'process' };

interface Vignette {
  label: string;
  hint?: string;
  title: string;
  meta: string;
  chip?: { text: string; tone: Tone };
  /** La page de l'objet de la tuile ; absent : la tuile n'est pas cliquable. */
  target?: TileTarget;
}

const FICHES_PAGE: TileTarget = { kind: 'page', view: 'fiches' };
const PROCESS_PAGE: TileTarget = { kind: 'page', view: 'process' };
const NOT_PUBLISHED_CHIP = { text: NOT_PUBLISHED, tone: 'idea' } as const;

function objectifVignette(p: BoardProject): Vignette {
  const label = 'Dernier objectif';
  const hint = 'Le dernier objectif dont toutes les fiches sont livrées';
  if (!p.objectifs) return { label, hint, title: 'Objectifs non publiés', meta: 'plan non lu', chip: NOT_PUBLISHED_CHIP };
  const o = lastReachedObjectif(p.objectifs);
  if (!o) return { label, hint, title: 'Aucun objectif atteint', meta: plural(p.objectifs.length, 'objectif', 'objectifs') };
  return {
    label,
    hint,
    title: o.nom ? `${o.slug} — ${o.nom}` : o.slug,
    meta: plural(o.total, 'fiche', 'fiches'),
    chip: { text: 'atteint', tone: 'done' },
    target: { kind: 'objectif', slug: o.slug },
  };
}

function sprintVignette(p: BoardProject): Vignette {
  const label = 'Dernier sprint';
  const last = p.lastSprints?.[0];
  if (!last) return { label, title: 'Aucun compte rendu publié', meta: 'pas de comptes rendus', chip: NOT_PUBLISHED_CHIP };
  const blocages = last.blocages;
  return {
    label,
    title: sprintTitle(last),
    target: { kind: 'sprint', slug: last.slug },
    meta: `${last.jour} · ${fmtDuree(last.dureeMs)} · ${plural(last.livrees.length, 'fiche', 'fiches')}`,
    chip:
      blocages === null
        ? undefined
        : blocages === 0
          ? { text: 'ok', tone: 'ok' }
          : { text: plural(blocages, 'blocage', 'blocages'), tone: 'warn' },
  };
}

/** Les captures sont lues : le thème de la plus récente, sa date, ses propositions, et les décisions que le PO doit encore prendre. */
function retroFromCapture(captures: RetroCaptures): Vignette | undefined {
  const last = newestFirst(captures.captures)[0];
  if (!last) return undefined;
  const waiting = last.actions.filter((a) => a.status === '⏳').length;
  return {
    label: RETRO_LABEL,
    title: last.theme,
    meta: `${last.date} · ${last.actions.length === 0 ? 'propositions non publiées' : plural(last.actions.length, 'proposition', 'propositions')}`,
    chip: waiting > 0 ? { text: plural(waiting, 'décision PO', 'décisions PO'), tone: 'warn' } : undefined,
    target: { kind: 'retro', file: last.file, title: last.theme },
  };
}

function retroVignette(p: BoardProject, captures: RetroCaptures | undefined): Vignette {
  const label = RETRO_LABEL;
  const fromCapture = captures && retroFromCapture(captures);
  if (fromCapture) return fromCapture;
  const n = p.metrics.retros;
  if (n === UNKNOWN) return { label, title: 'Rétros non publiées', meta: 'compteur non publié', chip: NOT_PUBLISHED_CHIP };
  return { label, title: plural(n, 'rétro', 'rétros'), meta: 'dates non publiées', chip: NOT_PUBLISHED_CHIP };
}

function Tile({
  value,
  label,
  hint,
  target,
  onOpen,
}: {
  value: string | number;
  label: string;
  hint?: string;
  target: TileTarget;
  onOpen?: (t: TileTarget) => void;
}): JSX.Element {
  return (
    <div className="mcell" title={hint} {...(onOpen ? openable(() => onOpen(target)) : {})}>
      <div className="mv">{value}</div>
      <div className="mk">{label}</div>
    </div>
  );
}

function VignetteBlock({ v, onOpen }: { v: Vignette; onOpen?: (t: TileTarget) => void }): JSX.Element {
  return (
    <div className="t3" role="group" aria-label={v.label} {...(v.target && onOpen ? openable(() => v.target && onOpen(v.target)) : {})}>
      <span className="lab" title={v.hint}>
        {v.label}
      </span>
      {v.target && onOpen ? (
        <button type="button" className="doclink linkbtn ttl" title={v.title} onClick={() => v.target && onOpen(v.target)}>
          {v.title}
        </button>
      ) : (
        <span className="ttl" title={v.title}>
          {v.title}
        </span>
      )}
      <span className="mt">
        <span>{v.meta}</span>
        {v.chip && <span className={`chip ${v.chip.tone}`}>{v.chip.text}</span>}
      </span>
    </div>
  );
}

interface ProjectCardProps {
  project: BoardProject;
  /** Absent : le nom n'est pas un bouton (la page est déjà celle du projet). */
  onOpen?: () => void;
  /** Ouvre la page de l'objet d'une tuile (n'importe où sur la tuile). Absent : les tuiles ne sont pas cliquables. */
  onOpenTile?: (target: TileTarget) => void;
}

/** Aucun compte rendu ni capture publiés : « — », jamais un « 0 » qui passerait pour une mesure. */
function noneAsUnknown(n: string | number): string | number {
  return n === 0 ? UNKNOWN : n;
}

/** Les trois comptes « depuis le début » d'un projet (livrées, sprints, rétros) : un nombre publié, ou « — ». */
export function sinceCounts(project: BoardProject): [string | number, string | number, string | number] {
  const m = project.metrics;
  return [planKnown(project) ? m.done : UNKNOWN, noneAsUnknown(m.sprints), noneAsUnknown(m.retros)];
}

/** Le nombre d'alertes publiées pour le projet ; sans alerte (ou sans lecture), rien : jamais un « 0 ». Un clic ouvre sa vue d'ensemble. */
function AlertsPill({ name, onOpen }: { name: string; onOpen: () => void }): JSX.Element | null {
  const state = useDaemonContract<NowContract>(name, NOW_READING);
  const n = state.kind === 'ok' ? state.contract.alertes.length : 0;
  if (n === 0) return null;
  return (
    <button type="button" className="ppill" title={`${plural(n, 'alerte publiée', 'alertes publiées')} pour ${name}`} onClick={onOpen}>
      {n}
    </button>
  );
}

export function ProjectCard({ project, onOpen, onOpenTile }: ProjectCardProps): JSX.Element {
  const retros = useDaemonContract<RetroCaptures>(project.name, RETROS_READING);
  const known = planKnown(project);
  const counts = sinceCounts(project);
  const coupe = project.versionsPage?.prochaineCoupe;
  const blocked = project.fiches ? Object.values(project.fiches).filter((f) => f.blocked).length : undefined;
  const sinceLabel = coupe?.derniereEtiquette ? `livrées depuis ${coupe.derniereEtiquette}` : 'livrées depuis la dernière version';
  const since: Array<[string | number, string, TileTarget]> = [
    [counts[0], 'livrées', FICHES_PAGE],
    [counts[1], 'sprints', { kind: 'page', view: 'sprints' }],
    [counts[2], 'rétros', { kind: 'page', view: 'retros' }],
  ];
  const VERSIONS_PAGE: TileTarget = { kind: 'page', view: 'versions' };

  return (
    <section className="card pcard" aria-label={`Projet ${project.name}`}>
      <h3>
        {onOpen ? (
          <button type="button" className="pname-btn" onClick={onOpen}>
            {project.name}
          </button>
        ) : (
          <span className="pname-btn">{project.name}</span>
        )}
        {onOpen && <AlertsPill name={project.name} onOpen={onOpen} />}
        <InfoButton text={SOURCE_INFO} />
      </h3>
      <div className="psub">
        {onOpenTile ? (
          <button type="button" className="chip ver" title="Dernière version étiquetée" onClick={() => onOpenTile(VERSIONS_PAGE)}>
            {latestTaggedVersion(project)}
          </button>
        ) : (
          <span className="chip ver" title="Dernière version étiquetée">
            {latestTaggedVersion(project)}
          </span>
        )}
        <span className="since" aria-label="Depuis le début">
          <span className="sl">Depuis le début</span>
          {since.map(([value, label, target]) => (
            <span key={label}>
              {onOpenTile ? (
                <button type="button" className="since-link" onClick={() => onOpenTile(target)}>
                  <b>{value}</b> {label}
                </button>
              ) : (
                <>
                  <b>{value}</b> {label}
                </>
              )}
            </span>
          ))}
        </span>
      </div>
      <div className="pbody">
        <div className="mgrid tiles3">
          <Tile value={known ? project.funnel.ready : UNKNOWN} label="fiches prêtes" target={PROCESS_PAGE} onOpen={onOpenTile} />
          <Tile value={known && blocked !== undefined ? blocked : UNKNOWN} label="bloquées" target={PROCESS_PAGE} onOpen={onOpenTile} />
          <Tile
            value={known ? (coupe?.nombre ?? UNKNOWN) : UNKNOWN}
            label={sinceLabel}
            hint="Fiches livrées pas encore étiquetées"
            target={VERSIONS_PAGE}
            onOpen={onOpenTile}
          />
        </div>
        <div className="grid3">
          {[objectifVignette(project), sprintVignette(project), retroVignette(project, retros.kind === 'ok' ? retros.contract : undefined)].map((v) => (
            <VignetteBlock key={v.label} v={v} onOpen={onOpenTile} />
          ))}
        </div>
      </div>
    </section>
  );
}
