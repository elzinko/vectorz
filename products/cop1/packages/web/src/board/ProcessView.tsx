/**
 * Board unifié cop1 — vue Process (fiches 20261102123552183 et 20261126170000108).
 *
 * Dans l'ordre de la maquette : « En clair », les fiches par statut, le schéma, les étapes de chaque
 * compétence, qui appelle qui, livrer une version, l'équipe. La vue ne place aucune fiche elle-même
 * (`ezk board process --json`) et n'invente rien : sans données, elle dit pourquoi.
 */
import type { ComponentProps } from 'react';
import { AnnuaireView } from './AnnuaireView.js';
import { InfoButton } from './Chrome.js';
import { openable } from './clickable.js';
import { applyCriteria, buildRows, EMPTY_FILTERS, HIDE_PARKED_AT_OPEN, STAGE_LABEL, type ListRow } from './fichesListModel.js';
import type { FichesOpen } from './FichesView.js';
import { ProcessMap } from './ProcessMap.js';
import { ProcessSections } from './ProcessSections.js';
import type { BoardProject, ProcessStageId } from './types.js';

/** Les parkées restent hors flux : une ligne, plan inconnu = pas de faux zéro. */
function ParkedNote({ parked }: { parked: number }): JSX.Element {
  return (
    <p className="wf-parked">
      Parkées : <b>{parked}</b> — hors flux, en attente du PO
    </p>
  );
}

/** La raison pour laquelle le process n'est pas affichable ; `null` s'il l'est. */
function unavailableReason(project: BoardProject): string | null {
  const state = project.processState;
  if (state?.state === 'loading') return 'process en cours de lecture';
  if (state?.state === 'unavailable') return state.reason;
  if (!project.process) return "la méthode n'a pas encore publié le process";
  return null;
}

/** Les cinq statuts d'une fiche, dans l'ordre du flux, avec ce que chacun veut dire. */
const STATUSES: { stage: ProcessStageId; label: string; kicker: string; hint: string }[] = [
  { stage: 'idee', label: 'idée', kicker: 'backlog', hint: 'à groomer' },
  { stage: 'prete', label: 'prête', kicker: 'backlog', hint: 'tirable' },
  { stage: 'en-sprint', label: 'en sprint', kicker: 'sprint', hint: 'sur une branche' },
  { stage: 'en-revue', label: 'en revue', kicker: 'sprint', hint: 'revue adverse' },
  { stage: 'livree', label: 'livrée', kicker: 'intégrée', hint: 'sur main' },
];

function EnClair(): JSX.Element {
  return (
    <section className="card">
      <h3>
        En clair <InfoButton text="Fiche : une idée groomée jusqu'à être prête. Sprint : la construction d'un lot de fiches. Loi : les règles que lisent les skills et les agents." />
      </h3>
      <div className="bd pc-pad">
        <p className="pc-clair">
          Mega-city est une méthode pour faire avancer un produit avec des agents. Tout part d'une <b>fiche</b> (une idée groomée jusqu'à être prête).
          Un <b>sprint</b> la construit : le skill /ezk-sprint convoque des agents (architecte, QA, dev, relecteur), passe la gate locale, puis une revue
          adverse rend GO ou NO-GO avant l'intégration sur la branche principale. Au-dessus, /ezk-product-build enchaîne les sprints tout seul et ne
          s'arrête que pour les décisions qui te reviennent ; une <b>loi</b> (des règles lues par les skills et les agents) encadre le tout.
        </p>
      </div>
    </section>
  );
}

/** Le filtre Étape que la case pose sur la page Fiches : le libellé de l'étape, pas son identifiant. */
const etapeFilter = (stage: ProcessStageId): string[] => [STAGE_LABEL[stage]];

/** Les lignes que la page Fiches montre pour une étape à son ouverture : le compte d'une case vient d'ici, pas d'ailleurs. */
function rowsAtStage(rows: ListRow[], stage: ProcessStageId): ListRow[] {
  return applyCriteria(rows, { searches: [], filters: { ...EMPTY_FILTERS, etape: etapeFilter(stage) }, hideParked: HIDE_PARKED_AT_OPEN });
}

interface TileProps {
  stage: ProcessStageId;
  label: string;
  kicker: string;
  hint: string;
  /** Les fiches que la page Fiches montrerait à cette étape ; `null` = compte inconnu. */
  rows: ListRow[] | null;
  onSeeFiches: (open: FichesOpen) => void;
}

