import {
  BODY,
  skeleton,
  type Keyframe,
  type Limb,
  type Motion,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';
import { stand, walkA, walkB } from '../poses';

// Caminata o bici con charla: parados, acuerdan un recorrido corto (el mapa con el camino); el
// adolescente elige por dónde ir (el cartel) y la música; después el adulto camina y el adolescente
// pedalea a su lado, el paisaje pasa y se turnan para hablar.
const teen = 0.9;
const D = 15.2; // segundos por vuelta
const at = (sec: number) => sec / D;
const MOVE: [number, number] = [8.4, 14.4]; // cuándo avanzan
const STEPS = 10; // medios pasos del adulto mientras avanzan
const STRIDE = 16.7; // lo que avanza un medio paso (el paisaje corre a esa velocidad)
const SCROLL = STEPS * STRIDE;
const SAMPLE = 0.1; // segundos entre cuadros calculados

/** Cuánto avanzaron (px) a los `sec` segundos: arrancan y frenan suave. */
function dist(sec: number): number {
  const u = Math.max(0, Math.min(1, (sec - MOVE[0]) / (MOVE[1] - MOVE[0])));
  return SCROLL * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
}
const secs = Array.from({ length: Math.round(D / SAMPLE) }, (_, i) => i * SAMPLE);

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de un brazo o una pierna para que la punta llegue a `target` (codo o rodilla hacia `bend`). */
function ik(
  root: [number, number],
  target: [number, number],
  l1: number,
  l2: number,
  bend: 1 | -1,
): Limb {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const open = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const upper = base + bend * open;
  const joint: [number, number] = [root[0] + Math.sin(upper) * l1, root[1] + Math.cos(upper) * l1];
  return [deg(upper), deg(Math.atan2(target[0] - joint[0], target[1] - joint[1]))];
}

// ── Bici (mirando a la derecha) ──
const REAR: [number, number] = [108, 121];
const FRONT: [number, number] = [146, 121];
const CRANK: [number, number] = [125, 121];
const SEAT: [number, number] = [118, 103];
const HEAD: [number, number] = [139, 102];
const GRIP: [number, number] = [137, 95];
const CRANK_R = 5;
const PEDAL_TURNS = 3;
const WHEEL_TURNS = 3; // entero: los rayos en cruz cierran el bucle sin saltar

/** Vueltas (de 0 a 1) del recorrido completo a los `sec` segundos. */
const turn = (sec: number) => dist(sec) / SCROLL;
// Pedaleo hacia adelante: abajo → atrás → arriba → adelante (sentido horario en pantalla).
const pedal = (sec: number, phase: number): [number, number] => {
  const a = -2 * Math.PI * (PEDAL_TURNS * turn(sec) + phase);
  return [CRANK[0] + Math.sin(a) * CRANK_R, CRANK[1] + Math.cos(a) * CRANK_R];
};

/** El adolescente: pedalea mientras avanzan; parado, apoya un pie, asiente, señala y elige. */
function rider(sec: number): Pose {
  const hip: [number, number] = [SEAT[0], SEAT[1] - 2];
  const moving = sec > MOVE[0] && sec < MOVE[1];
  // Asiente cuando acuerdan el recorrido.
  const nod = sec > 2.4 && sec < 3.2 ? 10 * Math.sin(((sec - 2.4) / 0.8) * 2 * Math.PI) : 0;
  const base: Pose = {
    x: hip[0],
    y: hip[1],
    torso: 24,
    head: -12 + nod,
    la: [0, 0],
    ra: [0, 0],
    ll: [0, 0],
    rl: [0, 0],
  };
  const neck = skeleton(base, teen).neck;
  const arm = ik(neck, GRIP, BODY.upperArm * teen, BODY.forearm * teen, -1);
  const leg = (target: [number, number]) => ik(hip, target, BODY.thigh * teen, BODY.shin * teen, 1);
  // Señala el cartel (de 4,8 a 6,4 s) y toca el celular del manubrio para elegir la música.
  const pointing = sec > 4.8 && sec < 6.4;
  const music = sec > 6.6 && sec < 7.6;
  const ra: Limb = pointing ? [95, 85] : music ? ik(neck, [134, 92], 12.6, 11.7, -1) : arm;
  return {
    ...base,
    la: arm,
    ra: pointing || music ? ra : [arm[0] - 6, arm[1] - 4],
    ll: moving ? leg(pedal(sec, 0)) : leg([121, 129.5]),
    rl: leg(pedal(sec, 0.5)),
  };
}

const wheel = (at0: [number, number]): ShapeElement[] => [
  {
    kind: 'circle',
    r: 9,
    fill: 'none',
    stroke: 'ink',
    sw: 2.2,
    frames: [{ t: 0, x: at0[0], y: at0[1] }],
  },
  {
    kind: 'path',
    d: 'M-8 0 H8 M0 -8 V8',
    fill: 'none',
    stroke: 'muted',
    sw: 1,
    frames: secs.map((s) => ({ t: at(s), x: at0[0], y: at0[1], rot: 360 * WHEEL_TURNS * turn(s) })),
  },
];

// ── Paisaje que corre hacia la izquierda ──
const CANOPY = 13;
// Un árbol aparece y desaparece del todo antes de que la copa toque el borde (así nunca se ve cortado).
const fade = (x: number) =>
  Math.max(0, Math.min(1, (x - CANOPY - 2) / 18, (200 - CANOPY - 2 - x) / 18));
/** Un objeto del fondo que corre a la izquierda; tres copias separadas por `SCROLL` hacen el bucle. */
function scenery(shape: Omit<ShapeElement, 'frames'>, start: number, dy: number): ShapeElement[] {
  return [-1, 0, 1].map((copy) => ({
    ...shape,
    frames: secs.map((s) => {
      const x = start - dist(s) - SCROLL * copy;
      return { t: at(s), x, y: dy, o: fade(x) };
    }),
  }));
}
const tree = (start: number): ShapeElement[] => [
  ...scenery({ kind: 'rect', w: 4, h: 26, r: 1.5, fill: 'wood' }, start, 117),
  ...scenery({ kind: 'circle', r: CANOPY, fill: 'leaf' }, start, 96),
];

// ── El cartel del camino (se queda atrás cuando arrancan) ──
const SIGN_X = 180;
const signFrames = (
  dx: number,
  dy: number,
  rot = 0,
  extra: (sec: number) => Partial<Motion> = () => ({}),
): Keyframe<Partial<Motion>>[] =>
  secs.map((s) => {
    const x = SIGN_X + dx - dist(s);
    return { t: at(s), x, y: dy, rot, o: Math.max(0, Math.min(1, (x - 150) / 20)), ...extra(s) };
  });
/** El elegido late y el otro se apaga un poco. */
const chosen = (s: number): Partial<Motion> =>
  s > 5.4 && s < 6.8 ? { s: 1 + 0.15 * Math.sin(((s - 5.4) / 1.4) * 3 * Math.PI) ** 2 } : {};
const dimmed = (s: number): Partial<Motion> => (s > 5.6 && s < MOVE[0] ? { o: 0.35 } : {});
const ARROW = '-11,-3.5 5,-3.5 5,-7 12,0 5,7 5,3.5 -11,3.5';

/** Aparece en `on` y se va en `off` (segundos). */
const pop = (x: number, y: number, on: number, off: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, s: 0.5 },
  { t: at(on), x, y, o: 0, s: 0.5 },
  { t: at(on + 0.25), x, y, o: 1, s: 1.1 },
  { t: at(on + 0.4), x, y, o: 1, s: 1 },
  { t: at(off), x, y, o: 1, s: 1 },
  { t: at(off + 0.3), x, y, o: 0, s: 1 },
];

