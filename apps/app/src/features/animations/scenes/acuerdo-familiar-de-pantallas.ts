import {
  BODY,
  skeleton,
  type Hue,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { armsUp, jump, sitFloor, stand, walkA, walkB } from '../poses';

// Acuerdo familiar de pantallas: se sientan tranquilos, cada uno propone reglas (cuándo, dónde y
// qué), eligen tres, las escriben en el afiche, lo firman, lo pegan y festejan.
const k = 0.7;
const D = 20; // segundos por vuelta
const at = (sec: number) => sec / D;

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
/** Brazo (`la` o `ra`) de `pose` estirado hasta `target`. */
const reach = (pose: Pose, scale: number, target: [number, number], bend: 1 | -1): Limb =>
  ik(skeleton(pose, scale).neck, target, BODY.upperArm * scale, BODY.forearm * scale, bend);
/** A mitad de camino entre parado y sentado: cadera baja, pies en el piso. */
const sittingDown = (x: number, scale: number, dir: 1 | -1, stage: 0 | 1 | 2 = 1): Pose => {
  const y = 130 - [26, 17, 7][stage]! * scale;
  const reachX = [4, 10, 24][stage]!;
  const leg = (dx: number) =>
    ik([x, y], [x + dir * dx * scale, 130], BODY.thigh * scale, BODY.shin * scale, dir);
  return { ...stand(x, scale), y, torso: -8 * dir, ll: leg(reachX), rl: leg(reachX + 5) };
};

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

// ── Poses ──
const A = stand(62);
const A10: Pose = { ...A, torso: 10 };
const aSit: Pose = sitFloor(62);
const K = stand(128, k);
const K15: Pose = { ...K, torso: -15 };
const kSit: Pose = {
  ...sitFloor(132, k),
  torso: 4,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const aHand: Pose = { ...aSit, ra: [150, 170], head: -6 };
const kHand: Pose = { ...kSit, la: [-150, -170], head: 6 };
const aNod: Pose = { ...aSit, head: 14 };
const kNod: Pose = { ...kSit, head: -14 };

// Renglones del afiche (y) y dónde escribe el adulto.
const LINES = [54, 63, 72];
const writeAt = (y: number, x: number): Pose => ({ ...A10, ra: reach(A10, 1, [x, y], -1) });
const WRITE = [13.9, 14.5, 15.1]; // cuándo empieza cada renglón

// ── Globitos: cada uno propone (dos y dos); se eligen tres y pasan al afiche ──
type Track = Keyframe<{ x: number; y: number; s: number; o: number }>;
const icons: Record<string, (c: Hue) => Omit<ShapeElement, 'frames'>[]> = {
  // Cuándo: un reloj.
  clock: (c) => [
    { kind: 'circle', r: 5, fill: 'none', stroke: c, sw: 1.4 },
    { kind: 'path', d: 'M0 0 V-3.5 M0 0 L2.5 1.5', fill: 'none', stroke: c, sw: 1.3 },
  ],
  // Dónde: la mesa.
  table: (c) => [
    { kind: 'path', d: 'M-7 -1.5 H7 M-5 -1.5 V5 M5 -1.5 V5', fill: 'none', stroke: c, sw: 1.6 },
  ],
  // Qué: el celular.
  phone: (c) => [
    { kind: 'rect', w: 6.5, h: 10, r: 1.5, fill: 'none', stroke: c, sw: 1.4 },
    { kind: 'circle', r: 0.7, fill: c },
  ],
  // Una que queda afuera: la tele.
  tv: (c) => [
    { kind: 'rect', w: 12, h: 8, r: 1.5, fill: 'none', stroke: c, sw: 1.4 },
    { kind: 'path', d: 'M-3 -7 L0 -4 L3 -7', fill: 'none', stroke: c, sw: 1.2 },
  ],
};
function bubble(
  icon: keyof typeof icons,
  color: Hue,
  tail: 1 | -1,
  track: Track[],
): ShapeElement[] {
  const part = (el: Omit<ShapeElement, 'frames'>, dx: number, dy: number): ShapeElement => ({
    ...el,
    frames: track.map((f) => ({ t: f.t, x: f.x + dx * f.s, y: f.y + dy * f.s, s: f.s, o: f.o })),
  });
  return [
    part({ kind: 'rect', w: 26, h: 18, r: 6, fill: 'cream', stroke: color, sw: 1.5 }, 0, 0),
    part({ kind: 'circle', r: 1.8, fill: color }, 7 * tail, 12),
    ...icons[icon]!(color).map((el) => part(el, 0, el.kind === 'circle' ? 0 : 0.5)),
  ];
}
/** Aparece en `on`; si `to` está, vuela a ese renglón del afiche en `fly`; si no, se borra en `off`. */
function track(
  x: number,
  y: number,
  on: number,
  end: { fly: number; to: [number, number] } | { off: number },
): Track[] {
  const head: Track[] = [
    { t: 0, x, y, s: 0.5, o: 0 },
    { t: at(on), x, y, s: 0.5, o: 0 },
    { t: at(on + 0.25), x, y, s: 1.1, o: 1 },
    { t: at(on + 0.4), x, y, s: 1, o: 1 },
  ];
  if ('off' in end) {
    return [
      ...head,
      { t: at(end.off), x, y, s: 1, o: 1 },
      { t: at(end.off + 0.5), x, y: y - 6, s: 0.8, o: 0 },
    ];
  }
  return [
    ...head,
    { t: at(end.fly), x, y, s: 1, o: 1 },
    { t: at(end.fly + 0.45), x: end.to[0], y: end.to[1], s: 0.35, o: 0.6 },
    { t: at(end.fly + 0.55), x: end.to[0], y: end.to[1], s: 0.3, o: 0 },
  ];
}
const B = { k1: [162, 76], a1: [34, 58], k2: [168, 50], a2: [34, 30] } as const;
const DOT_X = 81.5;

/** Una marca (tilde o cruz) sobre un globito. */
const mark = (
  d: string,
  color: Hue,
  x: number,
  y: number,
  on: number,
  off: number,
): ShapeElement => ({
  kind: 'path',
  d,
  fill: 'none',
  stroke: color,
  sw: 2.2,
  frames: [
    { t: 0, x, y, o: 0, s: 0.5 },
    { t: at(on), x, y, o: 0, s: 0.5 },
    { t: at(on + 0.2), x, y, o: 1, s: 1.2 },
    { t: at(on + 0.35), x, y, o: 1, s: 1 },
    { t: at(off), x, y, o: 1, s: 1 },
    { t: at(off + 0.3), x, y, o: 0, s: 1 },
  ],
});
const TICK = 'M-3.5 0 L-1 2.5 L4 -3.5';
const CROSS = 'M-3 -3 L3 3 M3 -3 L-3 3';

/** Aparece entre `from` y `to`, y se borra al final de la vuelta. */
const written = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: at(from), x, y, o: 0 },
  { t: at(to), x, y, o: 1 },
  { t: at(19.1), x, y, o: 1 },
  { t: at(19.5), x, y, o: 0 },
];
const popIn = (x: number, y: number, on: number, rot = 0): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, rot, o: 0, s: 0.5 },
  { t: at(on), x, y, rot, o: 0, s: 0.5 },
  { t: at(on + 0.2), x, y, rot, o: 1, s: 1.2 },
  { t: at(on + 0.35), x, y, rot, o: 1, s: 1 },
  { t: at(19.1), x, y, rot, o: 1, s: 1 },
  { t: at(19.5), x, y, rot, o: 0, s: 1 },
];
const rule = (y: number, color: Hue, from: number): ShapeElement[] => [
  { kind: 'circle', r: 1.8, fill: color, frames: written(DOT_X, y, from, from + 0.15) },
  { kind: 'line', x2: 30, stroke: 'muted', sw: 2, frames: written(85, y, from + 0.05, from + 0.5) },
];
const signature = (x: number, color: Hue, from: number): ShapeElement => ({
  kind: 'path',
  d: 'M0 0 C 2 -5, 4 4, 6 0 S 10 -4, 12 1',
  fill: 'none',
  stroke: color,
  sw: 1.6,
  frames: written(x, 86, from, from + 0.5),
});

