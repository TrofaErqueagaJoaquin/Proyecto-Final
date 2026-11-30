import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { sitFloor } from '../poses';

// Leer con preguntas: sentados en el piso frente a frente, eligen juntos un libro del canasto;
// el adulto lee y pregunta; el chico señala la ilustración y cuenta lo que pasa; al terminar
// cierran el libro e imaginan otro final (de noche, con luna y estrellas).
const k = 0.7;
const BOOK = { x: 114, y: 100 };
// Adulto sentado mirando a la derecha, con el libro en las manos.
const reader: Pose = {
  ...sitFloor(78),
  head: 15,
  la: [60, 110],
  ra: [75, 120],
  ll: [115, 57],
  rl: [92, 88],
};
const resting: Pose = { ...reader, la: [30, 70], ra: [40, 80], head: 10 };
const choosing: Pose = { ...resting, ra: [95, 100], head: 4 };
// Con el libro cerrado sobre las piernas, escucha el final que inventan.
const closed: Pose = { ...reader, la: [45, 90], ra: [55, 95] };
// Chico sentado mirando a la izquierda (al revés que `sitFloor`).
const listener: Pose = {
  x: 145,
  y: 127.3,
  torso: -10,
  head: -5,
  la: [-40, -80],
  ra: [-40, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const pointing: Pose = { ...listener, torso: -12, head: -10, ra: [-100, -120] };
// Se da vuelta para sacar un libro del canasto.
const reachBox: Pose = { ...listener, torso: 15, head: 25, ra: [70, 80] };
const handing: Pose = { ...listener, torso: -14, ra: [-85, -95] };
const excited: Pose = { ...listener, la: [-140, -165], ra: [-120, -150], head: -12 };

/** El libro abierto: se ve desde que llega a las manos del adulto hasta que lo cierran. */
const OPEN_FROM = 0.16;
const OPEN_TO = 0.79;
const bob = (dx: number, dy: number, extra: Partial<Motion> = {}): Keyframe<Partial<Motion>>[] => {
  const at = (t: number, o: number, lift = 0) => ({
    t,
    x: BOOK.x + dx,
    y: BOOK.y + dy + lift,
    ...extra,
    o: o * (extra.o ?? 1),
  });
  return [
    at(0, 0),
    at(OPEN_FROM, 0),
    at(OPEN_FROM + 0.015, 1),
    at(0.45, 1, 1),
    at(OPEN_TO - 0.01, 1),
    at(OPEN_TO, 0),
  ];
};
const page = (side: 1 | -1): ShapeElement => ({
  kind: 'path',
  d: `M0 -9 Q${7 * side} -11 ${15 * side} -9 L${15 * side} 9 Q${7 * side} 7 0 9 Z`,
  fill: 'cream',
  stroke: 'coral',
  sw: 1.6,
  frames: bob(0, 0),
});
const textLine = (dx: number, dy: number, w: number): ShapeElement => ({
  kind: 'line',
  x2: w,
  y2: 0,
  stroke: 'muted',
  sw: 1,
  frames: bob(dx, dy, { o: 0.6 }),
});
/** Una hoja que gira sobre el lomo (para dar vuelta la página o cerrar el libro). */
const turning = (from: number, to: number): ShapeElement => ({
  kind: 'path',
  d: 'M0 -9 Q7 -11 15 -9 L15 9 Q7 7 0 9 Z',
  fill: 'cream',
  stroke: 'coral',
  sw: 1.6,
  frames: [
    { t: 0, ...BOOK, o: 0, rot: 0 },
    { t: from - 0.01, ...BOOK, o: 0, rot: 0 },
    { t: from, ...BOOK, o: 1, rot: 0 },
    { t: to, ...BOOK, o: 1, rot: -180 },
    { t: to + 0.01, ...BOOK, o: 0, rot: -180 },
  ],
});

/** Aparece entre `a` y `b` con un fundido corto (y se va). */
const showing = (x: number, y: number, a: number, b: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, s: 0.6 },
  { t: a, x, y, o: 0, s: 0.6 },
  { t: a + 0.025, x, y, o: 1, s: 1 },
  { t: b, x, y, o: 1, s: 1 },
  { t: b + 0.025, x, y, o: 0, s: 0.6 },
];
// Globito de diálogo (con dos puntitos de cola) que aparece entre `from` y `to`.
const bubble = (x: number, y: number, text: string, from: number, to: number): ShapeElement[] => {
  const show = (dx: number, dy: number) => showing(x + dx, y + dy, from, to);
  return [
    {
      kind: 'rect',
      w: 20,
      h: 15,
      r: 6,
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: show(0, 0),
    },
    { kind: 'circle', r: 1.8, fill: 'coral', frames: show(-6, 11) },
    { kind: 'circle', r: 1.2, fill: 'coral', frames: show(-9, 15) },
    { kind: 'text', text, size: 11, fill: 'ink', frames: show(0, 4) },
  ];
};

// El canasto con tres libros; el amarillo es el que eligen.
const standing = (x: number, fill: 'sky' | 'leaf'): ShapeElement => ({
  kind: 'rect',
  w: 5,
  h: 14,
  r: 1,
  fill,
  frames: [{ t: 0, x, y: 117 }],
});
const BOX_BOOK = { x: 172, y: 116, rot: 0, s: 1 };
const chosen: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...BOX_BOOK },
  { t: 0.06, ...BOX_BOOK },
  { t: 0.085, x: 169, y: 106, rot: 0, s: 1 },
  { t: 0.12, x: 121.5, y: 102, rot: -90, s: 1.2 },
  { t: 0.145, ...BOOK, rot: -90, s: 1.25 },
  { t: OPEN_FROM, ...BOOK, rot: -90, s: 1.25, o: 1 },
  { t: OPEN_FROM + 0.015, ...BOOK, rot: -90, s: 1.25, o: 0 },
  // Cerrado al final, sobre las piernas del adulto; después vuelve al canasto.
  { t: OPEN_TO - 0.005, ...BOOK, rot: -90, s: 1.25, o: 0 },
  { t: OPEN_TO + 0.005, ...BOOK, rot: -90, s: 1.25, o: 1 },
  { t: 0.82, x: 110, y: 108, rot: -90, s: 1.25, o: 1 },
  { t: 0.965, x: 110, y: 108, rot: -90, s: 1.25, o: 1 },
  { t: 0.975, x: 110, y: 108, rot: -90, s: 1.25, o: 0 },
  { t: 0.98, ...BOX_BOOK, o: 0 },
  { t: 0.995, ...BOX_BOOK, o: 1 },
];

