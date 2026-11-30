import {
  BODY,
  poseAt,
  skeleton,
  standingHip,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { sitChair, stand, walkA, walkB } from '../poses';

// Cena a cargo del adolescente: el adolescente revuelve la olla en la cocina mientras el adulto
// pone los platos; después lleva la olla a la mesa, se sientan los dos y brindan con los vasos.
const teen = 0.85;
const STOVE_POT: [number, number] = [166, 92.5];
const TABLE_POT: [number, number] = [70, 92.5];
const TEEN_STOVE = 142;
const TEEN_TABLE = 96; // parado junto a la mesa, para apoyar la olla
const TEEN_SEAT = 104;
const ADULT_TABLE = 70;
const ADULT_SEAT = 36;
const GLASS_A: [number, number] = [53, 94];
const GLASS_T: [number, number] = [87, 94];

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de un brazo para que la mano llegue a `target` (codo hacia `bend`). */
function ik(root: [number, number], target: [number, number], scale: number, bend: 1 | -1): Limb {
  const l1 = BODY.upperArm * scale;
  const l2 = BODY.forearm * scale;
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: [number, number] = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}

/** La misma pose mirando hacia el otro lado. */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

/** Las dos manos en las asas de la olla, con la olla en `pot` (o delante, a `dir` del cuello). */
function holdPot(p: Pose, scale: number, pot?: [number, number], dir: 1 | -1 = 1): Pose {
  const neck = skeleton(p, scale).neck;
  const at: [number, number] = pot ?? [neck[0] + dir * 16 * scale, neck[1] + 14 * scale];
  const bend = dir === 1 ? -1 : 1;
  return {
    ...p,
    la: ik(neck, [at[0] - 9, at[1] - 3], scale, bend),
    ra: ik(neck, [at[0] + 9, at[1] - 3], scale, bend),
  };
}

/** A mitad de camino entre parado y sentado, con los pies en el piso (mirando hacia `dir`). */
function halfSit(x: number, scale: number, dir: 1 | -1, depth = 1): Pose {
  const hip: [number, number] = [
    x - dir * 2 * depth * scale,
    standingHip(scale) + 7 * depth * scale,
  ];
  const l = BODY.thigh * scale;
  const leg = (footX: number): Limb => {
    const dx = footX - hip[0];
    const dy = 130 - hip[1];
    const d = Math.min(Math.hypot(dx, dy), 2 * l - 0.01);
    const upper = Math.atan2(dx, dy) + dir * Math.acos(d / (2 * l));
    const knee: [number, number] = [hip[0] + Math.sin(upper) * l, hip[1] + Math.cos(upper) * l];
    return [deg(upper), deg(Math.atan2(footX - knee[0], 130 - knee[1]))];
  };
  return {
    x: hip[0],
    y: hip[1],
    torso: dir * 14 * depth,
    la: [dir * (-12 + 40 * depth), dir * (-6 + 60 * depth)],
    ra: [dir * (12 + 33 * depth), dir * (8 + 62 * depth)],
    ll: leg(x - dir * 3 * scale),
    rl: leg(x + dir * 7 * scale),
  };
}

// ── Adolescente ──
const atStove = stand(TEEN_STOVE, teen);
const stir = (a: number): Pose => {
  const neck = skeleton(atStove, teen).neck;
  const rad = (a * Math.PI) / 180;
  const hand: [number, number] = [161 + Math.cos(rad) * 3.5, 84 + Math.sin(rad) * 1.5];
  return { ...atStove, head: 10, la: [20, 40], ra: ik(neck, hand, teen, -1) };
};
// Sentado mirando a la izquierda (sitChair espejado).
const seated: Pose = {
  ...sitChair(TEEN_SEAT, teen),
  la: [-30, -70],
  ra: [-20, -60],
  ll: [-88, 0],
  rl: [-92, -2],
};
const seatedNeck = skeleton(seated, teen).neck;

const teenFrames: Keyframe<Pose>[] = [
  ...Array.from({ length: 8 }, (_, i) => ({ t: (0.28 * i) / 8, ...stir(i * 90) })),
  { t: 0.3, ...holdPot(atStove, teen, STOVE_POT) },
  { t: 0.33, ...holdPot(flip(stand(TEEN_STOVE - 2, teen)), teen, undefined, -1) },
  { t: 0.36, ...holdPot(flip(walkA(128, teen)), teen, undefined, -1) },
  { t: 0.39, ...holdPot(flip(walkB(112, teen)), teen, undefined, -1) },
  { t: 0.42, ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, undefined, -1) },
  { t: 0.45, ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, TABLE_POT, -1) },
  { t: 0.475, ...flip(stand(TEEN_SEAT, teen)) },
  { t: 0.483, ...halfSit(TEEN_SEAT, teen, -1, 0.4) },
  { t: 0.492, ...halfSit(TEEN_SEAT, teen, -1) },
  { t: 0.505, ...seated },
  { t: 0.54, ...seated, la: ik(seatedNeck, [GLASS_T[0], GLASS_T[1] - 2], teen, 1) },
  {
    t: 0.58,
    ...seated,
    torso: -18,
    la: ik(skeleton({ ...seated, torso: -18 }, teen).neck, [77, 78], teen, 1),
  },
  {
    t: 0.62,
    ...seated,
    torso: -18,
    la: ik(skeleton({ ...seated, torso: -18 }, teen).neck, [77, 78], teen, 1),
  },
  { t: 0.66, ...seated, la: ik(seatedNeck, [GLASS_T[0], GLASS_T[1] - 2], teen, 1) },
  { t: 0.69, ...seated },
  { t: 0.78, ...seated },
  { t: 0.793, ...halfSit(TEEN_SEAT, teen, -1) },
  { t: 0.802, ...halfSit(TEEN_SEAT, teen, -1, 0.4) },
  { t: 0.81, ...flip(stand(TEEN_SEAT, teen)) },
  { t: 0.84, ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, TABLE_POT, -1) },
  { t: 0.87, ...holdPot(stand(TEEN_TABLE + 2, teen), teen) },
  { t: 0.9, ...holdPot(walkA(112, teen), teen) },
  { t: 0.93, ...holdPot(walkB(128, teen), teen) },
  { t: 0.96, ...holdPot(atStove, teen, STOVE_POT) },
];

