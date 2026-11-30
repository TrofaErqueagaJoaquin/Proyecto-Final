import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { crouch, holdFront, stand, walkA, walkB, wave } from '../poses';

// Fuerte con sábanas: el adulto y el chico acercan dos sillas con los respaldos enfrentados,
// tienden la sábana por arriba, la sujetan con broches y meten almohadones; el chico entra
// gateando, asoma la cabeza y dice qué es el fuerte: "¡una nave!".
const k = 0.7;

/** La misma pose mirando hacia el otro lado. */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

// Adulto a la izquierda: empuja su silla del respaldo, después sostiene su punta de la sábana
// arriba o apoyada en el respaldo.
const aPush = (x: number, alt: boolean): Pose => ({
  ...(alt ? walkB(x) : walkA(x)),
  torso: 15,
  la: [60, 80],
  ra: [65, 85],
});
const aHoldA: Pose = { ...stand(46), torso: 4, la: [163, 78], ra: [83, 162] };
const aHoldB: Pose = { ...stand(46), torso: 4, la: [157, 61], ra: [67, 157] };
const aPlace: Pose = { ...stand(46), torso: 4, la: [95, 13], ra: [21, 97] };
const aPin: Pose = { ...stand(46), torso: 4, la: [-10, -5], ra: [21, 97] };
const aCushion: Pose = { ...holdFront(46), la: [40, 100], ra: [55, 110] };
const aSlide: Pose = {
  ...crouch(44),
  y: 105.5,
  la: [70, 60],
  ra: [78, 66],
  ll: [-55, 25],
  rl: [60, -5],
};

// Chico a la derecha, mirando al fuerte.
const kStand: Pose = { ...stand(146, k), torso: -5 };
const kPush = (x: number, alt: boolean): Pose => ({
  ...flip(alt ? walkB(x, k) : walkA(x, k)),
  torso: -15,
  la: [-35, -20],
  ra: [-40, -25],
});
const kHold: Pose = { ...kStand, la: [-128, -177], ra: [-122, -172] };
const kPlace: Pose = { ...kStand, la: [-79, -176], ra: [-70, -170] };
const kPin: Pose = { ...kStand, la: [-14, -8], ra: [-70, -170] };
const kCushion: Pose = { ...kStand, la: [-130, -165], ra: [-140, -172] };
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

/** Aparece entre `a` y `b` con un fundido corto (y se va). */
const showing = (x: number, y: number, a: number, b: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: a, x, y, o: 0, s: 0.6 },
  { t: a + 0.012, x, y, o: 1, s: 1 },
  { t: b, x, y, o: 1, s: 1 },
  { t: b + 0.012, x, y, o: 0, s: 0.6 },
];

// La sábana (techo y cortina). Sus puntas de arriba quedan en (±34, 0). Aparece en las manos,
// se sacude y queda tendida; al final de la vuelta se va.
const held: Partial<Motion>[] = [
  { x: 101, y: 65, rot: 11, s: 1.05 },
  { x: 101, y: 68, rot: 7, s: 1.04 },
];
const placed: Partial<Motion> = { x: 100, y: 80, rot: 0, s: 1 };
const sheetFrames = (o: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, ...held[0], o: 0 },
  { t: 0.175, ...held[0], o: 0 },
  { t: 0.19, ...held[0], o },
  { t: 0.22, ...held[1], o },
  { t: 0.25, ...held[0], o },
  { t: 0.31, ...placed, o },
  { t: 0.94, ...placed, o },
  { t: 0.96, ...placed, o: 0 },
];

// Las sillas: las empujan hasta su lugar; al final de la vuelta vuelven a estar separadas.
const chairMoves = (x0: number, x1: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x: x0 },
  { t: 0.08, x: x1 },
  { t: 0.955, x: x1, o: 1 },
  { t: 0.97, x: x1, o: 0 },
  { t: 0.975, x: x0, o: 0 },
  { t: 0.995, x: x0, o: 1 },
];
/** Una silla vista de costado, con el respaldo del lado `back` (-1 izquierda, 1 derecha). */
const chair = (x0: number, x1: number, back: -1 | 1): ShapeElement[] => {
  const at = (dx: number, y: number) =>
    chairMoves(x0, x1).map((f) => ({ ...f, x: (f.x ?? 0) + dx, y }));
  return [
    { kind: 'line', x2: 0, y2: 19, stroke: 'wood', sw: 2.5, frames: at(-9, 111) },
    { kind: 'line', x2: 0, y2: 19, stroke: 'wood', sw: 2.5, frames: at(9, 111) },
    { kind: 'line', x2: 0, y2: -30, stroke: 'wood', sw: 2.5, frames: at(back * 11, 110) },
    { kind: 'rect', w: 24, h: 4, r: 1.5, fill: 'wood', frames: at(0, 110) },
  ];
};

