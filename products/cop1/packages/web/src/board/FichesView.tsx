/**
 * Page Fiches (fiche 20261126170000103) : la liste filtrable de la maquette. L'icône « Colonnes » ne change que
 * la forme du bas (fiche 20261129175146804) : titre, recherche, filtres et puces restent ceux de la page.
 * Les parkées sont masquées au départ, avec leur puce. Rien n'est simulé : un geste que la
 * méthode n'offre pas (parker, lever un blocage) n'est pas dans le menu « ⋯ ».
 */
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { BlockedChip } from './Blocked.js';
import { openable } from './clickable.js';
import { InfoButton, PageHead } from './Chrome.js';
import { gestesOf, type Geste } from './ficheGestes.js';
import { CommandHint, Unavailable } from './PlanBits.js';
import { FichesColumns } from './FichesColumns.js';
import { useDismiss } from './useDismiss.js';
import {
  applyCriteria,
  buildRows,
  EMPTY_FILTERS,
  filterOptions,
  HIDE_PARKED_AT_OPEN,
  STAGE_CHIP,
  STAGE_LABEL,
  type FilterKey,
  type Filters,
  type ListRow,
} from './fichesListModel.js';
import type { BoardProject, FicheDetail } from './types.js';

interface FichesViewProps {
  project: BoardProject;
  onOpenFiche: (fid: string) => void;
  /** Recherche globale (barre du haut). */
  query?: string;
  /** Les filtres sur lesquels la liste s'ouvre déjà (« Voir ses fiches » d'un objectif, « fiches livrées » d'une coupe). */
  initialFilters?: Partial<Filters> | null;
  /** Une liste d'identifiants imposée, avec le nom de sa puce (« livrées depuis v0.23.0 »). */
  initialScope?: FichesScope | null;
}

type Mode = 'liste' | 'colonnes';

export interface FichesScope {
  label: string;
  ids: string[];
}

/** Ce sur quoi la liste des fiches s'ouvre : des filtres, ou une liste d'identifiants imposée. */
export interface FichesOpen {
  filters?: Partial<Filters>;
  scope?: FichesScope;
}

const FILTER_LABEL: Record<FilterKey, string> = {
  etape: 'Étape',
  drapeau: 'Drapeau',
  objectif: 'Objectif',
  version: 'Version',
  priorite: 'Priorité',
};
const FILTER_KEYS = Object.keys(FILTER_LABEL) as FilterKey[];

function FilterMenu({
  label,
  options,
  picked,
  open,
  onOpenChange,
  onToggle,
}: {
  label: string;
  options: string[];
  picked: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggle: (v: string) => void;
}): JSX.Element {
  const root = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  useDismiss(open, root, close);
  return (
    <span className="fmenu" ref={root}>
      <button type="button" className="dd" aria-haspopup="menu" aria-expanded={open} onClick={() => onOpenChange(!open)}>
        {label} <span className="car" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="fpop" role="menu" aria-label={label}>
          {options.map((o) => (
            <button
              key={o}
              type="button"
              role="menuitemcheckbox"
              aria-checked={picked.includes(o)}
              className={picked.includes(o) ? 'on' : undefined}
              onClick={() => {
                onToggle(o);
                close();
              }}
            >
              {o}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

/** Le menu « ⋯ » d'une fiche : ses gestes en mots (ils montrent leur commande), puis « Ouvrir la fiche ». */
function RowMenu({ gestes, onOpen }: { gestes: Geste[]; onOpen: () => void }): JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <span className="fmenu">
      <button type="button" className="rmore" aria-label="Actions de la fiche" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="3" cy="8" r="1.5" fill="currentColor" />
          <circle cx="8" cy="8" r="1.5" fill="currentColor" />
          <circle cx="13" cy="8" r="1.5" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="fpop right" role="menu">
          {gestes.map((g) => (
            <CommandHint key={g.key} tone="menu" label={g.label} command={g.command} />
          ))}
          {gestes.length > 0 && <hr />}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpen();
            }}
          >
            Ouvrir la fiche
          </button>
        </div>
      )}
    </span>
  );
}

const THUMB_PATH = 'M6 7V14H3.5V7zM6 7l2.4-4.2c1-.2 1.9.5 1.8 1.5L9.9 6.5h2.7c.9 0 1.5.8 1.3 1.6l-1 4.2c-.2.9-.9 1.7-1.9 1.7H6';

