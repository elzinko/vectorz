/**
 * Les onglets de l'Annuaire de la méthode (fiche 20261128093846629) : compétences, agents, règles,
 * profils, commandes. Chaque onglet LIT ce que la méthode publie ; une colonne sans donnée dit
 * « non publié », jamais 0 ni un texte inventé.
 */
import { useState } from 'react';
import { InfoButton } from './Chrome.js';
import { openable } from './clickable.js';
import {
  EFFET_FILTERS,
  EFFET_LABEL,
  type EffetFilterId,
  type HelpCommand,
  type HelpData,
  NON_PUBLIE,
  agentRows,
  appliqueePar,
  categoriesDe,
  commandDomains,
  commandName,
  ecritTexte,
  filterCommands,
  filterRules,
  litSesReglesTexte,
  paquetsDe,
  profileRows,
  ruleCounts,
  skillRows,
  verifieePar,
} from './annuaireModel.js';
import { type GlossaireData, type GlossaireTerm, VERDICT_WORD, filterTermes, termAnchor } from './glossaireModel.js';
import { type LawData, titreClair } from './lawModel.js';
import { inlineMarkdown } from './inlineMarkdown.js';
import { markdownDocument } from './markdownDocument.js';
import { NON_CITE, NonPublieParce, etapesDeLAgent } from './ObjetView.js';
import { PROCESS_READING, type ProcessShow } from './processShow.js';
import { type ContractState, useDaemonContract } from './useDaemonContract.js';
import { type ProfilObjet, isProfilObjet } from './onDemandModel.js';
import { type ObjetRef, agentRef, regleRef, skillRef } from './objetModel.js';
import { lawObjectUrl, useOnDemand } from './useOnDemand.js';

const RULES_PAGE = 20;
const COMMANDS_PAGE = 15;

const SOURCE_COMPETENCES =
  "Source : ezk help --json (skills[].description) et ezk law show --json (objets[] : litSesRegles, regles[]). Non publié : le détail d'une compétence.";
const SOURCE_AGENTS =
  'Source : ezk help --json (agents[].description) et ezk law show --json (objets[type = agent]). Qui convoque l’agent : ezk process show --json (skills[].etapes[].agents), les étapes qui le citent.';
const SOURCE_REGLES =
  "Le catalogue de la méthode, pas la Loi du projet : la Loi ne montre que les règles qui s'appliquent à ce projet. Source : ezk law show --json.";
const SOURCE_PROFILS =
  'Un profil est l’ensemble skills + agents + paquets déployé sur un hôte. Source : ezk law show --json (objets[type = profile]) et ezk law show profile:<id> --json (paquets, agents, skills). Non publié par la méthode : l’hôte cible et le lien au projet.';
const SOURCE_COMMANDES =
  'Les commandes de terminal ezk <domaine> <verbe>. Source : ezk help --json (commandes[]). Non publié par la méthode : les scripts internes et qui cite chaque commande.';

const SOURCE_GLOSSAIRE =
  'Source : ezk glossaire show --json (termes[] : terme, en_clair, verdict, scrum, conseil, renvois). Rien n’est écrit dans cet écran : un terme absent de la méthode est absent d’ici.';

const Tag = ({ children, kind }: { children: string; kind: 'ag' | 'sk' }): JSX.Element => <span className={`chip ${kind}`}>{children}</span>;

/** Le pied de liste commun : « Afficher plus » au centre, le compte affiché sur le compte total à droite. */
function MoreFoot({ shown, total, onMore, noun }: { shown: number; total: number; onMore: () => void; noun: string }): JSX.Element {
  return (
    <div className="more-row">
      {total > shown && (
        <button type="button" className="btn ghost sm" onClick={onMore}>
          Afficher plus
        </button>
      )}
      <span className="note">{total > shown ? `${shown} ${noun} affichées sur ${total}` : `${total} ${noun}`}</span>
    </div>
  );
}

type OpenObjet = (ref: ObjetRef) => void;

