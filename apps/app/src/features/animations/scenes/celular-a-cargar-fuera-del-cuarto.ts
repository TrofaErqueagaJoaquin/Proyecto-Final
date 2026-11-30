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

// El celular carga fuera del cuarto: a la noche, el adolescente y el adulto dejan cada uno su
// celular cargando en la mesita del pasillo (aparece el rayito); el adolescente se va a la cama a
// leer y el adulto le dice buenas noches desde la puerta. A la mañana vuelven a buscarlos.
const teen = 0.85;
const TEEN_HOME = 46;
const ADULT_HOME = 62;
const BED_X = 132;
const DOOR = 98;
const PHONE_T: [number, number] = [28, 95.5];
const PHONE_A: [number, number] = [37, 95.5];
const NIGHT = [0.48, 0.76] as const;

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

/** Mirando a la mesita (a la izquierda) con el celular en la mano, o apoyándolo en `put`. */
function atTable(x: number, scale: number, put?: [number, number]): Pose {
  const base = { ...flip(stand(x, scale)), torso: put ? -12 : 0, head: put ? -10 : -6 };
  const neck = skeleton(base, scale).neck;
  const target: [number, number] = put
    ? [put[0], put[1] - 3]
    : [neck[0] - 11 * scale, neck[1] + 13 * scale];
  return { ...base, ra: ik(neck, target, scale, 1) };
}

/** A mitad de camino entre parado y sentado (mirando a la izquierda), con los pies en el piso. */
function halfSit(x: number, scale: number, depth: number): Pose {
  const hip: [number, number] = [x + 2 * depth * scale, standingHip(scale) + 7 * depth * scale];
  const l = BODY.thigh * scale;
  const leg = (footX: number): Limb => {
    const dx = footX - hip[0];
    const dy = 130 - hip[1];
    const d = Math.min(Math.hypot(dx, dy), 2 * l - 0.01);
    const upper = Math.atan2(dx, dy) - Math.acos(d / (2 * l));
    const knee: [number, number] = [hip[0] + Math.sin(upper) * l, hip[1] + Math.cos(upper) * l];
    return [deg(upper), deg(Math.atan2(footX - knee[0], 130 - knee[1]))];
  };
  return {
    x: hip[0],
    y: hip[1],
    torso: -14 * depth,
    la: [12 - 40 * depth, 6 - 60 * depth],
    ra: [-12 - 33 * depth, -8 - 62 * depth],
    ll: leg(x + 3 * scale),
    rl: leg(x - 7 * scale),
  };
}

/** Camina de `x0` a `x1` entre `t0` y `t1`, mirando hacia donde va. */
function walk(x0: number, x1: number, t0: number, t1: number, steps: number, scale: number) {
  return Array.from({ length: steps - 1 }, (_, i) => {
    const p = i + 1;
    const pose = (p % 2 === 1 ? walkA : walkB)(x0 + ((x1 - x0) * p) / steps, scale);
    return { t: t0 + ((t1 - t0) * p) / steps, ...(x1 < x0 ? flip(pose) : pose) };
  });
}

// ── Adolescente ──
const seated: Pose = {
  ...sitChair(BED_X, teen),
  head: 12,
  la: [-39, -120],
  ra: [-20, -121],
  ll: [-88, 0],
  rl: [-92, -2],
};
const teenFrames: Keyframe<Pose>[] = [
  { t: 0, ...atTable(TEEN_HOME, teen) },
  { t: 0.03, ...atTable(TEEN_HOME, teen) },
  { t: 0.07, ...atTable(TEEN_HOME, teen, PHONE_T) },
  { t: 0.1, ...flip(stand(TEEN_HOME, teen)) },
  { t: 0.18, ...flip(stand(TEEN_HOME, teen)) },
  { t: 0.2, ...stand(TEEN_HOME, teen) },
  ...walk(TEEN_HOME, BED_X, 0.2, 0.4, 6, teen),
  { t: 0.4, ...stand(BED_X, teen) },
  { t: 0.42, ...flip(stand(BED_X, teen)) },
  { t: 0.43, ...halfSit(BED_X, teen, 0.4) },
  { t: 0.44, ...halfSit(BED_X, teen, 1) },
  { t: 0.455, ...seated, head: 0, la: [-30, -70], ra: [-20, -60] },
  { t: 0.48, ...seated },
  { t: 0.62, ...seated, head: 16 },
  { t: 0.76, ...seated },
  { t: 0.775, ...halfSit(BED_X, teen, 1) },
  { t: 0.785, ...halfSit(BED_X, teen, 0.4) },
  { t: 0.795, ...flip(stand(BED_X, teen)) },
  ...walk(BED_X, TEEN_HOME, 0.795, 0.95, 6, teen),
  { t: 0.95, ...flip(stand(TEEN_HOME, teen)) },
  { t: 0.975, ...atTable(TEEN_HOME, teen, PHONE_T) },
];

