/**
 * Les pages d'un objet de la loi (fiche 20261128093846655) : « Un skill », « Un agent », « Une règle ».
 * La page LIT ce que la méthode publie (`ezk help --json`, `ezk law show --json`, la config du
 * projet) : une carte dont la donnée manque dit « non publié », jamais une valeur inventée. Les objets
 * se lient entre eux : une règle mène à ses compétences et agents, et inversement.
 */
import type { ReactNode } from 'react';
import { HELP_READING, type HelpData, LAW_READING, NON_PUBLIE, EFFET_LABEL, litSesReglesTexte } from './annuaireModel.js';
import { InfoButton, PageHead } from './Chrome.js';
import { levelWords } from './configModel.js';
import { openable } from './clickable.js';
import { GRAPH_READING, type GraphCheck } from './graphCheck.js';
import { FileRow, type OpenFile } from './FileView.js';
import { EMPTY_FILTERS, STAGE_LABEL, applyCriteria, buildRows } from './fichesListModel.js';
import type { FichesOpen } from './FichesView.js';
import { markdownDocument } from './markdownDocument.js';
import { CommandHint } from './PlanBits.js';
import { PROCESS_GESTES } from './pluginModel.js';
import { ConvoqueComposeLance, ConvoquePar, PlaceDansLaMethode } from './PlaceInMethod.js';
import { type DorData, isDorData, isRegleObjet } from './onDemandModel.js';
import { type OnDemandState, dorUrl, lawObjectUrl, useOnDemand } from './useOnDemand.js';
import { type LawData, type LawRule, type LigneLoi, type Porte, loisQuiPortent, titreClair } from './lawModel.js';
import { TITRE_SANS_REPERE, aDesSections, decoupeRegle } from './ruleSections.js';
import {
  PAQUET_DOD,
  type ObjetRef,
  acteurRef,
  agentDe,
  agentRef,
  appliqueursDe,
  appliqueursDeToutes,
  comptesDod,
  regleDe,
  regleRef,
  reglesAppliquees,
  reglesDod,
  reglesVerifiees,
  revueAdverseTexte,
  skillDe,
  verificateursDe,
  verificateursDeToutes,
} from './objetModel.js';
import type { BoardProject } from './types.js';
import { PROCESS_READING, type ProcessEtape, type ProcessShow } from './processShow.js';
import { type ContractState, useDaemonContract } from './useDaemonContract.js';

interface ObjetViewProps {
  project: BoardProject;
  objet: ObjetRef;
  onOpen: (ref: ObjetRef) => void;
  /** Ouvre la page d'un fichier Markdown de la méthode. Absent : le chemin s'écrit sans bouton. */
  onOpenFile?: OpenFile;
  /** Ouvre la page Règles sur un paquet (le lien de la page DoD). */
  onOpenLaw: (paquet: string) => void;
  /** Ouvre la liste des fiches, déjà filtrée (le lien de la page DoR). */
  onSeeFiches: (open: FichesOpen) => void;
  /** Ouvre la page Configuration (le lien de la page d'un agent). */
  onOpenConfig: () => void;
  /** Ouvre l'écran Process (le lien des trois cartes « où ça joue dans le process »). */
  onOpenProcess: () => void;
}

type Open = (ref: ObjetRef) => void;

export function Card({ title, info, children }: { title: string; info: string; children: ReactNode }): JSX.Element {
  return (
    <section className="card opage" aria-label={title}>
      <h3>
        {title} <InfoButton text={info} />
      </h3>
      {children}
    </section>
  );
}

/** Une ligne « libellé · valeur » à bordure, comme dans Configuration (DoD, DoR). */
function Fact({ lab, children }: { lab: string; children: ReactNode }): JSX.Element {
  return (
    <div className="srow">
      <span className="lab">{lab}</span>
      <span className="val">{children}</span>
    </div>
  );
}

/** La liste « libellé · valeur » de la maquette (compétence, agent, règle) : un `dl` à deux colonnes. */
function Facts({ children }: { children: ReactNode }): JSX.Element {
  return <dl className="kv kvm">{children}</dl>;
}

function KvFact({ lab, children }: { lab: string; children: ReactNode }): JSX.Element {
  return (
    <>
      <dt>{lab}</dt>
      <dd>{children}</dd>
    </>
  );
}

export const NonPublie = (): JSX.Element => <span className="note">{NON_PUBLIE}</span>;

