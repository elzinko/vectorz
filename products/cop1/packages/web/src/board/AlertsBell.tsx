/**
 * La cloche d'alertes de l'en-tête (fiche 20261126170000112) : un compteur, un panneau déroulant, une
 * ligne par alerte publiée par la méthode (`ezk now --json`, via `/api/now/<projet>`), puis ce que la
 * méthode ne mesure pas. Aucune alerte n'est calculée ici. Sans contrat, la cloche dit « non publié ».
 *
 * Fermer une alerte (fiche 20261126170000113) est une écriture : la croix MONTRE la commande de la
 * méthode (`ezk now close <type> <id>`) et demande confirmation ; rien ne part avant « Confirmer ». Le
 * serveur local lance alors cette commande, sans shell. L'écran n'écrit rien lui-même.
 */
import { useEffect, useState } from 'react';
import { blockedLabel } from './Blocked.js';
import { InfoButton } from './Chrome.js';
import { aimsAtFiche, ALERT_WORD, isClosable, NOW_READING, type NowAlert, type NowContract } from './nowAlerts.js';
import type { BoardProject } from './types.js';
import { useDaemonContract } from './useDaemonContract.js';

const NOT_PUBLISHED = 'non publié';
const CLOSE_FAILED = 'fermeture impossible';
const PANEL_INFO =
  'Une alerte par élément, jamais de regroupement : chaque fiche bloquée, idée à groomer, proposition de rétro ou version à poser a sa ligne, avec le pourquoi et la décision attendue. La méthode décide ce qui alerte ; l’écran ne calcule rien.';

interface AlertRowProps {
  alert: NowAlert;
  /** Présent seulement quand l'alerte vise une fiche que l'écran connaît. */
  onOpen?: () => void;
}

/** Une alerte, ses deux commandes de la méthode : celle qui la ferme, celle qui la rouvre. */
const closeCommand = (a: NowAlert): string => `ezk now close ${a.type} ${a.id}`;
const reopenCommand = (a: NowAlert): string => `ezk now reopen ${a.type} ${a.id}`;

/** Demande au serveur local de fermer l'alerte (il lance la commande de la méthode). Rend l'erreur, ou null. */
async function postClose(projet: string, a: NowAlert): Promise<string | null> {
  try {
    const res = await fetch('/api/now/close', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projet, type: a.type, id: a.id }),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? `${CLOSE_FAILED} (HTTP ${res.status})`;
  } catch {
    return 'serveur de mission control injoignable';
  }
}

function AlertRow({ alert, onOpen }: AlertRowProps): JSX.Element {
  const kind = [ALERT_WORD[alert.type], alert.date].filter((part) => part !== '').join(' · ');
  const body = (
    <>
      <span className="bpkind">{kind}</span>
      <b>{alert.titre}</b>
      <span className="tx">{alert.type === 'fiche-bloquee' ? blockedLabel(alert.raison) : alert.raison}</span>
      <span className="tx">{alert.decision}</span>
    </>
  );
  return onOpen ? (
    <button type="button" className="bpgo" onClick={onOpen}>
      {body}
    </button>
  ) : (
    <div className="bpgo">{body}</div>
  );
}

