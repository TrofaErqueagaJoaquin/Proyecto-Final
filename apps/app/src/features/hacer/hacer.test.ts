import { cheerFor, clock } from './format';

describe('Hagámoslo ahora', () => {
  it('Brote arranca, da ánimo y avisa el último paso', () => {
    expect(cheerFor(0, 4)).toBe('¡Arrancamos! Sin apuro.');
    expect(cheerFor(3, 4)).toBe('¡Último paso! Ya casi.');
    expect(cheerFor(1, 4)).not.toBe(cheerFor(2, 4));
  });

  it('el reloj muestra minutos y segundos', () => {
    expect(clock(15 * 60_000)).toBe('15:00');
    expect(clock(61_500)).toBe('1:02');
    expect(clock(0)).toBe('0:00');
  });
});
