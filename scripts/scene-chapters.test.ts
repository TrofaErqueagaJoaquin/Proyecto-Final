// Cada actividad de content/activities.yaml tiene su escena, con un tramo por paso, en orden y
// dentro de la vuelta (ADR-041). Si alguien cambia los pasos, esta prueba avisa que hay que
// ajustar los tramos de la escena.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { parse } from 'yaml';

import { SCENES } from '../apps/app/src/features/animations/scenes/index.ts';

const raw = parse(
  readFileSync(join(import.meta.dirname, '..', 'content', 'activities.yaml'), 'utf8'),
) as { slug: string; steps: unknown[] }[] | { activities: { slug: string; steps: unknown[] }[] };
const activities = Array.isArray(raw) ? raw : raw.activities;

test('cada actividad tiene su escena', () => {
  for (const a of activities) assert.ok(SCENES[a.slug], `falta la escena de ${a.slug}`);
});

test('un tramo por paso, en orden y dentro de la vuelta', () => {
  const problems: string[] = [];
  for (const a of activities) {
    const scene = SCENES[a.slug];
    if (!scene) continue;
    // Sin tramos, el reproductor reparte la vuelta en partes iguales (chaptersFor).
    if (!scene.chapters) continue;
    const chapters = scene.chapters;
    if (chapters.length !== a.steps.length) {
      problems.push(
        `${a.slug}: ${String(a.steps.length)} pasos y ${String(chapters.length)} tramos`,
      );
      continue;
    }
    let previous = 0;
    chapters.forEach((c, i) => {
      const n = String(i + 1);
      if (!(c.from >= 0 && c.to <= 1 && c.from < c.to))
        problems.push(`${a.slug}: tramo ${n} fuera de 0-1`);
      if (c.from < previous - 1e-9)
        problems.push(`${a.slug}: tramo ${n} se superpone con el anterior`);
      const seconds = (scene.duration * (c.to - c.from)) / 1000;
      if (seconds < 1.8 || seconds > 8)
        problems.push(`${a.slug}: tramo ${n} dura ${seconds.toFixed(1)} s`);
      previous = c.to;
    });
  }
  assert.deepEqual(problems, []);
});
