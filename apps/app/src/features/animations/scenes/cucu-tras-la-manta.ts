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
import { sitFloor, stand } from '../poses';

// Cucú con la manta: el adulto se sienta en el piso frente al bebé, se tapa la cara con la manta
// ("¿dónde?"), se destapa de golpe ("¡acá!") y el bebé se ríe; lo repite esperando la risa y al
// final le da la manta al bebé, que se tapa y se destapa solo.
const baby = 0.55;
const DURATION = 19400;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
const FLOOR = 129.5;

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
/** Ángulos de una pierna para que el pie quede en el piso en `footX` (rodilla adelante). */
function legTo(x: number, y: number, footX: number): Limb {
  const len = BODY.thigh;
  const dx = footX - x;
  const dy = FLOOR - y;
  const d = Math.min(Math.hypot(dx, dy), 2 * len - 0.01);
  const upper = Math.atan2(dx, dy) + Math.acos(d / (2 * len));
  const knee = [x + Math.sin(upper) * len, y + Math.cos(upper) * len] as const;
  return [deg(upper), deg(Math.atan2(footX - knee[0], FLOOR - knee[1]))];
}

/** Un cuadro a mitad de camino entre dos poses, con los pies apoyados (para no hundirlos). */
function between(a: Pose, b: Pose): Pose {
  const m = (u: number, v: number) => (u + v) / 2;
  const sa = skeleton(a, 1);
  const sb = skeleton(b, 1);
  const x = m(a.x, b.x);
  const y = m(a.y, b.y);
  return {
    x,
    y,
    torso: m(a.torso, b.torso),
    head: m(a.head ?? 0, b.head ?? 0),
    la: [m(a.la[0], b.la[0]), m(a.la[1], b.la[1])],
    ra: [m(a.ra[0], b.ra[0]), m(a.ra[1], b.ra[1])],
    ll: legTo(x, y, m(sa.footL[0], sb.footL[0])),
    rl: legTo(x, y, m(sa.footR[0], sb.footR[0])),
  };
}

// ── Adulto ──
const adult: Pose = { ...sitFloor(64), torso: 0 };
// Tapado: las dos manos sostienen la manta delante de la cara.
const hidden: Pose = { ...adult, la: [-130, 181], ra: [131, 169] };
// Destapado: brazos abiertos, la manta colgando de la mano de atrás.
const open: Pose = { ...adult, la: [-120, 220], ra: [125, 150] };
const peek: Pose = { ...hidden, head: -4, torso: 2 };
// Para sentarse: parado con la manta en la mano, en cuclillas y apoyando la cola.
const standing: Pose = { ...stand(54), head: 6 };
const squatting: Pose = {
  x: 59,
  y: 113,
  torso: 22,
  head: -10,
  la: [-60, -40],
  ra: [40, 20],
  ll: legTo(59, 113, 58),
  rl: legTo(59, 113, 66),
};
const landing: Pose = {
  x: 63,
  y: 126.5,
  torso: 8,
  la: [-90, -70],
  ra: [40, 30],
  ll: legTo(63, 126.5, 84),
  rl: legTo(63, 126.5, 88),
};
// Sentado a la altura del bebé: se inclina un poco y lo saluda.
const hello: Pose = { ...adult, torso: 10, head: 10, la: [-110, -100], ra: [130, 160] };
// Le da la manta al bebé, estirándose hacia adelante.
const HANDOFF: [number, number] = [110, 105];
const lean = { ...adult, torso: 40, head: -20 };
const leanNeck = skeleton(lean, 1).neck;
const give: Pose = {
  ...lean,
  la: ik(leanNeck, [HANDOFF[0] - 3, HANDOFF[1] + 1], 1, -1),
  ra: ik(leanNeck, [HANDOFF[0] + 2, HANDOFF[1] - 1], 1, -1),
};
const cheer: Pose = { ...adult, torso: 4, head: 8, la: [-150, -170], ra: [150, 170] };

