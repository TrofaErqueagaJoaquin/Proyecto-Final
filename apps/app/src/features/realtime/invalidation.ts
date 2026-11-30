import type { QueryKey } from '@tanstack/react-query';

// Qué consultas refrescar ante un cambio en vivo (ADR-039 y ADR-040). Es lógica pura:
// RealtimeSync la usa con lo que llega de Supabase Realtime y las pruebas la ejercitan sin red.

/**
 * Señales de cambios del catálogo (ADR-040). Realtime respeta RLS y no avisa a una familia cuando
 * una actividad se oculta (la fila nueva ya no la puede leer), así que el catálogo no se escucha
 * directo: la base deja una señal sin datos (solo el tipo) que todos pueden leer.
 */
export const CATALOG_EVENTS_TABLE = 'catalog_events';

export const CATALOG_KINDS = ['activity', 'content', 'source'] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

export function isCatalogKind(value: unknown): value is CatalogKind {
  return CATALOG_KINDS.some((kind) => kind === value);
}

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

export type FamilyTable = (typeof FAMILY_TABLES)[number];

/** Tablas de familia con columna family_id: se filtran en el servidor por la familia activa. */
export const FAMILY_ID_TABLES: ReadonlySet<FamilyTable> = new Set<FamilyTable>([
  'family_plans',
  'activity_logs',
  'saved_activities',
  'family_members',
  'follow_up_goals',
]);

/**
 * Prefijos de queryKey a invalidar ante una señal del catálogo. Con un tipo desconocido (o al
 * reconectarse, cuando pudo perderse alguna señal) se invalida todo el catálogo. La familia activa
 * suma su lista "Para hacer", que muestra datos de las actividades.
 */
export function keysForCatalogEvent(kind: CatalogKind | null, familyId: string | null): QueryKey[] {
  switch (kind) {
    case 'activity':
      // Lista y detalle; el plan muestra datos de la actividad; el panel lista su estado.
      return [
        ['activities'],
        ['plans'],
        ['admin', 'content'],
        ...(familyId === null ? [] : [['family', familyId, 'saved']]),
      ];
    case 'content':
      // Listas y fichas de la biblioteca (con sus fuentes); el panel lista su estado.
      return [['library'], ['admin', 'content']];
    case 'source':
      return [
        ['library', 'sources'],
        ['admin', 'sources'],
      ];
    case null:
      return mergeKeys(CATALOG_KINDS.flatMap((each) => keysForCatalogEvent(each, familyId)));
  }
}

/**
 * Prefijos de queryKey a invalidar cuando cambia una tabla de la familia. TanStack Query invalida
 * por prefijo, así que ['plans', id] alcanza a todas las semanas de esa familia. Sin familia
 * activa, no invalidan nada.
 */
export function keysForTable(table: FamilyTable, familyId: string | null): QueryKey[] {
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
