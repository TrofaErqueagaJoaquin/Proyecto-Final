import {
  poseAt,
  skeleton,
  type Keyframe,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';

// Naipes y memotest: en el piso, cada uno da vuelta dos cartas; el adulto no acierta y el chico
// encuentra el par. Después juegan a la escoba (el chico junta 15 y se lleva todo) y, al final,
// el adulto aplaude al que ganó y charlan cómo se sintieron.
const k = 0.7;
const CARD_Y = 138;

// El adulto, sentado sobre los talones (rodillas en el piso, mirando a la derecha) e inclinado
// hacia las cartas, con las manos listas adelante.
const adultUp: Pose = {
  x: 46,
  y: 121.3,
  torso: 22,
  head: -10,
  la: [15, 35],
  ra: [25, 50],
  ll: [61, -90],
  rl: [58, -89],
};
// Para estirarse hasta una carta despega la cola de los talones (las rodillas quedan en su lugar).
const adultReach: Pose = { ...adultUp, x: 50.7, y: 116, ll: [35.7, -90], rl: [33, -89] };
// El chico, de rodillas mirando a la izquierda.
const kidUp: Pose = {
  x: 146,
  y: 118.8,
  torso: -5,
  la: [-25, -60],
  ra: [-35, -75],
  ll: [-2, 90],
  rl: [2, 88],
};
// Con las cartas de la escoba en abanico en la mano izquierda.
const adultHold: Pose = { ...adultUp, torso: 12, head: 0, la: [55, 150] };
const kidHold: Pose = { ...kidUp, la: [-55, -150] };

/** Inclinado hacia una carta, con el brazo derecho estirado hasta ella. */
function reach(base: Pose, scale: number, cardX: number, lean: number): Pose {
  const bent = { ...base, torso: lean, head: -lean / 3 };
  const [nx, ny] = skeleton(bent, scale).neck;
  const angle = (Math.atan2(cardX - nx, CARD_Y - 7 - ny) * 180) / Math.PI;
  return { ...bent, ra: [angle - 8, angle + 8] };
}
const cheer: Pose = { ...kidUp, torso: 0, la: [-150, -175], ra: [150, 175] };
const clap = (open: boolean): Pose => ({
  ...adultUp,
  torso: 10,
  head: 0,
  la: open ? [40, 120] : [40, 135],
  ra: open ? [60, 160] : [55, 140],
});
// Charlando: una mano abierta, como explicando.
const adultTalk: Pose = { ...adultUp, torso: 10, head: 0, ra: [60, 130] };
const kidTalk: Pose = { ...kidUp, torso: -2, ra: [-60, -130] };

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...adultUp },
  { t: 0.035, ...reach(adultReach, 1, 70, 60) },
  { t: 0.065, ...reach(adultReach, 1, 70, 60) },
  { t: 0.09, ...reach(adultReach, 1, 82, 58) },
  { t: 0.12, ...reach(adultReach, 1, 82, 58) },
  { t: 0.15, ...adultUp, head: 4 },
  { t: 0.18, ...adultUp, head: -20 },
  { t: 0.37, ...adultUp },
  { t: 0.4, ...adultHold },
  { t: 0.56, ...adultHold },
  { t: 0.59, ...reach(adultReach, 1, 92, 55), la: [55, 150] },
  { t: 0.62, ...reach(adultReach, 1, 92, 55), la: [55, 150] },
  { t: 0.65, ...adultHold },
  { t: 0.68, ...adultUp },
  // Aplaude al que ganó y después charlan.
  { t: 0.7, ...clap(true) },
  { t: 0.72, ...clap(false) },
  { t: 0.74, ...clap(true) },
  { t: 0.76, ...clap(false) },
  { t: 0.78, ...clap(true) },
  { t: 0.81, ...adultTalk },
  { t: 0.84, ...adultTalk, ra: [55, 110] },
  { t: 0.87, ...adultTalk },
  { t: 0.9, ...adultUp, head: 4 },
  { t: 0.97, ...adultUp },
];
const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...kidUp },
  { t: 0.19, ...kidUp },
  { t: 0.215, ...reach(kidUp, k, 130, -65) },
  { t: 0.245, ...reach(kidUp, k, 130, -65) },
  { t: 0.27, ...reach(kidUp, k, 118, -65) },
  { t: 0.3, ...reach(kidUp, k, 118, -65) },
  { t: 0.33, ...cheer },
  { t: 0.35, ...cheer, y: kidUp.y - 3 },
  { t: 0.365, ...cheer },
  { t: 0.39, ...kidUp },
  { t: 0.41, ...kidHold },
  // Tira un 5 y se lleva el 7 y el 3: ¡escoba!
  { t: 0.43, ...reach(kidUp, k, 120, -60), la: [-55, -150] },
  { t: 0.455, ...reach(kidUp, k, 120, -60), la: [-55, -150] },
  { t: 0.475, ...reach(kidUp, k, 108, -66), la: [-55, -150] },
  { t: 0.495, ...reach(kidUp, k, 108, -66), la: [-55, -150] },
  { t: 0.52, ...kidHold },
  { t: 0.54, ...kidHold, la: [-150, -175] },
  { t: 0.56, ...kidHold },
  { t: 0.65, ...kidHold },
  { t: 0.68, ...kidUp },
  { t: 0.7, ...cheer },
  { t: 0.72, ...cheer, y: kidUp.y - 3 },
  { t: 0.74, ...cheer },
  { t: 0.76, ...cheer, y: kidUp.y - 3 },
  { t: 0.79, ...kidUp },
  { t: 0.84, ...kidUp, head: -6 },
  { t: 0.87, ...kidTalk },
  { t: 0.9, ...kidTalk, ra: [-55, -110] },
  { t: 0.93, ...kidTalk },
  { t: 0.96, ...kidUp },
];

