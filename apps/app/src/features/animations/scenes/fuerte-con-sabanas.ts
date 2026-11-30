import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { crouch, stand, wave } from '../poses';

// Fuerte con sábanas: el adulto y el chico sacuden la sábana y la tienden sobre los respaldos de
// dos sillas; la sujetan con broches, el chico se mete gateando y asoma la cabeza por el costado.
const k = 0.7;

// Adulto a la izquierda: sostiene su punta de la sábana arriba o apoyada en el respaldo.
const aHoldA: Pose = { ...stand(46), torso: 4, la: [163, 78], ra: [83, 162] };
const aHoldB: Pose = { ...stand(46), torso: 4, la: [157, 61], ra: [67, 157] };
const aPlace: Pose = { ...stand(46), torso: 4, la: [95, 13], ra: [21, 97] };

// Chico a la derecha, mirando al fuerte.
const kStand: Pose = { ...stand(146, k), torso: -5 };
const kHold: Pose = { ...kStand, la: [-128, -177], ra: [-122, -172] };
const kPlace: Pose = { ...kStand, la: [-79, -176], ra: [-70, -170] };
const kCrouch: Pose = {
  ...crouch(144, k),
  y: crouch(144, k).y - 4,
  torso: -18,
  la: [-40, -20],
  ra: [-55, -30],
  ll: [55, -15],
  rl: [-60, 5],
};
// Gateando hacia la izquierda (las piernas quedan atrás, a la derecha).
const crawlL = (x: number, alt: boolean): Pose => ({
  x,
  y: 119,
  torso: -72,
  head: 40,
  la: alt ? [25, -5] : [-24, -10],
  ra: alt ? [-24, -10] : [25, -5],
  ll: alt ? [-5, -275] : [5, -270],
  rl: alt ? [5, -270] : [-5, -275],
});
// Gateando hacia la derecha.
const crawlR = (x: number): Pose => ({
  x,
  y: 119,
  torso: 72,
  head: -40,
  la: [24, 10],
  ra: [10, 24],
  ll: [-5, -90],
  rl: [5, -85],
});
// Panza al piso mirando a la derecha: asoma la cabeza por el costado del fuerte.
const lie = (x: number, head = -35): Pose => ({
  x,
  y: 125,
  torso: 86,
  head,
  la: [60, 100],
  ra: [70, 95],
  ll: [-88, -95],
  rl: [-92, -98],
});

// Para salir: de rodillas y después con un pie adelante, hasta pararse.
const kneelUp: Pose = {
  x: 138,
  y: 117,
  torso: 0,
  la: [10, 5],
  ra: [-10, -5],
  ll: [-20, -90],
  rl: [10, -80],
};
const lunge: Pose = { ...kneelUp, x: 144, y: 109, ll: [-30, -5], rl: [50, -10] };

// La sábana (techo y cortina). Sus puntas de arriba quedan en (±34, 0).
const held: Partial<Motion>[] = [
  { x: 101, y: 65, rot: 11, s: 1.05 },
  { x: 101, y: 68, rot: 7, s: 1.04 },
];
const placed: Partial<Motion> = { x: 100, y: 80, rot: 0, s: 1 };
const sheetFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...held[0] },
  { t: 0.06, ...held[1] },
  { t: 0.12, ...held[0] },
  { t: 0.24, ...placed },
  { t: 0.88, ...placed },
];

/** Una silla vista de costado, con el respaldo del lado `back` (-1 izquierda, 1 derecha). */
const chair = (x: number, back: -1 | 1): ShapeElement[] => [
  { kind: 'line', x2: 0, y2: 19, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: x - 9, y: 111 }] },
  { kind: 'line', x2: 0, y2: 19, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: x + 9, y: 111 }] },
  {
    kind: 'line',
    x2: 0,
    y2: -30,
    stroke: 'wood',
    sw: 2.5,
    frames: [{ t: 0, x: x + back * 11, y: 110 }],
  },
  { kind: 'rect', w: 24, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x, y: 110 }] },
];

/** Un broche que aparece cuando la sábana ya está tendida. */
const pin = (x: number): ShapeElement => ({
  kind: 'rect',
  w: 3,
  h: 7,
  r: 1,
  fill: 'sky',
  frames: [
    { t: 0, x, y: 81, o: 0 },
    { t: 0.25, x, y: 81, o: 0 },
    { t: 0.28, x, y: 81, o: 1 },
    { t: 0.86, x, y: 81, o: 1 },
    { t: 0.88, x, y: 81, o: 0 },
  ],
});

const scene: Scene = {
  duration: 9000,
  still: 0.62,
  bg: 'sun',
  elements: [
    ...chair(57, 1),
    ...chair(143, -1),
    // Almohadón adentro del fuerte.
    { kind: 'rect', w: 26, h: 7, r: 3, fill: 'violet', frames: [{ t: 0, x: 96, y: 126.5 }] },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        { t: 0, ...kHold },
        { t: 0.06, ...kHold, la: [-122, -170], ra: [-116, -165] },
        { t: 0.12, ...kHold },
        { t: 0.24, ...kPlace },
        { t: 0.3, ...kStand },
        { t: 0.35, ...kCrouch },
        { t: 0.41, ...crawlL(128, false) },
        { t: 0.47, ...crawlL(110, true) },
        { t: 0.53, ...lie(100) },
        { t: 0.59, ...lie(118) },
        { t: 0.65, ...lie(118, -50) },
        { t: 0.71, ...lie(118, -25) },
        { t: 0.76, ...crawlR(126) },
        { t: 0.8, ...kneelUp },
        { t: 0.85, ...lunge },
        { t: 0.9, ...kPlace },
      ],
    },
    // La sábana: techo apoyado en los respaldos y una cortina que cae adelante.
    {
      kind: 'path',
      d: 'M-34 0 Q0 7 34 0 L33 45 Q25 48 16.5 45 Q8 48 0 45 Q-8 48 -16.5 45 Q-25 48 -33 45 Z',
      fill: 'coral',
      stroke: 'white',
      sw: 1,
      frames: sheetFrames.map((f) => ({ ...f, o: 0.82 })),
    },
    // Rayas de la sábana.
    {
      kind: 'path',
      d: 'M-17 4 L-17 44 M0 5 L0 44 M17 4 L17 44',
      fill: 'none',
      stroke: 'white',
      sw: 1.2,
      frames: sheetFrames.map((f) => ({ ...f, o: 0.5 })),
    },
    pin(68),
    pin(132),
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        { t: 0, ...aHoldA },
        { t: 0.06, ...aHoldB },
        { t: 0.12, ...aHoldA },
        { t: 0.24, ...aPlace },
        { t: 0.32, ...stand(46) },
        { t: 0.56, ...stand(46) },
        { t: 0.6, ...wave(46) },
        { t: 0.64, ...wave(46), ra: [120, 145] },
        { t: 0.68, ...wave(46) },
        { t: 0.74, ...stand(46) },
        { t: 0.84, ...stand(46) },
        { t: 0.9, ...aPlace },
      ],
    },
  ],
};

export default scene;
