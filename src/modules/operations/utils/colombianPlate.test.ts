import { describe, it, expect } from 'vitest';
import {
  normalizePlate,
  isValidInternationalPlate,
  resolveCategoryFromPlate,
} from './colombianPlate';

describe('colombianPlate — soporte Colombia e internacional', () => {
  const categories = [
    { id: 'car', name: 'Carro', icon: 'car' },
    { id: 'moto', name: 'Moto', icon: 'motorcycle' },
  ];

  it('auto-detecta carro y moto para organizaciones de Colombia', () => {
    expect(resolveCategoryFromPlate('ABC123', categories, { country: 'Colombia', currency: 'COP' }).categoryId).toBe('car');
    expect(resolveCategoryFromPlate('ZGT26F', categories, { country: 'CO', currency: 'COP' }).categoryId).toBe('moto');
  });

  it('no rechaza ni bloquea placas internacionales en organizaciones fuera de Colombia', () => {
    expect(normalizePlate(' 1234-BCD ')).toBe('1234BCD');
    expect(isValidInternationalPlate('1234-BCD')).toBe(true);
    const res = resolveCategoryFromPlate('1234BCD', categories, { country: 'España', currency: 'EUR' });
    expect(res.message).toBeNull();
    expect(res.reason).toBe('unknown_format');

    const onlyCars = [{ id: 'car', name: 'Carro', icon: 'car' }];
    const mx = resolveCategoryFromPlate('ZGT26F', onlyCars, { country: 'México', currency: 'MXN' });
    expect(mx.categoryId).toBe('car');
    expect(mx.message).toBeNull();
  });
});