const adultFrames: Keyframe<Pose>[] = [
  // 1. Se sienta frente al bebé.
  { t: 0, ...standing },
  { t: s(0.4), ...standing },
  { t: s(0.7), ...between(standing, squatting) },
  { t: s(1.0), ...squatting },
  { t: s(1.25), ...between(squatting, landing) },
  { t: s(1.5), ...landing },
  { t: s(2.0), ...adult, la: [-110, -100] },
  { t: s(2.5), ...hello },
  { t: s(2.9), ...hello, ra: [115, 140] },
  { t: s(3.2), ...hello },
  // 2. Se tapa: "¿dónde?".
  { t: s(3.7), ...hidden },
  { t: s(4.7), ...peek },
  { t: s(5.7), ...hidden },
  { t: s(6.8), ...hidden },
  // 3. Se destapa de golpe: "¡acá!".
  { t: s(7.1), ...open },
  { t: s(8.2), ...open, torso: 3, head: -6 },
  { t: s(9.6), ...open },
  // 4. Espera la risa y lo repite.
  { t: s(10.4), ...open, head: 8 },
  { t: s(11.1), ...open },
  { t: s(11.5), ...hidden },
  { t: s(12.3), ...hidden },
  { t: s(12.6), ...open },
  { t: s(13.4), ...open, torso: 3, head: -6 },
  { t: s(14.0), ...open },
  // 5. Le da la manta al bebé y festeja cuando se destapa.
  { t: s(14.8), ...give },
  { t: s(15.2), ...give },
  { t: s(15.7), ...adult, la: [-30, -10], ra: [30, 10], head: 6 },
  { t: s(16.7), ...adult, la: [-30, -10], ra: [30, 10], head: 6 },
  { t: s(17.0), ...cheer },
  { t: s(17.6), ...cheer, la: [-140, -160], ra: [140, 160] },
  { t: s(18.4), ...cheer },
  // Se levanta (vuelve al principio).
  { t: s(18.8), ...landing },
  { t: s(18.95), ...between(landing, squatting) },
  { t: s(19.1), ...squatting },
  { t: s(19.25), ...between(squatting, standing) },
];

// ── Bebé ── sentado mirando al adulto (sitFloor espejado).
const sit: Pose = {
  x: 130,
  y: 127.45,
  torso: -6,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const laugh: Pose = { ...sit, torso: 4, la: [-150, -170], ra: [-210, -190], head: 8 };
const laugh2: Pose = { ...laugh, torso: -2, la: [-135, -160], ra: [-225, -200], head: -4 };
// Recibe la manta, se tapa la cara con ella y se destapa.
const reach = { ...sit, torso: -25 };
const reachNeck = skeleton(reach, baby).neck;
const take: Pose = {
  ...reach,
  la: ik(reachNeck, [HANDOFF[0], HANDOFF[1] - 1], baby, 1),
  ra: ik(reachNeck, [HANDOFF[0] + 1, HANDOFF[1] + 2], baby, 1),
};
const BABY_FACE: [number, number] = [121, 106];
const sitNeck = skeleton(sit, baby).neck;
const cover: Pose = {
  ...sit,
  la: ik(sitNeck, [BABY_FACE[0] + 1, BABY_FACE[1] - 4], baby, 1),
  ra: ik(sitNeck, [BABY_FACE[0] + 1, BABY_FACE[1] + 3], baby, 1),
};

const babyFrames: Keyframe<Pose>[] = [
  { t: 0, ...sit },
  { t: s(2.5), ...sit, head: 6 },
  { t: s(3.4), ...sit },
  { t: s(4.7), ...sit, head: 6 },
  { t: s(6.8), ...sit },
  { t: s(7.4), ...laugh },
  { t: s(7.9), ...laugh2 },
  { t: s(8.4), ...laugh },
  { t: s(8.9), ...laugh2 },
  { t: s(9.6), ...laugh },
  { t: s(10.1), ...laugh2 },
  { t: s(10.6), ...laugh },
  { t: s(11.2), ...sit },
  { t: s(12.3), ...sit, head: 6 },
  { t: s(12.9), ...laugh },
  { t: s(13.4), ...laugh2 },
  { t: s(14.0), ...laugh },
  { t: s(14.5), ...sit },
  { t: s(14.9), ...take },
  { t: s(15.2), ...take },
  { t: s(15.7), ...cover },
  { t: s(16.7), ...cover, torso: -2 },
  { t: s(17.0), ...laugh },
  { t: s(17.5), ...laugh2 },
  { t: s(18.0), ...laugh },
  { t: s(18.6), ...sit },
];

/** La manta colgando de la mano izquierda del adulto, cuadro a cuadro. */
function hanging(from: number, to: number, o = 1): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const hand = skeleton(poseAt(adultFrames, t), 1).handL;
    // Si la mano baja mucho, la manta queda apoyada en el piso.
    return { t, x: hand[0], y: Math.min(hand[1] + 11, 117), rot: 4, s: 0.85, o };
  });
}

