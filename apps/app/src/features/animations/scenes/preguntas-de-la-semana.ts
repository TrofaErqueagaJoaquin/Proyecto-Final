import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { sitChair } from '../poses';

// Preguntas de la semana: eligen el domingo a la tarde en el almanaque; en el sillón, el adulto
// pregunta y el adolescente cuenta qué aplicación lo hizo sentir bien, cuál no tanto y propone una
// meta. Al final el adulto escucha sin mirar el celular, que vibra en el apoyabrazos.
const teen = 0.85; // adolescente: entre chico y adulto
const A: Pose = { ...sitChair(70), y: 113.5 };
// El adolescente, sentado mirando a la izquierda (sitChair espejado).
const T: Pose = {
  ...sitChair(130, teen),
  la: [-40, -85],
  ra: [-30, -80],
  ll: [-88, 0],
  rl: [-92, -2],
};

/** Visible entre `on` y `off` (con un fundido corto). */
const shown = (x: number, y: number, on: number, off: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: on, x, y, o: 0 },
  { t: on + 0.03, x, y, o: 1 },
  { t: off, x, y, o: 1 },
  { t: off + 0.03, x, y, o: 0 },
];

/** Globo de diálogo con la cola abajo, hacia la izquierda o la derecha. */
const bubble = (w: number, tail: 'left' | 'right') => {
  const h = w / 2;
  const bottom =
    tail === 'left'
      ? `H${-h + 14} L${-h + 6} 14 L${-h + 9} 8`
      : `H${h - 9} L${h - 6} 14 L${h - 14} 8`;
  return `M${-h + 4} -9 H${h - 4} Q${h} -9 ${h} -5 V4 Q${h} 8 ${h - 4} 8 ${bottom} H${-h + 4} Q${-h} 8 ${-h} 4 V-5 Q${-h} -9 ${-h + 4} -9 Z`;
};

// Íconos dentro del globo del adolescente (centro en 140, 57).
const icon = (fill: 'leaf' | 'muted', on: number, off: number): ShapeElement => ({
  kind: 'rect',
  w: 13,
  h: 13,
  r: 3.5,
  fill,
  frames: shown(140, 57, on, off),
});
const goodApp: ShapeElement[] = [
  icon('leaf', 0.315, 0.4),
  {
    kind: 'path',
    d: 'M0 3 C -5 -0.5, -3.5 -5, 0 -2.5 C 3.5 -5, 5 -0.5, 0 3 Z',
    fill: 'white',
    frames: shown(140, 57, 0.315, 0.4),
  },
];
const sadApp: ShapeElement[] = [
  icon('muted', 0.41, 0.49),
  {
    kind: 'path',
    d: 'M-2.6 -2 h0.1 M2.5 -2 h0.1 M-3 3 Q 0 0, 3 3',
    fill: 'none',
    stroke: 'white',
    sw: 1.6,
    frames: shown(140, 57, 0.41, 0.49),
  },
];
// Meta para la semana: un blanco con su centro.
const goal: ShapeElement[] = [
  {
    kind: 'path',
    d: 'M-5.5 0 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0 M-2.4 0 a2.4 2.4 0 1 0 4.8 0 a2.4 2.4 0 1 0 -4.8 0',
    fill: 'none',
    stroke: 'coral',
    sw: 1.6,
    frames: shown(140, 57, 0.545, 0.7),
  },
  { kind: 'circle', r: 1, fill: 'coral', frames: shown(140, 57, 0.545, 0.7) },
];

// El almanaque pasa los días hasta el domingo, que queda elegido.
const DAYS = ['LUN', 'MIÉ', 'VIE'];
const days: ShapeElement[] = [
  ...DAYS.map((text, i): ShapeElement => ({
    kind: 'text',
    text,
    size: 8,
    fill: 'ink',
    frames:
      i === 0
        ? [
            { t: 0, x: 172, y: 47, o: 1 },
            { t: 0.035, x: 172, y: 47, o: 1 },
            { t: 0.045, x: 172, y: 47, o: 0 },
            { t: 0.97, x: 172, y: 47, o: 0 },
            { t: 0.985, x: 172, y: 47, o: 1 },
          ]
        : shown(172, 47, 0.005 + i * 0.04, 0.035 + i * 0.04),
  })),
  { kind: 'text', text: 'DOM', size: 8, fill: 'ink', frames: shown(172, 47, 0.115, 0.96) },
];

