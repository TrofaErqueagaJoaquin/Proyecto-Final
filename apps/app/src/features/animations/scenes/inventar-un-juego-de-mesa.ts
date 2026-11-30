import {
  poseAt,
  skeleton,
  type Keyframe,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { sitChair, stand, walkA, walkB } from '../poses';

// Inventar un juego de mesa: el adulto dibuja el camino de casilleros hasta la bandera, marca dos
// especiales y escribe las reglas en una hoja; cada uno elige su tapita; el adulto tira el dado
// (sale 3) y avanza, y el adolescente propone cambiar una regla: la tachan y escriben otra.
const teen = 0.85;
const A = sitChair(40);
// El adolescente, sentado mirando a la izquierda (sitChair espejado).
const T: Pose = {
  ...sitChair(162, teen),
  la: [-40, -85],
  ra: [-30, -80],
  ll: [-88, 0],
  rl: [-92, -2],
};
const teenHold: Pose = { ...T, la: [-60, -95] };
const teenUp: Pose = { ...T, la: [-115, -140] };

const adultHold: Pose = { ...A, ra: [25, 120] };
const reachDie: Pose = { ...A, torso: 6, ra: [62, 80] };
// Parado del otro lado de la mesa, dibujando con el lápiz (mano derecha).
const drawUp = (x: number, alt: boolean): Pose => ({
  ...(alt ? walkA(x) : walkB(x)),
  torso: 18,
  la: [20, 10],
  ra: [55, 30],
  head: 8,
});
const drawDown = (x: number): Pose => ({
  ...stand(x),
  torso: 18,
  la: [20, 10],
  ra: [45, 15],
  head: 8,
});
// Parado, con la hoja de reglas en la mano izquierda, escribiendo con la derecha.
const writing = (ra: [number, number]): Pose => ({ ...stand(67), la: [30, 120], ra });
// Sentado, con la hoja levantada.
const seatedSheet = (ra: [number, number]): Pose => ({ ...A, torso: 8, la: [50, 140], ra });
// Para sentarse y pararse sin que los pies se hundan.
const perch: Pose = {
  x: 40,
  y: 104.5,
  torso: 15,
  la: [20, 10],
  ra: [25, 15],
  ll: [60, -15],
  rl: [65, -10],
};

// El tablero: seis casilleros en fila (dos especiales) y la bandera de llegada.
const SQ = [80, 89, 98, 107, 116, 125];
const DRAW_AT = [0.015, 0.04, 0.065, 0.09, 0.115, 0.14];
const FLAG_AT = 0.165;

const adultFrames: Keyframe<Pose>[] = [
  // 1. Dibuja los casilleros uno por uno, de la salida a la llegada.
  ...DRAW_AT.flatMap((t, i) => [
    { t: t - 0.012, ...drawUp(SQ[i]! - 22.5, i % 2 === 0) },
    { t, ...drawDown(SQ[i]! - 22.5) },
  ]),
  { t: FLAG_AT - 0.012, ...drawUp(104, true) },
  { t: FLAG_AT, ...drawDown(104), ra: [65, 30] },
  { t: 0.18, ...drawDown(104), ra: [70, 40] },
  // 2. Marca dos casilleros especiales.
  { t: 0.198, ...drawUp(93.5, false) },
  { t: 0.21, ...drawDown(93.5) },
  { t: 0.22, ...drawDown(93.5), ra: [55, 30] },
  { t: 0.23, ...drawDown(93.5) },
  { t: 0.25, ...walkB(85), torso: -3 },
  { t: 0.262, ...walkA(76), torso: -3 },
  { t: 0.275, ...drawUp(66.5, false) },
  { t: 0.285, ...drawDown(66.5) },
  { t: 0.295, ...drawDown(66.5), ra: [55, 30] },
  { t: 0.305, ...drawDown(66.5) },
  // 3. Escribe las reglas en una hoja.
  { t: 0.325, ...writing([40, 150]) },
  { t: 0.34, ...writing([58, 157]) },
  { t: 0.37, ...writing([98, 101]) },
  { t: 0.38, ...writing([40, 142]) },
  { t: 0.41, ...writing([87, 91]) },
  { t: 0.42, ...writing([26, 123]) },
  { t: 0.45, ...writing([77, 80]) },
  { t: 0.47, ...stand(67) },
  // Va a su silla y se sienta.
  { t: 0.488, ...walkB(58), torso: -3 },
  { t: 0.502, ...walkA(49), torso: -3 },
  { t: 0.514, ...stand(42) },
  { t: 0.522, ...perch },
  { t: 0.53, ...A },
  // 4. Elige su tapita y la pone en la salida.
  { t: 0.545, ...A, torso: 10, ra: [65, 78] },
  { t: 0.565, ...A, torso: 10, ra: [65, 78] },
  { t: 0.585, ...A, torso: 10, ra: [75, 88] },
  { t: 0.605, ...A },
  // 5. Tira el dado, sale 3 y su tapita avanza; después cambian una regla.
  { t: 0.68, ...A },
  { t: 0.69, ...reachDie },
  { t: 0.7, ...adultHold },
  { t: 0.71, ...A, ra: [38, 108] },
  { t: 0.72, ...adultHold },
  { t: 0.728, ...A, ra: [60, 92] },
  { t: 0.745, ...A },
  { t: 0.83, ...A },
  { t: 0.845, ...seatedSheet([65, 170]) },
  { t: 0.87, ...seatedSheet([103, 106]) },
  { t: 0.875, ...seatedSheet([25, 137]) },
  { t: 0.905, ...seatedSheet([82, 85]) },
  { t: 0.92, ...seatedSheet([30, 100]) },
  // Se levanta y vuelve a la punta del tablero (cierre de la vuelta).
  { t: 0.935, ...A },
  { t: 0.948, ...perch },
  { t: 0.96, ...stand(42) },
  { t: 0.975, ...walkA(48) },
  { t: 0.99, ...walkB(53) },
];
const teenFrames: Keyframe<Pose>[] = [
  { t: 0, ...T },
  { t: 0.09, ...T, head: -6 },
  { t: 0.17, ...T },
  { t: 0.24, ...T, head: -6 },
  { t: 0.31, ...T },
  { t: 0.45, ...T },
  // 4. Elige la tapita violeta y la tira a la salida.
  { t: 0.6, ...T },
  { t: 0.615, ...teenHold },
  { t: 0.63, ...teenHold },
  { t: 0.645, ...T, la: [-90, -150] },
  { t: 0.665, ...T },
  // 5. Mira la jugada y propone cambiar una regla.
  { t: 0.8, ...T },
  { t: 0.82, ...teenUp },
  { t: 0.835, ...teenUp, la: [-125, -150] },
  { t: 0.85, ...teenUp },
  { t: 0.87, ...T },
  { t: 0.91, ...T },
];

/** Cuadro a cuadro, dónde queda algo que sigue a una mano (corrido `dx`, `dy`). */
function track(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  from: number,
  to: number,
  extra: Partial<Motion> & { dx?: number; dy?: number } = {},
): Keyframe<Partial<Motion>>[] {
  const { dx = 0, dy = 0, ...rest } = extra;
  const n = Math.max(2, Math.round((to - from) / 0.005));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = skeleton(poseAt(frames, t), scale)[hand];
    return { t, x: p[0] + dx, y: p[1] + dy, ...rest };
  });
}