// ── Adulto ──
const plates = (p: Pose): Pose => ({ ...p, la: [40, 100], ra: [55, 110] });
const adultSeat = sitChair(ADULT_SEAT);
const adultNeck = skeleton(adultSeat, 1).neck;
const toastNeck = skeleton({ ...adultSeat, torso: 18 }, 1).neck;
const behindTable = stand(ADULT_TABLE);
const reachNeck = skeleton({ ...behindTable, torso: 10 }, 1).neck;

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...plates(behindTable) },
  { t: 0.04, ...plates(behindTable) },
  { t: 0.08, ...behindTable, torso: 10, ra: [55, 110], la: ik(reachNeck, [60, 92], 1, 1) },
  { t: 0.11, ...plates(behindTable) },
  { t: 0.15, ...behindTable, torso: 10, la: [20, 30], ra: ik(reachNeck, [80, 92], 1, -1) },
  { t: 0.19, ...behindTable },
  { t: 0.22, ...flip(walkA(58)) },
  { t: 0.25, ...flip(walkB(46)) },
  { t: 0.28, ...stand(ADULT_SEAT) },
  { t: 0.288, ...halfSit(ADULT_SEAT, 1, 1, 0.4) },
  { t: 0.297, ...halfSit(ADULT_SEAT, 1, 1) },
  { t: 0.31, ...adultSeat },
  { t: 0.5, ...adultSeat },
  { t: 0.54, ...adultSeat, ra: ik(adultNeck, [GLASS_A[0], GLASS_A[1] - 2], 1, -1) },
  { t: 0.58, ...adultSeat, torso: 18, ra: ik(toastNeck, [71, 78], 1, -1) },
  { t: 0.62, ...adultSeat, torso: 18, ra: ik(toastNeck, [71, 78], 1, -1) },
  { t: 0.66, ...adultSeat, ra: ik(adultNeck, [GLASS_A[0], GLASS_A[1] - 2], 1, -1) },
  { t: 0.69, ...adultSeat },
  { t: 0.8, ...adultSeat },
  { t: 0.813, ...halfSit(ADULT_SEAT, 1, 1) },
  { t: 0.822, ...halfSit(ADULT_SEAT, 1, 1, 0.4) },
  { t: 0.83, ...stand(ADULT_SEAT) },
  { t: 0.86, ...walkA(48) },
  { t: 0.89, ...walkB(60) },
  { t: 0.92, ...behindTable },
  { t: 0.96, ...plates(behindTable) },
];

