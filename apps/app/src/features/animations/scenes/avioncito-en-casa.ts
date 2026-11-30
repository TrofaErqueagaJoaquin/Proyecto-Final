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
import { armsUp, jump, oneFoot, stand, walkA, walkB } from '../poses';

// Avioncito (rayuela): el adulto marca los casilleros con cinta y los numera; el chico tira la
// tapita y salta en un pie esquivando ese casillero; se anota el punto y le pasa el turno al adulto.
const k = 0.7;
const D = 15.8; // segundos por vuelta
const at = (sec: number) => sec / D;

const SQ = [50, 70, 90, 110, 130, 150];
const CAP_SQ = SQ[2]!; // donde cae la tapita
const MARK = SQ.map((_, i) => 0.4 + i * 0.55); // cuándo se pega cada casillero
const KID0 = 14; // donde espera el chico
const START = 32; // antes del primer casillero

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

/** Agachado con los pies en el piso y la mano derecha en `hand`. */
function squat(
  x: number,
  scale: number,
  hand: [number, number],
  torso = 35,
  hipY = 130 - 21 * scale,
): Pose {
  const base: Pose = { ...stand(x, scale), y: hipY, torso, head: -10 };
  const { neck } = skeleton(base, scale);
  const leg = (fx: number) => ik([x, hipY], [fx, 130], BODY.thigh * scale, BODY.shin * scale, 1);
  return {
    ...base,
    ll: leg(x - 7 * scale),
    rl: leg(x + 8 * scale),
    ra: ik(neck, hand, BODY.upperArm * scale, BODY.forearm * scale, -1),
    la: [torso + 10, torso],
  };
}

/** La misma pose mirando hacia la izquierda. */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

/** Dónde está una mano, cuadro a cuadro, entre `from` y `to` (segundos). */
function follow(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  from: number,
  to: number,
  dy = 0,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.06));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const p = skeleton(poseAt(frames, t), scale)[hand];
    return { t, x: p[0], y: p[1] + dy, o: 1 };
  });
}

// ── Adulto: marca con cinta, mira, anota y toma el turno ──
const HANDOFF: [number, number] = [33, 92];
const adultHandoff: Pose = {
  ...stand(44),
  la: ik(skeleton(stand(44)).neck, HANDOFF, BODY.upperArm, BODY.forearm, 1),
};
const adultReady: Pose = { ...stand(44), ra: [60, 125], head: 4 };
const clapA: Pose = { ...stand(182), la: [-40, 70], ra: [40, -70] };
const clapB: Pose = { ...stand(182), la: [-30, 50], ra: [30, -50] };
const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...squat(SQ[0]! - 26, 1, [SQ[0]!, 133]) },
  ...SQ.flatMap((x, i) => {
    const hip = x - 26;
    const marks = { t: at(MARK[i]!), ...squat(hip, 1, [x, 133]) };
    if (i === SQ.length - 1) return [marks];
    // Medio paso agachado hasta el casillero siguiente.
    const between = squat(hip + 10, 1, [x + 12, 127], 30, 107);
    return [marks, { t: at(MARK[i]! + 0.28), ...between }];
  }),
  { t: at(3.35), ...squat(SQ[5]! - 22, 1, [SQ[5]! + 6, 118], 15, 104) },
  { t: at(3.55), ...stand(134) },
  { t: at(3.85), ...walkA(150) },
  { t: at(4.15), ...walkB(166) },
  { t: at(4.45), ...stand(182) },
  // Mira saltar al chico.
  { t: at(8.6), ...stand(182), head: -8 },
  { t: at(9.7), ...clapA },
  { t: at(9.85), ...clapB },
  { t: at(10), ...clapA },
  { t: at(10.15), ...clapB },
  // Señala el tablero: un punto para el chico.
  { t: at(10.6), ...stand(182), ra: [-128, -140], head: -10 },
  { t: at(11.6), ...stand(182), ra: [-128, -140], head: -10 },
  { t: at(11.9), ...stand(182) },
  // Va a la largada: es su turno.
  { t: at(12.2), ...flip(walkA(159)) },
  { t: at(12.5), ...flip(walkB(134)) },
  { t: at(12.8), ...flip(walkA(111)) },
  { t: at(13.1), ...flip(walkB(88)) },
  { t: at(13.4), ...flip(walkA(66)) },
  { t: at(13.7), ...stand(44) },
  { t: at(13.85), ...adultHandoff },
  { t: at(14.15), ...adultHandoff },
  { t: at(14.4), ...adultReady },
  { t: at(14.8), ...adultReady },
  // Vuelta al principio: le devuelve la tapita y se agacha con la cinta.
  { t: at(15.05), ...adultHandoff },
  { t: at(15.3), ...adultHandoff },
  { t: at(15.55), ...squat(36, 1, [44, 118], 15, 106) },
];