// Globito de diálogo con tres puntos.
function bubble(x: number, y: number, from: number, to: number): ShapeElement[] {
  const show = (dx: number, dy: number) => pop(x + dx, y + dy, from, to);
  return [
    {
      kind: 'rect',
      w: 22,
      h: 15,
      r: 6,
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: show(0, 0),
    },
    { kind: 'circle', r: 1.8, fill: 'coral', frames: show(-6, 11) },
    { kind: 'circle', r: 1.2, fill: 'coral', frames: show(-9, 15) },
    { kind: 'text', text: '...', size: 11, fill: 'ink', frames: show(0, 3) },
  ];
}

// El mapa del recorrido: globito compartido con el camino punteado hasta el lugar.
const MAP: [number, number] = [96, 30];
const ROUTE: [number, number][] = [
  [-16, 7],
  [-10, 4],
  [-4, 5],
  [2, 2],
  [8, -2],
];
const notes = [6.9, 7.4].map((sec, i): ShapeElement => ({
  kind: 'path',
  d: 'M-2.6 0 a2.6 2 0 1 0 5.2 0 a2.6 2 0 1 0 -5.2 0 M2.6 0 V-9 L6.5 -6.5',
  fill: 'violet',
  stroke: 'violet',
  sw: 1.4,
  frames: [
    { t: 0, x: 140, y: 64, o: 0, s: 0.6 },
    { t: at(sec), x: 140, y: 64, o: 0, s: 0.6 },
    { t: at(sec + 0.3), x: 146 + i * 6, y: 54, o: 1, s: 1 },
    { t: at(sec + 1.0), x: 152 + i * 6, y: 40, o: 0, s: 1 },
  ],
}));

const riderFrames = secs.map((s) => ({ t: at(s), ...rider(s) }));
const walkT = Array.from({ length: STEPS - 1 }, (_, i) => {
  // Cuándo termina cada medio paso (cuando el paisaje corrió un paso más).
  const goal = STRIDE * (i + 1);
  let s = MOVE[0];
  while (dist(s) < goal && s < MOVE[1]) s += 0.01;
  return s;
});

