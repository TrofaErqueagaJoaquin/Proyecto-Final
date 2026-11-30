import {
  BODY,
  poseAt,
  skeleton,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { armsUp, stand, walkA, walkB } from '../poses';

// Avioncitos de papel: cada uno pliega su avión, el adulto pega la cinta de salida, los tiran de a
// uno, el adulto mide con pasos hasta el avión del chico y se lo devuelve; el chico le dobla la
// punta de las alas y lo vuelve a tirar, más lejos.
const k = 0.7;
const D = 24; // segundos por vuelta
const at = (sec: number) => sec / D;

const LINE = 48;
const KID = 38; // detrás de la línea
const KID_FOLD = 62; // donde pliega el chico
const HOME = 22; // donde pliega y tira el adulto
const STEP = 16; // un paso contado
const COUNT0 = 13.2; // empieza a contar
const HX = LINE + STEP * 6 - 4; // donde se agacha el adulto
const LAND: [number, number] = [HX + 20, 127.6];
const ADULT_LAND: [number, number] = [112, 127.6];
const LAND2: [number, number] = [182, 127.6];

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de un brazo o una pierna para que la punta llegue a `target` (codo o rodilla hacia `bend`). */
function ik(
  root: [number, number],
  target: [number, number],
  l1: number,
  l2: number,
  bend: 1 | -1,
): Limb {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: [number, number] = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}
/** Brazo de `pose` estirado hasta `target`. */
const arm = (pose: Pose, scale: number, target: [number, number], bend: 1 | -1 = -1): Limb =>
  ik(skeleton(pose, scale).neck, target, BODY.upperArm * scale, BODY.forearm * scale, bend);
/** Las dos manos juntas adelante, en `l` y `r` (plegando o sosteniendo el avión). */
const hands = (pose: Pose, scale: number, l: [number, number], r: [number, number]): Pose => ({
  ...pose,
  la: arm(pose, scale, l, 1),
  ra: arm(pose, scale, r, -1),
});

/** La misma pose mirando hacia el otro lado (para volver caminando a la izquierda). */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

/** El adulto agachándose junto al avión: pies en el piso y, si `reach`, la mano en el avión. */
function bend(hipY: number, torso: number, reach: boolean): Pose {
  // Al bajar, la cadera va un poco hacia atrás (como en una sentadilla).
  const hx = HX - (8 * (hipY - 98.5)) / 13.5;
  const hip: [number, number] = [hx, hipY];
  const base: Pose = { ...stand(hx), y: hipY, torso, head: torso / 5 };
  const leg = (footX: number) => ik(hip, [footX, 130], BODY.thigh, BODY.shin, 1);
  return {
    ...base,
    ll: leg(HX - 3),
    rl: leg(HX + 4),
    ra: reach ? arm(base, 1, [LAND[0], LAND[1] - 1]) : [torso / 2, torso / 3],
    la: [torso / 3, torso / 4],
  };
}
const halfway = bend(105, 30, false);
const pickUp = bend(112, 65, true);

/** Agachado junto a la línea, pegando la cinta con la mano izquierda. */
function taping(hipX: number, hand: [number, number]): Pose {
  const hipY = 109;
  const base: Pose = { ...stand(hipX), y: hipY, torso: 35, head: -10, ra: [40, 50] };
  const leg = (fx: number) => ik([hipX, hipY], [fx, 130], BODY.thigh, BODY.shin, 1);
  return { ...base, ll: leg(hipX - 7), rl: leg(hipX + 8), la: arm(base, 1, hand, 1) };
}

// Llevando el avión en la mano, caminando hacia la izquierda.
const carry = (p: Pose): Pose => ({ ...flip(p), ra: [-45, -100] });
const HANDOFF: [number, number] = [46, 94];
const adultGive: Pose = { ...stand(54), torso: -10, head: -10 };
const adultGiveArm: Pose = { ...adultGive, ra: arm(adultGive, 1, HANDOFF, 1) };

// ── Adulto ──
const aFoldOpen = hands(stand(HOME), 1, [HOME + 17, 84], [HOME + 23, 84]);
const aFoldShut = hands(stand(HOME), 1, [HOME + 19, 80], [HOME + 20, 79]);
const aReady: Pose = { ...stand(HOME), ra: [40, 160] };
const aLow: Pose = { ...stand(HOME), ra: [20, 30] };
const adultFrames: Keyframe<Pose>[] = [
  // Pliega su avión.
  { t: 0, ...aFoldOpen },
  { t: at(0.6), ...aFoldShut },
  { t: at(1.2), ...aFoldOpen },
  { t: at(1.8), ...aFoldShut },
  { t: at(2.4), ...aFoldOpen },
  { t: at(3.2), ...aReady },
  { t: at(4.0), ...aReady },
  // Pega la cinta en el piso.
  { t: at(4.4), ...aLow },
  { t: at(4.8), ...taping(26, [LINE, 128]) },
  { t: at(5.3), ...taping(26, [LINE, 140]) },
  { t: at(5.6), ...taping(26, [LINE, 140]) },
  { t: at(6.1), ...aLow },
  // Mira tirar al chico y tira el suyo.
  { t: at(10.0), ...aLow, head: 8 },
  { t: at(10.4), ...aReady },
  { t: at(10.8), ...stand(HOME), torso: -6, ra: [-100, 150] },
  { t: at(11.1), ...stand(HOME), torso: 6, ra: [110, 120] },
  { t: at(11.5), ...stand(HOME) },
  // Mide con pasos hasta el avión del chico.
  { t: at(12.6), ...stand(HOME) },
  { t: at(12.9), ...walkA(HOME + 16) },
  { t: at(COUNT0), ...stand(LINE - 4) },
  ...Array.from({ length: 6 }, (_, i) => ({
    t: at(COUNT0 + 0.4 * (i + 1)),
    ...(i === 5 ? stand : i % 2 === 0 ? walkA : walkB)(LINE + STEP * (i + 1) - 4),
  })),
  { t: at(15.75), ...bend(100, 10, false) },
  { t: at(15.85), ...halfway },
  { t: at(16.0), ...pickUp },
  { t: at(16.2), ...pickUp },
  { t: at(16.35), ...halfway, ra: [-30, -80] },
  { t: at(16.45), ...bend(100, 10, false), ra: [-40, -95] },
  { t: at(16.55), ...carry(stand(HX - 1)) },
  // Se lo devuelve al chico.
  ...Array.from({ length: 6 }, (_, i) => ({
    t: at(16.55 + 0.24 * (i + 1)),
    ...carry((i % 2 === 0 ? walkA : walkB)(HX - 1 - ((HX - 1 - 60) * (i + 1)) / 6)),
  })),
  { t: at(18.05), ...adultGiveArm },
  { t: at(18.3), ...adultGiveArm },
  { t: at(18.55), ...flip(walkA(44)) },
  { t: at(18.85), ...flip(walkB(34)) },
  { t: at(19.15), ...stand(HOME) },
  { t: at(23.2), ...stand(HOME) },
  { t: at(23.6), ...aFoldShut },
];

// ── Chico ──
const kFoldOpen = hands(stand(KID_FOLD, k), k, [68, 98], [73, 98]);
const kFoldShut = hands(stand(KID_FOLD, k), k, [70, 95], [71, 94]);
const ready = (x: number): Pose => ({ ...stand(x, k), ra: [40, 160] });
const windup: Pose = { ...stand(KID, k), torso: -6, ra: [-100, 150] };
const toss: Pose = { ...stand(KID, k), torso: 6, ra: [110, 120] };
const kTake: Pose = { ...stand(KID, k), ra: arm(stand(KID, k), k, [HANDOFF[0] + 1, HANDOFF[1]]) };
const kFixA = hands(stand(KID, k), k, [44, 96], [48, 95]);
const kFixB = hands(stand(KID, k), k, [45, 93], [49, 92]);
const kidFrames: Keyframe<Pose>[] = [
  // Pliega su avión.
  { t: 0, ...kFoldShut },
  { t: at(0.6), ...kFoldOpen },
  { t: at(1.2), ...kFoldShut },
  { t: at(1.8), ...kFoldOpen },
  { t: at(2.4), ...kFoldShut },
  { t: at(3.2), ...ready(KID_FOLD) },
  { t: at(6.0), ...ready(KID_FOLD) },
  // Se pone detrás de la línea.
  { t: at(6.35), ...flip(walkA(54, k)), ra: [-40, -160] },
  { t: at(6.7), ...flip(walkB(46, k)), ra: [-40, -160] },
  { t: at(7.05), ...ready(KID) },
  // Toma impulso y lo tira; festeja.
  { t: at(7.4), ...ready(KID) },
  { t: at(7.75), ...windup },
  { t: at(8.0), ...toss },
  { t: at(8.3), ...stand(KID, k), ra: [80, 95] },
  { t: at(8.8), ...stand(KID, k) },
  { t: at(10.1), ...stand(KID, k) },
  { t: at(10.4), ...armsUp(KID, k) },
  { t: at(10.8), ...stand(KID, k) },
  // Recibe el avión, le dobla las puntas y lo vuelve a tirar.
  { t: at(17.8), ...stand(KID, k) },
  { t: at(18.05), ...kTake },
  { t: at(18.3), ...kTake },
  { t: at(18.6), ...kFixA },
  { t: at(18.9), ...kFixB },
  { t: at(19.2), ...kFixA },
  { t: at(19.5), ...kFixB },
  { t: at(19.8), ...ready(KID) },
  { t: at(20.1), ...windup },
  { t: at(20.35), ...toss },
  { t: at(20.7), ...stand(KID, k), ra: [80, 95] },
  { t: at(21.2), ...stand(KID, k) },
  { t: at(22.0), ...stand(KID, k) },
  { t: at(22.3), ...armsUp(KID, k) },
  { t: at(22.6), ...stand(KID, k), ra: [140, 170] },
  { t: at(22.9), ...armsUp(KID, k) },
  { t: at(23.2), ...stand(KID, k) },
  // Vuelve a plegar (vuelta al principio).
  { t: at(23.45), ...walkA(48, k) },
  { t: at(23.7), ...walkB(56, k) },
];

/** Cuadros que siguen una mano (o el medio de las dos) entre `from` y `to` (segundos). */
function track(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR' | 'mid',
  from: number,
  to: number,
  rot: number,
  dx = 1,
  dy = -1.5,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.08));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const s = skeleton(poseAt(frames, t), scale);
    const p =
      hand === 'mid'
        ? ([(s.handL[0] + s.handR[0]) / 2, (s.handL[1] + s.handR[1]) / 2] as [number, number])
        : s[hand];
    return { t, x: p[0] + dx, y: p[1] + dy, rot };
  });
}
/** Opacidad por tramos: lista de [segundo, opacidad], interpolada. */
function withFade(
  frames: Keyframe<Partial<Motion>>[],
  stops: [number, number][],
): Keyframe<Partial<Motion>>[] {
  const o = (t: number) => {
    const sec = t * D;
    if (sec <= stops[0]![0]) return stops[0]![1];
    for (let i = 1; i < stops.length; i += 1) {
      const [a, oa] = stops[i - 1]!;
      const [b, ob] = stops[i]!;
      if (sec <= b) return oa + ((ob - oa) * (sec - a)) / (b - a);
    }
    return stops[stops.length - 1]![1];
  };
  return frames.map((f) => ({ ...f, o: o(f.t) }));
}
const flight = (points: [number, number, number, number][]): Keyframe<Partial<Motion>>[] =>
  points.map(([sec, x, y, rot]) => ({ t: at(sec), x, y, rot }));