// ── Chico: espera, tira la tapita, salta y vuelve a buscarla ──
const KID_HAND: [number, number] = [HANDOFF[0] + 0.5, HANDOFF[1]];
const kidGive: Pose = {
  ...stand(22, k),
  ra: ik(skeleton(stand(22, k), k).neck, KID_HAND, BODY.upperArm * k, BODY.forearm * k, -1),
};
const kidHold: Pose = { ...stand(KID0, k), ra: [40, 110] };
const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...kidHold },
  { t: at(2), ...kidHold, head: 8 },
  { t: at(4.6), ...kidHold },
  { t: at(4.9), ...walkA(22, k), ra: [40, 110] },
  { t: at(5.2), ...walkB(27, k), ra: [40, 110] },
  { t: at(5.5), ...stand(START, k), ra: [40, 110] },
  // Toma impulso y tira.
  { t: at(5.85), ...stand(START, k), torso: -6, ra: [-100, 150] },
  { t: at(6.1), ...stand(START, k), torso: 6, ra: [110, 120] },
  { t: at(6.5), ...stand(START, k) },
  // Salta en un pie, pasando por arriba del casillero de la tapita.
  { t: at(6.9), ...jump((START + SQ[0]!) / 2, k) },
  { t: at(7.2), ...oneFoot(SQ[0]!, k) },
  { t: at(7.5), ...jump(SQ[0]! + 10, k) },
  { t: at(7.8), ...oneFoot(SQ[1]!, k) },
  { t: at(8.15), ...jump(CAP_SQ, k), y: jump(CAP_SQ, k).y - 3 },
  { t: at(8.5), ...oneFoot(SQ[3]!, k) },
  { t: at(8.8), ...jump(SQ[3]! + 10, k) },
  { t: at(9.1), ...oneFoot(SQ[4]!, k) },
  { t: at(9.35), ...jump(SQ[4]! + 10, k) },
  { t: at(9.6), ...stand(SQ[5]!, k), la: [-100, -120], ra: [100, 120] },
  { t: at(10), ...armsUp(SQ[5]!, k) },
  { t: at(10.4), ...stand(SQ[5]!, k) },
  // Vuelve, junta la tapita y se la pasa al adulto.
  { t: at(10.8), ...flip(walkA(138, k)) },
  { t: at(11.05), ...flip(walkB(124, k)) },
  { t: at(11.3), ...flip(walkA(110, k)) },
  { t: at(11.45), ...squat(CAP_SQ + 9, k, [CAP_SQ + 4, 124], 20, 113) },
  { t: at(11.6), ...squat(CAP_SQ + 7, k, [CAP_SQ, 133]) },
  { t: at(11.9), ...squat(CAP_SQ + 7, k, [CAP_SQ, 133]) },
  { t: at(12.15), ...stand(CAP_SQ + 2, k), ra: [40, 110] },
  { t: at(12.4), ...flip(walkA(78, k)), ra: [40, 110] },
  { t: at(12.65), ...flip(walkB(63, k)), ra: [40, 110] },
  { t: at(12.9), ...flip(walkA(48, k)), ra: [40, 110] },
  { t: at(13.15), ...flip(walkB(34, k)), ra: [40, 110] },
  { t: at(13.45), ...stand(22, k), ra: [40, 110] },
  { t: at(13.85), ...kidGive },
  { t: at(14.15), ...kidGive },
  { t: at(14.4), ...stand(22, k), ra: [140, 170] },
  { t: at(14.8), ...stand(22, k) },
  { t: at(15.05), ...kidGive },
  { t: at(15.3), ...kidGive },
  { t: at(15.6), ...kidHold },
];

