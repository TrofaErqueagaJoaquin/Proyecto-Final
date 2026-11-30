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
import { sitChair, stand } from '../poses';

// Dibujo a ciegas: de espaldas, el adulto mira la tarjeta y la describe ("un cuadrado", "un
// triángulo") y el chico dibuja sin verla; después comparan la tarjeta con el dibujo y cambian de
// rol: el chico se queda con la tarjeta y el adulto con el lápiz.
const k = 0.7;
const DURATION = 14000;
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

/** Globo de diálogo centrado en (0, 0), con la punta en (tx, ty). */
const bubble = (w: number, h: number, tx: number, ty: number) => {
  const x = w / 2;
  const y = h / 2;
  const r = 5;
  const b = Math.sign(tx) * Math.min(Math.abs(tx), x - r - 4);
  return `M${-x + r} ${-y} H${x - r} Q${x} ${-y} ${x} ${-y + r} V${y - r} Q${x} ${y} ${x - r} ${y} H${b + 3} L${tx} ${ty} L${b - 3} ${y} H${-x + r} Q${-x} ${y} ${-x} ${y - r} V${-y + r} Q${-x} ${-y} ${-x + r} ${-y} Z`;
};

/** Visible entre `from` y `to` (con fundido corto). */
const shown = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.02, x, y, o: 1 },
  { t: to, x, y, o: 1 },
  { t: to + 0.02, x, y, o: 0 },
];

// Adulto sentado mirando a la izquierda, con la tarjeta adelante; después gira el torso y la
// levanta para mostrarla (las piernas quedan donde están).
const seated: Pose = { ...sitChair(100), ll: [-88, 0], rl: [-92, -2] };
const holdCard: Pose = { ...seated, la: [-51, -136], ra: [-40, -129] };
const liftCard: Pose = { ...seated, la: [-170, 175], ra: [170, -175] };
const showCard: Pose = { ...seated, torso: 8, la: [165, 72], ra: [163, 86] };
const turned: Pose = { ...seated, torso: 8 };
const turnedNeck = skeleton(turned, 1).neck;
// Recibe el lápiz y se queda con él en la mano.
const takePencil: Pose = { ...turned, la: [20, 60], ra: ik(turnedNeck, [127, 86], 1, -1) };
const withPencil: Pose = { ...turned, la: [20, 60], ra: [50, 100] };

// Chico parado frente al atril, de espaldas al adulto: la mano recorre el cuadrado y el techo.
const easel = stand(146, k);
const kidNeck = skeleton(easel, k).neck;
const draw = (hand: [number, number]): Pose => ({ ...easel, ra: ik(kidNeck, hand, k, 1) });
const PAPER: [number, number] = [153, 93];
const HAND: [number, [number, number]][] = [
  [0, PAPER],
  [3.9, PAPER],
  // El cuadrado.
  [4.4, [153, 84]],
  [4.9, [163, 84]],
  [5.4, [163, 93]],
  [5.9, PAPER],
  // El techo.
  [6.4, [152.5, 84]],
  [6.6, [152.5, 84]],
  [7.2, [158.5, 77]],
  [7.8, [164.5, 84]],
  [8.3, PAPER],
];
const point: Limb = [-130, -140];
// Toma la tarjeta y la sostiene adelante; le da el lápiz al adulto.
const holdNew: Limb = ik(kidNeck, [135, 80], k, 1);
const giving: Pose = { ...easel, la: holdNew, ra: ik(kidNeck, [128, 86], k, -1) };

const adultFrames: Keyframe<Pose>[] = [
  { t: 0, ...holdCard },
  // Mira la tarjeta y la describe.
  { t: s(0.5), ...holdCard, head: -8 },
  { t: s(1.2), ...holdCard },
  { t: s(2.2), ...holdCard, head: -4 },
  { t: s(3.2), ...holdCard },
  { t: s(5.0), ...holdCard },
  { t: s(5.4), ...holdCard, head: -8 },
  { t: s(6.0), ...holdCard },
  { t: s(8.4), ...holdCard },
  // Se da vuelta y la muestra.
  { t: s(8.9), ...liftCard },
  { t: s(9.4), ...showCard },
  { t: s(11.0), ...showCard },
  // Cambian de rol: suelta la tarjeta y recibe el lápiz.
  { t: s(11.6), ...turned, la: [60, 80], ra: [70, 100] },
  { t: s(12.2), ...takePencil },
  { t: s(12.8), ...withPencil },
  { t: s(13.3), ...withPencil },
];

const kidFrames: Keyframe<Pose>[] = [
  ...HAND.map(([t, hand]) => ({ t: s(t), ...draw(hand) })),
  // Se da vuelta para comparar: señala la tarjeta.
  { t: s(9.2), ...draw(PAPER), la: point },
  { t: s(11.0), ...draw(PAPER), la: point },
  // Toma la tarjeta y le da el lápiz al adulto.
  { t: s(11.6), ...draw(PAPER), la: holdNew },
  { t: s(12.2), ...giving },
  { t: s(12.8), ...easel, la: holdNew },
  { t: s(13.3), ...easel, la: holdNew },
];

/** Un objeto pegado a una mano, cuadro a cuadro. */
function carried(
  frames: Keyframe<Pose>[],
  scale: number,
  hand: 'handL' | 'handR',
  from: number,
  to: number,
  dx: number,
  dy: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = skeleton(poseAt(frames, t), scale)[hand];
    return { t, x: p[0] + dx, y: p[1] + dy, o: 1 };
  });
}

