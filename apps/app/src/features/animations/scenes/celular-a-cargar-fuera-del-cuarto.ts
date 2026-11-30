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

// El celular carga fuera del cuarto: el adulto y el adolescente eligen la mesita del pasillo como
// lugar de carga, acuerdan la hora (chocan las manos bajo el reloj) y a esa hora dejan cada uno su
// celular cargando (aparece el rayito); el adolescente pone el despertador en el estante del
// cuarto y lee en la cama mientras el adulto le dice buenas noches desde la puerta. A la mañana
// suena el despertador y vuelven a buscar los celulares.
const teen = 0.85;
const DURATION = 26000;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
const TEEN_HOME = 46;
const ADULT_HOME = 62;
// Mientras eligen el lugar y acuerdan la hora, el adulto queda un paso más atrás (para que se vean
// los gestos de los dos).
const ADULT_BACK = 80;
const BED_X = 132;
const ALARM_SPOT = 160;
const DOOR = 98;
const PHONE_T: [number, number] = [28, 95.5];
const PHONE_A: [number, number] = [37, 95.5];
const ALARM: [number, number] = [176, 86];
const NIGHT = [17.0, 21.6] as const;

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

/** Camina de `x0` a `x1` entre `t0` y `t1` (en segundos), mirando hacia donde va. */
function walk(x0: number, x1: number, t0: number, t1: number, steps: number, scale: number) {
  return Array.from({ length: steps - 1 }, (_, i) => {
    const p = i + 1;
    const pose = (p % 2 === 1 ? walkA : walkB)(x0 + ((x1 - x0) * p) / steps, scale);
    return { t: s(t0 + ((t1 - t0) * p) / steps), ...(x1 < x0 ? flip(pose) : pose) };
  });
}

// Chocan las manos para cerrar el acuerdo, a la altura de la cabeza del adolescente.
const FIVE: [number, number] = [62, 62];
const teenFace = stand(TEEN_HOME, teen);
const teenFive: Pose = {
  ...teenFace,
  head: 6,
  la: ik(skeleton(teenFace, teen).neck, [FIVE[0] - 1, FIVE[1]], teen, 1),
};
const adultFace = atTable(ADULT_BACK, 1);
const adultFive: Pose = {
  ...adultFace,
  head: -8,
  la: ik(skeleton(adultFace, 1).neck, [FIVE[0] + 1, FIVE[1]], 1, -1),
};
// El adulto señala la mesita: "acá cargamos".
const adultPoint: Pose = { ...atTable(ADULT_BACK, 1), la: [-70, -82] };

