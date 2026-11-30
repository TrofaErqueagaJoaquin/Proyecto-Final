import type { Chapter, Scene } from './engine';

/**
 * Tramos de la animación, uno por paso de la actividad (corrección del profe: que el video vaya
 * cambiando con los pasos en vez de repetir siempre la vuelta entera). Lógica pura: el dibujo y
 * el reloj están en `ActivityScene.tsx`.
 */

/** Al terminar cada pasada de un tramo, se sostiene el último cuadro… */
export const HOLD_MS = 400;
/** …y las figuras se desvanecen; la pasada siguiente arranca apareciendo de a poco. */
export const FADE_MS = 180;
/** En el detalle, cada tramo se muestra al menos este tiempo antes de pasar al siguiente. */
export const MIN_DWELL_MS = 3500;

const isValid = (c: Chapter) =>
  Number.isFinite(c.from) && Number.isFinite(c.to) && c.from >= 0 && c.to <= 1 && c.from < c.to;

/**
 * Los tramos para una actividad de `stepCount` pasos: los de la escena si hay uno por paso; si
 * no (escenas genéricas de actividades cargadas desde el panel, o una cantidad de pasos
 * distinta), la vuelta repartida en partes iguales.
 */
export function chaptersFor(scene: Scene, stepCount: number): Chapter[] {
  const n = Math.max(0, Math.floor(stepCount));
  const own = scene.chapters;
  if (own?.length === n && own.every(isValid)) return own;
  return Array.from({ length: n }, (_, i) => ({ from: i / n, to: (i + 1) / n }));
}

/** Cuánto tarda en reproducirse el tramo, a la misma velocidad que la vuelta entera. */
export const playMs = (scene: Scene, chapter: Chapter) =>
  Math.max(scene.duration * (chapter.to - chapter.from), 1);

/** Una pasada completa: reproducir, sostener el último cuadro y desvanecer. */
export const passMs = (scene: Scene, chapter: Chapter) =>
  playMs(scene, chapter) + HOLD_MS + FADE_MS;

/**
 * El cuadro quieto del tramo (sin `playing` o con "reducir movimiento"): el `still` de la escena
 * si cae adentro y, si no, el punto medio. Así cada paso muestra una imagen distinta.
 */
export function chapterStill(scene: Scene, chapter: Chapter): number {
  return scene.still > chapter.from && scene.still < chapter.to
    ? scene.still
    : (chapter.from + chapter.to) / 2;
}

export interface SegmentFrame {
  /** Momento de la vuelta que se dibuja (0-1). */
  t: number;
  /** Opacidad de las figuras y objetos (el fondo queda siempre). */
  opacity: number;
  /** Avance dentro de la pasada actual (0-1; queda en 1 mientras se sostiene y desvanece). */
  progress: number;
  /** Pasadas completas (incluido el desvanecido). */
  passes: number;
}

/** Qué se ve `elapsed` ms después de empezar a reproducir el tramo en bucle. */
export function segmentFrame(scene: Scene, chapter: Chapter, elapsed: number): SegmentFrame {
  const play = playMs(scene, chapter);
  const pass = play + HOLD_MS + FADE_MS;
  const e = Math.max(0, elapsed);
  const passes = Math.floor(e / pass);
  const into = e - passes * pass;
  if (into < play) {
    const progress = into / play;
    return {
      t: chapter.from + (chapter.to - chapter.from) * progress,
      opacity: Math.min(1, into / FADE_MS),
      progress,
      passes,
    };
  }
  const fading = into - play - HOLD_MS;
  return {
    t: chapter.to,
    opacity: fading > 0 ? Math.max(0, 1 - fading / FADE_MS) : 1,
    progress: 1,
    passes,
  };
}

/** Pasadas que se muestra un tramo antes de seguir: al menos una completa y `minMs` en total. */
export function passesToShow(scene: Scene, chapter: Chapter, minMs = MIN_DWELL_MS): number {
  return Math.max(1, Math.ceil(minMs / passMs(scene, chapter)));
}
