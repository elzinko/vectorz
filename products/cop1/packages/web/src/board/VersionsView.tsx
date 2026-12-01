/**
 * Board unifié cop1 — pages Versions et Une version (fiche 20261124111115783).
 *
 * Une version est une coupe : une étiquette git posée sur ce qui est livré. La page dit ce qui attend
 * d'être versionné, les versions en construction, puis les versions étiquetées ; un clic ouvre la page
 * d'une version. Tout vient de `ezk board show --json`. La coupe reste un geste du PO : le bouton
 * montre la commande, il n'écrit rien.
 */
import { useState } from 'react';
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import type { FichesScope } from './FichesView.js';
import { nextVersions } from './nextVersions.js';
import { CommandHint, FicheLine, Unavailable, ageLabel, planUnavailable } from './PlanBits.js';
import { plural } from './annuaireModel.js';
import { SprintTitle, sprintTitle } from './SprintsView.js';
import { type Livraison, livraisonDeVersion } from './versionLivraison.js';
import type { BoardProject, ProchaineCoupe, VersionLot } from './types.js';

const NOT_PUBLISHED = 'non publié';

/** Les mots de l'état publié par la méthode (tableau de la fiche 20261124111115783). */
export const ETAT_WORDS: Record<string, string> = {
  'en-cours': 'en construction',
  'a-clore': "à clore : tout est livré, l'étiquette manque",
  livree: 'étiquetée',
  rouverte: 'rouverte',
  vide: 'vide',
};
const etatWords = (e: string): string => ETAT_WORDS[e] ?? e;

const CYCLE_WORDS: Record<string, string> = {
  brouillon: 'en construction',
  figee: 'figée',
  livree: 'livrée',
};

/** Le contenu d'un lot en mots : livrées, à faire, prêtes, bloquées. */
function contentWords(l: VersionLot): string {
  return [`${l.livrees.length} livrées`, ...contentRest(l)].join(' · ');
}

/** Ce que le lot contient en plus de ses livrées : à faire, prêtes, bloquées, ou rien à faire. */
function contentRest(l: VersionLot): string[] {
  const parts: string[] = [];
  if (l.aFaire.length > 0) parts.push(`${l.aFaire.length} à faire`);
  if (l.pretes.length > 0) parts.push(`${l.pretes.length} prêtes`);
  if (l.bloquees.length > 0) parts.push(`${l.bloquees.length} bloquées`);
  if (l.aFaire.length === 0) parts.push('rien à faire');
  return parts;
}

/**
 * Où tombent les fiches LIVRÉES d'une version : une fiche appartient à l'objectif publié (parmi ceux de la version)
 * qui la liste parmi ses livrées. Une seule fonction, une seule liste (`l.livrees`) : la somme des tuiles et de
 * « sans objectif » est toujours le total « N livrées ». `sansObjectif` vaut `null` quand un objectif de la version
 * n'est pas publié : on ne peut pas dire alors quelles fiches n'en ont aucun.
 */
export function repartitionLivrees(
  l: VersionLot,
  project: BoardProject,
): { parObjectif: { slug: string; here: number | null }[]; sansObjectif: number | null; objectifDe: (id: string) => string | undefined } {
  const publies = l.milestones.map((slug) => project.objectifs?.find((x) => x.slug === slug));
  const objectifDe = (id: string): string | undefined => publies.find((o) => o?.livrees.includes(id))?.slug;
  const parObjectif = l.milestones.map((slug, i) => ({
    slug,
    here: publies[i] ? l.livrees.filter((id) => objectifDe(id) === slug).length : null,
  }));
  const sansObjectif = publies.includes(undefined) ? null : l.livrees.filter((id) => objectifDe(id) === undefined).length;
  return { parObjectif, sansObjectif, objectifDe };
}

