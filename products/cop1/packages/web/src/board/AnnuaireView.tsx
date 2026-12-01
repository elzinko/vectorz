/**
 * L'Annuaire de la méthode (fiche 20261128093846629) : le rayon de bibliothèque de la méthode, tout ce
 * qui existe — compétences, agents, règles, profils, commandes, glossaire. La Loi, elle, ne montre que
 * ce qui s'applique au projet. La page LIT ce que la méthode publie (`ezk help --json`, `ezk law show
 * --json`, `ezk glossaire show --json`) : rien n'est inventé, une donnée absente dit « non publié ».
 */
import { type ReactNode, useEffect, useState } from 'react';
import { AgentsTab, CommandsTab, GlossaryTab, ProfilesTab, RulesTab, SkillsTab } from './AnnuaireTabs.js';
import { HELP_READING, type HelpCommand, type HelpData, LAW_READING, NON_PUBLIE, commandName, ecritTexte, warnings } from './annuaireModel.js';
import { PageHead } from './Chrome.js';
import { GLOSSAIRE_READING, type GlossaireData } from './glossaireModel.js';
import type { LawData } from './lawModel.js';
import type { ObjetRef } from './objetModel.js';
import type { BoardProject } from './types.js';
import { type ContractState, useDaemonContract } from './useDaemonContract.js';

const TABS = ['skills', 'agents', 'regles', 'profils', 'commandes', 'glossaire'] as const;
type TabId = (typeof TABS)[number];
const TAB_LABEL: Record<TabId, string> = {
  skills: 'Compétences',
  agents: 'Agents',
  regles: 'Règles',
  profils: 'Profils',
  commandes: 'Commandes',
  glossaire: 'Glossaire',
};

const ANNUAIRE_INFO =
  "Les définitions de la méthode mega-city : ce qu'est chaque compétence, agent, règle, profil, commande, terme. Rien ne se règle ici : ce qui s'applique à un projet se lit sur la page Loi du projet.";
const SANTE_INFO = 'Santé de la méthode, pour qui entretient la méthode. Un clic ouvre la liste.';

interface DialogProps {
  label: string;
  /** La pastille de type, avant le titre (« commande »). */
  kind?: string;
  /** Une courte phrase grise après le titre. */
  aside?: string;
  onClose: () => void;
  children: ReactNode;
  foot?: ReactNode;
}

/** Une fenêtre à la façon de la maquette : fermée par Échap, par « × » ou par un clic sur le fond. */
function Dialog({ label, kind, aside, onClose, children, foot }: DialogProps): JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="ann-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ann-modal" role="dialog" aria-modal="true" aria-label={label}>
        <div className="ann-mh">
          {kind && <span className="chip nt">{kind}</span>}
          <h4>{label}</h4>
          {aside && <span className="note">{aside}</span>}
          <button type="button" className="ann-mclose" aria-label="Fermer" title="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
        {foot && <div className="ann-mf">{foot}</div>}
      </div>
    </div>
  );
}

function CommandDialog({ command, onClose }: { command: HelpCommand; onClose: () => void }): JSX.Element {
  return (
    <Dialog label={`ezk ${commandName(command)}`} kind="commande" onClose={onClose}>
      <dl className="kv kvm">
        <dt>Domaine · verbe</dt>
        <dd>{command.verbe ? `${command.domaine} · ${command.verbe}` : command.domaine}</dd>
        <dt>Ce qu'elle fait</dt>
        <dd>{command.enClair}</dd>
        <dt>Script lancé</dt>
        <dd>
          <span className="cmd">{command.script}</span>
        </dd>
        <dt>Écrit le projet</dt>
        <dd>{ecritTexte(command)}</dd>
        {command.deprecie && (
          <>
            <dt>Nouveau nom</dt>
            <dd>{command.deprecie}</dd>
          </>
        )}
        <dt>Citée par</dt>
        <dd>{NON_PUBLIE}</dd>
      </dl>
    </Dialog>
  );
}