/** Un broche: aparece en la mano, va a la punta de la sábana y queda ahí. */
const pin = (hand: [number, number], corner: number): ShapeElement => ({
  kind: 'rect',
  w: 3,
  h: 7,
  r: 1,
  fill: 'sky',
  frames: [
    { t: 0, x: hand[0], y: hand[1], o: 0 },
    { t: 0.34, x: hand[0], y: hand[1], o: 0 },
    { t: 0.355, x: hand[0], y: hand[1], o: 1 },
    { t: 0.38, x: corner, y: 81, s: 1 },
    { t: 0.395, x: corner, y: 81, s: 1.5 },
    { t: 0.41, x: corner, y: 81, s: 1 },
    { t: 0.94, x: corner, y: 81, o: 1 },
    { t: 0.96, x: corner, y: 81, o: 0 },
  ],
});

/** Un almohadón: aparece en las manos y lo deslizan adentro del fuerte. */
const cushion = (fill: 'violet' | 'leaf', path: [number, number][], end: number): ShapeElement => ({
  kind: 'rect',
  w: 22,
  h: 7,
  r: 3,
  fill,
  frames: [
    { t: 0, x: path[0]![0], y: path[0]![1], o: 0 },
    { t: 0.49, x: path[0]![0], y: path[0]![1], o: 0 },
    { t: 0.505, x: path[0]![0], y: path[0]![1], o: 1 },
    { t: 0.53, x: path[1]![0], y: path[1]![1] },
    { t: 0.555, x: path[2]![0], y: path[2]![1] },
    { t: 0.59, x: end, y: 126.5 },
    { t: 0.94, x: end, y: 126.5, o: 1 },
    { t: 0.96, x: end, y: 126.5, o: 0 },
  ],
});