// ── Adolescente ──
const seated: Pose = {
  ...sitChair(BED_X, teen),
  head: 12,
  la: [-39, -120],
  ra: [-20, -121],
  ll: [-88, 0],
  rl: [-92, -2],
};
const alarmBase = stand(ALARM_SPOT, teen);
const alarmNeck = skeleton(alarmBase, teen).neck;
const setAlarm = (dy: number): Pose => ({
  ...alarmBase,
  head: -8,
  ra: ik(alarmNeck, [ALARM[0] - 4, ALARM[1] + 2 + dy], teen, -1),
});
const teenFrames: Keyframe<Pose>[] = [
  // 1. Eligen el lugar.
  { t: 0, ...atTable(TEEN_HOME, teen) },
  { t: s(1.2), ...atTable(TEEN_HOME, teen), head: -14 },
  { t: s(1.8), ...atTable(TEEN_HOME, teen) },
  { t: s(2.4), ...atTable(TEEN_HOME, teen), head: -14 },
  { t: s(3.2), ...atTable(TEEN_HOME, teen) },
  // 2. Acuerdan la hora y chocan las manos.
  { t: s(3.8), ...teenFace, head: 6 },
  { t: s(4.8), ...teenFive },
  {
    t: s(5.3),
    ...teenFive,
    la: ik(skeleton(teenFace, teen).neck, [FIVE[0] - 2, FIVE[1] - 2], teen, 1),
  },
  { t: s(5.8), ...teenFace, head: -6 },
  { t: s(6.6), ...atTable(TEEN_HOME, teen) },
  // 3. Deja el celular cargando.
  { t: s(7.3), ...atTable(TEEN_HOME, teen) },
  { t: s(7.8), ...atTable(TEEN_HOME, teen, PHONE_T) },
  { t: s(8.2), ...flip(stand(TEEN_HOME, teen)) },
  { t: s(10.4), ...flip(stand(TEEN_HOME, teen)) },
  // Va al cuarto.
  { t: s(10.7), ...stand(TEEN_HOME, teen) },
  ...walk(TEEN_HOME, ALARM_SPOT, 10.7, 13.0, 8, teen),
  { t: s(13.0), ...alarmBase },
  // 4. Pone el despertador.
  { t: s(13.5), ...setAlarm(0) },
  { t: s(14.0), ...setAlarm(-1.5) },
  { t: s(14.5), ...setAlarm(0) },
  { t: s(15.0), ...setAlarm(-1.5) },
  { t: s(15.5), ...setAlarm(0) },
  { t: s(16.0), ...alarmBase },
  // Se sienta en la cama.
  { t: s(16.3), ...flip(stand(ALARM_SPOT, teen)) },
  ...walk(ALARM_SPOT, BED_X, 16.3, 17.2, 3, teen),
  { t: s(17.2), ...flip(stand(BED_X, teen)) },
  { t: s(17.35), ...halfSit(BED_X, teen, 0.4) },
  { t: s(17.5), ...halfSit(BED_X, teen, 1) },
  { t: s(17.7), ...seated, head: 0, la: [-30, -70], ra: [-20, -60] },
  // 5. Lee antes de dormir.
  { t: s(18.0), ...seated },
  { t: s(19.8), ...seated, head: 16 },
  { t: s(21.6), ...seated },
  // A la mañana suena el despertador: se levanta y va a buscar el celular.
  { t: s(22.4), ...seated, head: -4 },
  { t: s(22.6), ...halfSit(BED_X, teen, 1) },
  { t: s(22.75), ...halfSit(BED_X, teen, 0.4) },
  { t: s(22.9), ...flip(stand(BED_X, teen)) },
  ...walk(BED_X, TEEN_HOME, 22.9, 25.0, 6, teen),
  { t: s(25.0), ...flip(stand(TEEN_HOME, teen)) },
  { t: s(25.4), ...atTable(TEEN_HOME, teen, PHONE_T) },
];

