import type { Pose, Scene } from '../engine';
import { stand, walkA, walkB } from '../poses';

// Estación de piso: desde la mesada, el adulto elige un rincón que ve bien; deja ahí, en la
// manta, un par de juguetes al alcance del bebé, y sigue cocinando mientras el bebé juega en el
// piso (sin video).
const baby = 0.55;
// Boca abajo, apoyado en los antebrazos y con la cabeza levantada (mira a la izquierda, hacia
// la mesada).
const B: Pose = {
  x: 132,
  y: 125.5,
  torso: -75,
  la: [-15, -90],
  ra: [-15, -90],
  ll: [88, 95],
  rl: [92, 98],
  head: 30,
};
const kickA: Pose = { ...B, ll: [80, 150] };
const kickB: Pose = { ...B, rl: [84, 150] };
const A = stand(36);
const stirA: Pose = { ...A, la: [-3, 43], ra: [19, 61] };
const stirB: Pose = { ...A, la: [-3, 43], ra: [-1, 60] };
// Señala el rincón de la manta y lo mira.
const point: Pose = { ...A, la: [-3, 43], ra: [70, 62], head: 8 };
// Agarra los juguetes de la mesada, los lleva y los deja en la manta.
const grab: Pose = { ...A, la: [-30, -10], ra: [-20, -5] };
const carry: Pick<Pose, 'la' | 'ra'> = { la: [40, 95], ra: [50, 100] };
const back: Pick<Pose, 'torso'> = { torso: -3 };
const lower: Pose = {
  x: 67,
  y: 106.5,
  torso: 25,
  la: [20, 45],
  ra: [29, 56],
  ll: [-30, -60],
  rl: [60, -20],
  head: -5,
};
const kneel: Pose = {
  x: 68,
  y: 114.5,
  torso: 50,
  la: [0, -5],
  ra: [8, 12],
  ll: [-5, -90],
  rl: [90, 0],
  head: -10,
};

// Lugares de los juguetes: en la mesada, en las manos (según la pose) y en la manta.
const BALL_COUNTER = { x: 22, y: 88.5 };
const RATTLE_COUNTER = { x: 31, y: 89.8, rot: -90 };
const BALL_FLOOR = { x: 90, y: 125.5 };
const RATTLE_FLOOR = { x: 99, y: 124.5, rot: -90 };