// La tarjeta: adelante del adulto, arriba de la cabeza (al girar), mostrándola a la derecha y, al
// final, en la mano del chico. Al cerrar la vuelta se desvanece y reaparece en su lugar.
const CARD_HOME = { x: 72, y: 79 };
const cardFrames = (): Keyframe<Partial<Motion>>[] => [
  { t: 0, ...CARD_HOME, o: 1 },
  { t: s(8.4), ...CARD_HOME, o: 1 },
  { t: s(8.9), x: 100, y: 50, o: 1 },
  { t: s(9.4), x: 124, y: 64, o: 1 },
  { t: s(11.0), x: 124, y: 64, o: 1 },
  ...carried(kidFrames, k, 'handL', s(11.6), s(13.3), -5, -7),
  { t: s(13.7), x: 130, y: 73, o: 0 },
  { t: s(13.75), ...CARD_HOME, o: 0 },
];

// El lápiz: en la mano del chico y, al cambiar de rol, en la del adulto.
const pencil: Keyframe<Partial<Motion>>[] = [
  ...carried(kidFrames, k, 'handR', 0, s(12.2), 0, 0),
  ...carried(adultFrames, 1, 'handR', s(12.25), s(13.3), 0, 0),
  { t: s(13.6), x: 127, y: 92, o: 0 },
  { t: s(13.65), x: PAPER[0], y: PAPER[1], o: 0 },
];

/** Una parte del dibujo: aparece mientras la mano la traza y se borra al cerrar la vuelta. */
const drawn = (x: number, y: number, rot: number, from: number, to: number) => [
  { t: 0, x, y, rot, o: 0 },
  { t: s(from), x, y, rot, o: 0 },
  { t: s(to), x, y, rot, o: 1 },
  { t: s(13.3), x, y, rot, o: 1 },
  { t: s(13.7), x, y, rot, o: 0 },
];

const scene: Scene = {
  duration: DURATION,
  still: 0.49,
  bg: 'sun',
  // Elige y describe · el otro dibuja · comparan y cambian de rol.
  chapters: [
    { from: 0, to: s(3.6) },
    { from: s(3.6), to: s(8.4) },
    { from: s(8.4), to: s(13.3) },
  ],
  elements: [
    // Banquito del adulto.
    { kind: 'line', x2: -3, y2: 15, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 94, y: 115 }] },
    { kind: 'line', x2: 3, y2: 15, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 106, y: 115 }] },
    { kind: 'rect', w: 18, h: 3.5, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 100, y: 114 }] },
    // Atril con la hoja.
    { kind: 'line', x2: -6, y2: 32, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 152, y: 98 }] },
    { kind: 'line', x2: 6, y2: 32, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 168, y: 98 }] },
    {
      kind: 'rect',
      w: 26,
      h: 30,
      r: 2,
      fill: 'cream',
      stroke: 'wood',
      sw: 2,
      frames: [{ t: 0, x: 160, y: 85 }],
    },
    // Lo que va dibujando: primero el cuadrado, después el techo (un poco torcido).
    {
      kind: 'path',
      d: 'M-5 -4.5 H5 V4.5 H-5 Z',
      fill: 'none',
      stroke: 'coral',
      sw: 1.8,
      frames: drawn(158, 88.5, 0, 4.0, 5.9),
    },
    {
      kind: 'path',
      d: 'M-6 3.5 L0 -3.5 L6 3.5',
      fill: 'none',
      stroke: 'coral',
      sw: 1.8,
      frames: drawn(158.5, 80.5, 8, 6.6, 7.8),
    },
    { kind: 'figure', color: 'coral', frames: adultFrames },
    // La tarjeta con la casita.
    {
      kind: 'rect',
      w: 18,
      h: 16,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: cardFrames(),
    },
    {
      kind: 'path',
      d: 'M-4 -1 H4 V5.5 H-4 Z M-5.5 -1 L0 -6 L5.5 -1',
      fill: 'none',
      stroke: 'coral',
      sw: 1.4,
      frames: cardFrames(),
    },
    { kind: 'figure', color: 'violet', scale: k, frames: kidFrames },
    // El lápiz.
    { kind: 'line', x2: 3, y2: -6, stroke: 'sun', sw: 2.2, frames: pencil },
    // Lo que dice el adulto.
    {
      kind: 'path',
      d: bubble(68, 16, 28, 22),
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: shown(62, 40, s(0.8), s(3.2)),
    },
    {
      kind: 'text',
      text: 'un cuadrado',
      size: 9,
      fill: 'coral',
      frames: shown(62, 43, s(0.8), s(3.2)),
    },
    {
      kind: 'path',
      d: bubble(68, 16, 28, 22),
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: shown(62, 40, s(5.6), s(7.9)),
    },
    {
      kind: 'text',
      text: 'un triángulo',
      size: 9,
      fill: 'coral',
      frames: shown(62, 43, s(5.6), s(7.9)),
    },
    {
      kind: 'text',
      text: '¡casi igual!',
      size: 11,
      fill: 'coral',
      frames: shown(104, 34, s(9.6), s(11.0)),
    },
    // Cambian de rol: flechas que se cruzan y el chico que ahora describe.
    {
      kind: 'path',
      d: 'M-8 -3 H8 M4 -6 L8 -3 L4 0 M8 3 H-8 M-4 0 L-8 3 L-4 6',
      fill: 'none',
      stroke: 'muted',
      sw: 1.8,
      frames: shown(110, 42, s(11.5), s(13.3)),
    },
    {
      kind: 'text',
      text: '¡me toca!',
      size: 10,
      fill: 'violet',
      frames: shown(158, 56, s(12.4), s(13.3)),
    },
  ],
};

export default scene;
