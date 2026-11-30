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
import { armsUp, jump, stand, walkA, walkB } from '../poses';

// Circuito en el living: el adulto pega la cinta en el piso y pone el almohadón (y muestra que la
// mesa se pasa por debajo); después hace el recorrido primero (cinta y salto) y el chico lo
// intenta detrás; al final el chico cambia el almohadón de lugar, al principio del circuito.
const k = 0.7;
const DURATION = 21200;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
// Un poco más arriba que el piso: al interpolar los ángulos el pie baja apenas entre cuadros.
const FLOOR = 129.6;
const TAPE_Y = 130.5;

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
/** Ángulos de una pierna para que el pie quede en el piso en `footX` (rodilla hacia `dir`). */
function legTo(x: number, y: number, footX: number, scale: number, dir: 1 | -1 = 1): Limb {
  const len = BODY.thigh * scale;
  const dx = footX - x;
  const dy = FLOOR - y;
  const d = Math.min(Math.hypot(dx, dy), 2 * len - 0.01);
  const upper = Math.atan2(dx, dy) + dir * Math.acos(d / (2 * len));
  const knee = [x + Math.sin(upper) * len, y + Math.cos(upper) * len] as const;
  return [deg(upper), deg(Math.atan2(footX - knee[0], FLOOR - knee[1]))];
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
const neckOf = (p: Pose, scale: number) => skeleton(p, scale).neck;
/** Un cuadro a mitad de camino entre dos poses, con los pies apoyados (para no hundirlos). */
function between(a: Pose, b: Pose, scale: number, dir: 1 | -1): Pose {
  const m = (u: number, v: number) => (u + v) / 2;
  const sa = skeleton(a, scale);
  const sb = skeleton(b, scale);
  const x = m(a.x, b.x);
  const y = m(a.y, b.y);
  return {
    x,
    y,
    torso: m(a.torso, b.torso),
    head: m(a.head ?? 0, b.head ?? 0),
    la: [m(a.la[0], b.la[0]), m(a.la[1], b.la[1])],
    ra: [m(a.ra[0], b.ra[0]), m(a.ra[1], b.ra[1])],
    ll: legTo(x, y, m(sa.footL[0], sb.footL[0]), scale, dir),
    rl: legTo(x, y, m(sa.footR[0], sb.footR[0]), scale, dir),
  };
}
/** Las dos manos adelante (hacia `dir`), a la altura del pecho, para llevar el almohadón. */
function carry(p: Pose, scale: number, dir: 1 | -1): Pose {
  const n = neckOf(p, scale);
  const reach = 14 * scale;
  const y = n[1] + 20 * scale;
  return {
    ...p,
    la: ik(n, [n[0] + dir * (reach - 3 * scale), y], scale, dir === 1 ? -1 : 1),
    ra: ik(n, [n[0] + dir * (reach + 3 * scale), y], scale, dir === 1 ? -1 : 1),
  };
}
/** Agachado con las dos manos en el piso, en `handX` (mirando hacia `dir`). */
function bendTo(x: number, scale: number, dir: 1 | -1, handX: number, torso = 60): Pose {
  const y = FLOOR - 12.5 * scale;
  const base: Pose = {
    x,
    y,
    torso: dir * torso,
    la: [0, 0],
    ra: [0, 0],
    ll: legTo(x, y, x - dir * 4 * scale, scale, dir),
    rl: legTo(x, y, x + dir * 4 * scale, scale, dir),
  };
  const n = neckOf(base, scale);
  const bend = dir === 1 ? -1 : 1;
  return {
    ...base,
    head: dir * -15,
    la: ik(n, [handX - 3 * scale, FLOOR - 7], scale, bend),
    ra: ik(n, [handX + 3 * scale, FLOOR - 7], scale, bend),
  };
}
/** En cuclillas, con los dos pies apoyados (para tomar impulso o al caer del salto). */
const squat = (x: number, scale: number, torso = 20): Pose => {
  const y = FLOOR - 22 * scale;
  return {
    x,
    y,
    torso,
    la: [40, 20],
    ra: [55, 30],
    ll: legTo(x, y, x - 5 * scale, scale),
    rl: legTo(x, y, x + 6 * scale, scale),
  };
};
const balanceArms = { la: [-90, -95] as Limb, ra: [90, 95] as Limb };
/** Caminando sobre la cinta, con los brazos abiertos. */
const onTape = (p: Pose): Pose => ({ ...p, ...balanceArms });
const walkRight = (x: number, scale: number, i: number) => (i % 2 ? walkB : walkA)(x, scale);
const walkLeft = (x: number, scale: number, i: number) => flip(walkRight(x, scale, i));

// Lugares: la cinta (de 50 a 86), el almohadón (en 100) y la mesa (de 119 a 147).
const TAPE = [50, 86] as const;
const CUSHION_AT = 100;
const CUSHION_NEW = 27;
const TABLE = { x: 133, left: 119, right: 147 };
const KID_WAIT = 14;

// El adulto pega la cinta de rodillas, de derecha a izquierda (la mano marca dónde va la cinta).
const tapeKneel = (handX: number, i: number): Pose => {
  const base: Pose = {
    x: handX + 25,
    y: FLOOR - 10,
    torso: -55,
    head: 12,
    la: [0, 0],
    ra: [0, 0],
    ll: i % 2 ? [-47, 90] : [-53, 90],
    rl: i % 2 ? [-53, 88] : [-47, 88],
  };
  const n = neckOf(base, 1);
  return { ...base, la: ik(n, [handX - 2, 126], 1, 1), ra: ik(n, [handX + 2, 126], 1, 1) };
};
/** Entre arrodillado y parado (mirando a la izquierda). */
const rising = (x: number): Pose => {
  const y = FLOOR - 24;
  return {
    x,
    y,
    torso: -20,
    la: [-30, -50],
    ra: [-20, -40],
    ll: legTo(x, y, x - 4, 1, -1),
    rl: legTo(x, y, x + 5, 1, -1),
  };
};
const TAPE_FROM = 0.3;
const TAPE_TO = 3.0;
const handAt = (sec: number) =>
  TAPE[1] - ((TAPE[1] - TAPE[0]) * (sec - TAPE_FROM)) / (TAPE_TO - TAPE_FROM);

// ── Adulto ──
const adultCarry = (p: Pose, dir: 1 | -1) => carry(p, 1, dir);
const adultFrames: Keyframe<Pose>[] = [
  // 1. La cinta.
  { t: 0, ...tapeKneel(TAPE[1], 0) },
  ...[0.3, 0.975, 1.65, 2.325, 3.0].map((sec, i) => ({ t: s(sec), ...tapeKneel(handAt(sec), i) })),
  { t: s(3.25), ...rising(76) },
  { t: s(3.38), ...between(rising(76), flip(stand(77)), 1, -1) },
  { t: s(3.5), ...flip(stand(77)) },
  // 2. Va a buscar el almohadón, lo pone y muestra la mesa.
  ...[67, 57, 47].map((x, i) => ({ t: s(3.9 + i * 0.3), ...walkLeft(x, 1, i) })),
  { t: s(4.8), ...flip(stand(38)) },
  { t: s(5.1), ...adultCarry(flip(stand(38)), -1) },
  { t: s(5.4), ...adultCarry(flip(stand(38)), -1) },
  { t: s(5.6), ...adultCarry(stand(39), 1) },
  ...[50, 62, 74].map((x, i) => ({ t: s(5.9 + i * 0.3), ...adultCarry(walkRight(x, 1, i), 1) })),
  { t: s(6.8), ...adultCarry(stand(76), 1) },
  { t: s(7.0), ...between(adultCarry(stand(76), 1), bendTo(76, 1, 1, CUSHION_AT, 55), 1, 1) },
  { t: s(7.2), ...bendTo(76, 1, 1, CUSHION_AT, 55) },
  { t: s(7.4), ...between(bendTo(76, 1, 1, CUSHION_AT, 55), stand(80), 1, 1) },
  { t: s(7.6), ...stand(80) },
  { t: s(8.0), ...stand(80), ra: [65, 75] },
  { t: s(9.0), ...stand(80), ra: [70, 80] },
  // Vuelve a la largada.
  { t: s(9.3), ...flip(stand(80)) },
  ...[70, 60, 50].map((x, i) => ({ t: s(9.6 + i * 0.3), ...walkLeft(x, 1, i) })),
  { t: s(10.4), ...flip(stand(46)) },
  { t: s(10.6), ...onTape(stand(46)) },
  // 3. Hace el recorrido primero: la cinta y el salto; después rodea la mesa y mira.
  ...[54, 62, 70, 78].map((x, i) => ({ t: s(11.0 + i * 0.4), ...onTape(walkRight(x, 1, i)) })),
  { t: s(12.35), ...between(onTape(walkRight(78, 1, 3)), squat(86, 1), 1, 1) },
  { t: s(12.5), ...squat(86, 1) },
  { t: s(12.85), ...jump(100) },
  { t: s(13.2), ...squat(114, 1, 12) },
  { t: s(13.35), ...between(squat(114, 1, 12), stand(116), 1, 1) },
  { t: s(13.5), ...stand(116) },
  ...[126, 138, 150, 160].map((x, i) => ({ t: s(13.8 + i * 0.3), ...walkRight(x, 1, i) })),
  { t: s(15.0), ...stand(166) },
  { t: s(15.3), ...flip(stand(166)), la: [-140, -170] },
  { t: s(15.8), ...flip(stand(166)), la: [-120, -160] },
  { t: s(16.2), ...flip(stand(166)), la: [-140, -170] },
  // 4. Cambian el orden: señala dónde va ahora el almohadón y vuelve.
  ...[154, 142, 130].map((x, i) => ({ t: s(16.5 + i * 0.3), ...walkLeft(x, 1, i) })),
  { t: s(17.4), ...flip(stand(124)) },
  { t: s(17.8), ...flip(stand(124)), la: [-80, -95] },
  { t: s(19.0), ...flip(stand(124)), la: [-85, -98] },
  { t: s(19.4), ...flip(stand(124)) },
  { t: s(19.8), ...walkLeft(118, 1, 0) },
  { t: s(20.4), ...flip(stand(114)) },
  { t: s(20.6), ...between(flip(stand(114)), rising(112), 1, -1) },
  { t: s(20.8), ...rising(112) },
];

// ── Chico ──
const kidCarry = (p: Pose, dir: 1 | -1) => carry(p, k, dir);
const kidFrames: Keyframe<Pose>[] = [
  // Espera con el almohadón en las manos.
  { t: 0, ...kidCarry(stand(KID_WAIT, k), 1) },
  { t: s(2.0), ...kidCarry(stand(KID_WAIT, k), 1), head: 8 },
  { t: s(5.1), ...kidCarry(stand(KID_WAIT, k), 1) },
  { t: s(5.4), ...kidCarry(stand(KID_WAIT, k), 1) },
  { t: s(5.8), ...stand(KID_WAIT, k) },
  { t: s(10.0), ...stand(KID_WAIT, k) },
  { t: s(10.3), ...walkA(20, k) },
  { t: s(10.6), ...stand(26, k) },
  { t: s(12.1), ...onTape(stand(26, k)) },
  // 3. Lo intenta: la cinta y el salto.
  ...[36, 46, 56, 66, 77].map((x, i) => ({ t: s(12.4 + i * 0.3), ...onTape(walkRight(x, k, i)) })),
  { t: s(14.2), ...squat(86, k) },
  { t: s(14.55), ...jump(100, k) },
  { t: s(14.9), ...squat(114, k, 12) },
  { t: s(15.2), ...stand(116, k) },
  { t: s(15.5), ...armsUp(116, k) },
  { t: s(15.85), ...jump(116, k) },
  { t: s(16.2), ...armsUp(116, k) },
  // 4. Agarra el almohadón y lo lleva al principio del circuito.
  { t: s(16.5), ...flip(stand(117, k)) },
  { t: s(16.7), ...between(flip(stand(117, k)), bendTo(117, k, -1, CUSHION_AT), k, -1) },
  { t: s(16.9), ...bendTo(117, k, -1, CUSHION_AT) },
  {
    t: s(17.1),
    ...between(bendTo(117, k, -1, CUSHION_AT), kidCarry(flip(stand(114, k)), -1), k, -1),
  },
  { t: s(17.3), ...kidCarry(flip(stand(114, k)), -1) },
  ...[103, 92, 81, 70, 59, 48].map((x, i) => ({
    t: s(17.6 + i * 0.3),
    ...kidCarry(walkLeft(x, k, i), -1),
  })),
  { t: s(19.4), ...kidCarry(flip(stand(44, k)), -1) },
  {
    t: s(19.6),
    ...between(kidCarry(flip(stand(44, k)), -1), bendTo(44, k, -1, CUSHION_NEW), k, -1),
  },
  { t: s(19.8), ...bendTo(44, k, -1, CUSHION_NEW) },
  { t: s(20.0), ...between(bendTo(44, k, -1, CUSHION_NEW), flip(stand(42, k)), k, -1) },
  { t: s(20.2), ...flip(stand(42, k)) },
  // Vuelve a esperar a la izquierda.
  { t: s(20.5), ...stand(40, k) },
  { t: s(20.8), ...walkA(27, k) },
];

/** Un objeto entre las dos manos de una figura, cuadro a cuadro. */
function inHands(
  frames: Keyframe<Pose>[],
  scale: number,
  from: number,
  to: number,
  dy: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const sk = skeleton(poseAt(frames, t), scale);
    return { t, x: (sk.handL[0] + sk.handR[0]) / 2, y: (sk.handL[1] + sk.handR[1]) / 2 + dy, o: 1 };
  });
}

