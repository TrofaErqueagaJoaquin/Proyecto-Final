import {
  BODY,
  skeleton,
  standingHip,
  type Keyframe,
  type Limb,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';

// Entrenamiento en casa: el adulto y el adolescente, cada uno en su colchoneta, trotan en el lugar,
// hacen sentadillas contando, saltos abriendo brazos y piernas, una plancha contando hasta veinte
// y, después de repetir la serie, terminan estirando.
const teen = 0.85;
const DURATION = 20400;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);
// Un poco más arriba que el piso: al interpolar los ángulos el pie baja apenas entre cuadros.
const FLOOR = 129.3;

const deg = (rad: number) => (rad * 180) / Math.PI;
/** Ángulos de una pierna para que el pie quede en el piso en `footX` (rodilla hacia adelante). */
function legTo(hip: [number, number], footX: number, k: number): Limb {
  const len = BODY.thigh * k;
  const dx = footX - hip[0];
  const dy = FLOOR - hip[1];
  const d = Math.min(Math.hypot(dx, dy), 2 * len - 0.01);
  const upper = Math.atan2(dx, dy) + Math.acos(d / (2 * len));
  const knee: [number, number] = [hip[0] + Math.sin(upper) * len, hip[1] + Math.cos(upper) * len];
  return [deg(upper), deg(Math.atan2(footX - knee[0], FLOOR - knee[1]))];
}

/** Trote en el lugar: una rodilla arriba (`side` 1 o -1) o los dos pies abajo (`side` 0). */
function jog(x: number, k: number, side: -1 | 0 | 1): Pose {
  const base = { x, torso: 4, head: -4 };
  if (side === 0) {
    return {
      ...base,
      y: standingHip(k) + 0.5 * k,
      la: [10, 100],
      ra: [-10, 80],
      ll: [-6, -2],
      rl: [6, 2],
    };
  }
  const up: Limb = [72, 4];
  const down: Limb = [-4, -1];
  const front: Limb = [35, 135];
  const back: Limb = [-35, 40];
  return {
    ...base,
    y: standingHip(k) - 1.5 * k,
    la: side === 1 ? front : back,
    ra: side === 1 ? back : front,
    ll: side === 1 ? up : down,
    rl: side === 1 ? down : up,
  };
}

/** Sentadilla: la cadera baja y va hacia atrás, los pies quietos y los brazos adelante. */
function squat(x: number, k: number, depth: number): Pose {
  // Parado (depth 0) las piernas quedan estiradas, apenas sobre el piso.
  const top = FLOOR - 2 * BODY.thigh * k + 0.3;
  const hip: [number, number] = [x - 9 * depth * k, top + 14 * depth * k];
  return {
    x: hip[0],
    y: hip[1],
    torso: 30 * depth,
    head: -12 * depth,
    la: [-14 + 96 * depth, -8 + 98 * depth],
    ra: [14 + 74 * depth, 8 + 84 * depth],
    ll: legTo(hip, x - 4 * k, k),
    rl: legTo(hip, x + 5 * k, k),
  };
}

/** Salto abriendo: `open` de 0 (juntos) a 1 (abiertos), `lift` cuánto sube la cadera. */
function jack(x: number, k: number, open: number, lift: number): Pose {
  const spread = 6 + 20 * open;
  const legLen = (BODY.thigh + BODY.shin) * k;
  const ground = FLOOR - legLen * Math.cos((spread * Math.PI) / 180);
  return {
    x,
    y: ground - lift * k,
    torso: 0,
    la: [-14 - 150 * open, -8 - 165 * open],
    ra: [14 + 150 * open, 8 + 165 * open],
    ll: [-spread, -spread],
    rl: [spread, spread],
  };
}

