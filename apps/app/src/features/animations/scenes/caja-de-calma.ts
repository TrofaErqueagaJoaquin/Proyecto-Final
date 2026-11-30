import {
  BODY,
  skeleton,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
} from '../engine';
import { sitFloor } from '../poses';

// Caja de calma: con el chico tranquilo, la decoran juntos y eligen qué poner adentro; la dejan en
// un estante bajo, a su alcance; en un momento difícil el adulto se la ofrece, el chico aprieta la
// pelota blanda y se calma, y el adulto lo acompaña en silencio.
const k = 0.7;
const D = 20.6; // segundos por vuelta
const at = (sec: number) => sec / D;

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Brazo de `pose` estirado hasta `target` (codo hacia `bend`). */
function reach(pose: Pose, scale: number, target: [number, number], bend: 1 | -1): Limb {
  const root = skeleton(pose, scale).neck;
  const [l1, l2] = [BODY.upperArm * scale, BODY.forearm * scale];
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: [number, number] = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}
type Pt = [number, number];

// ── La caja: en el piso entre los dos, en el estante bajo y otra vez ofrecida ──
const FLOOR: Pt = [104, 121.5];
const MID: Pt = [92, 109];
const SHELF: Pt = [80, 95.5];
const BOX_TRACK: [number, Pt][] = [
  [0, FLOOR],
  [9.8, FLOOR],
  [10.4, MID],
  [11.0, SHELF],
  [14.6, SHELF],
  [15.2, MID],
  [15.8, FLOOR],
];
/** Cuadros de algo que va pegado a la caja (desplazado `dx`, `dy`), desde `from` segundos. */
const onBox = (dx: number, dy: number, from = 0, rot = 0): Keyframe<Partial<Motion>>[] =>
  BOX_TRACK.filter(([sec]) => sec >= from).map(([sec, [x, y]]) => ({
    t: at(sec),
    x: x + dx,
    y: y + dy,
    rot,
  }));

// ── Adulto (sentado en el piso, mirando a la derecha) ──
const sit: Pose = sitFloor(50);
const lean = (torso: number): Pose => ({ ...sitFloor(50), torso, head: -torso / 4 });
/** Inclinado con las dos manos en `l` y `r`. */
const handsOn = (torso: number, l: Pt, r: Pt): Pose => {
  const p = lean(torso);
  return { ...p, la: reach(p, 1, l, 1), ra: reach(p, 1, r, -1) };
};
/** Con las manos a los costados de la caja, cuando está en `box`. */
const holdBox = (torso: number, box: Pt): Pose =>
  handsOn(torso, [box[0] - 12, box[1] - 1], [box[0] - 9, box[1] - 7]);
const calm: Pose = { ...sitFloor(50), torso: 6 };

