import type { Keyframe, Motion, Pose, Scene } from '../engine';
import { stand, walkA, walkB } from '../poses';

// Teatro de sombras: el chico apaga la luz y el adulto prende la linterna (apoyada en un banquito)
// y la apunta a la pared. El chico pone las manos en la luz: un perro que ladra y un pájaro que
// vuela. Después, el chico de rodillas hace el perro, el adulto el pájaro, y arman una historia.
const k = 0.7;
const SHADOW = { x: 166, y: 64 };
// En la historia el perro queda abajo y el pájaro arriba.
const DOG_B = { x: 164, y: 90, s: 0.72 };
const BIRD_B = { x: 170, y: 44 };
const PERCH = { x: DOG_B.x - 2, y: 72 };
// La linterna, sobre el banquito: apagada mira al techo; prendida, a la pared.
const TORCH = { x: 62, y: 95 };
const AIM = -16;
const REST = -45;

const A0: Pose = stand(46);
// Inclinado sobre la linterna, con la mano en ella.
const atTorch: Pose = { ...A0, torso: 22, head: -10, ra: [20, -10] };
const AW = 96;
// Pájaro del adulto, parado detrás del chico sentado, con los brazos hacia la luz.
const birdUp: Pose = { ...stand(AW), la: [100, 110], ra: [92, 122], head: -6 };
const birdFlap: Pose = { ...birdUp, la: [100, 128] };
const birdDown: Pose = { ...stand(AW), la: [80, 100], ra: [75, 95], head: -6 };

const kid: Pose = stand(100, k);
const press: Pose = { ...kid, ra: [38, 83] };
const DOG = { la: [115, 140] as [number, number], ra: [122, 152] as [number, number] };
const dogHands: Pose = { ...kid, ...DOG, head: 8 };
const dogBark: Pose = { ...dogHands, la: [118, 115] };
const birdHands: Pose = { ...kid, la: [105, 165], ra: [135, 140], head: 8 };
const birdFlapKid: Pose = { ...birdHands, la: [105, 140], ra: [135, 165] };
// En la historia, el chico de rodillas hace el perro más abajo.
const KS = 112;
const sitKid: Pose = { ...stand(KS, k), y: 118.8, ll: [2, -90], rl: [-2, -88] };
const halfKneel: Pose = { ...stand(KS, k), y: 112, ll: [-5, -60], rl: [5, -55] };
const sitDog: Pose = { ...sitKid, ...DOG, head: 8 };
const sitBark: Pose = { ...sitDog, la: [118, 115] };

// Momentos: ladridos y aleteos del perro y el pájaro del chico; en la historia, cuando el pájaro
// baja a la cabeza del perro, cuando ladra y cuando vuelve a volar.
const BARKS = [0.25, 0.3, 0.35];
const FLAPS = [0.42, 0.45, 0.48, 0.51, 0.54];
const STORY_FLAPS = [0.7, 0.73, 0.76];
const LAND = 0.79;
const STORY_BARKS = [0.81, 0.85];
const TAKE_OFF = 0.88;

/** Visible solo entre `from` y `to` (con un fundido corto), con `inner` en el medio. */
function during(
  from: number,
  to: number,
  at: Partial<Motion>,
  inner: Keyframe<Partial<Motion>>[] = [],
  o = 1,
): Keyframe<Partial<Motion>>[] {
  return [
    { t: 0, ...at, o: 0 },
    { t: from, ...at, o: 0 },
    { t: from + 0.02, ...at, o },
    ...inner,
    { t: to, ...at, o },
    { t: to + 0.02, ...at, o: 0 },
  ];
}

// Perro: la mandíbula se abre en cada ladrido.
const dogParts = (at: { x: number; y: number; s: number }, barks: number[]) => {
  const jawAt = { x: at.x + 2 * at.s, y: at.y + 2 * at.s, s: at.s };
  return {
    head: at,
    jawAt,
    jaw: barks.flatMap((b) => [
      { t: b, ...jawAt, rot: 0, o: 1 },
      { t: b + 0.015, ...jawAt, rot: 24, o: 1 },
      { t: b + 0.03, ...jawAt, rot: 0, o: 1 },
    ]),
    eye: { x: at.x + 3.6 * at.s, y: at.y - 6 * at.s },
  };
};
const dogA = dogParts({ ...SHADOW, s: 1 }, BARKS);
const dogB = dogParts(DOG_B, STORY_BARKS);
const DOG_PATH =
  'M-12 12 C-15 1 -11 -8 -5 -9 L-4 -19 L2 -9 C6 -8 10 -6 17 -3 Q20 -1 17 1 L2 2 L-1 12 Z';
