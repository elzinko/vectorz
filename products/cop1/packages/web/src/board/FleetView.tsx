/**
 * Page « Projets », l'accueil de tous les projets (fiche 20261126170000102) : une carte par projet,
 * la même que celle de la Vue d'ensemble. Le nom d'un projet l'ouvre ; la déroulante reste un raccourci.
 *
 * Servi LIVE : rien n'est écrit sur disque (ADR-0043/0055).
 */
import type { BoardData } from './types.js';
import { PageHead } from './Chrome.js';
import { ProjectCard, type TileTarget } from './ProjectCard.js';

interface FleetViewProps {
  projects: BoardData;
  onOpenProject: (name: string) => void;
  /** Ouvre la page de l'objet d'une tuile du projet nommé. */
  onOpenTile?: (name: string, target: TileTarget) => void;
  /** Ouvre l'assistant d'ajout d'un projet. Absent : pas de « + ». */
  onAddProject?: () => void;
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
      </PageHead>
      {Object.values(projects).map((p) => (
        <ProjectCard key={p.name} project={p} onOpen={() => onOpenProject(p.name)} onOpenTile={onOpenTile && ((t) => onOpenTile(p.name, t))} />
      ))}
    </>
  );
}
