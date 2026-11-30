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

// Cena a cargo del adolescente: eligen el día en el calendario, el adolescente elige la receta y
// hacen juntos la lista; después él revuelve la olla mientras el adulto pone los platos y espera
// sentado, lleva la olla a la mesa, se sientan los dos, brindan y agradecen la cena.
const teen = 0.85;
const DURATION = 24400;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
const STOVE_POT: [number, number] = [166, 92.5];
const TABLE_POT: [number, number] = [70, 92.5];
const TEEN_PLAN = 140; // donde planean, entre la mesa y la cocina
const TEEN_STOVE = 142;
const TEEN_TABLE = 96; // parado junto a la mesa, para apoyar la olla
const TEEN_SEAT = 104;
const ADULT_PLAN = 100;
const ADULT_TABLE = 70;
const ADULT_SEAT = 36;
const GLASS_A: [number, number] = [53, 94];
const GLASS_T: [number, number] = [87, 94];
const CALENDAR = { x: 122, y: 40 };
const DAY: [number, number] = [CALENDAR.x + 8, CALENDAR.y + 4.5];
const PAPER_DX = 6; // el papel de la lista, a la derecha de las manos del adulto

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
const toastTeen = { ...seated, torso: -18 };
// Planeando: mira hacia el adulto y el calendario (a la izquierda).
const plan = flip(stand(TEEN_PLAN, teen));
const planNeck = skeleton(plan, teen).neck;
const pointCal: Pose = { ...plan, head: -10, la: [-150, -160] };
const BOOK: [number, number] = [128, 90];
const holdBook = (head = 0): Pose => ({
  ...plan,
  head,
  la: ik(planNeck, [BOOK[0] - 4, BOOK[1] + 1], teen, 1),
  ra: ik(planNeck, [BOOK[0] + 3, BOOK[1] + 2], teen, 1),
});
const PAPER: [number, number] = [118, 86];
const writing = (x: number, y: number): Pose => ({
  ...plan,
  head: -12,
  ra: ik(planNeck, [x, y], teen, 1),
});

