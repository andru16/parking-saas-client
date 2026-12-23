import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasRecentStaleChunkReload,
  isChunkLoadError,
  reloadOnceForStaleChunk,
} from '@/utils/staleChunkReload';

describe('staleChunkReload', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('detecta el error de módulo dinámico de Vite', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://parking-saas-client.vercel.app/assets/DashboardPage-abc.js',
        ),
      ),
    ).toBe(true);
    expect(isChunkLoadError(new Error('otro fallo'))).toBe(false);
  });

  it('recarga una sola vez y luego bloquea el bucle', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });

    expect(reloadOnceForStaleChunk()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(hasRecentStaleChunkReload()).toBe(true);

    expect(reloadOnceForStaleChunk()).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
