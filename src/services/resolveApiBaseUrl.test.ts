import { describe, expect, it, vi, afterEach } from 'vitest';

describe('resolveApiBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('en DEV usa /api aunque VITE_API_URL sea placeholder', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('PROD', false);
    vi.stubEnv('VITE_API_URL', 'https://tu-backend.vercel.app');
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('https://tu-backend.vercel.app')).toBe('/api');
  });

  it('en DEV respeta /api relativo', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('PROD', false);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('/api')).toBe('/api');
  });

  it('en PROD usa /api same-origin si VITE_API_URL falta', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl(undefined, 'parking-saas-client.vercel.app')).toBe('/api');
  });

  it('en PROD reemplaza placeholder por /api same-origin', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('https://tu-backend.vercel.app', 'parking-saas-client.vercel.app')).toBe(
      '/api',
    );
  });

  it('en PROD no deja /api relativo apuntando al core externo', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('/api', 'parking-saas-client.vercel.app')).toBe('/api');
  });

  it('en PROD sobre *.vercel.app ignora la URL antigua del core', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(
      resolveApiBaseUrl(
        'https://parking-saas-core.vercel.app/api',
        'parking-saas-client.vercel.app',
      ),
    ).toBe('/api');
    expect(
      resolveApiBaseUrl('https://parking-saas-core.vercel.app', 'preview-xyz.vercel.app'),
    ).toBe('/api');
  });

  it('en PROD respeta una URL custom que no es el core de Vercel', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('https://api.midominio.com', 'app.midominio.com')).toBe(
      'https://api.midominio.com/api',
    );
    expect(resolveApiBaseUrl('https://api.midominio.com/api', 'parking-saas-client.vercel.app')).toBe(
      'https://api.midominio.com/api',
    );
  });

  it('en PROD fuera de *.vercel.app puede usar la URL explícita del core', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('PROD', true);
    const { resolveApiBaseUrl } = await import('./resolveApiBaseUrl');
    expect(resolveApiBaseUrl('https://parking-saas-core.vercel.app', 'app.midominio.com')).toBe(
      'https://parking-saas-core.vercel.app/api',
    );
  });
});
