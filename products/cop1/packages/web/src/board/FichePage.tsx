/**
 * La page « Une fiche » et la page « Une revue adverse » (fiche 20261128093846696).
 *
 * La page LIT ce que la méthode publie pour la fiche (ADR-086) : une donnée absente dit « non publié »,
 * jamais une valeur inventée. Le pouce de revue passe par `onVerdict` (la commande `ezk review verdict`,
 * lancée par le daemon) ; la page n'écrit rien elle-même. « Ouvrir le fichier » ouvre le lecteur de
 * fichiers, il ne lance aucune commande.
 */
import { type ReactNode, useState } from 'react';
import { BlockedChip } from './Blocked.js';
import { PageHead } from './Chrome.js';
import { gestesOf } from './ficheGestes.js';
import { FileCard, useFile, type OpenFile } from './FileView.js';
import { STATUS_LABEL } from './activity.js';
import { NON_PUBLIE } from './annuaireModel.js';
import { inlineMarkdown, markdownBlocks } from './inlineMarkdown.js';
import { Card, NonPublie, NonPublieParce } from './ObjetView.js';
import { avecCorps, corpsAChercher, isFicheCorps } from './onDemandModel.js';
import { sprintTitle } from './SprintsView.js';
import type { BoardProject, FicheDetail, RevueData, SprintSummary } from './types.js';
import { type OnDemandState, ficheUrl, useOnDemand } from './useOnDemand.js';

export type Pouce = 'up' | 'down' | 'none';

const POUCE_LABEL: Record<'up' | 'down', string> = { up: '👍', down: '👎' };

/** Le sprint qui a livré la fiche, d'après les sprints que la méthode publie ; `undefined` si aucun ne la cite. */
export function sprintLivrant(project: BoardProject, ficheId: string): SprintSummary | undefined {
  return project.lastSprints?.find((s) => s.livrees.some((l) => l.id === ficheId));
}

/** Ce que l'écran dit d'une étape sans geste à montrer (une idée en a toujours un). */
const SANS_GESTE: Record<Exclude<FicheDetail['status'], 'idea'>, string> = {
  done: 'Fiche livrée : aucun geste.',
  ready: 'Fiche prête.',
  wip: 'Fiche en cours : son sprint la mène, aucun geste ici.',
  parked: 'Fiche parkée : hors plan, aucun geste ici.',
};

/**
 * Les gestes de la méthode selon l'étape de la fiche : une phrase, sans bouton (lecture seule). La liste est
 * celle du menu « ⋯ » de la vue Fiches (`gestesOf`) : un geste que la méthode refuserait n'y figure pas.
 */
function gestes(fiche: FicheDetail): JSX.Element {
  const cmd = (c: string): JSX.Element => <code className="cmd">{c}</code>;
  const offerts = gestesOf(fiche);
  return (
    <>
      {offerts.length === 0 && fiche.status !== 'idea' && SANS_GESTE[fiche.status]}
      {offerts.map((g, i) => (
        <span key={g.key}>
          {i > 0 && ' · '}
          {g.label} : {cmd(g.command)}
        </span>
      ))}
      {fiche.status === 'ready' && !fiche.blocked && <> Pour la construire : {cmd('/ezk-sprint run')} dans le terminal.</>}
      {fiche.blocked && <> Fiche bloquée : lever le blocage reste une commande à créer, jamais « édite le fichier ».</>}
    </>
  );
}