// El almohadón: en las manos del chico, lo lleva el adulto, queda en el piso y, al final, el chico
// lo lleva al principio. Al cerrar la vuelta se desvanece y reaparece en las manos del chico.
const CUSHION_Y = 126;
const cushionFrames: Keyframe<Partial<Motion>>[] = [
  ...inHands(kidFrames, k, 0, s(5.1), -2),
  ...inHands(adultFrames, 1, s(5.4), s(7.2), -2),
  { t: s(7.3), x: CUSHION_AT, y: CUSHION_Y, o: 1 },
  { t: s(17.0), x: CUSHION_AT, y: CUSHION_Y, o: 1 },
  ...inHands(kidFrames, k, s(17.3), s(19.8), -2),
  { t: s(19.9), x: CUSHION_NEW, y: CUSHION_Y, o: 1 },
  { t: s(20.4), x: CUSHION_NEW, y: CUSHION_Y, o: 1 },
  { t: s(20.8), x: CUSHION_NEW, y: CUSHION_Y, o: 0 },
  { t: s(20.85), x: 24, y: 97, o: 0 },
];

/** Un pedazo de cinta: aparece cuando la mano pasa y se borra al cerrar la vuelta. */
const tapePiece = (from: number, to: number): ShapeElement => {
  const sec = TAPE_FROM + ((TAPE[1] - to) * (TAPE_TO - TAPE_FROM)) / (TAPE[1] - TAPE[0]);
  const x = (from + to) / 2;
  return {
    kind: 'rect',
    w: to - from + 0.6,
    h: 3,
    r: 1.2,
    fill: 'sun',
    frames: [
      { t: 0, x, y: TAPE_Y, o: 0 },
      { t: s(sec - 0.3), x, y: TAPE_Y, o: 0 },
      { t: s(sec), x, y: TAPE_Y, o: 1 },
      { t: s(20.3), x, y: TAPE_Y, o: 1 },
      { t: s(20.8), x, y: TAPE_Y, o: 0 },
    ],
  };
};
const segments = 4;
const tapePieces = Array.from({ length: segments }, (_, i) => {
  const w = (TAPE[1] - TAPE[0]) / segments;
  return tapePiece(TAPE[1] - (i + 1) * w, TAPE[1] - i * w);
});

