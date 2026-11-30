import type { RealtimeChannel } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { useActiveFamily } from '@/features/families/queries';
import { supabase } from '@/lib/supabase';

import {
  CATALOG_EVENTS_TABLE,
  FAMILY_ID_TABLES,
  FAMILY_TABLES,
  createInvalidationBatcher,
  isCatalogKind,
  keysForCatalogEvent,
  keysForTable,
  type FamilyTable,
} from './invalidation';

// Cambios en vivo (ADR-039 y ADR-040): escucha Supabase Realtime y refresca solo las consultas
// afectadas. No muestra nada. Si la conexión falla, la app sigue igual (refresca al volver a la
// pantalla, al deslizar para actualizar o al reintentar).

function removeChannel(channel: RealtimeChannel | null) {
  if (channel) void supabase.removeChannel(channel).catch(() => undefined);
}

export function RealtimeSync() {
  const queryClient = useQueryClient();
  const auth = useAuth();
  const { family } = useActiveFamily();
  const familyId = auth.status === 'signedIn' ? (family?.id ?? null) : null;

  const batcherRef = useRef<ReturnType<typeof createInvalidationBatcher> | null>(null);
  batcherRef.current ??= createInvalidationBatcher((queryKey) => {
    void queryClient.invalidateQueries({ queryKey });
  });

  // La familia activa, para las señales del catálogo (el canal no se rehace al cambiarla).
  const familyIdRef = useRef(familyId);
  useEffect(() => {
    familyIdRef.current = familyId;
  }, [familyId]);

  useEffect(() => () => batcherRef.current?.cancel(), []);

  // Catálogo: siempre (anon también). Escucha las señales de catalog_events (ADR-040) y no las
  // tablas del catálogo: por RLS, una actividad que se oculta no le avisa a quien ya no la ve.
  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let joined = false;
    try {
      channel = supabase.channel('catalogo');
      channel.on<{ kind?: unknown }>(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: CATALOG_EVENTS_TABLE },
        (payload) => {
          const kind = isCatalogKind(payload.new.kind) ? payload.new.kind : null;
          batcherRef.current?.push(keysForCatalogEvent(kind, familyIdRef.current));
        },
      );
      channel.subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        // Al reconectarse pudo perderse alguna señal: se refresca todo el catálogo.
        if (joined) batcherRef.current?.push(keysForCatalogEvent(null, familyIdRef.current));
        joined = true;
      });
    } catch {
      // Sin Realtime la app funciona igual.
    }
    return () => removeChannel(channel);
  }, []);

  // Familia activa: solo con sesión; se rehace al cambiar de familia o al salir.
  useEffect(() => {
    if (familyId === null) return;
    let channel: RealtimeChannel | null = null;
    const onChange = (table: FamilyTable) => () => {
      batcherRef.current?.push(keysForTable(table, familyId));
    };
    try {
      channel = supabase.channel(`familia:${familyId}`);
      for (const table of FAMILY_TABLES) {
        if (FAMILY_ID_TABLES.has(table)) {
          channel.on(
            'postgres_changes',
            { event: '*', schema: 'public', table, filter: `family_id=eq.${familyId}` },
            onChange(table),
          );
          // Realtime no aplica filtros a los borrados: se escuchan aparte (solo traen la clave).
          channel.on(
            'postgres_changes',
            { event: 'DELETE', schema: 'public', table },
            onChange(table),
          );
        } else {
          // Sin family_id: RLS ya limita a las familias de la persona.
          channel.on('postgres_changes', { event: '*', schema: 'public', table }, onChange(table));
        }
      }
      channel.subscribe();
    } catch {
      // Sin Realtime la app funciona igual.
    }
    return () => removeChannel(channel);
  }, [familyId]);

  return null;
}