// ── Adulto ──
const waveArm = (ra: Limb): Pose => ({ ...stand(DOOR), head: 8, ra });
const adultFrames: Keyframe<Pose>[] = [
  // 1. Da un paso atrás y señala la mesita.
  { t: 0, ...atTable(ADULT_HOME, 1) },
  { t: s(0.3), ...flip(walkA(71)) },
  { t: s(0.6), ...atTable(ADULT_BACK, 1) },
  { t: s(1.0), ...adultPoint },
  { t: s(1.8), ...adultPoint, la: [-75, -88] },
  { t: s(2.6), ...adultPoint },
  { t: s(3.1), ...atTable(ADULT_BACK, 1) },
  // 2. Acuerdan la hora.
  { t: s(3.8), ...adultFace, head: -10 },
  { t: s(4.8), ...adultFive },
  {
    t: s(5.3),
    ...adultFive,
    la: ik(skeleton(adultFace, 1).neck, [FIVE[0] - 1, FIVE[1] - 2], 1, -1),
  },
  { t: s(5.8), ...adultFace },
  { t: s(6.6), ...atTable(ADULT_BACK, 1) },
  // 3. Deja su celular (adultos incluidos).
  { t: s(7.6), ...atTable(ADULT_BACK, 1) },
  { t: s(7.95), ...flip(walkB(71)) },
  { t: s(8.3), ...atTable(ADULT_HOME, 1) },
  { t: s(8.7), ...atTable(ADULT_HOME, 1, PHONE_A) },
  { t: s(9.0), ...flip(stand(ADULT_HOME)) },
  { t: s(10.4), ...flip(stand(ADULT_HOME)) },
  // Va a la puerta del cuarto.
  { t: s(10.9), ...stand(ADULT_HOME) },
  ...walk(ADULT_HOME, DOOR, 10.9, 12.4, 3, 1),
  { t: s(12.4), ...stand(DOOR) },
  { t: s(17.6), ...stand(DOOR), head: 8 },
  // 5. Buenas noches desde la puerta.
  { t: s(18.0), ...waveArm([140, 170]) },
  { t: s(18.4), ...waveArm([125, 150]) },
  { t: s(18.8), ...waveArm([140, 170]) },
  { t: s(19.2), ...waveArm([125, 150]) },
  { t: s(19.7), ...stand(DOOR), head: 8 },
  { t: s(22.9), ...stand(DOOR) },
  { t: s(23.2), ...flip(stand(DOOR)) },
  ...walk(DOOR, ADULT_HOME, 23.2, 24.7, 3, 1),
  { t: s(24.7), ...flip(stand(ADULT_HOME)) },
  { t: s(25.5), ...atTable(ADULT_HOME, 1, PHONE_A) },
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
    const sk = skeleton(poseAt(frames, t), scale);
    const p =
      hand === 'both'
        ? [(sk.handL[0] + sk.handR[0]) / 2, (sk.handL[1] + sk.handR[1]) / 2]
        : sk[hand];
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
    ...carried(frames, scale, 'handR', 0, s(put), 3),
    { t: s(put + 0.1), x: on[0], y: on[1] },
    { t: s(pick), x: on[0], y: on[1] },
    ...carried(frames, scale, 'handR', s(pick + 0.1), 0.996, 3),
  ];
  const bolt: Keyframe<Partial<Motion>>[] = [
    { t: 0, x: on[0], y: 85, o: 0, s: 0.5 },
    { t: s(put + 0.2), x: on[0], y: 85, o: 0, s: 0.5 },
    { t: s(put + 0.9), x: on[0], y: 85, o: 1, s: 1 },
    { t: s(pick - 0.6), x: on[0], y: 85, o: 1, s: 1 },
    { t: s(pick - 0.2), x: on[0], y: 85, o: 0, s: 0.5 },
  ];
  return [
    { kind: 'rect', w: 5.5, h: 9.5, r: 1.2, fill: 'sky', stroke: 'night', sw: 1.4, frames: motion },
    { kind: 'poly', points: '1,-5 -2.5,0.5 0,0.5 -1,5 2.5,-0.8 0,-0.8', fill: 'sun', frames: bolt },
  ];
}

/** Visible entre `from` y `to` (en segundos), con fundido de medio segundo. */
const show = (
  x: number,
  y: number,
  from: number,
  to: number,
  o = 1,
): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.5), x, y, o },
  { t: s(to), x, y, o },
  { t: s(to + 0.5), x, y, o: 0 },
];
const day = (x: number, y: number): Keyframe<Partial<Motion>>[] =>
  show(x, y, NIGHT[0], NIGHT[1]).map((f) => ({ ...f, o: 1 - (f.o ?? 0) }));

/** El despertador tiembla mientras suena. */
const ringing = (x: number, y: number): Keyframe<Partial<Motion>>[] => {
  const shake = (from: number, to: number) =>
    Array.from({ length: Math.round((to - from) / 0.1) }, (_, i) => ({
      t: s(from + i * 0.1),
      x,
      y,
      rot: i % 2 ? -10 : 10,
    }));
  return [
    { t: 0, x, y, rot: 0 },
    { t: s(14.3), x, y, rot: 0 },
    ...shake(14.4, 14.9),
    { t: s(15.0), x, y, rot: 0 },
    { t: s(21.9), x, y, rot: 0 },
    ...shake(22.0, 22.9),
    { t: s(23.0), x, y, rot: 0 },
  ];
};
const ringLines = (x: number, y: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(14.3), x, y, o: 0 },
  { t: s(14.4), x, y, o: 1 },
  { t: s(14.9), x, y, o: 1 },
  { t: s(15.0), x, y, o: 0 },
  { t: s(21.9), x, y, o: 0 },
  { t: s(22.0), x, y, o: 1 },
  { t: s(22.9), x, y, o: 1 },
  { t: s(23.0), x, y, o: 0 },
];

