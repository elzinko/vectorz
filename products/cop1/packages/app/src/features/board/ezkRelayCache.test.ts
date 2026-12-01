/**
 * Le cache court des lectures à la demande : horloge injectée, une exécution pour des demandes
 * identiques, aucune erreur gardée, une borne.
 */
import { describe, expect, it, vi } from 'vitest';
import { type CachedReply, RelayCache } from './ezkRelayCache.js';

const ok: CachedReply = { status: 200, body: { state: 'ok', objet: 1 } };
const unavailable: CachedReply = { status: 200, body: { state: 'unavailable', reason: 'x' } };

function setup(options: { ttlMs?: number; maxEntries?: number } = {}) {
  let time = 1000;
  const cache = new RelayCache({ ...options, now: () => time });
  return {
    cache,
    advance: (ms: number) => {
      time += ms;
      return time;
    },
  };
}

describe('RelayCache', () => {
  it('sert le deuxième appel sans relancer la commande', async () => {
    const { cache } = setup();
    const produce = vi.fn(async () => ok);
    expect(await cache.get('k', produce)).toBe(ok);
    expect(await cache.get('k', produce)).toBe(ok);
    expect(produce).toHaveBeenCalledTimes(1);
  });

  it('une réponse expirée est relue', async () => {
    const { cache, advance } = setup({ ttlMs: 100 });
    const produce = vi.fn(async () => ok);
    await cache.get('k', produce);
    advance(99);
    await cache.get('k', produce);
    expect(produce).toHaveBeenCalledTimes(1);
    advance(1);
    await cache.get('k', produce);
    expect(produce).toHaveBeenCalledTimes(2);
  });

  it('une réponse non publiée, un refus ou un échec ne sont pas gardés', async () => {
    const { cache } = setup();
    for (const reply of [
      unavailable,
      { status: 400, body: { error: 'x' } },
      { status: 500, body: null },
    ]) {
      const produce = vi.fn(async () => reply);
      await cache.get('k', produce);
      await cache.get('k', produce);
      expect(produce).toHaveBeenCalledTimes(2);
    }
  });

  it('des demandes identiques en cours partagent une seule exécution', async () => {
    const { cache } = setup();
    let release: (r: CachedReply) => void = () => {};
    const produce = vi.fn(
      () =>
        new Promise<CachedReply>((resolve) => {
          release = resolve;
        }),
    );
    const demandes = [cache.get('k', produce), cache.get('k', produce), cache.get('k', produce)];
    release(ok);
    expect(await Promise.all(demandes)).toEqual([ok, ok, ok]);
    expect(produce).toHaveBeenCalledTimes(1);
  });

  it('une exécution qui échoue libère la clé : la demande suivante relance', async () => {
    const { cache } = setup();
    await expect(cache.get('k', () => Promise.reject(new Error('boum')))).rejects.toThrow('boum');
    const produce = vi.fn(async () => ok);
    await cache.get('k', produce);
    expect(produce).toHaveBeenCalledTimes(1);
  });

  it('des clés différentes ne se mélangent pas', async () => {
    const { cache } = setup();
    const produce = vi.fn(async () => ok);
    await cache.get('a', produce);
    await cache.get('b', produce);
    expect(produce).toHaveBeenCalledTimes(2);
  });

  it('la borne est respectée : les plus anciennes entrées sortent', async () => {
    const { cache } = setup({ maxEntries: 2 });
    const produce = vi.fn(async () => ok);
    for (const k of ['a', 'b', 'c']) await cache.get(k, produce);
    expect(produce).toHaveBeenCalledTimes(3);
    await cache.get('c', produce);
    await cache.get('b', produce);
    expect(produce).toHaveBeenCalledTimes(3);
    await cache.get('a', produce);
    expect(produce).toHaveBeenCalledTimes(4);
  });
});
