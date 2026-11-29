/**
 * « Lancer une rétro » (fiche 20261114131617010) : la fenêtre « sur quels sprints ? », sa confirmation, et
 * le bandeau « rétro demandée ». Mission control ne joue pas la rétro : il dépose une demande par la
 * commande de la méthode, et l'écran le dit en mots. Rien ne part avant « Confirmer ».
 */
import { useState } from 'react';
import { type NowContract } from './nowAlerts.js';
import { type SprintChoice, postRetroRequest, retroRequestCommand } from './demandeRetro.js';
import { useDaemonContract } from './useDaemonContract.js';

/** Les sprints montrés d'abord : les plus récents ; « Afficher plus » ouvre la suite. */
const SHOWN = 12;

const isNow = (value: unknown): boolean => Array.isArray((value as Partial<NowContract> | null | undefined)?.alertes);

/** Les alertes de la méthode, lues comme la cloche les lit (`GET /api/now/<projet>`). */
const NOW_READING = {
  path: 'now',
  field: 'now',
  isUsable: isNow,
  incompleteReason: 'contrat des alertes incomplet (alertes absentes)',
};

/** Les sprints d'une rétro demandée et pas encore jouée, d'après les alertes `retro-demandee` publiées. */
export function usePendingRetroSprints(projectName: string): string[] {
  const state = useDaemonContract<NowContract>(projectName, NOW_READING);
  if (state.kind !== 'ok') return [];
  return [...new Set(state.contract.alertes.filter((a) => a.type === 'retro-demandee').flatMap((a) => a.sprints ?? []))];
}

type Step =
  | { kind: 'pick' }
  | { kind: 'confirm' }
  | { kind: 'sending' }
  | { kind: 'done' }
  | { kind: 'refused'; error: string };

export interface RetroRequestDialogProps {
  projectName: string;
  choices: SprintChoice[];
  /** Les sprints cochés à l'ouverture ; seuls ceux qui se cochent sont gardés. */
  initial: string[];
  onClose: () => void;
  /** Appelé quand la méthode a déposé la demande : la page se met à jour sans attendre la cloche. */
  onRequested: (slugs: string[]) => void;
}

export function RetroRequestDialog({ projectName, choices, initial, onClose, onRequested }: RetroRequestDialogProps): JSX.Element {
  const selectable = new Set(choices.filter((c) => c.selectable).map((c) => c.slug));
  const [checked, setChecked] = useState<string[]>(() => initial.filter((slug) => selectable.has(slug)));
  const [step, setStep] = useState<Step>({ kind: 'pick' });
  const [shown, setShown] = useState(SHOWN);
  // L'ordre des sprints à l'écran, pas celui des clics : la commande montrée est stable.
  const slugs = choices.filter((c) => checked.includes(c.slug)).map((c) => c.slug);
  const toggle = (slug: string): void => setChecked((now) => (now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug]));

  const confirm = async (): Promise<void> => {
    setStep({ kind: 'sending' });
    const result = await postRetroRequest(projectName, slugs);
    if (result.ok) {
      onRequested(slugs);
      setStep({ kind: 'done' });
    } else {
      setStep({ kind: 'refused', error: result.error });
    }
  };

  return (
    <div className="ann-overlay">
      <div className="ann-modal" role="dialog" aria-modal="true" aria-label="Nouvelle rétro">
        <div className="ann-mh">
          <h4>Nouvelle rétro — sur quels sprints ?</h4>
          <button type="button" className="ann-mclose" onClick={onClose} aria-label="Fermer la fenêtre">
            ×
          </button>
        </div>
        {step.kind === 'pick' && (
          <>
            <div className="ann-mb">
              {choices.slice(0, shown).map((c) => (
                <label key={c.slug} className={`retro-pick${c.selectable ? '' : ' off'}`}>
                  <input type="checkbox" checked={checked.includes(c.slug)} disabled={!c.selectable} onChange={() => toggle(c.slug)} />
                  <span>
                    <b>{c.title}</b> <span className="meta">· {c.note}</span>
                  </span>
                </label>
              ))}
              {choices.length > shown && (
                <button type="button" className="btn ghost sm more-btn" onClick={() => setShown(shown + SHOWN)}>
                  Afficher plus ({shown} sur {choices.length} sprints)
                </button>
              )}
            </div>
            <div className="ann-mf retro-foot">
              <span className="meta">Seuls les sprints qu’aucune capture ne cite se cochent. Ils n’ont pas à se suivre.</span>
              <button type="button" className="btn sm" disabled={slugs.length === 0} onClick={() => setStep({ kind: 'confirm' })}>
                Lancer la rétro sur les sprints cochés
              </button>
              <button type="button" className="btn ghost sm" onClick={onClose}>
                Annuler
              </button>
            </div>
          </>
        )}
        {step.kind === 'confirm' && (
          <>
            <div className="ann-mb">
              <span>
                À lancer : <code className="retro-cmd">{retroRequestCommand(slugs)}</code>
              </span>
              <span className="meta">
                Le serveur local de mission control lance cette seule commande, dans ce projet. Elle dépose une demande et rien d’autre :
                mission control ne lance pas la rétro. Une session Claude Code la jouera (<code>/ezk-retro run</code>).
              </span>
            </div>
            <div className="ann-mf retro-foot">
              <button type="button" className="btn sm" onClick={() => void confirm()}>
                Confirmer
              </button>
              <button type="button" className="btn ghost sm" onClick={() => setStep({ kind: 'pick' })}>
                Annuler
              </button>
            </div>
          </>
        )}
        {step.kind === 'sending' && (
          <div className="ann-mb">
            <span className="meta" role="status">
              dépôt de la demande…
            </span>
          </div>
        )}
        {step.kind === 'done' && (
          <>
            <div className="ann-mb">
              <b role="status">Rétro demandée, en attente d’une session.</b>
              <ul className="retro-asked">
                {choices
                  .filter((c) => slugs.includes(c.slug))
                  .map((c) => (
                    <li key={c.slug}>{c.title}</li>
                  ))}
              </ul>
              <span className="meta">
                Mission control a seulement déposé la demande. La prochaine session qui joue <code>/ezk-retro run</code> la prendra.
              </span>
            </div>
            <div className="ann-mf retro-foot">
              <button type="button" className="btn ghost sm" onClick={onClose}>
                Fermer
              </button>
            </div>
          </>
        )}
        {step.kind === 'refused' && (
          <>
            <div className="ann-mb">
              <b role="alert">Demande refusée : {step.error}</b>
              <span className="meta">Rien n’a été déposé.</span>
            </div>
            <div className="ann-mf retro-foot">
              <button type="button" className="btn ghost sm" onClick={() => setStep({ kind: 'pick' })}>
                Retour
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Le bandeau « rétro demandée » : les sprints en attente d'une session, nommés. */
export function RetroRequestedBanner({ titles }: { titles: string[] }): JSX.Element | null {
  if (titles.length === 0) return null;
  return (
    <section className="card" aria-label="Rétro demandée">
      <h3>Rétro demandée, en attente d’une session</h3>
      {titles.map((t) => (
        <div key={t} className="row">
          <span>{t}</span>
          <span className="meta">une session la jouera avec /ezk-retro run</span>
          <span />
        </div>
      ))}
    </section>
  );
}