export function SkillsTab({ help, law, onOpenObjet }: { help: HelpData; law: LawData | null; onOpenObjet: OpenObjet }): JSX.Element {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const rows = skillRows(help, law).filter((r) => q === '' || r.id.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
  return (
    <section className="card tabpanel" aria-label="Compétences">
      <h3>
        Compétences <span className="law-count">{help.skills.length} commandes de chat</span>
        <InfoButton text={SOURCE_COMPETENCES} />
      </h3>
      <div className="law-filters left">
        <div className="search">
          <input type="search" aria-label="Rechercher une compétence" placeholder="Rechercher une compétence…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <span>
          {rows.length} affichées sur {help.skills.length}
        </span>
      </div>
      <div className="tblwrap">
        <table className="tbl" aria-label="Compétences">
          <thead>
            <tr>
              <th>Compétence (dans Claude Code : /commande)</th>
              <th>Ce qu'elle fait</th>
              <th>Lit ses règles au démarrage</th>
              <th>Règles appliquées</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} {...openable(() => onOpenObjet(skillRef(r.id)), `/${r.id}`)}>
                <td>
                  <span className="chip sk">/{r.id}</span>{' '}
                  {r.aussiAgent && <Tag kind="ag">aussi un agent</Tag>}
                </td>
                <td><span className="clamp2" title={r.description}>{r.description}</span></td>
                <td>{r.litSesRegles === null ? NON_PUBLIE : r.litSesRegles ? 'oui' : <span className="note">non</span>}</td>
                <td className="n">{r.nbRegles === null ? NON_PUBLIE : r.nbRegles || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** « skill · n · titre » des étapes du process qui citent l'agent ; « lecture… » ou la raison tant que le process manque. */
function convoquePar(process: ContractState<ProcessShow>, agent: string): string {
  if (process.kind === 'loading') return 'lecture…';
  if (process.kind === 'unavailable') return `process indisponible : ${process.reason}`;
  const etapes = etapesDeLAgent(process.contract, agent);
  return etapes.length === 0 ? NON_CITE : etapes.map((e) => `${e.skill} · ${e.etape.num} · ${e.etape.titre}`).join(' ; ');
}

export function AgentsTab({ help, law, projectName, onOpenObjet }: { help: HelpData; law: LawData | null; projectName: string; onOpenObjet: OpenObjet }): JSX.Element {
  const rows = agentRows(help, law);
  const process = useDaemonContract<ProcessShow>(projectName, PROCESS_READING);
  return (
    <section className="card tabpanel" aria-label="Agents">
      <h3>
        Agents <span className="law-count">{rows.length}</span>
        <InfoButton text={SOURCE_AGENTS} />
      </h3>
      <div className="tblwrap">
        <table className="tbl" aria-label="Agents">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Rôle</th>
              <th>Lit ses règles</th>
              <th>Convoqué par</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} {...openable(() => onOpenObjet(agentRef(r.id)), r.id)}>
                <td>
                  <span className="chip ag">{r.id}</span>{' '}
                  {r.aussiSkill && <Tag kind="sk">aussi un skill</Tag>}
                </td>
                <td><span className="clamp2" title={r.description}>{r.description}</span></td>
                <td>{litSesReglesTexte(r.litSesRegles, r.nbRegles)}</td>
                <td className="note">{convoquePar(process, r.id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function RulesTab({
  law,
  projectName,
  onOpenLaw,
  onOpenObjet,
  initialCategorie = '',
}: {
  law: LawData;
  projectName: string;
  onOpenLaw: () => void;
  onOpenObjet: OpenObjet;
  /** La catégorie sur laquelle l'onglet s'ouvre (depuis la page d'une recette) ; vide = toutes. */
  initialCategorie?: string;
}): JSX.Element {
  const [effet, setEffet] = useState<EffetFilterId | null>(null);
  const [paquet, setPaquet] = useState('');
  const [categorie, setCategorie] = useState(initialCategorie);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(RULES_PAGE);
  const counts = ruleCounts(law);
  const rules = filterRules(law.regles, { effet, paquet, categorie, query });
  const shown = rules.slice(0, limit);
  const reset = (apply: () => void): void => {
    apply();
    setLimit(RULES_PAGE);
  };
  return (
    <section className="card tabpanel" aria-label="Règles">
      <h3>
        Toutes les règles de la méthode
        <span className="law-count" aria-label="Comptes des règles">
          {counts.total} au catalogue ·{' '}
          <button type="button" className="doclink linkbtn" onClick={onOpenLaw}>
            {counts.appliquees} s'appliquent à {projectName} → sa page Loi
          </button>{' '}
          · {counts.nullePart} ne s'appliquent nulle part
          {counts.citees > 0 && ` · ${counts.citees} citées sans être installées`}
        </span>
        <InfoButton text={SOURCE_REGLES} />
      </h3>
      <div className="law-filters">
        <span>Filtres :</span>
        <button type="button" className={effet === null ? 'tgl on' : 'tgl'} aria-pressed={effet === null} onClick={() => reset(() => setEffet(null))}>
          toutes · {counts.total}
        </button>
        {EFFET_FILTERS.map((f) => {
          const on = effet === f.id;
          return (
            <button key={f.id} type="button" className={on ? 'tgl on' : 'tgl'} aria-pressed={on} onClick={() => reset(() => setEffet(on ? null : f.id))}>
              {f.label} · {law.comptes[f.portee]}
            </button>
          );
        })}
        <span>·</span>
        <label>
          Paquet :{' '}
          <select aria-label="Paquet" value={paquet} onChange={(e) => reset(() => setPaquet(e.target.value))}>
            <option value="">tous</option>
            {paquetsDe(law.regles).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label>
          Catégorie :{' '}
          <select aria-label="Catégorie" value={categorie} onChange={(e) => reset(() => setCategorie(e.target.value))}>
            <option value="">toutes</option>
            {categoriesDe(law.regles).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div className="search">
          <input type="search" aria-label="Rechercher une règle" placeholder="Rechercher une règle…" value={query} onChange={(e) => reset(() => setQuery(e.target.value))} />
        </div>
      </div>
      <div className="tblwrap">
        <table className="tbl law-rules" aria-label="Règles de la méthode">
          <thead>
            <tr>
              <th>Règle</th>
              <th>Niveau</th>
              <th>Catégorie</th>
              <th>Effet aujourd'hui</th>
              <th>Paquets</th>
              <th>Appliquée par</th>
              <th>Vérifiée par</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const par = appliqueePar(r);
              return (
                <tr key={r.id} {...openable(() => onOpenObjet(regleRef(r)), titreClair(r))}>
                  <td title={r.id}>
                    <span className="chip rg">{titreClair(r)}</span>
                  </td>
                  <td>
                    <span className={r.niveau === 'MUST' ? 'chip must' : 'chip should'}>{r.niveau}</span>
                  </td>
                  <td className="note">{r.categorie}</td>
                  <td>{EFFET_LABEL[r.portee]}</td>
                  <td>
                    {r.bundles.length === 0
                      ? '—'
                      : r.bundles.map((b) => (
                          <span key={b} className="chip pk">
                            {b}
                          </span>
                        ))}
                  </td>
                  <td className="n" title={par.join(', ') || undefined}>{par.length || '—'}</td>
                  <td>{verifieePar(r).join(', ') || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <MoreFoot shown={shown.length} total={rules.length} onMore={() => setLimit(limit + RULES_PAGE)} noun="règles" />
    </section>
  );
}

/** Ce qu'un profil publie : ses paquets, ses agents, ses skills, en pastilles ; « non publié » et la raison sinon. */
function ProfileContent({ projectName, profil }: { projectName: string; profil: string }): JSX.Element {
  const state = useOnDemand<ProfilObjet>(lawObjectUrl(projectName, 'profile', profil), 'objet', isProfilObjet);
  if (state.kind === 'unavailable') return <NonPublieParce reason={state.reason} />;
  if (state.kind !== 'ok') return <span className="note">lecture…</span>;
  const { bundles, agents, skills } = state.value;
  return (
    <span className="inl">
      {bundles.map((b) => (
        <span key={`pk-${b}`} className="chip pk">
          {b}
        </span>
      ))}
      {agents.map((a) => (
        <Tag key={`ag-${a}`} kind="ag">
          {a}
        </Tag>
      ))}
      {skills.map((k) => (
        <Tag key={`sk-${k}`} kind="sk">
          {k}
        </Tag>
      ))}
      {bundles.length + agents.length + skills.length === 0 && '—'}
    </span>
  );
}

export function ProfilesTab({ law, projectName }: { law: LawData; projectName: string }): JSX.Element {
  const rows = profileRows(law);
  return (
    <section className="card tabpanel" aria-label="Profils">
      <h3>
        Profils <span className="law-count">{rows.length}</span>
        <InfoButton text={SOURCE_PROFILS} />
      </h3>
      <div className="tblwrap">
        <table className="tbl" aria-label="Profils">
          <thead>
            <tr>
              <th>Profil</th>
              <th>Hôte cible</th>
              <th>Règles</th>
              <th>Paquets · agents · skills</th>
              <th>Lié à</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.nom}>
                <td>
                  <span className="chip nt">{r.nom}</span>
                </td>
                <td className="note">{NON_PUBLIE}</td>
                <td className="n">{r.nbRegles}</td>
                <td>
                  <ProfileContent projectName={projectName} profil={r.nom} />
                </td>
                <td className="note">{NON_PUBLIE}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function CommandsTab({ help, onOpen }: { help: HelpData; onOpen: (c: HelpCommand) => void }): JSX.Element {
  const [domaine, setDomaine] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(COMMANDS_PAGE);
  const cmds = filterCommands(help.commandes, domaine, query);
  const shown = cmds.slice(0, limit);
  return (
    <section className="card tabpanel" aria-label="Commandes">
      <h3>
        Commandes <span className="law-count">un clic sur une commande ouvre son détail</span>
        <InfoButton text={SOURCE_COMMANDES} />
      </h3>
      <div className="law-filters">
        <label>
          Domaine :{' '}
          <select
            aria-label="Domaine"
            value={domaine}
            onChange={(e) => {
              setDomaine(e.target.value);
              setLimit(COMMANDS_PAGE);
            }}
          >
            <option value="">tous</option>
            {commandDomains(help.commandes).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <div className="search">
          <input
            type="search"
            aria-label="Rechercher une commande"
            placeholder="Rechercher…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(COMMANDS_PAGE);
            }}
          />
        </div>
      </div>
      <div className="tblwrap">
        <table className="tbl" aria-label="Commandes de la méthode">
          <thead>
            <tr>
              <th>Commande</th>
              <th>Ce qu'elle fait</th>
              <th>Écrit le projet</th>
              <th>Script</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={`${commandName(c)} ${c.script}`} {...openable(() => onOpen(c), commandName(c))}>
                <td>
                  <span className="cmdname">{commandName(c)}</span>
                </td>
                <td>
                  <span className="clamp2" title={c.enClair}>
                    {c.enClair}
                  </span>
                </td>
                <td>{ecritTexte(c)}</td>
                <td>
                  <span className="cmd">{c.script}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MoreFoot shown={shown.length} total={cmds.length} onMore={() => setLimit(limit + COMMANDS_PAGE)} noun="commandes" />
    </section>
  );
}

export function GlossaryTab({ glossaire }: { glossaire: GlossaireData }): JSX.Element {
  const [query, setQuery] = useState('');
  const termes = filterTermes(glossaire.termes, query);
  const total = glossaire.termes.length;
  const shownNames = new Set(termes.map((t) => t.terme));
  return (
    <section className="card tabpanel" aria-label="Glossaire">
      <h3>
        Glossaire <span className="law-count">{total} termes</span>
        <InfoButton text={SOURCE_GLOSSAIRE} />
      </h3>
      <div className="law-filters left">
        <div className="search">
          <input type="search" aria-label="Rechercher un terme" placeholder="Rechercher un terme…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <span>
          {termes.length} {termes.length > 1 ? 'affichés' : 'affiché'} sur {total}
        </span>
      </div>
      {termes.length === 0 ? (
        <div className="row">
          <span className="meta" role="status">
            Aucun terme ne correspond à cette recherche.
          </span>
        </div>
      ) : (
        <dl className="kv gl-kv">
          {termes.map((t) => (
            <GlossaryEntry key={t.terme} term={t} linkable={shownNames} />
          ))}
        </dl>
      )}
    </section>
  );
}

/** Un terme : son mot à gauche, sa définition à droite, puis verdict, mot Scrum et renvois quand il y en a. */
function GlossaryEntry({ term, linkable }: { term: GlossaireTerm; linkable: Set<string> }): JSX.Element {
  const word = VERDICT_WORD[term.verdict];
  return (
    <>
      <dt id={termAnchor(term.terme)}>{inlineMarkdown(term.terme)}</dt>
      <dd>
        <div className="gl-def">{markdownDocument(term.enClair)}</div>
        {(word !== null || term.scrum !== '') && (
          <div className="gl-tags">
            {word !== null && <span className={`chip gl-verdict ${term.verdict === 'supprimer' ? 'crit' : 'rt'}`}>{word}</span>}
            {term.scrum !== '' && <span className="chip nt gl-scrum">Scrum : {term.scrum}</span>}
          </div>
        )}
        {word !== null && term.conseil !== '' && <div className="gl-conseil">{term.conseil}</div>}
        {term.renvois.length > 0 && (
          <div className="gl-renvois">
            Voir aussi :{' '}
            {term.renvois.map((r, i) => (
              <span key={r}>
                {i > 0 && ', '}
                {linkable.has(r) ? (
                  <button type="button" className="cmdlink plain" onClick={() => document.getElementById(termAnchor(r))?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
                    {r}
                  </button>
                ) : (
                  r
                )}
              </span>
            ))}
          </div>
        )}
      </dd>
    </>
  );
}
