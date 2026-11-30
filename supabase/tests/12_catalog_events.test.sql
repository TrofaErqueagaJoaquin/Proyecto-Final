-- Señal de cambios del catálogo (ADR-040): qué cambios dejan señal, quién la lee y que nadie la
-- escribe desde la app. Y "Eliminar" en el panel: solo lo cargado ahí, y lo que ya usó una familia
-- queda oculto en vez de borrarse.
begin;
create extension if not exists pgtap with schema extensions;

select plan(34);

create schema tests;
grant usage on schema tests to anon, authenticated, service_role;

create function tests.login(p_user uuid, p_email text, p_aal text default 'aal2') returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'email', p_email, 'role', 'authenticated', 'aal', p_aal)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
grant execute on function tests.login(uuid, text, text) to authenticated;

create table tests.ids (k text primary key, v uuid not null);
grant select, insert on tests.ids to anon, authenticated, service_role;
create function tests.id(p_k text) returns uuid language sql stable as $$
  select v from tests.ids where k = p_k
$$;
grant execute on function tests.id(text) to anon, authenticated, service_role;

-- Cuántas señales de un tipo hay (las lee como postgres, sin RLS).
create function tests.events(p_kind text) returns integer language sql stable security definer
set search_path = '' as $$
  select count(*)::int from public.catalog_events where kind = p_kind
$$;
grant execute on function tests.events(text) to anon, authenticated, service_role;

insert into auth.users (id, email, raw_user_meta_data) values
  ('99999999-0000-0000-0000-000000000001', 'publica@test.invalid', '{"full_name": "Publica"}'),
  ('99999999-0000-0000-0000-000000000002', 'editora@test.invalid', '{"full_name": "Editora"}'),
  ('99999999-0000-0000-0000-000000000003', 'laura@test.invalid', '{"full_name": "Laura"}');
insert into public.user_roles (user_id, role_code) values
  ('99999999-0000-0000-0000-000000000001', 'content_publisher'),
  ('99999999-0000-0000-0000-000000000002', 'content_editor');
insert into public.activity_categories (code, label) values ('movimiento', 'Movimiento')
  on conflict do nothing;

-- Arranca sin señales (las del seed no cuentan).
delete from public.catalog_events;

-- ── Qué cambios dejan señal ─────────────────────────────────────────────
insert into public.activities (slug, title, summary, objective, age_min_months, age_max_months,
  duration_min, cost_level, space, evidence_label, status, published_at)
values ('senal-publicada', 'Publicada', 'Resumen.', 'Objetivo.', 24, 72, 10, 'free', 'indoor',
  'propuesta_proyecto', 'published', now());
select is(tests.events('activity'), 1, 'publicar una actividad deja una señal');

insert into public.activities (slug, title, summary, objective, age_min_months, age_max_months,
  duration_min, cost_level, space, evidence_label, status)
values ('senal-borrador', 'Borrador', 'Resumen.', 'Objetivo.', 24, 72, 10, 'free', 'indoor',
  'propuesta_proyecto', 'draft');
update public.activities set title = 'Borrador editado' where slug = 'senal-borrador';
select is(tests.events('activity'), 1, 'un borrador (nuevo o editado) no deja señal');

update public.activities set status = 'archived' where slug = 'senal-publicada';
select is(tests.events('activity'), 2, 'ocultar una actividad publicada deja una señal');

update public.activities set title = 'Oculta editada' where slug = 'senal-publicada';
select is(tests.events('activity'), 2, 'editar una actividad oculta no deja señal');

insert into public.content_items (slug, type, title, summary, body_md, evidence_label, status,
  published_at)
values ('ficha-senal', 'situation_card', 'Ficha', 'Resumen.', 'Texto.', 'propuesta_proyecto',
  'published', now());
update public.content_items set status = 'archived' where slug = 'ficha-senal';
select is(tests.events('content'), 2, 'publicar y ocultar una ficha deja una señal cada vez');

insert into public.sources (slug, citation, study_type, confidence)
values ('fuente-senal', 'Fuente de prueba (2026).', 'other', 'moderate');
select is(tests.events('source'), 1, 'una fuente nueva deja una señal');

select is(
  (select array_agg(column_name::text order by column_name::text)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'catalog_events'),
  array['changed_at', 'id', 'kind'],
  'la señal no lleva slug ni ids: solo el tipo y la hora'
);

-- Limpieza: una señal de hace dos días se borra con la próxima.
insert into public.catalog_events (kind, changed_at) values ('source', now() - interval '2 days');
update public.sources set notes = 'Nota.' where slug = 'fuente-senal';
select is(
  (select count(*)::int from public.catalog_events where changed_at < now() - interval '1 day'),
  0, 'las señales de más de un día se borran solas'
);

select ok(
  not exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime')
  or exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'catalog_events'
  ),
  'las señales están en la publicación de Realtime (si existe)'
);

-- ── Quién lee y quién escribe ───────────────────────────────────────────
set local role anon;
select ok((select count(*) from public.catalog_events where kind = 'activity') = 2,
  'un anónimo lee las señales (aunque la actividad ya no la pueda ver)');
select throws_ok(
  $$ insert into public.catalog_events (kind) values ('activity') $$,
  '42501', null, 'un anónimo no escribe señales'
);
reset role;
select tests.login('99999999-0000-0000-0000-000000000003', 'laura@test.invalid');
select ok((select count(*) from public.catalog_events) > 0, 'una familia lee las señales');
select throws_ok(
  $$ insert into public.catalog_events (kind) values ('content') $$,
  '42501', null, 'una cuenta no escribe señales'
);
select throws_ok(
  $$ delete from public.catalog_events $$,
  '42501', null, 'ni las borra'
);
select throws_ok(
  $$ select public.log_catalog_event() $$,
  '42501', null, 'ni llama a la función del trigger'
);
-- Laura arma su familia (para "usar" actividades más abajo).
insert into tests.ids values ('garcia', public.create_family('García', 'madre'));
reset role;

