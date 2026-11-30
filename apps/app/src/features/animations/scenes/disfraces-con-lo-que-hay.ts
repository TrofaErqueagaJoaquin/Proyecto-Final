import {
  BODY,
  poseAt,
  skeleton,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
} from '../engine';
import { crouch, jump, sitFloor, stand, walkA, walkB } from '../poses';

// Disfraces con lo que hay: primero juntan cosas en la caja (el chico deja un pañuelo y el adulto
// tira una corona de cartón); el chico se pone el pañuelo de capa y la corona, se presenta como
// "¡Súper Rey!" y actúa su personaje mientras el adulto, sentado en el piso, aplaude.
const k = 0.7;
const DURATION = 13500;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);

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

const S = stand(140, k);
const low = crouch(148, k).y - 2.8; // agachado, con los pies en el piso
const grabCape: Pose = { ...crouch(148, k), y: low, torso: 25, ra: [24, -5] };
const grabCrown: Pose = { ...crouch(148, k), y: low, ra: [44, 11] };
/** Caminando hacia la izquierda (walkA/walkB espejados). */
const mirror = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});
// Pose de superhéroe: puño arriba y la otra mano en la cintura.
const hero: Pose = { ...stand(96, k), la: [-135, -165], ra: [60, -40] };
// Con el pañuelo colgando de la mano, en el escenario (así empieza y termina la vuelta).
const withScarf: Pose = { ...stand(96, k), ra: [30, 20] };

const kid: Keyframe<Pose>[] = [
  { t: 0, ...withScarf },
  // Lleva el pañuelo a la caja.
  { t: s(0.3), ...withScarf },
  { t: s(0.7), ...walkA(108, k), ra: [30, 20] },
  { t: s(1.1), ...walkB(121, k), ra: [30, 20] },
  { t: s(1.5), ...walkA(134, k), ra: [30, 20] },
  { t: s(1.9), ...walkB(144, k), ra: [30, 20] },
  { t: s(2.05), ...stand(147, k), ra: [30, 20] },
  { t: s(2.3), ...grabCape },
  { t: s(3.2), ...grabCape },
  // Se disfraza: capa y corona.
  { t: s(3.85), ...S, ra: [80, 165] },
  { t: s(4.45), ...S, la: [-42, 157], ra: [42, 203] },
  { t: s(5.1), ...grabCrown },
  { t: s(5.7), ...S, la: [-169, -173], ra: [169, 173] },
  { t: s(6.2), ...S, la: [-116, -212], ra: [116, 212] },
  { t: s(6.75), ...mirror(walkA(122, k)) },
  { t: s(7.25), ...mirror(walkB(102, k)) },
  { t: s(7.75), ...hero },
  { t: s(8.9), ...hero },
  // Actúa su personaje.
  { t: s(9.4), ...jump(96, k) },
  { t: s(9.9), ...hero },
  { t: s(10.4), ...jump(96, k) },
  { t: s(10.9), ...hero },
  { t: s(11.6), ...stand(96, k), torso: -40, la: [-10, -5], ra: [10, 5] },
  { t: s(12.2), ...stand(96, k) },
  { t: s(12.9), ...stand(96, k) },
];

// El adulto, sentado en el piso, tiene la corona y la tira a la caja; después mira y aplaude.
const seat = sitFloor(34);
const seatNeck = skeleton(seat, 1).neck;
const holdCrown: Pose = {
  ...seat,
  la: ik(seatNeck, [45, 104], 1, -1),
  ra: ik(seatNeck, [50, 104], 1, -1),
};
const tossUp: Pose = {
  ...seat,
  la: ik(seatNeck, [47, 79], 1, -1),
  ra: ik(seatNeck, [52, 80], 1, -1),
};
const clapOpen: Pose = { ...seat, la: [71, 137], ra: [78, 134] };
const clap: Pose = { ...seat, la: [36, 143], ra: [115, 118] };

const adult: Keyframe<Pose>[] = [
  { t: 0, ...holdCrown },
  { t: s(1.2), ...holdCrown },
  {
    t: s(1.55),
    ...holdCrown,
    la: ik(seatNeck, [42, 108], 1, -1),
    ra: ik(seatNeck, [47, 108], 1, -1),
  },
  { t: s(1.9), ...tossUp },
  { t: s(2.3), ...tossUp },
  { t: s(2.8), ...seat },
  { t: s(5.5), ...seat, head: 8 },
  { t: s(7.6), ...seat },
  ...Array.from({ length: 9 }, (_, i) => ({ t: s(8.0 + i * 0.4), ...(i % 2 ? clap : clapOpen) })),
  { t: s(12.6), ...seat },
  { t: s(13.1), ...holdCrown },
];