const stirs = Array.from({ length: 12 }, (_, i) => ({ t: s(12.0 + i * 0.317), ...stir(i * 90) }));
const teenFrames: Keyframe<Pose>[] = [
  // 1. Eligen el día en el calendario.
  { t: 0, ...plan },
  { t: s(0.6), ...pointCal },
  { t: s(1.6), ...pointCal, la: [-145, -150] },
  { t: s(2.2), ...plan, head: -8 },
  { t: s(2.6), ...plan, head: -16 },
  { t: s(3.0), ...plan },
  // 2. Elige la receta.
  { t: s(3.6), ...holdBook() },
  { t: s(4.4), ...holdBook(-14) },
  { t: s(5.3), ...holdBook(6) },
  { t: s(6.2), ...holdBook(-14) },
  { t: s(6.8), ...holdBook() },
  // 3. Escribe la lista que sostiene el adulto.
  { t: s(7.3), ...writing(113, 81) },
  { t: s(7.9), ...writing(122, 81) },
  { t: s(8.2), ...writing(113, 86) },
  { t: s(8.8), ...writing(122, 86) },
  { t: s(9.1), ...writing(113, 91) },
  { t: s(9.7), ...writing(122, 91) },
  { t: s(10.1), ...plan },
  // Va a la cocina.
  { t: s(10.6), ...stand(TEEN_PLAN, teen) },
  { t: s(11.2), ...atStove },
  // 4. Cocina solo.
  ...stirs,
  { t: s(16.0), ...holdPot(atStove, teen, STOVE_POT) },
  { t: s(16.3), ...holdPot(flip(stand(TEEN_STOVE - 2, teen)), teen, undefined, -1) },
  { t: s(16.6), ...holdPot(flip(walkA(128, teen)), teen, undefined, -1) },
  { t: s(16.9), ...holdPot(flip(walkB(112, teen)), teen, undefined, -1) },
  { t: s(17.2), ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, undefined, -1) },
  { t: s(17.5), ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, TABLE_POT, -1) },
  { t: s(17.8), ...flip(stand(TEEN_SEAT, teen)) },
  { t: s(17.9), ...halfSit(TEEN_SEAT, teen, -1, 0.4) },
  { t: s(18.0), ...halfSit(TEEN_SEAT, teen, -1) },
  { t: s(18.15), ...seated },
  // 5. Comen juntos y brindan.
  { t: s(18.8), ...seated, la: ik(seatedNeck, [GLASS_T[0], GLASS_T[1] - 2], teen, 1) },
  { t: s(19.3), ...toastTeen, la: ik(skeleton(toastTeen, teen).neck, [77, 78], teen, 1) },
  { t: s(20.4), ...toastTeen, la: ik(skeleton(toastTeen, teen).neck, [77, 78], teen, 1) },
  { t: s(20.9), ...seated, la: ik(seatedNeck, [GLASS_T[0], GLASS_T[1] - 2], teen, 1) },
  { t: s(21.3), ...seated },
  { t: s(22.0), ...seated },
  // Levantan la mesa: la olla vuelve a la cocina.
  { t: s(22.15), ...halfSit(TEEN_SEAT, teen, -1) },
  { t: s(22.25), ...halfSit(TEEN_SEAT, teen, -1, 0.4) },
  { t: s(22.4), ...flip(stand(TEEN_SEAT, teen)) },
  { t: s(22.7), ...holdPot(flip(stand(TEEN_TABLE, teen)), teen, TABLE_POT, -1) },
  { t: s(23.0), ...holdPot(stand(TEEN_TABLE + 2, teen), teen) },
  { t: s(23.3), ...holdPot(walkA(112, teen), teen) },
  { t: s(23.6), ...holdPot(walkB(128, teen), teen) },
  { t: s(23.9), ...holdPot(atStove, teen, STOVE_POT) },
  { t: s(24.15), ...stand(TEEN_PLAN + 1, teen) },
];

// ── Adulto ──
const plates = (p: Pose): Pose => ({ ...p, la: [40, 100], ra: [55, 110] });
const adultSeat = sitChair(ADULT_SEAT);
const adultNeck = skeleton(adultSeat, 1).neck;
const toastNeck = skeleton({ ...adultSeat, torso: 18 }, 1).neck;
const behindTable = stand(ADULT_TABLE);
const reachNeck = skeleton({ ...behindTable, torso: 10 }, 1).neck;
const planA = stand(ADULT_PLAN);
const planANeck = skeleton(planA, 1).neck;
const holdPaper: Pose = {
  ...planA,
  head: 8,
  la: ik(planANeck, [PAPER[0] - PAPER_DX, PAPER[1] - 4], 1, -1),
  ra: ik(planANeck, [PAPER[0] - PAPER_DX, PAPER[1] + 4], 1, -1),
};

