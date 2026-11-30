import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { armsUp, crouch, stand } from '../poses';

// Huerta en macetas: el adulto llena la maceta con tierra y siembra; se reparten las tareas (el
// chico riega, el adulto le saca una foto); cada semana miden con la regla cuánto creció el
// brote. Al lado, una lata reciclada con una planta que ya creció.
const k = 0.7;
const POT = { x: 104, soil: 111 };

// Agachado sin que los pies se hundan en el piso.
const sow: Pose = { ...crouch(76), y: crouch(76).y - 3.5 };
const sowLift: Pose = { ...sow, ra: [70, 45] };
// Vuelca la bolsa de tierra sobre la maceta.
const pour: Pose = { ...sow, la: [75, 40], ra: [80, 45] };
// Parado, saca una foto de la maceta desde arriba.
const photo: Pose = { ...stand(76), torso: 8, la: [60, 60], ra: [70, 55], head: 10 };
const kidRest: Pose = { ...stand(142, k), ra: [-15, -5] };
const kidPour: Pose = { ...stand(142, k), ra: [-70, -80], head: -6 };
const kidPoint: Pose = { ...kidRest, la: [-100, -110] };

/** Aparece entre `a` y `b` con un fundido corto (y se va). */
const showing = (x: number, y: number, a: number, b: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: a, x, y, o: 0 },
  { t: a + 0.015, x, y, o: 1 },
  { t: b, x, y, o: 1 },
  { t: b + 0.015, x, y, o: 0 },
];

// Algo que cae (tierra, semillas) desde la mano del adulto hasta la maceta.
const falling = (start: number, from: [number, number], r: number): ShapeElement => ({
  kind: 'circle',
  r,
  fill: 'wood',
  frames: [
    { t: 0, x: from[0], y: from[1], o: 0 },
    { t: start - 0.002, x: from[0], y: from[1], o: 0 },
    { t: start, x: from[0], y: from[1], o: 1 },
    { t: start + 0.025, x: POT.x, y: POT.soil, o: 1 },
    { t: start + 0.03, x: POT.x, y: POT.soil, o: 0 },
  ],
});
// Gotas que salen de la regadera.
const drop = (start: number): ShapeElement => ({
  kind: 'ellipse',
  rx: 1.1,
  ry: 1.8,
  fill: 'sky',
  frames: [
    { t: 0, x: 108.5, y: 101, o: 0 },
    { t: start - 0.002, x: 108.5, y: 101, o: 0 },
    { t: start, x: 108.5, y: 101, o: 1 },
    { t: start + 0.025, x: 104.5, y: POT.soil, o: 1 },
    { t: start + 0.03, x: 104.5, y: POT.soil, o: 0 },
  ],
});
// La regadera: colgando, levantada y volcada.
const can = (x: number, y: number, rot = 0): Partial<Motion> => ({ x, y, rot });
const canFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...can(138, 110) },
  { t: 0.32, ...can(138, 110) },
  { t: 0.355, ...can(122, 97) },
  { t: 0.38, ...can(122, 97, -30) },
  { t: 0.54, ...can(122, 97, -30) },
  { t: 0.57, ...can(122, 97) },
  { t: 0.6, ...can(138, 110) },
];
// El brote: asoma mientras lo riegan y crece de una semana a la otra (dibujado desde su base).
const sprout: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: POT.x, y: POT.soil, s: 0.05, o: 0 },
  { t: 0.42, x: POT.x, y: POT.soil, s: 0.05, o: 0 },
  { t: 0.45, x: POT.x, y: POT.soil, s: 0.2, o: 1 },
  { t: 0.58, x: POT.x, y: POT.soil, s: 0.5, o: 1 },
  { t: 0.76, x: POT.x, y: POT.soil, s: 0.5, o: 1 },
  { t: 0.8, x: POT.x, y: POT.soil, s: 1.15, o: 1 },
  { t: 0.94, x: POT.x, y: POT.soil, s: 1.15, o: 1 },
  { t: 0.97, x: POT.x, y: POT.soil, s: 1.15, o: 0 },
];
const ruler = (dy: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x: 121, y: 110 + dy, o: 0 },
  { t: 0.64, x: 121, y: 110 + dy, o: 0 },
  { t: 0.665, x: 121, y: 110 + dy, o: 1 },
  { t: 0.94, x: 121, y: 110 + dy, o: 1 },
  { t: 0.965, x: 121, y: 110 + dy, o: 0 },
];
/** Marca en la regla con la altura del brote de esa semana. */
const mark = (y: number, from: number): ShapeElement => ({
  kind: 'line',
  x2: 10,
  y2: 0,
  stroke: 'coral',
  sw: 1.8,
  frames: showing(116, y, from, 0.94),
});

