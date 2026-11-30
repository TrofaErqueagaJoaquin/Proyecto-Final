import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { stand, walkA, walkB } from '../poses';

// Video familiar: el chico y el adulto piensan un tema y eligen una receta; escriben el guion con
// tres escenas; el chico graba al adulto, que revuelve el bol y saluda a cámara, y después editan
// y lo miran juntos riéndose.
const k = 0.8;

// El chico sostiene el celular con las dos manos, a la altura de la cara.
const PHONE = { la: [70, 120] as [number, number], ra: [85, 125] as [number, number] };
const kid0: Pose = stand(50, k);
const film: Pose = { ...kid0, ...PHONE };
const kidThink: Pose = { ...kid0, ra: [38, -163], head: 6 };
const kidYes: Pose = { ...kid0, ra: [150, 175] };
// Señalando el guion pegado en la pared.
const kidPoint = (dx: number): Pose => ({ ...kid0, ra: [138 + dx, 140 + dx] });
// Dónde queda el celular según la pose (parado o caminando).
const phoneStand = (t: number, x: number, o = 1): Keyframe<Partial<Motion>> => ({
  t,
  x: x + 21.5,
  y: 77.5,
  o,
});
const phoneWalk = (t: number, x: number): Keyframe<Partial<Motion>> => ({
  t,
  x: x + 22.8,
  y: 78,
  o: 1,
});

// El adulto revuelve el bol (dos posiciones), saluda a cámara, piensa y escribe.
const stirA: Pose = { ...stand(148), ra: [41, -5] };
const stirB: Pose = { ...stand(148), ra: [37, -19] };
const look: Pose = { ...stand(148), torso: -12, la: [-20, -136] };
const think: Pose = { ...stand(148), la: [-30, 167], head: -6 };
const pointUp: Pose = { ...stand(148), la: [-127, -127] };
const writeA: Pose = { ...stand(148), la: [-57, -10], ra: [-12, -86], head: -8 };
const writeB: Pose = { ...writeA, ra: [-1, -101] };

/** Visible solo entre `from` y `to`. */
const shown = (
  x: number,
  y: number,
  from: number,
  to: number,
  o = 1,
): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.015, x, y, o },
  { t: to, x, y, o },
  { t: to + 0.015, x, y, o: 0 },
];

// Burbuja de "pensar" (compartida) con los temas que van pasando: historia, tutorial y receta.
const IDEA = { x: 100, y: 34 };
const ideaBubble: ShapeElement[] = [
  {
    kind: 'path',
    d: 'M-16 6 Q-23 6 -22 0 Q-24 -8 -15 -9 Q-12 -16 -3 -13 Q4 -18 11 -12 Q21 -13 21 -4 Q26 3 18 7 Q14 12 6 9 Q-2 13 -8 9 Q-13 11 -16 6 Z',
    fill: 'cream',
    stroke: 'muted',
    sw: 1.3,
    frames: shown(IDEA.x, IDEA.y, 0, 0.2),
  },
  ...[
    { x: 76, y: 52, r: 2.6 },
    { x: 66, y: 61, r: 1.8 },
    { x: 124, y: 49, r: 2.6 },
    { x: 134, y: 54, r: 1.8 },
  ].map(({ x, y, r }): ShapeElement => ({
    kind: 'circle',
    r,
    fill: 'cream',
    stroke: 'muted',
    sw: 1.1,
    frames: shown(x, y, 0, 0.2),
  })),
  // Historia: un libro abierto.
  {
    kind: 'path',
    d: 'M0 -4 L-7 -6 L-7 5 L0 7 L7 5 L7 -6 Z M0 -4 L0 7',
    fill: 'cream',
    stroke: 'violet',
    sw: 1.4,
    frames: shown(IDEA.x, IDEA.y, 0.02, 0.065),
  },
  // Tutorial: un martillo.
  {
    kind: 'path',
    d: 'M-5 7 L3 -3 M0 -7 L7 0',
    fill: 'none',
    stroke: 'wood',
    sw: 2.4,
    frames: shown(IDEA.x, IDEA.y, 0.075, 0.115),
  },
  // Receta: el bol con la cuchara (la que eligen).
  {
    kind: 'path',
    d: 'M-8 0 A8 6 0 0 0 8 0 Z',
    fill: 'sky',
    frames: shown(IDEA.x - 2, IDEA.y + 1, 0.125, 0.2),
  },
  {
    kind: 'line',
    x2: 7,
    y2: -9,
    stroke: 'wood',
    sw: 1.6,
    frames: shown(IDEA.x - 1, IDEA.y + 1, 0.125, 0.2),
  },
  {
    kind: 'path',
    d: 'M-3 0 L-1 2.5 L3.5 -2.5',
    fill: 'none',
    stroke: 'leaf',
    sw: 2,
    frames: shown(IDEA.x + 11, IDEA.y - 3, 0.15, 0.2),
  },
];