const adultFrames: Keyframe<Pose>[] = [
  // 1. Señala el calendario.
  { t: 0, ...planA, head: 6 },
  { t: s(0.6), ...planA, ra: [140, 150] },
  { t: s(1.6), ...planA, ra: [135, 145] },
  { t: s(2.2), ...planA, head: 6 },
  { t: s(2.6), ...planA, head: 12 },
  { t: s(3.0), ...planA, head: 4 },
  // 2. Mira cómo elige la receta.
  { t: s(4.4), ...planA, head: 8 },
  { t: s(5.6), ...planA, head: 12 },
  { t: s(6.4), ...planA, head: 6 },
  // 3. Sostiene la lista.
  { t: s(7.0), ...holdPaper },
  { t: s(10.0), ...holdPaper },
  { t: s(10.4), ...planA },
  // Va a la mesa a buscar los platos.
  { t: s(10.6), ...flip(stand(ADULT_PLAN)) },
  { t: s(10.9), ...flip(walkA(90)) },
  { t: s(11.2), ...flip(walkB(80)) },
  { t: s(11.5), ...behindTable },
  // 4. Pone los platos y espera sentado (ayuda solo si se lo piden).
  { t: s(11.8), ...plates(behindTable) },
  { t: s(12.0), ...plates(behindTable) },
  { t: s(12.6), ...behindTable, torso: 10, ra: [55, 110], la: ik(reachNeck, [60, 92], 1, 1) },
  { t: s(13.1), ...plates(behindTable) },
  { t: s(13.7), ...behindTable, torso: 10, la: [20, 30], ra: ik(reachNeck, [80, 92], 1, -1) },
  { t: s(14.2), ...behindTable },
  { t: s(14.6), ...flip(walkA(58)) },
  { t: s(15.0), ...flip(walkB(46)) },
  { t: s(15.4), ...stand(ADULT_SEAT) },
  { t: s(15.55), ...halfSit(ADULT_SEAT, 1, 1, 0.4) },
  { t: s(15.7), ...halfSit(ADULT_SEAT, 1, 1) },
  { t: s(15.9), ...adultSeat },
  { t: s(17.0), ...adultSeat, head: 8 },
  // 5. Comen juntos y brindan.
  { t: s(18.4), ...adultSeat },
  { t: s(18.8), ...adultSeat, ra: ik(adultNeck, [GLASS_A[0], GLASS_A[1] - 2], 1, -1) },
  { t: s(19.3), ...adultSeat, torso: 18, ra: ik(toastNeck, [71, 78], 1, -1) },
  { t: s(20.4), ...adultSeat, torso: 18, ra: ik(toastNeck, [71, 78], 1, -1) },
  { t: s(20.9), ...adultSeat, ra: ik(adultNeck, [GLASS_A[0], GLASS_A[1] - 2], 1, -1) },
  { t: s(21.3), ...adultSeat },
  { t: s(22.0), ...adultSeat },
  // Se levanta y vuelve.
  { t: s(22.2), ...halfSit(ADULT_SEAT, 1, 1) },
  { t: s(22.35), ...halfSit(ADULT_SEAT, 1, 1, 0.4) },
  { t: s(22.5), ...stand(ADULT_SEAT) },
  { t: s(22.8), ...walkA(49) },
  { t: s(23.1), ...walkB(62) },
  { t: s(23.4), ...walkA(75) },
  { t: s(23.7), ...walkB(88) },
  { t: s(24.0), ...planA },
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
    const sk = skeleton(poseAt(frames, t), scale);
    const p =
      hand === 'both'
        ? [(sk.handL[0] + sk.handR[0]) / 2, (sk.handL[1] + sk.handR[1]) / 2]
        : sk[hand];
    return { t, x: p[0]! + dx, y: p[1]! + dy, o: 1 };
  });
}
/** Lo mismo, pero aparece y desaparece en los extremos. */
const carriedFading = (...args: Parameters<typeof carried>) =>
  carried(...args).map((f, i, all) => (i === 0 || i === all.length - 1 ? { ...f, o: 0 } : f));

const potFrames: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: STOVE_POT[0], y: STOVE_POT[1] },
  { t: s(16.0), x: STOVE_POT[0], y: STOVE_POT[1] },
  ...carried(teenFrames, teen, 'both', s(16.05), s(17.5), 0, 3),
  { t: s(22.7), x: TABLE_POT[0], y: TABLE_POT[1] },
  ...carried(teenFrames, teen, 'both', s(22.75), s(23.9), 0, 3),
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

/** Visible entre `from` y `to` (en segundos, con fundido corto). */
const show = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.25), x, y, o: 1 },
  { t: s(to), x, y, o: 1 },
  { t: s(to + 0.25), x, y, o: 0 },
];

