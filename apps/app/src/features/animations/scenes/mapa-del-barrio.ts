import {
  poseAt,
  skeleton,
  type Keyframe,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { stand, walkA, walkB } from '../poses';

// Mapa del barrio: el chico dibuja la casa en el medio de la hoja; salen a caminar, paran en la
// esquina y miran el cartel; de vuelta en casa dibujan las calles, el árbol y el cartel; la
// próxima vez el chico va adelante guiando con el mapa.
const k = 0.7;
const STEPS = 6;
const ADULT = 48;
const KID = 62;
const FAR = 96;
const OUT = [0.15, 0.31] as const; // ida
const BACK = [0.46, 0.58] as const; // vuelta
const LEAD = [0.76, 0.9] as const; // el chico guía
const RETURN = [0.92, 0.995] as const; // vuelven a casa (cierre de la vuelta)
const LEAD_KID = 48;
const LEAD_ADULT = 44;

/** La misma pose mirando hacia el otro lado (para volver caminando a la izquierda). */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

/** Camina de `x0` a `x1` entre `t0` y `t1` (medios pasos alternados), mirando hacia donde va. */
function walk(
  x0: number,
  x1: number,
  t0: number,
  t1: number,
  scale: number,
  arms?: Pick<Pose, 'la' | 'ra'>,
  steps = STEPS,
): Keyframe<Pose>[] {
  const back = x1 < x0;
  return Array.from({ length: steps - 1 }, (_, i) => {
    const p = i + 1;
    const pose = (p % 2 === 1 ? walkA : walkB)(x0 + ((x1 - x0) * p) / steps, scale);
    return { t: t0 + ((t1 - t0) * p) / steps, ...(back ? flip(pose) : pose), ...arms };
  });
}

// El chico sostiene la hoja con la izquierda y dibuja con la derecha.
const SHEET_ARMS: Pick<Pose, 'la' | 'ra'> = { la: [40, 100], ra: [50, 105] };
const drawing = (x: number, alt: boolean): Pose => ({
  ...stand(x, k),
  la: [40, 100],
  ra: alt ? [55, 120] : [45, 95],
  head: 10,
});
const drawFrames = (t0: number, t1: number): Keyframe<Pose>[] =>
  Array.from({ length: Math.round((t1 - t0) / 0.012) + 1 }, (_, i) => ({
    t: t0 + i * 0.012,
    ...drawing(KID, i % 2 === 1),
  }));

const adultFrames: Keyframe<Pose>[] = [
  // 1. Mira cómo el chico dibuja la casa.
  { t: 0, ...stand(ADULT), head: 10 },
  { t: 0.07, ...stand(ADULT), head: 14, ra: [50, 60] },
  { t: 0.12, ...stand(ADULT), head: 10 },
  // 2. Salen a caminar.
  { t: OUT[0], ...stand(ADULT) },
  ...walk(ADULT, ADULT + FAR, OUT[0], OUT[1], 1),
  // 3. Paran en la esquina y miran.
  { t: OUT[1], ...stand(ADULT + FAR) },
  { t: 0.34, ...stand(ADULT + FAR), head: -10 },
  { t: 0.43, ...stand(ADULT + FAR), head: -10 },
  { t: BACK[0], ...stand(ADULT + FAR) },
  ...walk(ADULT + FAR, ADULT, BACK[0], BACK[1], 1),
  // 4. De vuelta en casa, miran el mapa que dibuja el chico.
  { t: BACK[1], ...stand(ADULT) },
  { t: 0.62, ...stand(ADULT), head: 14, ra: [50, 60] },
  { t: 0.7, ...stand(ADULT), head: 10 },
  // 5. La próxima vez, va atrás del chico.
  { t: LEAD[0] + 0.01, ...stand(ADULT) },
  ...walk(ADULT, ADULT + LEAD_ADULT, LEAD[0] + 0.01, LEAD[1], 1),
  { t: LEAD[1], ...stand(ADULT + LEAD_ADULT) },
  { t: RETURN[0], ...stand(ADULT + LEAD_ADULT) },
  ...walk(ADULT + LEAD_ADULT, ADULT, RETURN[0], RETURN[1], 1, undefined, 4),
  { t: RETURN[1], ...stand(ADULT), head: 10 },
];

const kidFrames: Keyframe<Pose>[] = [
  // 1. Dibuja la casa en el medio de la hoja.
  ...drawFrames(0, 0.132),
  { t: 0.145, ...stand(KID, k) },
  // 2. Salen a caminar.
  { t: OUT[0], ...stand(KID, k) },
  ...walk(KID, KID + FAR, OUT[0], OUT[1], k),
  // 3. Paran en la esquina; el chico señala el cartel.
  { t: OUT[1], ...stand(KID + FAR, k) },
  { t: 0.34, ...stand(KID + FAR, k), ra: [122, 136], head: -12 },
  { t: 0.43, ...stand(KID + FAR, k), ra: [122, 136], head: -12 },
  { t: BACK[0], ...stand(KID + FAR, k) },
  ...walk(KID + FAR, KID, BACK[0], BACK[1], k),
  // 4. Dibuja las calles y los lugares.
  { t: BACK[1], ...stand(KID, k) },
  ...drawFrames(0.59, 0.734),
  // 5. Va adelante, mirando el mapa.
  { t: LEAD[0], ...stand(KID, k), ...SHEET_ARMS },
  ...walk(KID, KID + LEAD_KID, LEAD[0], LEAD[1], k, SHEET_ARMS),
  { t: LEAD[1], ...stand(KID + LEAD_KID, k), la: [40, 100], ra: [110, 125], head: -8 },
  { t: RETURN[0], ...stand(KID + LEAD_KID, k), ...SHEET_ARMS },
  ...walk(KID + LEAD_KID, KID, RETURN[0], RETURN[1], k, SHEET_ARMS, 4),
  { t: RETURN[1], ...drawing(KID, false) },
];

/** Cuadro a cuadro, dónde queda algo que sigue a una mano del chico. */
function inKidHand(
  hand: 'handL' | 'handR',
  from: number,
  to: number,
  dx: number,
  dy: number,
): Keyframe<Partial<Motion>>[] {
  const n = Math.max(2, Math.round((to - from) / 0.004));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    const p = skeleton(poseAt(kidFrames, t), k)[hand];
    return { t, x: p[0] + dx, y: p[1] + dy, o: 1 };
  });
}
/** Algo en la mano del chico mientras dibuja y mientras guía (se va al caminar sin la hoja). */
const held = (hand: 'handL' | 'handR', dx: number, dy: number, guiding: boolean) => {
  const start = inKidHand(hand, 0, 0.14, dx, dy);
  return [
    ...start,
    { t: 0.15, x: KID + 15, y: 93, o: 0 },
    { t: 0.58, x: KID + 15, y: 93, o: 0 },
    ...inKidHand(hand, 0.59, guiding ? 0.995 : 0.734, dx, dy),
    ...(guiding
      ? []
      : [
          { t: 0.745, x: KID + 15, y: 93, o: 0 },
          { ...start[0]!, t: 0.99, o: 0 },
        ]),
  ];
};