// El guion pegado en la pared: tres escenas que se van escribiendo.
const SCRIPT = { x: 100, y: 30 };
const PANEL_T = [0.27, 0.34, 0.41];
const panelX = (i: number) => SCRIPT.x - 17 + i * 17;
const script: ShapeElement[] = [
  {
    kind: 'rect',
    w: 58,
    h: 30,
    r: 2,
    fill: 'cream',
    stroke: 'muted',
    sw: 1.2,
    frames: shown(SCRIPT.x, SCRIPT.y, 0.215, 0.95),
  },
  ...[-1, 1].map((side): ShapeElement => ({
    kind: 'rect',
    w: 9,
    h: 3.5,
    fill: 'sun',
    frames: shown(SCRIPT.x + side * 27, SCRIPT.y - 15, 0.215, 0.95, 0.8).map((f) => ({
      ...f,
      rot: side * 35,
    })),
  })),
  ...PANEL_T.flatMap((at, i): ShapeElement[] => [
    {
      kind: 'rect',
      w: 13,
      h: 10,
      r: 1.5,
      fill: 'none',
      stroke: 'ink',
      sw: 1,
      frames: shown(panelX(i), SCRIPT.y - 3, at, 0.95),
    },
    {
      kind: 'text',
      text: String(i + 1),
      size: 8,
      fill: 'coral',
      frames: shown(panelX(i), SCRIPT.y + 12, at, 0.95),
    },
  ]),
  // Lo que pasa en cada escena: el bol, revolver y el saludo.
  {
    kind: 'path',
    d: 'M-4 0 A4 3 0 0 0 4 0 Z',
    fill: 'sky',
    frames: shown(panelX(0), SCRIPT.y - 2, PANEL_T[0]! + 0.02, 0.95),
  },
  {
    kind: 'path',
    d: 'M-4 1 Q-2 -3 0 1 Q2 5 4 1',
    fill: 'none',
    stroke: 'coral',
    sw: 1.3,
    frames: shown(panelX(1), SCRIPT.y - 3, PANEL_T[1]! + 0.02, 0.95),
  },
  {
    kind: 'path',
    d: 'M0 2.5 C -4 -0.5, -2.5 -4, 0 -1.8 C 2.5 -4, 4 -0.5, 0 2.5 Z',
    fill: 'coral',
    frames: shown(panelX(2), SCRIPT.y - 3, PANEL_T[2]! + 0.02, 0.95),
  },
];

// Editar: una tira de película a la que se le saca la escena del medio.
const EDIT = { x: 78, y: 54 };
const edit: ShapeElement[] = [
  { kind: 'rect', w: 28, h: 10, r: 1.5, fill: 'ink', frames: shown(EDIT.x, EDIT.y, 0.68, 0.75) },
  ...[-1, 1].map((i): ShapeElement => ({
    kind: 'rect',
    w: 7,
    h: 6,
    r: 1,
    fill: 'cream',
    frames: shown(EDIT.x + i * 9, EDIT.y, 0.68, 0.75),
  })),
  {
    kind: 'rect',
    w: 7,
    h: 6,
    r: 1,
    fill: 'sun',
    frames: [
      { t: 0, ...EDIT, o: 0 },
      { t: 0.68, ...EDIT, o: 0 },
      { t: 0.695, ...EDIT, o: 1 },
      { t: 0.71, ...EDIT, o: 1 },
      { t: 0.73, x: EDIT.x + 2, y: EDIT.y - 9, rot: 20, o: 0 },
    ],
  },
];