const DIE_Y = 93.5;
const DIE_REST = { x: 64.5, y: DIE_Y, rot: 360 };
const dieFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...DIE_REST },
  { t: 0.685, ...DIE_REST },
  ...track(adultFrames, 1, 'handR', 0.695, 0.728, { dy: -3, rot: 0 }),
  { t: 0.737, x: 68, y: 83, rot: 150 },
  { t: 0.743, x: 65.5, y: DIE_Y, rot: 300 },
  { t: 0.75, ...DIE_REST },
];

/** Aparece en `a` (con un fundido corto) y se va en `b`. */
const showing = (
  at: Partial<Motion>,
  a: number,
  b: number,
  grow = false,
): Keyframe<Partial<Motion>>[] => [
  { t: 0, ...at, o: 0, s: grow ? 0.05 : 0.6 },
  { t: a, ...at, o: 0, s: grow ? 0.05 : 0.6 },
  { t: a + (grow ? 0.002 : 0.01), ...at, o: 1, s: grow ? 0.05 : 1 },
  ...(grow ? [{ t: a + 0.03, ...at, o: 1, s: 1 }] : []),
  { t: b, ...at, o: 1, s: 1 },
  { t: b + 0.01, ...at, o: 0, s: 1 },
];

const squares: ShapeElement[] = SQ.map((x, i) => ({
  kind: 'rect',
  w: 8.4,
  h: 5,
  r: 0.8,
  fill: 'cream',
  stroke: 'muted',
  sw: 0.8,
  frames: showing({ x, y: 94.5 }, DRAW_AT[i]! - 0.004, 0.935),
}));
/** Casillero especial: lo pinta encima del casillero ya dibujado. */
const special = (x: number, fill: 'sun' | 'sky', at: number): ShapeElement => ({
  kind: 'rect',
  w: 8.4,
  h: 5,
  r: 0.8,
  fill,
  stroke: 'muted',
  sw: 0.8,
  frames: showing({ x, y: 94.5 }, at, 0.935),
});

