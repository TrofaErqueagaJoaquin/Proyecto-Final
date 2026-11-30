import {
  poseAt,
  skeleton,
  type Keyframe,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { sitChair } from '../poses';

// Inventar un juego de mesa: en el tablero que hicieron (casilleros en fila hasta la bandera), el
// adulto tira el dado, sale 3 y su tapita avanza tres casilleros; le pasa el dado al adolescente,
// que saca 2 y avanza dos.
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

const adultHold: Pose = { ...A, ra: [25, 120] };
const teenHold: Pose = { ...T, la: [-60, -95] };

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...adultHold },
  { t: 0.03, ...A, ra: [38, 108] },
  { t: 0.06, ...adultHold },
  { t: 0.085, ...A, ra: [60, 92] },
  { t: 0.13, ...A },
  { t: 0.4, ...A },
  { t: 0.43, ...A, torso: 6, ra: [62, 80] },
  { t: 0.46, ...A, ra: [105, 135] },
  { t: 0.5, ...A },
  { t: 0.9, ...A },
  { t: 0.95, ...adultHold },
];
const teenFrames: Keyframe<Pose>[] = [
  { t: 0, ...T },
  { t: 0.49, ...T },
  { t: 0.53, ...teenHold },
  { t: 0.56, ...T, la: [-48, -118] },
  { t: 0.585, ...teenHold },
  { t: 0.61, ...T, la: [-76, -96] },
  { t: 0.65, ...T },
  { t: 0.81, ...T },
  { t: 0.84, ...T, torso: -6, la: [-68, -82] },
  { t: 0.87, ...T, la: [-115, -140] },
  { t: 0.91, ...T },
];

/** Dónde queda el dado en la mano derecha del adulto o izquierda del adolescente, cuadro a cuadro. */
function inHand(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  from: number,
  to: number,
  rot: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.005));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = skeleton(poseAt(frames, t), scale)[hand];
    return { t, x: p[0], y: p[1] - 3, rot };
  });
}

const DIE_Y = 93.5;
const dieFrames: Keyframe<Partial<Motion>>[] = [
  ...inHand(adultFrames, 1, 'handR', 0, 0.085, 0),
  { t: 0.11, x: 69, y: 83, rot: 150 },
  { t: 0.13, x: 67, y: DIE_Y, rot: 300 },
  { t: 0.15, x: 66, y: DIE_Y, rot: 360 },
  { t: 0.43, x: 66, y: DIE_Y, rot: 360 },
  ...inHand(adultFrames, 1, 'handR', 0.44, 0.46, 360),
  { t: 0.495, x: 103, y: 56, rot: 540 },
  ...inHand(teenFrames, teen, 'handL', 0.53, 0.61, 720),
  { t: 0.635, x: 136, y: 84, rot: 570 },
  { t: 0.655, x: 134, y: DIE_Y, rot: 420 },
  { t: 0.675, x: 133, y: DIE_Y, rot: 360 },
  { t: 0.835, x: 133, y: DIE_Y, rot: 360 },
  ...inHand(teenFrames, teen, 'handL', 0.845, 0.87, 360),
  { t: 0.91, x: 100, y: 55, rot: 180 },
  ...inHand(adultFrames, 1, 'handR', 0.95, 0.995, 0),
];

/** El número del dado (aparece cuando el dado se queda quieto). */
const face = (text: string, x: number, on: number, off: number): ShapeElement => ({
  kind: 'text',
  text,
  size: 8,
  fill: 'ink',
  frames: [
    { t: 0, x, y: DIE_Y + 3, o: 0 },
    { t: on, x, y: DIE_Y + 3, o: 0 },
    { t: on + 0.02, x, y: DIE_Y + 3, o: 1 },
    { t: off, x, y: DIE_Y + 3, o: 1 },
    { t: off + 0.01, x, y: DIE_Y + 3, o: 0 },
  ],
});

// El tablero: seis casilleros en fila (dos especiales) y la bandera de llegada.
const SQ = [80, 89, 98, 107, 116, 125];
const TOKEN_Y = 88.7;
const squares: ShapeElement[] = SQ.map((x, i) => ({
  kind: 'rect',
  w: 8.4,
  h: 5,
  r: 0.8,
  fill: i === 1 ? 'sun' : i === 4 ? 'sky' : 'cream',
  stroke: 'muted',
  sw: 0.8,
  frames: [{ t: 0, x, y: 94.5 }],
}));

/** Una tapita que salta de casillero en casillero entre `from` y `to`, y al final vuelve a la salida. */
function token(fill: 'coral' | 'violet', start: number, hops: number, from: number, to: number) {
  const step = (to - from) / hops;
  const frames: Keyframe<Partial<Motion>>[] = [{ t: 0, x: SQ[start]!, y: TOKEN_Y, o: 1 }];
  for (let i = 0; i < hops; i += 1) {
    const a = SQ[start + i]!;
    const b = SQ[start + i + 1]!;
    const t = from + step * i;
    frames.push(
      { t, x: a, y: TOKEN_Y },
      { t: t + step * 0.5, x: (a + b) / 2, y: TOKEN_Y - 9 },
      { t: t + step * 0.95, x: b, y: TOKEN_Y },
    );
  }
  const end = SQ[start + hops]!;
  frames.push(
    { t: 0.92, x: end, y: TOKEN_Y, o: 1 },
    { t: 0.94, x: end, y: TOKEN_Y, o: 0 },
    { t: 0.95, x: SQ[start]!, y: TOKEN_Y, o: 0 },
    { t: 0.98, x: SQ[start]!, y: TOKEN_Y, o: 1 },
  );
  return { kind: 'circle', r: 3.3, fill, stroke: 'ink', sw: 0.8, frames } satisfies ShapeElement;
}

const scene: Scene = {
  duration: 8000,
  still: 0.3,
  bg: 'sun',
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
    { kind: 'line', x2: 0, y2: -13, stroke: 'muted', sw: 1.2, frames: [{ t: 0, x: 132, y: 97 }] },
    { kind: 'poly', points: '0,0 7,2.5 0,5', fill: 'leaf', frames: [{ t: 0, x: 132, y: 84 }] },
    token('violet', 2, 2, 0.69, 0.8),
    token('coral', 0, 3, 0.18, 0.36),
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
    face('3', 66, 0.15, 0.43),
    face('2', 133, 0.675, 0.835),
  ],
};

export default scene;