-- ── Eliminar desde el panel ─────────────────────────────────────────────
select tests.login('99999999-0000-0000-0000-000000000001', 'publica@test.invalid');
insert into tests.ids
  select 'libre', (public.admin_create_activity('{
    "slug": "para-borrar", "title": "Para borrar", "summary": "Nadie la usó.",
    "age_min_months": 24, "age_max_months": 72, "duration_min": 10,
    "steps": ["Un paso."], "categories": ["movimiento"], "publish": true
  }') ->> 'id')::uuid;
insert into tests.ids
  select 'usada', (public.admin_create_activity('{
    "slug": "ya-usada", "title": "Ya usada", "summary": "Una familia la hizo.",
    "age_min_months": 24, "age_max_months": 72, "duration_min": 10,
    "steps": ["Un paso."], "categories": ["movimiento"], "publish": true
  }') ->> 'id')::uuid;
insert into tests.ids
  select 'fuente_citada', (public.admin_create_source(
    '{"slug": "fuente-citada", "citation": "Fuente citada (2026)."}') ->> 'id')::uuid;
insert into tests.ids
  select 'fuente_suelta', (public.admin_create_source(
    '{"slug": "fuente-suelta", "citation": "Fuente que nadie cita (2026)."}') ->> 'id')::uuid;
insert into tests.ids
  select 'ficha', (public.admin_create_content_item(jsonb_build_object(
    'slug', 'ficha-borrar', 'type', 'situation_card', 'title', 'Ficha', 'summary', 'Resumen.',
    'body_md', 'Texto.', 'publish', true,
    'source_ids', jsonb_build_array(tests.id('fuente_citada')))) ->> 'id')::uuid;
reset role;
insert into tests.ids select 'repo', id from public.activities where slug = 'senal-borrador';
-- Una familia hizo "Ya usada".
insert into public.activity_logs (family_id, activity_id, logged_by)
values (tests.id('garcia'), tests.id('usada'), '99999999-0000-0000-0000-000000000003');
delete from public.catalog_events;

select tests.login('99999999-0000-0000-0000-000000000001', 'publica@test.invalid');
select is(
  public.admin_delete_content('activity', tests.id('libre')) ->> 'result',
  'deleted', 'una actividad del panel que nadie usó se elimina'
);
select is(
  (select count(*)::int from public.activities where slug = 'para-borrar'),
  0, 'y ya no está'
);
select is(tests.events('activity'), 1, 'eliminar una actividad publicada deja una señal');
select is(
  public.admin_delete_content('activity', tests.id('usada')) ->> 'result',
  'archived', 'si ya la usó una familia, no se borra: queda oculta'
);
select is(
  (select status from public.activities where slug = 'ya-usada'),
  'archived', 'y sigue en la base, oculta'
);
select is(
  public.admin_delete_content('activity', tests.id('usada')) ->> 'result',
  'archived', 'pedirlo de nuevo responde lo mismo'
);
select is(
  public.admin_delete_content('source', tests.id('fuente_citada')) ->> 'result',
  'in_use', 'una fuente citada no se borra'
);
select is(
  public.admin_delete_content('content', tests.id('ficha')) ->> 'result',
  'deleted', 'una ficha del panel que nadie usó se elimina'
);
select is(
  public.admin_delete_content('source', tests.id('fuente_suelta')) ->> 'result',
  'deleted', 'una fuente del panel que nadie cita se elimina'
);
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', tests.id('repo')),
  'P0001', 'FORBIDDEN', 'lo del repositorio no se elimina desde el panel'
);
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', gen_random_uuid()),
  'P0001', 'NOT_FOUND', 'algo que no existe'
);
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'plan', tests.id('usada')),
  'P0001', 'VALIDATION_ERROR', 'un tipo desconocido'
);
reset role;
select is(
  (select count(*)::int from public.audit_log where action = 'content.deleted'),
  3, 'cada eliminación queda en la auditoría'
);
select is(
  (select count(*)::int from public.audit_log
   where action = 'content.archived' and metadata ->> 'reason' = 'in_use'),
  1, 'y la que quedó oculta, una sola vez y con el motivo'
);

-- ── Quién puede eliminar ────────────────────────────────────────────────
select tests.login('99999999-0000-0000-0000-000000000002', 'editora@test.invalid');
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', tests.id('usada')),
  'P0001', 'FORBIDDEN', 'quien solo edita no elimina'
);
select tests.login('99999999-0000-0000-0000-000000000003', 'laura@test.invalid');
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', tests.id('usada')),
  'P0001', 'FORBIDDEN', 'una familia no elimina'
);
reset role;
set local role anon;
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', tests.id('usada')),
  '42501', null, 'sin sesión, ni siquiera se puede llamar'
);
reset role;
select tests.login('99999999-0000-0000-0000-000000000001', 'publica@test.invalid', 'aal1');
select throws_ok(
  format('select public.admin_delete_content(%L, %L)', 'activity', tests.id('usada')),
  'P0001', 'MFA_REQUIRED', 'fuera de la demo, eliminar pide segundo factor'
);
reset role;
insert into public.app_settings (key, value) values ('app.environment', '"demo"')
  on conflict (key) do update set value = excluded.value;
select tests.login('99999999-0000-0000-0000-000000000001', 'publica@test.invalid', 'aal1');
select is(
  public.admin_delete_content('activity', tests.id('usada')) ->> 'result',
  'archived', 'en la demo, lo del panel se elimina (u oculta) sin segundo factor'
);
reset role;

select * from finish();
rollback;
