/**
 * promesse — la promesse d'une décision de rétro, lue dans la capture (fiche 20261212140709207, ADR-091).
 *
 * Une action de rétro dit en une phrase (`mesure:`) comment on saura qu'elle a marché. Le champ
 * `promesse:` ajoute ce que la machine lit : une métrique, un seuil, une fenêtre, un départ, un juge.
 * Ici vit la FORME de ce champ ; le calcul du verdict est dans `core/verdict.ts`.
 *
 * PUR : aucune I/O.
 */

export const JUGES = ['sonde', 'agent', 'po'] as const;
export type Juge = (typeof JUGES)[number];

export const HORLOGES = ['clotures', 'jours'] as const;
export type Horloge = (typeof HORLOGES)[number];

/** Ce que la promesse tolère : au plus `max`, ou au moins `min`. */
export type Seuil = { max: number } | { min: number };

/** Quand la promesse commence : le lendemain de la décision, ou la livraison d'une fiche (son id). */
export type Depart = 'decision' | { livraison: string };

export interface Promesse {
  /** L'id d'une métrique du catalogue. Obligatoire pour un juge `sonde`. */
  metrique?: string;
  /** Obligatoire pour un juge `sonde`. */
  seuil?: Seuil;
  fenetre: { n: number; horloge: Horloge };
  depart: Depart;
  juge: Juge;
  /** Pourquoi la sonde ne suffit pas. Obligatoire pour un juge `agent` ou `po`. */
  raison_juge?: string;
}

/** Un défaut de forme : le champ (`promesse.seuil`…) et ce qui est attendu. */
export type Signaler = (field: string, message: string) => void;

