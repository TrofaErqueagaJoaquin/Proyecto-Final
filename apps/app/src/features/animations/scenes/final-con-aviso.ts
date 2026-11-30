import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { holdFront, stand, walkA, walkB } from '../poses';

// Final con aviso: antes de prender la tele acuerdan "30 min"; el adulto avisa "5 min" y "el
// último" señalando el reloj; el chico va y apaga la tele él mismo, y lo espera una actividad
// puente: jugar a la pelota con el adulto.
const k = 0.7;
const TV = { x: 38, y: 95 };

/** La misma pose mirando hacia el otro lado. */
const flip = (p: Pose): Pose => ({
  ...p,
  torso: -p.torso,
  head: -(p.head ?? 0),
  la: [-p.la[0], -p.la[1]],
  ra: [-p.ra[0], -p.ra[1]],
  ll: [-p.ll[0], -p.ll[1]],
  rl: [-p.rl[0], -p.rl[1]],
});

// Chico sentado en el piso mirando la tele (a la izquierda).
const watching: Pose = {
  x: 92,
  y: 127.3,
  torso: 4,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
// Contesta "dale" levantando la mano.
const agreeing: Pose = { ...watching, ra: [150, 170], head: -6 };
// Para levantarse (y volver a sentarse) sin que los pies atraviesen el piso: primero junta las
// rodillas, después se para desde cuclillas (con las dos rodillas hacia la tele) y se endereza.
const kneesUp: Pose = { ...watching, torso: -6, ll: [-136, -22], rl: [-132, -18] };
const halfUp = (x: number): Pose => ({
  x,
  y: 114,
  torso: -22,
  head: 6,
  la: [-35, -20],
  ra: [-45, -30],
  ll: [-52, 40],
  rl: [-48, 42],
});
const almostUp = (x: number): Pose => ({
  x,
  y: 110,
  torso: -10,
  head: 3,
  la: [-25, -15],
  ra: [-30, -20],
  ll: [-25, 15],
  rl: [-21, 17],
});
// Inclinado hacia la tele, con el dedo en el botón.
const pressing: Pose = { ...stand(72, k), torso: -20, la: [-14, -8], ra: [-40, -34] };
// El adulto, mirando al chico: le habla con la mano, señala el reloj o levanta un dedo.
const facing = flip(stand(132));
const telling: Pose = { ...facing, la: [-60, -120] };
const pointing: Pose = { ...stand(132), la: [-142, -142] };
const lastOne: Pose = { ...facing, la: [-150, -178], head: -6 };
const holding = flip(holdFront(162));
const tossing: Pose = { ...holding, la: [-110, -150], ra: [-120, -160] };

const ball = (x: number, y: number, o = 1) => ({ x, y, o });
const screenOff = (o: number) => ({ ...TV, o });

/** Muestra algo (globito, texto) entre `a` y `b`, con un fundido corto. */
const showing = (x: number, y: number, a: number, b: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: a, x, y, o: 0, s: 0.7 },
  { t: a + 0.015, x, y, o: 1, s: 1 },
  { t: b, x, y, o: 1, s: 1 },
  { t: b + 0.015, x, y, o: 0, s: 0.7 },
];
/** Un globito con un texto adentro y la colita hacia quien habla. */
const bubble = (
  x: number,
  y: number,
  w: number,
  tail: [number, number],
  spans: [number, number][],
): ShapeElement[] => [
  {
    kind: 'rect',
    w,
    h: 15,
    r: 6,
    fill: 'cream',
    stroke: 'coral',
    sw: 1.6,
    frames: spans.flatMap(([a, b], i) => showing(x, y, a, b).slice(i === 0 ? 0 : 1)),
  },
  {
    kind: 'circle',
    r: 1.8,
    fill: 'coral',
    frames: spans.flatMap(([a, b], i) => showing(...tail, a, b).slice(i === 0 ? 0 : 1)),
  },
];
const label = (text: string, x: number, y: number, a: number, b: number): ShapeElement => ({
  kind: 'text',
  text,
  size: 10,
  fill: 'ink',
  frames: showing(x, y + 3.5, a, b),
});

