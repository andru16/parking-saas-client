import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }));

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  return {
    default: {
      create: () => ({ post: postMock }),
      isAxiosError: (payload: unknown) => actual.default.isAxiosError(payload),
    },
  };
});

vi.mock('@/modules/auth/authEvents', () => ({
  notifySessionExpired: vi.fn(),
}));

function axiosError(status?: number, code?: string) {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: status ? `Request failed with status code ${status}` : 'Network Error',
    code: code ?? (status ? 'ERR_BAD_RESPONSE' : 'ERR_NETWORK'),
    response: status
      ? {
          status,
          data: {},
          statusText: 'Error',
          headers: {},
          config: {},
        }
      : undefined,
  };
}

describe('refreshAccessToken', () => {
  beforeEach(async () => {
    postMock.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    tokenStorage.set('existing-access-token');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');
    vi.mocked(notifySessionExpired).mockClear();
  });

  afterEach(() => {
    vi.resetModules();
  });

  it('guarda el nuevo access token cuando el refresh responde bien', async () => {
    postMock.mockResolvedValue({ data: { data: { accessToken: 'fresh-token' } } });
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');

    await expect(refreshAccessToken()).resolves.toBe('fresh-token');
    expect(tokenStorage.get()).toBe('fresh-token');
  });

  it('cierra la sesión solo si el servidor responde 401', async () => {
    postMock.mockRejectedValue(axiosError(401));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken({ silent: false })).resolves.toBeNull();
    expect(tokenStorage.get()).toBeNull();
    expect(notifySessionExpired).toHaveBeenCalledTimes(1);
  });

  it('cierra la sesión si el servidor responde 403', async () => {
    postMock.mockRejectedValue(axiosError(403));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(tokenStorage.get()).toBeNull();
    expect(notifySessionExpired).toHaveBeenCalledTimes(1);
  });

  it('no cierra la sesión ante un error de red', async () => {
    postMock.mockRejectedValue(axiosError(undefined, 'ERR_NETWORK'));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken({ silent: false })).resolves.toBeNull();
    expect(tokenStorage.get()).toBe('existing-access-token');
    expect(notifySessionExpired).not.toHaveBeenCalled();
  });

  it('no cierra la sesión ante un timeout', async () => {
    postMock.mockRejectedValue(axiosError(undefined, 'ECONNABORTED'));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(tokenStorage.get()).toBe('existing-access-token');
    expect(notifySessionExpired).not.toHaveBeenCalled();
  });

  it('no cierra la sesión ante un 502/504 transitorio', async () => {
    postMock.mockRejectedValue(axiosError(502));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken({ silent: false })).resolves.toBeNull();
    expect(tokenStorage.get()).toBe('existing-access-token');
    expect(notifySessionExpired).not.toHaveBeenCalled();

    postMock.mockRejectedValue(axiosError(504));
    await expect(refreshAccessToken({ silent: false })).resolves.toBeNull();
    expect(tokenStorage.get()).toBe('existing-access-token');
    expect(notifySessionExpired).not.toHaveBeenCalled();
  });

  it('en modo silent un 401 limpia el token pero no notifica expiración', async () => {
    postMock.mockRejectedValue(axiosError(401));
    const { refreshAccessToken } = await import('@/modules/auth/authSession');
    const { tokenStorage } = await import('@/modules/auth/tokenStorage');
    const { notifySessionExpired } = await import('@/modules/auth/authEvents');

    await expect(refreshAccessToken({ silent: true })).resolves.toBeNull();
    expect(tokenStorage.get()).toBeNull();
    expect(notifySessionExpired).not.toHaveBeenCalled();
  });
});
