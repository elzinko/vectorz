/**
 * Page « Projets », l'accueil de tous les projets (fiche 20261126170000102) : une carte par projet,
 * la même que celle de la Vue d'ensemble. Le nom d'un projet l'ouvre ; la déroulante reste un raccourci.
 *
 * Servi LIVE : rien n'est écrit sur disque (ADR-0043/0055).
 */
import type { BoardData, BoardProject } from './types.js';
import { PageHead } from './Chrome.js';
import { ProjectCard, sinceCounts, type TileTarget } from './ProjectCard.js';

interface FleetViewProps {
  projects: BoardData;
  onOpenProject: (name: string) => void;
  /** Ouvre la page de l'objet d'une tuile du projet nommé. */
  onOpenTile?: (name: string, target: TileTarget) => void;
  /** Ouvre l'assistant d'ajout d'un projet. Absent : pas de « + ». */
  onAddProject?: () => void;
}

const TOTAL_LABELS = ['livrées', 'sprints', 'rétros'] as const;

/**
 * La somme des comptes publiés, projet par projet. Un projet qui ne publie pas un compte ne compte pas pour
 * zéro : la somme porte un « + » et le survol dit lequel manque. Aucun projet ne le publie : « — ».
 */
export function totalOf(counts: Array<{ name: string; value: string | number }>): { text: string; hint: string } {
  const published = counts.flatMap((c) => (typeof c.value === 'number' ? [c.value] : []));
  const missing = counts.filter((c) => typeof c.value !== 'number').map((c) => c.name);
  const sum = published.reduce((a, b) => a + b, 0);
  const text = published.length === 0 ? '—' : `${sum}${missing.length > 0 ? '+' : ''}`;
  const detail = counts.map((c) => `${c.name} : ${typeof c.value === 'number' ? c.value : 'non publié'}`).join(' · ');
  return { text, hint: missing.length > 0 ? `${detail} — « + » : ${missing.join(', ')} ne publie pas ce compte` : detail };
}

/** « Depuis le début » de tous les projets affichés, à droite du titre. */
function Totals({ projects }: { projects: BoardProject[] }): JSX.Element {
  const per = projects.map((p) => ({ name: p.name, counts: sinceCounts(p) }));
  return (
    <span className="sp since" aria-label="Totaux depuis le début">
      <span className="sl">Depuis le début</span>
      {TOTAL_LABELS.map((label, i) => {
        const total = totalOf(per.map((p) => ({ name: p.name, value: p.counts[i] ?? '—' })));
        return (
          <span key={label} title={total.hint}>
            <b>{total.text}</b> {label}
          </span>
        );
      })}
    </span>
  );
}

export function FleetView({ projects, onOpenProject, onOpenTile, onAddProject }: FleetViewProps): JSX.Element {
  return (
    <>
      <PageHead title="Projets" info="Tous les projets suivis : un clic sur un nom ouvre sa vue d'ensemble.">
        {onAddProject && (
          <button type="button" className="icnb padd" title="Ajouter un projet" aria-label="Ajouter un projet" onClick={onAddProject}>
            +
          </button>
        )}
        <Totals projects={Object.values(projects)} />
      </PageHead>
      {Object.values(projects).map((p) => (
        <ProjectCard key={p.name} project={p} onOpen={() => onOpenProject(p.name)} onOpenTile={onOpenTile && ((t) => onOpenTile(p.name, t))} />
      ))}
    </>
  );
}
