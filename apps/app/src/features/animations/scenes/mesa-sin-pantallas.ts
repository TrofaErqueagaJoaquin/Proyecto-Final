import type { Pose, Scene, ShapeElement } from '../engine';
import { sitChair } from '../poses';

// Comidas sin pantallas: antes de comer, el chico guarda su celular en la canasta y el del adulto,
// que se lo desliza por la mesa; cada uno cuenta lo mejor y lo más difícil del día, y después
// juegan con una pregunta divertida.
const k = 0.7;
const A = sitChair(46);
// El chico, sentado mirando a la izquierda (sitChair espejado).
const K: Pose = {
  ...sitChair(148, k),
  la: [-40, -85],
  ra: [-30, -80],
  ll: [-88, 0],
  rl: [-92, -2],
};

const adultHold: Pose = { ...A, ra: [14, 104] };
const kidHold: Pose = { ...K, ra: [6, -90] };
const kidDrop: Pose = { ...K, torso: 25, ra: [64, -233] };

/** Globo de diálogo con la cola abajo, hacia la izquierda o la derecha. */
const bubble = (w: number, tail: 'left' | 'right') => {
  const h = w / 2;
  const bottom =
    tail === 'left'
      ? `H${-h + 14} L${-h + 6} 14 L${-h + 9} 8`
      : `H${h - 9} L${h - 6} 14 L${h - 14} 8`;
  return `M${-h + 4} -8 H${h - 4} Q${h} -8 ${h} -4 V4 Q${h} 8 ${h - 4} 8 ${bottom} H${-h + 4} Q${-h} 8 ${-h} 4 V-4 Q${-h} -8 ${-h + 4} -8 Z`;
};
const say = (
  text: string,
  x: number,
  y: number,
  w: number,
  tail: 'left' | 'right',
  on: number,
  off: number,
): ShapeElement[] => {
  const fade = [
    { t: 0, x, y, o: 0 },
    { t: on, x, y, o: 0 },
    { t: on + 0.03, x, y, o: 1 },
    { t: off, x, y, o: 1 },
    { t: off + 0.03, x, y, o: 0 },
  ];
  return [
    { kind: 'path', d: bubble(w, tail), fill: 'cream', stroke: 'muted', sw: 1.4, frames: fade },
    { kind: 'text', text, size: 8, fill: 'ink', frames: fade.map((f) => ({ ...f, y: f.y + 3 })) },
  ];
};

const phone = { kind: 'rect', w: 5.5, h: 10, r: 1.2, fill: 'sky', stroke: 'ink', sw: 1.4 } as const;

