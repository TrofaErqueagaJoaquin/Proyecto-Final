import type { Keyframe, Motion, Pose, Scene } from '../engine';
import { crouch, stand, walkA, walkB } from '../poses';

// ¿Flota o se hunde?: antes de tirar el corcho, el chico adivina (piensa: ¿arriba o abajo?);
// lo prueba y compara (¡flota!); después la cuchara se hunde, y al final los separa en dos
// grupos: los que flotan y los que se hunden.
const k = 0.7;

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

const S = stand(92, k);
// Levanta el objeto y lo mira; se toca el mentón para pensar.
const look: Pose = { ...S, ra: [150, 140], head: -8 };
const think: Pose = { ...look, la: [40, 170], head: -12 };
// Se inclina sobre el recipiente y lo suelta.
const lean: Pose = { ...S, torso: 12, ra: [105, 100], head: 8 };
const cheer: Pose = { ...S, la: [-150, -175], ra: [150, 175] };
// Agachado junto al recipiente: saca el corcho (izquierda) y la cuchara del fondo (derecha).
const reach: Pose = { ...crouch(96, k), y: 113.3, torso: 40, la: [70, 10], ra: [31, 31], head: 10 };
// Lleva los dos objetos hacia la mesita de los grupos (mirando a la izquierda).
const carry: Pick<Pose, 'la' | 'ra'> = { la: [-40, -95], ra: [-50, -100] };
const putSink: Pose = { ...flip(stand(68, k)), la: [-40, -95], ra: [-62, -52], head: 8 };
const putFloat: Pose = {
  ...flip(stand(62, k)),
  torso: -25,
  la: [-60, -60],
  ra: [-20, -10],
  head: 12,
};

/** Aparece entre `a` y `b` con un fundido corto (y se va). */
const showing = (
  x: number,
  y: number,
  a: number,
  b: number,
  extra: Partial<Motion> = {},
): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0, ...extra },
  { t: a, x, y, o: 0, s: 0.6, ...extra },
  { t: a + 0.015, x, y, o: 1, s: 1, ...extra },
  { t: b, x, y, o: 1, s: 1, ...extra },
  { t: b + 0.015, x, y, o: 0, s: 0.6, ...extra },
];

const UP = 'M0 6 L0 -6 M-4 -2 L0 -6 L4 -2';
const DOWN = 'M0 -6 L0 6 M-4 2 L0 6 L4 2';
const CHECK = 'M-4 0 L-1 3.5 L4.5 -3.5';
const BUBBLE = { x: 66, y: 48 };
const BOWL = 'M-8 -4 Q -8 4, 0 4 Q 8 4, 8 -4 Z';