/** Le bouton « Groomer » en plein au-dessus du menu « ⋯ » : les deux montrent la commande, aucun n'exécute. */
function RowActions({ fiche, onOpen }: { fiche: FicheDetail; onOpen: () => void }): JSX.Element {
  const gestes = gestesOf(fiche);
  const groom = gestes.find((g) => g.key === 'groom');
  return (
    <div className="rowact-stack">
      {groom && <CommandHint tone="solid" label={groom.label} command={groom.command} />}
      <RowMenu gestes={gestes} onOpen={onOpen} />
    </div>
  );
}

function Thumb({ kind, on }: { kind: 'up' | 'down'; on: boolean }): JSX.Element {
  return (
    <span className={`thumb${on ? ' on' : ''}`} role="img" aria-label={kind === 'up' ? 'pouce levé' : 'pouce baissé'} title={on ? 'avis posé par le PO' : undefined}>
      <svg viewBox="0 0 16 16" aria-hidden="true" style={kind === 'down' ? { transform: 'rotate(180deg)' } : undefined}>
        <path d={THUMB_PATH} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** L'avis du PO sur une fiche livrée : les deux pouces, celui qu'il a posé est surligné. Lecture seule. */
function Avis({ r }: { r: ListRow }): JSX.Element | null {
  if (r.stage !== 'livree') return null;
  const v = r.fiche.verdict;
  return (
    <span className="thumbs" title={v ? undefined : 'avis non publié'}>
      <Thumb kind="up" on={v === 'up'} />
      <Thumb kind="down" on={v === 'down'} />
    </span>
  );
}

function FichesPage({ project, onOpenFiche, query, initialFilters, initialScope, mode, switcher }: FichesViewProps & { mode: Mode; switcher: ReactNode }): JSX.Element {
  const [scope, setScope] = useState<FichesScope | null>(initialScope ?? null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS, ...initialFilters });
  const [hideParked, setHideParked] = useState(HIDE_PARKED_AT_OPEN);
  // Un seul menu de filtre est ouvert à la fois : on garde ici lequel.
  const [openMenu, setOpenMenu] = useState<FilterKey | null>(null);

  const all = buildRows(project);
  const objName = new Map((project.objectifs ?? []).map((o) => [o.slug, o.nom] as const).filter((e): e is readonly [string, string] => e[1] !== null));
  const options = filterOptions(all);
  const shown = applyCriteria(all, { searches: [search, query ?? ''], filters, hideParked, ids: scope?.ids });

  function toggle(key: FilterKey, value: string): void {
    setFilters((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }));
    if (key === 'drapeau' && value === 'parkée') setHideParked(false);
  }
  const chips = FILTER_KEYS.flatMap((k) => filters[k].map((v) => ({ key: k, value: v, text: `${FILTER_LABEL[k]} : ${v}` })));
  function clearAll(): void {
    setFilters(EMPTY_FILTERS);
    setScope(null);
    setSearch('');
    setHideParked(false);
  }

  return (
    <>
      <div className="vh">
        <h2>Fiches</h2>
      </div>

      <section className="card" aria-label="Filtres">
        <InfoButton text="Les fiches du projet, en liste ou en colonnes par étape. Les parkées (mises de côté) sont masquées au départ ; retire leur puce pour les voir." />
        <div className="bd">
          <div className="fbar">
            <input type="search" className="fsearch" aria-label="Rechercher une fiche" placeholder="Rechercher une fiche…" value={search} onChange={(e) => setSearch(e.target.value)} />
            {FILTER_KEYS.map((k) => (
              <FilterMenu
                key={k}
                label={FILTER_LABEL[k]}
                options={options[k]}
                picked={filters[k]}
                open={openMenu === k}
                onOpenChange={(o) => setOpenMenu(o ? k : null)}
                onToggle={(v) => toggle(k, v)}
              />
            ))}
            <span className="fres">{shown.length} résultats</span>
            {switcher}
          </div>
          {(hideParked || chips.length > 0 || scope) && (
            <div className="fbar">
              {scope && (
                <span className="achip">
                  <span>{scope.label}</span>
                  <button type="button" className="x" aria-label={`Retirer le filtre ${scope.label}`} onClick={() => setScope(null)}>
                    ×
                  </button>
                </span>
              )}
              {hideParked && (
                <span className="achip">
                  <b>Drapeau</b>
                  <span>parkée : masquée</span>
                  <button type="button" className="x" aria-label="Retirer le filtre parkée : masquée" onClick={() => setHideParked(false)}>
                    ×
                  </button>
                </span>
              )}
              {chips.map((c) => (
                <span className="achip" key={`${c.key}-${c.value}`}>
                  <span>{c.text}</span>
                  <button type="button" className="x" aria-label={`Retirer le filtre ${c.text}`} onClick={() => toggle(c.key, c.value)}>
                    ×
                  </button>
                </span>
              ))}
              <button type="button" className="lnkb" onClick={clearAll}>
                Tout effacer
              </button>
            </div>
          )}
        </div>
      </section>

      {mode === 'liste' ? (
        <section className="card">
          <h3 className="fhead">
            <span>Fiches</span>
            <span className="fcount">
              {shown.length} affichées sur {all.length}
            </span>
            <InfoButton text="Une ligne par fiche. Le titre complet s'affiche au survol. Les gestes que la méthode n'offre pas ne sont pas proposés." />
          </h3>
          <table className="tbl ftbl" aria-label="Fiches">
            <thead>
              <tr>
                <th>
                  Fiche <span className="note">(titre complet au survol)</span>
                </th>
                <th>Étape</th>
                <th>Priorité</th>
                <th>Objectif</th>
                <th>Version</th>
                <th>Bloquée</th>
                <th>Avis</th>
                <th>
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">
                    aucune fiche
                  </td>
                </tr>
              ) : (
                shown.map((r) => (
                  <tr key={r.fiche.id} {...openable(() => onOpenFiche(r.fiche.id), r.fiche.title)}>
                    <td className="ftitle">
                      <span className="rowtitle" title={r.fiche.title}>
                        {r.fiche.title}
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${STAGE_CHIP[r.stage]}`}>{STAGE_LABEL[r.stage]}</span>
                    </td>
                    <td>
                      <span className={`chip prio ${r.fiche.prio}`}>{r.fiche.prio}</span>
                    </td>
                    <td>{r.objectif ? <span className="chip ms" title={objName.get(r.objectif) ?? "nom non publié"}>{r.objectif}</span> : null}</td>
                    <td>{r.fiche.ver ? <span className="chip ver">{r.fiche.ver}</span> : null}</td>
                    <td>{r.fiche.blocked ? <BlockedChip reason={r.fiche.blocked} /> : null}</td>
                    <td>
                      <Avis r={r} />
                    </td>
                    <td className="rowact">
                      <RowActions fiche={r.fiche} onOpen={() => onOpenFiche(r.fiche.id)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      ) : (
        <FichesColumns rows={shown} process={project.process} onOpenFiche={onOpenFiche} />
      )}
    </>
  );
}

/** Le plan n'est pas là : on le dit, au lieu de compter zéro fiche. */
function FichesPlanMissing({ plan }: { plan: Exclude<NonNullable<BoardProject['plan']>, { state: 'ok' }> }): JSX.Element {
  return (
    <>
      <PageHead title="Fiches" />
      {plan.state === 'loading' ? (
        <section className="card">
          <div className="row">
            <span className="ttl" role="status">
              Fiches : lecture en cours
            </span>
          </div>
        </section>
      ) : (
        <Unavailable what="Fiches" reason={plan.reason} />
      )}
    </>
  );
}

export function FichesView({ project, onOpenFiche, query, initialFilters, initialScope }: FichesViewProps): JSX.Element {
  const [mode, setMode] = useState<Mode>('liste');
  if (project.plan && project.plan.state !== 'ok') return <FichesPlanMissing plan={project.plan} />;
  const switcher = (
    <span className="vsw" role="group" aria-label="Affichage des fiches">
      <button type="button" className={`icnb${mode === 'liste' ? ' on' : ''}`} title="Liste" aria-label="Liste" aria-pressed={mode === 'liste'} onClick={() => setMode('liste')}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 4h10M3 8h10M3 12h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <button type="button" className={`icnb${mode === 'colonnes' ? ' on' : ''}`} title="Colonnes" aria-label="Colonnes" aria-pressed={mode === 'colonnes'} onClick={() => setMode('colonnes')}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 3h3v10h-3zM6.5 3h3v10h-3zM10.5 3h3v10h-3z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </button>
    </span>
  );
  return <FichesPage project={project} onOpenFiche={onOpenFiche} query={query} initialFilters={initialFilters} initialScope={initialScope} mode={mode} switcher={switcher} />;
}
