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

// Arrullo antes de dormir: el adulto apaga el celular, la tele y baja la luz; le cambia el pañal
// y le pone el pijama al bebé en la cuna; lo mece en brazos cantando bajito y lo vuelve a acostar
// boca arriba.
const baby = 0.55;
const D = 19.4; // segundos por vuelta
const at = (sec: number) => sec / D;

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de un brazo para que la mano llegue a `target` (codo hacia `bend`). */
function ik(root: [number, number], target: [number, number], bend: 1 | -1): Limb {
  const [l1, l2] = [BODY.upperArm, BODY.forearm];
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: [number, number] = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

// ── Lugares ──
const PHONE: [number, number] = [40, 91];
const TV: [number, number] = [24, 82];
const LAMP: [number, number] = [49, 80];
const HIP: [number, number] = [152, 107]; // cadera del bebé en la cuna

// ── Adulto ──
const DESK_X = 62;
/** Inclinado hacia la cómoda, con la mano izquierda en `target`. */
const touch = (target: [number, number]): Pose => {
  const p: Pose = { ...stand(DESK_X), torso: -20, head: -10 };
  return { ...p, la: ik(skeleton(p).neck, target, 1) };
};
// Adulto meciendo: se balancea de un lado al otro con el bebé en brazos.
const rockL: Pose = { ...stand(108), torso: -5, la: [-27, 33], ra: [20, 56], head: 8 };
const rockR: Pose = { ...stand(108), torso: 5, la: [-32, 43], ra: [31, 34], head: 14 };
// Un paso hacia la cuna (y de vuelta), sin soltar al bebé.
const step: Pose = { ...walkA(115), torso: 5, la: rockR.la, ra: rockR.ra, head: 14 };
// Agachado sobre la cuna, con las manos debajo del bebé.
const lay: Pose = {
  x: 122,
  y: 103,
  torso: 58,
  head: 10,
  la: [-14, 44],
  ra: [30, 41],
  ll: [20, -45],
  rl: [25, -40],
};
const LAY_NECK = skeleton(lay).neck;
/** Agachado sobre la cuna con las manos en `l` y `r`. */
const tend = (l: [number, number], r: [number, number]): Pose => ({
  ...lay,
  la: ik(LAY_NECK, l, 1),
  ra: ik(LAY_NECK, r, -1),
});
const watch: Pose = { ...stand(122), torso: 8, head: 18, la: [-10, -5], ra: [20, 10] };

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...stand(66) },
  // Apaga el celular, la tele y baja la luz.
  { t: at(0.4), ...touch([PHONE[0] + 1, PHONE[1] - 2]) },
  { t: at(0.8), ...touch([PHONE[0] + 1, PHONE[1] - 2]) },
  { t: at(1.2), ...touch([TV[0] + 6, TV[1]]) },
  { t: at(1.6), ...touch([TV[0] + 6, TV[1]]) },
  { t: at(2.0), ...touch([LAMP[0], LAMP[1] + 3]) },
  { t: at(2.4), ...touch([LAMP[0], LAMP[1] + 3]) },
  { t: at(2.8), ...stand(64), head: 10 },
  { t: at(3.4), ...stand(64), head: 10 },
  // Va a la cuna, le cambia el pañal y le pone el pijama.
  { t: at(3.7), ...walkA(78) },
  { t: at(4.0), ...walkB(92) },
  { t: at(4.3), ...walkA(106) },
  { t: at(4.6), ...stand(116), torso: 20 },
  { t: at(5.0), ...tend([157, 106], [151, 104]) },
  { t: at(5.4), ...tend([157, 106], [148, 93]) },
  { t: at(5.7), ...tend([157, 106], [142, 92]) },
  { t: at(6.0), ...tend([157, 106], [148, 96]) },
  { t: at(6.4), ...tend([157, 106], [151, 105]) },
  { t: at(6.7), ...tend([160, 98], [154, 98]) },
  { t: at(7.1), ...tend([163, 104], [158, 104]) },
  { t: at(7.5), ...tend([161, 103], [156, 103]) },
  { t: at(7.9), ...tend([164, 104], [159, 104]) },
  { t: at(8.6), ...lay },
  // Lo levanta y lo mece cantando.
  { t: at(9.1), ...step },
  { t: at(9.5), ...rockL },
  { t: at(10.4), ...rockR },
  { t: at(11.3), ...rockL },
  { t: at(12.2), ...rockR },
  { t: at(13.1), ...rockL },
  { t: at(13.4), ...rockL },
  // Lo acuesta boca arriba y lo mira dormirse.
  { t: at(13.8), ...step },
  { t: at(14.3), ...lay },
  { t: at(14.8), ...lay, la: [-35, 20], ra: [0, 30] },
  { t: at(15.3), ...watch },
  { t: at(18.0), ...watch },
  // Vuelve a la cómoda (vuelta al principio).
  { t: at(18.3), ...flip(walkA(108)) },
  { t: at(18.6), ...flip(walkB(94)) },
  { t: at(18.9), ...flip(walkA(80)) },
  { t: at(19.2), ...stand(66) },
];