/** Visible entre `from` y `to` (en segundos, con fundido corto). */
const shown = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.3), x, y, o: 1 },
  { t: s(to), x, y, o: 1 },
  { t: s(to + 0.3), x, y, o: 0 },
];

const scene: Scene = {
  duration: DURATION,
  still: 0.689,
  bg: 'mint',
  // Marca la cinta · arma las estaciones · el adulto primero, después el chico · cambian el orden.
  chapters: [
    { from: 0, to: s(3.6) },
    { from: s(3.6), to: s(9.0) },
    { from: s(10.6), to: s(16.2) },
    { from: s(16.2), to: s(20.4) },
  ],
  elements: [
    ...tapePieces,
    // El rollo de cinta en la mano del adulto mientras la pega.
    {
      kind: 'circle',
      r: 3,
      fill: 'none',
      stroke: 'sun',
      sw: 2,
      frames: [
        ...inHands(adultFrames, 1, 0, s(3.0), -1.5),
        { t: s(3.3), x: TAPE[0] - 2, y: 127, o: 0 },
        { t: s(20.6), x: TAPE[1], y: 127, o: 0 },
      ],
    },
    // Las estaciones: el salto sobre el almohadón y la mesa por debajo.
    {
      kind: 'path',
      d: 'M-11 3 Q0 -13 11 3 M7.5 0.5 L11 3 L11.6 -1.4',
      fill: 'none',
      stroke: 'muted',
      sw: 1.6,
      frames: shown(CUSHION_AT, 112, 7.4, 9.3),
    },
    {
      kind: 'path',
      d: 'M-12 0 H12 M8 -3.5 L12 0 L8 3.5',
      fill: 'none',
      stroke: 'muted',
      sw: 1.8,
      frames: shown(TABLE.x, 117, 8.0, 9.3),
    },
    { kind: 'figure', color: 'sky', frames: adultFrames },
    {
      kind: 'rect',
      w: 18,
      h: 8,
      r: 3,
      fill: 'coral',
      frames: cushionFrames,
    },
    { kind: 'figure', color: 'mint', scale: k, frames: kidFrames },
    // La mesa (va después de las figuras: el adulto la rodea por detrás).
    { kind: 'rect', w: 3, h: 32, fill: 'wood', frames: [{ t: 0, x: TABLE.left, y: 114 }] },
    { kind: 'rect', w: 3, h: 32, fill: 'wood', frames: [{ t: 0, x: TABLE.right, y: 114 }] },
    { kind: 'rect', w: 36, h: 5, r: 1.5, fill: 'wood', frames: [{ t: 0, x: TABLE.x, y: 96 }] },
  ],
};

export default scene;
