import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { holdFront, jump, stand, walkA, walkB } from '../poses';

// Juegos de patio de siempre (el elástico): el adulto enseña el juego saltando; después, ya en
// los tobillos, marca los límites (dos conos) y acuerdan las reglas; el chico salta afuera,
// adentro y arriba del elástico, y cuando se cansa cambian de juego: aparece una pelota.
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

// Los que sostienen, con las piernas abiertas (el elástico pasa por sus tobillos).
const adultHold: Pose = { ...stand(34), y: 98.7, ll: [-14, -10], rl: [16, 12] };
// El adulto marca el ritmo aplaudiendo, con las manos hacia el que salta.
const adultClapOpen: Pose = { ...adultHold, la: [89, 33], ra: [91, 136] };
const adultClap: Pose = { ...adultHold, la: [103, 61], ra: [105, 74] };
const kidHoldAt = (x: number): Pose => ({
  ...stand(x, k),
  y: 108.3,
  ll: [-16, -12],
  rl: [14, 10],
  la: [-35, 30],
  ra: [35, -30],
});
const kidHold = kidHoldAt(166);

// El que salta, en el medio (el chico, o el adulto cuando enseña).
const X = 100;
const onGround = (s: number): Pose => ({
  ...stand(X, s),
  y: s === 1 ? 99.8 : 108.8,
  ll: [-22, -16],
  rl: [22, 16],
  la: [-60, -80],
  ra: [60, 80],
});
const onElastic = (s: number): Pose => ({
  ...stand(X, s),
  y: s === 1 ? 98 : 107.6,
  la: [-90, -100],
  ra: [90, 100],
});
const inAir = (s: number): Pose => ({ ...jump(X, s), la: [-120, -140], ra: [120, 140] });
// Cansado: los brazos caídos y la cabeza gacha.
const tired: Pose = { ...stand(X, k), torso: 6, head: 22, la: [-6, -2], ra: [6, 2] };
const catchBall: Pose = flip(holdFront(X, k));

// Elástico: dos tiras (atrás y adelante), cada una en dos tramos que se unen en el medio.
const LEFT = 41.5;
const RIGHT = 160.8;
// Momentos en que alguien pisa el elástico (el adulto cuando enseña, después el chico).
const DIP_AT = [0.1, 0.62];
/** Inclinación de un tramo para que el punto del medio baje `dip` px. */
const tilt = (span: number, dip: number) => (Math.atan2(dip, span) * 180) / Math.PI;
const strand = (y: number, dip: number, side: 'left' | 'right'): ShapeElement => {
  const span = side === 'left' ? X - LEFT : RIGHT - X;
  const sign = side === 'left' ? 1 : -1;
  const at = side === 'left' ? LEFT : RIGHT;
  const frames: Keyframe<Partial<Motion>>[] = [{ t: 0, x: at, y, rot: 0, o: 1 }];
  for (const d of DIP_AT) {
    // Se estira solo mientras el que salta está parado arriba.
    frames.push(
      { t: d - 0.025, x: at, y, rot: 0 },
      { t: d, x: at, y, rot: sign * tilt(span, dip) },
      { t: d + 0.025, x: at, y, rot: 0 },
    );
  }
  // Cuando cambian de juego, el elástico se guarda (y vuelve al empezar la vuelta).
  frames.push(
    { t: 0.8, x: at, y, rot: 0, o: 1 },
    { t: 0.82, x: at, y, rot: 0, o: 0 },
    { t: 0.95, x: at, y, rot: 0, o: 0 },
    { t: 0.99, x: at, y, rot: 0, o: 1 },
  );
  return { kind: 'line', x2: sign * span, y2: 0, stroke: 'coral', sw: 2, frames };
};

/** Aparece entre `a` y `b` con un fundido corto (y se va). */
const showing = (x: number, y: number, a: number, b: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: a, x, y, o: 0, s: 0.6 },
  { t: a + 0.012, x, y, o: 1, s: 1 },
  { t: b, x, y, o: 1, s: 1 },
  { t: b + 0.012, x, y, o: 0, s: 0.6 },
];