// ── Adulto ──
const waveArm = (ra: Limb): Pose => ({ ...stand(DOOR), head: 8, ra });
const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...atTable(ADULT_HOME, 1) },
  { t: 0.09, ...atTable(ADULT_HOME, 1) },
  { t: 0.13, ...atTable(ADULT_HOME, 1, PHONE_A) },
  { t: 0.16, ...flip(stand(ADULT_HOME)) },
  { t: 0.22, ...stand(ADULT_HOME) },
  ...walk(ADULT_HOME, DOOR, 0.22, 0.38, 3, 1),
  { t: 0.38, ...stand(DOOR) },
  { t: 0.47, ...stand(DOOR), head: 8 },
  { t: 0.5, ...waveArm([140, 170]) },
  { t: 0.53, ...waveArm([125, 150]) },
  { t: 0.56, ...waveArm([140, 170]) },
  { t: 0.59, ...waveArm([125, 150]) },
  { t: 0.63, ...stand(DOOR), head: 8 },
  { t: 0.8, ...stand(DOOR) },
  { t: 0.82, ...flip(stand(DOOR)) },
  ...walk(DOOR, ADULT_HOME, 0.82, 0.93, 3, 1),
  { t: 0.93, ...flip(stand(ADULT_HOME)) },
  { t: 0.97, ...atTable(ADULT_HOME, 1, PHONE_A) },
];

/** Un objeto que va en la mano derecha (o entre las dos), cuadro a cuadro. */
function carried(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handR' | 'both',
  from: number,
  to: number,
  dy: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const s = skeleton(poseAt(frames, t), scale);
    const p =
      hand === 'both' ? [(s.handL[0] + s.handR[0]) / 2, (s.handL[1] + s.handR[1]) / 2] : s[hand];
    return { t, x: p[0]!, y: p[1]! + dy };
  });
}

/** Un celular: en la mano, después cargando en la mesita y a la mañana de nuevo en la mano. */
function phone(
  frames: Keyframe<Pose>[],
  scale: number,
  on: [number, number],
  put: number,
  pick: number,
): ShapeElement[] {
  const motion: Keyframe<Partial<Motion>>[] = [
    ...carried(frames, scale, 'handR', 0, put, 3),
    { t: put + 0.005, x: on[0], y: on[1] },
    { t: pick, x: on[0], y: on[1] },
    ...carried(frames, scale, 'handR', pick + 0.005, 0.996, 3),
  ];
  const bolt: Keyframe<Partial<Motion>>[] = [
    { t: 0, x: on[0], y: 85, o: 0, s: 0.5 },
    { t: put + 0.01, x: on[0], y: 85, o: 0, s: 0.5 },
    { t: put + 0.04, x: on[0], y: 85, o: 1, s: 1 },
    { t: pick - 0.03, x: on[0], y: 85, o: 1, s: 1 },
    { t: pick - 0.01, x: on[0], y: 85, o: 0, s: 0.5 },
  ];
  return [
    { kind: 'rect', w: 5.5, h: 9.5, r: 1.2, fill: 'sky', stroke: 'night', sw: 1.4, frames: motion },
    { kind: 'poly', points: '1,-5 -2.5,0.5 0,0.5 -1,5 2.5,-0.8 0,-0.8', fill: 'sun', frames: bolt },
  ];
}