const kidPlane = withFade(
  [
    ...track(kidFrames, k, 'mid', 0, 3.0, -10),
    ...track(kidFrames, k, 'handR', 3.2, 8.0, -10),
    ...flight([
      [8.35, 76, 64, -22],
      [8.7, 100, 56, -4],
      [9.05, 124, 60, 14],
      [9.4, 143, 79, 30],
      [9.75, 158, 108, 22],
      [10.0, LAND[0] - 2, LAND[1], 0],
      [10.2, LAND[0], LAND[1], 0],
      [15.95, LAND[0], LAND[1], 0],
    ]),
    ...track(adultFrames, 1, 'handR', 16.0, 18.1, 0, 0, -1),
    ...track(kidFrames, k, 'mid', 18.4, 19.6, 0, 0, -2),
    ...track(kidFrames, k, 'handR', 19.8, 20.35, -10),
    ...flight([
      [20.65, 80, 58, -24],
      [21.0, 110, 44, -6],
      [21.35, 140, 48, 12],
      [21.7, 164, 68, 28],
      [22.0, 177, 100, 24],
      [22.25, LAND2[0] - 2, LAND2[1], 0],
      [22.4, LAND2[0], LAND2[1], 0],
      [23.6, LAND2[0], LAND2[1], 0],
    ]),
  ],
  [
    [2.6, 0],
    [3.0, 1],
    [22.9, 1],
    [23.3, 0],
  ],
);
const adultPlane = withFade(
  [
    ...track(adultFrames, 1, 'mid', 0, 3.0, -10),
    ...track(adultFrames, 1, 'handR', 3.2, 11.1, -10),
    ...flight([
      [11.4, 62, 50, -20],
      [11.7, 82, 52, 4],
      [12.0, 99, 72, 26],
      [12.25, 108, 102, 30],
      [12.45, ADULT_LAND[0] - 2, ADULT_LAND[1], 0],
      [12.6, ADULT_LAND[0], ADULT_LAND[1], 0],
      [23.6, ADULT_LAND[0], ADULT_LAND[1], 0],
    ]),
  ],
  [
    [2.6, 0],
    [3.0, 1],
    [22.9, 1],
    [23.3, 0],
  ],
);
/** Una hoja que se pliega entre las manos (se achica y se transforma en el avión). */
function sheet(frames: Keyframe<Pose>[], scale: number): ShapeElement {
  const folding = withFade(
    track(frames, scale, 'mid', 0, 3.0, 0, 0, -3).map((f, i) => ({
      ...f,
      rot: i % 2 === 0 ? -8 : 8,
      s: 1 - (0.4 * f.t * D) / 3,
    })),
    [
      [2.5, 1],
      [2.9, 0],
    ],
  );
  const first = folding[0]!;
  return {
    kind: 'rect',
    w: 11,
    h: 8,
    r: 1,
    fill: 'cream',
    stroke: 'muted',
    sw: 0.8,
    frames: [...folding, { ...first, t: at(23.5), o: 0 }],
  };
}