const adultFrames: Keyframe<Pose>[] = [
  // Llama al chico y se sientan juntos.
  { t: 0, ...A },
  { t: at(0.4), ...A, ra: [70, 150] },
  { t: at(0.7), ...A, ra: [80, 175] },
  { t: at(1.0), ...A, ra: [70, 150] },
  { t: at(1.3), ...A, ra: [80, 175] },
  { t: at(1.7), ...A },
  { t: at(1.9), ...sittingDown(62, 1, 1, 0) },
  { t: at(2.1), ...sittingDown(62, 1, 1) },
  { t: at(2.4), ...sittingDown(62, 1, 1, 2) },
  { t: at(2.7), ...aSit },
  { t: at(3.5), ...aSit, head: 8 },
  { t: at(4.2), ...aSit },
  // Propone dos reglas.
  { t: at(5.4), ...aSit },
  { t: at(5.7), ...aHand },
  { t: at(6.2), ...aHand },
  { t: at(6.5), ...aSit },
  { t: at(7.8), ...aSit },
  { t: at(8.1), ...aHand },
  { t: at(8.6), ...aHand },
  { t: at(8.9), ...aSit },
  // Eligen: asienten.
  { t: at(9.6), ...aSit },
  { t: at(9.9), ...aNod },
  { t: at(10.2), ...aSit },
  { t: at(12.1), ...aSit },
  { t: at(12.4), ...aNod },
  { t: at(12.7), ...aSit },
  { t: at(13.0), ...aSit },
  // Se para, escribe los tres renglones y firma.
  { t: at(13.15), ...sittingDown(62, 1, 1, 2) },
  { t: at(13.35), ...sittingDown(62, 1, 1) },
  { t: at(13.5), ...sittingDown(62, 1, 1, 0) },
  { t: at(13.6), ...A },
  ...WRITE.flatMap((w, i) => [
    { t: at(w), ...writeAt(LINES[i]!, 86) },
    { t: at(w + 0.15), ...writeAt(LINES[i]!, 93) },
    { t: at(w + 0.3), ...writeAt(LINES[i]!, 99) },
    { t: at(w + 0.45), ...writeAt(LINES[i]!, 106) },
  ]),
  { t: at(15.7), ...A },
  { t: at(16.4), ...A },
  { t: at(16.55), ...A10, ra: reach(A10, 1, [84, 87], -1) },
  { t: at(16.75), ...A10, ra: reach(A10, 1, [90, 85], -1) },
  { t: at(16.95), ...A10, ra: reach(A10, 1, [95, 87], -1) },
  { t: at(17.15), ...A },
  // Festejan con el afiche pegado.
  { t: at(17.8), ...armsUp(62) },
  { t: at(18.2), ...A, ra: [140, 170] },
  { t: at(18.6), ...armsUp(62) },
  { t: at(19.0), ...A },
];