// ── Chico (sentado mirando a la izquierda, las piernas hacia la caja) ──
const kidSit: Pose = {
  ...sitFloor(140, k),
  torso: 4,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const kidTo = (target: Pt, torso = -38): Pose => {
  const p = { ...kidSit, torso };
  return { ...p, la: reach(p, k, target, -1) };
};
const kidReach: Pose = { ...kidSit, torso: -30, la: [-79, -103], ra: [-53, -123] };
const kidHug: Pose = { ...kidSit, torso: 0, la: [-7, -131], ra: [16, -107] };
const kidUpset: Pose = { ...kidSit, torso: -18, head: 28, la: [-60, -10], ra: [-45, 5] };
const kidPoint: Pose = { ...kidSit, la: [-112, -118], head: -6 };

// Decoración (relativa al centro de la caja).
const DECO = {
  heart: [-6, -2] as Pt,
  dotL: [-11, 4.5] as Pt,
  dotR: [11, 4.5] as Pt,
  star: [7, -4] as Pt,
};
const DECO_ON = { heart: 0.9, dotL: 1.7, star: 2.5, dotR: 3.3 };
// Objetos que eligen: dónde aparecen (en la mano de quien lo elige), cuándo y dónde quedan.
const OBJ = {
  book: { from: [78, 100] as Pt, on: 4.9, slot: [-8, -13.5] as Pt },
  ball: { from: [124, 100] as Pt, on: 5.9, slot: [8, -13.5] as Pt },
  photo: { from: [78, 100] as Pt, on: 6.9, slot: [-1, -14.5] as Pt },
  pillow: { from: [124, 100] as Pt, on: 7.9, slot: [3, -11] as Pt },
};
const at2 = (box: Pt, d: Pt): Pt => [box[0] + d[0], box[1] + d[1]];

const adultFrames: Keyframe<Pose>[] = [
  // Decoran la caja.
  { t: 0, ...sit },
  { t: at(0.5), ...handsOn(40, [90, 118], [93, 114]) },
  { t: at(0.9), ...handsOn(42, [91, 116], at2(FLOOR, DECO.heart)) },
  { t: at(1.3), ...handsOn(40, [90, 118], [93, 114]) },
  { t: at(1.7), ...handsOn(42, [90, 118], at2(FLOOR, DECO.dotL)) },
  { t: at(2.2), ...lean(15) },
  { t: at(3.8), ...lean(15) },
  { t: at(4.4), ...sit },
  // Eligen qué poner: el adulto pone el cuento y la foto.
  { t: at(4.8), ...handsOn(25, [70, 112], OBJ.book.from) },
  { t: at(5.2), ...handsOn(25, [70, 112], OBJ.book.from) },
  { t: at(5.6), ...holdBox(40, FLOOR) },
  { t: at(6.2), ...sit },
  { t: at(6.8), ...handsOn(25, [70, 112], OBJ.photo.from) },
  { t: at(7.2), ...handsOn(25, [70, 112], OBJ.photo.from) },
  { t: at(7.6), ...holdBox(40, FLOOR) },
  { t: at(8.2), ...sit },
  // La deja en el estante bajo.
  { t: at(9.4), ...sit },
  { t: at(9.8), ...holdBox(40, FLOOR) },
  { t: at(10.4), ...holdBox(28, MID) },
  { t: at(11.0), ...holdBox(15, SHELF) },
  { t: at(11.4), ...lean(10) },
  { t: at(12.0), ...calm },
  // En un momento difícil se la ofrece y lo acompaña en silencio.
  { t: at(13.6), ...calm },
  { t: at(14.0), ...calm, head: 10 },
  { t: at(14.6), ...holdBox(15, SHELF) },
  { t: at(15.2), ...holdBox(28, MID) },
  { t: at(15.8), ...holdBox(40, FLOOR) },
  { t: at(16.4), ...calm },
  { t: at(18.0), ...calm, torso: 8 },
  { t: at(19.6), ...calm },
];

const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...kidSit, head: -10 },
  { t: at(0.5), ...kidSit, head: -10 },
  { t: at(1.0), ...kidTo([113, 112]) },
  { t: at(1.5), ...kidTo([113, 112]) },
  { t: at(2.0), ...kidTo([110, 118]) },
  { t: at(2.5), ...kidTo(at2(FLOOR, DECO.star)) },
  { t: at(2.9), ...kidTo([112, 114]) },
  { t: at(3.3), ...kidTo(at2(FLOOR, DECO.dotR)) },
  { t: at(3.8), ...kidSit },
  // Pone la pelota y la almohadita.
  { t: at(5.7), ...kidTo(OBJ.ball.from, -10) },
  { t: at(6.1), ...kidTo(OBJ.ball.from, -10) },
  { t: at(6.6), ...kidTo([114, 109]) },
  { t: at(7.1), ...kidSit },
  { t: at(7.7), ...kidTo(OBJ.pillow.from, -10) },
  { t: at(8.1), ...kidTo(OBJ.pillow.from, -10) },
  { t: at(8.6), ...kidTo([110, 111]) },
  { t: at(9.1), ...kidSit },
  // Señala el estante: ahí la tiene a mano.
  { t: at(11.0), ...kidSit },
  { t: at(11.4), ...kidPoint },
  { t: at(12.4), ...kidPoint },
  { t: at(12.9), ...kidSit },
  // Se angustia; toma la pelota y la aprieta hasta calmarse.
  { t: at(13.6), ...kidSit },
  { t: at(14.0), ...kidUpset },
  { t: at(15.6), ...kidUpset },
  { t: at(16.1), ...kidReach },
  { t: at(16.5), ...kidHug, head: -8 },
  { t: at(17.0), ...kidHug, torso: 5 },
  { t: at(17.5), ...kidHug, torso: 0 },
  { t: at(18.0), ...kidHug, torso: 5 },
  { t: at(18.5), ...kidHug },
  { t: at(19.6), ...kidHug },
  { t: at(20.1), ...kidReach },
];