// El celular en el apoyabrazos: vibra (se prende y tiembla) y nadie lo mira.
const BUZZ = [0.77, 0.83, 0.89];
const PHONE = { x: 49, y: 98.5 };
const phone: ShapeElement[] = [
  {
    kind: 'rect',
    w: 11,
    h: 4,
    r: 1,
    fill: 'ink',
    frames: [
      { t: 0, ...PHONE },
      ...BUZZ.flatMap((b) => [
        { t: b, ...PHONE },
        { t: b + 0.008, ...PHONE, x: PHONE.x - 1 },
        { t: b + 0.016, ...PHONE, x: PHONE.x + 1 },
        { t: b + 0.024, ...PHONE },
      ]),
    ],
  },
  ...BUZZ.flatMap((b): ShapeElement[] => [
    {
      kind: 'rect',
      w: 8,
      h: 2,
      r: 0.6,
      fill: 'sky',
      frames: shown(PHONE.x, PHONE.y - 0.5, b - 0.01, b + 0.025),
    },
    {
      kind: 'path',
      d: 'M-10 -4 Q-12.5 0 -10 4 M10 -4 Q12.5 0 10 4 M-13 -6 Q-16 0 -13 6 M13 -6 Q16 0 13 6',
      fill: 'none',
      stroke: 'coral',
      sw: 1.3,
      frames: shown(PHONE.x, PHONE.y - 1, b - 0.01, b + 0.025),
    },
  ]),
];

// Mientras escucha, el adolescente sigue contando (tres puntitos en el globo).
const dots: ShapeElement[] = [-6, 0, 6].map((dx, i) => ({
  kind: 'circle',
  r: 1.8,
  fill: 'violet',
  frames: shown(140 + dx, 57, 0.77 + i * 0.02, 0.945),
}));

