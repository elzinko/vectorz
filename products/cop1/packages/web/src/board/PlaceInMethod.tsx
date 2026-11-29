/**
 * Les blocs de graphe des pages d'une compétence et d'un agent (fiche 20261129163317100) : « Convoque ·
 * compose · lance », « Sa place dans la méthode » et « Convoqué par ». Tout vient du graphe publié par la
 * méthode (`ezk graph check --json`, relayé par le serveur local) : un lien absent du graphe n'est pas
 * dessiné, et sans lien publié le bloc dit « non publié » et pourquoi.
 */
import type { ReactNode } from 'react';
import { Card, NonPublieParce } from './ObjetView.js';
import type { GraphCheck, GraphKind } from './graphCheck.js';
import { type ObjetRef, agentRef, regleRef, skillRef } from './objetModel.js';
import { type LawData, titreClair } from './lawModel.js';
import { type Bornee, type LiensPublies, type Voisin, avecVerbe, borne, composeurs, compteBorne, installeurs, liensPublies, verbeAffiche } from './placeModel.js';
import type { ContractState } from './useDaemonContract.js';

type Open = (ref: ObjetRef) => void;

/** Au plus tant de voisins par liste : au-delà, la liste dit « N sur M ». */
const LISTE_MAX = 6;
/** Au plus tant de nœuds de chaque côté du schéma. */
const SCHEMA_MAX = 8;

/** La couleur de pastille d'une famille : celle de la Carte de la méthode (`.chip sk`, `ag`, `rg`, `pk`). */
const CHIP_DE: Partial<Record<GraphKind, string>> = { skill: 'sk', agent: 'ag', rule: 'rg', bundle: 'pk' };
const FAMILLE_LABEL: Record<GraphKind, string> = {
  profile: 'profil',
  bundle: 'paquet',
  skill: 'compétence',
  agent: 'agent',
  rule: 'règle',
  tool: 'outil',
  command: 'commande',
  recipe: 'recette',
};

/** La page que le voisin ouvre ; `null` quand l'app n'a pas de page pour cette famille (outil, commande, profil…). */
function pageDe(v: Voisin, law: LawData | null): ObjetRef | null {
  if (v.kind === 'skill') return skillRef(v.id);
  if (v.kind === 'agent') return agentRef(v.id);
  if (v.kind === 'rule') {
    const regle = law?.regles.find((r) => r.id === v.id);
    return regle ? regleRef(regle) : { kind: 'regle', id: v.id, label: v.id };
  }
  return null;
}

const nom = (v: Voisin, law: LawData | null): string => {
  if (v.kind === 'skill') return `/${v.id}`;
  if (v.kind === 'rule') {
    const regle = law?.regles.find((r) => r.id === v.id);
    return regle ? titreClair(regle) : v.id;
  }
  return v.id;
};

/** Un voisin en pastille : un bouton qui ouvre sa page, ou un simple texte quand l'app n'a pas de page pour lui. */
function Pastille({ v, law, onOpen }: { v: Voisin; law: LawData | null; onOpen: Open }): JSX.Element {
  const classe = `chip ${CHIP_DE[v.kind] ?? 'nt'}`;
  const page = pageDe(v, law);
  if (page === null) {
    return (
      <span className={classe} title={FAMILLE_LABEL[v.kind]}>
        {nom(v, law)}
      </span>
    );
  }
  return (
    <button type="button" className={classe} onClick={() => onOpen(page)}>
      {nom(v, law)}
    </button>
  );
}

