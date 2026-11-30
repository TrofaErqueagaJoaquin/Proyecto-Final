import type { Keyframe, Pose, Scene, ShapeElement } from '../engine';
import { sitFloor } from '../poses';

// Canciones con gestos: sentados frente a frente, el adulto canta moviendo la mano en alto y
// aplaudiendo al ritmo, con notas que flotan; el bebé lo imita un poquito después.
const baby = 0.55;

// Adulto sentado mirando al bebé.
const adult: Pose = { ...sitFloor(64), torso: 0 };
const handUpA: Pose = { ...adult, ra: [150, 175], head: -6 };
const handUpB: Pose = { ...adult, ra: [146, 148], head: -6 };
const clap: Pose = { ...adult, la: [66, 121], ra: [118, 64] };
const apart: Pose = { ...adult, la: [101, 151], ra: [78, 46] };

// Bebé sentado mirando al adulto (sitFloor espejado).
const sit: Pose = {
  x: 130,
  y: 127.45,
  torso: -6,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const bHandUpA: Pose = { ...sit, ra: [-150, -175], head: 6 };
const bHandUpB: Pose = { ...sit, ra: [-146, -148], head: 6 };
const bClap: Pose = { ...sit, la: [-68, -134], ra: [-131, -65] };
const bApart: Pose = { ...sit, la: [-109, -155], ra: [-92, -30] };

/** Una serie de cuadros a partir de `start`, separados por `step`. */
const seq = (start: number, step: number, poses: Pose[]): Keyframe<Pose>[] =>
  poses.map((pose, i) => ({ t: start + i * step, ...pose }));

// Las notas salen del adulto y suben en zigzag.
const note = (delay: number, dx: number, color: 'coral' | 'violet'): ShapeElement => ({
  kind: 'path',
  d: 'M-2.6 0 a2.6 2 0 1 0 5.2 0 a2.6 2 0 1 0 -5.2 0 M2.6 0 V-9 L6.5 -6.5',
  fill: color,
  stroke: color,
  sw: 1.4,
  frames: [
    { t: 0, x: 76, y: 82, o: 0, s: 0.7 },
    { t: delay, x: 76, y: 82, o: 0, s: 0.7 },
    { t: delay + 0.06, x: 82 + dx, y: 70, o: 1, s: 1.1 },
    { t: delay + 0.16, x: 90 + dx, y: 54, o: 1, s: 1.2 },
    { t: delay + 0.26, x: 98 + dx, y: 38, o: 0, s: 1.2 },
    { t: 0.99, x: 98 + dx, y: 38, o: 0, s: 1.2 },
  ],
});

/** Destellos de un aplauso en (x, y), en los momentos `at`. */
const burst = (x: number, y: number, at: number[], s: number): ShapeElement => ({
  kind: 'path',
  d: 'M-7 -3 L-4 -1.5 M7 -3 L4 -1.5 M0 -8 V-5 M-6 4 L-3.5 2.5 M6 4 L3.5 2.5',
  fill: 'none',
  stroke: 'sun',
  sw: 1.6,
  frames: [
    { t: 0, x, y, o: 0, s },
    ...at.flatMap((a) => [
      { t: a - 0.01, x, y, o: 0, s },
      { t: a + 0.01, x, y, o: 1, s },
      { t: a + 0.04, x, y, o: 0, s },
    ]),
  ],
});

const scene: Scene = {
  duration: 7000,
  still: 0.5,
  bg: 'coral',
  elements: [
    note(0.04, 0, 'coral'),
    note(0.24, -6, 'violet'),
    note(0.44, 3, 'coral'),
    note(0.64, -4, 'violet'),
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        { t: 0, ...adult },
        ...seq(0.06, 0.05, [handUpA, handUpB, handUpA, handUpB]),
        { t: 0.3, ...apart },
        ...seq(0.36, 0.06, [clap, apart, clap, apart, clap, apart]),
        // Pausa: espera que el bebé complete.
        { t: 0.82, ...apart, head: 6 },
        { t: 0.9, ...adult },
      ],
    },
    {
      kind: 'figure',
      color: 'mint',
      scale: baby,
      frames: [
        { t: 0, ...sit },
        { t: 0.08, ...sit },
        ...seq(0.13, 0.05, [bHandUpA, bHandUpB, bHandUpA, bHandUpB]),
        { t: 0.37, ...bApart },
        ...seq(0.43, 0.06, [bClap, bApart, bClap, bApart, bClap, bApart]),
        { t: 0.82, ...bClap },
        { t: 0.86, ...bApart },
        { t: 0.94, ...sit },
      ],
    },
    burst(88, 96, [0.36, 0.48, 0.6], 1),
    burst(116, 109, [0.43, 0.55, 0.67, 0.82], 0.7),
  ],
};

export default scene;
