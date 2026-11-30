/**
 * La vue Colonnes de la page Fiches (fiche 20261129175146804) : une autre forme de la même page. Elle lit
 * les MÊMES lignes filtrées que la Liste, rangées en cinq colonnes, les étapes du process. Le total des
 * colonnes est donc le compte de résultats. Rien n'est inventé : l'étape « en revue » que la méthode dit
 * inconnue (GitHub coupé) le dit en mots, sans chiffre.
 */
import { useState } from 'react';
import { openable } from './clickable.js';
import { STAGE_LABEL, STAGE_ORDER, type ListRow } from './fichesListModel.js';
import type { ProcessStageId, ProjectProcess } from './types.js';

/** Combien de fiches une colonne montre d'abord, et combien « Afficher plus » en ajoute. */
export const COLUMN_PAGE = 20;

/** Ce que la méthode sait de l'étape « en revue » : `null` = connue, sinon la phrase qui le dit. */
function reviewUnknownPhrase(process: ProjectProcess | undefined): string | null {
  if (!process) return 'non publiée : le process n’est pas lu';
  if (!process.reviewUnknown) return null;
  return process.github ? 'inconnue : GitHub n’a pas répondu' : 'inconnue : GitHub est coupé';
}

const columnTitle = (stage: ProcessStageId): string => STAGE_LABEL[stage].charAt(0).toUpperCase() + STAGE_LABEL[stage].slice(1);

export function FichesColumns({
  rows,
  process,
  onOpenFiche,
}: {
  rows: ListRow[];
  process: ProjectProcess | undefined;
  onOpenFiche: (fid: string) => void;
}): JSX.Element {
  const [limits, setLimits] = useState<Partial<Record<ProcessStageId, number>>>({});
  const unknownReview = reviewUnknownPhrase(process);

  return (
    <section className="kanban" aria-label="Fiches par étape">
      {STAGE_ORDER.map((stage) => {
        const col = rows.filter((r) => r.stage === stage);
        const limit = limits[stage] ?? COLUMN_PAGE;
        const visible = col.slice(0, limit);
        const unknown = stage === 'en-revue' ? unknownReview : null;
        return (
          <div className="col" key={stage}>
            <h4>
              {columnTitle(stage)} {unknown === null && <span className="cnt">{col.length}</span>}
            </h4>
            {unknown !== null && (
              <p className="col-unknown" role="note">
                {unknown}
              </p>
            )}
            {col.length === 0 && unknown === null && (
              <div className="fcard muted" style={{ cursor: 'default' }}>
                —
              </div>
            )}
            {visible.map(({ fiche }) => (
              <article className="fcard" key={fiche.id} {...openable(() => onOpenFiche(fiche.id), fiche.title)}>
                <div className="ft">{fiche.title}</div>
                <div className="fm">
                  <span className={`chip prio ${fiche.prio}`}>{fiche.prio}</span>
                  <span className="chip ver">{fiche.ver || 'sans version'}</span>
                </div>
              </article>
            ))}
            {visible.length < col.length && (
              <button type="button" className="btn ghost sm more-btn col-more" onClick={() => setLimits((l) => ({ ...l, [stage]: limit + COLUMN_PAGE }))}>
                Afficher plus ({visible.length} sur {col.length})
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