/** Une liste de voisins en pastilles, bornée ; « — » quand le graphe n'en publie aucun pour ce lien. */
function Liste({ titre, voisins, law, onOpen }: { titre: string; voisins: Voisin[]; law: LawData | null; onOpen: Open }): JSX.Element {
  const liste: Bornee<Voisin> = borne(voisins, LISTE_MAX);
  return (
    <div className="plline">
      <h4>
        {titre}
        {liste.total > 0 && <span className="note"> · {compteBorne(liste)}</span>}
      </h4>
      {liste.total === 0 ? (
        <span className="note">—</span>
      ) : (
        <div className="pllist">
          {liste.montres.map((v) => (
            <Pastille key={`${v.verb}-${v.kind}-${v.id}`} v={v} law={law} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Le corps d'un bloc de graphe : la lecture en cours, la raison quand le graphe manque, la raison quand
 * la brique n'a aucun lien publié — jamais un bloc vide. Sinon, le rendu reçoit les liens publiés.
 */
function CorpsGraphe({
  graph,
  kind,
  id,
  quoi,
  children,
}: {
  graph: ContractState<GraphCheck>;
  kind: GraphKind;
  id: string;
  quoi: string;
  children: (liens: LiensPublies) => ReactNode;
}): JSX.Element {
  if (graph.kind === 'loading') {
    return (
      <span className="note" role="status">
        lecture du graphe…
      </span>
    );
  }
  if (graph.kind === 'unavailable') return <NonPublieParce reason={graph.reason} />;
  const liens = liensPublies(graph.contract, kind, id);
  if (!liens.presente) return <NonPublieParce reason={`${quoi} n'est pas dans le graphe publié par la méthode`} />;
  if (liens.entrants.length === 0 && liens.sortants.length === 0) {
    return <NonPublieParce reason={`le graphe de la méthode ne publie aucun lien pour ${quoi}`} />;
  }
  return <>{children(liens)}</>;
}

const SOURCE_GRAPHE = 'Source : ezk graph check --json (liens convoque, compose, utilise). La méthode publie « utilise » pour ce que la maquette appelle « lance ».';

interface BlocProps {
  graph: ContractState<GraphCheck>;
  id: string;
  law: LawData | null;
  onOpen: Open;
}

/** « Convoque · compose · lance » d'une compétence : ce qu'elle convoque, compose, utilise, et qui la compose. */
export function ConvoqueComposeLance({ graph, id, law, onOpen }: BlocProps): JSX.Element {
  return (
    <Card title="Convoque · compose · lance" info={SOURCE_GRAPHE}>
      <CorpsGraphe graph={graph} kind="skill" id={id} quoi="cette compétence">
        {(liens) => (
          <>
            <Liste titre="Convoque" voisins={avecVerbe(liens.sortants, 'convoque')} law={law} onOpen={onOpen} />
            <Liste titre="Compose" voisins={avecVerbe(liens.sortants, 'compose')} law={law} onOpen={onOpen} />
            <Liste titre="Composée par" voisins={composeurs(liens.entrants)} law={law} onOpen={onOpen} />
            <Liste titre="Installée par" voisins={installeurs(liens.entrants)} law={law} onOpen={onOpen} />
            <Liste titre="Utilise" voisins={avecVerbe(liens.sortants, 'utilise')} law={law} onOpen={onOpen} />
          </>
        )}
      </CorpsGraphe>
    </Card>
  );
}

/** « Convoqué par » d'un agent : les compétences dont le graphe publie qu'elles le convoquent, et celles qu'il compose. */
export function ConvoquePar({ graph, id, law, onOpen }: BlocProps): JSX.Element {
  return (
    <Card title="Compétences · convoqué par" info="Source : ezk graph check --json (liens convoque et compose). Les appels réels d'un run ne sont pas publiés.">
      <CorpsGraphe graph={graph} kind="agent" id={id} quoi="cet agent">
        {(liens) => (
          <>
            <Liste titre="Convoqué par" voisins={avecVerbe(liens.entrants, 'convoque')} law={law} onOpen={onOpen} />
            <Liste titre="Compétences" voisins={avecVerbe(liens.sortants, 'compose')} law={law} onOpen={onOpen} />
          </>
        )}
      </CorpsGraphe>
    </Card>
  );
}

const LIGNE = 50;
const NOEUD = 44;
const FIL = 36;

/** Les fils d'un côté : un par nœud, du centre de chaque nœud au centre de la page de l'objet. */
function Fils({ n, hauteur, entrants }: { n: number; hauteur: number; entrants: boolean }): JSX.Element {
  const haut = (hauteur - (n * LIGNE - (LIGNE - NOEUD))) / 2;
  const milieu = hauteur / 2;
  return (
    <svg className="plwires" height={hauteur} viewBox={`0 0 ${FIL} ${hauteur}`} preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const y = haut + i * LIGNE + NOEUD / 2;
        const [x1, y1, x2, y2] = entrants ? [0, y, FIL, milieu] : [0, milieu, FIL, y];
        return <path key={i} d={`M${x1} ${y1} C${FIL / 2} ${y1} ${FIL / 2} ${y2} ${x2} ${y2}`} />;
      })}
    </svg>
  );
}

function Noeud({ v, law, onOpen, sens }: { v: Voisin; law: LawData | null; onOpen: Open; sens: 'entrant' | 'sortant' }): JSX.Element {
  const page = pageDe(v, law);
  const contenu = (
    <>
      <span className="plverb">{verbeAffiche(v, sens)}</span>
      <span className="plname">{nom(v, law)}</span>
    </>
  );
  const attrs = { className: `plnode ${CHIP_DE[v.kind] ?? 'nt'}`, 'data-sens': sens, 'data-verb': v.verb, 'data-kind': v.kind, 'data-id': v.id, title: `${FAMILLE_LABEL[v.kind]} · ${nom(v, law)}` };
  return page === null ? (
    <span {...attrs}>{contenu}</span>
  ) : (
    <button type="button" {...attrs} onClick={() => onOpen(page)}>
      {contenu}
    </button>
  );
}

function Colonne({ titre, voisins, hauteur, law, onOpen, sens }: { titre: string; voisins: Bornee<Voisin>; hauteur: number; law: LawData | null; onOpen: Open; sens: 'entrant' | 'sortant' }): JSX.Element {
  return (
    <div className="plcol" role="group" aria-label={titre}>
      <div className="plnodes" style={{ height: hauteur }}>
        {voisins.montres.map((v) => (
          <Noeud key={`${v.verb}-${v.kind}-${v.id}`} v={v} law={law} onOpen={onOpen} sens={sens} />
        ))}
      </div>
    </div>
  );
}

/** « Sa place dans la méthode » : ce qui désigne la compétence à gauche, elle au centre, ce qu'elle désigne à droite. */
export function PlaceDansLaMethode({ graph, id, law, onOpen }: BlocProps): JSX.Element {
  return (
    <Card title="Sa place dans la méthode" info="Source : ezk graph check --json (nœuds et liens publiés). Seuls les liens du graphe sont dessinés : un lien qu'il ne porte pas n'apparaît pas.">
      <CorpsGraphe graph={graph} kind="skill" id={id} quoi="cette compétence">
        {(liens) => {
          const gauche = borne(liens.entrants, SCHEMA_MAX);
          const droite = borne(liens.sortants, SCHEMA_MAX);
          const hauteur = Math.max(gauche.montres.length, droite.montres.length, 1) * LIGNE - (LIGNE - NOEUD);
          return (
            <>
              <div className="plschema" role="group" aria-label={`schéma centré sur /${id}`}>
                <div className="plhead">Ce qui la désigne</div>
                <div />
                <div />
                <div />
                <div className="plhead dr">Ce qu'elle désigne</div>
                <Colonne titre="Ce qui la désigne" voisins={gauche} hauteur={hauteur} law={law} onOpen={onOpen} sens="entrant" />
                <Fils n={gauche.montres.length} hauteur={hauteur} entrants />
                <div className="plnodes" style={{ height: hauteur }}>
                  <span className="plcenter chip sk">/{id}</span>
                </div>
                <Fils n={droite.montres.length} hauteur={hauteur} entrants={false} />
                <Colonne titre="Ce qu'elle désigne" voisins={droite} hauteur={hauteur} law={law} onOpen={onOpen} sens="sortant" />
              </div>
              <p className="note note-pad">
                À gauche : {compteBorne(gauche)} lien{gauche.total > 1 ? 's' : ''} · à droite : {compteBorne(droite)} lien{droite.total > 1 ? 's' : ''}
              </p>
            </>
          );
        }}
      </CorpsGraphe>
    </Card>
  );
}