const scene: Scene = {
  duration: 16000,
  still: 0.36,
  bg: 'coral',
  chapters: [
    // Eligen en el almanaque el domingo a la tarde.
    { from: 0, to: 0.2 },
    // Pregunta qué aplicación lo hizo sentir bien y cuál no tanto.
    { from: 0.22, to: 0.5 },
    // El adolescente propone una meta para la semana.
    { from: 0.52, to: 0.71 },
    // Escucha sin juzgar y sin mirar el celular.
    { from: 0.74, to: 0.96 },
  ],
  elements: [
    // Almanaque en la pared: domingo.
    {
      kind: 'rect',
      w: 26,
      h: 22,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: 172, y: 40 }],
    },
    { kind: 'rect', w: 26, h: 5, r: 1.5, fill: 'coral', frames: [{ t: 0, x: 172, y: 31.5 }] },
    ...days,
    // Marca en el domingo y el sol de la tarde.
    {
      kind: 'ellipse',
      rx: 18,
      ry: 15,
      fill: 'none',
      stroke: 'coral',
      sw: 1.6,
      frames: shown(172, 40, 0.125, 0.96),
    },
    {
      kind: 'path',
      d: 'M0 -7 V-5 M0 5 V7 M-7 0 H-5 M5 0 H7 M-5 -5 L-3.6 -3.6 M3.6 3.6 L5 5 M-5 5 L-3.6 3.6 M3.6 -3.6 L5 -5',
      fill: 'none',
      stroke: 'sun',
      sw: 1.4,
      frames: shown(145, 24, 0.14, 0.96),
    },
    { kind: 'circle', r: 3.4, fill: 'sun', frames: shown(145, 24, 0.14, 0.96) },
    // El sillón.
    {
      kind: 'rect',
      w: 100,
      h: 27,
      r: 5,
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames: [{ t: 0, x: 100, y: 102 }],
    },
    {
      kind: 'rect',
      w: 104,
      h: 12,
      r: 3,
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames: [{ t: 0, x: 100, y: 121 }],
    },
    {
      kind: 'rect',
      w: 10,
      h: 22,
      r: 3,
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames: [{ t: 0, x: 49, y: 112 }],
    },
    {
      kind: 'rect',
      w: 10,
      h: 22,
      r: 3,
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames: [{ t: 0, x: 151, y: 112 }],
    },
    {
      kind: 'path',
      d: 'M-46 0 V3 M46 0 V3',
      fill: 'none',
      stroke: 'wood',
      sw: 3,
      frames: [{ t: 0, x: 100, y: 127 }],
    },
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        // Mira el almanaque y asiente.
        { t: 0, ...A },
        { t: 0.05, ...A, head: -6 },
        { t: 0.13, ...A, head: -6 },
        { t: 0.16, ...A, head: 8 },
        { t: 0.19, ...A },
        // Pregunta (mano abierta) y después escucha, asintiendo.
        { t: 0.22, ...A },
        { t: 0.24, ...A, ra: [60, 130] },
        { t: 0.27, ...A, ra: [55, 120], head: 6 },
        { t: 0.3, ...A },
        { t: 0.35, ...A, head: 8 },
        { t: 0.4, ...A },
        { t: 0.45, ...A, head: 8 },
        { t: 0.5, ...A },
        { t: 0.58, ...A, ra: [70, 160] },
        { t: 0.65, ...A, ra: [70, 160], head: 8 },
        { t: 0.7, ...A },
        // Escucha sin mirar el celular que vibra.
        { t: 0.76, ...A, head: 6 },
        { t: 0.8, ...A, head: 10 },
        { t: 0.84, ...A, head: 4 },
        { t: 0.88, ...A, head: 10 },
        { t: 0.92, ...A, head: 4 },
        { t: 0.96, ...A },
      ],
    },
    {
      kind: 'figure',
      color: 'violet',
      scale: teen,
      frames: [
        { t: 0, ...T },
        // Señala el almanaque.
        { t: 0.09, ...T },
        { t: 0.12, ...T, ra: [139, 139], head: 10 },
        { t: 0.17, ...T, ra: [139, 139], head: 10 },
        { t: 0.2, ...T },
        { t: 0.3, ...T },
        // Cuenta, moviendo la mano.
        { t: 0.33, ...T, la: [-50, -110] },
        { t: 0.37, ...T, la: [-60, -140] },
        { t: 0.41, ...T, la: [-50, -110] },
        { t: 0.45, ...T, la: [-60, -140], head: -6 },
        { t: 0.49, ...T },
        // Propone una meta: levanta el dedo.
        { t: 0.54, ...T, la: [-150, -170] },
        { t: 0.68, ...T, la: [-150, -170] },
        { t: 0.72, ...T },
        // Sigue contando.
        { t: 0.77, ...T, la: [-50, -110] },
        { t: 0.81, ...T, la: [-60, -140] },
        { t: 0.85, ...T, la: [-50, -110] },
        { t: 0.89, ...T, la: [-60, -140], head: -6 },
        { t: 0.93, ...T, la: [-50, -110] },
        { t: 0.96, ...T },
      ],
    },
    // Globo del adulto: la pregunta.
    {
      kind: 'path',
      d: bubble(22, 'right'),
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: shown(60, 52, 0.225, 0.3),
    },
    { kind: 'text', text: '?', size: 12, fill: 'sky', frames: shown(60, 56, 0.225, 0.3) },
    // Globo del adolescente, con lo que cuenta.
    {
      kind: 'path',
      d: bubble(24, 'left'),
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: shown(140, 57, 0.3, 0.7),
    },
    {
      kind: 'path',
      d: bubble(24, 'left'),
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: shown(140, 57, 0.755, 0.945),
    },
    ...goodApp,
    ...sadApp,
    ...goal,
    ...dots,
    ...phone,
  ],
};

export default scene;