// ── Bebé: despierto en la cuna, en brazos y otra vez en la cuna ──
const inCrib: Pose = {
  x: HIP[0],
  y: HIP[1],
  torso: 90,
  head: -10,
  la: [70, 100],
  ra: [80, 110],
  ll: [-100, -80],
  rl: [-96, -84],
};
const kick: Pose = { ...inCrib, la: [110, 150], ra: [60, 90], ll: [-115, -95], rl: [-90, -70] };
const heldL: Pose = {
  x: 105,
  y: 89,
  torso: 79,
  head: -10,
  la: [60, 100],
  ra: [70, 110],
  ll: [-70, -10],
  rl: [-60, -5],
};
const heldR: Pose = { ...heldL, x: 111, y: 87, torso: 100 };
const carried: Pose = { ...heldR, x: 118 };
const babyFrames: Keyframe<Pose>[] = [
  { t: 0, ...inCrib },
  { t: at(0.8), ...kick },
  { t: at(1.6), ...inCrib },
  { t: at(2.4), ...kick },
  { t: at(3.2), ...inCrib },
  { t: at(4.0), ...kick },
  { t: at(4.8), ...inCrib },
  { t: at(8.6), ...inCrib },
  { t: at(9.1), ...carried },
  { t: at(9.5), ...heldL },
  { t: at(10.4), ...heldR },
  { t: at(11.3), ...heldL },
  { t: at(12.2), ...heldR },
  { t: at(13.1), ...heldL },
  { t: at(13.4), ...heldL },
  { t: at(13.8), ...carried },
  { t: at(14.3), ...inCrib },
];

/** Cuadros de algo pegado al bebé: la cadera (pañal) o el pecho (pijama). */
function onBaby(part: 'hip' | 'chest', from: number, to: number): Keyframe<Partial<Motion>>[] {
  const n = Math.round((to - from) / 0.1);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const s = skeleton(poseAt(babyFrames, t), baby);
    const rot = deg(Math.atan2(s.neck[1] - s.hip[1], s.neck[0] - s.hip[0]));
    const p =
      part === 'hip'
        ? s.hip
        : ([(s.hip[0] + s.neck[0]) / 2, (s.hip[1] + s.neck[1]) / 2] as [number, number]);
    return { t, x: p[0], y: p[1], rot };
  });
}
/** Dónde está la mano derecha del adulto, cuadro a cuadro. */
function inHand(from: number, to: number): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.1));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const p = skeleton(poseAt(adultFrames, t)).handR;
    return { t, x: p[0], y: p[1] + 1, rot: 0, o: 1 };
  });
}
const withOpacity = (frames: Keyframe<Partial<Motion>>[], o: number) =>
  frames.map((f) => ({ ...f, o }));

/** Una nota que sube despacio desde la boca del adulto. */
const note = (delay: number, dx: number): ShapeElement => ({
  kind: 'path',
  d: 'M-2.6 0 a2.6 2 0 1 0 5.2 0 a2.6 2 0 1 0 -5.2 0 M2.6 0 V-9 L6.5 -6.5',
  fill: 'violet',
  stroke: 'violet',
  sw: 1.4,
  frames: [
    { t: 0, x: 98, y: 56, o: 0, s: 0.6 },
    { t: at(delay), x: 98, y: 56, o: 0, s: 0.6 },
    { t: at(delay + 0.5), x: 92 + dx, y: 46, o: 0.9, s: 0.9 },
    { t: at(delay + 1.6), x: 86 + dx, y: 30, o: 0, s: 1 },
  ],
});
/** Una "z" que sube desde la cuna. */
const zz = (delay: number, size: number): ShapeElement => ({
  kind: 'text',
  text: 'z',
  size,
  fill: 'violet',
  frames: [
    { t: 0, x: 174, y: 98, o: 0 },
    { t: at(delay), x: 174, y: 98, o: 0 },
    { t: at(delay + 0.4), x: 177, y: 88, o: 1 },
    { t: at(delay + 1.2), x: 181, y: 76, o: 0 },
  ],
});

