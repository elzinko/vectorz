/**
 * Lit UN objet que le serveur local relaie à la demande (`/api/law-object/…`, `/api/fiche/…` ; fiches
 * 20261129134050107 et 20261129134050138). Contrairement à `useDaemonContract` (un contrat en mémoire,
 * relu en boucle), l'objet est demandé une seule fois par adresse : le serveur lance la commande de la
 * méthode, et un échec dit pourquoi (`non publié`), jamais une page vide. Sans adresse (`null`), rien
 * n'est demandé.
 */
import { useEffect, useState } from 'react';

export type OnDemandState<T> =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; value: T }
  | { kind: 'unavailable'; reason: string };

const UNREACHABLE = 'serveur de mission control injoignable';

/** L'adresse d'un objet de la loi ; le serveur local valide le genre et l'identifiant. */
export const lawObjectUrl = (projet: string, genre: 'regle' | 'bundle' | 'profile', id: string): string =>
  `/api/law-object/${encodeURIComponent(projet)}?genre=${genre}&id=${encodeURIComponent(id)}`;

/** L'adresse de la « prête » d'un projet : le socle, les ajouts, le seuil de lot (fiche 20261129163317180). */
export const dorUrl = (projet: string): string => `/api/dor/${encodeURIComponent(projet)}`;

/** L'adresse du corps d'une fiche. */
export const ficheUrl = (projet: string, id: string): string => `/api/fiche/${encodeURIComponent(projet)}?id=${encodeURIComponent(id)}`;

async function fetchOnDemand<T>(url: string, field: string, isUsable: (v: unknown) => v is T): Promise<OnDemandState<T>> {
  try {
    const res = await fetch(url);
    let body: Record<string, unknown>;
    try {
      body = (await res.json()) as Record<string, unknown>;
      if (typeof body !== 'object' || body === null) throw new TypeError('réponse sans objet');
    } catch {
      return { kind: 'unavailable', reason: `réponse illisible du serveur de mission control (HTTP ${res.status})` };
    }
    if (body.state === 'ok') {
      const value = body[field];
      return isUsable(value) ? { kind: 'ok', value } : { kind: 'unavailable', reason: 'réponse incomplète de la méthode' };
    }
    const reason = [body.reason, body.message, body.error].find((r): r is string => typeof r === 'string');
    return { kind: 'unavailable', reason: reason ?? `réponse ${res.status}` };
  } catch {
    return { kind: 'unavailable', reason: UNREACHABLE };
  }
}

export function useOnDemand<T>(url: string | null, field: string, isUsable: (v: unknown) => v is T): OnDemandState<T> {
  // La réponse garde l'adresse qu'elle a lue : une autre adresse (autre fiche) ne montre jamais l'ancienne réponse.
  const [reading, setReading] = useState<{ url: string; state: OnDemandState<T> } | null>(null);
  useEffect(() => {
    if (url === null) return;
    let alive = true;
    void fetchOnDemand(url, field, isUsable).then((state) => {
      if (alive) setReading({ url, state });
    });
    return () => {
      alive = false;
    };
  }, [url, field, isUsable]);
  if (url === null) return { kind: 'idle' };
  return reading?.url === url ? reading.state : { kind: 'loading' };
}
