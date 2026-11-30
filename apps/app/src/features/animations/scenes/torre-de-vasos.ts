import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { sitFloor } from '../poses';

// Torre de vasos: el bebé, sentado en el piso, estira el brazo y derriba la torre; los vasos
// ruedan y el adulto, de rodillas enfrente, los vuelve a apilar contando.
const baby = 0.55;

// Bebé sentado mirando la torre: quieto, estirando el brazo o festejando.
const sit: Pose = sitFloor(58, baby);
const reach: Pose = { ...sit, torso: 35, ra: [143, 104], head: -10 };
const hit: Pose = { ...sit, torso: 38, ra: [152, 112], head: -10 };
const cheer: Pose = { ...sit, torso: -2, la: [200, 185], ra: [160, 175] };
const cheer2: Pose = { ...cheer, la: [220, 195], ra: [140, 165], head: 6 };

// Adulto sentado sobre los talones, mirando a la izquierda (hacia la torre).
const kneel: Pose = {
  x: 134,
  y: 120.5,
  torso: -20,
  la: [-20, 10],
  ra: [-10, 20],
  ll: [-55, 90],
  rl: [-50, 92],
};
// Agarra un vaso del piso (pick) y lo pone en la torre (put), de abajo hacia arriba.
const pick: Pose[] = [
  { ...kneel, torso: -58, la: [-7, -79], ra: [1, -79] },
  { ...kneel, torso: -53, la: [12, -68], ra: [20, -65] },
  { ...kneel, torso: -48, la: [27, -51], ra: [34, -47] },
  { ...kneel, torso: -43, la: [36, -31], ra: [40, -25] },
];
const put: Pose[] = [
  { ...kneel, torso: -66, la: [-28, -68], ra: [-17, -73] },
  { ...kneel, torso: -58, la: [-33, -89], ra: [-24, -94] },
  { ...kneel, torso: -51, la: [-47, -106], ra: [-39, -113] },
  { ...kneel, torso: -45, la: [-69, -116], ra: [-61, -126] },
];
// Momentos en que agarra y apoya cada vaso.
const PICK_T = [0.4, 0.53, 0.66, 0.79];
const PUT_T = [0.47, 0.6, 0.73, 0.86];

const TOWER_X = 84;
const slotY = (i: number) => 125.5 - 9 * i;
// Dónde cae cada vaso (acostado) y por dónde pasa mientras cae.
const fallen = [
  { x: 92, rot: 90 },
  { x: 99, rot: -90 },
  { x: 106, rot: 90 },
  { x: 113, rot: -90 },
];
const flight = [
  { t: 0.2, x: 88, y: 126, rot: 30 },
  { t: 0.21, x: 92, y: 119, rot: -40 },
  { t: 0.21, x: 96, y: 108, rot: 50 },
  { t: 0.2, x: 98, y: 94, rot: -60 },
];
const LAND_T = [0.23, 0.25, 0.26, 0.27];

const cups: ShapeElement[] = fallen.map((f, i) => {
  const tower = { x: TOWER_X, y: slotY(i), rot: 0 };
  const floor = { x: f.x, y: 125, rot: f.rot };
  const frames: Keyframe<Partial<Motion>>[] = [
    { t: 0, ...tower },
    { t: 0.17, ...tower },
    flight[i]!,
    { t: LAND_T[i]!, ...floor },
    { t: PICK_T[i]!, ...floor },
    { t: PUT_T[i]!, ...tower },
  ];
  return {
    kind: 'poly',
    points: '-5,4.5 5,4.5 3.8,-4.5 -3.8,-4.5',
    fill: i % 2 === 0 ? 'sky' : 'coral',
    stroke: 'white',
    sw: 0.8,
    frames,
  };
});

/** El número que cuenta el adulto al apoyar cada vaso. */
const count: ShapeElement[] = PUT_T.map((at, i) => ({
  kind: 'text',
  text: String(i + 1),
  size: 11,
  fill: 'leaf',
  frames: [
    { t: 0, x: 104, y: 72, o: 0 },
    { t: at - 0.01, x: 104, y: 74, o: 0 },
    { t: at + 0.01, x: 104, y: 72, o: 1 },
    { t: at + 0.07, x: 104, y: 68, o: 0 },
  ],
}));

const scene: Scene = {
  duration: 8000,
  still: 0.15,
  bg: 'leaf',
  elements: [
    {
      kind: 'figure',
      color: 'mint',
      scale: baby,
      frames: [
        { t: 0, ...sit },
        { t: 0.06, ...sit, head: -6 },
        { t: 0.14, ...reach },
        { t: 0.17, ...hit },
        { t: 0.23, ...sit },
        { t: 0.28, ...cheer },
        { t: 0.32, ...cheer2 },
        { t: 0.36, ...cheer },
        { t: 0.42, ...sit },
        { t: 0.88, ...sit, head: -8 },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...kneel },
        { t: 0.2, ...kneel, torso: -14, head: 8 },
        { t: 0.3, ...kneel, torso: -24 },
        ...PICK_T.flatMap((p, i) => [
          { t: p, ...pick[i]! },
          { t: PUT_T[i]!, ...put[i]! },
        ]),
        { t: 0.93, ...kneel },
      ],
    },
    ...cups,
    ...count,
  ],
};

export default scene;