/** Un objeto que va en la mano (o entre las dos manos), cuadro a cuadro. */
function carried(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR' | 'both',
  from: number,
  to: number,
  dx: number,
  dy: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const s = skeleton(poseAt(frames, t), scale);
    const p =
      hand === 'both' ? [(s.handL[0] + s.handR[0]) / 2, (s.handL[1] + s.handR[1]) / 2] : s[hand];
    return { t, x: p[0]! + dx, y: p[1]! + dy, o: 1 };
  });
}

const potFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: STOVE_POT[0], y: STOVE_POT[1] },
  { t: 0.3, x: STOVE_POT[0], y: STOVE_POT[1] },
  ...carried(teenFrames, teen, 'both', 0.304, 0.45, 0, 3),
  { t: 0.84, x: TABLE_POT[0], y: TABLE_POT[1] },
  ...carried(teenFrames, teen, 'both', 0.844, 0.96, 0, 3),
];

/** Vapor que sube y se desvanece, en tandas, mientras la olla está quieta en `at`. */
function steam(at: [number, number], dx: number, windows: [number, number][]): ShapeElement {
  const frames: Keyframe<Partial<Motion>>[] = [];
  const x = at[0] + dx;
  const y = at[1] - 8;
  for (const [from, to] of windows) {
    const span = (to - from) / 2;
    for (let i = 0; i < 2; i += 1) {
      const t = from + span * i;
      frames.push(
        { t, x, y, o: 0, s: 0.7 },
        { t: t + span * 0.3, x, y: y - 4, o: 0.9, s: 1 },
        { t: t + span * 0.95, x, y: y - 12, o: 0, s: 1.1 },
      );
    }
  }
  if (frames[0]!.t > 0) frames.unshift({ t: 0, x, y, o: 0 });
  return {
    kind: 'path',
    d: 'M0 0 Q-2.5 -3 0 -6 Q2.5 -9 0 -12',
    fill: 'none',
    stroke: 'white',
    sw: 1.6,
    frames,
  };
}

const show = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.02, x, y, o: 1 },
  { t: to, x, y, o: 1 },
  { t: to + 0.02, x, y, o: 0 },
];

/** Un plato: en las manos del adulto, después en la mesa (con comida cuando llega la olla). */
function plate(hand: 'handL' | 'handR', place: number, x: number, dy: number): ShapeElement[] {
  const frames: Keyframe<Partial<Motion>>[] = [
    ...carried(adultFrames, 1, hand, 0, place, 0, dy).map((f) => ({ ...f, o: 1 })),
    { t: place + 0.01, x, y: 95.5, o: 1 },
    { t: 0.86, x, y: 95.5, o: 1 },
    { t: 0.88, x, y: 95.5, o: 0 },
    ...carried(adultFrames, 1, hand, 0.93, 0.995, 0, dy).map((f, i) => ({
      ...f,
      o: i === 0 ? 0 : 1,
    })),
  ];
  return [
    { kind: 'ellipse', rx: 6.5, ry: 1.8, fill: 'cream', stroke: 'muted', sw: 1, frames },
    { kind: 'ellipse', rx: 3.5, ry: 1.4, fill: 'sun', frames: show(x, 93.8, 0.47, 0.84) },
  ];
}

/** Un vaso: en la mesa, sube para el brindis y vuelve. */
function glass(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  at: [number, number],
): ShapeElement {
  return {
    kind: 'rect',
    w: 4.5,
    h: 6.5,
    r: 1,
    fill: 'white',
    stroke: 'sky',
    sw: 1.1,
    frames: [
      { t: 0, x: at[0], y: at[1] },
      { t: 0.54, x: at[0], y: at[1] },
      ...carried(frames, scale, hand, 0.544, 0.66, 0, -1).map(({ o: _o, ...f }) => f),
      { t: 0.664, x: at[0], y: at[1] },
    ],
  };
}

