import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatCurrency,
  getLocaleForCurrency,
  setActiveOrgLocale,
  isColombianOrganization,
} from './localeFormat';

describe('localeFormat', () => {
  beforeEach(() => {
    setActiveOrgLocale(null);
  });

  it('mapea monedas a locales esperados', () => {
    expect(getLocaleForCurrency('COP')).toBe('es-CO');
    expect(getLocaleForCurrency('USD')).toBe('en-US');
    expect(getLocaleForCurrency('MXN')).toBe('es-MX');
    expect(getLocaleForCurrency('PEN')).toBe('es-PE');
    expect(getLocaleForCurrency('CLP')).toBe('es-CL');
    expect(getLocaleForCurrency('ARS')).toBe('es-AR');
    expect(getLocaleForCurrency('EUR')).toBe('es-ES');
  });

  it('usa la moneda de la organización activa automáticamente', () => {
    setActiveOrgLocale({ currency: 'USD', timezone: 'America/New_York', country: 'Estados Unidos' });
    expect(formatCurrency(19.5)).toContain('19.50');
    expect(formatCurrency(19.5)).toContain('$');

    setActiveOrgLocale({ currency: 'EUR', timezone: 'Europe/Madrid', country: 'España' });
    expect(formatCurrency(25)).toContain('€');
  });

  it('identifica correctamente organizaciones de Colombia vs otros países', () => {
    expect(isColombianOrganization({ country: 'Colombia', currency: 'COP' })).toBe(true);
    expect(isColombianOrganization({ country: 'México', currency: 'MXN' })).toBe(false);
    expect(isColombianOrganization({ country: 'España', currency: 'EUR' })).toBe(false);
  });
});
