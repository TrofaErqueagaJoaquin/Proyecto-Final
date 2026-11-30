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
import { stand, walkA, walkB } from '../poses';

// Camino de almohadones: el adulto extiende la manta y pone los almohadones en fila, deja la
// pelota al final y llama al bebé desde el otro lado; el bebé gatea trepando y bajando los
// almohadones (en el último lo acompaña con la mano) y festejan cuando llega a la pelota.
const baby = 0.55;
const D = 23; // segundos por vuelta
const at = (sec: number) => sec / D;
const FLOOR_Y = 120.5;
const TOP_Y = 110.5;
type Pt = [number, number];

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de un brazo o una pierna para que la punta llegue a `target` (codo o rodilla hacia `bend`). */
function ik(root: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1): Limb {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: Pt = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}
const armTo = (pose: Pose, target: Pt, bend: 1 | -1): Limb =>
  ik(skeleton(pose).neck, target, BODY.upperArm, BODY.forearm, bend);
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});
/** Agachado mirando a `dir` (1 derecha, -1 izquierda), con la mano derecha en `hand`. */
function squat(x: number, dir: 1 | -1, hand: Pt, y = 110): Pose {
  const base: Pose = { ...stand(x), y, torso: 35 * dir, head: -10 * dir };
  const leg = (fx: number) => ik([x, y], [fx, 130], BODY.thigh, BODY.shin, dir);
  return {
    ...base,
    ll: leg(x - 7 * dir),
    rl: leg(x + 8 * dir),
    ra: armTo(base, hand, dir === 1 ? -1 : 1),
    la: [45 * dir, 35 * dir],
  };
}

// ── Bebé ──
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
// Sentado sobre los talones (al principio, mirando el armado; al final, junto a la pelota).
const sitAt = (x: number): Pose => ({
  x,
  y: 124.5,
  torso: -2,
  la: [20, 60],
  ra: [35, 75],
  ll: [55, -90],
  rl: [60, -88],
});
const sit = sitAt(136);
const cheer: Pose = { ...sit, la: [200, 185], ra: [160, 175], head: 8 };
const cheer2: Pose = { ...cheer, la: [215, 195], ra: [145, 165], head: -6 };

const CUSHIONS = [48, 86, 124];
const BALL_START: Pt = [34, 124.5];
const BALL_END: Pt = [158, 124.5];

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

// Cuándo pasa por cada pose de ida: los dos primeros almohadones en el tramo del llamado, el
// tercero (más lento) con el adulto al lado.
const FWD_T = [9.6, 10.1, 10.6, 11.1, 11.6, 12.1, 12.6, 13.9, 14.6, 15.3, 16.0];
const babyFrames: Keyframe<Pose>[] = [
  { t: 0, ...sitAt(18) },
  { t: at(9.2), ...sitAt(18) },
  ...forward.map((p, i) => ({ t: at(FWD_T[i]!), ...p })),
  { t: at(13.1), ...flat(96, FLOOR_Y, false) },
  { t: at(16.6), ...flat(134, FLOOR_Y, true) },
  { t: at(17.2), ...sit },
  { t: at(17.6), ...cheer },
  { t: at(18.0), ...cheer2 },
  { t: at(18.4), ...cheer },
  { t: at(18.8), ...cheer2 },
  { t: at(19.2), ...cheer },
  { t: at(20.2), ...sit },
  // Vuelta al principio: gatea de vuelta y se sienta.
  ...back.map((p, i) => ({ t: at(20.5 + i * 0.25), ...p })),
  { t: at(22.4), ...mirror(flat(30, FLOOR_Y, false)) },
  { t: at(22.8), ...sitAt(18) },
].sort((a, b) => a.t - b.t);

// ── Adulto ──
// De rodillas mirando a la izquierda: brazos abiertos o aplaudiendo.
const kneelAt = (x: number): Pose => ({
  x,
  y: FLOOR_Y,
  torso: -12,
  la: [-115, -145],
  ra: [140, 165],
  ll: [-55, 90],
  rl: [-50, 92],
});
const kneel = kneelAt(178);
const call: Pose = { ...kneel, la: [-100, -125], head: 8 };
const clapA: Pose = { ...kneel, torso: -8, la: [-70, -150], ra: [-40, 240] };
const clapB: Pose = { ...kneel, torso: -8, la: [-90, -175], ra: [-60, 220] };
/** De rodillas al lado del camino, con la mano en la espalda del bebé. */
const spot = (sec: number): Pose => {
  const p: Pose = { ...kneelAt(150), torso: -18, head: 12, ra: [60, 20] };
  const s = skeleton(poseAt(babyFrames, at(sec)), baby);
  const back: Pt = [(s.hip[0] + s.neck[0]) / 2, (s.hip[1] + s.neck[1]) / 2 - 3];
  return { ...p, la: armTo(p, back, -1) };
};
// Sacudiendo la manta (mirando a la izquierda).
const shakeUp: Pose = flip({ ...stand(176), la: [120, 135], ra: [110, 125] });
const shakeDown: Pose = flip({ ...stand(176), la: [70, 85], ra: [60, 75] });
const carryBall: Pose = { ...stand(74), la: [30, 70] };
const PLACE = [
  { hip: 150, cushion: 2, sec: 2.6 },
  { hip: 112, cushion: 1, sec: 3.4 },
  { hip: 74, cushion: 0, sec: 4.2 },
];