/** Aparece en `from` y se queda hasta `to` (la hoja grande se ve dos veces). */
const drawn = (x: number, y: number, from: number, to = 0.935): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.012, x, y, o: 1 },
  { t: to, x, y, o: 1 },
  { t: to + 0.012, x, y, o: 0 },
];
/** Se ve en la hoja grande la primera vez (la casa) y otra vez desde `again`. */
const twice = (x: number, y: number, from: number, again: number): Keyframe<Partial<Motion>>[] => [
  ...drawn(x, y, from, 0.14),
  ...drawn(x, y, again).slice(1),
];

/** Una calle de la hoja: tramos que se van dibujando uno detrás de otro. */
function street(
  from: [number, number],
  dir: [number, number],
  parts: number,
  start: number,
): ShapeElement[] {
  return Array.from({ length: parts }, (_, i) => ({
    kind: 'line',
    x2: dir[0],
    y2: dir[1],
    stroke: 'muted',
    sw: 2.2,
    frames: drawn(from[0] + dir[0] * i, from[1] + dir[1] * i, start + i * 0.008),
  }));
}

// El lápiz en la hoja grande: dibuja la casa y después las calles y los lugares.
const pencil: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: 92, y: 34, o: 0 },
  { t: 0.02, x: 92, y: 34, o: 0 },
  { t: 0.03, x: 92, y: 34, o: 1 },
  { t: 0.045, x: 100, y: 36 },
  { t: 0.06, x: 93, y: 30 },
  { t: 0.075, x: 99, y: 29 },
  { t: 0.09, x: 96, y: 33 },
  { t: 0.1, x: 96, y: 33, o: 0 },
  { t: 0.6, x: 68, y: 40, o: 0 },
  { t: 0.61, x: 68, y: 40, o: 1 },
  { t: 0.675, x: 132, y: 40 },
  { t: 0.68, x: 124, y: 45 },
  { t: 0.72, x: 124, y: 12 },
  { t: 0.73, x: 111, y: 34 },
  { t: 0.735, x: 130, y: 20 },
  { t: 0.745, x: 130, y: 20, o: 0 },
];

