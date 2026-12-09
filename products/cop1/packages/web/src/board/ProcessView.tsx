/**
 * Board unifié cop1 — vue Process (fiches 20261102123552183 et 20261126170000108).
 *
 * La page Process ne garde que le flux : « En clair » et le schéma zoomable de la méthode. Le compte
 * des fiches n'est plus un bloc à part : chaque phase du schéma le porte (« N étapes · M fiches »), au
 * niveau d'ensemble. Ce qui n'était pas du flux a rejoint sa page : « qui appelle qui » → Annuaire,
 * « livrer une version » → Versions, « équipe / niveaux » → Configuration, et le détail des étapes se
 * lit en zoomant dans le schéma. La vue n'invente rien : sans données, le schéma dit pourquoi.
 */
import type { ComponentProps } from 'react';
import { AnnuaireView } from './AnnuaireView.js';
import { InfoButton } from './Chrome.js';
import { ProcessMap } from './ProcessMap.js';
import type { BoardProject } from './types.js';

function EnClair(): JSX.Element {
  return (
    <section className="card">
      <h3>
        En clair{' '}
        <InfoButton text="Fiche : une idée groomée jusqu'à être prête. Sprint : la construction d'un lot de fiches. Règles : ce que lisent les skills et les agents." />
      </h3>
      <div className="bd pc-pad">
        <p className="pc-clair">
          Mega-city est une méthode pour faire avancer un produit avec des agents. Tout part d'une <b>fiche</b> (une idée groomée jusqu'à être
          prête). Un <b>sprint</b> la construit : le skill /ezk-sprint convoque des agents (architecte, QA, dev, relecteur), passe la gate locale,
          puis une revue adverse rend GO ou NO-GO avant l'intégration sur la branche principale. Au-dessus, /ezk-product-build enchaîne les
          sprints tout seul et ne s'arrête que pour les décisions qui te reviennent ; une <b>loi</b> (des règles lues par les skills et les agents)
          encadre le tout.
        </p>
      </div>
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
  /** Ce que l'Annuaire ouvre : sa carte, son catalogue, la loi, la page d'un objet. */
  annuaire: Omit<ComponentProps<typeof AnnuaireView>, 'project'>;
  /** L'onglet ouvert ; la page qui l'héberge le garde, pour que le fil d'Ariane et les liens le suivent. */
  tab: ProcessTab;
  onTabChange: (tab: ProcessTab) => void;
  /** Le schéma du déroulé : son zoom à l'ouverture, son suivi, et les pages qu'ouvre le panneau d'étape. */
  deroule: Omit<ComponentProps<typeof ProcessMap>, 'project'>;
}

/** Le déroulé : « En clair » et le schéma, rien d'autre (fiche 20261209070145541). */
function Deroule({ project, deroule }: Pick<ProcessViewProps, 'project' | 'deroule'>): JSX.Element {
  return (
    <>
      <EnClair />
      <ProcessMap project={project} {...deroule} />
    </>
  );
}

export function ProcessView({ project, annuaire, tab, onTabChange, deroule }: ProcessViewProps): JSX.Element {
  return (
    <>
      <div className="vh">
        <h2>Process</h2>
        <InfoButton text="Le flux de la méthode : d'une idée en fiche jusqu'à la livraison, avec le compte des fiches par phase du schéma." />
      </div>
      <div className="tabs tabbar" role="tablist" aria-label="Onglets de Process">
        {PROCESS_TABS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : undefined} onClick={() => onTabChange(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'deroule' ? (
        <Deroule project={project} deroule={deroule} />
      ) : (
        <AnnuaireView project={project} {...annuaire} />
      )}
    </>
  );
}
