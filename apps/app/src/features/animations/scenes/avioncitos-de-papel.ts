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

// Avioncitos de papel: el chico tira el avión desde la línea de cinta, que planea y aterriza; el
// adulto camina contando los pasos hasta el avión, lo levanta y se lo devuelve al chico.
const k = 0.7;
const LINE = 48;
const KID = 38;
const HOME = 18; // donde espera el adulto
const STEP = 16; // un paso contado
const COUNT = [0.34, 0.6] as const; // los seis pasos contados
const HX = LINE + STEP * 6 - 4; // donde se agacha el adulto
const LAND: [number, number] = [HX + 20, 127.6];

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
  const neck = skeleton(base, 1).neck;
  const leg = (footX: number) => ik(hip, [footX, 130], BODY.thigh, BODY.shin, 1);
  return {
    ...base,
    ll: leg(HX - 3),
    rl: leg(HX + 4),
    ra: reach
      ? ik(neck, [LAND[0], LAND[1] - 1], BODY.upperArm, BODY.forearm, -1)
      : [torso / 2, torso / 3],
    la: [torso / 3, torso / 4],
  };
}
const halfway = bend(105, 30, false);
const pickUp = bend(112, 65, true);

// Llevando el avión en la mano, caminando hacia la izquierda.
const carry = (p: Pose): Pose => ({ ...flip(p), ra: [-45, -100] });

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...stand(HOME), head: 6 },
  { t: 0.26, ...stand(HOME), head: 6 },
  { t: 0.3, ...walkA(HOME + 15) },
  { t: 0.34, ...stand(LINE) },
  ...Array.from({ length: 6 }, (_, i) => ({
    t: COUNT[0] + ((COUNT[1] - COUNT[0]) * (i + 1)) / 6,
    ...(i === 5 ? stand : i % 2 === 0 ? walkA : walkB)(LINE + STEP * (i + 1) - 4),
  })),
  { t: 0.607, ...bend(100, 10, false) },
  { t: 0.618, ...halfway },
  { t: 0.635, ...pickUp },
  { t: 0.655, ...pickUp },
  { t: 0.672, ...halfway, ra: [-30, -80] },
  { t: 0.684, ...bend(100, 10, false), ra: [-40, -95] },
  { t: 0.695, ...carry(stand(HX - 1)) },
  ...Array.from({ length: 7 }, (_, i) => ({
    t: 0.695 + (0.285 * (i + 1)) / 8,
    ...carry((i % 2 === 0 ? walkA : walkB)(HX - 1 - ((HX - 1 - HOME) * (i + 1)) / 8)),
  })),
  { t: 0.98, ...stand(HOME), head: 6 },
];

// El chico: con el avión listo, toma impulso, lo tira, festeja y lo vuelve a recibir.
const ready: Pose = { ...stand(KID, k), ra: [40, 160] };
const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...ready },
  { t: 0.03, ...ready },
  { t: 0.07, ...stand(KID, k), torso: -6, ra: [-100, 150] },
  { t: 0.1, ...stand(KID, k), torso: 6, ra: [110, 120] },
  { t: 0.14, ...stand(KID, k), ra: [80, 95] },
  { t: 0.2, ...stand(KID, k) },
  { t: 0.36, ...stand(KID, k) },
  { t: 0.39, ...armsUp(KID, k) },
  { t: 0.43, ...stand(KID, k) },
  { t: 0.82, ...stand(KID, k) },
  { t: 0.86, ...stand(KID, k), ra: [60, 165] },
  { t: 0.9, ...ready },
];

/** Dónde queda el avión en la mano, cuadro a cuadro. */
function inHand(
  frames: Keyframe<Pose>[],
  scale: number,
  from: number,
  to: number,
  rot: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.005));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = skeleton(poseAt(frames, t), scale).handR;
    return { t, x: p[0] + 1, y: p[1] - 1.5, rot };
  });
}

const planeFrames: Keyframe<Partial<Motion>>[] = [
  ...inHand(kidFrames, k, 0, 0.1, -10),
  { t: 0.14, x: 76, y: 64, rot: -22 },
  { t: 0.18, x: 100, y: 56, rot: -4 },
  { t: 0.22, x: 124, y: 60, rot: 14 },
  { t: 0.26, x: 143, y: 79, rot: 30 },
  { t: 0.3, x: 158, y: 108, rot: 22 },
  { t: 0.33, x: LAND[0] - 2, y: LAND[1], rot: 0 },
  { t: 0.35, x: LAND[0], y: LAND[1], rot: 0 },
  { t: 0.65, x: LAND[0], y: LAND[1], rot: 0 },
  ...inHand(adultFrames, 1, 0.655, 0.86, 0),
  ...inHand(kidFrames, k, 0.9, 0.995, -10),
];

/** El número de cada paso contado, que aparece en el piso al pisar. */
const counts: ShapeElement[] = Array.from({ length: 6 }, (_, i) => {
  const t = COUNT[0] + ((COUNT[1] - COUNT[0]) * (i + 1)) / 6;
  const x = LINE + STEP * (i + 1);
  return {
    kind: 'text',
    text: String(i + 1),
    size: 9,
    fill: 'muted',
    frames: [
      { t: 0, x, y: 143, o: 0 },
      { t: t - 0.02, x, y: 143, o: 0, s: 0.6 },
      { t, x, y: 143, o: 1, s: 1 },
      { t: 0.9, x, y: 143, o: 1 },
      { t: 0.94, x, y: 143, o: 0 },
    ],
  };
});

const scene: Scene = {
  duration: 9000,
  still: 0.2,
  bg: 'leaf',
  elements: [
    // La línea de salida (cinta en el piso).
    { kind: 'rect', w: 3, h: 9, r: 1, fill: 'sun', frames: [{ t: 0, x: LINE, y: 135 }] },
    ...counts,
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    // El avión de papel.
    {
      kind: 'poly',
      points: '-7,-3 8,0 -7,2.5',
      fill: 'cream',
      stroke: 'sky',
      sw: 1.2,
      frames: planeFrames,
    },
    {
      kind: 'line',
      x2: 13,
      y2: 0,
      stroke: 'sky',
      sw: 0.9,
      frames: planeFrames.map((f) => ({
        ...f,
        x: (f.x ?? 0) - 6 * Math.cos(((f.rot ?? 0) * Math.PI) / 180),
        y: (f.y ?? 0) - 6 * Math.sin(((f.rot ?? 0) * Math.PI) / 180),
      })),
    },
  ],
};

export default scene;
