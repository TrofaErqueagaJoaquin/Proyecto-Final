import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { sitFloor, stand } from '../poses';

// Torre de vasos: el adulto se sienta en el piso con el bebé y los vasos, arma una torre de tres y
// el bebé la derriba. La vuelven a armar contando ("1", "2") y el bebé pone el último vaso arriba
// ("3").
const baby = 0.55;

// Bebé sentado mirando la torre: quieto, estirando el brazo, festejando o aplaudiendo.
const sit: Pose = sitFloor(58, baby);
const reach: Pose = { ...sit, torso: 30, ra: [9, 113], head: -10 };
const hit: Pose = { ...sit, torso: 35, ra: [37, 125], head: -10 };
const cheer: Pose = { ...sit, torso: -2, la: [200, 185], ra: [160, 175] };
const cheer2: Pose = { ...cheer, la: [220, 195], ra: [140, 165], head: 6 };
const clapOpen: Pose = { ...sit, la: [50, 150], ra: [80, 175] };
const clapShut: Pose = { ...sit, la: [57, 179], ra: [74, 171] };
// Recibe el vaso, lo acerca y lo pone arriba de la torre.
const takeCup: Pose = { ...sit, ra: [129, 91], head: -8 };
const holdCup: Pose = { ...sit, ra: [73, -177] };
const placeCup: Pose = { ...sit, torso: 30, ra: [85, 145], head: -12 };

// Adulto sentado sobre los talones, mirando a la izquierda (hacia la torre).
const AX = 126;
const kneel: Pose = {
  x: AX,
  y: 120.5,
  torso: -20,
  la: [-20, 10],
  ra: [-10, 20],
  ll: [-55, 90],
  rl: [-50, 92],
};
// Entre parado y sentado sobre los talones.
const lowering: Pose = { ...stand(AX), y: 105, torso: -10, ll: [-45, 50], rl: [-35, 55] };
// Agarra un vaso del piso (pick) y lo pone en la torre (put), de abajo hacia arriba.
const pick: Pose[] = [
  { ...kneel, torso: -53, la: [9, -69], ra: [16, -67] },
  { ...kneel, torso: -48, la: [27, -51], ra: [34, -47] },
  { ...kneel, torso: -43, la: [38, -28], ra: [42, -22] },
];
const put: Pose[] = [
  { ...kneel, torso: -66, la: [-8, -75], ra: [0, -76] },
  { ...kneel, torso: -58, la: [-15, -97], ra: [-7, -99] },
  { ...kneel, torso: -51, la: [-31, -118], ra: [-24, -122] },
];
// Le alcanza el vaso al bebé.
const handOut: Pose = { ...kneel, torso: -65, la: [-81, -113], ra: [-73, -127] };
const clap = (open: boolean): Pose => ({
  ...kneel,
  torso: -12,
  la: open ? [-50, -150] : [-45, -165],
  ra: open ? [-25, -170] : [-38, -168],
});

const TOWER_X = 80;
const slotY = (i: number) => 125.5 - 9 * i;
// Dónde quedan los vasos en el piso (acostados) y por dónde pasan cuando la torre se cae.
const fallen = [
  { x: 90, rot: 90 },
  { x: 98, rot: -90 },
  { x: 106, rot: 90 },
];
const flight = [
  { x: 84, y: 126, rot: 30 },
  { x: 88, y: 115, rot: -40 },
  { x: 93, y: 102, rot: 50 },
];

// Momentos: arma la torre (agarra y apoya cada vaso), el bebé la tira, la rearman contando y el
// bebé pone el último. Al final de la vuelta la tira de nuevo para empezar otra vez.
const BUILD = { pick: [0.19, 0.255, 0.32], put: [0.225, 0.29, 0.355] };
const KNOCK = { hit: 0.44, land: [0.462, 0.468, 0.474] };
const REBUILD = { pick: [0.565, 0.635], put: [0.6, 0.67] };
const LAST = { pick: 0.75, hand: 0.79, hold: 0.82, place: 0.86 };
const AGAIN = { hit: 0.955, land: [0.972, 0.976, 0.98] };

const cups: ShapeElement[] = fallen.map((f, i) => {
  const tower = { x: TOWER_X, y: slotY(i), rot: 0 };
  const floor = { x: f.x, y: 125, rot: f.rot };
  const knock = (hitAt: number, land: number): Keyframe<Partial<Motion>>[] => [
    { t: hitAt, ...tower },
    { t: hitAt + 0.008 + i * 0.003, ...flight[i]! },
    { t: land, ...floor },
  ];
  const rebuild: Keyframe<Partial<Motion>>[] =
    i < 2
      ? [
          { t: REBUILD.pick[i]!, ...floor },
          { t: REBUILD.put[i]!, ...tower },
        ]
      : [
          { t: LAST.pick, ...floor },
          { t: LAST.hand, x: 74, y: 104, rot: 0 },
          { t: LAST.hold, x: 65, y: 106, rot: 0 },
          { t: LAST.place, ...tower },
        ];
  return {
    kind: 'poly',
    points: '-5,4.5 5,4.5 3.8,-4.5 -3.8,-4.5',
    fill: i % 2 === 0 ? 'sky' : 'coral',
    stroke: 'white',
    sw: 0.8,
    frames: [
      { t: 0, ...floor },
      { t: BUILD.pick[i]!, ...floor },
      { t: BUILD.put[i]!, ...tower },
      ...knock(KNOCK.hit, KNOCK.land[i]!),
      ...rebuild,
      ...knock(AGAIN.hit, AGAIN.land[i]!),
    ],
  };
});

