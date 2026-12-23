import axios from 'axios';

/** El servidor rechazó la sesión (cookie/token inválidos o revocados). */
export function isAuthRefreshRejection(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 401 || status === 403;
}
