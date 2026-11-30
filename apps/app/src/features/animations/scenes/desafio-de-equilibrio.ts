import {
  BODY,
  skeleton,
  type Keyframe,
  type Limb,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { oneFoot, stand } from '../poses';

// Desafío de equilibrio: adulto y chico se paran en un pie mientras cuentan hasta 10, se pasan la
// pelota sin apoyar el otro pie y después, por turnos, cada uno inventa un desafío nuevo (rodilla
// arriba con la pelota en alto; el avión).
const k = 0.7;
const DURATION = 15000;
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

// El adulto mira a la derecha: pierna levantada hacia atrás (a la izquierda).
const A: Pose = { ...oneFoot(62), ll: [-40, -150], rl: [3, 0] };
const K: Pose = oneFoot(140, k);

const holdArms = { la: [30, 93] as Limb, ra: [40, 95] as Limb };
const adultHold: Pose = { ...A, ...holdArms };
const adultLow: Pose = { ...A, la: [41, 38], ra: [47, 44] };
const adultUp: Pose = { ...A, la: [110, 167], ra: [119, 154] };
const kidCatch: Pose = { ...K, la: [-51, -126], ra: [-34, -125] };
const kidLow: Pose = { ...K, la: [-23, -91], ra: [-11, -88] };
const kidUp: Pose = { ...K, la: [-130, -164], ra: [-121, -183] };

// Antes de empezar, con los dos pies en el piso.
const adultTwo: Pose = { ...stand(62), ...holdArms };
const kidTwo: Pose = { ...stand(140, k), la: [-40, -60], ra: [40, 60] };

// Desafío del adulto: rodilla arriba y la pelota bien alta.
const adultNeck = skeleton(A, 1).neck;
const BALL_UP: [number, number] = [64, 36];
const adultIdea: Pose = {
  ...A,
  ll: [82, 8],
  la: ik(adultNeck, [BALL_UP[0] - 5, BALL_UP[1] + 5], 1, -1),
  ra: ik(adultNeck, [BALL_UP[0] + 5, BALL_UP[1] + 5], 1, 1),
};
// Desafío del chico: el avión (inclinado hacia adelante, pierna atrás y brazos estirados).
const plane: Pose = {
  ...K,
  torso: -55,
  head: 30,
  la: [-140, -140],
  ra: [-118, -116],
  rl: [100, 105],
};

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...adultTwo },
  { t: s(0.5), ...adultTwo },
  { t: s(1.0), ...adultHold },
  { t: s(2.0), ...adultHold, torso: -3 },
  { t: s(3.0), ...adultHold, torso: 2 },
  { t: s(4.5), ...adultHold },
  // Se pasan la pelota.
  { t: s(5.1), ...adultLow },
  { t: s(5.7), ...adultUp },
  { t: s(6.4), ...A },
  { t: s(7.0), ...A, torso: -4, ll: [-45, -145] },
  { t: s(7.6), ...A, torso: 3 },
  { t: s(8.3), ...adultHold, la: [20, 80], ra: [30, 85] },
  { t: s(8.9), ...adultHold },
  { t: s(9.4), ...adultHold },
  // Su turno: inventa un desafío.
  { t: s(10.0), ...adultIdea },
  { t: s(10.8), ...adultIdea, torso: -3 },
  { t: s(11.6), ...adultIdea, torso: 2 },
  // Terminó su turno: apoya el pie y mira al chico.
  { t: s(12.2), ...adultTwo },
  { t: s(14.4), ...adultTwo, head: 6 },
];