const scene: Scene = {
  duration: 9000,
  still: 0.6,
  bg: 'coral',
  elements: [
    // Lámpara sobre la mesa.
    { kind: 'line', x2: 0, y2: 20, stroke: 'muted', sw: 1.2, frames: [{ t: 0, x: 70, y: 10 }] },
    { kind: 'path', d: 'M-8 6 L-4 0 H4 L8 6 Z', fill: 'sun', frames: [{ t: 0, x: 70, y: 30 }] },
    // Cocina: mueble con hornalla y perillas.
    {
      kind: 'rect',
      w: 34,
      h: 32,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 169, y: 114 }],
    },
    { kind: 'rect', w: 36, h: 3, r: 1, fill: 'night', frames: [{ t: 0, x: 169, y: 98.5 }] },
    { kind: 'circle', r: 2, fill: 'muted', frames: [{ t: 0, x: 161, y: 106 }] },
    { kind: 'circle', r: 2, fill: 'muted', frames: [{ t: 0, x: 177, y: 106 }] },
    { kind: 'rect', w: 22, h: 12, r: 1.5, fill: 'night', frames: [{ t: 0, x: 169, y: 118 }] },
    // Sillas.
    { kind: 'rect', w: 3, h: 32, r: 1, fill: 'wood', frames: [{ t: 0, x: 24.5, y: 99 }] },
    { kind: 'rect', w: 22, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 35, y: 113.5 }] },
    {
      kind: 'path',
      d: 'M-9 0 V15 M9 0 V15',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 35, y: 115 }],
    },
    { kind: 'rect', w: 3, h: 28, r: 1, fill: 'wood', frames: [{ t: 0, x: 115, y: 103 }] },
    { kind: 'rect', w: 20, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 105, y: 116.5 }] },
    {
      kind: 'path',
      d: 'M-8 0 V12 M8 0 V12',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 105, y: 118 }],
    },
    { kind: 'figure', color: 'sky', frames: adultFrames },
    // La mesa.
    { kind: 'rect', w: 44, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 70, y: 99 }] },
    {
      kind: 'path',
      d: 'M-18 0 V29 M18 0 V29',
      fill: 'none',
      stroke: 'wood',
      sw: 3,
      frames: [{ t: 0, x: 70, y: 101 }],
    },
    ...plate('handL', 0.08, 59, -2),
    ...plate('handR', 0.15, 81, -3.5),
    glass(adultFrames, 1, 'handR', GLASS_A),
    // La olla con su vapor y la cuchara.
    steam(STOVE_POT, -3, [
      [0, 0.28],
      [0.96, 1],
    ]),
    steam(STOVE_POT, 3, [[0.07, 0.3]]),
    steam(TABLE_POT, 0, [[0.46, 0.8]]),
    {
      kind: 'line',
      x2: 3,
      y2: 10,
      stroke: 'wood',
      sw: 1.6,
      frames: [
        ...carried(teenFrames, teen, 'handR', 0, 0.28, 0, 0),
        { t: 0.29, x: STOVE_POT[0] - 4, y: 86, o: 0 },
        { t: 0.97, x: STOVE_POT[0] - 4, y: 86, o: 0 },
      ],
    },
    {
      kind: 'path',
      d: 'M-8 -4 H8 V2 Q8 6 4 6 H-4 Q-8 6 -8 2 Z M-8 -2 H-10.5 M8 -2 H10.5',
      fill: 'sky',
      stroke: 'night',
      sw: 1.2,
      frames: potFrames,
    },
    { kind: 'figure', color: 'violet', scale: teen, frames: teenFrames },
    glass(teenFrames, teen, 'handL', GLASS_T),
    // Chispitas del brindis.
    {
      kind: 'path',
      d: 'M-6 -4 L-3 -2 M0 -7 V-3.5 M6 -4 L3 -2',
      fill: 'none',
      stroke: 'sun',
      sw: 1.4,
      frames: show(74, 72, 0.585, 0.62),
    },
  ],
};

export default scene;
