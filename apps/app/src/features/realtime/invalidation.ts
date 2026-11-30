import type { QueryKey } from '@tanstack/react-query';

// Qué consultas refrescar ante un cambio en vivo (ADR-039). Es lógica pura: RealtimeSync la usa
// con lo que llega de Supabase Realtime y las pruebas la ejercitan sin red.

/** Catálogo publicado: se escucha siempre, con o sin sesión (RLS: anon ve solo lo publicado). */
export const CATALOG_TABLES = ['activities', 'content_items'] as const;

/** Lo que comparte una familia: se escucha solo con sesión y para la familia activa. */
export const FAMILY_TABLES = [
  'family_plans',
  'plan_items',
  'activity_logs',
  'saved_activities',
  'family_members',
  'follow_up_goals',
  'goal_progress_entries',
] as const;

export type CatalogTable = (typeof CATALOG_TABLES)[number];
export type FamilyTable = (typeof FAMILY_TABLES)[number];
export type RealtimeTable = CatalogTable | FamilyTable;

/** Tablas de familia con columna family_id: se filtran en el servidor por la familia activa. */
export const FAMILY_ID_TABLES: ReadonlySet<FamilyTable> = new Set<FamilyTable>([
  'family_plans',
  'activity_logs',
  'saved_activities',
  'family_members',
  'follow_up_goals',
]);

/**
 * Prefijos de queryKey a invalidar cuando cambia `table`. TanStack Query invalida por prefijo,
 * así que ['plans', id] alcanza a todas las semanas de esa familia. Sin familia activa, los
 * cambios de familia no invalidan nada.
 */
export function keysForTable(table: RealtimeTable, familyId: string | null): QueryKey[] {
  switch (table) {
    case 'activities':
      // Lista y detalle; el plan muestra datos de la actividad; el panel lista su estado.
      return [['activities'], ['plans'], ['admin', 'content']];
    case 'content_items':
      return [['library'], ['admin', 'content']];
  }
  if (familyId === null) return [];
  switch (table) {
    case 'family_plans':
    case 'plan_items':
      return [['plans', familyId]];
    case 'activity_logs':
      // "Realizado" alimenta el historial, las rachas y logros, y el estado del plan.
      return [
        ['family', familyId, 'logs'],
        ['family', familyId, 'progress'],
        ['plans', familyId],
      ];
    case 'saved_activities':
      return [['family', familyId, 'saved']];
    case 'family_members':
      return [['family', familyId, 'members']];
    case 'follow_up_goals':
    case 'goal_progress_entries':
      return [['goals', familyId]];
  }
}

function startsWith(key: QueryKey, prefix: QueryKey): boolean {
  return prefix.length <= key.length && prefix.every((part, i) => part === key[i]);
}

/** Saca repetidos y las claves que ya cubre un prefijo más corto de la misma lista. */
export function mergeKeys(keys: readonly QueryKey[]): QueryKey[] {
  const unique = new Map(keys.map((key) => [JSON.stringify(key), key]));
  const list = [...unique.values()].sort((a, b) => a.length - b.length);
  const result: QueryKey[] = [];
  for (const key of list) {
    if (!result.some((prefix) => startsWith(key, prefix))) result.push(key);
  }
  return result;
}

/**
 * Agrupa los cambios que llegan juntos (p. ej. "Realizado" toca activity_logs y plan_items) en
 * una sola invalidación, `delayMs` después del último.
 */
export function createInvalidationBatcher(
  invalidate: (key: QueryKey) => void,
  delayMs = 300,
): { push: (keys: readonly QueryKey[]) => void; cancel: () => void } {
  let pending: QueryKey[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    push(keys) {
      if (keys.length === 0) return;
      pending.push(...keys);
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        const batch = mergeKeys(pending);
        pending = [];
        for (const key of batch) invalidate(key);
      }, delayMs);
    },
    cancel() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      pending = [];
    },
  };
}