const show = (
  x: number,
  y: number,
  from: number,
  to: number,
  o = 1,
): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.03, x, y, o },
  { t: to, x, y, o },
  { t: to + 0.03, x, y, o: 0 },
];
const day = (x: number, y: number): Keyframe<Partial<Motion>>[] =>
  show(x, y, NIGHT[0], NIGHT[1]).map((f) => ({ ...f, o: 1 - (f.o ?? 0) }));

const moon = 'M1.5 -5 A5.5 5.5 0 1 0 1.5 5 A4 4 0 1 1 1.5 -5 Z';
const openBook = 'M0 -4 L-7 -6 L-7 5 L0 7 L7 5 L7 -6 Z M0 -4 L0 7';

const scene: Scene = {
  duration: 9000,
  still: 0.62,
  bg: 'sky',
  elements: [
    // Ventana del cuarto: de día con sol, de noche con luna.
    {
      kind: 'rect',
      w: 30,
      h: 24,
      r: 2,
      fill: 'cream',
      stroke: 'wood',
      sw: 2,
      frames: [{ t: 0, x: 158, y: 52 }],
    },
    { kind: 'circle', r: 5, fill: 'sun', frames: day(164, 49) },
    { kind: 'rect', w: 28, h: 22, r: 1, fill: 'night', frames: show(158, 52, NIGHT[0], NIGHT[1]) },
    { kind: 'path', d: moon, fill: 'sun', frames: show(162, 50, NIGHT[0], NIGHT[1]) },
    { kind: 'line', x2: 0, y2: 22, stroke: 'wood', sw: 1.5, frames: [{ t: 0, x: 158, y: 41 }] },
    // La puerta del cuarto (abierta).
    {
      kind: 'rect',
      w: 26,
      h: 56,
      r: 1,
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: DOOR, y: 103 }],
    },
    { kind: 'poly', points: '0,0 7,4 7,52 0,56', fill: 'wood', frames: [{ t: 0, x: 111, y: 75 }] },
    // La cama, con almohada.
    { kind: 'rect', w: 4, h: 34, r: 2, fill: 'wood', frames: [{ t: 0, x: 186, y: 113 }] },
    { kind: 'rect', w: 64, h: 5, r: 2, fill: 'wood', frames: [{ t: 0, x: 154, y: 124.5 }] },
    { kind: 'line', x2: 0, y2: 6, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 124, y: 125 }] },
    {
      kind: 'rect',
      w: 62,
      h: 6,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 154, y: 119 }],
    },
    {
      kind: 'ellipse',
      rx: 8,
      ry: 3.5,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 176, y: 112.5 }],
    },
    { kind: 'rect', w: 30, h: 7, r: 2.5, fill: 'sun', frames: [{ t: 0, x: 160, y: 118.5 }] },
    // La mesita del pasillo con la zapatilla enchufada.
    { kind: 'rect', w: 34, h: 3, r: 1, fill: 'wood', frames: [{ t: 0, x: 27, y: 101.5 }] },
    {
      kind: 'path',
      d: 'M-13 0 V28 M13 0 V28',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 27, y: 102 }],
    },
    {
      kind: 'rect',
      w: 9,
      h: 3.5,
      r: 1,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: 18, y: 98.3 }],
    },
    {
      kind: 'path',
      d: 'M0 0 Q -6 2, -6 12 V30',
      fill: 'none',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: 14, y: 99 }],
    },
    ...phone(teenFrames, teen, PHONE_T, 0.07, 0.975),
    ...phone(adultFrames, 1, PHONE_A, 0.13, 0.965),
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'violet', scale: teen, frames: teenFrames },
    // El libro del adolescente.
    {
      kind: 'path',
      d: openBook,
      fill: 'cream',
      stroke: 'violet',
      sw: 1.3,
      frames: [
        ...carried(teenFrames, teen, 'both', 0.46, 0.76, 1).map((f) => ({ ...f, s: 0.85, o: 1 })),
      ].map((f, i, all) => (i === 0 || i === all.length - 1 ? { ...f, o: 0 } : f)),
    },
    // La luz baja de la noche.
    {
      kind: 'rect',
      w: 200,
      h: 150,
      r: 18,
      fill: 'night',
      frames: show(100, 75, NIGHT[0], NIGHT[1], 0.22),
    },
  ],
};

export default scene;