/** Encendido hasta `off` y de nuevo al final de la vuelta. */
const light = (x: number, y: number, off: number, on = 1): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: on },
  { t: at(off), x, y, o: on },
  { t: at(off + 0.3), x, y, o: 0 },
  { t: at(18.9), x, y, o: 0 },
  { t: at(19.3), x, y, o: on },
];
const still = (x: number, y: number): Keyframe<Partial<Motion>>[] => [{ t: 0, x, y }];

// Barrotes del frente de la cuna (van delante del bebé).
const bars: ShapeElement[] = [138, 144, 150, 156, 162, 168, 174, 180].map((x) => ({
  kind: 'line',
  x2: 0,
  y2: 20,
  stroke: 'wood',
  sw: 1.4,
  frames: still(x, 93),
}));

const scene: Scene = {
  duration: D * 1000,
  still: at(11.3),
  bg: 'sky',
  chapters: [
    { from: 0, to: at(3.4) },
    { from: at(3.4), to: at(8.6) },
    { from: at(8.6), to: at(13.4) },
    { from: at(13.4), to: at(18.0) },
  ],
  elements: [
    // Ventana de noche, con la luna y dos estrellas.
    { kind: 'rect', w: 40, h: 34, r: 2, fill: 'night', frames: still(46, 48) },
    {
      kind: 'path',
      d: 'M1.5 -5 A5.5 5.5 0 1 0 1.5 5 A4 4 0 1 1 1.5 -5 Z',
      fill: 'sun',
      frames: still(38, 42),
    },
    {
      kind: 'circle',
      r: 1.2,
      fill: 'white',
      frames: [
        { t: 0, x: 56, y: 38, o: 1 },
        { t: 0.5, x: 56, y: 38, o: 0.3 },
      ],
    },
    {
      kind: 'circle',
      r: 1,
      fill: 'white',
      frames: [
        { t: 0, x: 60, y: 55, o: 0.3 },
        { t: 0.5, x: 60, y: 55, o: 1 },
      ],
    },
    {
      kind: 'path',
      d: 'M-20 -17 H20 V17 H-20 Z M0 -17 V17',
      fill: 'none',
      stroke: 'wood',
      sw: 2.2,
      frames: still(46, 48),
    },
    // Cómoda con la tele, el velador y el celular.
    { kind: 'circle', r: 15, fill: 'sun', frames: light(LAMP[0], LAMP[1] + 2, 2.2, 0.35) },
    { kind: 'rect', w: 46, h: 34, r: 2, fill: 'wood', frames: still(33, 113) },
    {
      kind: 'path',
      d: 'M-19 -2 H19 M-4 -9 H4 M-4 6 H4',
      fill: 'none',
      stroke: 'cream',
      sw: 1.2,
      frames: still(33, 113),
    },
    { kind: 'line', x2: 0, y2: 6, stroke: 'ink', sw: 2, frames: still(TV[0], TV[1] + 8) },
    { kind: 'rect', w: 24, h: 16, r: 2, fill: 'night', frames: still(TV[0], TV[1]) },
    { kind: 'rect', w: 20, h: 12, r: 1, fill: 'sky', frames: light(TV[0], TV[1], 1.4) },
    { kind: 'line', x2: 0, y2: 14, stroke: 'ink', sw: 1.6, frames: still(LAMP[0], LAMP[1] + 2) },
    { kind: 'poly', points: '-6,4 6,4 3,-4 -3,-4', fill: 'sun', frames: still(LAMP[0], LAMP[1]) },
    { kind: 'rect', w: 5, h: 8, r: 1, fill: 'night', frames: still(PHONE[0], PHONE[1]) },
    { kind: 'rect', w: 3.2, h: 5.6, r: 0.6, fill: 'sky', frames: light(PHONE[0], PHONE[1], 0.6) },
    // Cuna: patas, colchón y baranda.
    { kind: 'line', x2: 0, y2: 40, stroke: 'wood', sw: 2.6, frames: still(132, 90) },
    { kind: 'line', x2: 0, y2: 40, stroke: 'wood', sw: 2.6, frames: still(186, 90) },
    { kind: 'rect', w: 52, h: 4, r: 1.5, fill: 'cream', frames: still(159, 111) },
    { kind: 'figure', color: 'mint', scale: baby, frames: babyFrames },
    // Pijama (aparece en el pecho) y pañales: el viejo sale y entra uno nuevo.
    {
      kind: 'rect',
      w: 15,
      h: 5.5,
      r: 2.5,
      fill: 'violet',
      frames: [
        ...withOpacity(onBaby('chest', 0, 6.8), 0),
        ...withOpacity(onBaby('chest', 7.2, 18.4), 1),
        ...withOpacity(onBaby('chest', 18.8, 19.3), 0),
      ],
    },
    {
      kind: 'rect',
      w: 6,
      h: 6,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 0.8,
      frames: [
        ...withOpacity(onBaby('hip', 0, 5.0), 1),
        ...inHand(5.1, 5.6),
        { ...inHand(5.8, 5.9)[0]!, o: 0 },
        { t: at(18.9), x: HIP[0], y: HIP[1], rot: 0, o: 0 },
        { t: at(19.3), x: HIP[0], y: HIP[1], rot: 0, o: 1 },
      ],
    },
    {
      kind: 'rect',
      w: 6,
      h: 6,
      r: 2,
      fill: 'white',
      stroke: 'sky',
      sw: 0.8,
      frames: [
        { t: 0, x: HIP[0], y: HIP[1], o: 0 },
        { ...inHand(5.8, 5.9)[0]!, o: 0 },
        ...inHand(6.0, 6.3),
        ...withOpacity(onBaby('hip', 6.4, 18.6), 1),
        ...withOpacity(onBaby('hip', 18.9, 19.0), 0),
      ],
    },
    // La mantita: lo envuelve en brazos y lo tapa en la cuna.
    {
      kind: 'ellipse',
      rx: 9,
      ry: 4.5,
      fill: 'sun',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, x: 118, y: 89, rot: 5, o: 0 },
        { t: at(9.0), x: 118, y: 89, rot: 5, o: 0 },
        { t: at(9.3), x: 110, y: 90, rot: 0, o: 1 },
        ...[9.5, 10.4, 11.3, 12.2, 13.1].map((sec, i) =>
          i % 2 === 0
            ? { t: at(sec), x: 101, y: 92, rot: -20 }
            : { t: at(sec), x: 107, y: 89, rot: 5 },
        ),
        { t: at(13.4), x: 101, y: 92, rot: -20 },
        { t: at(13.8), x: 114, y: 89, rot: 5 },
        { t: at(14.3), x: 145, y: 107, rot: 0, o: 1 },
        { t: at(18.4), x: 145, y: 107, rot: 0, o: 1 },
        { t: at(18.8), x: 145, y: 107, rot: 0, o: 0 },
      ],
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    ...bars,
    { kind: 'line', x2: 54, y2: 0, stroke: 'wood', sw: 2.4, frames: still(132, 93) },
    { kind: 'line', x2: 54, y2: 0, stroke: 'wood', sw: 2.4, frames: still(132, 113) },
    note(9.8, 0),
    note(10.9, -5),
    note(12.0, 3),
    zz(15.4, 8),
    zz(16.6, 10),
    // La pieza en penumbra cuando se apagan las luces.
    {
      kind: 'rect',
      w: 200,
      h: 150,
      r: 18,
      fill: 'night',
      frames: [
        { t: 0, x: 100, y: 75, o: 0 },
        { t: at(2.2), x: 100, y: 75, o: 0 },
        { t: at(2.6), x: 100, y: 75, o: 0.12 },
        { t: at(18.9), x: 100, y: 75, o: 0.12 },
        { t: at(19.3), x: 100, y: 75, o: 0 },
      ],
    },
  ],
};

export default scene;