// Las tapitas: sobre la mesa, cada uno elige la suya y la pone en la salida.
const TOKEN_Y = 88.7;
const CAP_Y = 93.7;
const cap = (
  fill: 'coral' | 'violet' | 'leaf' | 'sky',
  frames: Keyframe<Partial<Motion>>[],
): ShapeElement => ({ kind: 'circle', r: 3.3, fill, stroke: 'ink', sw: 0.8, frames });
const back = (x: number, y: number): Keyframe<Partial<Motion>>[] => [
  { t: 0.935, x, y, o: 1 },
  { t: 0.95, x, y, o: 0 },
];
const coral: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: 71.5, y: CAP_Y },
  { t: 0.555, x: 71.5, y: CAP_Y },
  { t: 0.565, x: 71, y: 89 },
  { t: 0.578, x: 75, y: 82 },
  { t: 0.59, x: 77.8, y: TOKEN_Y },
  // Avanza tres casilleros.
  ...[0, 1, 2].flatMap((i) => {
    const a = i === 0 ? 77.8 : SQ[i]!;
    const b = SQ[i + 1]!;
    const t = 0.76 + i * 0.02;
    return [
      { t, x: a, y: TOKEN_Y },
      { t: t + 0.01, x: (a + b) / 2, y: TOKEN_Y - 9 },
      { t: t + 0.019, x: b, y: TOKEN_Y },
    ];
  }),
  ...back(SQ[3]!, TOKEN_Y),
  { t: 0.955, x: 71.5, y: CAP_Y, o: 0 },
  { t: 0.975, x: 71.5, y: CAP_Y, o: 1 },
];
const violet: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: 139.5, y: CAP_Y },
  { t: 0.615, x: 139.5, y: CAP_Y },
  { t: 0.63, x: 139.7, y: 90.5 },
  { t: 0.645, x: 112, y: 68 },
  { t: 0.665, x: 82.2, y: TOKEN_Y },
  ...back(82.2, TOKEN_Y),
  { t: 0.955, x: 139.5, y: CAP_Y, o: 0 },
  { t: 0.975, x: 139.5, y: CAP_Y, o: 1 },
];

// La hoja de reglas: parado la sostiene en (89, 70); sentado, en (65, 76).
const STAND_SHEET = { x: 89, y: 70 };
const SEAT_SHEET = { x: 65, y: 76 };
const sheetFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...STAND_SHEET, o: 0 },
  { t: 0.318, ...STAND_SHEET, o: 0 },
  { t: 0.328, ...STAND_SHEET, o: 1 },
  { t: 0.462, ...STAND_SHEET, o: 1 },
  { t: 0.472, ...STAND_SHEET, o: 0 },
  { t: 0.836, ...SEAT_SHEET, o: 0 },
  { t: 0.846, ...SEAT_SHEET, o: 1 },
  { t: 0.925, ...SEAT_SHEET, o: 1 },
  { t: 0.935, ...SEAT_SHEET, o: 0 },
];
/** Un renglón de la hoja: se escribe en `at` y se ve mientras la hoja está a la vista. */
function rule(dy: number, at: number, stroke: 'ink' | 'coral' = 'ink'): ShapeElement {
  const standAt = { x: STAND_SHEET.x - 5, y: STAND_SHEET.y + dy };
  const seatAt = { x: SEAT_SHEET.x - 5.5, y: SEAT_SHEET.y + dy };
  const late = at > 0.5;
  return {
    kind: 'line',
    x2: stroke === 'coral' ? 11 : 10,
    y2: 0,
    stroke,
    sw: stroke === 'coral' ? 1.6 : 1.3,
    frames: late
      ? [
          { t: 0, ...seatAt, o: 0, s: 0.05 },
          { t: at, ...seatAt, o: 0, s: 0.05 },
          { t: at + 0.002, ...seatAt, o: 1, s: 0.05 },
          { t: at + 0.025, ...seatAt, o: 1, s: 1 },
          { t: 0.925, ...seatAt, o: 1, s: 1 },
          { t: 0.935, ...seatAt, o: 0, s: 1 },
        ]
      : [
          { t: 0, ...standAt, o: 0, s: 0.05 },
          { t: at, ...standAt, o: 0, s: 0.05 },
          { t: at + 0.002, ...standAt, o: 1, s: 0.05 },
          { t: at + 0.03, ...standAt, o: 1, s: 1 },
          { t: 0.462, ...standAt, o: 1, s: 1 },
          { t: 0.472, ...standAt, o: 0, s: 1 },
          { t: 0.836, ...seatAt, o: 0, s: 1 },
          { t: 0.846, ...seatAt, o: 1, s: 1 },
          { t: 0.925, ...seatAt, o: 1, s: 1 },
          { t: 0.935, ...seatAt, o: 0, s: 1 },
        ],
  };
}