const METRIQUE_ID = /^[a-z0-9][a-z0-9-]*$/;
const CLES = new Set(['metrique', 'seuil', 'fenetre', 'depart', 'juge', 'raison_juge']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const entierPositifOuNul = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function lireSeuil(raw: unknown, fail: Signaler): Seuil | undefined {
  const attendu = 'max ou min attendu : { max: n } ou { min: n }';
  if (!isRecord(raw)) {
    fail('promesse.seuil', attendu);
    return undefined;
  }
  const cles = Object.keys(raw);
  if (cles.length !== 1) {
    fail('promesse.seuil', cles.length === 0 ? attendu : `exactement une clé, max ou min, reçu ${cles.join(' et ')}`);
    return undefined;
  }
  const cle = cles[0] as string;
  if (cle !== 'max' && cle !== 'min') {
    fail('promesse.seuil', `${attendu}, reçu « ${cle} »`);
    return undefined;
  }
  const valeur = raw[cle];
  if (!entierPositifOuNul(valeur)) {
    fail('promesse.seuil', `entier positif ou nul attendu pour ${cle}`);
    return undefined;
  }
  return cle === 'max' ? { max: valeur } : { min: valeur };
}

function lireFenetre(raw: unknown, fail: Signaler): Promesse['fenetre'] | undefined {
  if (raw === undefined) {
    fail('promesse.fenetre', 'obligatoire : { n, horloge } (n clôtures ou n jours)');
    return undefined;
  }
  if (!isRecord(raw)) {
    fail('promesse.fenetre', 'un bloc { n, horloge } est attendu');
    return undefined;
  }
  let ok = true;
  if (typeof raw.n !== 'number' || !Number.isInteger(raw.n) || raw.n < 1) {
    fail('promesse.fenetre.n', 'entier positif attendu');
    ok = false;
  }
  if (!(HORLOGES as readonly unknown[]).includes(raw.horloge)) {
    fail('promesse.fenetre.horloge', `clotures ou jours attendu, reçu « ${String(raw.horloge ?? '')} »`);
    ok = false;
  }
  return ok ? { n: raw.n as number, horloge: raw.horloge as Horloge } : undefined;
}

function lireDepart(raw: unknown, fail: Signaler): Depart | undefined {
  if (raw === undefined) {
    fail('promesse.depart', 'obligatoire : decision, ou { livraison: "<id de fiche>" }');
    return undefined;
  }
  if (raw === 'decision') return 'decision';
  if (isRecord(raw) && Object.keys(raw).join() === 'livraison') {
    const id = raw.livraison;
    if (typeof id === 'string' && id.trim() !== '') return { livraison: id.trim() };
    if (typeof id === 'string') {
      fail('promesse.depart', 'chaîne vide : { livraison: "<id de fiche>" } attend l’id de la fiche de livraison');
      return undefined;
    }
    fail('promesse.depart', 'entre guillemets : l’id de la fiche de livraison est une chaîne, sans guillemets YAML en fait un nombre qui perd des chiffres');
    return undefined;
  }
  fail('promesse.depart', 'decision ou { livraison: "<id de fiche>" } attendu');
  return undefined;
}

/**
 * Lit le champ `promesse:` d'une action. `mesure` est la phrase de l'action : sans elle, une promesse
 * n'a rien à compléter. Rend la promesse si tout est conforme, sinon `undefined` après avoir signalé
 * chaque défaut par `fail(champ, message)`.
 */
export function lirePromesse(raw: unknown, mesure: string, fail: Signaler): Promesse | undefined {
  if (!isRecord(raw)) {
    fail('promesse', 'un bloc YAML est attendu (metrique, seuil, fenetre, depart, juge)');
    return undefined;
  }
  let ok = true;
  const refuse: Signaler = (field, message) => {
    ok = false;
    fail(field, message);
  };
  if (mesure === '') refuse('promesse', 'une promesse accompagne une phrase « mesure » non vide : elle la rend lisible par la machine');
  for (const cle of Object.keys(raw)) if (!CLES.has(cle)) refuse(`promesse.${cle}`, `champ inconnu (attendus : ${[...CLES].join(', ')})`);

  const juge = raw.juge === undefined ? 'sonde' : raw.juge;
  if (!(JUGES as readonly unknown[]).includes(juge)) refuse('promesse.juge', `sonde, agent ou po attendu, reçu « ${String(juge)} »`);
  const parSonde = juge === 'sonde';

  let metrique: string | undefined;
  if (raw.metrique === undefined) {
    if (parSonde) refuse('promesse.metrique', 'obligatoire pour un juge sonde : l’id d’une métrique du catalogue');
  } else if (typeof raw.metrique !== 'string' || !METRIQUE_ID.test(raw.metrique)) {
    refuse('promesse.metrique', `id de métrique attendu (minuscules, chiffres et tirets), reçu « ${String(raw.metrique)} »`);
  } else metrique = raw.metrique;

  let seuil: Seuil | undefined;
  if (raw.seuil === undefined) {
    if (parSonde) refuse('promesse.seuil', 'obligatoire pour un juge sonde : { max: n } ou { min: n }');
  } else {
    seuil = lireSeuil(raw.seuil, refuse);
  }

  const fenetre = lireFenetre(raw.fenetre, refuse);
  const depart = lireDepart(raw.depart, refuse);

  const raison = typeof raw.raison_juge === 'string' ? raw.raison_juge.trim() : '';
  if (raw.raison_juge !== undefined && typeof raw.raison_juge !== 'string') refuse('promesse.raison_juge', 'texte attendu');
  else if (!parSonde && (JUGES as readonly unknown[]).includes(juge) && raison === '') refuse('promesse.raison_juge', `obligatoire pour un juge ${String(juge)} : pourquoi la sonde ne suffit pas`);

  if (!ok || fenetre === undefined || depart === undefined) return undefined;
  return {
    ...(metrique !== undefined ? { metrique } : {}),
    ...(seuil !== undefined ? { seuil } : {}),
    fenetre,
    depart,
    juge: juge as Juge,
    ...(raison !== '' ? { raison_juge: raison } : {}),
  };
}