function plane(frames: Keyframe<Partial<Motion>>[], stroke: 'sky' | 'coral'): ShapeElement[] {
  return [
    { kind: 'poly', points: '-7,-3 8,0 -7,2.5', fill: 'cream', stroke, sw: 1.2, frames },
    {
      kind: 'line',
      x2: 13,
      y2: 0,
      stroke,
      sw: 0.9,
      frames: frames.map((f) => ({
        ...f,
        x: (f.x ?? 0) - 6 * Math.cos(((f.rot ?? 0) * Math.PI) / 180),
        y: (f.y ?? 0) - 6 * Math.sin(((f.rot ?? 0) * Math.PI) / 180),
      })),
    },
  ];
}

/** El número de cada paso contado, que aparece en el piso al pisar. */
const counts: ShapeElement[] = Array.from({ length: 6 }, (_, i) => {
  const sec = COUNT0 + 0.4 * (i + 1);
  const x = LINE + STEP * (i + 1);
  return {
    kind: 'text',
    text: String(i + 1),
    size: 9,
    fill: 'muted',
    frames: [
      { t: 0, x, y: 143, o: 0 },
      { t: at(sec - 0.15), x, y: 143, o: 0, s: 0.6 },
      { t: at(sec), x, y: 143, o: 1, s: 1 },
      { t: at(22.9), x, y: 143, o: 1 },
      { t: at(23.3), x, y: 143, o: 0 },
    ],
  };
});