const scene: Scene = {
  duration: 16000,
  still: 0.58,
  bg: 'sun',
  chapters: [
    // Piensan un tema y eligen la receta.
    { from: 0, to: 0.2 },
    // Escriben el guion con tres escenas.
    { from: 0.22, to: 0.47 },
    // Graban, editan y lo miran juntos.
    { from: 0.52, to: 0.88 },
  ],
  elements: [
    ...ideaBubble,
    ...script,
    // Lo que ve la cámara mientras graba.
    {
      kind: 'poly',
      points: '0,0 64,-46 64,40',
      fill: 'sky',
      frames: shown(77, 77, 0.51, 0.67, 0.2),
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...think },
        { t: 0.06, ...think, head: 4 },
        { t: 0.12, ...think },
        { t: 0.145, ...pointUp },
        { t: 0.18, ...pointUp },
        { t: 0.21, ...stand(148) },
        { t: 0.25, ...writeA },
        ...[0.28, 0.31, 0.35, 0.38, 0.42, 0.45].map((t, i) => ({
          t,
          ...(i % 2 === 0 ? writeB : writeA),
        })),
        { t: 0.47, ...writeA },
        { t: 0.5, ...stirA },
        // Revuelve y saluda a cámara.
        { t: 0.53, ...stirB, la: [-125, -145] },
        { t: 0.56, ...stirA, la: [-140, -170] },
        { t: 0.59, ...stirB, la: [-125, -145] },
        { t: 0.62, ...stirA },
        { t: 0.65, ...stirB },
        { t: 0.68, ...stirA },
        { t: 0.74, ...look },
        { t: 0.79, ...look, torso: -9 },
        { t: 0.83, ...look },
        { t: 0.87, ...look, torso: -9 },
        { t: 0.92, ...stirA },
        { t: 0.97, ...think },
      ],
    },
    // Anotador del adulto.
    {
      kind: 'rect',
      w: 8,
      h: 10,
      r: 1,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: shown(133, 88, 0.235, 0.475),
    },
    // Mesa (adelante del adulto) con el bol.
    { kind: 'rect', w: 48, h: 4, r: 2, fill: 'wood', frames: [{ t: 0, x: 150, y: 101 }] },
    { kind: 'line', x2: 0, y2: 27, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 130, y: 103 }] },
    { kind: 'line', x2: 0, y2: 27, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 170, y: 103 }] },
    { kind: 'path', d: 'M-9 0 A9 6.5 0 0 0 9 0 Z', fill: 'sky', frames: [{ t: 0, x: 154, y: 93 }] },
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: [
        { t: 0, ...kidThink },
        { t: 0.06, ...kidThink, head: 0 },
        { t: 0.12, ...kidThink },
        { t: 0.145, ...kidYes },
        { t: 0.17, ...kidYes, ra: [140, 160] },
        { t: 0.2, ...kid0 },
        { t: 0.25, ...kidPoint(-6) },
        { t: 0.3, ...kidPoint(-6) },
        { t: 0.33, ...kidPoint(0) },
        { t: 0.37, ...kidPoint(0) },
        { t: 0.4, ...kidPoint(6) },
        { t: 0.45, ...kidPoint(6) },
        { t: 0.48, ...kid0 },
        { t: 0.51, ...film },
        { t: 0.68, ...film },
        { t: 0.7, ...walkA(70, k), ...PHONE },
        { t: 0.72, ...walkB(88, k), ...PHONE },
        { t: 0.74, ...stand(100, k), ...PHONE },
        { t: 0.88, ...stand(100, k), ...PHONE },
        { t: 0.905, ...walkB(84, k), ...PHONE },
        { t: 0.93, ...walkA(66, k), ...PHONE },
        { t: 0.955, ...film },
        { t: 0.975, ...kidThink },
      ],
    },
    // El celular (aparece cuando lo saca para grabar).
    {
      kind: 'rect',
      w: 12,
      h: 7,
      r: 1.5,
      fill: 'ink',
      frames: [
        phoneStand(0, 50, 0),
        phoneStand(0.495, 50, 0),
        phoneStand(0.51, 50),
        phoneStand(0.68, 50),
        phoneWalk(0.7, 70),
        phoneWalk(0.72, 88),
        phoneStand(0.74, 100),
        phoneStand(0.88, 100),
        phoneWalk(0.905, 84),
        phoneWalk(0.93, 66),
        phoneStand(0.955, 50),
        phoneStand(0.97, 50, 0),
      ],
    },
    // Grabando: punto rojo que titila.
    {
      kind: 'circle',
      r: 2.2,
      fill: 'coral',
      frames: [
        { t: 0, x: 63, y: 65, o: 0 },
        { t: 0.515, x: 63, y: 65, o: 0 },
        ...[0.52, 0.56, 0.6, 0.64].flatMap((at) => [
          { t: at, x: 63, y: 65, o: 1 },
          { t: at + 0.02, x: 63, y: 65, o: 0.2 },
        ]),
        { t: 0.67, x: 63, y: 65, o: 0 },
      ],
    },
    { kind: 'text', text: 'REC', size: 8, fill: 'coral', frames: shown(74, 68, 0.515, 0.665) },
    ...edit,
    // Mirando el resultado: el video se reproduce y se ríen.
    {
      kind: 'poly',
      points: '-1.8,-2.3 2.6,0 -1.8,2.3',
      fill: 'sun',
      frames: shown(121.8, 77.5, 0.745, 0.875),
    },
    {
      kind: 'text',
      text: '¡ja, ja!',
      size: 10,
      fill: 'coral',
      frames: shown(112, 54, 0.77, 0.875),
    },
  ],
};

export default scene;