interface CloseConfirmProps {
  alert: NowAlert;
  project: string;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** La commande qui va partir, montrée avant de la lancer. */
function CloseConfirm({ alert, project, busy, error, onConfirm, onCancel }: CloseConfirmProps): JSX.Element {
  return (
    <div className="bpconf" role="group" aria-label="Fermer l’alerte">
      <span className="tx">à lancer dans {project} :</span>
      <code className="cmd">{closeCommand(alert)}</code>
      <span className="tx">Se rouvre avec : {reopenCommand(alert)}</span>
      {error && (
        <span className="tx bperr" role="alert">
          {error}
        </span>
      )}
      <span className="bpact">
        <button type="button" className="btn sm" disabled={busy} onClick={onConfirm}>
          {busy ? 'Fermeture en cours…' : 'Confirmer'}
        </button>
        <button type="button" className="tgl" disabled={busy} onClick={onCancel}>
          Annuler
        </button>
      </span>
    </div>
  );
}

export interface AlertsBellProps {
  project: BoardProject;
  onOpenFiche: (id: string) => void;
}

export function AlertsBell({ project, onOpenFiche }: AlertsBellProps): JSX.Element {
  const state = useDaemonContract<NowContract>(project.name, NOW_READING);
  const [open, setOpen] = useState(false);
  // Les alertes que le PO vient de fermer : elles disparaissent tout de suite, sans attendre la relecture.
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState<NowAlert | null>(null);
  const [busy, setBusy] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const keyOf = (a: NowAlert): string => `${project.name}|${a.type}:${a.id}`;
  const alertes = state.kind === 'ok' ? state.contract.alertes.filter((a) => !closed.has(keyOf(a))) : [];
  const now = state.kind === 'ok' ? state.contract : null;
  const count = alertes.length;
  // Échap annule la confirmation en cours (sauf pendant l'envoi).
  useEffect(() => {
    if (confirming === null || busy) return;
    const cancel = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setConfirming(null);
    };
    document.addEventListener('keydown', cancel);
    return () => document.removeEventListener('keydown', cancel);
  }, [confirming, busy]);
  // Le compte vient de la méthode. On n'y ajoute que les fermetures qu'elle n'a pas ENCORE vues : une alerte
  // fermée ici mais toujours publiée dans la lecture en main. Dès qu'une relecture la compte, elle n'est plus
  // publiée, donc plus ajoutée : jamais deux fois. Sans compte publié, on n'en affiche aucun.
  const notYetCounted = state.kind === 'ok' ? state.contract.alertes.filter((a) => closed.has(keyOf(a))).length : 0;
  const closedTotal = now?.fermees === null || now?.fermees === undefined ? 0 : now.fermees + notYetCounted;
  const askClose = (a: NowAlert): void => {
    setCloseError(null);
    setConfirming(a);
  };
  const confirmClose = async (a: NowAlert): Promise<void> => {
    setBusy(true);
    const error = await postClose(project.name, a);
    setBusy(false);
    if (error !== null) {
      setCloseError(error);
      return;
    }
    setClosed((previous) => new Set(previous).add(keyOf(a)));
    setConfirming(null);
  };
  const openFiche = (id: string): void => {
    setOpen(false);
    onOpenFiche(id);
  };
  return (
    <div className="bellwrap">
      <button
        type="button"
        className="bell"
        aria-label="Alertes"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Alertes : une par élément, publiées par la méthode."
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        {count > 0 && <span className="bcount">{count}</span>}
      </button>
      {state.kind === 'unavailable' && (
        <span className="bnote" title={state.reason}>
          {NOT_PUBLISHED}
        </span>
      )}
      {open && (
        <div className="bellpanel" role="dialog" aria-label="Alertes">
          <div className="bph">
            <span>Alertes</span>
            {now && <span className="note">{count} · une par élément</span>}
            <InfoButton text={PANEL_INFO} />
          </div>
          {state.kind === 'loading' && <p className="bpmsg" role="status">alertes en cours de lecture</p>}
          {state.kind === 'unavailable' && <p className="bpmsg">alertes {NOT_PUBLISHED} : {state.reason}</p>}
          {now && (
            <>
              {alertes.length === 0 ? (
                <p className="bpmsg">aucune alerte publiée</p>
              ) : (
                <ul className="bplist">
                  {alertes.map((a) => (
                    <li key={`${a.type}:${a.id}`} className="bprow">
                      <div className="bpline">
                        <AlertRow alert={a} onOpen={aimsAtFiche(a) && project.fiches?.[a.id] ? () => openFiche(a.id) : undefined} />
                        {isClosable(a) && (
                          <button type="button" className="bpx" aria-label={`Fermer l’alerte : ${a.titre}`} title="Fermer cette alerte" onClick={() => askClose(a)}>
                            ×
                          </button>
                        )}
                      </div>
                      {confirming && confirming.type === a.type && confirming.id === a.id && (
                        <CloseConfirm
                          alert={a}
                          project={project.name}
                          busy={busy}
                          error={closeError}
                          onConfirm={() => void confirmClose(a)}
                          onCancel={() => setConfirming(null)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {closedTotal > 0 && (
                <p className="bpclosed">
                  {closedTotal} {closedTotal > 1 ? 'alertes fermées' : 'alerte fermée'} · se rouvrent avec <code className="cmd">ezk now reopen &lt;type&gt; &lt;id&gt;</code>
                </p>
              )}
              {now.nonMesure.length > 0 && (
                <div className="bpnon">
                  <span className="bpkind">Pas mesuré par la méthode</span>
                  {now.nonMesure.map((line) => (
                    <p key={line} className="tx">
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
