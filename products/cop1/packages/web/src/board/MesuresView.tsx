/**
 * Board unifié cop1 — la page « Mesures » (fiche 20261212140709423, ADR-091).
 *
 * Les rétros promettent des chiffres ; le mesureur de la méthode rend un verdict par promesse à chaque
 * clôture de sprint. La page montre le dernier relevé, tel que `ezk mesure show --json` le publie (relayé par
 * le daemon sur `/api/mesures/<projet>`) : le verdict de chaque promesse, les mesures encore « à outiller »,
 * et les métriques en place. Elle ne calcule rien. Une ligne de promesse ou d'« à outiller » ouvre sa rétro ;
 * une ligne de métrique ouvre la déclaration YAML dans la page Fichier. Toute la ligne est la cible : aucun
 * lien ni bouton dedans.
 */
import { InfoButton, PageHead } from './Chrome.js';
import { openable } from './clickable.js';
import type { OpenFile } from './FileView.js';
import {
  type AOutiller,
  type Mesures,
  type Metrique,
  type Promesse,
  JUGE_WORD,
  MESURES_READING,
  VERDICT_BADGE,
  coucheWord,
  departText,
  fenetreText,
  metriqueValeur,
  originText,
  releveDate,
  retroOf,
  valeurSeuil,
} from './mesures.js';
import { CommandHint, Unavailable } from './PlanBits.js';
import type { RetroFocus } from './RetrosView.js';
import { RETROS_READING, type RetroCaptures } from './retroCaptures.js';
import type { BoardProject } from './types.js';
import { useDaemonContract } from './useDaemonContract.js';

const PAGE_INFO = 'Source : ezk mesure show --json. Mission control montre le dernier relevé du mesureur ; il ne calcule rien.';
const PROMESSES_INFO = 'Source : ezk mesure show --json → promesses[]';
const METRIQUES_INFO = 'Source : ezk mesure show --json → metriques[]';

export interface MesuresViewProps {
  project: BoardProject;
  /** Ouvre la page d'une rétro (celle d'une promesse ou d'une action à outiller). */
  onOpenRetro: (focus: RetroFocus) => void;
  /** Ouvre la page Fichier (la déclaration d'une métrique, lue dans le dossier de la méthode). */
  onOpenFile: OpenFile;
}

