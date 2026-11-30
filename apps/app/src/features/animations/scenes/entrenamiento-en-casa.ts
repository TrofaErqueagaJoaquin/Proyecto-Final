import {
  BODY,
  type Keyframe,
  type Limb,
  type Pose,
  type Scene,
  type ShapeElement,
} from '../engine';

// Entrenamiento en casa: el adulto y el adolescente, cada uno en su colchoneta, hacen tres
// sentadillas contando y después saltos abriendo brazos y piernas, al mismo tiempo.
const teen = 0.85;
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

function routine(x: number, k: number): Keyframe<Pose>[] {
  const up = squat(x, k, 0);
  return [
    { t: 0, ...up },
    { t: 0.04, ...up },
    // Tres sentadillas.
    ...[0, 1, 2].flatMap((i) => {
      const t = 0.04 + i * 0.13;
      return [0.55, 1, 0.55, 0].map((depth, j) => ({
        t: t + ((j + 1) * 0.13) / 4,
        ...squat(x, k, depth),
      }));
    }),
    { t: 0.47, ...up },
    // Dos saltos abriendo y cerrando.
    ...[0, 1].flatMap((i) => {
      const t = 0.5 + i * 0.2;
      return [
        { t, ...jack(x, k, 0, 0) },
        { t: t + 0.04, ...jack(x, k, 0.6, 8) },
        { t: t + 0.08, ...jack(x, k, 1, 0) },
        { t: t + 0.12, ...jack(x, k, 0.4, 8) },
        { t: t + 0.16, ...jack(x, k, 0, 0) },
      ];
    }),
    { t: 0.92, ...up },
  ];
}

/** El número de la cuenta, que aparece cuando bajan. */
const count = (text: string, t: number): ShapeElement => ({
  kind: 'text',
  text,
  size: 12,
  fill: 'muted',
  frames: [
    { t: 0, x: 100, y: 40, o: 0 },
    { t: t - 0.02, x: 100, y: 40, o: 0, s: 0.6 },
    { t, x: 100, y: 40, o: 1, s: 1 },
    { t: t + 0.06, x: 100, y: 40, o: 1, s: 1 },
    { t: t + 0.09, x: 100, y: 40, o: 0, s: 1 },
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

const scene: Scene = {
  duration: 8000,
  still: 0.105,
  bg: 'mint',
  elements: [
    mat(62, 52, 'sky'),
    mat(140, 46, 'sun'),
    { kind: 'figure', color: 'coral', frames: routine(64, 1) },
    { kind: 'figure', color: 'violet', scale: teen, frames: routine(142, teen) },
    count('1', 0.105),
    count('2', 0.235),
    count('3', 0.365),
  ],
};

export default scene;