const scene: Scene = {
  duration: 15000,
  still: 0.62,
  bg: 'coral',
  chapters: [
    { from: 0, to: 0.22 },
    { from: 0.24, to: 0.52 },
    { from: 0.54, to: 0.86 },
  ],
  elements: [
    // Sillas.
    { kind: 'rect', w: 3, h: 32, r: 1, fill: 'wood', frames: [{ t: 0, x: 34.5, y: 99 }] },
    { kind: 'rect', w: 22, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 45, y: 113.5 }] },
    {
      kind: 'path',
      d: 'M-9 0 V15 M9 0 V15',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 45, y: 115 }],
    },
    { kind: 'rect', w: 3, h: 23, r: 1, fill: 'wood', frames: [{ t: 0, x: 160.5, y: 108.5 }] },
    { kind: 'rect', w: 20, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 150, y: 119 }] },
    {
      kind: 'path',
      d: 'M-8 0 V10 M8 0 V10',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 150, y: 120.5 }],
    },
    // La mesa con la comida.
    { kind: 'rect', w: 62, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 96, y: 99 }] },
    {
      kind: 'path',
      d: 'M-26 0 V29 M26 0 V29',
      fill: 'none',
      stroke: 'wood',
      sw: 3,
      frames: [{ t: 0, x: 96, y: 101 }],
    },
    { kind: 'ellipse', rx: 7, ry: 3, fill: 'leaf', frames: [{ t: 0, x: 96, y: 91.5 }] },
    {
      kind: 'path',
      d: 'M-9 -2 Q -9 5, 0 5 Q 9 5, 9 -2 Z',
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 96, y: 92 }],
    },
    // Banquito de la canasta.
    { kind: 'rect', w: 18, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 176, y: 108 }] },
    {
      kind: 'path',
      d: 'M-7 0 V21 M7 0 V21',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 176, y: 109 }],
    },
    // Celular del adulto: lo apoya en la mesa, lo desliza y el chico lo guarda.
    {
      ...phone,
      frames: [
        { t: 0, x: 63, y: 88.5, rot: 0, o: 1 },
        { t: 0.053, x: 63, y: 88.5, rot: 0 },
        { t: 0.093, x: 76, y: 93.5, rot: 90 },
        { t: 0.133, x: 119, y: 93.5, rot: 90 },
        { t: 0.173, x: 119, y: 93.5, rot: 90 },
        { t: 0.22, x: 172, y: 92.5, rot: -10, o: 1 },
        { t: 0.88, x: 172, y: 92.5, rot: -10, o: 1 },
        { t: 0.916, x: 172, y: 92.5, rot: -10, o: 0 },
        { t: 0.952, x: 63, y: 88.5, rot: 0, o: 0 },
      ],
    },
    // Celular del chico.
    {
      ...phone,
      frames: [
        { t: 0, x: 139, y: 103, rot: 0, o: 1 },
        { t: 0.04, x: 178, y: 92.5, rot: 10, o: 1 },
        { t: 0.88, x: 178, y: 92.5, rot: 10, o: 1 },
        { t: 0.916, x: 178, y: 92.5, rot: 10, o: 0 },
        { t: 0.952, x: 139, y: 103, rot: 0, o: 0 },
      ],
    },
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        // 1. Deja su celular: lo desliza por la mesa hasta el chico.
        { t: 0, ...adultHold },
        { t: 0.053, ...adultHold },
        { t: 0.093, ...A, torso: 20, ra: [29, 88] },
        { t: 0.127, ...A, torso: 20, ra: [58, 66] },
        { t: 0.167, ...A },
        // 2. Cuenta lo mejor de su día y escucha lo más difícil del chico.
        { t: 0.24, ...A },
        { t: 0.26, ...A, ra: [37, 132], head: 6 },
        { t: 0.3, ...A, ra: [45, 120], head: 6 },
        { t: 0.34, ...A, ra: [37, 132], head: 6 },
        { t: 0.37, ...A },
        { t: 0.4, ...A, head: -6 },
        { t: 0.5, ...A },
        // 3. Elige una pregunta divertida.
        { t: 0.552, ...A, ra: [37, 132] },
        { t: 0.612, ...A, ra: [37, 132], head: 6 },
        { t: 0.672, ...A },
        { t: 0.744, ...A, head: -6 },
        { t: 0.828, ...A },
        { t: 0.928, ...adultHold },
      ],
    },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        // 1. Guarda su celular y el del adulto en la canasta.
        { t: 0, ...kidHold },
        { t: 0.04, ...kidDrop },
        { t: 0.08, ...K },
        { t: 0.133, ...K },
        { t: 0.173, ...K, torso: -35, ra: [-79, -126] },
        { t: 0.22, ...kidDrop },
        // 2. Escucha lo mejor del día del adulto y cuenta lo más difícil del suyo.
        { t: 0.26, ...K },
        { t: 0.28, ...K, head: -6 },
        { t: 0.32, ...K },
        { t: 0.36, ...K, head: -6 },
        { t: 0.39, ...K, ra: [-100, -130] },
        { t: 0.44, ...K, ra: [-90, -110] },
        { t: 0.49, ...K, ra: [-100, -130] },
        { t: 0.52, ...K },
        // 3. "¡Volar!": abre los brazos como alas.
        { t: 0.684, ...K },
        { t: 0.72, ...K, la: [-95, -100], ra: [95, 100] },
        { t: 0.756, ...K, la: [-125, -135], ra: [125, 135] },
        { t: 0.792, ...K, la: [-85, -90], ra: [85, 90] },
        { t: 0.828, ...K },
        { t: 0.928, ...kidHold },
      ],
    },
    // La canasta (adelante de la mano que guarda).
    {
      kind: 'rect',
      w: 18,
      h: 11,
      r: 2,
      fill: 'sun',
      stroke: 'wood',
      sw: 1.5,
      frames: [{ t: 0, x: 176, y: 101 }],
    },
    ...say('lo mejor...', 76, 56, 54, 'left', 0.255, 0.355),
    ...say('lo difícil...', 124, 72, 60, 'right', 0.385, 0.49),
    ...say('¿superpoder?', 78, 56, 66, 'left', 0.555, 0.69),
    ...say('¡volar!', 126, 72, 40, 'right', 0.69, 0.83),
  ],
};

export default scene;
