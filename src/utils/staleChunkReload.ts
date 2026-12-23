const RELOAD_KEY = 'parking_saas_stale_chunk_reload_at';
const RELOAD_GUARD_MS = 30_000;

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && error && 'message' in error) {
    return String((error as { message: unknown }).message ?? '');
  }
  return '';
}

/** Fallos típicos de chunks viejos tras un deploy de Vite. */
export function isChunkLoadError(error: unknown): boolean {
  const message = errorMessage(error);
  return (
    /failed to fetch dynamically imported module/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /importing a module script failed/i.test(message) ||
    /loading chunk \S+ failed/i.test(message) ||
    /unable to preload css/i.test(message)
  );
}

export function hasRecentStaleChunkReload(now = Date.now()): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && now - ts < RELOAD_GUARD_MS;
  } catch {
    return false;
  }
}

/**
 * Recarga una sola vez. El timestamp en sessionStorage evita un bucle infinito
 * si el chunk sigue sin poder cargarse.
 */
export function reloadOnceForStaleChunk(): boolean {
  if (hasRecentStaleChunkReload()) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage puede fallar en modo privado estricto; igual intentamos recargar.
  }
  window.location.reload();
  return true;
}

export function installStaleChunkRecovery(): void {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadOnceForStaleChunk();
  });
}