/** Le pouce de revue : celui que publie la méthode, et les boutons qui le posent par elle. */
function VerdictBar({ fiche, onVerdict }: { fiche: FicheDetail; onVerdict?: (fid: string, pouce: Pouce) => Promise<string | null> }): JSX.Element {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function set(pouce: Pouce): Promise<void> {
    if (!onVerdict) return;
    setPending(true);
    setError(null);
    setError(await onVerdict(fiche.id, pouce));
    setPending(false);
  }
  return (
    <div className="verdictbar">
      <span className="faint">Pouce de revue</span>
      {fiche.verdict && (
        <span className="verdictnow" aria-label={`pouce posé : ${fiche.verdict}`}>
          {POUCE_LABEL[fiche.verdict]}
        </span>
      )}
      {onVerdict && (
        <>
          {(['up', 'down'] as const).map((p) => (
            <button
              type="button"
              key={p}
              className={`btn ghost sm${fiche.verdict === p ? ' on' : ''}`}
              disabled={pending || fiche.verdict === p}
              onClick={() => void set(p)}
            >
              {POUCE_LABEL[p]}
            </button>
          ))}
          {fiche.verdict && (
            <button type="button" className="btn ghost sm" disabled={pending} onClick={() => void set('none')}>
              Retirer
            </button>
          )}
        </>
      )}
      {error && (
        <span className="verdicterr" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/** Un texte de la fiche en paragraphes, ou « non publié » quand la méthode n'en donne pas. */
const prose = (text: string): JSX.Element => (text.trim() === '' ? <NonPublie /> : <div className="sec">{markdownBlocks(text)}</div>);

/**
 * La pastille du verdict du RELECTEUR (fiche 20261114131615719) : GO, NO-GO, ou « non publié » quand le
 * pack n'a pas de verdict structuré. Distincte du pouce du PO, qui garde sa ligne et ses boutons.
 */
function VerdictChip({ revue }: { revue: RevueData }): JSX.Element {
  if (revue.verdict === null) return <span className="chip nt">verdict : {NON_PUBLIE}</span>;
  return (
    <span className={`chip ${revue.verdict === 'GO' ? 'ok' : 'crit'}`} title="Verdict du relecteur">
      {revue.verdict}
    </span>
  );
}

/** Le statut du pack quand il n'y a pas de verdict : ce que le fichier dit, sans en tirer un GO. */
const StatutDuPack = ({ revue }: { revue: RevueData }): JSX.Element | null =>
  revue.verdict === null && revue.status ? <span className="chip nt">statut du pack : {revue.status}</span> : null;

/** Le relecteur et la date du verdict, quand la méthode les publie. */
function RevuePar({ revue }: { revue: RevueData }): JSX.Element {
  return (
    <>
      {revue.relecteur && <span className="chip ag">{revue.relecteur}</span>}
      {revue.date && <span className="note">{revue.date}</span>}
    </>
  );
}

function Vignette({ title, meta, onOpen }: { title: string; meta: JSX.Element; onOpen?: () => void }): JSX.Element {
  const body = (
    <>
      <span className="t">{title}</span>
      <span className="m">{meta}</span>
    </>
  );
  return onOpen ? (
    <button type="button" className="vig" onClick={onOpen}>
      {body}
    </button>
  ) : (
    <div className="vig">{body}</div>
  );
}

export interface FichePageProps {
  project: BoardProject;
  fiche: FicheDetail;
  onOpenSprint: (slug: string) => void;
  onOpenRevue: () => void;
  onOpenFile: OpenFile;
  /** Poser ou retirer le pouce ; rend le message d'erreur, ou `null` si c'est posé. Absent = lecture seule. */
  onVerdict?: (fid: string, pouce: Pouce) => Promise<string | null>;
}

/** Le contenu d'une carte pendant que le corps de la fiche se lit, ou quand il n'a pas pu l'être ; sinon le contenu. */
function Lecture({ state, children }: { state: OnDemandState<unknown>; children: ReactNode }): JSX.Element {
  if (state.kind === 'loading') {
    return (
      <span className="meta" role="status">
        lecture…
      </span>
    );
  }
  return state.kind === 'unavailable' ? <NonPublieParce reason={state.reason} /> : <>{children}</>;
}

export function FichePage({ project, fiche: listed, onOpenSprint, onOpenRevue, onOpenFile, onVerdict }: FichePageProps): JSX.Element {
  // Une fiche livrée n'est qu'un en-tête dans la liste : son corps se demande à la méthode, une seule fois.
  const lecture = useOnDemand(corpsAChercher(listed) ? ficheUrl(project.name, listed.id) : null, 'fiche', isFicheCorps);
  const fiche = lecture.kind === 'ok' ? avecCorps(listed, lecture.value) : listed;
  const sprint = sprintLivrant(project, fiche.id);
  const cochees = fiche.cochees?.filter(Boolean).length;
  return (
    <>
      <div className="vh">
        <h2 className="fp-title">{fiche.title}</h2>
        <div className="sp">
          <button
            type="button"
            className="btn ghost sm"
            disabled={!fiche.file}
            title={fiche.file ?? NON_PUBLIE}
            onClick={() => fiche.file && onOpenFile(fiche.file)}
          >
            Ouvrir le fichier
          </button>
        </div>
      </div>
      <VerdictBar fiche={fiche} onVerdict={onVerdict} />
      <div className="inl">
        <span className={`chip ${fiche.status}`}>{STATUS_LABEL[fiche.status]}</span>
        <span className={`chip prio ${fiche.prio}`}>{fiche.prio}</span>
        <span className="chip ver">{fiche.ver || 'sans version'}</span>
        {fiche.type && <span className="chip nt">type : {fiche.type}</span>}
        {fiche.objectif && <span className="chip ms">{fiche.objectif}</span>}
        {fiche.labels && <span className="chip nt">étiquettes : {fiche.labels.join(' · ')}</span>}
        {fiche.blocked && <BlockedChip reason={fiche.blocked} />}
        <span className="note">
          intégration : {fiche.pr || NON_PUBLIE} · date : {NON_PUBLIE}
        </span>
        <span className="note mono">id {fiche.id}</span>
      </div>

      <Card title="Livrée par" info="Source : ezk board show --json (derniersSprints[].livrees[]) · revue adverse : ezk backlog show --json (revue : verdict du relecteur, relecteur, date, fichier).">
        <div className="bd fp-vigs">
          {sprint ? (
            <Vignette title={sprintTitle(sprint)} meta={<span>{sprint.jour}</span>} onOpen={() => onOpenSprint(sprint.slug)} />
          ) : (
            <div className="vig">
              <span className="t">Sprint</span>
              <span className="m">
                <NonPublie />
              </span>
            </div>
          )}
          <Vignette
            title="Revue adverse"
            meta={
              fiche.revue ? (
                <>
                  <RevuePar revue={fiche.revue} />
                  <VerdictChip revue={fiche.revue} />
                  <StatutDuPack revue={fiche.revue} />
                  <code>{fiche.revue.fichier}</code>
                </>
              ) : (
                <NonPublie />
              )
            }
            onOpen={onOpenRevue}
          />
        </div>
      </Card>

      <Card title="En clair" info="Source : ezk backlog show --json (enClair).">
        <div className="bd">
          <Lecture state={lecture}>{fiche.enclair.trim() === '' ? <NonPublie /> : <p className="fp-enclair">{inlineMarkdown(fiche.enclair)}</p>}</Lecture>
        </div>
      </Card>

      <div className="fp-duo">
        <Card title="Contexte / problème" info="Source : ezk backlog show --json (contexte).">
          <div className="bd">
            <Lecture state={lecture}>{prose(fiche.ctx)}</Lecture>
          </div>
        </Card>
        <Card title="Proposition" info="La méthode ne publie pas encore la section Proposition d'une fiche : lis-la dans le fichier.">
          <div className="bd">
            <NonPublie />
          </div>
        </Card>
      </div>

      <Card title="Critères d'acceptation" info="Source : ezk backlog show --json (criteres[] : texte, coche).">
        <div className="bd">
          <Lecture state={lecture}>
            {fiche.crit.length === 0 ? (
              <NonPublie />
            ) : (
              <>
                {cochees !== undefined && (
                  <p className="note">
                    {cochees} case{cochees > 1 ? 's' : ''} sur {fiche.crit.length} cochée{cochees > 1 ? 's' : ''} dans la fiche
                  </p>
                )}
                <ul className="crit">
                  {fiche.crit.map((c, i) => (
                    <li key={i}>
                      <span className={fiche.cochees?.[i] ? 'box on' : 'box'} aria-label={fiche.cochees?.[i] ? 'cochée' : 'non cochée'} />
                      <span>{inlineMarkdown(c)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Lecture>
        </div>
      </Card>

      <Card title="Comment vérifier" info="Source : ezk backlog show --json (commentVerifier).">
        <div className="bd">
          <Lecture state={lecture}>{fiche.verif.trim() === '' ? <NonPublie /> : <div className="codeblock">{fiche.verif}</div>}</Lecture>
        </div>
      </Card>

      <Card title="Notes / décisions" info="La méthode ne publie pas encore la section Notes d'une fiche : lis-la dans le fichier.">
        <div className="bd">
          <NonPublie />
        </div>
      </Card>

      <Card title="Gestes selon l'étape" info="Les commandes de la méthode qui existent pour l'étape de la fiche. Mission control les nomme, il ne les lance pas.">
        <div className="bd">
          <p className="note">{gestes(fiche)}</p>
        </div>
      </Card>
    </>
  );
}

/** Le corps de la page de revue : le fichier de revue que la méthode publie, rendu en sections. */
function RevueDocument({ projet, path }: { projet: string; path: string }): JSX.Element {
  return <FileCard state={useFile(projet, path, 'projet')} />;
}

export function RevuePage({ project, fiche }: { project: BoardProject; fiche: FicheDetail }): JSX.Element {
  const { revue } = fiche;
  return (
    <>
      <PageHead title="Revue adverse" info="La revue adverse est écrite par un agent relecteur dans un fichier Markdown versionné, un par fiche ; cette page en fait le rendu. Le verdict, le relecteur et la date viennent de l'en-tête que la méthode publie (ezk backlog show --json, revue).">
        {revue ? (
          <>
            <VerdictChip revue={revue} />
            <StatutDuPack revue={revue} />
            <div className="sp">
              <RevuePar revue={revue} />
            </div>
          </>
        ) : (
          <span className="chip nt">verdict : {NON_PUBLIE}</span>
        )}
      </PageHead>
      <div className="inl">
        {!revue?.relecteur && <span className="chip nt">relecteur : {NON_PUBLIE}</span>}
        {revue && !revue.date && <span className="note">date : {NON_PUBLIE}</span>}
        <span className="note">
          fichier : {revue ? <code>{revue.fichier}</code> : NON_PUBLIE}
        </span>
      </div>
      {revue ? (
        <RevueDocument projet={project.name} path={revue.fichier} />
      ) : (
        <Card title="Revue adverse" info="Le fichier de revue d'une fiche n'est publié que si la méthode en donne le chemin.">
          <div className="bd">
            <p className="note">aucune revue publiée pour cette fiche</p>
          </div>
        </Card>
      )}
    </>
  );
}