const BALL_HUG: Pt = [133, 110];

/** Algo que aparece en la mano de quien lo elige y cae en su lugar dentro de la caja. */
function chosen(o: { from: Pt; on: number; slot: Pt }, extra: Partial<Motion> = {}) {
  const inBox = at2(FLOOR, o.slot);
  return [
    { t: 0, x: inBox[0], y: inBox[1], o: 0, ...extra },
    { t: at(o.on - 0.15), x: o.from[0], y: o.from[1], o: 0, ...extra },
    { t: at(o.on + 0.15), x: o.from[0], y: o.from[1], o: 1, ...extra },
    { t: at(o.on + 0.35), x: o.from[0], y: o.from[1], o: 1, ...extra },
    { t: at(o.on + 0.8), x: inBox[0], y: inBox[1] - 5, o: 1, ...extra },
    { t: at(o.on + 1.0), x: inBox[0], y: inBox[1], o: 1, ...extra },
    ...onBox(o.slot[0], o.slot[1], 9.8, extra.rot ?? 0).map((f) => ({ ...f, o: 1 })),
    { t: at(19.8), x: inBox[0], y: inBox[1], o: 1, ...extra },
    { t: at(20.2), x: inBox[0], y: inBox[1], o: 0, ...extra },
  ];
}
/** Una decoración que aparece en la caja y viaja con ella. */
function deco(d: Pt, on: number): Keyframe<Partial<Motion>>[] {
  const [x, y] = at2(FLOOR, d);
  return [
    { t: 0, x, y, o: 0, s: 0.4 },
    { t: at(on), x, y, o: 0, s: 0.4 },
    { t: at(on + 0.2), x, y, o: 1, s: 1.3 },
    { t: at(on + 0.35), x, y, o: 1, s: 1 },
    ...onBox(d[0], d[1], 9.8).map((f) => ({ ...f, o: 1, s: 1 })),
    { t: at(19.8), x, y, o: 1, s: 1 },
    { t: at(20.2), x, y, o: 0, s: 1 },
  ];
}

const ball = chosen(OBJ.ball);
const ballFrames: Keyframe<Partial<Motion>>[] = [
  ...ball.filter((f) => f.t < at(16.0)),
  { t: at(16.0), x: FLOOR[0] + OBJ.ball.slot[0], y: FLOOR[1] + OBJ.ball.slot[1], o: 1, s: 1 },
  { t: at(16.5), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 1 },
  { t: at(16.9), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 0.75 },
  { t: at(17.3), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 1 },
  { t: at(17.7), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 0.75 },
  { t: at(18.1), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 1 },
  { t: at(18.5), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 0.75 },
  { t: at(18.9), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 1 },
  { t: at(19.6), x: BALL_HUG[0], y: BALL_HUG[1], o: 1, s: 1 },
  { t: at(20.1), x: FLOOR[0] + OBJ.ball.slot[0], y: FLOOR[1] + OBJ.ball.slot[1], o: 1, s: 1 },
  { t: at(20.4), x: FLOOR[0] + OBJ.ball.slot[0], y: FLOOR[1] + OBJ.ball.slot[1], o: 0, s: 1 },
];