function HealthDialog({ law, onClose, onOpenRules }: { law: LawData | null; onClose: () => void; onOpenRules: () => void }): JSX.Element {
  const list = warnings(law);
  return (
    <Dialog
      label="Santé de la méthode"
      aside={`${list.length} avertissement${list.length > 1 ? 's' : ''} · pour qui entretient la méthode`}
      onClose={onClose}
      foot={
        <span className="note">
          Contrôle du graphe de la méthode (ezk graph check) : {NON_PUBLIE}. Ces lignes se recalculent à chaque lecture, rien n'est écrit à la main.
        </span>
      }
    >
      <div className="ann-mb">
        {list.map((w) => (
          <div key={w.id} className="check">
            <i aria-hidden="true" />
            <button type="button" className="cmdlink plain" onClick={onOpenRules}>
              {w.text}
            </button>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

const waiting = (state: ContractState<unknown>, what: string): JSX.Element => (
  <section className="card tabpanel" aria-label={what}>
    <div className="row">
      <span className="ttl" role="status">
        {state.kind === 'unavailable' ? `${what} : ${NON_PUBLIE} (${state.reason})` : `${what} : en cours de lecture`}
      </span>
    </div>
  </section>
);

interface AnnuaireViewProps {
  project: BoardProject;
  onOpenGraph: () => void;
  onOpenCatalogue: () => void;
  onOpenLaw: () => void;
  onOpenObjet: (ref: ObjetRef) => void;
  /** La catégorie de règles sur laquelle l'onglet Règles s'ouvre d'emblée ; absente = l'Annuaire s'ouvre sur les compétences. */
  initialRulesCategorie?: string;
}

export function AnnuaireView({ project, onOpenGraph, onOpenCatalogue, onOpenLaw, onOpenObjet, initialRulesCategorie }: AnnuaireViewProps): JSX.Element {
  const helpState = useDaemonContract<HelpData>(project.name, HELP_READING);
  const lawState = useDaemonContract<LawData>(project.name, LAW_READING);
  const glossaireState = useDaemonContract<GlossaireData>(project.name, GLOSSAIRE_READING);
  const [tab, setTab] = useState<TabId>(initialRulesCategorie === undefined ? 'skills' : 'regles');
  const [command, setCommand] = useState<HelpCommand | null>(null);
  const [healthOpen, setHealthOpen] = useState(false);

  const help = helpState.kind === 'ok' ? helpState.contract : null;
  const law = lawState.kind === 'ok' ? lawState.contract : null;
  const glossaire = glossaireState.kind === 'ok' ? glossaireState.contract : null;
  const counts: Record<TabId, number | null> = {
    skills: help?.skills.length ?? null,
    agents: help?.agents.length ?? null,
    regles: law?.regles.length ?? null,
    profils: law ? law.objets.filter((o) => o.type === 'profile').length : null,
    commandes: help?.commandes.length ?? null,
    glossaire: glossaire?.termes.length ?? null,
  };
  const alerts = warnings(law);

  const body = (): JSX.Element => {
    if (tab === 'glossaire') return glossaire ? <GlossaryTab glossaire={glossaire} /> : waiting(glossaireState, TAB_LABEL[tab]);
    if (tab === 'regles' || tab === 'profils') {
      if (!law) return waiting(lawState, TAB_LABEL[tab]);
      return tab === 'regles' ? <RulesTab law={law} projectName={project.name} onOpenLaw={onOpenLaw} onOpenObjet={onOpenObjet} initialCategorie={initialRulesCategorie} /> : <ProfilesTab law={law} projectName={project.name} />;
    }
    if (!help) return waiting(helpState, TAB_LABEL[tab]);
    if (tab === 'skills') return <SkillsTab help={help} law={law} onOpenObjet={onOpenObjet} />;
    if (tab === 'agents') return <AgentsTab help={help} law={law} projectName={project.name} onOpenObjet={onOpenObjet} />;
    return <CommandsTab help={help} onOpen={setCommand} />;
  };

  return (
    <>
      <PageHead title="Annuaire de la méthode mega-city" info={ANNUAIRE_INFO}>
        <div className="sp">
          {alerts.length > 0 && (
            <button type="button" className="warnpill" title={SANTE_INFO} onClick={() => setHealthOpen(true)}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3 2.5 20h19z" />
                <path d="M12 9v5" />
                <path d="M12 17.5v.5" />
              </svg>
              <b>{alerts.length}</b> avertissement{alerts.length > 1 ? 's' : ''}
            </button>
          )}
          <button type="button" className="btn ghost sm" onClick={onOpenGraph}>
            Carte de la méthode
          </button>
          <button type="button" className="btn ghost sm" onClick={onOpenCatalogue}>
            Catalogue des recettes
          </button>
        </div>
      </PageHead>

      <div className="tabs tabbar" role="tablist" aria-label="Onglets de l'Annuaire">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : undefined} onClick={() => setTab(id)}>
            {counts[id] === null ? TAB_LABEL[id] : `${TAB_LABEL[id]} · ${counts[id]}`}
          </button>
        ))}
      </div>

      {body()}

      {command && <CommandDialog command={command} onClose={() => setCommand(null)} />}
      {healthOpen && (
        <HealthDialog
          law={law}
          onClose={() => setHealthOpen(false)}
          onOpenRules={() => {
            setHealthOpen(false);
            setTab('regles');
          }}
        />
      )}
    </>
  );
}
