import type { Scene } from './engine';
import { GENERIC } from './generic';
import { SCENES } from './scenes';

export { ActivityScene, type Playhead } from './ActivityScene';
export { chaptersFor, passesToShow } from './chapters';
export type { Chapter, Scene } from './engine';
export { StepProgress } from './StepProgress';

/** La escena propia de la actividad o, si no tiene (cargada desde el panel), la de su tipo. */
export function sceneFor(slug: string, categories: readonly string[] = []): Scene {
  return SCENES[slug] ?? GENERIC[categories[0] ?? ''] ?? GENERIC.movimiento!;
}

export { SCENES };
