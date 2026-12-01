/**
 * ezkRelayCache — le cache court des lectures à la demande (fiches 20261129134050107 et
 * 20261129134050138). Une réponse publiée est gardée `ttlMs` (même durée que la loi : cinq minutes) ;
 * deux demandes identiques en cours partagent la même exécution ; une réponse qui n'est pas « ok »
 * n'est jamais gardée (une erreur passagère ne colle pas à l'écran) ; au plus `maxEntries` réponses
 * sont gardées, les plus anciennes sortent.
 */

export interface CachedReply {
  status: number;
  body: unknown;
}

export interface RelayCacheOptions {
  ttlMs?: number;
  maxEntries?: number;
  now?: () => number;
}

const DEFAULT_TTL_MS = 5 * 60_000;
const DEFAULT_MAX_ENTRIES = 200;

const isPublished = (reply: CachedReply): boolean =>
  reply.status === 200 &&
  typeof reply.body === 'object' &&
  reply.body !== null &&
  (reply.body as { state?: unknown }).state === 'ok';

export class RelayCache {
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;
  private readonly kept = new Map<string, { at: number; reply: CachedReply }>();
  private readonly running = new Map<string, Promise<CachedReply>>();

  constructor({
    ttlMs = DEFAULT_TTL_MS,
    maxEntries = DEFAULT_MAX_ENTRIES,
    now = Date.now,
  }: RelayCacheOptions = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
  }

  /** La réponse gardée et fraîche, sinon l'exécution en cours, sinon une nouvelle exécution de `produce`. */
  get(key: string, produce: () => Promise<CachedReply>): Promise<CachedReply> {
    const hit = this.kept.get(key);
    if (hit && this.now() - hit.at < this.ttlMs) return Promise.resolve(hit.reply);
    this.kept.delete(key);
    const shared = this.running.get(key);
    if (shared) return shared;
    const started = produce()
      .then((reply) => {
        if (isPublished(reply)) this.keep(key, reply);
        return reply;
      })
      .finally(() => this.running.delete(key));
    this.running.set(key, started);
    return started;
  }

  private keep(key: string, reply: CachedReply): void {
    this.kept.set(key, { at: this.now(), reply });
    while (this.kept.size > this.maxEntries) {
      const oldest = this.kept.keys().next().value;
      if (oldest === undefined) break;
      this.kept.delete(oldest);
    }
  }
}