const adultFrames: Keyframe<Pose>[] = [
  // Extiende la manta y pone los almohadones, de derecha a izquierda.
  { t: 0, ...flip(stand(176)), la: [-40, -100], ra: [-30, -95] },
  { t: at(0.5), ...shakeUp },
  { t: at(0.9), ...shakeDown },
  { t: at(1.3), ...shakeUp },
  { t: at(1.7), ...shakeDown },
  { t: at(2.1), ...flip(walkA(164)) },
  { t: at(2.22), ...squat(158, -1, [142, 104], 103) },
  ...PLACE.flatMap(({ hip, cushion, sec }) => [
    { t: at(sec - 0.25), ...squat(hip + 4, -1, [CUSHIONS[cushion]! + 8, 112]) },
    { t: at(sec), ...squat(hip, -1, [CUSHIONS[cushion]!, 122]) },
  ]),
  { t: at(4.5), ...squat(74, -1, [CUSHIONS[0]!, 122]) },
  // Deja la pelota al final del camino y se arrodilla del otro lado.
  { t: at(5.4), ...squat(58, -1, BALL_START) },
  { t: at(5.7), ...squat(58, -1, BALL_START) },
  { t: at(5.85), ...squat(62, -1, [46, 112], 103) },
  { t: at(6.0), ...carryBall },
  { t: at(6.35), ...walkA(90), la: [30, 70] },
  { t: at(6.7), ...walkB(106), la: [30, 70] },
  { t: at(7.05), ...walkA(122), la: [30, 70] },
  { t: at(7.22), ...squat(128, 1, [146, 112], 103) },
  { t: at(7.4), ...squat(132, 1, BALL_END) },
  { t: at(7.7), ...squat(132, 1, BALL_END) },
  { t: at(7.85), ...squat(136, 1, [150, 112], 103) },
  { t: at(8.0), ...stand(142) },
  { t: at(8.3), ...walkA(158) },
  { t: at(8.45), ...stand(168) },
  { t: at(8.6), ...squat(174, -1, [160, 110], 104) },
  { t: at(8.8), ...kneel },
  // Lo llama con los brazos abiertos.
  { t: at(9.2), ...kneel },
  { t: at(9.6), ...call },
  { t: at(10.0), ...kneel },
  { t: at(10.4), ...call },
  { t: at(10.8), ...kneel },
  { t: at(13.4), ...kneel },
  // Se acerca y lo acompaña en el último almohadón.
  { t: at(13.9), ...spot(13.9) },
  { t: at(14.6), ...spot(14.6) },
  { t: at(15.3), ...spot(15.3) },
  { t: at(16.0), ...spot(16.0) },
  { t: at(16.8), ...kneelAt(156) },
  // Festeja cuando llega a la pelota.
  { t: at(17.3), ...kneel },
  { t: at(17.6), ...clapA },
  { t: at(17.9), ...clapB },
  { t: at(18.2), ...clapA },
  { t: at(18.5), ...clapB },
  { t: at(18.8), ...clapA },
  { t: at(19.1), ...clapB },
  { t: at(19.6), ...kneel },
  { t: at(21.4), ...kneel },
  { t: at(21.6), ...kneel, la: [-20, -10], ra: [140, 20] },
  { t: at(21.9), ...squat(176, -1, [164, 110], 108) },
  { t: at(22.2), ...flip(stand(176)) },
  { t: at(22.7), ...flip(stand(176)), la: [-40, -100], ra: [-30, -95] },
];

/** Aparece en `on` (segundos) y se borra al final de la vuelta. */
const placed = (x: number, y: number, on: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, s: 0.6 },
  { t: at(on - 0.15), x, y: y - 6, o: 0, s: 0.6 },
  { t: at(on + 0.1), x, y, o: 1, s: 1.05 },
  { t: at(on + 0.25), x, y, o: 1, s: 1 },
  { t: at(22.2), x, y, o: 1, s: 1 },
  { t: at(22.6), x, y, o: 0, s: 1 },
];
// La manta, en tramos que aparecen de derecha a izquierda al extenderla.
const blanket: ShapeElement[] = Array.from({ length: 8 }, (_, i) => {
  const x = 22 + i * 20;
  return {
    kind: 'rect',
    w: 20.8,
    h: 3,
    r: i === 0 || i === 7 ? 1.5 : 0,
    fill: 'sun',
    frames: placed(x, 129.5, 0.6 + ((7 - i) / 7) * 1.2),
  };
});
const cushions: ShapeElement[] = CUSHIONS.map((x, i) => ({
  kind: 'rect',
  w: 20,
  h: 10,
  r: 4,
  fill: i === 1 ? 'violet' : 'sky',
  stroke: 'white',
  sw: 1,
  frames: placed(x, 125, PLACE.find((p) => p.cushion === i)!.sec),
}));

