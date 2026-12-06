-- Test voor 20261206120000_crumbly_meer_starters.sql (na de migratie uitvoeren). Draait in een transactie en draait
-- zichzelf terug; het laatste resultaat moet "alles ok" zijn. Plak ze nooit zonder 'rollback' onderaan.
begin;

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'crumbly-meer-a@test.invalid'),
  ('22222222-2222-4222-8222-222222222222', 'crumbly-meer-b@test.invalid');

set local role authenticated;

do $$
declare
  a constant text := '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
  b constant text := '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
  n int;
  k text;
begin
  perform set_config('request.jwt.claims', a, true);
  -- de bestaande soorten werken nog
  foreach k in array array['starter','feed','recipe','bake','away','settings'] loop
    insert into public.bak_items (id, kind, data, updated_at) values (gen_random_uuid(), k, '{"x":1}'::jsonb, now());
  end loop;
  -- de twee nieuwe soorten ook
  insert into public.bak_items (id, kind, data, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'starter_extra', '{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","updatedAt":"2026-12-06T10:00:00Z"}'::jsonb, '2026-12-06T10:00:00Z');
  insert into public.bak_items (id, kind, data, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'feed_extra', '{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2","updatedAt":"2026-12-06T10:00:00Z"}'::jsonb, '2026-12-06T10:00:00Z');
  -- een onbekende soort blijft geweigerd
  begin
    insert into public.bak_items (id, kind, data, updated_at) values (gen_random_uuid(), 'iets_anders', '{}'::jsonb, now());
    raise exception 'onbekende soort aanvaard';
  exception when check_violation then null; end;
  -- een oudere wijziging overschrijft een nieuwere nog altijd niet (de bewaker werkt ook voor de nieuwe soorten)
  update public.bak_items set data = '{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","updatedAt":"2026-12-06T09:00:00Z","oud":true}'::jsonb, updated_at = '2026-12-06T09:00:00Z' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  select count(*) into n from public.bak_items where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1' and data ? 'oud';
  if n <> 0 then raise exception 'een oudere wijziging overschreef de nieuwere'; end if;
  -- een ander account ziet de extra starter niet
  perform set_config('request.jwt.claims', b, true);
  select count(*) into n from public.bak_items where kind in ('starter_extra', 'feed_extra');
  if n <> 0 then raise exception 'een ander account ziet extra starters'; end if;
end $$;

reset role;
select 'alles ok' as resultaat;
rollback;