const scene: Scene = {
  duration: 16000,
  still: 0.5,
  bg: 'leaf',
  chapters: [
    { from: 0, to: 0.3 },
    { from: 0.32, to: 0.62 },
    { from: 0.64, to: 0.94 },
  ],
  elements: [
    { kind: 'circle', r: 9, fill: 'sun', frames: [{ t: 0, x: 172, y: 26, o: 0.85 }] },
    // Lata reciclada con una planta aromática que ya creció.
    {
      kind: 'path',
      d: 'M0 0 V-24 M0 -8 Q-8 -12 -9 -6 Q-4 -5 0 -8 M0 -14 Q8 -18 9 -12 Q4 -11 0 -14 M0 -20 Q-7 -25 -7 -19 Q-3 -18 0 -20',
      fill: 'leaf',
      stroke: 'leaf',
      sw: 1.6,
      frames: [{ t: 0, x: 30, y: 114 }],
    },
    { kind: 'rect', w: 15, h: 17, r: 2, fill: 'muted', frames: [{ t: 0, x: 30, y: 121.5 }] },
    {
      kind: 'line',
      x2: 15,
      y2: 0,
      stroke: 'white',
      sw: 1,
      frames: [{ t: 0, x: 22.5, y: 118, o: 0.6 }],
    },
    {
      kind: 'line',
      x2: 15,
      y2: 0,
      stroke: 'white',
      sw: 1,
      frames: [{ t: 0, x: 22.5, y: 125, o: 0.6 }],
    },
    // Regla para medir cuánto creció, con una marca por semana.
    { kind: 'rect', w: 4, h: 40, r: 1, fill: 'sun', frames: ruler(0) },
    ...[-12, -4, 4, 12].map((dy): ShapeElement => ({
      kind: 'line',
      x2: 2.5,
      y2: 0,
      stroke: 'wood',
      sw: 1,
      frames: ruler(dy),
    })),
    mark(104.5, 0.68),
    mark(95, 0.8),
    // El brote.
    {
      kind: 'path',
      d: 'M0 0 V-14 M0 -9 Q-7 -14 -9 -9 Q-4 -7 0 -9 M0 -12 Q7 -18 9 -13 Q4 -11 0 -12',
      fill: 'leaf',
      stroke: 'leaf',
      sw: 1.6,
      frames: sprout,
    },
    // Maceta: la tierra aparece cuando el adulto la llena.
    {
      kind: 'ellipse',
      rx: 10,
      ry: 2.4,
      fill: 'wood',
      frames: [
        { t: 0, x: POT.x, y: POT.soil, o: 0, s: 0.4 },
        { t: 0.045, x: POT.x, y: POT.soil, o: 0, s: 0.4 },
        { t: 0.1, x: POT.x, y: POT.soil, o: 1, s: 1 },
        { t: 0.94, x: POT.x, y: POT.soil, o: 1, s: 1 },
        { t: 0.97, x: POT.x, y: POT.soil, o: 0, s: 1 },
      ],
    },
    {
      kind: 'poly',
      points: '-11,-8 11,-8 8,9 -8,9',
      fill: 'coral',
      frames: [{ t: 0, x: POT.x, y: 121 }],
    },
    { kind: 'rect', w: 25, h: 5, r: 1.5, fill: 'coral', frames: [{ t: 0, x: POT.x, y: 113.5 }] },
    // Tierra que cae de la bolsa y semillas que caen de la mano.
    falling(0.045, [104, 92], 2.2),
    falling(0.06, [103, 92], 2.2),
    falling(0.075, [105, 92], 2.2),
    falling(0.14, [104, 98], 1.8),
    falling(0.19, [104, 98], 1.8),
    falling(0.24, [104, 98], 1.8),
    ...[0.4, 0.44, 0.48, 0.52].map(drop),
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        // 1. Llena la maceta con tierra y siembra.
        { t: 0, ...sow },
        { t: 0.035, ...pour },
        { t: 0.095, ...pour },
        { t: 0.12, ...sow },
        { t: 0.145, ...sowLift },
        { t: 0.17, ...sow },
        { t: 0.195, ...sowLift },
        { t: 0.22, ...sow },
        { t: 0.245, ...sowLift },
        { t: 0.27, ...sow },
        { t: 0.3, ...sow, head: -8 },
        // 2. Tareas: mientras el chico riega, el adulto saca fotos.
        { t: 0.345, ...stand(76) },
        { t: 0.38, ...photo },
        { t: 0.56, ...photo },
        { t: 0.6, ...stand(76) },
        // 3. Miden cuánto creció cada semana.
        { t: 0.64, ...stand(76) },
        { t: 0.68, ...sow, head: -8 },
        { t: 0.78, ...sow, head: -8 },
        { t: 0.84, ...armsUp(76) },
        { t: 0.88, ...stand(76), ra: [40, 60] },
        { t: 0.94, ...stand(76) },
      ],
    },
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: [
        { t: 0, ...kidRest },
        { t: 0.32, ...kidRest },
        { t: 0.355, ...kidPour },
        { t: 0.57, ...kidPour },
        { t: 0.6, ...kidRest },
        { t: 0.66, ...kidRest },
        { t: 0.7, ...kidPoint },
        { t: 0.76, ...kidPoint },
        { t: 0.84, ...kidRest, la: [-150, -175] },
        { t: 0.9, ...kidPoint },
        { t: 0.94, ...kidRest },
      ],
    },
    // Regadera (la mano del chico la agarra del asa).
    {
      kind: 'path',
      d: 'M-6 -4.5 H6 V4.5 H-6 Z M-6 1.5 L-13 -4.5 M-3 -4.5 Q0 -10 3 -4.5',
      fill: 'none',
      stroke: 'mint',
      sw: 2,
      frames: canFrames,
    },
    { kind: 'rect', w: 12, h: 9, r: 1.5, fill: 'mint', frames: canFrames },
    // La bolsa de tierra en las manos del adulto.
    {
      kind: 'rect',
      w: 9,
      h: 12,
      r: 2,
      fill: 'cream',
      stroke: 'wood',
      sw: 1.4,
      frames: [
        { t: 0, x: 101, y: 95, o: 0 },
        { t: 0.01, x: 101, y: 95, o: 1, rot: 0 },
        { t: 0.035, x: 108, y: 86, rot: -60 },
        { t: 0.095, x: 108, y: 86, rot: -60 },
        { t: 0.12, x: 101, y: 95, rot: 0 },
        { t: 0.13, x: 101, y: 95, o: 0 },
      ],
    },
    // El teléfono para la foto, con su flash.
    {
      kind: 'rect',
      w: 6,
      h: 9,
      r: 1.2,
      fill: 'night',
      stroke: 'muted',
      sw: 0.8,
      frames: [
        { t: 0, x: 104, y: 79, o: 0, rot: 70 },
        { t: 0.37, x: 104, y: 79, o: 0, rot: 70 },
        { t: 0.38, x: 104, y: 79, o: 1, rot: 70 },
        { t: 0.56, x: 104, y: 79, o: 1, rot: 70 },
        { t: 0.57, x: 104, y: 79, o: 0, rot: 70 },
      ],
    },
    {
      kind: 'circle',
      r: 5,
      fill: 'white',
      frames: [
        { t: 0, x: 105, y: 84, o: 0, s: 0.3 },
        { t: 0.45, x: 105, y: 84, o: 0, s: 0.3 },
        { t: 0.46, x: 105, y: 84, o: 0.9, s: 1 },
        { t: 0.475, x: 105, y: 84, o: 0, s: 1.3 },
        { t: 0.52, x: 105, y: 84, o: 0, s: 0.3 },
        { t: 0.53, x: 105, y: 84, o: 0.9, s: 1 },
        { t: 0.545, x: 105, y: 84, o: 0, s: 1.3 },
      ],
    },
    // Una semana y la otra.
    { kind: 'text', text: 'semana 1', size: 9, fill: 'ink', frames: showing(154, 62, 0.67, 0.77) },
    {
      kind: 'text',
      text: 'semana 2',
      size: 9,
      fill: 'ink',
      frames: showing(154, 62, 0.785, 0.925),
    },
  ],
};

export default scene;