// Rayitas del aplauso, cada vez que el chico cae.
const LANDINGS = [0.57, 0.62, 0.67];
const clapBurst: ShapeElement = {
  kind: 'path',
  d: 'M-6 -1 L-10 -3 M6 -1 L10 -3 M-4 -6 L-6 -9 M4 -6 L6 -9',
  fill: 'none',
  stroke: 'coral',
  sw: 1.6,
  frames: [
    { t: 0, x: 66, y: 72, o: 0 },
    ...LANDINGS.flatMap((at) => [
      { t: at - 0.012, x: 66, y: 72, o: 0 },
      { t: at, x: 66, y: 72, o: 1 },
      { t: at + 0.02, x: 66, y: 72, o: 0 },
    ]),
  ],
};

/** Globito de diálogo con un texto. */
const bubble = (
  text: string,
  x: number,
  y: number,
  w: number,
  tail: [number, number],
  stroke: 'coral' | 'violet',
  a: number,
  b: number,
): ShapeElement[] => [
  { kind: 'rect', w, h: 15, r: 6, fill: 'cream', stroke, sw: 1.6, frames: showing(x, y, a, b) },
  { kind: 'circle', r: 1.8, fill: stroke, frames: showing(tail[0], tail[1], a, b) },
  { kind: 'text', text, size: 10, fill: 'ink', frames: showing(x, y + 3.5, a, b) },
];

const cone = (x: number, at: number): ShapeElement => ({
  kind: 'poly',
  points: '-4.5,4 4.5,4 0,-7',
  fill: 'sun',
  stroke: 'wood',
  sw: 0.8,
  frames: showing(x, 126, at, 0.92),
});

