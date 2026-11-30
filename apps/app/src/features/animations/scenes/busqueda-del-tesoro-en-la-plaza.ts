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
import { armsUp, crouch, stand, walkA, walkB } from '../poses';

// Búsqueda del tesoro en la plaza: el chico dibuja la lista (hoja, piedra, algo amarillo, pájaro)
// en el papel del adulto, en la plaza encuentra cada cosa y se marca, y a la vuelta charlan de qué
// fue lo más difícil (el pájaro).
const k = 0.7;
const D = 15.4; // segundos por vuelta
const at = (sec: number) => sec / D;
/** Momento de la búsqueda (de 0 a 0,74, como en la versión de una sola vuelta) en segundos. */
const SEARCH0 = 4.0;
const sx = (old: number) => SEARCH0 + old * 8.1;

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
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

// Agachado con las manos hacia el piso.
const pick = (x: number): Pose => ({
  ...crouch(x, k),
  y: 113.2,
  torso: 32,
  la: [11, 8],
  ra: [16, 13],
});
// Señalando el pájaro, arriba a la derecha.
const point = (x: number): Pose => ({ ...stand(x, k), ra: [137, 137] });
// El adulto sostiene el papel con la mano izquierda adelante.
const HOLD = { la: [40, 100] as Limb };
const paperAt = (sec: number, x: number): Keyframe<Partial<Motion>> => ({
  t: at(sec),
  x: x + 24,
  y: 75,
});
// El chico dibuja en el papel.
const KID0 = 58;
const draw = (dx: number, dy: number): Pose => ({
  ...stand(KID0, k),
  torso: -6,
  head: -12,
  la: reach({ ...stand(KID0, k), torso: -6 }, k, [48 + dx, 75 + dy], 1),
});

const bird = (
  x: number,
  y: number,
  s: number,
  frames?: (dx: number, dy: number) => Keyframe<Partial<Motion>>[],
): ShapeElement[] => [
  {
    kind: 'ellipse',
    rx: 4.5,
    ry: 3,
    fill: 'sky',
    frames: frames?.(0, 0) ?? [{ t: 0, x, y, s }],
  },
  {
    kind: 'circle',
    r: 2.4,
    fill: 'sky',
    frames: frames?.(-4 * s, -2.6 * s) ?? [{ t: 0, x: x - 4 * s, y: y - 2.6 * s, s }],
  },
  {
    kind: 'poly',
    points: '0,-1 -2.5,0 0,1',
    fill: 'sun',
    frames: frames?.(-6.2 * s, -2.6 * s) ?? [{ t: 0, x: x - 6.2 * s, y: y - 2.6 * s, s }],
  },
];
const leafShape = 'M-5 0 Q0 -4 5 0 Q0 4 -5 0 Z';

// Lista de arriba: ícono (se dibuja), casillero y tilde (cuando se encuentra).
const ICON_X = [24, 49, 74, 99];
const DRAWN = [0.8, 1.5, 2.2, 2.9];
const FOUND = [0.21, 0.4, 0.58, 0.68].map(sx);
/** Aparece (dibujado) en `on` y se borra al final de la vuelta. */
const drawn = (
  x: number,
  y: number,
  on: number,
  extra: Partial<Motion> = {},
): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, ...extra, s: 0.4 * (extra.s ?? 1) },
  { t: at(on), x, y, o: 0, ...extra, s: 0.4 * (extra.s ?? 1) },
  { t: at(on + 0.25), x, y, o: 1, ...extra, s: 1.15 * (extra.s ?? 1) },
  { t: at(on + 0.4), x, y, o: 1, ...extra },
  { t: at(14.6), x, y, o: 1, ...extra },
  { t: at(15.0), x, y, o: 0, ...extra },
];
const checks: ShapeElement[] = ICON_X.flatMap((x, i) => [
  {
    kind: 'rect',
    w: 7,
    h: 7,
    r: 1.5,
    fill: 'none',
    stroke: 'muted',
    sw: 1.2,
    frames: drawn(x + 9, 18, DRAWN[i]! + 0.15),
  },
  {
    kind: 'path',
    d: 'M-3 0 L-1 2.5 L3.5 -3.5',
    fill: 'none',
    stroke: 'leaf',
    sw: 2,
    frames: [
      { t: 0, x: x + 9, y: 18, o: 0, s: 1 },
      { t: at(FOUND[i]!), x: x + 9, y: 18, o: 0, s: 0.4 },
      { t: at(FOUND[i]! + 0.25), x: x + 9, y: 17.5, o: 1, s: 1.2 },
      { t: at(14.6), x: x + 9, y: 17.5, o: 1, s: 1.2 },
      { t: at(15.0), x: x + 9, y: 18, o: 0, s: 1 },
    ],
  },
]);

