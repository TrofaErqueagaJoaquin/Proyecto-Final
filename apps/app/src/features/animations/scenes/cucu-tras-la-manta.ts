import type { Keyframe, Motion, Pose, Scene } from '../engine';
import { sitFloor } from '../poses';

// Cucú con la manta: el adulto, sentado frente al bebé, se tapa la cara con la manta, se destapa
// de golpe abriendo los brazos y el bebé levanta los bracitos de la risa.
const baby = 0.55;
const adult: Pose = { ...sitFloor(64), torso: 0 };
// Tapado: las dos manos sostienen la manta delante de la cara.
const hidden: Pose = { ...adult, la: [-130, 181], ra: [131, 169] };
// Destapado: brazos abiertos, la manta colgando de la mano de atrás.
const open: Pose = { ...adult, la: [-120, 220], ra: [125, 150] };
const peek: Pose = { ...hidden, head: -4, torso: 2 };

// Bebé sentado mirando al adulto (sitFloor espejado).
const sit: Pose = {
  x: 130,
  y: 127.45,
  torso: -6,
  la: [-20, -60],
  ra: [-35, -75],
  ll: [-80, -95],
  rl: [-85, -92],
};
const laugh: Pose = { ...sit, torso: 4, la: [-150, -170], ra: [-210, -190], head: 8 };
const laugh2: Pose = { ...laugh, torso: -2, la: [-135, -160], ra: [-225, -200], head: -4 };

/** Visible entre `from` y `to` (con fundido corto). */
const shown = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: from, x, y, o: 0 },
  { t: from + 0.03, x, y, o: 1 },
  { t: to, x, y, o: 1 },
  { t: to + 0.03, x, y, o: 0 },
];

const scene: Scene = {
  duration: 6000,
  still: 0.5,
  bg: 'coral',
  elements: [
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        { t: 0, ...hidden },
        { t: 0.15, ...peek },
        { t: 0.3, ...hidden },
        { t: 0.36, ...open },
        { t: 0.5, ...open, torso: 3, head: -6 },
        { t: 0.68, ...open },
        { t: 0.84, ...hidden },
      ],
    },
    // La manta: delante de la cara (tapado) o colgando de la mano (destapado).
    {
      kind: 'path',
      d: 'M-13 -13 H13 V11 Q9.8 14.5 6.5 11 Q3.3 14.5 0 11 Q-3.3 14.5 -6.5 11 Q-9.8 14.5 -13 11 Z',
      fill: 'sun',
      stroke: 'wood',
      sw: 1.4,
      frames: [
        { t: 0, x: 64.5, y: 88, rot: 0 },
        { t: 0.15, x: 63.5, y: 88, rot: -3 },
        { t: 0.3, x: 64.5, y: 88, rot: 0 },
        { t: 0.36, x: 43.5, y: 91, rot: 8, s: 0.85 },
        { t: 0.5, x: 43, y: 91, rot: 2, s: 0.85 },
        { t: 0.68, x: 43.5, y: 91, rot: 8, s: 0.85 },
        { t: 0.84, x: 64.5, y: 88, rot: 0 },
      ],
    },
    {
      kind: 'figure',
      color: 'mint',
      scale: baby,
      frames: [
        { t: 0, ...sit },
        { t: 0.15, ...sit, head: 6 },
        { t: 0.3, ...sit },
        { t: 0.4, ...laugh },
        { t: 0.48, ...laugh2 },
        { t: 0.56, ...laugh },
        { t: 0.64, ...laugh2 },
        { t: 0.74, ...sit },
      ],
    },
    { kind: 'text', text: '¿dónde?', size: 9, fill: 'muted', frames: shown(66, 64, 0.04, 0.3) },
    { kind: 'text', text: '¡acá!', size: 11, fill: 'coral', frames: shown(84, 64, 0.36, 0.62) },
    // La risa del bebé.
    { kind: 'text', text: 'ja ja', size: 8, fill: 'mint', frames: shown(138, 88, 0.42, 0.66) },
  ],
};

export default scene;