const scene: Scene = {
  duration: 17000,
  still: 0.62,
  bg: 'mint',
  chapters: [
    { from: 0, to: 0.28 },
    { from: 0.355, to: 0.57 },
    { from: 0.57, to: 0.91 },
  ],
  elements: [
    strand(123, 5, 'left'),
    strand(123, 5, 'right'),
    cone(14, 0.395),
    cone(186, 0.45),
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: [
        // 1. Sostiene el elástico a la izquierda y mira cómo enseña el adulto.
        { t: 0, ...kidHoldAt(37) },
        { t: 0.14, ...kidHoldAt(37), head: 8 },
        { t: 0.28, ...kidHoldAt(37) },
        // Cambian de lugar con el adulto.
        { t: 0.3, ...walkA(53, k) },
        { t: 0.32, ...walkB(69, k) },
        { t: 0.34, ...walkA(85, k) },
        { t: 0.355, ...onGround(k) },
        // 2. Mira los límites y dice que sí a las reglas.
        { t: 0.42, ...onGround(k), head: 10 },
        { t: 0.47, ...onGround(k), head: -10 },
        { t: 0.53, ...onGround(k), la: [-150, -175] },
        { t: 0.555, ...onGround(k), la: [-140, -160] },
        { t: 0.57, ...onGround(k) },
        // 3. Salta afuera, arriba y adentro, se cansa y cambian de juego: le tiran la pelota.
        { t: 0.595, ...inAir(k) },
        { t: 0.62, ...onElastic(k) },
        { t: 0.645, ...inAir(k) },
        { t: 0.67, ...onGround(k), la: [-135, -155], ra: [135, 155] },
        { t: 0.7, ...inAir(k), y: inAir(k).y + 5 },
        { t: 0.73, ...onGround(k) },
        { t: 0.76, ...tired },
        { t: 0.8, ...tired },
        { t: 0.84, ...stand(X, k), head: -8 },
        { t: 0.875, ...catchBall },
        { t: 0.885, ...catchBall, la: [-120, -150], ra: [-125, -155] },
        { t: 0.91, ...catchBall },
        // Vuelve a su lugar (cierre de la vuelta).
        { t: 0.93, ...flip(walkA(84, k)) },
        { t: 0.95, ...flip(walkB(68, k)) },
        { t: 0.97, ...flip(walkA(52, k)) },
        { t: 0.99, ...kidHoldAt(37) },
      ],
    },
    strand(127, 3, 'left'),
    strand(127, 3, 'right'),
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        // 1. Enseña el juego saltando: afuera, arriba y adentro del elástico.
        { t: 0, ...onGround(1) },
        { t: 0.05, ...inAir(1) },
        { t: 0.1, ...onElastic(1) },
        { t: 0.15, ...inAir(1) },
        { t: 0.2, ...onGround(1) },
        { t: 0.24, ...onGround(1), la: [-100, -70], ra: [100, 70] },
        { t: 0.28, ...onGround(1) },
        // Cambian de lugar.
        { t: 0.3, ...flip(walkA(84)) },
        { t: 0.32, ...flip(walkB(68)) },
        { t: 0.34, ...flip(walkA(52)) },
        { t: 0.355, ...adultHold },
        // 2. Marca los límites (un cono a cada lado) y pregunta si están de acuerdo.
        { t: 0.38, ...adultHold, la: [-100, -100] },
        { t: 0.41, ...adultHold, la: [-100, -100] },
        { t: 0.435, ...adultHold, ra: [100, 100] },
        { t: 0.465, ...adultHold, ra: [100, 100] },
        { t: 0.49, ...adultHold, ra: [60, 150] },
        { t: 0.55, ...adultHold, ra: [60, 150] },
        { t: 0.57, ...adultClap },
        // 3. Aplaude mientras el chico salta; cuando se cansa, le tira una pelota.
        ...[0.595, 0.62, 0.645, 0.67, 0.695].map((t, i) => ({
          t,
          ...(i % 2 === 0 ? adultClapOpen : adultClap),
        })),
        { t: 0.72, ...adultHold },
        { t: 0.78, ...adultHold, head: 8 },
        { t: 0.81, ...stand(36) },
        { t: 0.83, ...holdFront(36) },
        { t: 0.85, ...stand(36), la: [100, 135], ra: [110, 145] },
        { t: 0.87, ...stand(36), la: [60, 70], ra: [70, 80] },
        { t: 0.91, ...stand(36) },
        // Vuelve al medio (cierre de la vuelta).
        { t: 0.93, ...walkA(52) },
        { t: 0.95, ...walkB(68) },
        { t: 0.97, ...walkA(84) },
      ],
    },
    clapBurst,
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        { t: 0, ...kidHold },
        { t: 0.14, ...kidHold, torso: -4 },
        { t: 0.28, ...kidHold },
        { t: 0.45, ...kidHold, head: -10 },
        { t: 0.53, ...kidHold, ra: [150, 175] },
        { t: 0.555, ...kidHold, ra: [140, 160] },
        { t: 0.57, ...kidHold },
        { t: 0.68, ...kidHold, torso: 4 },
        { t: 0.8, ...kidHold },
        { t: 0.82, ...stand(166, k) },
        { t: 0.885, ...stand(166, k), la: [-150, -175], ra: [150, 175] },
        { t: 0.91, ...stand(166, k) },
        { t: 0.97, ...kidHold },
      ],
    },
    // La pelota del juego nuevo.
    {
      kind: 'circle',
      r: 4.5,
      fill: 'sun',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, x: 58.5, y: 74, o: 0 },
        { t: 0.82, x: 58.5, y: 74, o: 0 },
        { t: 0.83, x: 58.5, y: 74, o: 1 },
        { t: 0.85, x: 57.5, y: 51 },
        { t: 0.862, x: 72, y: 58 },
        { t: 0.875, x: 84, y: 87 },
        { t: 0.885, x: 87.5, y: 70 },
        { t: 0.91, x: 84, y: 87, o: 1 },
        { t: 0.93, x: 84, y: 87, o: 0 },
      ],
    },
    // "¡Así!" mientras enseña y "¿De acuerdo?" cuando acuerdan los límites y las reglas.
    ...bubble('¡así!', 136, 36, 34, [118, 48], 'coral', 0.025, 0.25),
    ...bubble('¿de acuerdo?', 68, 38, 76, [42, 49], 'coral', 0.49, 0.555),
    // Se cansó: "uf".
    { kind: 'text', text: 'uf...', size: 9, fill: 'muted', frames: showing(116, 70, 0.755, 0.8) },
  ],
};

export default scene;
