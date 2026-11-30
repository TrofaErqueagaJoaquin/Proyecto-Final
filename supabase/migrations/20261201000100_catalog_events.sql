-- 0018 · Señal de cambios del catálogo y "Eliminar" en el panel (ADR-040).
--
-- Problema: Supabase Realtime respeta RLS y entrega un UPDATE solo a quien puede leer la fila
-- NUEVA. Al ocultar una actividad (status → archived), una familia o un anónimo ya no la pueden
-- leer (activities_select_published), así que no reciben ningún evento y la lista sigue
-- mostrándola. Publicar sí llega, porque la fila nueva es visible.
--
-- Solución: una tabla de señales que todos pueden leer y que no dice nada del contenido: solo el
-- tipo de cambio (actividad, ficha o fuente) y la hora. La escribe un trigger cuando cambia algo
-- del catálogo; la app escucha las señales nuevas y vuelve a pedir sus listas con las consultas
-- de siempre (que siguen pasando por RLS).

-- ── Señales ─────────────────────────────────────────────────────────────

create table public.catalog_events (
  id bigint generated always as identity primary key,
  -- Sin slug ni ids: la señal no revela qué cambió (un borrador nunca genera señal).
  kind text not null check (kind in ('activity', 'content', 'source')),
  changed_at timestamptz not null default now()
);

create index catalog_events_changed_at_idx on public.catalog_events (changed_at);

alter table public.catalog_events enable row level security;
revoke all on public.catalog_events from anon, authenticated;
-- Solo lectura desde la app (Realtime la necesita para entregar las señales). Nadie escribe desde
-- el cliente: lo hace el trigger.
grant select on public.catalog_events to anon, authenticated;

create policy catalog_events_select on public.catalog_events
  for select to anon, authenticated using (true);

-- Deja una señal cuando cambia el catálogo. Actividades y fichas: solo si la fila estaba o queda
-- publicada (publicar, editar lo publicado, ocultar o borrar); los borradores no hacen ruido.
-- Fuentes: cualquier cambio (no tienen estado). De paso, borra las señales de más de un día.
create function public.log_catalog_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
  v_visible boolean;
begin
  if tg_table_name = 'sources' then
    v_kind := 'source';
  else
    v_kind := case tg_table_name when 'activities' then 'activity' else 'content' end;
    if tg_op = 'INSERT' then
      v_visible := new.status = 'published';
    elsif tg_op = 'DELETE' then
      v_visible := old.status = 'published';
    else
      v_visible := old.status = 'published' or new.status = 'published';
    end if;
    if not coalesce(v_visible, false) then
      return null;
    end if;
  end if;

  -- Limpieza sin esperas: si otra transacción ya está borrando las viejas, las saltea.
  delete from public.catalog_events
    where id in (
      select id from public.catalog_events
      where changed_at < now() - interval '1 day'
      for update skip locked
    );
  insert into public.catalog_events (kind) values (v_kind);
  return null;
end;
$$;

revoke execute on function public.log_catalog_event() from public, anon, authenticated;

create trigger activities_catalog_event
  after insert or update or delete on public.activities
  for each row execute function public.log_catalog_event();
create trigger content_items_catalog_event
  after insert or update or delete on public.content_items
  for each row execute function public.log_catalog_event();
create trigger sources_catalog_event
  after insert or update or delete on public.sources
  for each row execute function public.log_catalog_event();

-- ── Eliminar lo cargado en el panel ─────────────────────────────────────

-- Borra una actividad, una ficha o una fuente cargada desde el panel (origin = 'panel'). Lo del
-- repositorio no se borra desde acá: lo maneja `pnpm content:sync`.
-- · Si una familia ya usó la actividad o la ficha (la registró, está en un plan o se la
--   recomendaron), no se borra: queda oculta, para no romper su historial.
-- · Si una fuente está citada por una actividad o una ficha, no se borra.
-- Devuelve {"result": "deleted" | "archived" | "in_use", "slug": …}.
create function public.admin_delete_content(p_kind text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_origin text;
  v_status text;
  v_used boolean;
begin
  if p_kind is null or p_kind not in ('activity', 'content', 'source') then
    perform public.raise_domain_error('VALIDATION_ERROR', 'kind');
  end if;
  perform public.require_admin_permission('content.publish');

  if p_kind = 'activity' then
    select slug, origin, status into v_slug, v_origin, v_status
      from public.activities where id = p_id for update;
  elsif p_kind = 'content' then
    select slug, origin, status into v_slug, v_origin, v_status
      from public.content_items where id = p_id for update;
  else
    select slug, origin into v_slug, v_origin
      from public.sources where id = p_id for update;
  end if;
  if v_slug is null then
    perform public.raise_domain_error('NOT_FOUND');
  end if;
  if v_origin <> 'panel' then
    perform public.raise_domain_error('FORBIDDEN', 'not_from_panel');
  end if;

  if p_kind = 'activity' then
    v_used := exists (select 1 from public.activity_logs where activity_id = p_id)
      or exists (select 1 from public.plan_items where activity_id = p_id)
      or exists (select 1 from public.recommendations where activity_id = p_id);
  elsif p_kind = 'content' then
    v_used := exists (select 1 from public.recommendations where content_item_id = p_id);
  else
    v_used := exists (select 1 from public.activity_sources where source_id = p_id)
      or exists (select 1 from public.content_sources where source_id = p_id);
  end if;

  if not v_used then
    begin
      if p_kind = 'activity' then
        delete from public.activities where id = p_id;
      elsif p_kind = 'content' then
        delete from public.content_items where id = p_id;
      else
        delete from public.sources where id = p_id;
      end if;
      perform public.log_audit('content.deleted', p_kind, p_id::text, null,
        jsonb_build_object('slug', v_slug));
      return jsonb_build_object('result', 'deleted', 'slug', v_slug);
    exception when foreign_key_violation then
      -- Una referencia que no se miró arriba: se trata como "en uso".
      v_used := true;
    end;
  end if;

  if p_kind = 'source' then
    return jsonb_build_object('result', 'in_use', 'slug', v_slug);
  end if;
  if v_status <> 'archived' then
    if p_kind = 'activity' then
      update public.activities set status = 'archived' where id = p_id;
    else
      update public.content_items set status = 'archived' where id = p_id;
    end if;
    perform public.log_audit('content.archived', p_kind, p_id::text, null,
      jsonb_build_object('slug', v_slug, 'reason', 'in_use'));
  end if;
  return jsonb_build_object('result', 'archived', 'slug', v_slug);
end;
$$;

revoke execute on function public.admin_delete_content(text, uuid) from public, anon;
grant execute on function public.admin_delete_content(text, uuid) to authenticated;

-- ── Realtime ────────────────────────────────────────────────────────────
-- Igual que 20261130000100: idempotente y sin efecto si la publicación no existe (PGlite local).
-- activities y content_items quedan en la publicación, pero la app ya no los escucha.

do $$
begin
  if not exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    raise notice 'No existe la publicación supabase_realtime: se omite.';
    return;
  end if;
  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'catalog_events'
  ) then
    alter publication supabase_realtime add table public.catalog_events;
  end if;
end
$$;