// El lápiz, en la mano derecha del adulto mientras dibuja y escribe.
const pencilFrames: Keyframe<Partial<Motion>>[] = [
  ...track(adultFrames, 1, 'handR', 0, 0.47, { o: 1 }),
  { t: 0.48, x: 75, y: 100, o: 0 },
  { t: 0.835, x: 60, y: 75, o: 0 },
  ...track(adultFrames, 1, 'handR', 0.845, 0.92, { o: 1 }),
  { t: 0.93, x: 70, y: 85, o: 0 },
];

const scene: Scene = {
  duration: 24000,
  still: 0.86,
  bg: 'sun',
  chapters: [
    { from: 0, to: 0.18 },
    { from: 0.18, to: 0.31 },
    { from: 0.31, to: 0.48 },
    { from: 0.53, to: 0.68 },
    { from: 0.68, to: 0.92 },
  ],
  elements: [
    // Sillas.
    { kind: 'rect', w: 3, h: 32, r: 1, fill: 'wood', frames: [{ t: 0, x: 28.5, y: 99 }] },
    { kind: 'rect', w: 22, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 39, y: 113.5 }] },
    {
      kind: 'path',
      d: 'M-9 0 V15 M9 0 V15',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 39, y: 115 }],
    },
    { kind: 'rect', w: 3, h: 28, r: 1, fill: 'wood', frames: [{ t: 0, x: 174, y: 103 }] },
    { kind: 'rect', w: 21, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 163, y: 116.5 }] },
    {
      kind: 'path',
      d: 'M-8 0 V12 M8 0 V12',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 163, y: 118 }],
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'violet', scale: teen, frames: teenFrames },
    // La mesa.
    { kind: 'rect', w: 82, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 100, y: 99 }] },
    {
      kind: 'path',
      d: 'M-35 0 V29 M35 0 V29',
      fill: 'none',
      stroke: 'wood',
      sw: 3,
      frames: [{ t: 0, x: 100, y: 101 }],
    },
    ...squares,
    special(116, 'sky', 0.21),
    special(89, 'sun', 0.285),
    {
      kind: 'line',
      x2: 0,
      y2: -13,
      stroke: 'muted',
      sw: 1.2,
      frames: showing({ x: 132, y: 97 }, FLAG_AT - 0.004, 0.935),
    },
    {
      kind: 'poly',
      points: '0,0 7,2.5 0,5',
      fill: 'leaf',
      frames: showing({ x: 132, y: 84 }, FLAG_AT, 0.935),
    },
    // Tapitas: la que no eligen queda sobre la mesa.
    cap('sky', [{ t: 0, x: 135.5, y: CAP_Y }]),
    cap('violet', violet),
    cap('coral', coral),
    // El dado.
    {
      kind: 'rect',
      w: 7.5,
      h: 7.5,
      r: 1.5,
      fill: 'cream',
      stroke: 'ink',
      sw: 1,
      frames: dieFrames,
    },
    {
      kind: 'text',
      text: '3',
      size: 8,
      fill: 'ink',
      frames: showing({ x: 64.5, y: DIE_Y + 3 }, 0.75, 0.92),
    },
    // La hoja de reglas: tres renglones; después tachan uno y escriben otro.
    {
      kind: 'rect',
      w: 16,
      h: 26,
      r: 1.5,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: sheetFrames,
    },
    rule(-6, 0.34),
    rule(-1, 0.38),
    rule(4, 0.42),
    rule(-1, 0.845, 'coral'),
    rule(9, 0.875),
    {
      kind: 'line',
      x2: 3,
      y2: -7,
      stroke: 'wood',
      sw: 1.8,
      frames: pencilFrames,
    },
    // "¿Y si...?": el adolescente propone un cambio.
    {
      kind: 'rect',
      w: 50,
      h: 15,
      r: 6,
      fill: 'cream',
      stroke: 'violet',
      sw: 1.6,
      frames: showing({ x: 158, y: 50 }, 0.82, 0.87),
    },
    {
      kind: 'circle',
      r: 1.8,
      fill: 'violet',
      frames: showing({ x: 155, y: 62 }, 0.82, 0.87),
    },
    {
      kind: 'text',
      text: '¿y si...?',
      size: 10,
      fill: 'ink',
      frames: showing({ x: 158, y: 53.5 }, 0.82, 0.87),
    },
  ],
};

export default scene;