const JAW_PATH = 'M0 0 L13 0 Q15 3 11 4 L0 6 Z';
const WING_R = 'M0 0 Q8 -12 20 -8 Q10 -4 0 4 Z';
const WING_L = 'M0 0 Q-8 -12 -20 -8 Q-10 -4 0 4 Z';

// Pájaro del chico: aletea subiendo y bajando un poco.
const wingA = (side: 1 | -1): Keyframe<Partial<Motion>>[] =>
  FLAPS.map((f, i) => ({
    t: f,
    ...SHADOW,
    y: SHADOW.y + (i % 2 === 0 ? -3 : 2),
    rot: i % 2 === 0 ? -28 * side : 18 * side,
    o: 1,
  }));
// Pájaro del adulto: aletea, baja a la cabeza del perro y vuelve a subir. `side` 0 es el cuerpo.
const birdB = (side: 1 | -1 | 0): Keyframe<Partial<Motion>>[] => {
  const wing = (rot: number) => (side === 0 ? {} : { rot: rot * side });
  return [
    ...STORY_FLAPS.map((f, i) => ({
      t: f,
      ...BIRD_B,
      y: BIRD_B.y + (i % 2 === 0 ? -2 : 2),
      s: 0.7,
      ...wing(i % 2 === 0 ? -28 : 18),
      o: 1,
    })),
    { t: LAND, ...PERCH, s: 0.6, ...wing(30), o: 1 },
    { t: TAKE_OFF, ...PERCH, s: 0.6, ...wing(30), o: 1 },
    { t: TAKE_OFF + 0.025, ...BIRD_B, s: 0.7, ...wing(-28), o: 1 },
  ];
};

// Haz de luz: sale del vidrio de la linterna y gira con ella.
const LENS = {
  x: TORCH.x + Math.cos((AIM * Math.PI) / 180) * 6.5,
  y: TORCH.y + Math.sin((AIM * Math.PI) / 180) * 6.5,
};
const BEAM = '0,-3 88,-65 82,7 0,3';
const LAMP = { x: 118, y: 22 };
const ON = 0.1;
const OFF = 0.95;

const torch = (along: number, aimAt: number, aimed: number, restAt: number) => {
  const at = (t: number, deg: number) => ({
    t,
    x: TORCH.x + Math.cos((deg * Math.PI) / 180) * along,
    y: TORCH.y + Math.sin((deg * Math.PI) / 180) * along,
    rot: deg,
  });
  return [at(0, REST), at(aimAt, REST), at(aimed, AIM), at(restAt, AIM), at(restAt + 0.03, REST)];
};