/** Dónde está la mano (`handL` o `handR`) de una figura en cada momento. */
const handAt = (
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  times: number[],
): Keyframe<Partial<Motion>>[] =>
  times.map((t) => {
    const [x, y] = skeleton(poseAt(frames, t), scale)[hand];
    return { t, x, y };
  });

/**
 * Visible solo entre `on` y `off` (con fundido corto). Aparece donde arranca `path` (o en `at`)
 * y se desvanece donde termina.
 */
const shown = (
  at: Partial<Motion>,
  on: number,
  off: number,
  path: Keyframe<Partial<Motion>>[] = [],
): Keyframe<Partial<Motion>>[] => {
  const place = (f?: Keyframe<Partial<Motion>>): Partial<Motion> =>
    f ? Object.fromEntries(Object.entries(f).filter(([key]) => key !== 't' && key !== 'o')) : at;
  const start = place(path[0]);
  const end = place(path[path.length - 1]);
  return [
    { t: 0, ...start, o: 0 },
    { t: on, ...start, o: 0 },
    { t: on + 0.015, ...start, o: 1 },
    ...path,
    { t: off, ...end, o: 1 },
    { t: off + 0.015, ...end, o: 0 },
  ];
};

type Symbol = 'star' | 'dot' | 'heart';
const SYMBOL: Record<Symbol, Omit<ShapeElement, 'frames'>> = {
  star: {
    kind: 'poly',
    points: '0,-4.5 1.3,-1.4 4.3,-1.4 1.9,0.6 2.8,3.8 0,1.9 -2.8,3.8 -1.9,0.6 -4.3,-1.4 -1.3,-1.4',
    fill: 'sun',
  },
  dot: { kind: 'circle', r: 3, fill: 'sky' },
  heart: {
    kind: 'path',
    d: 'M0 3.5 C -6 -1, -3 -5, 0 -2 C 3 -5, 6 -1, 0 3.5 Z',
    fill: 'coral',
  },
};
const BACK: Omit<ShapeElement, 'frames'> = {
  kind: 'rect',
  w: 10,
  h: 13,
  r: 2,
  fill: 'violet',
  stroke: 'white',
  sw: 1.2,
};
const FACE: Omit<ShapeElement, 'frames'> = {
  kind: 'rect',
  w: 10,
  h: 13,
  r: 2,
  fill: 'cream',
  stroke: 'muted',
  sw: 1.2,
};