/** Un aro que marca lo que se encontró. */
const ring = (x: number, y: number, sec: number): ShapeElement => ({
  kind: 'circle',
  r: 8,
  fill: 'none',
  stroke: 'coral',
  sw: 1.6,
  frames: [
    { t: 0, x, y, s: 0.5, o: 0 },
    { t: at(sec - 0.08), x, y, s: 0.5, o: 0 },
    { t: at(sec + 0.16), x, y, s: 1, o: 1 },
    { t: at(sec + 0.65), x, y, s: 1.1, o: 1 },
    { t: at(sec + 0.9), x, y, s: 1.2, o: 0 },
  ],
});

/** Globito de charla, con el contenido que se le pase. */
const POP =
  (on: number, off: number) =>
  (x: number, y: number): Keyframe<Partial<Motion>>[] => [
    { t: 0, x, y, o: 0, s: 0.5 },
    { t: at(on), x, y, o: 0, s: 0.5 },
    { t: at(on + 0.25), x, y, o: 1, s: 1.1 },
    { t: at(on + 0.4), x, y, o: 1, s: 1 },
    { t: at(off), x, y, o: 1, s: 1 },
    { t: at(off + 0.3), x, y, o: 0, s: 1 },
  ];
const balloon = (
  x: number,
  y: number,
  color: 'sky' | 'violet',
  tail: 1 | -1,
  on: number,
  off: number,
) => {
  const show = POP(on, off);
  return [
    { kind: 'rect', w: 26, h: 18, r: 6, fill: 'cream', stroke: color, sw: 1.5, frames: show(x, y) },
    { kind: 'circle', r: 1.8, fill: color, frames: show(x + 7 * tail, y + 12) },
  ] satisfies ShapeElement[];
};

// ── Adulto ──
const adultFrames: Keyframe<Pose>[] = [
  // Sostiene el papel mientras el chico dibuja la lista.
  { t: 0, ...stand(24), ...HOLD },
  { t: at(3.6), ...stand(24), ...HOLD, head: 8 },
  { t: at(sx(0)), ...stand(24), ...HOLD },
  // Lo acompaña en la búsqueda.
  { t: at(sx(0.06)), ...walkA(34), ...HOLD },
  { t: at(sx(0.12)), ...walkB(40), ...HOLD },
  { t: at(sx(0.18)), ...stand(42), ...HOLD },
  { t: at(sx(0.27)), ...stand(42), ...HOLD },
  { t: at(sx(0.32)), ...walkA(56), ...HOLD },
  { t: at(sx(0.38)), ...stand(70), ...HOLD },
  { t: at(sx(0.46)), ...stand(70), ...HOLD },
  { t: at(sx(0.51)), ...walkB(80), ...HOLD },
  { t: at(sx(0.56)), ...stand(88), ...HOLD },
  // Vuelven y charlan.
  { t: at(10.0), ...stand(88), ...HOLD },
  { t: at(10.4), ...stand(88), ...HOLD, ra: [150, 170] },
  { t: at(10.8), ...flip(walkA(76)), ...HOLD },
  { t: at(11.2), ...flip(walkB(62)), ...HOLD },
  { t: at(11.6), ...flip(walkA(50)), ...HOLD },
  { t: at(12.0), ...stand(40), ...HOLD },
  { t: at(12.2), ...stand(40), ...HOLD, ra: [70, 140], head: 8 },
  { t: at(13.0), ...stand(40), ...HOLD, ra: [70, 140], head: 8 },
  { t: at(13.3), ...stand(40), ...HOLD },
  { t: at(14.0), ...stand(40), ...HOLD, head: -6 },
  { t: at(14.6), ...stand(40), ...HOLD },
  { t: at(15.0), ...flip(walkB(32)), ...HOLD },
];

