import type { Keyframe, Limb, Pose, Scene, ShapeElement } from '../engine';

// Camino de almohadones: el bebé gatea sobre la manta, trepando y bajando tres almohadones, hasta
// la pelota; el adulto, de rodillas del otro lado, lo espera con los brazos abiertos.
const baby = 0.55;
const FLOOR_Y = 120.5;
const TOP_Y = 110.5;

// Gateando hacia la derecha: rodillas y manos apoyadas (A y B alternan brazos y piernas).
const legsA = { ll: [-5, -90] as Limb, rl: [5, -85] as Limb };
const legsB = { ll: [5, -85] as Limb, rl: [-5, -90] as Limb };
const flat = (x: number, y: number, alt: boolean): Pose => ({
  x,
  y,
  torso: 72,
  head: -40,
  la: alt ? [-25, 5] : [24, 10],
  ra: alt ? [24, 10] : [-25, 5],
  ...(alt ? legsB : legsA),
});
// Trepando: las manos ya arriba del almohadón, las rodillas todavía en el piso.
const climb = (x: number): Pose => ({
  x,
  y: FLOOR_Y,
  torso: 55,
  head: -25,
  la: [80, 7],
  ra: [72, -32],
  ...legsB,
});
// Bajando: las rodillas arriba del almohadón, las manos ya en el piso.
const down = (x: number): Pose => ({
  x,
  y: TOP_Y,
  torso: 110,
  head: -55,
  la: [36, 0],
  ra: [23, -29],
  ...legsA,
});
/** La misma pose mirando a la izquierda (las piernas giran por arriba, no atraviesan el piso). */
const mirror = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1] - 360],
  rl: [-p.rl[0], -p.rl[1] - 360],
});

// Sentado sobre los talones junto a la pelota, festejando.
const sit: Pose = {
  x: 136,
  y: 124.5,
  torso: -2,
  la: [20, 60],
  ra: [35, 75],
  ll: [55, -90],
  rl: [60, -88],
};
const cheer: Pose = { ...sit, la: [200, 185], ra: [160, 175], head: 8 };

const CUSHIONS = [48, 86, 124];

// Ida (hacia la pelota) y vuelta (hacia la largada), sobre los tres almohadones.
const forward: Pose[] = [
  flat(18, FLOOR_Y, false),
  ...CUSHIONS.flatMap((cx, i) => [climb(cx - 22), flat(cx - 9, TOP_Y, i % 2 === 0), down(cx + 4)]),
  flat(134, FLOOR_Y, true),
];
const back: Pose[] = [...CUSHIONS]
  .reverse()
  .flatMap((cx, i) => [
    mirror(flat(cx + 9, TOP_Y, i % 2 === 0)),
    mirror(down(cx - 4)),
    ...(cx > 48 ? [mirror(climb(cx - 16))] : []),
  ]);

const frames: Keyframe<Pose>[] = [
  ...forward.map((p, i) => ({ t: i * 0.045, ...p })),
  { t: 0.55, ...sit },
  { t: 0.59, ...cheer },
  { t: 0.62, ...cheer, la: [215, 195], ra: [145, 165], head: -6 },
  { t: 0.65, ...cheer },
  ...back.map((p, i) => ({ t: 0.69 + i * 0.03, ...p })),
  { t: 0.95, ...mirror(flat(30, FLOOR_Y, false)) },
];

// Adulto de rodillas mirando a la izquierda: brazos abiertos o aplaudiendo.
const kneel: Pose = {
  x: 178,
  y: FLOOR_Y,
  torso: -12,
  la: [-115, -145],
  ra: [140, 165],
  ll: [-55, 90],
  rl: [-50, 92],
};
const clapA: Pose = { ...kneel, torso: -8, la: [-70, -150], ra: [-40, 240] };
const clapB: Pose = { ...kneel, torso: -8, la: [-90, -175], ra: [-60, 220] };

const cushions: ShapeElement[] = CUSHIONS.map((x, i) => ({
  kind: 'rect',
  w: 20,
  h: 10,
  r: 4,
  fill: i === 1 ? 'violet' : 'sky',
  stroke: 'white',
  sw: 1,
  frames: [{ t: 0, x, y: 125 }],
}));

const scene: Scene = {
  duration: 9000,
  still: 0.25,
  bg: 'mint',
  elements: [
    // La manta.
    { kind: 'rect', w: 160, h: 3, r: 1.5, fill: 'sun', frames: [{ t: 0, x: 92, y: 129.5 }] },
    ...cushions,
    // La pelota (se mueve un poco cuando llega el bebé).
    {
      kind: 'path',
      d: 'M-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M-5 0 Q0 -3 5 0',
      fill: 'coral',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, x: 158, y: 124.5, rot: 0 },
        { t: 0.5, x: 158, y: 124.5, rot: 0 },
        { t: 0.56, x: 160, y: 124.5, rot: 25 },
        { t: 0.66, x: 158, y: 124.5, rot: 0 },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...kneel },
        { t: 0.25, ...kneel, la: [-110, -135], head: -6 },
        { t: 0.5, ...kneel },
        { t: 0.55, ...clapA },
        { t: 0.58, ...clapB },
        { t: 0.61, ...clapA },
        { t: 0.64, ...clapB },
        { t: 0.7, ...kneel },
      ],
    },
    { kind: 'figure', color: 'mint', scale: baby, frames },
  ],
};

export default scene;