/** Un punto del cuerpo de una figura, cuadro a cuadro (para que lo lleve encima). */
function follow(
  frames: Keyframe<Pose>[],
  scale: number,
  from: number,
  to: number,
  place: (sk: ReturnType<typeof skeleton>, p: Pose) => Partial<Motion>,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = poseAt(frames, t);
    return { t, ...place(skeleton(p, scale), p), o: 1 };
  });
}
const inHandR = (sk: ReturnType<typeof skeleton>) => ({ x: sk.handR[0], y: sk.handR[1], rot: 0 });
const atNeck = (sk: ReturnType<typeof skeleton>, p: Pose) => ({
  x: sk.neck[0],
  y: sk.neck[1],
  rot: p.torso,
});
const onHead = (sk: ReturnType<typeof skeleton>) => ({
  x: sk.head[0],
  y: sk.head[1] - sk.headR - 0.3,
  rot: 0,
});
const lastNeck = skeleton(poseAt(kid, s(12.9)), k).neck;
const lastHead = skeleton(poseAt(kid, s(12.9)), k);
const scarfHome = skeleton(withScarf, k).handR;

const draped = { x: 160, y: 112, rot: -40 };
const inBox = { x: 164, y: 115, rot: 0 };
const crownHome = { x: 47.5, y: 100.5, rot: 0 };

const scene: Scene = {
  duration: DURATION,
  still: 0.615,
  bg: 'sun',
  // Juntan cosas · arma el personaje y le pone nombre · lo representa para la familia.
  chapters: [
    { from: 0, to: s(3.2) },
    { from: s(3.2), to: s(8.9) },
    { from: s(8.9), to: s(12.9) },
  ],
  elements: [
    // Corona de cartón: en las manos del adulto, vuela a la caja y después a la cabeza del chico.
    {
      kind: 'path',
      d: 'M-5 0 L-5 -6 L-2.5 -3 L0 -7 L2.5 -3 L5 -6 L5 0 Z',
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames: [
        { t: 0, ...crownHome, o: 1 },
        { t: s(1.2), ...crownHome, o: 1 },
        { t: s(1.55), x: 44.5, y: 104.5, rot: 0 },
        { t: s(1.9), x: 50, y: 76, rot: -20 },
        { t: s(2.25), x: 106, y: 42, rot: 120 },
        { t: s(2.6), x: 163, y: 108, rot: 340 },
        { t: s(2.75), ...inBox, rot: 360 },
        { t: s(4.45), ...inBox, rot: 360 },
        { t: s(5.1), x: 163, y: 109, rot: 360 },
        { t: s(5.7), x: 140, y: 69, rot: 360 },
        ...follow(kid, k, s(6.2), s(12.9), onHead).map((f) => ({ ...f, rot: 360 })),
        { t: s(13.2), ...onHead(lastHead), rot: 360, o: 0 },
        { t: s(13.25), ...crownHome, rot: 360, o: 0 },
      ],
    },
    // La caja de cartón con ropa vieja.
    { kind: 'rect', w: 26, h: 18, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 168, y: 121 }] },
    {
      kind: 'path',
      d: 'M-13 -9 L-18 -15 M13 -9 L18 -15',
      fill: 'none',
      stroke: 'wood',
      sw: 2.5,
      frames: [{ t: 0, x: 168, y: 121 }],
    },
    // Capa (pañuelo): en la mano del chico, colgada de la caja y después puesta.
    {
      kind: 'poly',
      points: '-1.5,0 1.5,0 7,20 -2.5,20',
      fill: 'coral',
      frames: [
        ...follow(kid, k, 0, s(2.3), inHandR),
        { t: s(2.6), ...draped, o: 1 },
        { t: s(3.2), ...draped, o: 1 },
        { t: s(3.85), x: 152, y: 80, rot: 0 },
        ...follow(kid, k, s(4.45), s(12.9), atNeck),
        { t: s(13.2), x: lastNeck[0], y: lastNeck[1], rot: 0, o: 0 },
        { t: s(13.25), x: scarfHome[0], y: scarfHome[1], rot: 0, o: 0 },
      ],
    },
    { kind: 'figure', color: 'violet', scale: k, frames: kid },
    { kind: 'figure', color: 'sky', frames: adult },
    // El nombre del personaje.
    {
      kind: 'text',
      text: '¡Súper Rey!',
      size: 10,
      fill: 'violet',
      frames: [
        { t: 0, x: 96, y: 44, o: 0 },
        { t: s(7.6), x: 96, y: 44, o: 0 },
        { t: s(7.9), x: 96, y: 42, o: 1 },
        { t: s(12.4), x: 96, y: 42, o: 1 },
        { t: s(12.7), x: 96, y: 42, o: 0 },
      ],
    },
  ],
};

export default scene;