// ── Chico ──
const kidFrames: Keyframe<Pose>[] = [
  { t: 0, ...stand(KID0, k) },
  { t: at(0.5), ...draw(0, 0) },
  ...DRAWN.flatMap((sec, i) => [
    { t: at(sec + 0.1), ...draw(-3 + i, -2) },
    { t: at(sec + 0.3), ...draw(2 + i, 1) },
    { t: at(sec + 0.5), ...draw(-2 + i, 2) },
  ]),
  { t: at(3.6), ...stand(KID0, k) },
  { t: at(sx(0)), ...stand(KID0, k) },
  { t: at(sx(0.06)), ...walkB(68, k) },
  { t: at(sx(0.12)), ...walkA(76, k) },
  { t: at(sx(0.18)), ...pick(80) },
  { t: at(sx(0.26)), ...pick(80) },
  { t: at(sx(0.31)), ...walkA(94, k) },
  { t: at(sx(0.37)), ...pick(102) },
  { t: at(sx(0.45)), ...pick(102) },
  { t: at(sx(0.5)), ...walkA(122, k) },
  { t: at(sx(0.55)), ...pick(132) },
  { t: at(sx(0.61)), ...pick(132) },
  { t: at(sx(0.66)), ...point(128) },
  { t: at(10.0), ...point(128) },
  { t: at(10.4), ...armsUp(128, k) },
  { t: at(10.8), ...flip(walkA(116, k)) },
  { t: at(11.2), ...flip(walkB(102, k)) },
  { t: at(11.6), ...flip(walkA(88, k)) },
  { t: at(12.0), ...stand(76, k) },
  { t: at(13.0), ...stand(76, k), head: -6 },
  { t: at(13.3), ...stand(76, k), ra: [120, 160] },
  { t: at(13.7), ...stand(76, k), ra: [140, 175] },
  { t: at(14.1), ...stand(76, k), ra: [120, 160] },
  { t: at(14.6), ...stand(76, k) },
  { t: at(15.0), ...flip(walkB(67, k)) },
];

/** Dónde está una mano, cuadro a cuadro (segundos). */
function inHand(from: number, to: number): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.1));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = at(from + ((to - from) * i) / n);
    const p = skeleton(poseAt(kidFrames, t), k).handL;
    return { t, x: p[0], y: p[1], rot: -30, o: 1 };
  });
}

