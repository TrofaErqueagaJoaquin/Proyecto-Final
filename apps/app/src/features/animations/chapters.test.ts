import {
  chaptersFor,
  chapterStill,
  FADE_MS,
  HOLD_MS,
  MIN_DWELL_MS,
  passesToShow,
  passMs,
  segmentFrame,
} from './chapters';
import type { Scene } from './engine';

const scene = (extra: Partial<Scene> = {}): Scene => ({
  duration: 4000,
  still: 0.3,
  bg: 'mint',
  elements: [],
  ...extra,
});

describe('chaptersFor', () => {
  it('usa los tramos de la escena si hay uno por paso', () => {
    const chapters = [
      { from: 0, to: 0.4 },
      { from: 0.4, to: 0.7 },
      { from: 0.7, to: 1 },
    ];
    expect(chaptersFor(scene({ chapters }), 3)).toBe(chapters);
  });

  it('sin tramos (escena genérica), reparte la vuelta en partes iguales', () => {
    expect(chaptersFor(scene(), 4)).toEqual([
      { from: 0, to: 0.25 },
      { from: 0.25, to: 0.5 },
      { from: 0.5, to: 0.75 },
      { from: 0.75, to: 1 },
    ]);
  });

  it('si la cantidad de tramos no coincide con la de pasos, también reparte', () => {
    const chapters = [
      { from: 0, to: 0.5 },
      { from: 0.5, to: 1 },
    ];
    expect(chaptersFor(scene({ chapters }), 3)).toEqual([
      { from: 0, to: 1 / 3 },
      { from: 1 / 3, to: 2 / 3 },
      { from: 2 / 3, to: 1 },
    ]);
  });

  it('descarta tramos inválidos', () => {
    const chapters = [
      { from: 0.5, to: 0.2 },
      { from: 0.5, to: 1.2 },
    ];
    expect(chaptersFor(scene({ chapters }), 2)).toEqual([
      { from: 0, to: 0.5 },
      { from: 0.5, to: 1 },
    ]);
  });

  it('sin pasos, sin tramos', () => {
    expect(chaptersFor(scene(), 0)).toEqual([]);
  });
});

describe('chapterStill', () => {
  it('usa el cuadro quieto de la escena si cae en el tramo; si no, el punto medio', () => {
    expect(chapterStill(scene({ still: 0.3 }), { from: 0.25, to: 0.5 })).toBe(0.3);
    expect(chapterStill(scene({ still: 0.3 }), { from: 0.5, to: 0.75 })).toBe(0.625);
  });
});

describe('segmentFrame', () => {
  // Tramo de 0,25 a 0,5 de una vuelta de 4 s: se reproduce en 1 s.
  const s = scene();
  const c = { from: 0.25, to: 0.5 };

  it('arranca en el principio del tramo, apareciendo', () => {
    expect(segmentFrame(s, c, 0)).toEqual({ t: 0.25, opacity: 0, progress: 0, passes: 0 });
  });

  it('avanza a velocidad real', () => {
    const f = segmentFrame(s, c, 500);
    expect(f.t).toBeCloseTo(0.375);
    expect(f.opacity).toBe(1);
    expect(f.progress).toBeCloseTo(0.5);
  });

  it('sostiene el último cuadro y después se desvanece', () => {
    expect(segmentFrame(s, c, 1000 + HOLD_MS / 2)).toEqual({
      t: 0.5,
      opacity: 1,
      progress: 1,
      passes: 0,
    });
    const fading = segmentFrame(s, c, 1000 + HOLD_MS + FADE_MS / 2);
    expect(fading.t).toBe(0.5);
    expect(fading.opacity).toBeCloseTo(0.5);
  });

  it('cuenta las pasadas y vuelve a empezar', () => {
    const f = segmentFrame(s, c, passMs(s, c) * 2 + 10);
    expect(f.passes).toBe(2);
    expect(f.t).toBeCloseTo(0.25 + 0.25 * 0.01);
  });
});

describe('passesToShow', () => {
  it('un tramo largo se muestra una sola vez', () => {
    expect(passesToShow(scene({ duration: 20_000 }), { from: 0, to: 0.5 })).toBe(1);
  });

  it('uno corto se repite hasta llegar al mínimo', () => {
    const s = scene({ duration: 2000 });
    const c = { from: 0, to: 0.25 };
    const n = passesToShow(s, c);
    expect(n).toBeGreaterThan(1);
    expect(n * passMs(s, c)).toBeGreaterThanOrEqual(MIN_DWELL_MS);
    expect((n - 1) * passMs(s, c)).toBeLessThan(MIN_DWELL_MS);
  });
});