const scene: Scene = {
  duration: 18000,
  still: 0.36,
  bg: 'sky',
  chapters: [
    { from: 0, to: 0.22 },
    { from: 0.22, to: 0.42 },
    { from: 0.62, to: 0.94 },
  ],
  elements: [
    // Recipiente con agua.
    {
      kind: 'rect',
      w: 64,
      h: 34,
      r: 6,
      fill: 'cream',
      stroke: 'muted',
      sw: 2.5,
      frames: [{ t: 0, x: 140, y: 113 }],
    },
    { kind: 'rect', w: 58, h: 22, r: 4, fill: 'sky', frames: [{ t: 0, x: 140, y: 118, o: 0.55 }] },
    // La mesita de los dos grupos: arriba los que flotan, abajo los que se hunden.
    {
      kind: 'path',
      d: 'M-16 0 V20 M16 0 V20',
      fill: 'none',
      stroke: 'wood',
      sw: 2.4,
      frames: [{ t: 0, x: 40, y: 110 }],
    },
    { kind: 'rect', w: 42, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 40, y: 108 }] },
    { kind: 'circle', r: 2.6, fill: 'muted', frames: [{ t: 0, x: 47, y: 101 }] },
    {
      kind: 'ellipse',
      rx: 4.5,
      ry: 2,
      fill: 'leaf',
      frames: [{ t: 0, x: 27, y: 100.5, rot: -20 }],
    },
    { kind: 'path', d: BOWL, fill: 'mint', frames: [{ t: 0, x: 30, y: 102 }] },
    { kind: 'path', d: BOWL, fill: 'coral', frames: [{ t: 0, x: 50, y: 102 }] },
    {
      kind: 'path',
      d: UP,
      fill: 'none',
      stroke: 'mint',
      sw: 2.2,
      frames: [{ t: 0, x: 30, y: 86 }],
    },
    {
      kind: 'path',
      d: DOWN,
      fill: 'none',
      stroke: 'coral',
      sw: 2.2,
      frames: [{ t: 0, x: 50, y: 86 }],
    },
    {
      kind: 'figure',
      color: 'violet',
      scale: k,
      frames: [
        // 1. Mira el corcho y piensa si va a flotar o hundirse.
        { t: 0, ...S, ra: [60, 40] },
        { t: 0.03, ...look },
        { t: 0.07, ...think },
        { t: 0.1, ...think, head: -2 },
        { t: 0.13, ...think },
        { t: 0.16, ...look, head: 4 },
        { t: 0.18, ...look, head: -8 },
        { t: 0.22, ...look },
        // 2. Lo tira y compara: ¡flota, como pensaba!
        { t: 0.26, ...lean },
        { t: 0.29, ...lean },
        { t: 0.32, ...S },
        { t: 0.35, ...cheer },
        { t: 0.38, ...S, la: [-150, -165], ra: [150, 165] },
        { t: 0.41, ...look },
        // La cuchara: piensa que se hunde, la tira y se hunde.
        { t: 0.44, ...look },
        { t: 0.47, ...think },
        { t: 0.5, ...look },
        { t: 0.53, ...lean },
        { t: 0.56, ...lean },
        { t: 0.59, ...S },
        // 3. Los saca y los separa en dos grupos.
        { t: 0.62, ...S },
        { t: 0.66, ...reach },
        { t: 0.69, ...reach, la: [60, 0], ra: [25, 20] },
        { t: 0.72, ...S, ...carry },
        { t: 0.745, ...flip(walkA(84, k)), ...carry },
        { t: 0.77, ...flip(walkB(76, k)), ...carry },
        { t: 0.79, ...flip(stand(68, k)), ...carry },
        { t: 0.815, ...putSink },
        { t: 0.835, ...putSink, ra: [-40, -20] },
        { t: 0.86, ...flip(walkA(65, k)), ...carry, ra: [-20, -10] },
        { t: 0.88, ...flip(stand(62, k)), la: [-40, -95], ra: [-20, -10] },
        { t: 0.905, ...putFloat },
        { t: 0.925, ...putFloat, la: [-40, -20] },
        { t: 0.94, ...flip(stand(62, k)), la: [-150, -175], ra: [150, 175] },
        // Vuelve al recipiente (cierre de la vuelta).
        { t: 0.955, ...walkA(70, k) },
        { t: 0.97, ...walkB(78, k) },
        { t: 0.985, ...walkA(86, k) },
      ],
    },
    // Corcho: en la mano, cae y flota; después va al grupo de los que flotan.
    {
      kind: 'rect',
      w: 9,
      h: 7,
      r: 2,
      fill: 'wood',
      frames: [
        { t: 0, x: 106.3, y: 97, o: 0 },
        { t: 0.015, x: 105.5, y: 91 },
        { t: 0.03, x: 102.7, y: 69.5 },
        { t: 0.22, x: 102.7, y: 69.5 },
        { t: 0.26, x: 115, y: 86.5 },
        { t: 0.27, x: 115, y: 86.5 },
        { t: 0.3, x: 120, y: 106 },
        { t: 0.33, x: 120, y: 108 },
        { t: 0.36, x: 120, y: 105 },
        { t: 0.39, x: 120, y: 107 },
        { t: 0.42, x: 120, y: 105.5 },
        { t: 0.66, x: 120, y: 106 },
        { t: 0.69, x: 118, y: 108.5 },
        { t: 0.72, x: 76.6, y: 91 },
        { t: 0.745, x: 67.5, y: 91.5 },
        { t: 0.77, x: 59.5, y: 91.5 },
        { t: 0.79, x: 52.6, y: 91 },
        { t: 0.835, x: 52.6, y: 91 },
        { t: 0.86, x: 48.5, y: 91.5 },
        { t: 0.88, x: 46.6, y: 91 },
        { t: 0.905, x: 36.5, y: 95.5 },
        { t: 0.92, x: 34, y: 98.5 },
        { t: 0.97, x: 34, y: 98.5 },
        { t: 0.995, x: 34, y: 98.5, o: 0 },
      ],
    },
    // Cuchara: aparece en la mano, cae y se va al fondo; después va al grupo de los que se hunden.
    {
      kind: 'path',
      d: 'M-8 0 L4 0 M4 0 a4 3 0 1 0 0.1 0',
      fill: 'none',
      stroke: 'ink',
      sw: 2.5,
      frames: [
        { t: 0, x: 102.7, y: 71.6, o: 0, rot: -90 },
        { t: 0.42, x: 102.7, y: 71.6, o: 0, rot: -90 },
        { t: 0.44, x: 102.7, y: 71.6, o: 1, rot: -90 },
        { t: 0.5, x: 102.7, y: 71.6, rot: -90 },
        { t: 0.53, x: 115, y: 84, rot: -60 },
        { t: 0.54, x: 115, y: 84, rot: -60 },
        { t: 0.57, x: 122, y: 110, rot: 40 },
        { t: 0.6, x: 121, y: 121, rot: 80 },
        { t: 0.66, x: 121, y: 121, rot: 80 },
        { t: 0.69, x: 118.2, y: 122.5, rot: 80 },
        { t: 0.72, x: 76.9, y: 99.7, rot: 80 },
        { t: 0.745, x: 67.8, y: 100.2, rot: 80 },
        { t: 0.77, x: 59.8, y: 100.2, rot: 80 },
        { t: 0.79, x: 52.9, y: 99.7, rot: 80 },
        { t: 0.815, x: 52, y: 97.5, rot: 30 },
        { t: 0.835, x: 51.5, y: 97.5, rot: 10 },
        { t: 0.97, x: 51.5, y: 97.5, rot: 10 },
        { t: 0.995, x: 51.5, y: 97.5, rot: 10, o: 0 },
      ],
    },
    // Globito de lo que piensa: ¿arriba (flota) o abajo (se hunde)?
    {
      kind: 'circle',
      r: 1.6,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [...showing(84, 70, 0.05, 0.4), ...showing(84, 70, 0.455, 0.605).slice(1)],
    },
    {
      kind: 'circle',
      r: 2.4,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [...showing(79, 64, 0.05, 0.4), ...showing(79, 64, 0.455, 0.605).slice(1)],
    },
    {
      kind: 'ellipse',
      rx: 19,
      ry: 13,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.4,
      frames: [
        ...showing(BUBBLE.x, BUBBLE.y, 0.05, 0.4),
        ...showing(BUBBLE.x, BUBBLE.y, 0.455, 0.605).slice(1),
      ],
    },
    // Duda entre las dos flechas y elige "flota" para el corcho.
    {
      kind: 'path',
      d: UP,
      fill: 'none',
      stroke: 'mint',
      sw: 2.2,
      frames: [
        { t: 0, x: 59, y: 48, o: 0 },
        { t: 0.05, x: 59, y: 48, o: 0, s: 0.6 },
        { t: 0.065, x: 59, y: 48, o: 1, s: 1 },
        { t: 0.09, x: 59, y: 48, s: 1.25 },
        { t: 0.11, x: 59, y: 48, s: 1 },
        { t: 0.15, x: 59, y: 48, s: 1 },
        { t: 0.17, x: 63, y: 48, s: 1.3 },
        { t: 0.4, x: 63, y: 48, s: 1.3 },
        { t: 0.415, x: 63, y: 48, s: 1, o: 0 },
      ],
    },
    {
      kind: 'path',
      d: DOWN,
      fill: 'none',
      stroke: 'coral',
      sw: 2.2,
      frames: [
        { t: 0, x: 73, y: 48, o: 0 },
        { t: 0.05, x: 73, y: 48, o: 0, s: 0.6 },
        { t: 0.065, x: 73, y: 48, o: 1, s: 1 },
        { t: 0.11, x: 73, y: 48, s: 1 },
        { t: 0.13, x: 73, y: 48, s: 1.25 },
        { t: 0.15, x: 73, y: 48, s: 1 },
        { t: 0.17, x: 73, y: 48, s: 0.6, o: 0 },
        // Para la cuchara elige "se hunde".
        { t: 0.455, x: 63, y: 48, s: 0.6, o: 0 },
        { t: 0.47, x: 63, y: 48, s: 1.3, o: 1 },
        { t: 0.605, x: 63, y: 48, s: 1.3, o: 1 },
        { t: 0.62, x: 63, y: 48, s: 1, o: 0 },
      ],
    },
    // Al probarlo: le acertó.
    {
      kind: 'path',
      d: CHECK,
      fill: 'none',
      stroke: 'leaf',
      sw: 2.4,
      frames: [...showing(74, 49, 0.31, 0.4), ...showing(74, 49, 0.565, 0.605).slice(1)],
    },
    {
      kind: 'text',
      text: '¡Flota!',
      size: 10,
      fill: 'mint',
      frames: showing(124, 88, 0.31, 0.415),
    },
    {
      kind: 'text',
      text: '¡Se hunde!',
      size: 10,
      fill: 'coral',
      frames: showing(150, 88, 0.565, 0.605),
    },
  ],
};

export default scene;
