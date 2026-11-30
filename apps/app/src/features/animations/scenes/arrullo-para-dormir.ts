import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { stand, walkA } from '../poses';

// Arrullo antes de dormir: con la luna en la ventana, el adulto mece al bebé en brazos cantando
// bajito y después se agacha y lo acuesta boca arriba en la cuna.
const baby = 0.55;

// Adulto meciendo: se balancea de un lado al otro con el bebé en brazos.
const rockL: Pose = { ...stand(108), torso: -5, la: [-27, 33], ra: [20, 56], head: 8 };
const rockR: Pose = { ...stand(108), torso: 5, la: [-32, 43], ra: [31, 34], head: 14 };
// Un paso hacia la cuna (y de vuelta), sin soltar al bebé.
const step: Pose = { ...walkA(115), torso: 5, la: rockR.la, ra: rockR.ra, head: 14 };
// Agachado sobre la cuna, con las manos debajo del bebé.
const lay: Pose = {
  x: 122,
  y: 103,
  torso: 58,
  head: 10,
  la: [-14, 44],
  ra: [30, 41],
  ll: [20, -45],
  rl: [25, -40],
};
const watch: Pose = { ...stand(122), torso: 8, head: 18, la: [-10, -5], ra: [20, 10] };

// Bebé en brazos (acunado, envuelto en la mantita) y acostado en la cuna.
const heldL: Pose = {
  x: 105,
  y: 89,
  torso: 79,
  head: -10,
  la: [60, 100],
  ra: [70, 110],
  ll: [-70, -10],
  rl: [-60, -5],
};
const heldR: Pose = { ...heldL, x: 111, y: 87, torso: 100 };
const carried: Pose = { ...heldR, x: 118 };
const inCrib: Pose = {
  x: 152,
  y: 107,
  torso: 90,
  head: -10,
  la: [70, 100],
  ra: [80, 110],
  ll: [-100, -80],
  rl: [-96, -84],
};

const ROCK_T = [0, 0.09, 0.18, 0.27, 0.36];
const STEP_T = 0.42;
const LAY_T = 0.5;
const UP_T = 0.86;
const BACK_T = 0.92;

/** Una nota que sube despacio desde la boca del adulto. */
const note = (delay: number, dx: number): ShapeElement => ({
  kind: 'path',
  d: 'M-2.6 0 a2.6 2 0 1 0 5.2 0 a2.6 2 0 1 0 -5.2 0 M2.6 0 V-9 L6.5 -6.5',
  fill: 'violet',
  stroke: 'violet',
  sw: 1.4,
  frames: [
    { t: 0, x: 98, y: 56, o: 0, s: 0.6 },
    { t: delay, x: 98, y: 56, o: 0, s: 0.6 },
    { t: delay + 0.06, x: 92 + dx, y: 46, o: 0.9, s: 0.9 },
    { t: delay + 0.18, x: 86 + dx, y: 30, o: 0, s: 1 },
    { t: 0.99, x: 86 + dx, y: 30, o: 0, s: 1 },
  ],
});

/** Una "z" que sube desde la cuna. */
const zz = (delay: number, size: number): ShapeElement => ({
  kind: 'text',
  text: 'z',
  size,
  fill: 'violet',
  frames: [
    { t: 0, x: 174, y: 98, o: 0 },
    { t: delay, x: 174, y: 98, o: 0 },
    { t: delay + 0.04, x: 177, y: 88, o: 1 },
    { t: delay + 0.12, x: 181, y: 76, o: 0 },
  ],
});

const still = (x: number, y: number): Keyframe<Partial<Motion>>[] => [{ t: 0, x, y }];

// Barrotes del frente de la cuna (van delante del bebé).
const bars: ShapeElement[] = [138, 144, 150, 156, 162, 168, 174, 180].map((x) => ({
  kind: 'line',
  x2: 0,
  y2: 20,
  stroke: 'wood',
  sw: 1.4,
  frames: still(x, 93),
}));