const scene: Scene = {
  duration: 16000,
  still: 0.27,
  bg: 'sun',
  chapters: [
    // Apaga la luz y el adulto prende la linterna y la apunta a la pared.
    { from: 0, to: 0.2 },
    // Figuras con las manos: un perro que ladra y un pájaro que vuela.
    { from: 0.22, to: 0.56 },
    // El chico hace el perro, el adulto el pájaro, y arman una historia.
    { from: 0.64, to: 0.92 },
  ],
  elements: [
    // La pared clara.
    {
      kind: 'rect',
      w: 42,
      h: 110,
      r: 3,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: 169, y: 71, o: 0.9 }],
    },
    // Lámpara del techo (prendida al principio) y la tecla de la luz.
    { kind: 'line', x2: 0, y2: 14, stroke: 'muted', sw: 1.4, frames: [{ t: 0, x: LAMP.x, y: 2 }] },
    {
      kind: 'circle',
      r: 11,
      fill: 'sun',
      frames: [
        { t: 0, ...LAMP, y: LAMP.y + 3, o: 0.45 },
        { t: 0.05, ...LAMP, y: LAMP.y + 3, o: 0.45 },
        { t: 0.065, ...LAMP, y: LAMP.y + 3, o: 0 },
        { t: 0.97, ...LAMP, y: LAMP.y + 3, o: 0 },
        { t: 0.985, ...LAMP, y: LAMP.y + 3, o: 0.45 },
      ],
    },
    {
      kind: 'circle',
      r: 3.2,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: LAMP.x, y: LAMP.y + 2 }],
    },
    { kind: 'path', d: 'M-4 -6 H4 L9 1 H-9 Z', fill: 'coral', frames: [{ t: 0, ...LAMP }] },
    {
      kind: 'rect',
      w: 5,
      h: 8,
      r: 1,
      fill: 'cream',
      stroke: 'muted',
      sw: 1,
      frames: [{ t: 0, x: 117, y: 96 }],
    },
    // Con la luz apagada, la habitación queda en penumbra.
    {
      kind: 'rect',
      w: 200,
      h: 150,
      r: 18,
      fill: 'night',
      frames: [
        { t: 0, x: 100, y: 75, o: 0 },
        { t: 0.05, x: 100, y: 75, o: 0 },
        { t: 0.07, x: 100, y: 75, o: 0.2 },
        { t: 0.97, x: 100, y: 75, o: 0.2 },
        { t: 0.985, x: 100, y: 75, o: 0 },
      ],
    },
    // El haz (que se apunta a la pared) y el círculo de luz.
    {
      kind: 'poly',
      points: BEAM,
      fill: 'sun',
      frames: [
        { t: 0, ...LENS, rot: REST - AIM, o: 0 },
        { t: ON, ...LENS, rot: REST - AIM, o: 0 },
        { t: ON + 0.01, ...LENS, rot: REST - AIM, o: 0.35 },
        { t: 0.15, ...LENS, rot: 0, o: 0.35 },
        { t: OFF, ...LENS, rot: 0, o: 0.35 },
        { t: OFF + 0.015, ...LENS, rot: 0, o: 0 },
      ],
    },
    {
      kind: 'ellipse',
      rx: 19,
      ry: 34,
      fill: 'sun',
      frames: during(0.14, OFF - 0.005, { x: 168, y: 64 }, [], 0.55),
    },
    // Perro del chico.
    { kind: 'path', d: DOG_PATH, fill: 'night', frames: during(0.2, 0.37, dogA.head) },
    { kind: 'path', d: JAW_PATH, fill: 'night', frames: during(0.2, 0.37, dogA.jawAt, dogA.jaw) },
    { kind: 'circle', r: 1.4, fill: 'sun', frames: during(0.2, 0.37, dogA.eye) },
    // Pájaro del chico.
    {
      kind: 'ellipse',
      rx: 4,
      ry: 6,
      fill: 'night',
      frames: during(
        0.39,
        0.56,
        SHADOW,
        FLAPS.map((f, i) => ({ t: f, ...SHADOW, y: SHADOW.y + (i % 2 === 0 ? -3 : 2), o: 1 })),
      ),
    },
    { kind: 'path', d: WING_R, fill: 'night', frames: during(0.39, 0.56, SHADOW, wingA(1)) },
    { kind: 'path', d: WING_L, fill: 'night', frames: during(0.39, 0.56, SHADOW, wingA(-1)) },
    // La historia: el perro del chico abajo y el pájaro del adulto, que baja a su cabeza.
    { kind: 'path', d: DOG_PATH, fill: 'night', frames: during(0.62, 0.92, dogB.head) },
    { kind: 'path', d: JAW_PATH, fill: 'night', frames: during(0.62, 0.92, dogB.jawAt, dogB.jaw) },
    { kind: 'circle', r: 1.1, fill: 'sun', frames: during(0.62, 0.92, dogB.eye) },
    {
      kind: 'ellipse',
      rx: 4,
      ry: 6,
      fill: 'night',
      frames: during(0.66, 0.92, { ...BIRD_B, s: 0.7 }, birdB(0)),
    },
    {
      kind: 'path',
      d: WING_R,
      fill: 'night',
      frames: during(0.66, 0.92, { ...BIRD_B, s: 0.7 }, birdB(1)),
    },
    {
      kind: 'path',
      d: WING_L,
      fill: 'night',
      frames: during(0.66, 0.92, { ...BIRD_B, s: 0.7 }, birdB(-1)),
    },
    // Lo que dicen los personajes.
    {
      kind: 'text',
      text: '¡Guau!',
      size: 10,
      fill: 'coral',
      frames: during(0.24, 0.37, { x: 169, y: 30 }),
    },
    {
      kind: 'text',
      text: '¡Pío!',
      size: 10,
      fill: 'coral',
      frames: during(0.42, 0.56, { x: 169, y: 112 }),
    },
    {
      kind: 'text',
      text: '¡Pío!',
      size: 10,
      fill: 'coral',
      frames: during(0.69, 0.77, { x: 169, y: 27 }),
    },
    {
      kind: 'text',
      text: '¡Guau!',
      size: 10,
      fill: 'coral',
      frames: during(0.8, 0.88, { x: 169, y: 119 }),
    },
    // Banquito con la linterna (cuerpo y vidrio, que se prende).
    { kind: 'rect', w: 20, h: 4, r: 1.5, fill: 'wood', frames: [{ t: 0, x: 62, y: 100 }] },
    { kind: 'line', x2: -2, y2: 28, stroke: 'wood', sw: 2.4, frames: [{ t: 0, x: 55, y: 102 }] },
    { kind: 'line', x2: 2, y2: 28, stroke: 'wood', sw: 2.4, frames: [{ t: 0, x: 69, y: 102 }] },
    { kind: 'rect', w: 12, h: 5, r: 1.5, fill: 'muted', frames: torch(0, 0.11, 0.15, OFF) },
    {
      kind: 'rect',
      w: 2.5,
      h: 6.5,
      r: 1,
      fill: 'sun',
      frames: torch(6.5, 0.11, 0.15, OFF).map((f) => ({
        ...f,
        o: f.t >= ON + 0.005 && f.t <= OFF ? 1 : 0.35,
      })),
    },
    {
      kind: 'figure',
      color: 'sky',
      frames: [
        { t: 0, ...A0 },
        { t: 0.06, ...A0 },
        { t: 0.09, ...atTorch },
        { t: 0.15, ...atTorch },
        { t: 0.18, ...A0 },
        { t: 0.37, ...A0, head: 6 },
        { t: 0.45, ...A0 },
        { t: 0.53, ...A0, head: 6 },
        { t: 0.57, ...A0 },
        { t: 0.59, ...walkA(62) },
        { t: 0.61, ...walkB(79) },
        { t: 0.63, ...stand(AW) },
        { t: 0.66, ...birdUp },
        ...STORY_FLAPS.map((f, i) => ({ t: f, ...(i % 2 === 0 ? birdFlap : birdUp) })),
        { t: LAND, ...birdDown },
        { t: TAKE_OFF, ...birdDown },
        { t: TAKE_OFF + 0.025, ...birdUp },
        { t: 0.92, ...birdUp },
        { t: 0.935, ...stand(AW) },
        { t: 0.955, ...walkB(79) },
        { t: 0.975, ...walkA(62) },
        { t: 0.995, ...A0 },
      ],
    },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        { t: 0, ...kid },
        { t: 0.02, ...kid },
        { t: 0.045, ...press },
        { t: 0.06, ...press },
        { t: 0.09, ...kid },
        { t: 0.17, ...kid },
        { t: 0.21, ...dogHands },
        ...BARKS.flatMap((b) => [
          { t: b, ...dogHands },
          { t: b + 0.015, ...dogBark },
          { t: b + 0.03, ...dogHands },
        ]),
        { t: 0.375, ...dogHands },
        { t: 0.4, ...birdHands },
        ...FLAPS.map((f, i) => ({ t: f, ...(i % 2 === 0 ? birdFlapKid : birdHands) })),
        { t: 0.56, ...birdHands },
        { t: 0.58, ...kid },
        { t: 0.595, ...walkA(106, k) },
        { t: 0.61, ...stand(KS, k) },
        { t: 0.62, ...halfKneel },
        { t: 0.63, ...sitKid },
        { t: 0.645, ...sitDog },
        ...STORY_BARKS.flatMap((b) => [
          { t: b, ...sitDog },
          { t: b + 0.015, ...sitBark },
          { t: b + 0.03, ...sitDog },
        ]),
        { t: 0.92, ...sitDog },
        { t: 0.94, ...sitKid },
        { t: 0.95, ...halfKneel },
        { t: 0.96, ...stand(KS, k) },
        { t: 0.98, ...walkB(106, k) },
        { t: 0.995, ...kid },
      ],
    },
  ],
};

export default scene;