const tick: ShapeElement = {
  kind: 'line',
  x2: 0,
  y2: -6.5,
  stroke: 'ink',
  sw: 1.6,
  frames: [
    ...Array.from({ length: 12 }, (_, i) => ({ t: i / 12, x: 100, y: 30, rot: i * 30 })),
    { t: 1, x: 100, y: 30, rot: 360 },
  ],
};

const scene: Scene = {
  duration: 20000,
  still: 0.27,
  bg: 'sky',
  chapters: [
    { from: 0, to: 0.2 },
    { from: 0.2, to: 0.43 },
    { from: 0.43, to: 0.64 },
    { from: 0.64, to: 0.87 },
  ],
  elements: [
    // Reloj en la pared.
    {
      kind: 'circle',
      r: 10,
      fill: 'cream',
      stroke: 'ink',
      sw: 2,
      frames: [{ t: 0, x: 100, y: 30 }],
    },
    { kind: 'line', x2: 4, y2: 0, stroke: 'ink', sw: 1.8, frames: [{ t: 0, x: 100, y: 30 }] },
    tick,
    // Mueble y tele, con un dibujito en la pantalla mientras está prendida.
    { kind: 'rect', w: 48, h: 20, r: 2, fill: 'wood', frames: [{ t: 0, x: TV.x, y: 120 }] },
    { kind: 'rect', w: 8, h: 3, fill: 'ink', frames: [{ t: 0, x: TV.x, y: 109.5 }] },
    {
      kind: 'rect',
      w: 44,
      h: 28,
      r: 3,
      fill: 'sky',
      stroke: 'ink',
      sw: 2.4,
      frames: [{ t: 0, ...TV }],
    },
    { kind: 'path', d: 'M-19 12 Q-6 0 8 12 Z', fill: 'leaf', frames: [{ t: 0, ...TV }] },
    {
      kind: 'circle',
      r: 3.5,
      fill: 'sun',
      frames: [
        { t: 0, x: TV.x - 8, y: TV.y - 4 },
        { t: 0.125, x: TV.x + 10, y: TV.y - 7 },
        { t: 0.25, x: TV.x - 8, y: TV.y - 4 },
        { t: 0.375, x: TV.x + 10, y: TV.y - 7 },
        { t: 0.5, x: TV.x - 8, y: TV.y - 4 },
        { t: 0.625, x: TV.x + 10, y: TV.y - 7 },
        { t: 0.75, x: TV.x - 8, y: TV.y - 4 },
        { t: 0.875, x: TV.x + 10, y: TV.y - 7 },
      ],
    },
    // Pantalla apagada (tapa el dibujito): se prende después del acuerdo y la apaga el chico.
    {
      kind: 'rect',
      w: 41.6,
      h: 25.6,
      r: 2,
      fill: 'night',
      frames: [
        { t: 0, ...screenOff(0.92) },
        { t: 0.165, ...screenOff(0.92) },
        { t: 0.185, ...screenOff(0) },
        { t: 0.6, ...screenOff(0) },
        { t: 0.615, ...screenOff(0.92) },
      ],
    },
    // Botón de encendido.
    { kind: 'circle', r: 1.8, fill: 'coral', frames: [{ t: 0, x: TV.x + 17, y: TV.y + 11 }] },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        // 1. Escucha cuánto va a durar y dice que sí.
        { t: 0, ...watching },
        { t: 0.03, ...watching, head: 10 },
        { t: 0.09, ...watching, head: 10 },
        { t: 0.115, ...agreeing },
        { t: 0.135, ...agreeing, head: 8 },
        { t: 0.155, ...agreeing },
        { t: 0.18, ...watching },
        // 2. Mira la tele y escucha los avisos.
        { t: 0.24, ...watching, head: 10 },
        { t: 0.3, ...watching, head: -4 },
        { t: 0.33, ...watching, head: 10 },
        { t: 0.39, ...watching, head: -4 },
        // 3. Se levanta y apaga la tele.
        { t: 0.43, ...watching },
        { t: 0.45, ...kneesUp },
        { t: 0.475, ...halfUp(89) },
        { t: 0.5, ...almostUp(86) },
        { t: 0.525, ...flip(stand(84, k)) },
        { t: 0.555, ...flip(walkA(78, k)) },
        { t: 0.585, ...pressing },
        { t: 0.64, ...pressing },
        // 4. Va a jugar a la pelota con el adulto.
        { t: 0.665, ...walkA(84, k) },
        { t: 0.69, ...walkB(96, k) },
        { t: 0.715, ...stand(106, k), la: [-150, -175], ra: [150, 175] },
        { t: 0.75, ...holdFront(108, k) },
        { t: 0.775, ...holdFront(108, k) },
        { t: 0.795, ...holdFront(108, k), la: [100, 150], ra: [110, 160] },
        { t: 0.83, ...stand(108, k) },
        { t: 0.87, ...stand(108, k) },
        // Vuelve a sentarse (cierre de la vuelta).
        { t: 0.9, ...flip(walkA(102, k)) },
        { t: 0.92, ...flip(walkB(96, k)) },
        { t: 0.945, ...almostUp(94) },
        { t: 0.965, ...halfUp(93) },
        { t: 0.985, ...kneesUp },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        // 1. Le dice al chico cuánto va a durar.
        { t: 0, ...facing },
        { t: 0.025, ...telling },
        { t: 0.06, ...telling, la: [-70, -130] },
        { t: 0.095, ...telling },
        { t: 0.12, ...facing },
        { t: 0.2, ...facing },
        // 2. Avisa "5 min" señalando el reloj, y después "el último".
        { t: 0.23, ...pointing },
        { t: 0.31, ...pointing },
        { t: 0.335, ...lastOne },
        { t: 0.4, ...lastOne },
        { t: 0.43, ...facing },
        // 3. Va a buscar la pelota mientras el chico apaga la tele.
        { t: 0.455, ...stand(132) },
        { t: 0.48, ...walkA(142) },
        { t: 0.505, ...walkB(152) },
        { t: 0.53, ...holding },
        // 4. Juegan a la pelota.
        { t: 0.7, ...holding },
        { t: 0.725, ...tossing },
        { t: 0.75, ...flip(stand(162)) },
        { t: 0.795, ...holding },
        { t: 0.87, ...holding },
        // Vuelve a su lugar (cierre de la vuelta).
        { t: 0.89, ...flip(stand(162)) },
        { t: 0.92, ...flip(walkA(152)) },
        { t: 0.95, ...flip(walkB(141)) },
        { t: 0.98, ...facing },
      ],
    },
    // La pelota de la actividad puente: aparece en las manos del adulto y van y vienen.
    {
      kind: 'circle',
      r: 4,
      fill: 'coral',
      stroke: 'white',
      sw: 1,
      frames: [
        { t: 0, ...ball(138, 76, 0) },
        { t: 0.51, ...ball(138, 76, 0) },
        { t: 0.53, ...ball(138, 76) },
        { t: 0.7, ...ball(138, 76) },
        { t: 0.725, ...ball(131, 56) },
        { t: 0.75, ...ball(127, 90) },
        { t: 0.775, ...ball(127, 90) },
        { t: 0.795, ...ball(132, 60) },
        { t: 0.815, ...ball(138, 76) },
        { t: 0.87, ...ball(138, 76) },
        { t: 0.885, ...ball(138, 76, 0) },
      ],
    },
    // Globitos del adulto ("30 min", "5 min", "el último") y del chico ("dale").
    ...bubble(
      154,
      36,
      56,
      [145, 48],
      [
        [0.025, 0.1],
        [0.235, 0.4],
      ],
    ),
    label('30 min', 154, 36, 0.025, 0.1),
    label('5 min', 154, 36, 0.235, 0.31),
    label('el último', 154, 36, 0.325, 0.4),
    ...bubble(112, 80, 30, [103, 90], [[0.115, 0.165]]),
    label('dale', 112, 80, 0.115, 0.165),
  ],
};

export default scene;