/** La couleur de pastille d'un objet : bleu clair pour une compétence, sable pour un agent, vert pour une règle. */
const CHIP_OF: Record<string, string> = { skill: 'sk', agent: 'ag', regle: 'rg' };

function Link({ to, onOpen, children }: { to: ObjetRef; onOpen: Open; children: ReactNode }): JSX.Element {
  return (
    <button type="button" className={`chip ${CHIP_OF[to.kind] ?? 'nt'}`} onClick={() => onOpen(to)}>
      {children}
    </button>
  );
}

/** Une liste de pastilles ; « — » quand la liste est vide. La virgule reste dans le texte, invisible, pour la lecture à voix haute. */
function LinkList({ items }: { items: { key: string; node: ReactNode }[] }): JSX.Element {
  if (items.length === 0) return <>—</>;
  return (
    <span className="inl">
      {items.map((it, i) => (
        <span key={it.key} className="inl-item">
          {i > 0 && <span className="sep">, </span>}
          {it.node}
        </span>
      ))}
    </span>
  );
}

/** Un skill ou un agent cité par `skill:<id>` / `agent:<id>` : une pastille, ou son nom nu sans préfixe connu. */
function acteurLink(objet: string, onOpen: Open): { key: string; node: ReactNode } {
  const ref = acteurRef(objet);
  return { key: objet, node: ref ? <Link to={ref} onOpen={onOpen}>{ref.label}</Link> : objet };
}