function StatusTile({ stage, label, kicker, hint, rows, onSeeFiches }: TileProps): JSX.Element {
  const blocked = stage === 'idee' && rows ? rows.filter((r) => r.flags.includes('bloquée')).length : 0;
  const body = (
    <>
      <span className="faint">{kicker}</span>
      <b>{label}</b>
      <span className="pc-count" data-testid="tile-count">
        {rows ? rows.length : '—'}
      </span>
      <span className="faint">{blocked > 0 ? `${hint} · ${blocked} ${blocked > 1 ? 'bloquées' : 'bloquée'}` : hint}</span>
    </>
  );
  if (!rows) {
    return (
      <div className="pc-stat" role="group" aria-label={label}>
        {body}
      </div>
    );
  }
  return (
    <div className="pc-stat" role="button" {...openable(() => onSeeFiches({ filters: { etape: etapeFilter(stage) } }), `les fiches ${label}`)}>
      {body}
    </div>
  );
}

function StatusTiles({ project, onSeeFiches }: { project: BoardProject; onSeeFiches: (open: FichesOpen) => void }): JSX.Element {
  const reason = unavailableReason(project);
  const process = project.process;
  // Le compte des parkées vient du plan publié ; plan inconnu, on ne l'affiche pas (jamais un faux 0).
  const planKnown = !project.plan || project.plan.state === 'ok';
  const parked = planKnown ? project.funnel.parked : null;
  // Une case compte ce que la page Fiches montre à son ouverture : mêmes lignes, même filtre. Sans fiches lues, pas de chiffre.
  const rows = project.fiches && planKnown ? buildRows(project) : null;
  return (
    <section className="card">
      <h3>
        Mes fiches par statut <InfoButton text="Chaque fiche sur son étape, placée par la méthode. Source : ezk board process --json." />
      </h3>
      {reason !== null || !process ? (
        <p className="pc-pad" role="status">
          process indisponible : {reason}
        </p>
      ) : (
        <div>
          {process.reviewUnknown && (
            <p className="pnote pc-note" role="note">
              {process.github
                ? "GitHub n'a pas répondu : l'étape « en revue » est inconnue, une fiche en revue reste « en sprint »."
                : "Ce projet a coupé GitHub : l'étape « en revue » est inconnue, une fiche en revue reste « en sprint »."}
            </p>
          )}
          <div className="pc-stats">
            {STATUSES.map((status) => {
              const unknown = rows === null || (status.stage === 'en-revue' && process.reviewUnknown);
              return <StatusTile key={status.stage} {...status} rows={unknown ? null : rowsAtStage(rows, status.stage)} onSeeFiches={onSeeFiches} />;
            })}
          </div>
          {parked !== null && <ParkedNote parked={parked} />}
        </div>
      )}
    </section>
  );
}

/** Les deux onglets de la page : le déroulé de la méthode, et son annuaire (fiche 20261201120000302). */
export type ProcessTab = 'deroule' | 'annuaire';
const PROCESS_TABS: { id: ProcessTab; label: string }[] = [
  { id: 'deroule', label: 'Le déroulé' },
  { id: 'annuaire', label: 'L’annuaire' },
];

interface ProcessViewProps {
  project: BoardProject;
  onOpenConfig: () => void;
  onSeeFiches: (open: FichesOpen) => void;
  /** Ce que l'Annuaire ouvre : sa carte, son catalogue, la loi, la page d'un objet. */
  annuaire: Omit<ComponentProps<typeof AnnuaireView>, 'project'>;
  /** L'onglet ouvert ; la page qui l'héberge le garde, pour que le fil d'Ariane et les liens le suivent. */
  tab: ProcessTab;
  onTabChange: (tab: ProcessTab) => void;
}

function Deroule({ project, onOpenConfig, onSeeFiches }: Pick<ProcessViewProps, 'project' | 'onOpenConfig' | 'onSeeFiches'>): JSX.Element {
  return (
    <>
      <EnClair />
      <StatusTiles project={project} onSeeFiches={onSeeFiches} />
      <ProcessMap project={project} />
      <ProcessSections project={project} onOpenConfig={onOpenConfig} />
    </>
  );
}

export function ProcessView({ project, onOpenConfig, onSeeFiches, annuaire, tab, onTabChange }: ProcessViewProps): JSX.Element {
  return (
    <>
      <div className="vh">
        <h2>Process</h2>
        <InfoButton text="Chaque fiche sur son étape, placée par la méthode." />
      </div>
      <div className="tabs tabbar" role="tablist" aria-label="Onglets de Process">
        {PROCESS_TABS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : undefined} onClick={() => onTabChange(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'deroule' ? (
        <Deroule project={project} onOpenConfig={onOpenConfig} onSeeFiches={onSeeFiches} />
      ) : (
        <AnnuaireView key={annuaire.initialRulesCategorie ?? 'annuaire'} project={project} {...annuaire} />
      )}
    </>
  );
}