const scene: Scene = {
  duration: D * 1000,
  still: at(10.6),
  bg: 'mint',
  chapters: [
    { from: 0, to: at(4.4) },
    { from: at(4.4), to: at(MOVE[0]) },
    { from: at(MOVE[0]), to: at(MOVE[1]) },
  ],
  elements: [
    { kind: 'circle', r: 9, fill: 'sun', frames: [{ t: 0, x: 172, y: 28, o: 0.8 }] },
    ...tree(24 + SCROLL),
    // El cartel con los dos caminos.
    { kind: 'line', x2: 0, y2: 56, stroke: 'wood', sw: 2.4, frames: signFrames(-2, 74) },
    { kind: 'poly', points: ARROW, fill: 'sky', frames: signFrames(0, 80, -12, chosen) },
    { kind: 'poly', points: ARROW, fill: 'leaf', frames: signFrames(0, 98, 12, dimmed) },
    // Bici: ruedas, cuadro, manubrio, asiento, pedalera y el celular con la música.
    ...wheel(REAR),
    ...wheel(FRONT),
    {
      kind: 'path',
      d: `M${REAR} L${CRANK} L${SEAT} Z M${CRANK} L${HEAD} L${SEAT} M${HEAD} L${FRONT} M${HEAD} L${GRIP} l-3 0`,
      fill: 'none',
      stroke: 'sky',
      sw: 2.4,
      frames: [{ t: 0, x: 0, y: 0 }],
    },
    { kind: 'rect', w: 4, h: 6, r: 1, fill: 'night', frames: [{ t: 0, x: 134, y: 92, rot: 20 }] },
    {
      kind: 'line',
      x2: 8,
      y2: 0,
      stroke: 'ink',
      sw: 2.6,
      frames: [{ t: 0, x: SEAT[0] - 5, y: SEAT[1] - 1 }],
    },
    {
      kind: 'line',
      x2: 0,
      y2: CRANK_R,
      stroke: 'ink',
      sw: 1.6,
      frames: secs.map((s) => ({
        t: at(s),
        x: CRANK[0],
        y: CRANK[1],
        rot: 360 * PEDAL_TURNS * turn(s),
      })),
    },
    { kind: 'figure', color: 'violet', scale: teen, frames: riderFrames },
    // Casco (sigue a la cabeza del ciclista).
    {
      kind: 'path',
      d: 'M-9.2 1 A9.2 9.2 0 0 1 9.2 1 L11.5 2 Z',
      fill: 'coral',
      frames: riderFrames.map((f) => {
        const h = skeleton(f, teen).head;
        return { t: f.t, x: h[0], y: h[1], rot: f.torso + (f.head ?? 0) };
      }),
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...stand(62) },
        // Señala el mapa: "¿vamos por la costa?".
        { t: at(0.5), ...stand(62), ra: [140, 150], head: -6 },
        { t: at(2.2), ...stand(62), ra: [140, 150], head: -6 },
        { t: at(2.6), ...stand(62), head: 8 },
        { t: at(4.4), ...stand(62) },
        { t: at(5.0), ...stand(62), head: 10 },
        { t: at(MOVE[0]), ...stand(62) },
        ...walkT.map((s, i) => ({ t: at(s), ...(i % 2 === 0 ? walkA(62) : walkB(62)) })),
        { t: at(MOVE[1]), ...stand(62) },
      ],
    },
    // El mapa del recorrido.
    {
      kind: 'rect',
      w: 50,
      h: 28,
      r: 7,
      fill: 'cream',
      stroke: 'sky',
      sw: 1.6,
      frames: pop(...MAP, 0.4, 4.0),
    },
    { kind: 'circle', r: 2, fill: 'sky', frames: pop(MAP[0] - 10, MAP[1] + 20, 0.4, 4.0) },
    { kind: 'circle', r: 1.3, fill: 'sky', frames: pop(MAP[0] - 14, MAP[1] + 25, 0.4, 4.0) },
    {
      kind: 'path',
      d: 'M-20 0 Q-14 -3 -8 0 T4 0 T16 0',
      fill: 'none',
      stroke: 'sky',
      sw: 1.4,
      frames: pop(MAP[0] + 2, MAP[1] + 9, 0.5, 4.0),
    },
    ...ROUTE.map(([dx, dy], i): ShapeElement => ({
      kind: 'circle',
      r: 1.4,
      fill: 'ink',
      frames: pop(MAP[0] + dx, MAP[1] + dy - 4, 0.8 + i * 0.25, 4.0),
    })),
    {
      kind: 'path',
      d: 'M0 6 C -4 0, -5 -2, -5 -4 A5 5 0 0 1 5 -4 C 5 -2, 4 0, 0 6 Z',
      fill: 'coral',
      frames: pop(MAP[0] + 15, MAP[1] - 9, 2.1, 4.0),
    },
    {
      kind: 'path',
      d: 'M-3.5 0 L-1 2.5 L4 -3.5',
      fill: 'none',
      stroke: 'leaf',
      sw: 2.2,
      frames: pop(MAP[0] + 26, MAP[1] - 13, 3.1, 4.0),
    },
    ...notes,
    ...bubble(78, 36, 9.0, 11.0),
    ...bubble(150, 44, 11.4, 13.7),
  ],
};

export default scene;