const scene: Scene = {
  duration: 15000,
  still: 0.8,
  bg: 'mint',
  chapters: [
    { from: 0.02, to: 0.28 },
    { from: 0.3, to: 0.64 },
    { from: 0.64, to: 0.96 },
  ],
  elements: [
    // La manta.
    { kind: 'rect', w: 94, h: 4, r: 2, fill: 'sun', frames: [{ t: 0, x: 127, y: 128.5 }] },
    // El rincón elegido: un aro que late sobre la manta.
    {
      kind: 'ellipse',
      rx: 52,
      ry: 11,
      fill: 'none',
      stroke: 'coral',
      sw: 1.6,
      frames: [
        { t: 0, x: 127, y: 121, o: 0 },
        { t: 0.13, x: 127, y: 121, o: 0, s: 0.9 },
        { t: 0.16, x: 127, y: 121, o: 1, s: 1 },
        { t: 0.19, x: 127, y: 121, o: 1, s: 1.05 },
        { t: 0.22, x: 127, y: 121, o: 1, s: 1 },
        { t: 0.25, x: 127, y: 121, o: 0, s: 1 },
      ],
    },
    {
      kind: 'figure',
      color: 'violet',
      scale: baby,
      frames: [
        { t: 0, ...B },
        { t: 0.06, ...kickA },
        { t: 0.12, ...kickB },
        { t: 0.18, ...B },
        { t: 0.24, ...kickA },
        { t: 0.3, ...B },
        { t: 0.38, ...kickB },
        // Mira cómo le dejan los juguetes.
        { t: 0.46, ...B, head: 42 },
        { t: 0.54, ...B, head: 42 },
        { t: 0.6, ...kickA },
        { t: 0.66, ...B },
        // Levanta el sonajero y lo sacude.
        { t: 0.7, ...B, ra: [-42, -106] },
        { t: 0.74, ...B, ra: [-106, -175] },
        { t: 0.78, ...kickA, ra: [-116, -195] },
        { t: 0.82, ...kickB, ra: [-102, -159] },
        { t: 0.86, ...B, ra: [-116, -195] },
        { t: 0.9, ...B, ra: [-42, -106] },
        { t: 0.93, ...kickA },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        // 1. Desde la mesada, mira y señala el rincón.
        { t: 0, ...stirA },
        { t: 0.04, ...stirB },
        { t: 0.08, ...stirA },
        { t: 0.12, ...point },
        { t: 0.22, ...point },
        { t: 0.26, ...stirA },
        { t: 0.28, ...stirB },
        // 2. Agarra los juguetes, los lleva a la manta y vuelve.
        { t: 0.31, ...stirA },
        { t: 0.33, ...grab },
        { t: 0.35, ...A, ...carry },
        { t: 0.37, ...walkA(44), ...carry },
        { t: 0.39, ...walkB(52), ...carry },
        { t: 0.41, ...walkA(60), ...carry },
        { t: 0.43, ...stand(66), ...carry },
        { t: 0.45, ...lower },
        { t: 0.47, ...kneel },
        { t: 0.5, ...kneel, la: [-5, -15], ra: [5, 0], head: -20 },
        { t: 0.515, ...lower, la: [10, 20], ra: [15, 25] },
        { t: 0.535, ...stand(66) },
        { t: 0.55, ...walkB(58), ...back },
        { t: 0.57, ...walkA(50), ...back },
        { t: 0.59, ...walkB(42), ...back },
        { t: 0.61, ...A },
        { t: 0.63, ...stirA },
        // 3. Sigue cocinando mientras el bebé juega en el piso, y lo saluda.
        { t: 0.66, ...stirB },
        { t: 0.7, ...stirA },
        { t: 0.74, ...stirB },
        { t: 0.77, ...stirA },
        { t: 0.8, ...stirA, ra: [140, 170] },
        { t: 0.83, ...stirA, ra: [128, 150] },
        { t: 0.86, ...stirA, ra: [140, 170] },
        { t: 0.89, ...stirA },
        { t: 0.92, ...stirB },
        { t: 0.96, ...stirA },
      ],
    },
    // La mesada (tapa las piernas del adulto) y el bol.
    {
      kind: 'rect',
      w: 48,
      h: 37,
      r: 1.5,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 38, y: 113.5 }],
    },
    {
      kind: 'path',
      d: 'M0 -11 V13 M-4 0 V3 M4 0 V3',
      fill: 'none',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 38, y: 114 }],
    },
    { kind: 'rect', w: 54, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 38, y: 95 }] },
    {
      kind: 'path',
      d: 'M-8 -3 Q -8 5, 0 5 Q 8 5, 8 -3 Z',
      fill: 'sky',
      frames: [{ t: 0, x: 50, y: 88 }],
    },
    // La pelota: de la mesada a la manta, en la mano izquierda del adulto.
    {
      kind: 'circle',
      r: 4.5,
      fill: 'leaf',
      frames: [
        { t: 0, ...BALL_COUNTER, o: 0 },
        { t: 0.02, ...BALL_COUNTER },
        { t: 0.33, ...BALL_COUNTER },
        { t: 0.35, x: 57.9, y: 74 },
        { t: 0.37, x: 67.5, y: 74.6 },
        { t: 0.39, x: 75.5, y: 74.6 },
        { t: 0.41, x: 83.5, y: 74.6 },
        { t: 0.43, x: 87.9, y: 74 },
        { t: 0.45, x: 93.7, y: 97.6 },
        { t: 0.47, ...BALL_FLOOR },
        { t: 0.965, ...BALL_FLOOR },
        { t: 0.99, ...BALL_FLOOR, o: 0 },
        { t: 0.995, ...BALL_COUNTER, o: 0 },
      ],
    },
    // El sonajero: de la mesada a la manta; después el bebé lo sacude.
    {
      kind: 'path',
      d: 'M0 6 L0 0 M-3.2 -3 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0',
      fill: 'sky',
      stroke: 'sky',
      sw: 1.6,
      frames: [
        { t: 0, ...RATTLE_COUNTER, o: 0 },
        { t: 0.02, ...RATTLE_COUNTER },
        { t: 0.33, ...RATTLE_COUNTER },
        { t: 0.35, x: 59.5, y: 71.2, rot: 0 },
        { t: 0.37, x: 69.1, y: 71.9, rot: 0 },
        { t: 0.39, x: 77.1, y: 71.9, rot: 0 },
        { t: 0.41, x: 85.1, y: 71.9, rot: 0 },
        { t: 0.43, x: 89.5, y: 71.2, rot: 0 },
        { t: 0.45, x: 97.2, y: 96, rot: -45 },
        { t: 0.47, ...RATTLE_FLOOR },
        { t: 0.7, ...RATTLE_FLOOR },
        { t: 0.74, x: 108, y: 107, rot: 0 },
        { t: 0.78, x: 112.7, y: 106.3, rot: 20 },
        { t: 0.82, x: 104.3, y: 108.3, rot: -20 },
        { t: 0.86, x: 112.7, y: 106.3, rot: 20 },
        { t: 0.9, ...RATTLE_FLOOR },
        { t: 0.965, ...RATTLE_FLOOR },
        { t: 0.99, ...RATTLE_FLOOR, o: 0 },
        { t: 0.995, ...RATTLE_COUNTER, o: 0 },
      ],
    },
    // La mirada del adulto hasta el rincón (línea punteada).
    {
      kind: 'path',
      d: 'M0 0L5.6 4.3M10.3 8L15.9 12.3M20.7 16L26.2 20.3M31 24L36.6 28.3M41.3 32L46.9 36.3M51.7 40L57.2 44.4',
      fill: 'none',
      stroke: 'coral',
      sw: 1.6,
      frames: [
        { t: 0, x: 47, y: 62, o: 0 },
        { t: 0.11, x: 47, y: 62, o: 0 },
        { t: 0.14, x: 47, y: 62, o: 1 },
        { t: 0.22, x: 47, y: 62, o: 1 },
        { t: 0.25, x: 47, y: 62, o: 0 },
      ],
    },
    // Antes que un video: una pantalla tachada que se va.
    {
      kind: 'rect',
      w: 22,
      h: 15,
      r: 2.5,
      fill: 'night',
      stroke: 'muted',
      sw: 1.2,
      frames: [
        { t: 0, x: 92, y: 40, o: 0 },
        { t: 0.645, x: 92, y: 40, o: 0, s: 0.7 },
        { t: 0.67, x: 92, y: 40, o: 1, s: 1 },
        { t: 0.73, x: 92, y: 40, o: 1, s: 1 },
        { t: 0.76, x: 92, y: 40, o: 0, s: 0.8 },
      ],
    },
    {
      kind: 'poly',
      points: '-3,-4.5 5,0 -3,4.5',
      fill: 'white',
      frames: [
        { t: 0, x: 92, y: 40, o: 0 },
        { t: 0.645, x: 92, y: 40, o: 0, s: 0.7 },
        { t: 0.67, x: 92, y: 40, o: 1, s: 1 },
        { t: 0.73, x: 92, y: 40, o: 1, s: 1 },
        { t: 0.76, x: 92, y: 40, o: 0, s: 0.8 },
      ],
    },
    {
      kind: 'line',
      x2: 30,
      y2: -22,
      stroke: 'coral',
      sw: 2.6,
      frames: [
        { t: 0, x: 77, y: 51, o: 0 },
        { t: 0.685, x: 77, y: 51, o: 0 },
        { t: 0.7, x: 77, y: 51, o: 1 },
        { t: 0.73, x: 77, y: 51, o: 1 },
        { t: 0.76, x: 77, y: 51, o: 0 },
      ],
    },
  ],
};

export default scene;