/** Plancha sobre los antebrazos: el cuerpo recto, los codos y las puntas de los pies en el piso. */
function plank(x: number, k: number, sag = 0): Pose {
  return {
    x,
    y: FLOOR - 7.2 * k + sag,
    torso: 77,
    head: 10,
    la: [0, 90],
    ra: [4, 92],
    ll: [-77, -77],
    rl: [-75, -78],
  };
}
/** De rodillas con las manos en el piso (para bajar a la plancha y para levantarse). */
function kneel(x: number, k: number): Pose {
  return {
    x,
    y: FLOOR - 16 * k,
    torso: 55,
    head: 5,
    la: [-8, 10],
    ra: [-4, 14],
    ll: [0, -90],
    rl: [6, -86],
  };
}

/** Un cuadro a mitad de camino entre dos poses, con los pies apoyados (para no hundirlos). */
function between(a: Pose, b: Pose, k: number): Pose {
  const m = (u: number, v: number) => (u + v) / 2;
  const sa = skeleton(a, k);
  const sb = skeleton(b, k);
  const hip: [number, number] = [m(a.x, b.x), m(a.y, b.y)];
  return {
    x: hip[0],
    y: hip[1],
    torso: m(a.torso, b.torso),
    head: m(a.head ?? 0, b.head ?? 0),
    la: [m(a.la[0], b.la[0]), m(a.la[1], b.la[1])],
    ra: [m(a.ra[0], b.ra[0]), m(a.ra[1], b.ra[1])],
    ll: legTo(hip, m(sa.footL[0], sb.footL[0]), k),
    rl: legTo(hip, m(sa.footR[0], sb.footR[0]), k),
  };
}

/** Estirar: brazos arriba y, después, inclinarse a cada lado. */
function stretch(x: number, k: number, side: -1 | 0 | 1): Pose {
  const up = squat(x, k, 0);
  if (side === 0) return { ...up, la: [-172, -180], ra: [172, 180] };
  // Ángulos "por arriba" (-195 en vez de 165) para que el brazo no barra hacia abajo al moverse.
  return side === 1
    ? { ...up, torso: 18, head: 6, la: [-195, -208], ra: [150, 140] }
    : { ...up, torso: -18, head: -6, la: [-150, -140], ra: [195, 208] };
}

const JOG = [0, 3.6] as const;
const SQUATS = 3.6;
const JACKS = 7.6;
const PLANK = 11.4;
const STRETCH = 16.4;

function routine(x: number, k: number, plankX: number): Keyframe<Pose>[] {
  const up = squat(x, k, 0);
  const low = squat(x, k, 1);
  const knees = kneel(plankX + 4 * k, k);
  const flat = plank(plankX, k);
  return [
    // 1. Trote en el lugar.
    ...Array.from({ length: 24 }, (_, i) => ({
      t: s(JOG[0] + i * 0.15),
      ...jog(x, k, i % 2 === 0 ? 0 : i % 4 === 1 ? 1 : -1),
    })),
    { t: s(SQUATS), ...up },
    // 2. Tres sentadillas.
    ...[0, 1, 2].flatMap((i) =>
      [0.55, 1, 0.55, 0].map((depth, j) => ({
        t: s(SQUATS + i * 1.2 + (j + 1) * 0.3),
        ...squat(x, k, depth),
      })),
    ),
    { t: s(JACKS), ...jack(x, k, 0, 0) },
    // 3. Tres saltos abriendo y cerrando.
    ...[0, 1, 2].flatMap((i) => {
      const t = JACKS + i * 1.2;
      return [
        { t: s(t + 0.3), ...jack(x, k, 0.6, 8) },
        { t: s(t + 0.6), ...jack(x, k, 1, 0) },
        { t: s(t + 0.9), ...jack(x, k, 0.4, 8) },
        { t: s(t + 1.2), ...jack(x, k, 0, 0) },
      ];
    }),
    { t: s(PLANK), ...up },
    // 4. Baja a la plancha y la sostiene.
    { t: s(PLANK + 0.25), ...low },
    { t: s(PLANK + 0.375), ...between(low, knees, k) },
    { t: s(PLANK + 0.5), ...knees },
    { t: s(PLANK + 0.7), ...between(knees, flat, k) },
    { t: s(PLANK + 0.9), ...flat },
    { t: s(PLANK + 2.4), ...plank(plankX, k, 0.8) },
    { t: s(PLANK + 4.2), ...flat },
    // Se levanta.
    { t: s(PLANK + 4.4), ...between(flat, knees, k) },
    { t: s(PLANK + 4.6), ...knees },
    { t: s(PLANK + 4.7), ...between(knees, low, k) },
    { t: s(PLANK + 4.8), ...low },
    { t: s(STRETCH), ...up },
    // 5. Repiten la serie y terminan estirando.
    { t: s(STRETCH + 0.4), ...stretch(x, k, 0) },
    { t: s(STRETCH + 1.0), ...stretch(x, k, 0) },
    { t: s(STRETCH + 1.6), ...stretch(x, k, 1) },
    { t: s(STRETCH + 2.1), ...stretch(x, k, 0) },
    { t: s(STRETCH + 2.7), ...stretch(x, k, -1) },
    { t: s(STRETCH + 3.2), ...stretch(x, k, 0) },
    { t: s(STRETCH + 3.6), ...up },
  ];
}