/** Dónde está la mano derecha del adulto, cuadro a cuadro (segundos). */
function inHand(from: number, to: number): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.1));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const p = skeleton(poseAt(adultFrames, t)).handR;
    return { t, x: p[0], y: p[1] + 2, rot: 0, o: 1 };
  });
}

/** Ondas de "¡vení!" que salen del adulto hacia el bebé. */
const callWave = (delay: number): ShapeElement => ({
  kind: 'path',
  d: 'M3 -6 Q-2 0 3 6',
  fill: 'none',
  stroke: 'coral',
  sw: 1.6,
  frames: [
    { t: 0, x: 160, y: 84, o: 0, s: 0.6 },
    { t: at(delay), x: 160, y: 84, o: 0, s: 0.6 },
    { t: at(delay + 0.2), x: 156, y: 84, o: 1, s: 1 },
    { t: at(delay + 0.8), x: 146, y: 84, o: 0, s: 1.4 },
  ],
});
/** Destellos de festejo. */
const sparkle = (x: number, y: number, on: number): ShapeElement => ({
  kind: 'path',
  d: 'M-7 -3 L-4 -1.5 M7 -3 L4 -1.5 M0 -8 V-5 M-6 4 L-3.5 2.5 M6 4 L3.5 2.5',
  fill: 'none',
  stroke: 'sun',
  sw: 1.6,
  frames: [
    { t: 0, x, y, o: 0, s: 0.6 },
    { t: at(on), x, y, o: 0, s: 0.6 },
    { t: at(on + 0.15), x, y, o: 1, s: 1 },
    { t: at(on + 0.5), x, y, o: 0, s: 1.3 },
  ],
});

const scene: Scene = {
  duration: D * 1000,
  still: at(14.6),
  bg: 'mint',
  chapters: [
    { from: 0, to: at(5.0) },
    { from: at(5.0), to: at(9.2) },
    { from: at(9.2), to: at(13.4) },
    { from: at(13.4), to: at(16.8) },
    { from: at(16.8), to: at(20.2) },
  ],
  elements: [
    ...blanket,
    // La manta doblada en las manos del adulto, antes de extenderla.
    {
      kind: 'rect',
      w: 12,
      h: 8,
      r: 2,
      fill: 'sun',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, x: 155, y: 84, o: 1 },
        { t: at(0.4), x: 150, y: 98, o: 1 },
        { t: at(0.7), x: 146, y: 110, o: 0 },
        { t: at(22.4), x: 155, y: 84, o: 0 },
        { t: at(22.8), x: 155, y: 84, o: 1 },
      ],
    },
    ...cushions,
    // La pelota: junto al bebé, en la mano del adulto y al final del camino.
    {
      kind: 'path',
      d: 'M-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M-5 0 Q0 -3 5 0',
      fill: 'coral',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, x: BALL_START[0], y: BALL_START[1], rot: 0, o: 1 },
        { t: at(5.55), x: BALL_START[0], y: BALL_START[1], rot: 0, o: 1 },
        ...inHand(5.7, 7.5),
        { t: at(7.7), x: BALL_END[0], y: BALL_END[1], rot: 0, o: 1 },
        { t: at(16.9), x: BALL_END[0], y: BALL_END[1], rot: 0 },
        { t: at(17.2), x: BALL_END[0] + 2, y: BALL_END[1], rot: 25 },
        { t: at(17.7), x: BALL_END[0], y: BALL_END[1], rot: 0 },
        { t: at(21.8), x: BALL_END[0], y: BALL_END[1], rot: 0, o: 1 },
        { t: at(22.1), x: BALL_END[0], y: BALL_END[1], rot: 0, o: 0 },
        { t: at(22.4), x: BALL_START[0], y: BALL_START[1], rot: 0, o: 0 },
        { t: at(22.8), x: BALL_START[0], y: BALL_START[1], rot: 0, o: 1 },
      ],
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: baby, frames: babyFrames },
    callWave(9.4),
    callWave(9.9),
    callWave(10.4),
    callWave(10.9),
    sparkle(124, 100, 17.5),
    sparkle(148, 96, 18.1),
    sparkle(126, 98, 18.7),
  ],
};

export default scene;
