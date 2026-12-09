/**
 * Le catalogue des règles de la méthode, sur la page Règles (fiche 20261209070145678) : toutes les
 * règles publiées, chacune avec son effet sur le projet dit en mots. Il vivait dans un onglet de
 * l'Annuaire ; la page Règles réunit désormais ce catalogue et les règles en vigueur ici.
 */
import { useState } from 'react';
import { MoreFoot } from './AnnuaireTabs.js';
import { InfoButton } from './Chrome.js';
import { openable } from './clickable.js';
import { EFFET_FILTERS, EFFET_LABEL, type EffetFilterId, appliqueePar, categoriesDe, filterRules, paquetsDe, ruleCounts, verifieePar } from './annuaireModel.js';
import { type LawData, titreClair } from './lawModel.js';
import { type ObjetRef, regleRef } from './objetModel.js';

const RULES_PAGE = 20;

const SOURCE_CATALOGUE =
  "Toutes les règles de la méthode, qu'elles s'appliquent à ce projet ou non. Une règle s'applique quand le profil du projet prend son paquet, quand un skill la lit au démarrage, ou quand le projet l'ajoute. Source : ezk law show --json.";

export function RulesCatalogue({
  law,
  projectName,
  onOpenObjet,
  initialCategorie = '',
}: {
  law: LawData;
  projectName: string;
  onOpenObjet: (ref: ObjetRef) => void;
  /** La catégorie sur laquelle le catalogue s'ouvre (depuis la page d'une recette) ; vide = toutes. */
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
    <section className="card" aria-label="Tout le catalogue">
      <h3>
        Tout le catalogue de la méthode
        <span className="law-count" aria-label="Comptes des règles">
          {counts.total} au catalogue · {counts.appliquees} s'appliquent à {projectName} · {counts.nullePart} ne s'appliquent nulle part
          {counts.citees > 0 && ` · ${counts.citees} citées sans être installées`}
        </span>
        <InfoButton text={SOURCE_CATALOGUE} />
      </h3>
      <div className="law-filters">
        <span>Effet ici :</span>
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
              <th>Effet ici</th>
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
                  <td className="n" title={par.join(', ') || undefined}>
                    {par.length || '—'}
                  </td>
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