/** Un número de la cuenta, que aparece en `sec` y dura `long` segundos. */
const count = (text: string, sec: number, long = 0.7): ShapeElement => ({
  kind: 'text',
  text,
  size: 12,
  fill: 'muted',
  frames: [
    { t: 0, x: 100, y: 40, o: 0 },
    { t: s(sec - 0.2), x: 100, y: 40, o: 0, s: 0.6 },
    { t: s(sec), x: 100, y: 40, o: 1, s: 1 },
    { t: s(sec + long), x: 100, y: 40, o: 1, s: 1 },
    { t: s(sec + long + 0.2), x: 100, y: 40, o: 0, s: 1 },
  ],
});

const mat = (x: number, w: number, fill: 'sky' | 'sun'): ShapeElement => ({
  kind: 'rect',
  w,
  h: 3.5,
  r: 1.5,
  fill,
  frames: [{ t: 0, x, y: 132 }],
});

/** Visible entre `from` y `to` (en segundos, con fundido corto). */
const shown = (x: number, y: number, from: number, to: number) => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.3), x, y, o: 1 },
  { t: s(to), x, y, o: 1 },
  { t: s(to + 0.3), x, y, o: 0 },
];

const scene: Scene = {
  duration: DURATION,
  still: 0.206,
  bg: 'mint',
  // Trote · sentadillas · saltos abriendo · plancha · repetir y estirar.
  chapters: [
    { from: s(JOG[0]), to: s(JOG[1]) },
    { from: s(SQUATS), to: s(JACKS) },
    { from: s(JACKS), to: s(PLANK) },
    { from: s(PLANK), to: s(PLANK + 4.2) },
    { from: s(STRETCH), to: s(STRETCH + 3.6) },
  ],
  elements: [
    mat(58, 76, 'sky'),
    mat(132, 64, 'sun'),
    { kind: 'figure', color: 'coral', frames: routine(64, 1, 52) },
    { kind: 'figure', color: 'violet', scale: teen, frames: routine(142, teen, 128) },
    // La cuenta de las sentadillas y de la plancha.
    count('1', SQUATS + 0.6),
    count('2', SQUATS + 1.8),
    count('3', SQUATS + 3.0),
    count('5', PLANK + 1.2),
    count('10', PLANK + 2.0),
    count('15', PLANK + 2.8),
    count('20', PLANK + 3.6, 0.5),
    // Repetir la serie: flecha que da la vuelta y "x3".
    {
      kind: 'path',
      d: 'M6 -4.5 A7 7 0 1 0 7 2 M7 -9 L6 -4.5 L1.5 -5.5',
      fill: 'none',
      stroke: 'muted',
      sw: 1.8,
      frames: shown(92, 36, STRETCH, STRETCH + 1.3),
    },
    {
      kind: 'text',
      text: 'x3',
      size: 11,
      fill: 'muted',
      frames: shown(109, 40, STRETCH, STRETCH + 1.3),
    },
  ],
};

export default scene;
