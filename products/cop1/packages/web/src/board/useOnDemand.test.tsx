/**
 * La lecture à la demande (fiche 20261129134050107) : une demande par adresse, jamais de réponse d'une
 * autre adresse, et chaque échec dit pourquoi.
 */
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isProfilObjet, isRegleObjet } from './onDemandModel.js';
import { lawObjectUrl, useOnDemand } from './useOnDemand.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

const answer = (status: number, body: unknown): Response => ({ ok: status < 400, status, json: async () => body }) as Response;

describe('lawObjectUrl', () => {
  it('encode le projet et l’identifiant', () => {
    expect(lawObjectUrl('vec torz', 'regle', 'a/b')).toBe('/api/law-object/vec%20torz?genre=regle&id=a%2Fb');
  });
});

describe('useOnDemand', () => {
  it('sans adresse : rien n’est demandé', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useOnDemand(null, 'objet', isRegleObjet));
    expect(result.current).toEqual({ kind: 'idle' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lit la valeur publiée', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => answer(200, { state: 'ok', objet: { texte: 'T' } })));
    const { result } = renderHook(() => useOnDemand('/x', 'objet', isRegleObjet));
    expect(result.current).toEqual({ kind: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ kind: 'ok', value: { texte: 'T' } }));
  });

  it.each([
    ['un refus du serveur', answer(400, { error: 'identifiant_refuse', message: 'Identifiant refusé.' }), 'Identifiant refusé.'],
    ['une méthode plus ancienne', answer(200, { state: 'unavailable', reason: 'objet inconnu' }), 'objet inconnu'],
    ['une réponse mal formée', answer(200, { state: 'ok', objet: { bundles: 1 } }), 'réponse incomplète de la méthode'],
    ['une réponse sans raison', answer(502, {}), 'réponse 502'],
  ])('%s : non publié, avec la raison', async (_nom, response, reason) => {
    vi.stubGlobal('fetch', vi.fn(async () => response));
    const { result } = renderHook(() => useOnDemand('/x', 'objet', isProfilObjet));
    await waitFor(() => expect(result.current).toEqual({ kind: 'unavailable', reason }));
  });

  it('une réponse illisible ou un serveur injoignable le disent', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 500, json: async () => Promise.reject(new SyntaxError('x')) }) as unknown as Response));
    const illisible = renderHook(() => useOnDemand('/x', 'objet', isRegleObjet));
    await waitFor(() => expect(illisible.result.current).toEqual({ kind: 'unavailable', reason: expect.stringContaining('illisible') }));
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('coupé'))));
    const coupe = renderHook(() => useOnDemand('/x', 'objet', isRegleObjet));
    await waitFor(() => expect(coupe.result.current).toEqual({ kind: 'unavailable', reason: 'serveur de mission control injoignable' }));
  });

  it('une autre adresse ne montre jamais la réponse de la précédente', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => answer(200, { state: 'ok', objet: { texte: url } })));
    const { result, rerender } = renderHook(({ url }) => useOnDemand(url, 'objet', isRegleObjet), { initialProps: { url: '/a' } });
    await waitFor(() => expect(result.current).toEqual({ kind: 'ok', value: { texte: '/a' } }));
    rerender({ url: '/b' });
    expect(result.current).toEqual({ kind: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ kind: 'ok', value: { texte: '/b' } }));
  });
});
