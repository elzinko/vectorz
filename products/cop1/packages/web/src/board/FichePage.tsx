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
import { inlineMarkdown } from './inlineMarkdown.js';
import { markdownDocument } from './markdownDocument.js';
import { Card, NonPublie, NonPublieParce } from './ObjetView.js';
import { type FicheCorps, avecCorps, corpsAChercher, isFicheCorps } from './onDemandModel.js';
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

/** Une cible qui commence par un schéma (`https:`, `data:`, `javascript:`…) ou par `//` ne désigne pas un fichier du projet. */
const NOT_A_PROJECT_FILE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Le chemin d'une image citée, relatif à la racine du projet : la cible se lit depuis le dossier de la
 * fiche. Une remontée au-delà de la racine reste écrite (`..`) : c'est le serveur local qui la refuse, avec
 * sa raison, l'écran ne la redresse pas.
 */
export function pathFromFiche(ficheFile: string, target: string): string {
  let decoded = target;
  try {
    decoded = decodeURIComponent(target);
  } catch {
    // une cible mal encodée se lit telle qu'elle est écrite
  }
  if (decoded.startsWith('/')) return decoded;
  const parts = ficheFile.split('/').slice(0, -1);
  for (const part of decoded.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..' && parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

const imageUrl = (projet: string, path: string): string => `/api/image/${encodeURIComponent(projet)}?path=${encodeURIComponent(path)}`;

/** La raison d'un refus du serveur local, relue quand l'image ne s'est pas chargée. */
async function refusalReason(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    const body = (await res.json()) as { message?: unknown };
    return typeof body?.message === 'string' ? body.message : `refusée (HTTP ${res.status})`;
  } catch {
    return 'le serveur de mission control ne répond pas';
  }
}

/**
 * Une capture citée par la fiche (fiche 20261129163317060) : lue par le serveur local dans le dossier du
 * projet, jamais depuis une adresse écrite dans la fiche. Une image refusée ou absente dit pourquoi.
 */
function ProofImage({ projet, ficheFile, alt, target }: { projet: string; ficheFile: string | undefined; alt: string; target: string }): JSX.Element {
  const [reason, setReason] = useState<string | null>(null);
  if (NOT_A_PROJECT_FILE.test(target)) {
    return <span className="meta fp-proof-off">image non chargée (adresse hors du projet) : {alt || target}</span>;
  }
  if (ficheFile === undefined) {
    return <NonPublieParce reason={`le chemin de la fiche n'est pas publié : l'image ${alt || target} ne peut pas être située`} />;
  }
  const url = imageUrl(projet, pathFromFiche(ficheFile, target));
  if (reason !== null) {
    return (
      <span className="meta fp-proof-off" role="alert">
        image refusée ou absente ({alt || target}) : {reason}
      </span>
    );
  }
  return (
    <span className="fp-proof-fig">
      <img className="fp-proof" src={url} alt={alt} loading="lazy" onError={() => void refusalReason(url).then(setReason)} />
      {alt && <span className="fp-proof-cap">{alt}</span>}
    </span>
  );
}

const IMAGE_EXTENSION = /\.(?:png|jpe?g|gif|webp)$/i;

/** Un lien relatif vers une image est une capture citée : la fiche les cite autant par `[texte](x.png)` que par `![texte](x.png)`. */
const isProjectImageLink = (target: string): boolean => !NOT_A_PROJECT_FILE.test(target) && IMAGE_EXTENSION.test(target);

/** Un texte de la fiche rendu en Markdown (blocs de code, listes, liens sûrs, captures), ou « non publié » s'il est vide. */
function Prose({ text, projet, ficheFile }: { text: string; projet: string; ficheFile: string | undefined }): JSX.Element {
  if (text.trim() === '') return <NonPublie />;
  return (
    <div className="md-doc fp-md">
      {markdownDocument(text, {
        image: (alt, target) => <ProofImage projet={projet} ficheFile={ficheFile} alt={alt} target={target} />,
        imageLink: isProjectImageLink,
      })}
    </div>
  );
}

/**
 * La pastille du verdict du RELECTEUR (fiche 20261114131615719) : GO, NO-GO, ou « non publié » quand le
 * pack n'a aucun verdict (en attente de revue). Un ancien pack porte un verdict déduit de son statut par la méthode ;
 * le survol le dit. Distincte du pouce du PO, qui garde sa ligne et ses boutons.
 */
function VerdictChip({ revue }: { revue: RevueData }): JSX.Element {
  if (revue.verdict === null) return <span className="chip nt">verdict : {NON_PUBLIE}</span>;
  const deduit = revue.verdictSource === 'status';
  const chip = (
    <span
      className={`chip ${revue.verdict === 'GO' ? 'ok' : 'crit'}`}
      title={deduit ? `Verdict déduit du statut du dossier de revue : ${revue.status}` : 'Verdict du relecteur'}
    >
      {revue.verdict}
    </span>
  );
  if (!deduit) return chip;
  // La provenance se lit sans survol : nom accessible pour les lecteurs d'écran, mention visible pour tous.
  return (
    <span role="group" aria-label={`${revue.verdict}, déduit du statut de la revue`}>
      {chip} <span className="note">· déduit</span>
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
  /** Ouvre la page de l'objectif (le milestone) de la fiche. */
  onOpenObjectif: (slug: string) => void;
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

/**
 * La fiche complète : une fiche livrée n'est qu'un en-tête dans la liste, son corps (et sa revue adverse) se
 * demande à la méthode. La page Fiche et la page Revue passent par là : même adresse, même lecture.
 */
function useFicheComplete(project: BoardProject, listed: FicheDetail): { fiche: FicheDetail; lecture: OnDemandState<FicheCorps> } {
  const lecture = useOnDemand(corpsAChercher(listed) ? ficheUrl(project.name, listed.id) : null, 'fiche', isFicheCorps);
  return { fiche: lecture.kind === 'ok' ? avecCorps(listed, lecture.value) : listed, lecture };
}

export function FichePage({ project, fiche: listed, onOpenSprint, onOpenObjectif, onOpenRevue, onOpenFile, onVerdict }: FichePageProps): JSX.Element {
  const { fiche, lecture } = useFicheComplete(project, listed);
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
        {fiche.objectif && (
          <button type="button" className="chip ms" title="Ouvrir la page de l'objectif" onClick={() => onOpenObjectif(fiche.objectif as string)}>
            {fiche.objectif}
          </button>
        )}
        {fiche.labels && <span className="chip nt">étiquettes : {fiche.labels.join(' · ')}</span>}
        {fiche.blocked && <BlockedChip reason={fiche.blocked} />}
        <span className="note">
          intégration : {fiche.pr || NON_PUBLIE} · date : {NON_PUBLIE}
        </span>
        <span className="note mono">id {fiche.id}</span>
      </div>

      {fiche.status === 'done' && (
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
      )}

      <Card title="En clair" info="Source : ezk backlog show --json (enClair).">
        <div className="bd">
          <Lecture state={lecture}>{fiche.enclair.trim() === '' ? <NonPublie /> : <p className="fp-enclair">{inlineMarkdown(fiche.enclair)}</p>}</Lecture>
        </div>
      </Card>

      <div className="fp-duo">
        <Card title="Contexte / problème" info="Source : ezk backlog show --json (contexte).">
          <div className="bd">
            <Lecture state={lecture}>
              <Prose text={fiche.ctx} projet={project.name} ficheFile={fiche.file} />
            </Lecture>
          </div>
        </Card>
        <Card title="Proposition" info="Source : ezk backlog show --json (proposition).">
          <div className="bd">
            <Lecture state={lecture}>
              <Prose text={fiche.proposition ?? ''} projet={project.name} ficheFile={fiche.file} />
            </Lecture>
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
          <Lecture state={lecture}>
            <Prose text={fiche.verif} projet={project.name} ficheFile={fiche.file} />
          </Lecture>
        </div>
      </Card>

      <Card title="Notes / décisions" info="Source : ezk backlog show --json (notes).">
        <div className="bd">
          <Lecture state={lecture}>
            <Prose text={fiche.notes ?? ''} projet={project.name} ficheFile={fiche.file} />
          </Lecture>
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
  // Verdict, relecteur et date sont déjà dans l'en-tête de la page : l'en-tête YAML du fichier ne se répète pas.
  return <FileCard state={useFile(projet, path, 'projet')} hideMeta />;
}

export function RevuePage({ project, fiche: listed }: { project: BoardProject; fiche: FicheDetail }): JSX.Element {
  const { fiche, lecture } = useFicheComplete(project, listed);
  const { revue } = fiche;
  const enLecture = lecture.kind === 'loading';
  return (
    <>
      <PageHead title="Revue adverse" info="La revue adverse est écrite par un agent relecteur dans un fichier Markdown versionné, un par fiche ; cette page en fait le rendu. Le verdict, le relecteur et la date viennent de l'en-tête que la méthode publie (ezk backlog show --json, revue).">
        {enLecture ? (
          <span className="meta" role="status">
            lecture…
          </span>
        ) : revue ? (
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
      {!enLecture && (
        <div className="inl">
          {!revue?.relecteur && <span className="chip nt">relecteur : {NON_PUBLIE}</span>}
          {revue && !revue.date && <span className="note">date : {NON_PUBLIE}</span>}
          <span className="note">
            fichier : {revue ? <code>{revue.fichier}</code> : NON_PUBLIE}
          </span>
        </div>
      )}
      {revue ? (
        <RevueDocument projet={project.name} path={revue.fichier} />
      ) : (
        <Card title="Revue adverse" info="Le fichier de revue d'une fiche n'est publié que si la méthode en donne le chemin.">
          <div className="bd">
            {lecture.kind === 'unavailable' ? (
              <NonPublieParce reason={lecture.reason} />
            ) : enLecture ? (
              <span className="meta" role="status">
                lecture…
              </span>
            ) : (
              <p className="note">aucune revue publiée pour cette fiche</p>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