const scene: Scene = {
  duration: 24000,
  still: 0.8,
  bg: 'sun',
  chapters: [
    { from: 0, to: 0.17 },
    { from: 0.17, to: 0.33 },
    { from: 0.33, to: 0.48 },
    { from: 0.48, to: 0.64 },
    { from: 0.64, to: 0.86 },
  ],
  elements: [
    ...chair(40, 57, 1),
    ...chair(158, 143, -1),
    // Almohadones (el del adulto y el del chico).
    cushion(
      'violet',
      [
        [68.5, 78],
        [68.5, 78],
        [79, 90],
      ],
      88,
    ),
    cushion(
      'leaf',
      [
        [135.5, 69.5],
        [135.5, 69.5],
        [126, 108],
      ],
      112,
    ),
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        // 1. Empuja su silla hasta dejarla con el respaldo hacia adentro.
        { t: 0, ...kPush(184, false) },
        { t: 0.027, ...kPush(179, true) },
        { t: 0.053, ...kPush(174, false) },
        { t: 0.08, ...kPush(169, true) },
        { t: 0.1, ...flip(stand(166, k)) },
        { t: 0.125, ...flip(walkA(159, k)) },
        { t: 0.15, ...flip(walkB(152, k)) },
        { t: 0.17, ...kStand },
        // 2. Sacuden la sábana y la tienden.
        { t: 0.19, ...kHold },
        { t: 0.22, ...kHold, la: [-122, -170], ra: [-116, -165] },
        { t: 0.25, ...kHold },
        { t: 0.31, ...kPlace },
        { t: 0.33, ...kStand },
        // 3. Pone el broche en su punta.
        { t: 0.355, ...kStand, ra: [-30, -20] },
        { t: 0.38, ...kPin },
        { t: 0.41, ...kPin },
        { t: 0.44, ...kStand },
        { t: 0.48, ...kStand },
        // 4. Mete su almohadón.
        { t: 0.505, ...kCushion },
        { t: 0.53, ...kCushion },
        { t: 0.555, ...kCrouch },
        { t: 0.59, ...kCrouch, la: [-60, -45], ra: [-70, -55] },
        { t: 0.62, ...kStand },
        // 5. Entra gateando, asoma la cabeza y cuenta qué es el fuerte.
        { t: 0.64, ...kStand },
        { t: 0.665, ...kCrouch },
        { t: 0.69, ...crawlL(128, false) },
        { t: 0.715, ...crawlL(110, true) },
        { t: 0.74, ...lie(100) },
        { t: 0.77, ...lie(118) },
        { t: 0.8, ...lie(118, -50) },
        { t: 0.83, ...lie(118, -25) },
        { t: 0.86, ...lie(118) },
        // Sale y vuelve a su silla (cierre de la vuelta).
        { t: 0.88, ...crawlR(126) },
        { t: 0.9, ...kneelUp },
        { t: 0.92, ...lunge },
        { t: 0.94, ...stand(150, k) },
        { t: 0.96, ...walkA(162, k) },
        { t: 0.98, ...walkB(174, k) },
      ],
    },
    // La sábana: techo apoyado en los respaldos y una cortina que cae adelante.
    {
      kind: 'path',
      d: 'M-34 0 Q0 7 34 0 L33 45 Q25 48 16.5 45 Q8 48 0 45 Q-8 48 -16.5 45 Q-25 48 -33 45 Z',
      fill: 'coral',
      stroke: 'white',
      sw: 1,
      frames: sheetFrames(0.82),
    },
    // Rayas de la sábana.
    {
      kind: 'path',
      d: 'M-17 4 L-17 44 M0 5 L0 44 M17 4 L17 44',
      fill: 'none',
      stroke: 'white',
      sw: 1.2,
      frames: sheetFrames(0.5),
    },
    pin([61.5, 90.5], 68),
    pin([136, 104], 132),
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        // 1. Empuja su silla.
        { t: 0, ...aPush(18, false) },
        { t: 0.027, ...aPush(24, true) },
        { t: 0.053, ...aPush(30, false) },
        { t: 0.08, ...aPush(35, true) },
        { t: 0.1, ...stand(36) },
        { t: 0.135, ...walkA(41) },
        { t: 0.17, ...stand(46) },
        // 2. Sacuden la sábana y la tienden.
        { t: 0.19, ...aHoldA },
        { t: 0.22, ...aHoldB },
        { t: 0.25, ...aHoldA },
        { t: 0.31, ...aPlace },
        { t: 0.33, ...stand(46) },
        // 3. Pone el broche en su punta.
        { t: 0.355, ...stand(46), ra: [40, 30] },
        { t: 0.38, ...aPin },
        { t: 0.41, ...aPin },
        { t: 0.44, ...stand(46) },
        { t: 0.48, ...stand(46) },
        // 4. Mete su almohadón.
        { t: 0.505, ...aCushion },
        { t: 0.53, ...aCushion },
        { t: 0.555, ...aSlide },
        { t: 0.59, ...aSlide, la: [80, 75], ra: [86, 80] },
        { t: 0.62, ...stand(46) },
        // 5. Juega a lo que inventó el chico.
        { t: 0.76, ...stand(46) },
        { t: 0.79, ...wave(46) },
        { t: 0.82, ...wave(46), ra: [120, 145] },
        { t: 0.85, ...wave(46) },
        { t: 0.88, ...stand(46) },
        // Vuelve a su silla (cierre de la vuelta).
        { t: 0.91, ...flip(walkA(38)) },
        { t: 0.94, ...flip(walkB(30)) },
        { t: 0.97, ...flip(walkA(22)) },
      ],
    },
    // "¡Una nave!": lo que inventó el chico para el fuerte.
    {
      kind: 'rect',
      w: 58,
      h: 15,
      r: 6,
      fill: 'cream',
      stroke: 'mint',
      sw: 1.6,
      frames: showing(162, 92, 0.785, 0.86),
    },
    { kind: 'circle', r: 1.8, fill: 'mint', frames: showing(150, 104, 0.785, 0.86) },
    {
      kind: 'text',
      text: '¡una nave!',
      size: 10,
      fill: 'ink',
      frames: showing(162, 95.5, 0.785, 0.86),
    },
  ],
};

export default scene;
