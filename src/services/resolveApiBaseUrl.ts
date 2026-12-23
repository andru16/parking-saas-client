/**
 * Base URL del API.
 *
 * - Desarrollo (`vite`): siempre `/api` (proxy → localhost:3000). No depende de Vercel.
 * - Producción: same-origin `/api` por defecto. En Vercel un rewrite envía esas
 *   peticiones al core, de modo que la cookie HttpOnly `refresh_token` sea
 *   first-party (`.vercel.app` está en la Public Suffix List y el navegador
 *   bloquea cookies de terceros).
 * - Si `VITE_API_URL` es una URL custom que no es el core de Vercel, se respeta
 *   (self-host u otro backend).
 */

const DEFAULT_VERCEL_CORE_HOST = 'parking-saas-core.vercel.app';
const SAME_ORIGIN_API = '/api';

const PLACEHOLDER_MARKERS = [
  'tu-backend',
  'tu-api',
  'your-api',
  'your-backend',
  'mi_backend',
  'mi-backend',
  'example.com',
  'localhost:3000',
];

function isPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

function ensureApiSuffix(absoluteUrl: string): string {
  try {
    const url = new URL(absoluteUrl);
    const path = url.pathname.replace(/\/+$/, '') || '';
    if (path === '/api' || path.endsWith('/api')) {
      return `${url.origin}${path}`;
    }
    return `${url.origin}/api`;
  } catch {
    return absoluteUrl;
  }
}

function readHostname(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.location?.hostname;
}

function isVercelAppHost(hostname: string | undefined): boolean {
  if (!hostname) return false;
  const host = hostname.toLowerCase();
  return host === 'vercel.app' || host.endsWith('.vercel.app');
}

function isDefaultVercelCoreApi(value: string): boolean {
  try {
    const url = new URL(ensureApiSuffix(value));
    return url.hostname === DEFAULT_VERCEL_CORE_HOST;
  } catch {
    return value.toLowerCase().includes(DEFAULT_VERCEL_CORE_HOST);
  }
}

export function resolveApiBaseUrl(
  raw: string | undefined = import.meta.env.VITE_API_URL,
  hostname: string | undefined = readHostname(),
): string {
  // Local: proxy de Vite. No tocar.
  if (import.meta.env.DEV) {
    const local = (raw ?? '/api').trim().replace(/\/+$/, '');
    if (!local || local.startsWith('/')) return local || '/api';
    // Si alguien pone URL absoluta en .env local, respetarla (tests puntuales)
    if (isPlaceholder(local)) return '/api';
    return ensureApiSuffix(local);
  }

  // Producción / preview build
  const value = (raw ?? '').trim().replace(/\/+$/, '');

  if (!value || value.startsWith('/') || isPlaceholder(value)) {
    return SAME_ORIGIN_API;
  }

  const absolute = ensureApiSuffix(value);

  // Las env vars del proyecto en Vercel pueden seguir con la URL antigua del
  // core. En *.vercel.app hay que pasar por el proxy same-origin.
  if (isDefaultVercelCoreApi(absolute) && isVercelAppHost(hostname)) {
    return SAME_ORIGIN_API;
  }

  return absolute;
}