/** Un plato: aparece en las manos del adulto, queda en la mesa (con comida cuando llega la olla). */
function plate(hand: 'handL' | 'handR', place: number, x: number, dy: number): ShapeElement[] {
  const frames: Keyframe<Partial<Motion>>[] = [
    { t: 0, x, y: 95.5, o: 0 },
    ...carried(adultFrames, 1, hand, s(11.5), s(place), 0, dy).map((f, i) => ({
      ...f,
      o: Math.min(1, i / 5),
    })),
    { t: s(place + 0.1), x, y: 95.5, o: 1 },
    { t: s(22.4), x, y: 95.5, o: 1 },
    { t: s(22.8), x, y: 95.5, o: 0 },
  ];
  return [
    { kind: 'ellipse', rx: 6.5, ry: 1.8, fill: 'cream', stroke: 'muted', sw: 1, frames },
    { kind: 'ellipse', rx: 3.5, ry: 1.4, fill: 'sun', frames: show(x, 93.8, 17.6, 22.2) },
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
      { t: s(18.8), x: at[0], y: at[1] },
      ...carried(frames, scale, hand, s(18.85), s(20.9), 0, -1).map(({ o: _o, ...f }) => f),
      { t: s(20.95), x: at[0], y: at[1] },
    ],
  };
}

// La lista: el papel en las manos del adulto y los renglones que va escribiendo el adolescente.
const paperFrames = carriedFading(adultFrames, 1, 'both', s(6.8), s(10.4), PAPER_DX, 0);
const listLine = (dy: number, from: number): ShapeElement[] => {
  const frames = paperFrames.map((f) => ({ ...f, o: f.t >= s(from) ? f.o : 0 }));
  return [
    { kind: 'path', d: `M-4 ${dy} H5`, fill: 'none', stroke: 'muted', sw: 1.4, frames },
    {
      kind: 'path',
      d: `M-7.5 ${dy - 0.3} L-6.3 ${dy + 1} L-4.8 ${dy - 1.4}`,
      fill: 'none',
      stroke: 'leaf',
      sw: 1.1,
      frames,
    },
  ];
};

// Dos semanas de cuadraditos.
const dayBoxes = Array.from({ length: 14 }, (_, i) => {
  const x = -12 + (i % 7) * 4;
  const y = i < 7 ? -2.5 : 3;
  return `M${x - 1.5} ${y} h3 v3 h-3 Z`;
}).join(' ');