const scene: Scene = {
  duration: D * 1000,
  still: at(sx(0.72)),
  bg: 'leaf',
  chapters: [
    { from: 0, to: at(SEARCH0) },
    { from: at(SEARCH0), to: at(10.0) },
    { from: at(10.0), to: at(14.6) },
  ],
  elements: [
    // Árbol con el pájaro en una rama.
    { kind: 'rect', w: 7, h: 56, r: 2, fill: 'wood', frames: [{ t: 0, x: 176, y: 102 }] },
    { kind: 'line', x2: -18, y2: -6, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 172, y: 72 }] },
    { kind: 'circle', r: 15, fill: 'leaf', frames: [{ t: 0, x: 177, y: 62 }] },
    ...bird(158, 62, 1),
    // En el piso: una hoja, una piedra redonda y una flor amarilla.
    {
      kind: 'path',
      d: leafShape,
      fill: 'leaf',
      frames: [{ t: 0, x: 96, y: 127, rot: -15, s: 1.2 }],
    },
    { kind: 'ellipse', rx: 4.4, ry: 3.6, fill: 'muted', frames: [{ t: 0, x: 118, y: 126.5 }] },
    { kind: 'line', x2: 0, y2: -9, stroke: 'leaf', sw: 2, frames: [{ t: 0, x: 148, y: 130 }] },
    { kind: 'circle', r: 3.4, fill: 'sun', frames: [{ t: 0, x: 148, y: 120 }] },
    ring(96, 126, FOUND[0]!),
    ring(118, 126, FOUND[1]!),
    ring(148, 121, FOUND[2]!),
    ring(156, 61, FOUND[3]!),
    // La lista dibujada.
    {
      kind: 'rect',
      w: 100,
      h: 18,
      r: 4,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: [{ t: 0, x: 64, y: 18 }],
    },
    {
      kind: 'path',
      d: leafShape,
      fill: 'leaf',
      frames: drawn(ICON_X[0]!, 18, DRAWN[0]!, { rot: -15, s: 0.9 }),
    },
    { kind: 'ellipse', rx: 3.4, ry: 2.8, fill: 'muted', frames: drawn(ICON_X[1]!, 18, DRAWN[1]!) },
    { kind: 'circle', r: 3.4, fill: 'sun', frames: drawn(ICON_X[2]!, 18, DRAWN[2]!) },
    ...bird(ICON_X[3]! + 1, 19, 0.8, (dx, dy) =>
      drawn(ICON_X[3]! + 1 + dx, 19 + dy, DRAWN[3]!, { s: 0.8 }),
    ),
    // El pájaro de la lista late: fue lo más difícil de encontrar.
    {
      kind: 'circle',
      r: 9,
      fill: 'none',
      stroke: 'coral',
      sw: 1.6,
      frames: [
        { t: 0, x: ICON_X[3]!, y: 18, o: 0, s: 0.6 },
        { t: at(13.2), x: ICON_X[3]!, y: 18, o: 0, s: 0.6 },
        { t: at(13.45), x: ICON_X[3]!, y: 18, o: 1, s: 1 },
        { t: at(13.75), x: ICON_X[3]!, y: 18, o: 1, s: 1.15 },
        { t: at(14.05), x: ICON_X[3]!, y: 18, o: 1, s: 1 },
        { t: at(14.4), x: ICON_X[3]!, y: 18, o: 0, s: 1.2 },
      ],
    },
    ...checks,
    { kind: 'figure', color: 'sky', frames: adultFrames },
    // El papel en la mano del adulto.
    {
      kind: 'rect',
      w: 8,
      h: 10,
      r: 1,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: [
        paperAt(0, 24),
        paperAt(sx(0), 24),
        paperAt(sx(0.06), 35.5),
        paperAt(sx(0.12), 41.5),
        paperAt(sx(0.18), 42),
        paperAt(sx(0.27), 42),
        paperAt(sx(0.32), 57.5),
        paperAt(sx(0.38), 70),
        paperAt(sx(0.46), 70),
        paperAt(sx(0.51), 81.5),
        paperAt(sx(0.56), 88),
        paperAt(10.4, 88),
        paperAt(10.8, 75.5),
        paperAt(11.2, 61.5),
        paperAt(11.6, 49.5),
        paperAt(12.0, 40),
        paperAt(14.6, 40),
        paperAt(15.0, 32),
      ],
    },
    { kind: 'figure', color: 'violet', scale: k, frames: kidFrames },
    // El lápiz del chico.
    {
      kind: 'line',
      x2: 0,
      y2: -7,
      stroke: 'coral',
      sw: 1.6,
      frames: [
        ...inHand(0.5, 3.4),
        { ...inHand(3.6, 3.7)[0]!, o: 0 },
        { ...inHand(0, 0.1)[0]!, t: at(15.2), o: 0 },
      ],
    },
    // A la vuelta charlan: "¿qué fue lo más difícil?" "¡el pájaro!".
    ...balloon(26, 34, 'sky', 1, 12.2, 13.3),
    { kind: 'text', text: '?', size: 12, fill: 'sky', frames: POP(12.2, 13.3)(26, 38.5) },
    ...balloon(96, 50, 'violet', -1, 13.1, 14.7),
    ...bird(99, 52, 0.9, (dx, dy) => POP(13.1, 14.7)(99 + dx, 52 + dy)),
  ],
};

export default scene;