const kidSign = (x: number): Pose => ({ ...K15, la: reach(K15, k, [x, 87], 1) });
const kidFrames: Keyframe<Pose>[] = [
  // Llega y se sienta.
  { t: 0, ...flip(walkA(176, k)) },
  { t: at(0.4), ...flip(walkB(164, k)) },
  { t: at(0.8), ...flip(walkA(152, k)) },
  { t: at(1.2), ...flip(walkB(140, k)) },
  { t: at(1.6), ...stand(132, k) },
  { t: at(1.8), ...sittingDown(132, k, -1, 0) },
  { t: at(2.0), ...sittingDown(132, k, -1) },
  { t: at(2.3), ...sittingDown(132, k, -1, 2) },
  { t: at(2.6), ...kSit },
  { t: at(3.5), ...kSit, head: -8 },
  { t: at(4.2), ...kSit },
  // Propone dos reglas.
  { t: at(4.45), ...kHand },
  { t: at(5.0), ...kHand },
  { t: at(5.3), ...kSit },
  { t: at(6.6), ...kSit },
  { t: at(6.9), ...kHand },
  { t: at(7.4), ...kHand },
  { t: at(7.7), ...kSit },
  // Eligen: asienten.
  { t: at(10.2), ...kSit },
  { t: at(10.5), ...kNod },
  { t: at(10.8), ...kSit },
  { t: at(12.1), ...kSit },
  { t: at(12.4), ...kNod },
  { t: at(12.7), ...kSit },
  { t: at(13.0), ...kSit },
  // Se para y firma.
  { t: at(13.15), ...sittingDown(130, k, -1, 2) },
  { t: at(13.35), ...sittingDown(130, k, -1) },
  { t: at(13.5), ...sittingDown(129, k, -1, 0) },
  { t: at(13.6), ...K },
  { t: at(15.6), ...K },
  { t: at(15.8), ...kidSign(108) },
  { t: at(16.0), ...kidSign(113) },
  { t: at(16.2), ...kidSign(118) },
  { t: at(16.4), ...K },
  { t: at(17.6), ...K },
  { t: at(17.9), ...jump(128, k) },
  { t: at(18.2), ...armsUp(128, k) },
  { t: at(18.5), ...jump(128, k) },
  { t: at(18.8), ...armsUp(128, k) },
  { t: at(19.0), ...K },
  // Se va (vuelta al principio).
  { t: at(19.35), ...walkA(144, k) },
  { t: at(19.7), ...walkB(160, k) },
];