const scene: Scene = {
  duration: D * 1000,
  still: at(8.9),
  bg: 'leaf',
  chapters: [
    { from: 0, to: at(4.0) },
    { from: at(4.0), to: at(7.4) },
    { from: at(7.4), to: at(12.6) },
    { from: at(12.6), to: at(18.0) },
    { from: at(18.0), to: at(22.9) },
  ],
  elements: [
    // La línea de salida (cinta en el piso).
    {
      kind: 'rect',
      w: 3.5,
      h: 11,
      r: 1,
      fill: 'sun',
      frames: [
        { t: 0, x: LINE, y: 136, o: 0, s: 0.3 },
        { t: at(4.8), x: LINE, y: 133, o: 0, s: 0.3 },
        { t: at(5.4), x: LINE, y: 136, o: 1, s: 1 },
        { t: at(22.9), x: LINE, y: 136, o: 1, s: 1 },
        { t: at(23.3), x: LINE, y: 136, o: 0, s: 1 },
      ],
    },
    ...counts,
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    sheet(adultFrames, 1),
    sheet(kidFrames, k),
    ...plane(adultPlane, 'coral'),
    ...plane(kidPlane, 'sky'),
    // Las puntas dobladas del avión del chico (el cambio para la segunda prueba).
    {
      kind: 'poly',
      points: '-7,-3 -3,-1.6 -7,-0.6',
      fill: 'sun',
      frames: withFade(kidPlane, [
        [18.9, 0],
        [19.2, 1],
        [22.9, 1],
        [23.3, 0],
      ]),
    },
    // Destello donde aterriza más lejos.
    {
      kind: 'path',
      d: 'M-7 -3 L-4 -1.5 M7 -3 L4 -1.5 M0 -8 V-5',
      fill: 'none',
      stroke: 'sun',
      sw: 1.6,
      frames: [
        { t: 0, x: LAND2[0], y: LAND2[1] - 4, o: 0 },
        { t: at(22.3), x: LAND2[0], y: LAND2[1] - 4, o: 0, s: 0.6 },
        { t: at(22.5), x: LAND2[0], y: LAND2[1] - 4, o: 1, s: 1.1 },
        { t: at(22.9), x: LAND2[0], y: LAND2[1] - 4, o: 0, s: 1.2 },
      ],
    },
  ],
};

export default scene;
