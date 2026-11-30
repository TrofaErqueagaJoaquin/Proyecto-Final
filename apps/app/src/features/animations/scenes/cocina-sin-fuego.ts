import type { Hue, Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { armsUp, stand } from '../poses';

// Cocina sin fuego: eligen la receta entre tres tarjetas (brochetas, sándwich, yogur), leen los
// pasos en la receta de la pared; el chico arma una brocheta de fruta en la mesa (saca cada fruta
// del bol y la pincha en el palito) mientras el adulto acompaña, y después la comparten.
const k = 0.7;
const DURATION = 15200;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
/** El armado y la prueba (pensados para una vuelta de 8 s) empiezan a los 7,2 s. */
const BUILD = 7.2;
const b = (t: number) => s(BUILD + t * 8);

const K = stand(112, k);
const A = stand(58);
const kidHold = { ...K, la: [-34, -125] as [number, number] };
// Señalan las tarjetas (arriba a la derecha) y después la receta en la pared.
const kidPoint: Pose = { ...K, head: 10, ra: [152, 158] };
const kidRead: Pose = { ...K, head: 12, ra: [128, 132] };
const adultPoint: Pose = { ...A, head: 8, ra: [122, 128] };

// El palito: dónde está su centro en cada momento (lo agarra de abajo, 9 px bajo el centro).
// Aparece en la mano del chico cuando empieza a armar.
const STICK = { x: 99, y: 81 };
const stick: Keyframe<Partial<Motion>>[] = [
  { t: 0, ...STICK, o: 0 },
  { t: s(BUILD - 0.4), ...STICK, o: 0 },
  { t: b(0), ...STICK, o: 1 },
  { t: b(0.46), ...STICK },
  { t: b(0.52), x: 98, y: 75 },
  { t: b(0.6), x: 89, y: 77 },
  { t: b(0.68), x: 72, y: 79 },
  { t: b(0.76), x: 68, y: 71 },
  { t: b(0.84), x: 72, y: 79, o: 1 },
  { t: b(0.88), x: 72, y: 79, o: 0 },
  { t: b(0.96), ...STICK, o: 0 },
];

/** Una fruta: espera en el bol, la mano la lleva al palito y después viaja con él. */
const fruit = (fill: Hue, bowl: [number, number], pick: number, offset: number): ShapeElement => {
  const at = { x: bowl[0], y: bowl[1] };
  const on = b(pick + 0.08);
  return {
    kind: 'circle',
    r: 3.6,
    fill,
    frames: [
      { t: 0, ...at, o: 1 },
      { t: b(pick), ...at, o: 1 },
      { t: on, x: STICK.x, y: STICK.y + offset, o: 1 },
      ...stick
        .filter((f) => f.t > on && f.t < b(0.96))
        .map((f) => ({ ...f, y: (f.y ?? 0) + offset })),
      { t: b(0.96), ...at, o: 0 },
    ],
  };
};

// Las tres recetas para elegir: aparecen, se elige la brocheta (crece y lleva una tilde) y las
// otras se van; la elegida vuela a la pared y se convierte en la receta con los pasos.
const RECIPE = { x: 160, y: 50 };
const CHOOSE = 2.4;
const optionFrames = (x: number, chosen: boolean): Keyframe<Partial<Motion>>[] =>
  chosen
    ? [
        { t: 0, x, y: 32, o: 0, s: 1.25 },
        { t: s(0.2), x, y: 32, o: 0, s: 1.25 },
        { t: s(0.5), x, y: 32, o: 1, s: 1.25 },
        { t: s(CHOOSE), x, y: 32, o: 1, s: 1.25 },
        { t: s(CHOOSE + 0.3), x, y: 32, o: 1, s: 1.5 },
        { t: s(3.0), x, y: 32, o: 1, s: 1.5 },
        { t: s(3.5), x: RECIPE.x, y: RECIPE.y, o: 1, s: 1.6 },
        { t: s(3.7), x: RECIPE.x, y: RECIPE.y, o: 0, s: 1.7 },
      ]
    : [
        { t: 0, x, y: 32, o: 0, s: 1.25 },
        { t: s(0.2), x, y: 32, o: 0, s: 1.25 },
        { t: s(0.5), x, y: 32, o: 1, s: 1.25 },
        { t: s(2.8), x, y: 32, o: 1, s: 1.25 },
        { t: s(3.1), x, y: 32, o: 0, s: 1.25 },
      ];
function option(x: number, chosen: boolean, icon: Omit<ShapeElement, 'frames'>[]): ShapeElement[] {
  const frames = optionFrames(x, chosen);
  return [
    { kind: 'rect', w: 18, h: 15, r: 2, fill: 'cream', stroke: 'muted', sw: 1, frames },
    ...icon.map((el) => ({ ...el, frames })),
  ];
}
const dots = (points: [number, number][], r: number) =>
  points
    .map(([x, y]) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join(' ');

/** La receta de la pared: aparece cuando la eligen y queda hasta el final de la vuelta. */
const recipe = (x: number, y: number) => [
  { t: 0, x, y, o: 0 },
  { t: s(3.35), x, y, o: 0 },
  { t: s(3.7), x, y, o: 1 },
  { t: s(14.6), x, y, o: 1 },
  { t: s(14.9), x, y, o: 0 },
];

const scene: Scene = {
  duration: DURATION,
  still: 0.684,
  bg: 'mint',
  // Eligen la receta · leen los pasos · arma la brocheta · la comparten.
  chapters: [
    { from: 0, to: s(3.7) },
    { from: s(3.7), to: s(BUILD) },
    { from: s(BUILD), to: b(0.46) },
    { from: b(0.46), to: b(0.86) },
  ],
  elements: [
    // Las recetas para elegir.
    ...option(124, true, [
      { kind: 'path', d: 'M-5 5 L5 -5', fill: 'none', stroke: 'wood', sw: 1.3 },
      {
        kind: 'path',
        d: dots(
          [
            [-2.5, 2.5],
            [0, 0],
            [2.5, -2.5],
          ],
          1.7,
        ),
        fill: 'coral',
      },
    ]),
    ...option(151, false, [
      { kind: 'path', d: 'M-6 -3.5 H6 V-1.5 H-6 Z M-6 1.5 H6 V3.5 H-6 Z', fill: 'wood' },
      { kind: 'path', d: 'M-6 0 H6', fill: 'none', stroke: 'leaf', sw: 1.4 },
    ]),
    ...option(178, false, [
      { kind: 'path', d: 'M-4.5 -3 H4.5 L3.5 4.5 H-3.5 Z', fill: 'white', stroke: 'sky', sw: 1 },
      {
        kind: 'path',
        d: dots(
          [
            [-1.5, -4.5],
            [1.8, -4.3],
          ],
          1.2,
        ),
        fill: 'coral',
      },
    ]),
    {
      kind: 'path',
      d: 'M-3 0 L-1 2.5 L3.5 -2.5',
      fill: 'none',
      stroke: 'leaf',
      sw: 1.8,
      frames: [
        { t: 0, x: 138, y: 20, o: 0 },
        { t: s(CHOOSE), x: 138, y: 20, o: 0, s: 0.6 },
        { t: s(CHOOSE + 0.3), x: 138, y: 20, o: 1, s: 1.3 },
        { t: s(3.0), x: 138, y: 20, o: 1, s: 1.3 },
        { t: s(3.2), x: 138, y: 20, o: 0, s: 1.3 },
      ],
    },
    // La receta dibujada, pegada en la pared.
    {
      kind: 'rect',
      w: 24,
      h: 30,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: recipe(RECIPE.x, RECIPE.y),
    },
    // Marca del paso que van leyendo.
    {
      kind: 'rect',
      w: 14,
      h: 4,
      r: 1.5,
      fill: 'sun',
      frames: [
        { t: 0, x: 157, y: 41, o: 0 },
        { t: s(3.9), x: 157, y: 41, o: 0 },
        { t: s(4.2), x: 157, y: 41, o: 0.8 },
        { t: s(4.8), x: 157, y: 41, o: 0.8 },
        { t: s(5.1), x: 157, y: 47, o: 0.8 },
        { t: s(5.6), x: 157, y: 47, o: 0.8 },
        { t: s(5.9), x: 157, y: 53, o: 0.8 },
        { t: s(6.4), x: 157, y: 53, o: 0.8 },
        { t: s(6.7), x: 157, y: 59, o: 0.8 },
        { t: s(7.0), x: 157, y: 59, o: 0.8 },
        { t: s(7.2), x: 157, y: 59, o: 0 },
      ],
    },
    {
      kind: 'path',
      d: 'M-8 -9 H2 M-8 -3 H2 M-8 3 H2 M-8 9 H2 M6 -11 V11',
      fill: 'none',
      stroke: 'muted',
      sw: 1.2,
      frames: recipe(RECIPE.x, RECIPE.y),
    },
    { kind: 'circle', r: 1.8, fill: 'leaf', frames: recipe(166, 44) },
    { kind: 'circle', r: 1.8, fill: 'sun', frames: recipe(166, 49) },
    { kind: 'circle', r: 1.8, fill: 'coral', frames: recipe(166, 54) },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...A },
        { t: s(0.8), ...adultPoint },
        { t: s(1.8), ...adultPoint, ra: [118, 124] },
        { t: s(2.3), ...A, head: 6 },
        { t: s(4.0), ...A, head: 8 },
        { t: s(5.5), ...A, head: 4 },
        { t: s(7.0), ...A },
        { t: b(0.26), ...A, head: 8 },
        { t: b(0.44), ...A },
        { t: b(0.6), ...A, torso: 12, ra: [57, 54] },
        { t: b(0.68), ...A, ra: [10, 64] },
        { t: b(0.76), ...A, ra: [-12, 100] },
        { t: b(0.84), ...A, ra: [10, 64] },
        { t: b(0.92), ...A },
      ],
    },
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: [
        { t: 0, ...K },
        { t: s(1.3), ...kidPoint },
        { t: s(2.9), ...kidPoint, ra: [148, 155] },
        { t: s(3.4), ...K, head: 10 },
        { t: s(3.9), ...kidRead },
        { t: s(5.5), ...kidRead, ra: [133, 136] },
        { t: s(6.8), ...kidRead },
        { t: b(0), ...kidHold },
        { t: b(0.06), ...kidHold, ra: [20, 134] },
        { t: b(0.14), ...kidHold, ra: [-61, -165] },
        { t: b(0.22), ...kidHold, ra: [43, 126] },
        { t: b(0.3), ...kidHold, ra: [-96, -172] },
        { t: b(0.38), ...kidHold, ra: [66, 97] },
        { t: b(0.46), ...kidHold, ra: [-144, -147] },
        { t: b(0.52), ...K, la: [-64, -145] },
        { t: b(0.6), ...K, torso: -15, la: [-76, -118] },
        { t: b(0.68), ...K },
        { t: b(0.76), ...armsUp(112, k) },
        { t: b(0.84), ...K },
        { t: b(0.92), ...K },
      ],
    },
    // La mesa (adelante: el chico queda detrás).
    { kind: 'rect', w: 84, h: 5, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 108, y: 100.5 }] },
    { kind: 'rect', w: 3.5, h: 27, fill: 'wood', frames: [{ t: 0, x: 72, y: 116.5 }] },
    { kind: 'rect', w: 3.5, h: 27, fill: 'wood', frames: [{ t: 0, x: 144, y: 116.5 }] },
    // Bol.
    {
      kind: 'path',
      d: 'M-10 -3 Q -10 5, 0 5 Q 10 5, 10 -3 Z',
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: [{ t: 0, x: 126, y: 93 }],
    },
    // Palito de la brocheta y las frutas.
    { kind: 'path', d: 'M0 -16 L0 11', fill: 'none', stroke: 'wood', sw: 1.8, frames: stick },
    fruit('coral', [122, 89], 0.06, 2),
    fruit('sun', [126, 88], 0.22, -4),
    fruit('leaf', [130, 89], 0.38, -10),
  ],
};

export default scene;