/** Visible entre `from` y `to` (en segundos, con fundido corto). */
const shown = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.25), x, y, o: 1 },
  { t: s(to), x, y, o: 1 },
  { t: s(to + 0.25), x, y, o: 0 },
];
/** Dos ventanas de un mismo texto. */
const shownTwice = (
  x: number,
  y: number,
  a: [number, number],
  b: [number, number],
): Keyframe<Partial<Motion>>[] => [
  ...shown(x, y, a[0], a[1]),
  { t: s(b[0]), x, y, o: 0 },
  { t: s(b[0] + 0.25), x, y, o: 1 },
  { t: s(b[1]), x, y, o: 1 },
  { t: s(b[1] + 0.25), x, y, o: 0 },
];

const COVERED = { x: 64.5, y: 88, rot: 0, s: 1 };
const OPENED = { x: 43.5, y: 91, rot: 8, s: 0.85 };

const scene: Scene = {
  duration: DURATION,
  still: 0.423,
  bg: 'coral',
  // Se sienta · se tapa · se destapa · repite y espera la risa · el bebé se tapa solo.
  chapters: [
    { from: 0, to: s(3.2) },
    { from: s(3.2), to: s(6.8) },
    { from: s(6.8), to: s(9.6) },
    { from: s(9.6), to: s(14.0) },
    { from: s(14.0), to: s(18.4) },
  ],
  elements: [
    { kind: 'figure', color: 'sky', frames: adultFrames },
    // La manta: colgando de la mano, delante de la cara (tapado), al costado (destapado) y,
    // al final, en las manos del bebé.
    {
      kind: 'path',
      d: 'M-13 -13 H13 V11 Q9.8 14.5 6.5 11 Q3.3 14.5 0 11 Q-3.3 14.5 -6.5 11 Q-9.8 14.5 -13 11 Z',
      fill: 'sun',
      stroke: 'wood',
      sw: 1.4,
      frames: [
        ...hanging(0, s(3.2)),
        { t: s(3.7), ...COVERED },
        { t: s(4.7), x: 63.5, y: 88, rot: -3, s: 1 },
        { t: s(5.7), ...COVERED },
        { t: s(6.8), ...COVERED },
        { t: s(7.1), ...OPENED },
        { t: s(8.2), x: 43, y: 91, rot: 2, s: 0.85 },
        { t: s(9.6), ...OPENED },
        { t: s(11.1), ...OPENED },
        { t: s(11.5), ...COVERED },
        { t: s(12.3), ...COVERED },
        { t: s(12.6), ...OPENED },
        { t: s(14.0), ...OPENED },
        { t: s(14.8), x: HANDOFF[0], y: HANDOFF[1] + 2, rot: 0, s: 0.6 },
        { t: s(15.2), x: HANDOFF[0], y: HANDOFF[1] + 2, rot: 0, s: 0.55 },
        { t: s(15.7), x: BABY_FACE[0], y: BABY_FACE[1], rot: 0, s: 0.45 },
        { t: s(16.7), x: BABY_FACE[0], y: BABY_FACE[1], rot: 0, s: 0.45 },
        { t: s(17.0), x: 116, y: 124, rot: 0, s: 0.45 },
        { t: s(18.4), x: 116, y: 124, rot: 0, s: 0.45, o: 1 },
        { t: s(18.8), x: 116, y: 124, rot: 0, s: 0.45, o: 0 },
        // Reaparece en la mano del adulto mientras se levanta.
        ...hanging(s(18.85), s(19.35)).map((f, i, all) => ({ ...f, o: i / all.length })),
      ],
    },
    { kind: 'figure', color: 'mint', scale: baby, frames: babyFrames },
    { kind: 'text', text: '¿dónde?', size: 9, fill: 'muted', frames: shown(66, 64, 3.9, 6.6) },
    {
      kind: 'text',
      text: '¡acá!',
      size: 11,
      fill: 'coral',
      frames: shownTwice(84, 64, [7.1, 9.0], [12.6, 13.8]),
    },
    // La risa del bebé.
    {
      kind: 'text',
      text: 'ja ja',
      size: 8,
      fill: 'mint',
      frames: shownTwice(138, 88, [7.5, 11.0], [12.9, 14.0]),
    },
    {
      kind: 'text',
      text: '¡ahí está!',
      size: 10,
      fill: 'coral',
      frames: shown(92, 60, 16.9, 18.3),
    },
  ],
};

export default scene;
