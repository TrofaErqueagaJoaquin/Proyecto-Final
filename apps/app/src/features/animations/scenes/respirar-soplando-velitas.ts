import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { stand } from '../poses';

// Velitas con los dedos: levanta la mano frente a la cara y se prenden las cinco velitas; inspira
// y sopla despacio una por vez. Después, en un momento difícil (una nube de tormenta), vuelve a
// soplar las velitas y la nube se va.
const k = 0.9;
const HAND_Y = 64;
const fingerX = (i: number) => 96 + i * 4.2;
const fingerTop = (i: number) => HAND_Y - 9 + Math.abs(2 - i) * 1.5;

const base: Pose = stand(80, k);
const handUp: Pose = { ...base, ra: [95, 165] };
// Tenso, con la cabeza gacha y los brazos separados del cuerpo.
const tense: Pose = { ...base, la: [-30, -15], ra: [30, 15], head: 12 };
const inhale: Pose = { ...handUp, torso: -5 };
const blow: Pose = { ...handUp, torso: 5 };

// Momentos: se prende cada velita, se sopla cada una (y los dos soplidos de la nube).
const LIGHT_T = [0.12, 0.14, 0.16, 0.18, 0.2];
const BLOW_T = [0.3, 0.375, 0.45, 0.525, 0.6];
const STORM_BLOW_T = [0.8, 0.88];

const fingers: ShapeElement[] = [0, 1, 2, 3, 4].map((i) => {
  const at = { x: fingerX(i), y: fingerTop(i) + 5 };
  const low = { x: at.x, y: at.y + 8 };
  return {
    kind: 'rect',
    w: 3.2,
    h: 11,
    r: 1.6,
    fill: 'cream',
    stroke: 'coral',
    sw: 1.4,
    frames: [
      { t: 0, ...low, o: 0 },
      { t: 0.085, ...low, o: 0 },
      { t: 0.105, ...at, o: 1 },
      { t: 0.645, ...at, o: 1 },
      { t: 0.665, ...low, o: 0 },
      { t: 0.725, ...low, o: 0 },
      { t: 0.745, ...at, o: 1 },
      { t: 0.915, ...at, o: 1 },
      { t: 0.935, ...low, o: 0 },
    ],
  };
});

const flames: ShapeElement[] = [0, 1, 2, 3, 4].map((i) => {
  const at = { x: fingerX(i), y: fingerTop(i) - 4 };
  const off = { ...at, s: 0.2, o: 0 };
  const on = { ...at, s: 1, o: 1 };
  // Con cada soplido de la tormenta, la llama tiembla pero no se apaga.
  const flicker = STORM_BLOW_T.flatMap((b) => [
    { t: b - 0.005, ...on },
    { t: b + 0.015, ...on, x: at.x + 1.5, s: 0.75 },
    { t: b + 0.04, ...on },
  ]);
  return {
    kind: 'ellipse',
    rx: 2,
    ry: 3.6,
    fill: 'sun',
    frames: [
      { t: 0, ...off },
      { t: LIGHT_T[i]! - 0.015, ...off },
      { t: LIGHT_T[i]!, ...on },
      { t: BLOW_T[i]! - 0.005, ...on },
      { t: BLOW_T[i]! + 0.03, ...off, x: at.x + 3 },
      { t: 0.745, ...off },
      { t: 0.76, ...on },
      ...flicker,
      { t: 0.915, ...on },
      { t: 0.935, ...off },
    ],
  };
});

/** Soplido: una rayita que sale de la boca hacia las velitas. */
const breath = (delay: number): ShapeElement => ({
  kind: 'path',
  d: 'M0 0 C 3 -2, 5 2, 8 0',
  fill: 'none',
  stroke: 'sky',
  sw: 1.8,
  frames: [
    { t: 0, x: 86, y: 63, o: 0 },
    { t: delay - 0.005, x: 86, y: 63, o: 0 },
    { t: delay + 0.02, x: 89, y: 61, o: 1 },
    { t: delay + 0.045, x: 93, y: 59, o: 0 },
  ],
});

/** Aire que entra por la nariz antes de soplar. */
const sniff = (delay: number): ShapeElement => ({
  kind: 'path',
  d: 'M0 0 C 2 -2, 4 2, 6 0 M1 4 C 3 2, 5 6, 7 4',
  fill: 'none',
  stroke: 'sky',
  sw: 1.4,
  frames: [
    { t: 0, x: 60, y: 54, o: 0 },
    { t: delay, x: 60, y: 54, o: 0 },
    { t: delay + 0.015, x: 63, y: 56, o: 0.9 },
    { t: delay + 0.035, x: 67, y: 59, o: 0 },
  ],
});