const scene: Scene = {
  duration: DURATION,
  still: 0.81,
  bg: 'coral',
  // Eligen el día · elige la receta · hacen la lista · cocina · comen y agradecen.
  chapters: [
    { from: 0, to: s(3.4) },
    { from: s(3.4), to: s(7.0) },
    { from: s(7.0), to: s(10.4) },
    { from: s(12.0), to: s(16.0) },
    { from: s(18.2), to: s(21.8) },
  ],
  elements: [
    // Lámpara sobre la mesa.
    { kind: 'line', x2: 0, y2: 20, stroke: 'muted', sw: 1.2, frames: [{ t: 0, x: 70, y: 10 }] },
    { kind: 'path', d: 'M-8 6 L-4 0 H4 L8 6 Z', fill: 'sun', frames: [{ t: 0, x: 70, y: 30 }] },
    // El calendario de la semana, con el día elegido marcado.
    {
      kind: 'rect',
      w: 34,
      h: 22,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [{ t: 0, ...CALENDAR }],
    },
    {
      kind: 'rect',
      w: 34,
      h: 5,
      r: 1.5,
      fill: 'coral',
      frames: [{ t: 0, x: CALENDAR.x, y: CALENDAR.y - 8.5 }],
    },
    { kind: 'path', d: dayBoxes, fill: 'muted', frames: [{ t: 0, ...CALENDAR }] },
    {
      kind: 'circle',
      r: 3.8,
      fill: 'none',
      stroke: 'coral',
      sw: 1.5,
      frames: [
        { t: 0, x: DAY[0], y: DAY[1], o: 0, s: 1.8 },
        { t: s(1.7), x: DAY[0], y: DAY[1], o: 0, s: 1.8 },
        { t: s(2.0), x: DAY[0], y: DAY[1], o: 1, s: 1 },
        { t: s(22.4), x: DAY[0], y: DAY[1], o: 1, s: 1 },
        { t: s(22.8), x: DAY[0], y: DAY[1], o: 0, s: 1 },
      ],
    },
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
    ...plate('handL', 12.6, 59, -2),
    ...plate('handR', 13.7, 81, -3.5),
    glass(adultFrames, 1, 'handR', GLASS_A),
    // La lista que escriben juntos.
    {
      kind: 'rect',
      w: 15,
      h: 19,
      r: 1.5,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: paperFrames,
    },
    ...listLine(-5, 7.9),
    ...listLine(0, 8.8),
    ...listLine(5, 9.7),
    // La olla con su vapor y la cuchara.
    steam(STOVE_POT, -3, [[s(12.0), s(16.0)]]),
    steam(STOVE_POT, 3, [[s(12.6), s(16.0)]]),
    steam(TABLE_POT, 0, [[s(17.6), s(22.0)]]),
    {
      kind: 'line',
      x2: 3,
      y2: 10,
      stroke: 'wood',
      sw: 1.6,
      frames: [
        { t: 0, x: STOVE_POT[0] - 4, y: 86, o: 0 },
        { t: s(11.8), x: STOVE_POT[0] - 4, y: 86, o: 0 },
        ...carried(teenFrames, teen, 'handR', s(12.0), s(15.75), 0, 0),
        { t: s(15.9), x: STOVE_POT[0] - 4, y: 86, o: 0 },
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
    // El libro de recetas y lo que elige (globo con un plato humeante).
    {
      kind: 'path',
      d: 'M0 -4 L-7 -6 L-7 5 L0 7 L7 5 L7 -6 Z M0 -4 L0 7',
      fill: 'cream',
      stroke: 'violet',
      sw: 1.3,
      frames: carriedFading(teenFrames, teen, 'both', s(3.3), s(7.1), 0, -2),
    },
    {
      kind: 'circle',
      r: 1.6,
      fill: 'cream',
      stroke: 'violet',
      sw: 1,
      frames: show(147, 61, 4.6, 6.6),
    },
    {
      kind: 'circle',
      r: 2.4,
      fill: 'cream',
      stroke: 'violet',
      sw: 1,
      frames: show(150, 55, 4.7, 6.6),
    },
    {
      kind: 'circle',
      r: 11,
      fill: 'cream',
      stroke: 'violet',
      sw: 1.4,
      frames: show(156, 42, 4.8, 6.6),
    },
    {
      kind: 'path',
      d: 'M-6 0 Q-6 6 0 6 Q6 6 6 0 Z',
      fill: 'sky',
      stroke: 'night',
      sw: 1,
      frames: show(156, 44, 4.8, 6.6),
    },
    {
      kind: 'path',
      d: 'M-2 -2 Q-3.5 -4 -2 -6 M2 -2 Q0.5 -4 2 -6',
      fill: 'none',
      stroke: 'muted',
      sw: 1.1,
      frames: show(156, 44, 4.8, 6.6),
    },
    // El lápiz del adolescente.
    {
      kind: 'line',
      x2: 3,
      y2: -6,
      stroke: 'sun',
      sw: 2,
      frames: carriedFading(teenFrames, teen, 'handR', s(7.0), s(10.2), 0, 0),
    },
    // Chispitas del brindis y el agradecimiento.
    {
      kind: 'path',
      d: 'M-6 -4 L-3 -2 M0 -7 V-3.5 M6 -4 L3 -2',
      fill: 'none',
      stroke: 'sun',
      sw: 1.4,
      frames: show(74, 72, 19.3, 20.3),
    },
    { kind: 'text', text: '¡gracias!', size: 10, fill: 'coral', frames: show(72, 54, 19.4, 21.2) },
  ],
};

export default scene;
