-- 0017 · Cambios en vivo (ADR-039). Agrega a la publicación de Supabase Realtime las tablas que
-- la app escucha para refrescar sola: el catálogo publicado y lo que comparte una familia.
-- Realtime respeta RLS: cada persona recibe solo los cambios de filas que ya puede leer, así que
-- no se abre nada nuevo. Es idempotente y no hace nada si la publicación no existe (PGlite local).

do $$
declare
  v_table text;
  v_tables text[] := array[
    -- Catálogo (anon ve lo publicado).
    'activities',
    'content_items',
    -- Familia.
    'family_plans',
    'plan_items',
    'activity_logs',
    'saved_activities',
    'family_members',
    'follow_up_goals',
    'goal_progress_entries'
  ];
begin
  if not exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    raise notice 'No existe la publicación supabase_realtime: se omite.';
    return;
  end if;

  foreach v_table in array v_tables loop
    if not exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end
$$;