const scene: Scene = {
  duration: 28000,
  still: 0.7,
  bg: 'leaf',
  chapters: [
    { from: 0, to: 0.14 },
    { from: 0.14, to: 0.31 },
    { from: 0.31, to: 0.45 },
    { from: 0.58, to: 0.74 },
    { from: 0.74, to: 0.92 },
  ],
  elements: [
    // La casa.
    { kind: 'rect', w: 26, h: 23, r: 1, fill: 'cream', frames: [{ t: 0, x: 24, y: 118.5 }] },
    {
      kind: 'poly',
      points: '-17,0 0,-13 17,0',
      fill: 'coral',
      frames: [{ t: 0, x: 24, y: 107 }],
    },
    { kind: 'rect', w: 7, h: 11, r: 1, fill: 'wood', frames: [{ t: 0, x: 29, y: 124.5 }] },
    { kind: 'rect', w: 6, h: 6, r: 1, fill: 'sky', frames: [{ t: 0, x: 17, y: 116 }] },
    // El árbol de la cuadra.
    { kind: 'rect', w: 4, h: 26, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 96, y: 117 }] },
    { kind: 'circle', r: 12, fill: 'leaf', frames: [{ t: 0, x: 96, y: 92 }] },
    // La esquina: poste con el cartel de la calle.
    { kind: 'line', x2: 0, y2: -66, stroke: 'muted', sw: 2.2, frames: [{ t: 0, x: 182, y: 130 }] },
    { kind: 'rect', w: 18, h: 7, r: 1.5, fill: 'sky', frames: [{ t: 0, x: 182, y: 67 }] },
    { kind: 'line', x2: 10, y2: 0, stroke: 'white', sw: 1.2, frames: [{ t: 0, x: 177, y: 67 }] },
    { kind: 'figure', color: 'sky', frames: adultFrames },
    { kind: 'figure', color: 'violet', scale: k, frames: kidFrames },
    // La hoja chiquita en la mano del chico, y su lápiz.
    {
      kind: 'rect',
      w: 11,
      h: 8,
      r: 1,
      fill: 'cream',
      stroke: 'muted',
      sw: 0.8,
      frames: held('handL', 1, -3, true),
    },
    {
      kind: 'line',
      x2: 2.5,
      y2: -6,
      stroke: 'wood',
      sw: 1.6,
      frames: held('handR', 0, 0, false),
    },
    // La hoja del mapa (en grande): la casa en el medio, las calles y los lugares.
    {
      kind: 'rect',
      w: 70,
      h: 38,
      r: 2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: twice(100, 28, 0.01, 0.585),
    },
    { kind: 'rect', w: 7, h: 6, r: 0.5, fill: 'coral', frames: twice(96, 33, 0.04, 0.585) },
    { kind: 'poly', points: '-5,0 0,-4 5,0', fill: 'coral', frames: twice(96, 30, 0.07, 0.585) },
    ...street([68, 40], [8, 0], 8, 0.61),
    ...street([124, 45], [0, -7], 5, 0.68),
    { kind: 'circle', r: 3.2, fill: 'leaf', frames: drawn(111, 34, 0.725) },
    { kind: 'rect', w: 7, h: 3.5, r: 1, fill: 'sky', frames: drawn(130, 20, 0.73) },
    {
      kind: 'line',
      x2: 2.5,
      y2: -6,
      stroke: 'wood',
      sw: 1.8,
      frames: pencil,
    },
    // Cuando guía: un puntito que avanza por la calle del mapa.
    {
      kind: 'circle',
      r: 2.4,
      fill: 'violet',
      frames: [
        { t: 0, x: 100, y: 40, o: 0 },
        { t: LEAD[0], x: 100, y: 40, o: 0 },
        { t: LEAD[0] + 0.01, x: 100, y: 40, o: 1 },
        { t: LEAD[1], x: 120, y: 40, o: 1 },
        { t: 0.925, x: 120, y: 40, o: 1 },
        { t: 0.935, x: 120, y: 40, o: 0 },
      ],
    },
  ],
};

export default scene;