// Las cartas del memotest se juntan antes de la escoba y vuelven a aparecer al final.
const MEMO_OUT = 0.375;
const MEMO_IN = 0.975;
/** Una carta del memotest: se da vuelta en `up` y se vuelve a tapar en `down`. */
function card(x: number, symbol: Symbol, up?: number, down?: number): ShapeElement[] {
  const face = (visible: boolean): Keyframe<Partial<Motion>>[] => {
    const at = { x, y: CARD_Y };
    const shownFace = (t: number) =>
      up !== undefined && t >= up + 0.015 && (down === undefined || t < down + 0.015);
    const o = (t: number) => (shownFace(t) === visible ? 1 : 0);
    const flips = [up, down].filter((f): f is number => f !== undefined);
    return [
      { t: 0, ...at, o: o(0) },
      ...flips.flatMap((f) => [
        { t: f, ...at, o: o(f) },
        { t: f + 0.015, ...at, o: o(f + 0.015) },
      ]),
      { t: MEMO_OUT, ...at, o: o(MEMO_OUT) },
      { t: MEMO_OUT + 0.015, ...at, o: 0 },
      { t: MEMO_IN, ...at, o: 0 },
      { t: MEMO_IN + 0.015, ...at, o: o(0) },
    ];
  };
  return [
    { ...BACK, frames: face(false) },
    { ...FACE, frames: face(true) },
    { ...SYMBOL[symbol], frames: face(true) },
  ];
}

/** Una carta de la escoba boca arriba, con su número. */
const playing = (n: string, frames: Keyframe<Partial<Motion>>[]): ShapeElement[] => [
  { ...FACE, frames },
  {
    kind: 'text',
    text: n,
    size: 9,
    fill: 'coral',
    frames: frames.map((f) => ({ ...f, y: (f.y ?? 0) + 3.5 })),
  },
];

// Abanico de cartas en la mano izquierda de cada uno durante la escoba.
function fan(frames: Keyframe<Pose>[], scale: number, side: 1 | -1): ShapeElement[] {
  const times = [0.39, 0.41, 0.43, 0.455, 0.475, 0.495, 0.52, 0.54, 0.56, 0.59, 0.62, 0.65];
  const hand = handAt(frames, scale, 'handL', times);
  return [-1, 0, 1].map((i) => ({
    kind: 'rect',
    w: 6,
    h: 9,
    r: 1.2,
    fill: 'violet',
    stroke: 'white',
    sw: 0.8,
    frames: shown(
      { ...hand[0]!, rot: i * 18 },
      0.395,
      0.655,
      hand.map((h) => ({
        ...h,
        x: (h.x ?? 0) + i * 2.5 * side,
        y: (h.y ?? 0) - 4,
        rot: i * 18,
        o: 1,
      })),
    ),
  }));
}