export interface VersionsViewProps {
  project: BoardProject;
  onOpenFiche: (id: string) => void;
  /** Ouvre Fiches sur les fiches livrées depuis la dernière étiquette (la liste que la méthode publie). */
  onSeeLivrees: (scope: FichesScope) => void;
  /** Ouvre la page d'un objectif de la version. */
  onOpenObjectif: (slug: string) => void;
  /** Ouvre la page d'un sprint qui a livré des fiches de la version. */
  onOpenSprint?: (slug: string) => void;
  /** Ouvre la page d'une session close qui cite des fiches de la version (rang dans `pilotage.sessions`). */
  onOpenSession?: (index: number) => void;
  /** La version ouverte au départ (celle que Board garde pour son fil d'Ariane). */
  initialOpen?: string | null;
  /** Dit à Board quelle version est ouverte, pour son fil d'Ariane. */
  onFocusChange: (version: string | null) => void;
  /** L'instant de référence des âges ; défaut maintenant (les tests le figent). */
  now?: Date;
}

export function VersionsView({ project, onOpenFiche, onSeeLivrees, onOpenObjectif, initialOpen = null, onFocusChange, onOpenSprint, onOpenSession, now }: VersionsViewProps): JSX.Element {
  const [open, setOpen] = useState<string | null>(initialOpen);
  const page = project.versionsPage;
  const reason =
    planUnavailable(project) ??
    (page ? null : 'la méthode installée ne publie pas les versions en entier (mettre ezk à jour)');
  if (reason !== null || !page) {
    return (
      <>
        <div className="vh">
          <h2>Versions</h2>
        </div>
        <Unavailable what="versions" reason={reason ?? ''} />
      </>
    );
  }
  const openVersion = (version: string): void => {
    setOpen(version);
    onFocusChange(version);
  };
  const lot = open ? page.lots.find((l) => l.version === open) : undefined;
  if (lot) {
    return (
      <VersionPage lot={lot} project={project} gate={page.prochaineCoupe.gate} onOpenFiche={onOpenFiche} onOpenObjectif={onOpenObjectif} onOpenSprint={onOpenSprint} onOpenSession={onOpenSession} now={now} />
    );
  }
  const tagged = page.lots.filter((l) => l.etiquette !== null).reverse();
  const building = page.lots.filter((l) => l.etiquette === null);
  return (
    <>
      <div className="vh">
        <h2>Versions</h2>
        <div className="sp">
          <span className="sub">{tagged.length} versions</span>
        </div>
      </div>
      <ToVersion coupe={page.prochaineCoupe} lots={page.lots} now={now} onSeeLivrees={onSeeLivrees} />
      {building.length > 0 && (
      <section className="card">
        <h3>En construction — {building.length}</h3>
        {building.map((l) => (
            <div key={l.version} className="row" {...openable(() => openVersion(l.version), l.version)}>
              <span className="chip ver vernum">{l.version}</span>
              <span>
                <span className="ttl">{l.nom ?? NOT_PUBLISHED}</span>{' '}
                <span className="chip nt">{etatWords(l.etat)}</span>
              </span>
              <span className="meta">{contentWords(l)}</span>
            </div>
        ))}
      </section>
      )}
      <section className="card">
        <h3>Versions étiquetées — {tagged.length}</h3>
        <table className="tbl vtbl">
          <thead>
            <tr>
              <th>Version</th>
              <th>Nom</th>
              <th>Livrées</th>
              <th>Objectifs</th>
              <th>Étiquetée</th>
            </tr>
          </thead>
          <tbody>
            {tagged.map((l) => (
              <tr key={l.version} {...openable(() => openVersion(l.version), l.version)}>
                <td>
                  <span className="chip ver vernum">{l.version}</span>
                </td>
                <td className={l.nom ? undefined : 'meta'}>{l.nom ?? NOT_PUBLISHED}</td>
                <td>{l.livrees.length}</td>
                <td>
                  <div className="ver-pills">
                    {l.milestones.map((slug) => (
                      <span key={slug} className="chip ms" title={project.objectifs?.find((o) => o.slug === slug)?.nom ?? 'nom non publié'}>
                        {slug}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="meta">{ageLabel(l.dateEtiquette, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

const VERSION_INFO =
  'La gate de release se joue par « ezk release <numéro> » (ses contrôles, réglés dans Configuration, Process). Quand elle est GO, « ezk backlog version tag <numéro> » pose l’étiquette locale sur tout ce qui est livré depuis la dernière version ; le push reste un geste à confirmer.';

/**
 * Ce que le bouton « Versionner » montre pour ce numéro. `tag` lit le verdict de la gate pour ce numéro et refuse
 * sans lui : tant que le verdict publié n'est pas un GO pour CE numéro, la commande qui avance est la gate, et
 * l'étiquette vient après.
 */
function versionnerCommands(number: string, gate: ProchaineCoupe['gate']): { command: string; then?: string } {
  const tag = `ezk backlog version tag ${number}`;
  const ready = gate !== null && gate.version === number && gate.verdict === 'GO';
  return ready ? { command: tag } : { command: `ezk release ${number}`, then: tag };
}

function ToVersion({
  coupe,
  lots,
  now,
  onSeeLivrees,
}: {
  coupe: ProchaineCoupe;
  lots: VersionLot[];
  now?: Date;
  onSeeLivrees: (scope: FichesScope) => void;
}): JSX.Element {
  const last = coupe.derniereEtiquette;
  const lastDate = last ? (lots.find((l) => l.etiquette === last)?.dateEtiquette ?? null) : null;
  const suites = nextVersions(last);
  const sinceIds = Array.isArray(coupe.livrees) && last ? coupe.livrees.map((f) => f.id) : [];
  const [chosen, setChosen] = useState<string | null>(null);
  const target = suites ? (chosen ?? suites[0]?.number ?? null) : null;
  return (
    <section className="card">
      <h3>
        À versionner
        <InfoButton text={VERSION_INFO} />
      </h3>
      <div className="bd ver-bd">
        <div className="inl">
          <span className="note">Depuis</span>
          {last ? <span className="chip ver">{last}</span> : <span>aucune étiquette</span>}
          {last && <span className="note">{ageLabel(lastDate, now)}</span>}
          <span className="note">·</span>
          {sinceIds.length > 0 ? (
            <button type="button" className="doclink linkbtn" onClick={() => onSeeLivrees({ label: `livrées depuis ${last}`, ids: sinceIds })}>
              <b className="mono">{sinceIds.length}</b> fiches livrées
            </button>
          ) : coupe.nombre === null ? (
            <span>{`fiches livrées depuis : ${NOT_PUBLISHED}`}</span>
          ) : (
            <span>
              <b className="mono">{coupe.nombre}</b> fiches livrées
            </span>
          )}
        </div>
        <div className="inl">
          <span className="note">Gate de release</span>
          {coupe.gate === null ? (
            <span>aucun verdict publié</span>
          ) : (
            <>
              <span className={`chip ${coupe.gate.verdict === 'GO' ? 'ok' : 'warn wrap'}`}>{coupe.gate.verdict}</span>
              <span className="note">
                {coupe.gate.version} ·{' '}
                {coupe.gate.passes.map((p) => `${p.title} : ${p.sautee ? 'sautée' : p.go ? 'GO' : 'NO-GO'}`).join(' · ')}
              </span>
            </>
          )}
        </div>
        <div className="inl">
          <label className="note" htmlFor="next-ver">
            Prochaine version
          </label>
          {suites ? (
            <select id="next-ver" className="vsel" value={target ?? ''} onChange={(e) => setChosen(e.target.value)}>
              {suites.map((v) => (
                <option key={v.number} value={v.number} title={v.kind}>
                  {v.number}
                </option>
              ))}
            </select>
          ) : (
            <span>{NOT_PUBLISHED}</span>
          )}
          {target && <CommandHint tone="po" label="Versionner" {...versionnerCommands(target, coupe.gate)} />}
        </div>
      </div>
    </section>
  );
}

const FICHES_PAGE = 8;

/** Les sprints montrés d'abord, puis par « Afficher plus » : le même motif que « Fiches livrées ». */
const SPRINTS_PAGE = 5;

/** Le compte du recoupement : ce qui est relié, ce qui ne l'est pas, et sur combien de sprints il s'appuie. */
function reliees(l: Livraison): string {
  const lus = `${l.sprintsPublies} sprints publiés lus`;
  const compte = `${plural(l.reliees, 'fiche')} sur ${l.total} reliée${l.reliees > 1 ? 's' : ''} à un sprint`;
  return l.reliees === l.total
    ? `${compte} (${lus}).`
    : `${compte} (${lus}) ; ${plural(l.total - l.reliees, 'autre')} ne figure${l.total - l.reliees > 1 ? 'nt' : ''} dans aucun sprint publié.`;
}

/** « Qui l'a livrée » : le résumé, les sessions, puis les sprints repliés ; une ligne = une cible (fiche 20261130184138720). */
function QuiALivree({
  livraison: l,
  onOpenSprint,
  onOpenSession,
}: {
  livraison: Livraison;
  onOpenSprint?: (slug: string) => void;
  onOpenSession?: (index: number) => void;
}): JSX.Element {
  const [shown, setShown] = useState(SPRINTS_PAGE);
  if (l.sprintsPublies === null || l.total === 0 || (l.sprints.length === 0 && l.sessions.length === 0)) {
    const reason =
      l.sprintsPublies === null
        ? 'la méthode ne publie pas les sprints.'
        : l.total === 0
          ? 'aucune fiche livrée dans cette version.'
          : 'aucun sprint ni aucune session publiés ne livrent ou ne citent une fiche de cette version.';
    return (
      <div className="row">
        <span className="meta">non publié : {reason}</span>
      </div>
    );
  }
  const visible = l.sprints.slice(0, shown);
  return (
    <div className="qui-livre">
      <p className="note">{reliees(l)}</p>
      {l.sessions.length > 0 && <div className="qui-sub">Sessions closes qui citent ces fiches</div>}
      {l.sessions.map(({ index, session, fiches }) => (
        <div key={index} className="vig" {...(onOpenSession ? openable(() => onOpenSession(index), session.title) : {})}>
          <span className="t">{session.title}</span>
          <span className="m">
            <span>{session.date}</span>
            <span>·</span>
            <span>{plural(fiches, 'fiche')} de cette version citée{fiches > 1 ? 's' : ''}</span>
          </span>
        </div>
      ))}
      {l.sprints.length > 0 && <div className="qui-sub">Sprints qui ont livré ces fiches</div>}
      {visible.map(({ sprint, fiches }) => (
        <div key={sprint.slug} className="vig" {...(onOpenSprint ? openable(() => onOpenSprint(sprint.slug), sprintTitle(sprint)) : {})}>
          <span className="t">
            <SprintTitle s={sprint} />
          </span>
          <span className="m">
            <span>{sprint.jour}</span>
            <span>·</span>
            <span>{plural(fiches, 'fiche')} de cette version</span>
          </span>
        </div>
      ))}
      {l.sprints.length > 0 && (
        <div className="ver-foot">
          {visible.length < l.sprints.length ? (
            <button type="button" className="btn ghost sm more-btn" onClick={() => setShown((n) => n + SPRINTS_PAGE)}>
              Afficher plus
            </button>
          ) : (
            <span />
          )}
          <span className="meta">
            {visible.length} sur {plural(l.sprints.length, 'sprint')}
          </span>
        </div>
      )}
    </div>
  );
}

function VersionPage({
  lot: l,
  project,
  gate,
  onOpenFiche,
  onOpenObjectif,
  onOpenSprint,
  onOpenSession,
  now,
}: {
  lot: VersionLot;
  project: BoardProject;
  gate: ProchaineCoupe['gate'];
  onOpenFiche: (id: string) => void;
  onOpenObjectif: (slug: string) => void;
  onOpenSprint?: (slug: string) => void;
  onOpenSession?: (index: number) => void;
  now?: Date;
}): JSX.Element {
  const [shown, setShown] = useState(FICHES_PAGE);
  const visible = l.livrees.slice(0, shown);
  const { parObjectif, sansObjectif, objectifDe } = repartitionLivrees(l, project);
  const sansLine = sansObjectif === null ? 'fiches livrées sans objectif : non publié' : sansObjectif > 0 ? `${sansObjectif} fiches livrées sans objectif` : null;
  return (
    <>
      <PageHead
        title={
          <>
            <span className="chip ver vernum">{l.version}</span>
            {l.nom && ` ${l.nom}`}
          </>
        }
        info="Une version est une coupe : une étiquette git posée sur ce qui est livré.">
        <span className="chip nt">{etatWords(l.etat)}</span>
        {l.etiquette === null && (
          <div className="sp">
            <CommandHint tone="po" label={`Versionner ${l.version}`} {...versionnerCommands(l.version, gate)} />
          </div>
        )}
      </PageHead>
      <section className="card">
        <h3>
          En-tête
          <InfoButton text="Ce que la méthode publie sur cette version." />
        </h3>
        <div className="row">
          <span className="meta">État</span>
          <span>{etatWords(l.etat)}</span>
          <span />
        </div>
        <div className="row">
          <span className="meta">Cycle de vie</span>
          <span>en construction → figée → livrée. Ici : {CYCLE_WORDS[l.cycleDeVie] ?? l.cycleDeVie}</span>
          <span />
        </div>
        <div className="row">
          <span className="meta">Contenu</span>
          <span>
            <b className="ver-big">{l.livrees.length}</b> fiches livrées <span className="note">· {contentRest(l).join(' · ')}</span>
          </span>
          <span />
        </div>
        <div className="row">
          <span className="meta">Nom</span>
          <span className={l.nom ? undefined : 'meta'}>{l.nom ?? NOT_PUBLISHED}</span>
          <span />
        </div>
        <div className="row">
          <span className="meta">Étiquette posée</span>
          <span>{l.dateEtiquette ? `${l.dateEtiquette.slice(0, 10)} · ${ageLabel(l.dateEtiquette, now)}` : 'pas encore'}</span>
          <span />
        </div>
      </section>
      <section className="card">
        <h3>
          Objectifs de cette version
          <InfoButton text="Les objectifs posés sur les fiches de cette version." />
        </h3>
        {l.milestones.length === 0 ? (
          <div className="row">
            <span className="meta">aucun objectif posé sur ses fiches</span>
          </div>
        ) : (
          <div className="ver-objs">
            {parObjectif.map(({ slug, here }) => {
              const o = project.objectifs?.find((x) => x.slug === slug);
              return (
                <div key={slug} className="ver-obj" {...(o ? openable(() => onOpenObjectif(slug), o.nom ?? slug) : {})}>
                  <span className="chip ms" title={o?.nom ?? 'nom non publié'}>
                    {slug}
                  </span>
                  <span className="ttl">{o?.nom ?? 'nom non publié'}</span>
                  <span className="meta">
                    {here !== null ? `${here} fiches livrées ici` : 'fiches livrées ici : non publié'}
                    {o ? ` · ${o.shipped} / ${o.total} livrées au total` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {sansLine && (
          <div className="row">
            <span className="meta">{sansLine}</span>
          </div>
        )}
      </section>
      <section className="card">
        <h3>
          Qui l'a livrée
          <InfoButton text="Source : ezk board show --json (sprints[].livrees[] et sessions[].fiches[]) recoupé avec les fiches livrées de la version. Le journal de supervision n'est pas lu ici." />
        </h3>
        <QuiALivree livraison={livraisonDeVersion(l, project)} onOpenSprint={onOpenSprint} onOpenSession={onOpenSession} />
      </section>
      <section className="card">
        <h3>
          Fiches livrées
          <InfoButton text="Les fiches livrées dans cette version ; chacune s'ouvre." />
        </h3>
        {visible.map((id) => {
          const slug = objectifDe(id);
          return (
            <FicheLine
              key={id}
              id={id}
              project={project}
              onOpenFiche={onOpenFiche}
              objectif={
                slug && (
                  <button type="button" className="chip ms" title="Ouvrir la page de l'objectif" onClick={() => onOpenObjectif(slug)}>
                    {slug}
                  </button>
                )
              }
            />
          );
        })}
        <div className="ver-foot">
          {visible.length < l.livrees.length ? (
            <button type="button" className="btn ghost sm more-btn" onClick={() => setShown((n) => n + FICHES_PAGE)}>
              Afficher plus
            </button>
          ) : (
            <span />
          )}
          <span className="meta">
            {visible.length} sur {l.livrees.length} fiches
          </span>
        </div>
      </section>
      {l.aFaire.length > 0 && (
        <section className="card">
          <h3>Fiches à faire — {l.aFaire.length}</h3>
          {l.aFaire.map((id) => (
            <FicheLine key={id} id={id} project={project} onOpenFiche={onOpenFiche} />
          ))}
        </section>
      )}
    </>
  );
}