const scene: Scene = {
  duration: D * 1000,
  still: at(17.7),
  bg: 'sky',
  chapters: [
    { from: 0, to: at(4.4) },
    { from: at(4.4), to: at(9.4) },
    { from: at(9.4), to: at(13.6) },
    { from: at(13.6), to: at(19.5) },
  ],
  elements: [
    // Estante bajo, al alcance del chico.
    {
      kind: 'path',
      d: 'M-12 0 V7 L-6 0 M12 0 V7 L6 0',
      fill: 'none',
      stroke: 'wood',
      sw: 1.8,
      frames: [{ t: 0, x: 80, y: 106 }],
    },
    { kind: 'rect', w: 32, h: 3.5, r: 1, fill: 'wood', frames: [{ t: 0, x: 80, y: 105.5 }] },
    // Aura de calma que respira detrás del chico.
    {
      kind: 'circle',
      r: 20,
      fill: 'sky',
      frames: [
        { t: 0, x: 138, y: 108, s: 0.6, o: 0 },
        { t: at(16.3), x: 138, y: 108, s: 0.6, o: 0 },
        { t: at(16.9), x: 138, y: 108, s: 0.9, o: 0.3 },
        { t: at(17.7), x: 138, y: 108, s: 1.1, o: 0.3 },
        { t: at(18.5), x: 138, y: 108, s: 0.9, o: 0.3 },
        { t: at(19.3), x: 138, y: 108, s: 1.1, o: 0.3 },
        { t: at(20.2), x: 138, y: 108, s: 0.8, o: 0 },
      ],
    },
    // Lo que eligen: un cuento, una foto, la pelota blanda y una almohadita.
    { kind: 'rect', w: 6, h: 12, r: 1, fill: 'violet', frames: chosen(OBJ.book) },
    {
      kind: 'rect',
      w: 7,
      h: 9,
      r: 1,
      fill: 'cream',
      stroke: 'wood',
      sw: 1.2,
      frames: chosen(OBJ.photo, { rot: 10 }),
    },
    { kind: 'rect', w: 8, h: 7, r: 3, fill: 'coral', frames: chosen(OBJ.pillow, { rot: -8 }) },
    { kind: 'circle', r: 4.4, fill: 'mint', frames: ballFrames },
    // La caja y su decoración.
    { kind: 'rect', w: 26, h: 17, r: 2, fill: 'sun', frames: onBox(0, 0) },
    {
      kind: 'path',
      d: 'M0 2 C -4 -2, -6 3, 0 6 C 6 3, 4 -2, 0 2 Z',
      fill: 'coral',
      frames: deco([DECO.heart[0], DECO.heart[1] - 4], DECO_ON.heart),
    },
    { kind: 'circle', r: 1.5, fill: 'cream', frames: deco(DECO.dotL, DECO_ON.dotL) },
    { kind: 'circle', r: 1.5, fill: 'cream', frames: deco(DECO.dotR, DECO_ON.dotR) },
    {
      kind: 'poly',
      points: '0,-3.4 1,-1 3.4,-1 1.5,0.6 2.2,3 0,1.6 -2.2,3 -1.5,0.6 -3.4,-1 -1,-1',
      fill: 'white',
      frames: deco(DECO.star, DECO_ON.star),
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    // La nube del mal momento, que se disuelve al calmarse.
    {
      kind: 'path',
      d: 'M-8 2 Q-10 -4 -4 -4 Q-2 -9 3 -6 Q9 -7 8 0 Q10 4 4 4 H-5 Q-9 4 -8 2 Z M-4 0 L-1 -2 L1 1 L4 -1',
      fill: 'cream',
      stroke: 'muted',
      sw: 1.3,
      frames: [
        { t: 0, x: 150, y: 80, o: 0, s: 0.6 },
        { t: at(13.8), x: 150, y: 80, o: 0, s: 0.6 },
        { t: at(14.2), x: 150, y: 80, o: 1, s: 1.45 },
        { t: at(14.8), x: 151, y: 79, o: 1, s: 1.3 },
        { t: at(15.4), x: 149, y: 80, o: 1, s: 1.45 },
        { t: at(16.2), x: 150, y: 80, o: 1, s: 1.3 },
        { t: at(17.0), x: 152, y: 74, o: 0, s: 0.9 },
      ],
    },
  ],
};

export default scene;