// La escoba: el 7 y el 3 en la mesa; el chico tira un 5 y se lleva las tres al costado.
const PILE = { x: 164, y: 141 };
const swept = (x: number): Keyframe<Partial<Motion>>[] => [
  { t: 0.495, x, y: CARD_Y, o: 1 },
  { t: 0.52, x: 140, y: 132, o: 1 },
  { t: 0.54, ...PILE, o: 1 },
];
const kidCard = handAt(kidFrames, k, 'handR', [0.41, 0.42, 0.43]);
const adultCard = handAt(adultFrames, 1, 'handR', [0.565, 0.58, 0.59]);
const escoba: ShapeElement[] = [
  ...playing('7', shown({ x: 96, y: CARD_Y }, 0.385, 0.655, swept(96))),
  ...playing('3', shown({ x: 108, y: CARD_Y }, 0.385, 0.655, swept(108))),
  ...playing(
    '5',
    shown({ ...kidCard[0]! }, 0.41, 0.655, [
      ...kidCard.map((c) => ({ ...c, o: 1 })),
      { t: 0.455, x: 120, y: CARD_Y, o: 1 },
      ...swept(120),
    ]),
  ),
  ...playing(
    '4',
    shown({ ...adultCard[0]! }, 0.565, 0.655, [
      ...adultCard.map((c) => ({ ...c, o: 1 })),
      { t: 0.62, x: 92, y: CARD_Y, o: 1 },
    ]),
  ),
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
// La charla: el adulto cuenta que perder da un poco de bronca (cara triste que se pone contenta)
// y el chico le contesta con un corazón.
const TALK_A = { x: 58, y: 62 };
const TALK_K = { x: 140, y: 68 };
const talk: ShapeElement[] = [
  {
    kind: 'path',
    d: bubble(24, 'left'),
    fill: 'cream',
    stroke: 'muted',
    sw: 1.4,
    frames: shown(TALK_A, 0.8, 0.96),
  },
  { kind: 'circle', r: 5.5, fill: 'sun', frames: shown(TALK_A, 0.8, 0.96) },
  {
    kind: 'path',
    d: 'M-2.2 -1.6 h0.1 M2.2 -1.6 h0.1 M-2.5 2.8 Q0 0.6 2.5 2.8',
    fill: 'none',
    stroke: 'ink',
    sw: 1.2,
    frames: shown(TALK_A, 0.8, 0.875),
  },
  {
    kind: 'path',
    d: 'M-2.2 -1.6 h0.1 M2.2 -1.6 h0.1 M-2.5 1.2 Q0 3.6 2.5 1.2',
    fill: 'none',
    stroke: 'ink',
    sw: 1.2,
    frames: shown(TALK_A, 0.875, 0.96),
  },
  {
    kind: 'path',
    d: bubble(22, 'right'),
    fill: 'cream',
    stroke: 'muted',
    sw: 1.4,
    frames: shown(TALK_K, 0.85, 0.96),
  },
  { ...SYMBOL.heart, frames: shown({ ...TALK_K, y: TALK_K.y - 0.5, s: 1.2 }, 0.85, 0.96) },
];

const scene: Scene = {
  duration: 14000,
  still: 0.33,
  bg: 'sun',
  chapters: [
    // Memotest: cada uno da vuelta dos cartas; el chico encuentra el par.
    { from: 0, to: 0.37 },
    // Escoba: el chico tira un 5 y se lleva todo.
    { from: 0.395, to: 0.655 },
    // El adulto aplaude al que ganó y charlan cómo se sintieron.
    { from: 0.685, to: 0.965 },
  ],
  elements: [
    ...card(70, 'dot', 0.05, 0.18),
    ...card(82, 'star', 0.105, 0.18),
    ...card(94, 'heart'),
    ...card(106, 'dot'),
    ...card(118, 'heart', 0.28),
    ...card(130, 'heart', 0.23),
    {
      kind: 'text',
      text: '¡Par!',
      size: 11,
      fill: 'coral',
      frames: [
        { t: 0, x: 124, y: 72, o: 0 },
        { t: 0.305, x: 124, y: 72, o: 0 },
        { t: 0.325, x: 124, y: 68, o: 1 },
        { t: 0.37, x: 124, y: 68, o: 1 },
        { t: 0.385, x: 124, y: 68, o: 0 },
      ],
    },
    ...escoba,
    {
      kind: 'text',
      text: '¡Escoba!',
      size: 11,
      fill: 'coral',
      frames: shown({ x: 118, y: 72 }, 0.5, 0.58),
    },
    ...talk,
    { kind: 'figure', color: 'sky', frames: adultFrames },
    ...fan(adultFrames, 1, 1),
    { kind: 'figure', color: 'violet', scale: k, frames: kidFrames },
    ...fan(kidFrames, k, -1),
  ],
};

export default scene;