const moon = 'M1.5 -5 A5.5 5.5 0 1 0 1.5 5 A4 4 0 1 1 1.5 -5 Z';
const openBook = 'M0 -4 L-7 -6 L-7 5 L0 7 L7 5 L7 -6 Z M0 -4 L0 7';
const CLOCK = { x: 24, y: 38 };

const scene: Scene = {
  duration: DURATION,
  still: 0.76,
  bg: 'sky',
  // Eligen el lugar · acuerdan la hora · dejan los celulares · el despertador · leer en la cama.
  chapters: [
    { from: 0, to: s(3.4) },
    { from: s(3.4), to: s(7.0) },
    { from: s(7.0), to: s(10.4) },
    { from: s(13.0), to: s(16.2) },
    { from: s(17.8), to: s(21.6) },
  ],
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
    // El estante con el despertador, sobre la cabecera.
    { kind: 'rect', w: 22, h: 2.5, r: 1, fill: 'wood', frames: [{ t: 0, x: 177, y: 92.5 }] },
    {
      kind: 'path',
      d: 'M-4 -3.5 L-6.5 -6 M4 -3.5 L6.5 -6 M-3 4 L-4 6 M3 4 L4 6',
      fill: 'none',
      stroke: 'night',
      sw: 1.4,
      frames: ringing(ALARM[0], ALARM[1]),
    },
    {
      kind: 'circle',
      r: 4.8,
      fill: 'cream',
      stroke: 'night',
      sw: 1.3,
      frames: ringing(ALARM[0], ALARM[1]),
    },
    {
      kind: 'path',
      d: 'M0 0 V-3 M0 0 L2.2 1',
      fill: 'none',
      stroke: 'night',
      sw: 1,
      frames: ringing(ALARM[0], ALARM[1]),
    },
    {
      kind: 'path',
      d: 'M-8 -3 L-11 -5 M8 -3 L11 -5 M-8.5 2 L-11.5 2.5 M8.5 2 L11.5 2.5',
      fill: 'none',
      stroke: 'coral',
      sw: 1.5,
      frames: ringLines(ALARM[0], ALARM[1]),
    },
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
    // El lugar elegido: un marco alrededor de la mesita y una tilde.
    {
      kind: 'rect',
      w: 42,
      h: 40,
      r: 5,
      fill: 'none',
      stroke: 'sun',
      sw: 2,
      frames: show(27, 110, 0.6, 3.0),
    },
    {
      kind: 'path',
      d: 'M-4 0 L-1.2 3 L4.5 -3.5',
      fill: 'none',
      stroke: 'leaf',
      sw: 2.2,
      frames: show(27, 82, 1.0, 3.0),
    },
    // El reloj con la hora acordada.
    {
      kind: 'circle',
      r: 8.5,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.5,
      frames: show(CLOCK.x, CLOCK.y, 3.6, 10.2),
    },
    {
      kind: 'path',
      d: 'M0 0 V-6 M0 0 L-4.5 -2.6',
      fill: 'none',
      stroke: 'night',
      sw: 1.4,
      frames: show(CLOCK.x, CLOCK.y, 3.6, 10.2),
    },
    {
      kind: 'text',
      text: '22:00',
      size: 8,
      fill: 'muted',
      frames: show(CLOCK.x, CLOCK.y + 19, 3.6, 10.2),
    },
    // Chispitas del choque de manos.
    {
      kind: 'path',
      d: 'M-5 -3 L-8 -5 M0 -6 V-9 M5 -3 L8 -5',
      fill: 'none',
      stroke: 'sun',
      sw: 1.4,
      frames: show(FIVE[0], FIVE[1] - 3, 5.0, 5.6),
    },
    ...phone(teenFrames, teen, PHONE_T, 7.8, 25.4),
    ...phone(adultFrames, 1, PHONE_A, 8.7, 25.5),
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'violet', scale: teen, frames: teenFrames },
    // El libro del adolescente.
    {
      kind: 'path',
      d: openBook,
      fill: 'cream',
      stroke: 'violet',
      sw: 1.3,
      frames: carried(teenFrames, teen, 'both', s(17.6), s(22.4), 1)
        .map((f) => ({ ...f, s: 0.85, o: 1 }))
        .map((f, i, all) => (i === 0 || i === all.length - 1 ? { ...f, o: 0 } : f)),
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