const scene: Scene = {
  duration: D * 1000,
  still: at(18.2),
  bg: 'coral',
  chapters: [
    { from: 0, to: at(4.2) },
    { from: at(4.2), to: at(9.0) },
    { from: at(9.0), to: at(13.0) },
    { from: at(13.0), to: at(19.0) },
  ],
  elements: [
    // El afiche en la pared; al final se pega con cinta.
    {
      kind: 'rect',
      w: 44,
      h: 62,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, x: 100, y: 65 }],
    },
    { kind: 'rect', w: 9, h: 4, fill: 'sun', frames: popIn(79, 35, 17.2, -35) },
    { kind: 'rect', w: 9, h: 4, fill: 'sun', frames: popIn(121, 35, 17.3, 35) },
    { kind: 'text', text: 'Reglas', size: 8, fill: 'ink', frames: [{ t: 0, x: 94.5, y: 46 }] },
    ...rule(LINES[0]!, 'mint', WRITE[0]!),
    ...rule(LINES[1]!, 'sky', WRITE[1]!),
    ...rule(LINES[2]!, 'mint', WRITE[2]!),
    signature(105, 'mint', 15.8),
    signature(82, 'sky', 16.5),
    { kind: 'path', d: TICK, fill: 'none', stroke: 'leaf', sw: 2.2, frames: popIn(117, 42, 17.45) },
    // "Revísenlas en un mes".
    {
      kind: 'rect',
      w: 30,
      h: 18,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: popIn(100, 112, 17.6),
    },
    { kind: 'rect', w: 30, h: 4, r: 1.5, fill: 'coral', frames: popIn(100, 105, 17.6) },
    { kind: 'text', text: '1 mes', size: 8, fill: 'ink', frames: popIn(100, 117, 17.6) },
    { kind: 'figure', color: 'sky', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    // Las propuestas.
    ...bubble(
      'clock',
      'mint',
      1,
      track(B.k1[0], B.k1[1], 4.5, { fly: WRITE[0]!, to: [DOT_X + 14, LINES[0]!] }),
    ),
    ...bubble(
      'table',
      'sky',
      1,
      track(B.a1[0], B.a1[1], 5.7, { fly: WRITE[1]!, to: [DOT_X + 14, LINES[1]!] }),
    ),
    ...bubble(
      'phone',
      'mint',
      -1,
      track(B.k2[0], B.k2[1], 6.9, { fly: WRITE[2]!, to: [DOT_X + 14, LINES[2]!] }),
    ),
    ...bubble('tv', 'sky', 1, track(B.a2[0], B.a2[1], 8.1, { off: 11.4 })),
    mark(TICK, 'leaf', B.a1[0] + 12, B.a1[1] - 8, 9.4, WRITE[1]!),
    mark(TICK, 'leaf', B.k1[0] + 12, B.k1[1] - 8, 10.0, WRITE[0]!),
    mark(TICK, 'leaf', B.k2[0] + 12, B.k2[1] - 8, 10.6, WRITE[2]!),
    mark(CROSS, 'coral', B.a2[0] + 12, B.a2[1] - 8, 11.0, 11.4),
  ],
};

export default scene;