const scene: Scene = {
  duration: 9000,
  still: 0.1,
  bg: 'sky',
  elements: [
    // Ventana de noche, con la luna y dos estrellas.
    { kind: 'rect', w: 40, h: 34, r: 2, fill: 'night', frames: still(46, 48) },
    {
      kind: 'path',
      d: 'M1.5 -5 A5.5 5.5 0 1 0 1.5 5 A4 4 0 1 1 1.5 -5 Z',
      fill: 'sun',
      frames: still(38, 42),
    },
    {
      kind: 'circle',
      r: 1.2,
      fill: 'white',
      frames: [
        { t: 0, x: 56, y: 38, o: 1 },
        { t: 0.5, x: 56, y: 38, o: 0.3 },
      ],
    },
    {
      kind: 'circle',
      r: 1,
      fill: 'white',
      frames: [
        { t: 0, x: 60, y: 55, o: 0.3 },
        { t: 0.5, x: 60, y: 55, o: 1 },
      ],
    },
    {
      kind: 'path',
      d: 'M-20 -17 H20 V17 H-20 Z M0 -17 V17',
      fill: 'none',
      stroke: 'wood',
      sw: 2.2,
      frames: still(46, 48),
    },
    // Cuna: patas, colchón y baranda de arriba y de abajo.
    { kind: 'line', x2: 0, y2: 40, stroke: 'wood', sw: 2.6, frames: still(132, 90) },
    { kind: 'line', x2: 0, y2: 40, stroke: 'wood', sw: 2.6, frames: still(186, 90) },
    { kind: 'rect', w: 52, h: 4, r: 1.5, fill: 'cream', frames: still(159, 111) },
    {
      kind: 'figure',
      color: 'mint',
      scale: baby,
      frames: [
        ...ROCK_T.map((t, i) => ({ t, ...(i % 2 === 0 ? heldL : heldR) })),
        { t: STEP_T, ...carried },
        { t: LAY_T, ...inCrib },
        { t: UP_T, ...inCrib },
        { t: BACK_T, ...carried },
        { t: 0.97, ...heldL },
      ],
    },
    // La mantita del bebé (lo envuelve en brazos y lo tapa en la cuna).
    {
      kind: 'ellipse',
      rx: 9,
      ry: 4.5,
      fill: 'sun',
      stroke: 'white',
      sw: 1,
      frames: [
        ...ROCK_T.map((t, i) =>
          i % 2 === 0 ? { t, x: 101, y: 92, rot: -20 } : { t, x: 107, y: 89, rot: 5 },
        ),
        { t: STEP_T, x: 114, y: 89, rot: 5 },
        { t: LAY_T, x: 145, y: 107, rot: 0 },
        { t: UP_T, x: 145, y: 107, rot: 0 },
        { t: BACK_T, x: 114, y: 89, rot: 5 },
        { t: 0.97, x: 101, y: 92, rot: -20 },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        ...ROCK_T.map((t, i) => ({ t, ...(i % 2 === 0 ? rockL : rockR) })),
        { t: STEP_T, ...step },
        { t: LAY_T, ...lay },
        { t: 0.57, ...lay, la: [-35, 20], ra: [0, 30] },
        { t: 0.63, ...watch },
        { t: 0.78, ...watch },
        { t: UP_T, ...lay },
        { t: BACK_T, ...step },
        { t: 0.97, ...rockL },
      ],
    },
    ...bars,
    { kind: 'line', x2: 54, y2: 0, stroke: 'wood', sw: 2.4, frames: still(132, 93) },
    { kind: 'line', x2: 54, y2: 0, stroke: 'wood', sw: 2.4, frames: still(132, 113) },
    note(0.02, 0),
    note(0.14, -5),
    note(0.26, 3),
    zz(0.6, 8),
    zz(0.7, 10),
  ],
};

export default scene;