/** El número que se cuenta al apoyar cada vaso. */
const count: ShapeElement[] = [...REBUILD.put, LAST.place].map((at, i) => ({
  kind: 'text',
  text: String(i + 1),
  size: 12,
  fill: 'leaf',
  frames: [
    { t: 0, x: 100, y: 74, o: 0 },
    { t: at - 0.008, x: 100, y: 76, o: 0 },
    { t: at + 0.008, x: 100, y: 74, o: 1 },
    { t: at + 0.05, x: 100, y: 70, o: 0 },
  ],
}));

const scene: Scene = {
  duration: 21000,
  still: 0.36,
  bg: 'leaf',
  chapters: [
    // El adulto se sienta en el piso con el bebé y los vasos.
    { from: 0, to: 0.15 },
    // Apila tres vasos.
    { from: 0.17, to: 0.37 },
    // El bebé la derriba.
    { from: 0.395, to: 0.53 },
    // La vuelven a armar contando.
    { from: 0.545, to: 0.705 },
    // El bebé pone un vaso arriba de otro.
    { from: 0.725, to: 0.94 },
  ],
  elements: [
    {
      kind: 'figure',
      color: 'mint',
      scale: baby,
      frames: [
        { t: 0, ...sit },
        { t: 0.03, ...sit, head: 8 },
        { t: 0.06, ...sit, ra: [150, 170], head: 8 },
        { t: 0.08, ...sit, ra: [125, 150], head: 8 },
        { t: 0.1, ...sit, ra: [150, 170], head: 8 },
        { t: 0.13, ...sit },
        { t: 0.22, ...sit, head: -8 },
        { t: 0.3, ...sit },
        { t: 0.36, ...sit, head: -8 },
        // La derriba y festeja.
        { t: 0.4, ...sit },
        { t: 0.425, ...reach },
        { t: KNOCK.hit, ...hit },
        { t: 0.462, ...sit },
        { t: 0.475, ...cheer },
        { t: 0.495, ...cheer2 },
        { t: 0.515, ...cheer },
        { t: 0.535, ...sit },
        // Aplaude mientras cuentan.
        { t: 0.565, ...clapOpen },
        { t: 0.58, ...clapShut },
        { t: 0.6, ...clapOpen },
        { t: 0.615, ...clapShut },
        { t: 0.635, ...clapOpen },
        { t: 0.65, ...clapShut },
        { t: 0.67, ...clapOpen },
        { t: 0.69, ...sit },
        // Recibe el último vaso y lo pone arriba.
        { t: 0.765, ...sit, head: 6 },
        { t: LAST.hand, ...takeCup },
        { t: LAST.hold, ...holdCup },
        { t: 0.84, ...holdCup, head: -8 },
        { t: LAST.place, ...placeCup },
        { t: 0.875, ...sit },
        { t: 0.89, ...cheer },
        { t: 0.91, ...cheer2 },
        { t: 0.93, ...cheer },
        { t: 0.94, ...sit },
        { t: AGAIN.hit - 0.01, ...reach },
        { t: AGAIN.hit, ...hit },
        { t: 0.975, ...sit },
      ],
    },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        // Llega, saluda y se sienta en el piso.
        { t: 0, ...stand(AX) },
        { t: 0.025, ...stand(AX), la: [-140, -170] },
        { t: 0.045, ...stand(AX), la: [-125, -145] },
        { t: 0.065, ...stand(AX), la: [-140, -170] },
        { t: 0.085, ...stand(AX) },
        { t: 0.105, ...lowering },
        { t: 0.125, ...kneel },
        { t: 0.17, ...kneel, torso: -24 },
        ...BUILD.pick.flatMap((p, i) => [
          { t: p, ...pick[i]! },
          { t: BUILD.put[i]!, ...put[i]! },
        ]),
        { t: 0.38, ...kneel },
        { t: KNOCK.hit, ...kneel },
        { t: 0.46, ...kneel, torso: -14, head: 8 },
        { t: 0.53, ...kneel, torso: -24 },
        ...REBUILD.pick.flatMap((p, i) => [
          { t: p, ...pick[i]! },
          { t: REBUILD.put[i]!, ...put[i]! },
        ]),
        { t: 0.7, ...kneel },
        { t: LAST.pick, ...pick[2]! },
        { t: LAST.hand, ...handOut },
        { t: LAST.hold, ...kneel },
        { t: 0.875, ...clap(true) },
        { t: 0.89, ...clap(false) },
        { t: 0.905, ...clap(true) },
        { t: 0.92, ...clap(false) },
        { t: 0.935, ...clap(true) },
        { t: 0.95, ...kneel },
        { t: 0.97, ...kneel },
        { t: 0.985, ...lowering },
      ],
    },
    ...cups,
    ...count,
  ],
};

export default scene;