const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...kidTwo },
  { t: s(0.5), ...kidTwo },
  { t: s(1.0), ...K },
  { t: s(2.0), ...K, torso: 4, rl: [45, 145] },
  { t: s(3.0), ...K, torso: -3 },
  { t: s(4.5), ...K },
  // Se pasan la pelota.
  { t: s(5.6), ...kidCatch, la: [-40, -110], ra: [-25, -110] },
  { t: s(6.2), ...kidCatch },
  { t: s(6.8), ...kidCatch, torso: 3 },
  { t: s(7.3), ...kidLow },
  { t: s(7.9), ...kidUp },
  { t: s(8.7), ...K },
  { t: s(9.4), ...K, torso: -4, rl: [45, 145] },
  { t: s(11.4), ...K, torso: 3 },
  // Su turno: el avión.
  { t: s(12.2), ...plane },
  { t: s(13.2), ...plane, torso: -50 },
  { t: s(14.4), ...plane },
];

/** Los números de la cuenta, del 1 al 10, uno por vez. */
const count: ShapeElement[] = Array.from({ length: 10 }, (_, i) => {
  const from = s(1.0 + i * 0.3);
  const to = i < 9 ? s(1.3 + i * 0.3) : s(4.45);
  const at = { x: 100, y: 24 };
  return {
    kind: 'text',
    text: String(i + 1),
    size: 12,
    fill: 'muted',
    frames: [
      { t: 0, ...at, o: 0 },
      { t: from - 0.004, ...at, o: 0 },
      { t: from, ...at, o: 1 },
      { t: to - 0.004, ...at, o: 1 },
      { t: to, ...at, o: 0 },
    ],
  };
});

/** Lamparita de "tengo una idea", visible entre `from` y `to`. */
const idea = (x: number, y: number, from: number, to: number): ShapeElement[] => {
  const frames = [
    { t: 0, x, y, o: 0, s: 0.6 },
    { t: s(from), x, y, o: 0, s: 0.6 },
    { t: s(from + 0.3), x, y, o: 1, s: 1 },
    { t: s(to), x, y, o: 1, s: 1 },
    { t: s(to + 0.3), x, y, o: 0, s: 1 },
  ];
  return [
    {
      kind: 'path',
      d: 'M-3 3 A5.5 5.5 0 1 1 3 3 V6 H-3 Z',
      fill: 'sun',
      stroke: 'wood',
      sw: 1.2,
      frames,
    },
    {
      kind: 'path',
      d: 'M0 -9 V-11.5 M-6.5 -6 L-8.5 -8 M6.5 -6 L8.5 -8',
      fill: 'none',
      stroke: 'sun',
      sw: 1.4,
      frames,
    },
  ];
};

const scene: Scene = {
  duration: DURATION,
  still: s(6.0),
  bg: 'mint',
  // En un pie, contando · se pasan la pelota · cada uno inventa un desafío.
  chapters: [
    { from: 0, to: s(4.5) },
    { from: s(4.5), to: s(9.4) },
    { from: s(9.4), to: s(14.4) },
  ],
  elements: [
    ...count,
    { kind: 'figure', color: 'coral', frames: adultFrames },
    { kind: 'figure', color: 'violet', scale: k, frames: kidFrames },
    // La pelota: en las manos del adulto, va y viene en arco y después sube en su desafío.
    {
      kind: 'circle',
      r: 5,
      fill: 'sun',
      stroke: 'wood',
      sw: 1,
      frames: [
        { t: 0, x: 88, y: 76 },
        { t: s(4.5), x: 88, y: 76 },
        { t: s(5.1), x: 85, y: 87 },
        { t: s(5.7), x: 82, y: 45 },
        { t: s(6.2), x: 104, y: 38 },
        { t: s(6.8), x: 121, y: 87 },
        { t: s(7.3), x: 123, y: 94 },
        { t: s(7.9), x: 127, y: 67 },
        { t: s(8.4), x: 104, y: 40 },
        { t: s(8.9), x: 88, y: 76 },
        { t: s(9.4), x: 88, y: 76 },
        { t: s(10.0), x: BALL_UP[0], y: BALL_UP[1] },
        { t: s(11.6), x: BALL_UP[0], y: BALL_UP[1] },
        { t: s(12.2), x: 88, y: 76 },
      ],
    },
    ...idea(38, 46, 9.5, 11.5),
    ...idea(150, 62, 11.6, 14.2),
  ],
};

export default scene;