/** Les règles en lignes cliquables, la pastille de niveau à droite : toute la ligne ouvre la règle. */
function RulesTable({ rules, label, onOpen }: { rules: LawRule[]; label: string; onOpen: Open }): JSX.Element {
  if (rules.length === 0) return <p className="faint note-pad">Aucune règle.</p>;
  return (
    <div className="tblwrap">
      <table className="tbl rowlist" aria-label={label}>
        <thead>
          <tr>
            <th>Règle</th>
            <th>Portée</th>
            <th>Niveau</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.id} {...openable(() => onOpen(regleRef(r)), titreClair(r))}>
              <td className="ttlcell">
                {titreClair(r)}
              </td>
              <td className="note">{EFFET_LABEL[r.portee]}</td>
              <td className="lvl">
                <span className={r.niveau === 'MUST' ? 'chip must' : 'chip should'}>{r.niveau}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Les règles d'un skill ou d'un agent : un tableau, ou « non publié » quand la loi ne les donne pas. */
function RulesCard({ title, info, rules, onOpen }: { title: string; info: string; rules: LawRule[] | null; onOpen: Open }): JSX.Element {
  return (
    <Card title={title} info={info}>
      {rules === null ? <NonPublie /> : <RulesTable rules={rules} label={title} onOpen={onOpen} />}
    </Card>
  );
}

const PROCESS_INFO = 'Source : ezk process show --json (skills[].etapes : titre, agents, règles).';

/** Une étape du process, avec le skill qui la porte. */
export interface EtapeDuSkill {
  skill: string;
  etape: ProcessEtape;
}

const etapesDe = (process: ProcessShow): EtapeDuSkill[] => process.skills.flatMap((s) => s.etapes.map((etape) => ({ skill: s.id, etape })));

/** Les étapes du skill affiché : « n · titre ». */
const etapesDuSkill = (process: ProcessShow, id: string): EtapeDuSkill[] => etapesDe(process).filter((e) => e.skill === id);

/** Les étapes dont `agents` cite l'identifiant nu de l'agent (`ezk-dev`, pas `agent:ezk-dev`). */
export const etapesDeLAgent = (process: ProcessShow, id: string): EtapeDuSkill[] => etapesDe(process).filter((e) => e.etape.agents.includes(id));

/** Les étapes dont `regles` cite l'identifiant exact de la règle. */
const etapesDeLaRegle = (process: ProcessShow, id: string): EtapeDuSkill[] => etapesDe(process).filter((e) => e.etape.regles.includes(id));

/** Les étapes dont `regles` cite au moins une des règles données (les règles du paquet dod, par exemple). */
const etapesDesRegles = (process: ProcessShow, ids: string[]): EtapeDuSkill[] => etapesDe(process).filter((e) => e.etape.regles.some((r) => ids.includes(r)));

/** Les étapes d'ezk-backlog qui préparent une fiche et la passent « prête » : le grooming et la prête. */
const ETAPES_DOR = ['groomer', 'prete'];
const etapesDeLaDor = (process: ProcessShow): EtapeDuSkill[] => etapesDuSkill(process, 'ezk-backlog').filter((e) => ETAPES_DOR.includes(e.etape.id));

/** Les commandes et les agents de ces étapes : ce qui remplit la DoR, tel que le process le publie. */
const acteursDesEtapes = (etapes: EtapeDuSkill[]): string[] => [...new Set(etapes.flatMap((e) => [...e.etape.commandes, ...e.etape.agents]))];

/** Une valeur lue dans `process show` : « lecture… », la raison d'un process indisponible, ou la donnée. */
function ProcessLu({ state, children }: { state: ContractState<ProcessShow>; children: (process: ProcessShow) => ReactNode }): JSX.Element {
  if (state.kind === 'loading') return <span className="note">lecture…</span>;
  if (state.kind === 'unavailable') return <span className="note">process indisponible : {state.reason}</span>;
  return <>{children(state.contract)}</>;
}

/** Une carte « où ça joue dans le process » : lit `process show`, liste les étapes, un seul lien vers Process. */
function ProcessPlaces({ projet, title, pick, avecSkill, vide, onOpenProcess }: { projet: string; title: string; pick: (process: ProcessShow) => EtapeDuSkill[]; avecSkill: boolean; vide: string; onOpenProcess: () => void }): JSX.Element {
  const state = useDaemonContract<ProcessShow>(projet, PROCESS_READING);
  return (
    <Card title={title} info={PROCESS_INFO}>
      {state.kind === 'loading' && <p className="note note-pad">lecture…</p>}
      {state.kind === 'unavailable' && <p className="note note-pad">process indisponible : {state.reason}</p>}
      {state.kind === 'ok' && <ProcessPlacesList etapes={pick(state.contract)} avecSkill={avecSkill} vide={vide} />}
      <div className="cardline">
        <button type="button" className="linkbtn inlink" onClick={onOpenProcess}>
          Voir le process →
        </button>
      </div>
    </Card>
  );
}

function ProcessPlacesList({ etapes, avecSkill, vide }: { etapes: EtapeDuSkill[]; avecSkill: boolean; vide: string }): JSX.Element {
  if (etapes.length === 0) return <p className="note note-pad">{vide}</p>;
  return (
    <ul className="cardline proc-places">
      {etapes.map(({ skill, etape }) => (
        <li key={`${skill}:${etape.id}`}>
          {avecSkill && <>{skill} · </>}
          {etape.num} · {etape.titre}
        </li>
      ))}
    </ul>
  );
}
export const NON_CITE = 'non cité dans le process';

function ActeursCites({ acteurs }: { acteurs: string[] }): JSX.Element {
  if (acteurs.length === 0) return <span className="note">{NON_CITE}</span>;
  return (
    <>
      {acteurs.map((a) => (
        <span key={a} className="chip nt">
          {a}
        </span>
      ))}
    </>
  );
}

const SOURCE_REGLES_ACTEUR = 'Source : ezk law show --json (objets[] : regles).';

function SkillPage({ id, projet, help, law, onOpen, onOpenFile, onOpenProcess }: { id: string; projet: string; help: HelpData | null; law: LawData | null; onOpen: Open; onOpenFile?: OpenFile; onOpenProcess: () => void }): JSX.Element {
  const skill = skillDe(help, id);
  const objet = law?.objets.find((o) => o.id === `skill:${id}`);
  const aussiAgent = agentDe(help, id) !== undefined;
  const graph = useDaemonContract<GraphCheck>(projet, GRAPH_READING);
  return (
    <>
      <PageHead title={<span className="chip sk big">/{id}</span>}>
        <span className="chip nt">compétence · commande de chat</span>
      </PageHead>
      <Card title="Carte d'identité" info="Source : ezk help --json (skills[].description) et ezk law show --json (objets[] : litSesRegles).">
        <Facts>
          <KvFact lab="Ce qu'elle fait">{skill ? skill.description : <NonPublie />}</KvFact>
          <KvFact lab="Lit ses règles au démarrage">{objet ? (objet.litSesRegles ? 'oui' : 'non') : <NonPublie />}</KvFact>
          {aussiAgent && (
            <KvFact lab="Aussi un agent">
              <Link to={agentRef(id)} onOpen={onOpen}>
                {id}
              </Link>
            </KvFact>
          )}
        </Facts>
        <FileRow path={skill?.fichier} base="methode" onOpenFile={onOpenFile} />
      </Card>
      <ProcessPlaces projet={projet} title="Sa rangée du process" pick={(p) => etapesDuSkill(p, id)} avecSkill={false} vide="cette compétence n’a pas d’étape dans le process publié" onOpenProcess={onOpenProcess} />
      <div className="plgrid">
        <ConvoqueComposeLance graph={graph} id={id} law={law} onOpen={onOpen} />
        <PlaceDansLaMethode graph={graph} id={id} law={law} onOpen={onOpen} />
        <RulesCard title="Règles appliquées" info={SOURCE_REGLES_ACTEUR} rules={reglesAppliquees(law, 'skill', id)} onOpen={onOpen} />
      </div>
    </>
  );
}

/** Le modèle d'un agent dans ce projet, tel que la méthode le résout (`ezk config show --json`). */
function modeleDansLeProjet(project: BoardProject, id: string): ReactNode {
  const resolved = project.config?.agents?.find((a) => a.agent === id);
  if (!resolved) return <NonPublie />;
  if ('error' in resolved) return `config invalide : ${resolved.error}`;
  // Les mots du niveau et de l'effort viennent du contrat (`niveaux`) : l'écran n'en écrit aucun.
  const mots = levelWords(project.config?.niveaux, resolved.tier, resolved.effort);
  return `${resolved.model} · niveau ${mots.niveau} · effort ${mots.effort}`;
}

/** Le niveau de l'agent est-il affiché ? Seulement quand la méthode le résout sans erreur pour ce projet. */
const niveauPublie = (project: BoardProject, id: string): boolean => {
  const resolved = project.config?.agents?.find((a) => a.agent === id);
  return resolved !== undefined && !('error' in resolved);
};

function AgentPage({ id, project, help, law, onOpen, onOpenFile, onOpenConfig, onOpenProcess }: { id: string; project: BoardProject; help: HelpData | null; law: LawData | null; onOpen: Open; onOpenFile?: OpenFile; onOpenConfig: () => void; onOpenProcess: () => void }): JSX.Element {
  const agent = agentDe(help, id);
  const objet = law?.objets.find((o) => o.id === `agent:${id}`);
  const verifiees = reglesVerifiees(law, id);
  const graph = useDaemonContract<GraphCheck>(project.name, GRAPH_READING);
  return (
    <>
      <PageHead title={<span className="chip ag big">{id}</span>}>
        <span className="chip nt">agent</span>
      </PageHead>
      <Card title="Carte d'identité" info="Source : ezk help --json (agents[]), ezk config show --json (agents[]) et ezk law show --json (objets[] : litSesRegles).">
        <Facts>
          <KvFact lab="Rôle">{agent ? agent.description : <NonPublie />}</KvFact>
          <KvFact lab={`Sur ${project.name}`}>
            {modeleDansLeProjet(project, id)}
            {niveauPublie(project, id) && (
              <>
                {' '}
                <button type="button" className="linkbtn inlink" onClick={onOpenConfig}>
                  Réglé dans Configuration
                </button>
              </>
            )}
          </KvFact>
          <KvFact lab="Lit ses règles au démarrage">
            {objet ? litSesReglesTexte(objet.litSesRegles, (reglesAppliquees(law, 'agent', id) ?? []).length) : <NonPublie />}
          </KvFact>
        </Facts>
        <FileRow path={agent?.fichier} base="methode" onOpenFile={onOpenFile} />
      </Card>
      <ProcessPlaces projet={project.name} title="Où il intervient dans le process" pick={(p) => etapesDeLAgent(p, id)} avecSkill vide="aucune étape publiée ne le cite" onOpenProcess={onOpenProcess} />
      <div className="plgrid">
      <RulesCard title="Règles qu'il applique" info={SOURCE_REGLES_ACTEUR} rules={reglesAppliquees(law, 'agent', id)} onOpen={onOpen} />
      <Card title="Règles qu'il vérifie" info="Source : ezk law show --json (regles[].verifieePar).">
        {verifiees === null ? (
          <NonPublie />
        ) : (
          <>
            <p className="note note-pad">
              {verifiees.length} règle{verifiees.length > 1 ? 's' : ''} le nomm{verifiees.length > 1 ? 'ent' : 'e'} « vérifiée par »
            </p>
            <RulesTable rules={verifiees} label="Règles qu'il vérifie" onOpen={onOpen} />
          </>
        )}
      </Card>
      </div>
      <ConvoquePar graph={graph} id={id} law={law} onOpen={onOpen} />
    </>
  );
}

/** « non publié », suivi de la raison que le serveur local donne : la carte ne reste jamais muette. */
export function NonPublieParce({ reason }: { reason: string }): JSX.Element {
  return (
    <>
      <NonPublie /> <span className="note">· {reason}</span>
    </>
  );
}

/**
 * Le texte rendu en Markdown, en sections titrées quand il porte des repères connus (« En clair »,
 * « Mesure »…). Une ouverture sans repère prend le titre que lui donne la maquette ; un morceau sans repère
 * plus bas suit la section qui le précède, sans titre : il porte souvent son propre libellé (« Preuve mince. »).
 * Sans aucun repère, le texte reste d'un seul bloc ; rien n'est réécrit.
 */
function RuleSections({ texte }: { texte: string }): JSX.Element {
  const segments = decoupeRegle(texte);
  if (!aDesSections(segments)) return <div className="bd md-doc in-card">{markdownDocument(texte)}</div>;
  return (
    <div className="bd md-doc in-card rule-sections">
      {segments.map((s, i) => {
        const titre = s.titre ?? (i === 0 ? TITRE_SANS_REPERE : null);
        return titre === null ? (
          <div key={i}>{markdownDocument(s.corps)}</div>
        ) : (
          <div key={i} className="rule-sec">
            <h4>{titre}</h4>
            {markdownDocument(s.corps)}
          </div>
        );
      })}
    </div>
  );
}

/** Le texte de la règle, tel que la méthode le publie (`ezk law show regle:<id> --json`), rendu en Markdown. */
function RuleText({ projet, id }: { projet: string; id: string }): JSX.Element {
  const state = useOnDemand(lawObjectUrl(projet, 'regle', id), 'objet', isRegleObjet);
  if (state.kind === 'ok' && state.value.texte.trim() !== '') return <RuleSections texte={state.value.texte} />;
  if (state.kind === 'ok') return <NonPublieParce reason="le texte de cette règle est vide" />;
  if (state.kind === 'unavailable') return <NonPublieParce reason={state.reason} />;
  return (
    <span className="note" role="status">
      lecture du texte…
    </span>
  );
}

const LOI_LIBELLE: Record<LigneLoi['nom'], string> = { globale: 'loi globale', projet: 'loi du projet' };
const PORTE_TEXTE: Record<Exclude<Porte, 'non publié'>, string> = { oui: 'la porte', non: 'ne la porte pas' };

/** Les deux lois d'une règle : chemin court, installée ou absente, la porte ou non. Rien n'est deviné. */
function LoisQuiLaPortent({ law, rule }: { law: LawData | null; rule: LawRule }): JSX.Element {
  return (
    <ul className="loi-list" aria-label="Lois qui la portent">
      {loisQuiPortent(law?.lois, rule).map((loi) => (
        <li key={loi.nom}>
          <span className="chip nt">{LOI_LIBELLE[loi.nom]}</span>
          {loi.chemin === null ? <NonPublie /> : <span className="cmd">{loi.chemin}</span>}
          <span className="note"> · </span>
          {loi.installee === null ? <NonPublie /> : <span className="note">{loi.installee ? 'installée' : 'absente'}</span>}
          <span className="note"> · </span>
          {loi.porte === 'non publié' ? <NonPublie /> : <span className="note">{PORTE_TEXTE[loi.porte]}</span>}
        </li>
      ))}
    </ul>
  );
}

function RulePage({ id, projet, law, onOpen, onOpenProcess }: { id: string; projet: string; law: LawData | null; onOpen: Open; onOpenProcess: () => void }): JSX.Element {
  const rule = regleDe(law, id);
  if (!rule) {
    return (
      <>
        <PageHead title={id} />
        <Card title="En-tête" info="Source : ezk law show --json (regles[]).">
          <NonPublie />
        </Card>
      </>
    );
  }
  return (
    <>
      <PageHead title={titreClair(rule)}>
        <span className={rule.niveau === 'MUST' ? 'chip must' : 'chip should'}>{rule.niveau}</span>
        <span className="chip nt">
          règle · <span>{rule.id}</span>
        </span>
      </PageHead>
      <Card title="En-tête" info="Source : ezk law show --json (regles[] : id, titre, niveau, categorie, portee, fichier, bundles, profils ; lois).">
        <Facts>
          <KvFact lab="Portée">
            <span className={rule.portee === 'partout' ? 'chip done' : 'chip idea'}>{EFFET_LABEL[rule.portee]}</span>
          </KvFact>
          <KvFact lab="Lois qui la portent">
            <LoisQuiLaPortent law={law} rule={rule} />
          </KvFact>
          <KvFact lab="Paquets">
            {rule.bundles.length === 0
              ? '—'
              : rule.bundles.map((b) => (
                  <span key={b} className="chip pk">
                    {b}
                  </span>
                ))}
          </KvFact>
          <KvFact lab="Profils">{rule.profils.join(', ') || '—'}</KvFact>
          <KvFact lab="Catégorie">{rule.categorie}</KvFact>
          <KvFact lab="Fichier">
            <span className="cmd">{rule.fichier}</span>
          </KvFact>
        </Facts>
      </Card>
      <Card title="Le texte" info="Source : ezk law show regle:<id> --json (texte). Une méthode plus ancienne, ou une commande en échec : « non publié », avec la raison.">
        <RuleText projet={projet} id={id} />
      </Card>
      <div className="grid2">
        <Card title="Appliquée par" info="Source : ezk law show --json (regles[].appliqueePar).">
          <div className="cardline">
            <LinkList items={appliqueursDe(rule).map((o) => acteurLink(o, onOpen))} />
          </div>
        </Card>
        <Card title="Vérifiée par" info="Source : ezk law show --json (regles[].verifieePar).">
          <div className="cardline">
            <LinkList items={verificateursDe(rule).map((a) => acteurLink(`agent:${a}`, onOpen))} />
          </div>
        </Card>
      </div>
      <ProcessPlaces projet={projet} title="Où elle joue dans le process" pick={(p) => etapesDeLaRegle(p, id)} avecSkill vide="cette règle n’est rattachée à aucune étape publiée" onOpenProcess={onOpenProcess} />
    </>
  );
}

function DodPage({ project, law, onOpen, onOpenLaw }: { project: BoardProject; law: LawData | null; onOpen: Open; onOpenLaw: (paquet: string) => void }): JSX.Element {
  const regles = law ? reglesDod(law) : null;
  const processState = useDaemonContract<ProcessShow>(project.name, PROCESS_READING);
  const revue = revueAdverseTexte(project.config?.adverseReview);
  return (
    <>
      <PageHead title="DoD — ce que « fini » veut dire">{regles && <span className="note">{comptesDod(regles)}</span>}
        <div className="sp">
          <button type="button" className="btn ghost sm" onClick={() => onOpenLaw(PAQUET_DOD)}>
            Le paquet {PAQUET_DOD} dans les Règles →
          </button>
        </div>
      </PageHead>
      <Card title="Les règles" info="Source : ezk law show --json (regles[] dont bundles contient dod : niveau, portée, verifieePar).">
        {regles === null ? (
          <NonPublie />
        ) : regles.length === 0 ? (
          <p className="faint">La méthode ne publie aucune règle dans le paquet dod.</p>
        ) : (
          <div className="tblwrap">
            <table className="tbl" aria-label="Règles du paquet dod">
              <thead>
                <tr>
                  <th>Règle</th>
                  <th>Niveau</th>
                  <th>Portée</th>
                  <th>Vérifiée par</th>
                </tr>
              </thead>
              <tbody>
                {regles.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={regleRef(r)} onOpen={onOpen}>
                        {titreClair(r)}
                      </Link>
                    </td>
                    <td>
                      <span className={r.niveau === 'MUST' ? 'chip must' : 'chip should'}>{r.niveau}</span>
                    </td>
                    <td>{EFFET_LABEL[r.portee]}</td>
                    <td>
                      <LinkList items={verificateursDe(r).map((a) => acteurLink(`agent:${a}`, onOpen))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="grid2">
      <Card title="Qui l'applique, qui la contrôle" info="Source : ezk law show --json (regles[] : appliqueePar, verifieePar) et ezk process show --json (skills[].etapes[].regles : les étapes qui citent une règle du paquet dod).">
        <Fact lab="Appliquée par">{regles ? <LinkList items={appliqueursDeToutes(regles).map((o) => acteurLink(o, onOpen))} /> : <NonPublie />}</Fact>
        <Fact lab="Contrôlée par">{regles ? <LinkList items={verificateursDeToutes(regles).map((a) => acteurLink(`agent:${a}`, onOpen))} /> : <NonPublie />}</Fact>
        <Fact lab="Étape du process">
          {regles ? (
            <ProcessLu state={processState}>{(p) => <ProcessPlacesList etapes={etapesDesRegles(p, regles.map((r) => r.id))} avecSkill vide={NON_CITE} />}</ProcessLu>
          ) : (
            <NonPublie />
          )}
        </Fact>
      </Card>
      <Card title="Dans ce projet" info="Source : ezk config show --json (revue adverse). Le dernier verdict de revue n'est pas publié.">
        <Fact lab="Revue adverse">{revue ?? <NonPublie />}</Fact>
        <Fact lab="Dernier verdict">
          <NonPublie />
        </Fact>
        <Fact lab="Modifiable ici">non : cette page lit, une règle change par une rétro</Fact>
      </Card>
      </div>
    </>
  );
}

/** Les fiches du plan : « non publié » tant que la méthode n'a pas rendu le plan du projet. */
const planPublie = (project: BoardProject): boolean => !project.plan || project.plan.state === 'ok';

const DOR_INFO =
  'Definition of Ready : la porte « prête ». Le grooming remplit ces cases ; le gate « ready » refuse tant qu’il en manque une. Le script vérifie le mécanique, l’agent juge le fond. Source : ezk dor show --json.';

/** « 3 critères du socle + dépendances · 0 ajouté par vectorz » : comptée sur les deux listes que la page affiche. */
export function comptesDor(dor: DorData, projet: string): string {
  const toutes = dor.socle.filter((c) => !c.condition);
  const sousCondition = dor.socle.filter((c) => c.condition).map((c) => c.critere);
  const socle = `${toutes.length} critère${toutes.length > 1 ? 's' : ''} du socle${sousCondition.length > 0 ? ` + ${sousCondition.join(', ')}` : ''}`;
  return `${socle} · ${dor.ajouts.length} ajouté${dor.ajouts.length > 1 ? 's' : ''} par ${projet}`;
}

/** Le contenu d'une carte de la « prête » : lecture en cours, « non publié » avec la raison, ou la donnée. */
function DorLue({ state, children }: { state: OnDemandState<DorData>; children: (dor: DorData) => ReactNode }): JSX.Element {
  if (state.kind === 'ok') return <>{children(state.value)}</>;
  if (state.kind === 'unavailable') return <NonPublieParce reason={state.reason} />;
  return (
    <span className="note" role="status">
      lecture de la DoR…
    </span>
  );
}

function DorSocle({ dor }: { dor: DorData }): JSX.Element {
  return (
    <div className="tblwrap">
      <table className="tbl dor-socle" aria-label="Critères du socle">
        <thead>
          <tr>
            <th>Critère</th>
            <th>Ce que la fiche doit contenir</th>
            <th>Vérifié par</th>
          </tr>
        </thead>
        <tbody>
          {dor.socle.map((c) => (
            <tr key={c.id}>
              <td>
                <span className="chip nt">{c.critere}</span>
              </td>
              <td>
                {c.doitContenir}
                {c.condition && <span className="note"> · {c.condition}</span>}
              </td>
              <td className="note">{c.verifiePar.join(' · ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DorAjouts({ dor }: { dor: DorData }): JSX.Element {
  return (
    <>
      <Fact lab="Critères ajoutés">
        {dor.ajouts.length === 0 ? (
          'aucun'
        ) : (
          <ul className="dor-ajouts">
            {dor.ajouts.map((a) => (
              <li key={a.id}>
                <span className="chip nt">{a.section}</span> {a.question}
                {a.items.length > 0 && <span className="note"> · à balayer : {a.items.join(', ')}</span>}
              </li>
            ))}
          </ul>
        )}
      </Fact>
      <Fact lab="Seuil de lot">
        {dor.seuilDeLot ?? 'aucun'} <CommandHint {...PROCESS_GESTES.dorThreshold} />
      </Fact>
      <Fact lab="Se modifie">
        <span className="note">
          les critères ajoutés : à la main, dans le fichier <code>{dor.emplacement}</code>
          {dor.fichier ? '' : ' (absent : le socle seul)'}, car chacun est une table ; le seuil de lot : par la commande « Modifier »
        </span>
      </Fact>
    </>
  );
}

/** Le filtre Étape que « voir → » pose sur la page Fiches : le libellé de l'étape, pas son identifiant. */
const ETAPE_PRETE = [STAGE_LABEL.prete];

function DorPage({ project, onSeeFiches }: { project: BoardProject; onSeeFiches: (open: FichesOpen) => void }): JSX.Element {
  const state = useOnDemand(dorUrl(project.name), 'dor', isDorData);
  const processState = useDaemonContract<ProcessShow>(project.name, PROCESS_READING);
  const compte = (n: number): ReactNode => (planPublie(project) ? n : <NonPublie />);
  // Le compte et la liste que « voir → » ouvre viennent de la même source ET du même filtre : les lignes de la
  // page Fiches, passées par son filtre Étape (qui compare des libellés), parkées masquées comme à son ouverture.
  const pretes =
    project.fiches && planPublie(project)
      ? applyCriteria(buildRows(project), { searches: [], filters: { ...EMPTY_FILTERS, etape: ETAPE_PRETE }, hideParked: true }).length
      : null;
  return (
    <>
      <PageHead title="DoR — ce qu'une fiche doit avoir pour être tirée" info={DOR_INFO}>
        {state.kind === 'ok' && (
          <span className="sp">
            <span className="note">{comptesDor(state.value, project.name)}</span>
          </span>
        )}
      </PageHead>
      <Card title="Le socle de la méthode" info="Source : ezk dor show --json (socle[]). Script : le mécanique que ezk dor check range. Agent : le fond, jugé au grooming et au gate « ready ».">
        <DorLue state={state}>{(dor) => <DorSocle dor={dor} />}</DorLue>
      </Card>
      <div className="grid2">
      <Card
        title="Ajouts de ce projet"
        info="Source : ezk dor show --json (ajouts[], seuil_de_lot). Un projet ajoute ses critères dans son fichier .vectorz/dor.yml : un titre de section attendu dans la fiche, une question, une liste à balayer. En dessous du seuil de lot, l’ouverture d’un sprint dit « groomez d’abord »."
      >
        <DorLue state={state}>{(dor) => <DorAjouts dor={dor} />}</DorLue>
      </Card>
      <Card title="Dans ce projet" info="Source : le plan du projet publié par la méthode (ezk backlog --json) et ezk process show --json. La DoR se remplit aux étapes Groomer et Prête d’ezk-backlog : le process ne publie pas de lien plus fin entre une règle de la DoR et une étape.">
        <Fact lab="Fiches prêtes">
          {pretes === null ? compte(project.funnel.ready) : pretes}
          {pretes !== null && pretes > 0 && (
            <>
              {' '}
              <button type="button" className="linkbtn inlink" onClick={() => onSeeFiches({ filters: { etape: ETAPE_PRETE } })}>
                voir →
              </button>
            </>
          )}
        </Fact>
        <Fact lab="Idées à groomer">{compte(project.funnel.idea)}</Fact>
        <Fact lab="Qui la remplit">
          <ProcessLu state={processState}>{(p) => <ActeursCites acteurs={acteursDesEtapes(etapesDeLaDor(p))} />}</ProcessLu>
        </Fact>
        <Fact lab="Étape du process">
          <ProcessLu state={processState}>{(p) => <ProcessPlacesList etapes={etapesDeLaDor(p)} avecSkill vide={NON_CITE} />}</ProcessLu>
        </Fact>
      </Card>
      </div>
    </>
  );
}

export function ObjetView(props: ObjetViewProps): JSX.Element {
  if (props.objet.kind === 'dor') return <DorPage project={props.project} onSeeFiches={props.onSeeFiches} />;
  return <ObjetDeLaLoi {...props} />;
}

/** Les pages qui lisent l'aide et la loi de la méthode. */
function ObjetDeLaLoi({ project, objet, onOpen, onOpenFile, onOpenLaw, onOpenConfig, onOpenProcess }: ObjetViewProps): JSX.Element {
  const helpState = useDaemonContract<HelpData>(project.name, HELP_READING);
  const lawState = useDaemonContract<LawData>(project.name, LAW_READING);
  if (helpState.kind === 'loading' || lawState.kind === 'loading') {
    return (
      <>
        <PageHead title={objet.label} />
        <section className="card">
          <div className="row">
            <span className="meta" role="status">
              {objet.label} : en cours de lecture
            </span>
          </div>
        </section>
      </>
    );
  }
  const help = helpState.kind === 'ok' ? helpState.contract : null;
  const law = lawState.kind === 'ok' ? lawState.contract : null;
  if (objet.kind === 'skill') return <SkillPage id={objet.id} projet={project.name} help={help} law={law} onOpen={onOpen} onOpenFile={onOpenFile} onOpenProcess={onOpenProcess} />;
  if (objet.kind === 'dod') return <DodPage project={project} law={law} onOpen={onOpen} onOpenLaw={onOpenLaw} />;
  if (objet.kind === 'agent') return <AgentPage id={objet.id} project={project} help={help} law={law} onOpen={onOpen} onOpenFile={onOpenFile} onOpenConfig={onOpenConfig} onOpenProcess={onOpenProcess} />;
  return <RulePage id={objet.id} projet={project.name} law={law} onOpen={onOpen} onOpenProcess={onOpenProcess} />;
}
