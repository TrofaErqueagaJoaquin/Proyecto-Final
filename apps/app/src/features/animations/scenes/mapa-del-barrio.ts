import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { stand, walkA, walkB } from '../poses';

// Mapa del barrio: el adulto y el chico salen de casa, pasan el árbol y paran en la esquina, donde
// el chico señala el cartel; vuelven caminando y en la hoja se dibujan solas las calles.
const k = 0.7;
const STEPS = 6;
const STRIDE = 16;
const OUT = [0.04, 0.36] as const; // ida
const BACK = [0.58, 0.9] as const; // vuelta

/** La misma pose mirando hacia el otro lado (para volver caminando a la izquierda). */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

/** Camina de `x0` a `x1` entre `t0` y `t1` (medios pasos alternados), mirando hacia donde va. */
function walk(x0: number, x1: number, t0: number, t1: number, scale: number): Keyframe<Pose>[] {
  const back = x1 < x0;
  return Array.from({ length: STEPS - 1 }, (_, i) => {
    const p = i + 1;
    const pose = (p % 2 === 1 ? walkA : walkB)(x0 + ((x1 - x0) * p) / STEPS, scale);
    return { t: t0 + ((t1 - t0) * p) / STEPS, ...(back ? flip(pose) : pose) };
  });
}

function walker(home: number, scale: number, point?: Partial<Pose>): Keyframe<Pose>[] {
  const far = home + STEPS * STRIDE;
  return [
    { t: 0, ...stand(home, scale) },
    { t: OUT[0], ...stand(home, scale) },
    ...walk(home, far, OUT[0], OUT[1], scale),
    { t: OUT[1], ...stand(far, scale) },
    { t: 0.4, ...stand(far, scale), ...point },
    { t: 0.52, ...stand(far, scale), ...point },
    { t: 0.56, ...stand(far, scale) },
    { t: BACK[0], ...stand(far, scale) },
    ...walk(far, home, BACK[0], BACK[1], scale),
    { t: BACK[1], ...stand(home, scale) },
  ];
}

/** Aparece en `from` y se queda hasta que se va la hoja. */
const drawn = (x: number, y: number, from: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.025, x, y, o: 1 },
  { t: 0.94, x, y, o: 1 },
  { t: 0.97, x, y, o: 0 },
];

/** Una calle de la hoja: tramos que se van dibujando uno detrás de otro. */
function street(
  from: [number, number],
  dir: [number, number],
  parts: number,
  start: number,
): ShapeElement[] {
  return Array.from({ length: parts }, (_, i) => ({
    kind: 'line',
    x2: dir[0],
    y2: dir[1],
    stroke: 'muted',
    sw: 2.2,
    frames: drawn(from[0] + dir[0] * i, from[1] + dir[1] * i, start + i * 0.025),
  }));
}

const scene: Scene = {
  duration: 9000,
  still: 0.54,
  bg: 'leaf',
  elements: [
    // La casa.
    { kind: 'rect', w: 26, h: 23, r: 1, fill: 'cream', frames: [{ t: 0, x: 24, y: 118.5 }] },
    {
      kind: 'poly',
      points: '-17,0 0,-13 17,0',
      fill: 'coral',
      frames: [{ t: 0, x: 24, y: 107 }],
    },
    { kind: 'rect', w: 7, h: 11, r: 1, fill: 'wood', frames: [{ t: 0, x: 29, y: 124.5 }] },
    { kind: 'rect', w: 6, h: 6, r: 1, fill: 'sky', frames: [{ t: 0, x: 17, y: 116 }] },
    // El árbol de la cuadra.
    { kind: 'rect', w: 4, h: 26, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 96, y: 117 }] },
    { kind: 'circle', r: 12, fill: 'leaf', frames: [{ t: 0, x: 96, y: 92 }] },
    // La esquina: poste con el cartel de la calle.
    { kind: 'line', x2: 0, y2: -66, stroke: 'muted', sw: 2.2, frames: [{ t: 0, x: 182, y: 130 }] },
    { kind: 'rect', w: 18, h: 7, r: 1.5, fill: 'sky', frames: [{ t: 0, x: 182, y: 67 }] },
    { kind: 'line', x2: 10, y2: 0, stroke: 'white', sw: 1.2, frames: [{ t: 0, x: 177, y: 67 }] },
    { kind: 'figure', color: 'sky', frames: walker(48, 1, { head: -10 }) },
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: walker(62, k, { ra: [122, 136], head: -12 }),
    },
    // La hoja del mapa: la casa en el medio y las calles que se dibujan.
    {
      kind: 'rect',
      w: 70,
      h: 38,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: drawn(100, 28, 0.42),
    },
    { kind: 'rect', w: 7, h: 6, r: 0.5, fill: 'coral', frames: drawn(96, 33, 0.44) },
    { kind: 'poly', points: '-5,0 0,-4 5,0', fill: 'coral', frames: drawn(96, 30, 0.44) },
    ...street([68, 40], [8, 0], 8, 0.47),
    ...street([124, 45], [0, -7], 5, 0.66),
    { kind: 'circle', r: 3.2, fill: 'leaf', frames: drawn(111, 34, 0.8) },
    { kind: 'rect', w: 7, h: 3.5, r: 1, fill: 'sky', frames: drawn(130, 20, 0.85) },
  ],
};

export default scene;
