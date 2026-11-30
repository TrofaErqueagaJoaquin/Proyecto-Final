import type { Keyframe, Motion, Pose, Scene, ShapeElement } from '../engine';
import { jump, stand } from '../poses';

// Dado y turnos: primero inventan la regla de cada número (1 aplaudir, 2 saltar, 3 cara graciosa);
// la flecha marca de quién es el turno: el chico tira el dado y sale 2 (¡saltar!), después tira el
// adulto y sale 1 (¡aplaudir!), y antes de la tirada siguiente el adulto le dice "¡te toca!".
const k = 0.7;
const DURATION = 14400;
/** Segundos de la vuelta → tiempo normalizado. */
const s = (sec: number) => sec / (DURATION / 1000);

/** Puntos de una cara del dado (un círculo por punto). */
const pips = (points: [number, number][], r = 1.4) =>
  points
    .map(([x, y]) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join(' ');

/** Globo de diálogo centrado en (0, 0), con la punta en (tx, ty). */
const bubble = (w: number, h: number, tx: number, ty: number) => {
  const x = w / 2;
  const y = h / 2;
  const r = 5;
  const b = Math.sign(tx) * Math.min(Math.abs(tx), x - r - 4);
  return `M${-x + r} ${-y} H${x - r} Q${x} ${-y} ${x} ${-y + r} V${y - r} Q${x} ${y} ${x - r} ${y} H${b + 3} L${tx} ${ty} L${b - 3} ${y} H${-x + r} Q${-x} ${y} ${-x} ${y - r} V${-y + r} Q${-x} ${-y} ${-x + r} ${-y} Z`;
};

/** Aparece en `from` y desaparece en `to` (en segundos). */
const shown = (x: number, y: number, from: number, to: number): Keyframe<Partial<Motion>>[] => [
  { t: 0, x, y, o: 0 },
  { t: s(from), x, y, o: 0 },
  { t: s(from + 0.25), x, y, o: 1 },
  { t: s(to), x, y, o: 1 },
  { t: s(to + 0.25), x, y, o: 0 },
];

// El dado: en la mano del chico, vuela a la mesa (sale 2), lo agarra el adulto, lo tira (sale 1)
// y lo vuelve a agarrar el chico.
const die: Keyframe<Partial<Motion>>[] = [
  { t: 0, x: 112, y: 89, rot: 0 },
  { t: s(4.4), x: 112, y: 89, rot: 0 },
  { t: s(4.75), x: 136, y: 103, rot: 0 },
  { t: s(5.05), x: 114, y: 77, rot: -60 },
  { t: s(5.3), x: 105, y: 66, rot: -200 },
  { t: s(5.6), x: 96, y: 93, rot: -360 },
  { t: s(7.75), x: 96, y: 93, rot: -360 },
  { t: s(8.0), x: 91, y: 83, rot: -360 },
  { t: s(8.25), x: 67, y: 94, rot: -360 },
  { t: s(8.5), x: 93, y: 55, rot: -300 },
  { t: s(8.7), x: 100, y: 50, rot: -150 },
  { t: s(8.95), x: 106, y: 93, rot: 0 },
  { t: s(12.7), x: 106, y: 93, rot: 0 },
  { t: s(13.3), x: 112, y: 89, rot: 0 },
];
// Qué cara se ve: el 2 en la primera tirada y el 1 en la segunda (cambia cuando está en la mano).
const face = (from: number, to: number) =>
  die.map((f) => ({ ...f, o: f.t >= from && f.t <= to ? 1 : 0 }));
const two = die.map((f) => ({ ...f, o: f.t <= s(7.75) || f.t >= s(13.3) ? 1 : 0 }));
const one = face(s(8.0), s(12.7));

const kidReady: Pose = { ...stand(130, k), la: [-60, -100] };
const kidIdea: Pose = { ...kidReady, ra: [170, 182] };
const adultIdea: Pose = { ...stand(70), ra: [140, 170] };
// Aplauso con las manos hacia adelante (uno frente al otro): abiertas y juntas.
const adultClapOpen: Pose = { ...stand(70), la: [89, 33], ra: [91, 136] };
const adultClap: Pose = { ...stand(70), la: [103, 61], ra: [105, 74] };
const kidClapOpen: Pose = { ...stand(130, k), la: [-104, -48], ra: [-106, -150] };
const kidClap: Pose = { ...stand(130, k), la: [-120, -78], ra: [-122, -92] };
// Le señala al chico que es su turno.
const adultPoint: Pose = { ...stand(70), head: 6, ra: [80, 88] };

/** Rayitas del aplauso, cuando las manos se juntan. */
const clapBurst = (x: number, y: number, sc: number): ShapeElement => ({
  kind: 'path',
  d: 'M-6 -1 L-10 -3 M6 -1 L10 -3 M-4 -6 L-6 -9 M4 -6 L6 -9',
  fill: 'none',
  stroke: 'coral',
  sw: 1.6,
  frames: [9.4, 9.8].flatMap((at) => [
    { t: s(at - 0.15), x, y, s: sc, o: 0 },
    { t: s(at), x, y, s: sc, o: 1 },
    { t: s(at + 0.2), x, y, s: sc, o: 0 },
  ]),
});

/** Un renglón del cartel de reglas: la cara del dado y lo que manda. */
function rule(y: number, points: [number, number][], text: string, from: number): ShapeElement[] {
  return [
    {
      kind: 'rect',
      w: 8,
      h: 8,
      r: 1.6,
      fill: 'cream',
      stroke: 'ink',
      sw: 1.1,
      frames: shown(62, y, from, 4.1),
    },
    { kind: 'path', d: pips(points, 0.95), fill: 'ink', frames: shown(62, y, from, 4.1) },
    { kind: 'text', text, size: 8, fill: 'coral', frames: shown(106, y + 3, from, 4.1) },
  ];
}

const scene: Scene = {
  duration: DURATION,
  still: 0.42,
  bg: 'sun',
  // Inventan las reglas · tiran por turnos y cumplen · nombran el turno.
  chapters: [
    { from: 0, to: s(4.4) },
    { from: s(4.4), to: s(10.3) },
    { from: s(10.3), to: s(14.0) },
  ],
  elements: [
    // El cartel con las reglas que inventan.
    {
      kind: 'rect',
      w: 94,
      h: 34,
      r: 3,
      fill: 'cream',
      stroke: 'muted',
      sw: 1.2,
      frames: shown(100, 29, 0.1, 4.1),
    },
    ...rule(19, [[0, 0]], 'aplaudir', 0.6),
    ...rule(
      29,
      [
        [-2, -2],
        [2, 2],
      ],
      'saltar',
      1.6,
    ),
    ...rule(
      39,
      [
        [-2.2, -2.2],
        [0, 0],
        [2.2, 2.2],
      ],
      'cara graciosa',
      2.6,
    ),
    // Mesita.
    { kind: 'line', x2: 0, y2: 28, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 88, y: 102 }] },
    { kind: 'line', x2: 0, y2: 28, stroke: 'wood', sw: 2.5, frames: [{ t: 0, x: 112, y: 102 }] },
    { kind: 'rect', w: 36, h: 4, r: 2, fill: 'wood', frames: [{ t: 0, x: 100, y: 101 }] },
    {
      kind: 'figure',
      color: 'coral',
      frames: [
        { t: 0, ...stand(70) },
        // Proponen reglas (cada uno levanta la mano con su idea).
        { t: s(0.5), ...adultIdea },
        { t: s(1.1), ...adultIdea, ra: [150, 175] },
        { t: s(1.4), ...stand(70), head: 6 },
        { t: s(2.4), ...stand(70), head: 6 },
        { t: s(2.6), ...adultIdea },
        { t: s(3.2), ...adultIdea, ra: [150, 175] },
        { t: s(3.6), ...stand(70) },
        { t: s(5.7), ...stand(70) },
        { t: s(6.05), ...jump(70) },
        { t: s(6.4), ...stand(70) },
        { t: s(6.75), ...jump(70) },
        { t: s(7.1), ...stand(70) },
        { t: s(7.4), ...stand(70) },
        // Agarra el dado de la mesa y lo tira.
        { t: s(7.75), ...stand(70), torso: 15, ra: [33, 48] },
        { t: s(8.0), ...stand(70), ra: [40, 70] },
        { t: s(8.25), ...stand(70), ra: [-15, 0] },
        { t: s(8.5), ...stand(70), ra: [110, 130] },
        { t: s(8.9), ...stand(70) },
        { t: s(9.2), ...adultClapOpen },
        { t: s(9.4), ...adultClap },
        { t: s(9.6), ...adultClapOpen },
        { t: s(9.8), ...adultClap },
        { t: s(10.0), ...adultClapOpen },
        { t: s(10.3), ...stand(70) },
        // "¡Te toca!": le señala al chico.
        { t: s(10.7), ...adultPoint },
        { t: s(12.4), ...adultPoint },
        { t: s(12.9), ...stand(70) },
      ],
    },
    {
      kind: 'figure',
      color: 'mint',
      scale: k,
      frames: [
        { t: 0, ...kidReady },
        { t: s(1.4), ...kidReady },
        { t: s(1.6), ...kidIdea },
        { t: s(2.1), ...kidIdea, ra: [160, 175] },
        { t: s(2.4), ...kidReady },
        { t: s(4.4), ...kidReady },
        { t: s(4.75), ...stand(130, k), la: [30, 10] },
        { t: s(5.05), ...stand(130, k), la: [-110, -130] },
        { t: s(5.5), ...stand(130, k) },
        { t: s(5.7), ...stand(130, k) },
        { t: s(6.05), ...jump(130, k) },
        { t: s(6.4), ...stand(130, k) },
        { t: s(6.75), ...jump(130, k) },
        { t: s(7.1), ...stand(130, k) },
        { t: s(8.9), ...stand(130, k) },
        { t: s(9.2), ...kidClapOpen },
        { t: s(9.4), ...kidClap },
        { t: s(9.6), ...kidClapOpen },
        { t: s(9.8), ...kidClap },
        { t: s(10.0), ...kidClapOpen },
        { t: s(10.3), ...stand(130, k) },
        // Escucha que le toca, levanta la mano y agarra el dado.
        { t: s(11.4), ...stand(130, k), head: -6 },
        { t: s(11.8), ...stand(130, k), ra: [165, 178] },
        { t: s(12.3), ...stand(130, k), ra: [155, 172] },
        { t: s(12.7), ...stand(130, k), torso: -15, la: [-63, -104] },
        { t: s(13.3), ...kidReady },
      ],
    },
    // Dado (cuadrado y puntos, que giran juntos).
    { kind: 'rect', w: 12, h: 12, r: 2.5, fill: 'cream', stroke: 'ink', sw: 1.6, frames: die },
    {
      kind: 'path',
      d: pips([
        [-3, -3],
        [3, 3],
      ]),
      fill: 'ink',
      frames: two,
    },
    { kind: 'path', d: pips([[0, 0]]), fill: 'ink', frames: one },
    // Lo que manda cada número.
    { kind: 'text', text: '¡saltar!', size: 11, fill: 'coral', frames: shown(110, 26, 5.6, 7.2) },
    {
      kind: 'text',
      text: '¡aplaudir!',
      size: 11,
      fill: 'coral',
      frames: shown(110, 26, 9.0, 10.1),
    },
    clapBurst(102, 70, 1),
    clapBurst(107, 80, 0.7),
    // El adulto nombra el turno.
    {
      kind: 'path',
      d: bubble(46, 15, -22, 13),
      fill: 'cream',
      stroke: 'coral',
      sw: 1.6,
      frames: shown(100, 40, 10.6, 12.4),
    },
    { kind: 'text', text: '¡te toca!', size: 9, fill: 'coral', frames: shown(100, 43, 10.6, 12.4) },
    // La flecha del turno: arriba del chico, pasa al adulto y, antes de la tirada siguiente,
    // vuelve al chico. Mientras inventan las reglas no está.
    {
      kind: 'poly',
      points: '-4.5,-3 4.5,-3 0,3.5',
      fill: 'coral',
      frames: [
        { t: 0, x: 130, y: 48, o: 0 },
        { t: s(4.2), x: 130, y: 48, o: 0 },
        { t: s(4.5), x: 130, y: 48, o: 1 },
        { t: s(7.2), x: 130, y: 48, o: 1 },
        { t: s(7.4), x: 100, y: 30, o: 1 },
        { t: s(7.6), x: 70, y: 33, o: 1 },
        { t: s(11.0), x: 70, y: 33, o: 1 },
        { t: s(11.3), x: 100, y: 20, o: 1 },
        { t: s(11.6), x: 130, y: 48, o: 1 },
        { t: s(14.0), x: 130, y: 48, o: 1 },
        { t: s(14.3), x: 130, y: 48, o: 0 },
      ],
    },
  ],
};

export default scene;