export function MesuresView({ project, onOpenRetro, onOpenFile }: MesuresViewProps): JSX.Element {
  const state = useDaemonContract<Mesures>(project.name, MESURES_READING);
  // Les rétros servent la jointure « Rétro du … » et la cible des lignes ; sans elles, rien n'est inventé.
  const retrosState = useDaemonContract<RetroCaptures>(project.name, RETROS_READING);
  const retros = retrosState.kind === 'ok' ? retrosState.contract : undefined;
  const head = <PageHead title="Mesures" info={PAGE_INFO} />;
  if (state.kind === 'loading') {
    return (
      <>
        {head}
        <section className="card">
          <div className="row">
            <span className="meta" role="status">mesures en cours de lecture</span>
          </div>
        </section>
      </>
    );
  }
  if (state.kind === 'unavailable') {
    return (
      <>
        {head}
        <Unavailable what="mesures" reason={state.reason} />
      </>
    );
  }
  const mesures = state.contract;
  if (mesures.releve === null) {
    return (
      <>
        {head}
        <div className="banner mes-releve" role="status">
          Aucun relevé : le mesureur n’a pas encore tourné. Il tourne à chaque clôture de sprint.{' '}
          <CommandHint label="Prendre un relevé" command="ezk mesure check --write" />
        </div>
      </>
    );
  }
  const ficheTitle = (id: string): string | undefined => project.fiches?.[id]?.title;
  const openRetro = (file: string): (() => void) | undefined => {
    const retro = retroOf(file, retros);
    return retro ? () => onOpenRetro({ file: retro.file, title: retro.title }) : undefined;
  };
  return (
    <>
      {head}
      <div className="banner mes-releve" role="status">
        Dernier relevé : {releveDate(mesures.releve.date)} · contexte : {mesures.releve.contexte}
      </div>
      {mesures.captures_illisibles.length > 0 && (
        <p className="note mes-illisibles" role="alert">
          {mesures.captures_illisibles.length > 1
            ? `${mesures.captures_illisibles.length} captures illisibles : leurs promesses n’apparaissent pas. `
            : '1 capture illisible : ses promesses n’apparaissent pas. '}
          {mesures.captures_illisibles.map((c, i) => (
            <span key={c.capture} title={c.raison}>
              {i > 0 && ', '}
              <code>{c.capture}</code>
            </span>
          ))}
        </p>
      )}
      <section className="card tabpanel" aria-label="Promesses">
        <h3>
          Promesses <span className="law-count">{mesures.promesses.length}</span>
          <InfoButton text={PROMESSES_INFO} />
        </h3>
        {mesures.promesses.length === 0 ? (
          <p className="note">Aucune promesse chiffrée : aucune proposition de rétro n’en porte encore.</p>
        ) : (
          <div className="tblwrap">
            <table className="tbl" aria-label="Promesses">
              <thead>
                <tr>
                  <th>Proposition</th>
                  <th>Verdict</th>
                  <th>Valeur / seuil</th>
                  <th>Fenêtre</th>
                  <th>Départ</th>
                  <th>Juge</th>
                </tr>
              </thead>
              <tbody>
                {mesures.promesses.map((p) => (
                  <PromesseRow key={p.id} promesse={p} retros={retros} onOpen={openRetro(p.capture)} depart={departText(p, ficheTitle)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3 className="mes-sub">
          À outiller <span className="law-count">{mesures.a_outiller.length}</span>
        </h3>
        {mesures.a_outiller.length === 0 ? (
          <p className="note">Rien à outiller : chaque mesure de rétro a sa promesse.</p>
        ) : (
          <div className="tblwrap">
            <table className="tbl" aria-label="À outiller">
              <thead>
                <tr>
                  <th>Proposition</th>
                  <th>Mesure écrite</th>
                  <th>État</th>
                </tr>
              </thead>
              <tbody>
                {mesures.a_outiller.map((a) => (
                  <AOutillerRow key={a.id} action={a} retros={retros} onOpen={openRetro(a.capture)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card tabpanel" aria-label="Métriques">
        <h3>
          Métriques <span className="law-count">{mesures.metriques.length}</span>
          <InfoButton text={METRIQUES_INFO} />
        </h3>
        {mesures.metriques.length === 0 ? (
          <p className="note">Aucune métrique déclarée.</p>
        ) : (
          <div className="tblwrap">
            <table className="tbl" aria-label="Métriques">
              <thead>
                <tr>
                  <th>Métrique</th>
                  <th>En clair</th>
                  <th>Sonde</th>
                  <th>Couche</th>
                  <th>Dernière valeur</th>
                  <th>Promesses</th>
                </tr>
              </thead>
              <tbody>
                {mesures.metriques.map((m) => (
                  <MetriqueRow key={m.id} metrique={m} onOpen={() => onOpenFile(m.fichier, 'methode')} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/** Les props d'une ligne : ouvrable quand elle a une cible, du texte sinon (jamais de lien mort). */
const rowProps = (onOpen: (() => void) | undefined, title: string) => (onOpen ? openable(onOpen, title) : {});

/** La proposition coupée à deux lignes, et sa rétro dessous, en petit gris. */
function PropositionCell({ text, origin }: { text: string; origin: string }): JSX.Element {
  return (
    <td>
      <span className="clamp2" title={text}>
        {text}
      </span>
      <span className="note mes-origin">{origin}</span>
    </td>
  );
}

function PromesseRow({ promesse: p, retros, onOpen, depart }: { promesse: Promesse; retros: RetroCaptures | undefined; onOpen: (() => void) | undefined; depart: string }): JSX.Element {
  const badge = VERDICT_BADGE[p.verdict];
  return (
    <tr {...rowProps(onOpen, `la rétro de « ${p.proposition} »`)}>
      <PropositionCell text={p.proposition} origin={originText(p.capture, p.rang, retros)} />
      <td>
        <span className={`chip ${badge.tag}`}>{badge.word}</span>
        {p.verdict === 'sans-donnee' && p.sans_donnee && <span className="note mes-origin">{p.sans_donnee}</span>}
      </td>
      <td className="n">{valeurSeuil(p)}</td>
      <td className="nowrap">{fenetreText(p.fenetre)}</td>
      <td>{depart}</td>
      <td>
        {JUGE_WORD[p.juge]}
        {p.juge !== 'sonde' && p.raison_juge && <span className="note mes-origin">{p.raison_juge}</span>}
      </td>
    </tr>
  );
}

function AOutillerRow({ action: a, retros, onOpen }: { action: AOutiller; retros: RetroCaptures | undefined; onOpen: (() => void) | undefined }): JSX.Element {
  return (
    <tr {...rowProps(onOpen, `la rétro de « ${a.proposition} »`)}>
      <PropositionCell text={a.proposition} origin={originText(a.capture, a.rang, retros)} />
      <td>
        <em>{a.mesure}</em>
      </td>
      <td>
        <span className="chip idea">à outiller</span>
      </td>
    </tr>
  );
}

function MetriqueRow({ metrique: m, onOpen }: { metrique: Metrique; onOpen: () => void }): JSX.Element {
  return (
    <tr {...openable(onOpen, `la déclaration de ${m.id}`)}>
      <td>
        <code>{m.id}</code>
      </td>
      <td>{m.en_clair}</td>
      <td>
        <span className="chip nt">{m.sonde}</span>
      </td>
      <td>{coucheWord(m.couche)}</td>
      <td>{metriqueValeur(m)}</td>
      <td className="n">{m.promesses.length}</td>
    </tr>
  );
}