/** La tapita: en la mano del chico, por el aire, en el casillero y de mano en mano. */
const capFrames: Keyframe<Partial<Motion>>[] = [
  ...follow(kidFrames, k, 'handR', 0, 6.1, -1),
  { t: at(6.3), x: 66, y: 86 },
  { t: at(6.5), x: 80, y: 104 },
  { t: at(6.7), x: CAP_SQ, y: 134 },
  { t: at(6.8), x: CAP_SQ + 1.5, y: 131.5 },
  { t: at(6.9), x: CAP_SQ, y: 134 },
  { t: at(11.75), x: CAP_SQ, y: 134 },
  ...follow(kidFrames, k, 'handR', 11.9, 13.9, -1),
  { t: at(14.1), x: HANDOFF[0] - 0.5, y: HANDOFF[1] - 1 },
  ...follow(adultFrames, 1, 'handR', 14.4, 14.8, -1),
  { t: at(15.05), x: HANDOFF[0], y: HANDOFF[1] - 1 },
  { t: at(15.3), x: HANDOFF[0], y: HANDOFF[1] - 1 },
];

/** Aparece entre `on` y `on + 0.2` segundos; se borra al final de la vuelta. */
const pop = (x: number, y: number, on: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, s: 0.6 },
  { t: at(on), x, y, o: 0, s: 0.6 },
  { t: at(on + 0.2), x, y, o: 1, s: 1 },
  { t: at(14.9), x, y, o: 1, s: 1 },
  { t: at(15.3), x, y, o: 0, s: 1 },
];

const squares: ShapeElement[] = SQ.map((x, i) => ({
  kind: 'rect',
  w: 18,
  h: 8,
  r: 2,
  fill: 'none',
  stroke: i % 2 === 0 ? 'coral' : 'sky',
  sw: 2,
  frames: pop(x, 135, MARK[i]! - 0.05),
}));
const numbers: ShapeElement[] = SQ.map((x, i) => ({
  kind: 'text',
  text: String(i + 1),
  size: 8,
  fill: 'muted',
  frames: pop(x, 145.5, MARK[i]! + 0.3),
}));

const scene: Scene = {
  duration: D * 1000,
  still: at(8.5),
  bg: 'sun',
  chapters: [
    { from: 0, to: at(4.6) },
    { from: at(4.6), to: at(10.4) },
    { from: at(10.4), to: at(14.8) },
  ],
  elements: [
    // Tablero de puntos: una fila por jugador.
    {
      kind: 'rect',
      w: 52,
      h: 28,
      r: 3,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 100, y: 24 }],
    },
    { kind: 'circle', r: 3, fill: 'mint', frames: [{ t: 0, x: 82, y: 17 }] },
    { kind: 'circle', r: 3, fill: 'coral', frames: [{ t: 0, x: 82, y: 31 }] },
    { kind: 'line', x2: 30, y2: 0, stroke: 'muted', sw: 0.8, frames: [{ t: 0, x: 76, y: 24 }] },
    // El punto del chico.
    { kind: 'line', x2: 0, y2: 8, stroke: 'ink', sw: 2, frames: pop(92, 13, 10.6) },
    {
      kind: 'text',
      text: '+1',
      size: 9,
      fill: 'leaf',
      frames: [
        { t: 0, x: 108, y: 20, o: 0 },
        { t: at(10.6), x: 108, y: 20, o: 0 },
        { t: at(10.8), x: 110, y: 17, o: 1 },
        { t: at(11.4), x: 112, y: 12, o: 1 },
        { t: at(11.7), x: 112, y: 10, o: 0 },
      ],
    },
    ...squares,
    ...numbers,
    // El rollo de cinta en la mano del adulto (lo guarda al terminar de marcar).
    {
      kind: 'circle',
      r: 3.2,
      fill: 'none',
      stroke: 'sun',
      sw: 2,
      frames: [
        ...follow(adultFrames, 1, 'handL', 0, 3.4),
        { t: at(3.6), ...follow(adultFrames, 1, 'handL', 3.6, 3.7)[0], o: 0 },
        { t: at(15.3), x: SQ[0]! - 12, y: 118, o: 0 },
        { t: at(15.7), x: SQ[0]! - 12, y: 118, o: 1 },
      ],
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    { kind: 'circle', r: 2.6, fill: 'coral', stroke: 'white', sw: 0.8, frames: capFrames },
  ],
};

export default scene;