const scene: Scene = {
  duration: 18000,
  still: 0.58,
  bg: 'coral',
  chapters: [
    { from: 0, to: 0.22 },
    { from: 0.24, to: 0.44 },
    { from: 0.46, to: 0.7 },
    { from: 0.75, to: 0.97 },
  ],
  elements: [
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        // 1. Mira el canasto y señala el libro que eligen.
        { t: 0, ...resting },
        { t: 0.04, ...choosing },
        { t: 0.08, ...choosing },
        { t: 0.12, ...resting },
        { t: 0.145, ...reader },
        { t: 0.22, ...reader },
        // 2. Lee y pregunta.
        { t: 0.24, ...reader },
        { t: 0.3, ...reader, head: 22 },
        { t: 0.36, ...reader, head: 4 },
        { t: 0.44, ...reader, head: 4 },
        // 3. Escucha lo que cuenta el chico.
        { t: 0.5, ...reader, head: 18 },
        { t: 0.58, ...reader, head: 10 },
        { t: 0.66, ...reader, head: 18 },
        // Da vuelta la página.
        { t: 0.71, ...reader, ra: [70, 150] },
        { t: 0.75, ...reader },
        // 4. Cierran el libro e inventan otro final.
        { t: 0.79, ...reader },
        { t: 0.82, ...closed },
        { t: 0.87, ...closed, head: 25 },
        { t: 0.92, ...closed, head: 12, ra: [110, 150] },
        { t: 0.97, ...closed },
      ],
    },
    // Libro abierto, con texto a la izquierda y una ilustración (un sol y una loma) a la derecha.
    page(-1),
    page(1),
    textLine(-12, -4, 9),
    textLine(-12, -0.5, 10),
    textLine(-12, 3, 8),
    { kind: 'circle', r: 2.4, fill: 'sun', frames: bob(10, -4) },
    {
      kind: 'path',
      d: 'M-6 3.5 Q0 -3.5 6 3.5 Z',
      fill: 'leaf',
      frames: bob(7, 3.5),
    },
    // La hoja que se da vuelta y, al final, la tapa que cierra el libro.
    turning(0.71, 0.74),
    turning(0.765, 0.785),
    // Canasto con libros.
    standing(166, 'sky'),
    standing(178, 'leaf'),
    { kind: 'rect', w: 5, h: 14, r: 1, fill: 'sun', stroke: 'wood', sw: 0.8, frames: chosen },
    { kind: 'rect', w: 26, h: 9, r: 2, fill: 'wood', frames: [{ t: 0, x: 172, y: 125.5 }] },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        // 1. Saca del canasto el libro que eligen y se lo pasa al adulto.
        { t: 0, ...listener },
        { t: 0.04, ...listener, head: 20 },
        { t: 0.065, ...reachBox },
        { t: 0.085, ...reachBox },
        { t: 0.12, ...handing },
        { t: 0.15, ...listener },
        { t: 0.22, ...listener },
        // 2. Escucha la pregunta.
        { t: 0.3, ...listener, head: 5 },
        { t: 0.44, ...listener },
        // 3. Señala la ilustración y cuenta lo que pasa.
        { t: 0.48, ...pointing },
        { t: 0.55, ...pointing, head: -2 },
        { t: 0.6, ...pointing, head: -12 },
        { t: 0.66, ...pointing, head: -2 },
        { t: 0.7, ...listener, head: 5 },
        // 4. Imagina otro final, entusiasmado.
        { t: 0.8, ...listener },
        { t: 0.84, ...excited },
        { t: 0.88, ...excited, la: [-150, -175] },
        { t: 0.92, ...excited },
        { t: 0.96, ...listener },
      ],
    },
    ...bubble(90, 62, '?', 0.26, 0.42),
    ...bubble(149, 78, '...', 0.48, 0.68),
    // El otro final que imaginan juntos: de noche, con luna y estrellas.
    {
      kind: 'ellipse',
      rx: 24,
      ry: 15,
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: showing(114, 50, 0.81, 0.94),
    },
    {
      kind: 'circle',
      r: 2.2,
      fill: 'cream',
      stroke: 'coral',
      sw: 1.2,
      frames: showing(126, 72, 0.81, 0.94),
    },
    {
      kind: 'circle',
      r: 1.5,
      fill: 'cream',
      stroke: 'coral',
      sw: 1,
      frames: showing(132, 79, 0.81, 0.94),
    },
    {
      kind: 'path',
      d: 'M2 -8 A8 8 0 1 0 8 4 A6 6 0 1 1 2 -8 Z',
      fill: 'sun',
      frames: showing(108, 51, 0.82, 0.94),
    },
    {
      kind: 'poly',
      points: '0,-5 1.5,-1.5 5,-1.5 2.2,1 3.2,4.8 0,2.6 -3.2,4.8 -2.2,1 -5,-1.5 -1.5,-1.5',
      fill: 'sun',
      frames: showing(124, 45, 0.835, 0.94),
    },
    {
      kind: 'poly',
      points: '0,-3.5 1,-1 3.5,-1 1.5,0.7 2.2,3.4 0,1.8 -2.2,3.4 -1.5,0.7 -3.5,-1 -1,-1',
      fill: 'sun',
      frames: showing(127, 56, 0.85, 0.94),
    },
  ],
};

export default scene;