/** Visible entre `on` y `off` (con fundido corto). */
const shown = (
  at: Partial<Motion>,
  on: number,
  off: number,
  inner: Keyframe<Partial<Motion>>[] = [],
): Keyframe<Partial<Motion>>[] => [
  { t: 0, ...at, o: 0 },
  { t: on, ...at, o: 0 },
  { t: on + 0.02, ...at, o: 1 },
  ...inner,
  { t: off, ...at, o: 1 },
  { t: off + 0.02, ...at, o: 0 },
];

// La nube de tormenta (con su rayo) se achica con cada soplido y deja lugar al sol.
const CLOUD = { x: 70, y: 30 };
const cloudFrames = (dy: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x: CLOUD.x, y: CLOUD.y + dy, o: 0 },
  { t: 0.675, x: CLOUD.x, y: CLOUD.y + dy, o: 0 },
  { t: 0.695, x: CLOUD.x, y: CLOUD.y + dy, o: 1, s: 1 },
  { t: STORM_BLOW_T[0]!, x: CLOUD.x, y: CLOUD.y + dy, o: 1, s: 1 },
  { t: STORM_BLOW_T[0]! + 0.03, x: CLOUD.x - 4, y: CLOUD.y + dy * 0.7, o: 0.8, s: 0.7 },
  { t: STORM_BLOW_T[1]!, x: CLOUD.x - 4, y: CLOUD.y + dy * 0.7, o: 0.8, s: 0.7 },
  { t: STORM_BLOW_T[1]! + 0.03, x: CLOUD.x - 10, y: CLOUD.y + dy * 0.4, o: 0, s: 0.3 },
];
const storm: ShapeElement[] = [
  {
    kind: 'poly',
    points: '-1,0 5,0 1,7 6,7 -4,19 -1,9 -5,9',
    fill: 'sun',
    frames: cloudFrames(7),
  },
  {
    kind: 'path',
    d: 'M-13 5 Q-15 -3 -7 -3 Q-5 -11 3 -8 Q11 -10 11 -2 Q16 0 13 5 Z',
    fill: 'muted',
    frames: cloudFrames(0),
  },
];
const sun: ShapeElement[] = [
  {
    kind: 'path',
    d: 'M0 -11 V-8 M0 8 V11 M-11 0 H-8 M8 0 H11 M-8 -8 L-6 -6 M6 6 L8 8 M-8 8 L-6 6 M6 -6 L8 -8',
    fill: 'none',
    stroke: 'sun',
    sw: 1.8,
    frames: shown({ x: 64, y: 32 }, 0.89, 0.975),
  },
  { kind: 'circle', r: 5.5, fill: 'sun', frames: shown({ x: 64, y: 32 }, 0.89, 0.975) },
];

const scene: Scene = {
  duration: 14000,
  still: 0.22,
  bg: 'sky',
  chapters: [
    // Levanta la mano y se prenden las cinco velitas.
    { from: 0.02, to: 0.22 },
    // Inspira por la nariz y sopla una velita por vez.
    { from: 0.24, to: 0.64 },
    // En un momento difícil vuelve a soplar las velitas y la tormenta se va.
    { from: 0.68, to: 0.98 },
  ],
  elements: [
    ...storm,
    ...sun,
    {
      kind: 'figure',
      color: 'coral',
      scale: k,
      frames: [
        { t: 0, ...base },
        { t: 0.03, ...base },
        { t: 0.1, ...handUp },
        { t: 0.22, ...handUp },
        ...BLOW_T.flatMap((b) => [
          { t: b - 0.04, ...inhale },
          { t: b, ...blow },
        ]),
        { t: 0.63, ...handUp },
        { t: 0.67, ...base },
        { t: 0.7, ...tense },
        { t: 0.715, ...tense, head: 18 },
        { t: 0.74, ...handUp },
        ...STORM_BLOW_T.flatMap((b) => [
          { t: b - 0.04, ...inhale },
          { t: b, ...blow },
        ]),
        { t: 0.915, ...handUp },
        { t: 0.94, ...base, la: [-150, -175] },
        { t: 0.965, ...base, la: [-150, -175] },
        { t: 0.985, ...base },
      ],
    },
    ...fingers,
    ...flames,
    ...BLOW_T.map((b) => sniff(b - 0.04)),
    ...STORM_BLOW_T.map((b) => sniff(b - 0.04)),
    ...BLOW_T.map(breath),
    ...STORM_BLOW_T.map(breath),
  ],
};

export default scene;
