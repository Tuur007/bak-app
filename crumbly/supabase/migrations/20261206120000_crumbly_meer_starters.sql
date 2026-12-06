-- Crumbly: meerdere starters in één account. Een extra starter en zijn voedingen zijn eigen items
-- (kind 'starter_extra' en 'feed_extra'), zodat de oude app, die enkel de zes bestaande soorten kent,
-- ze negeert en de eigen starter nooit met een extra verwart.
--
-- Enkel de toegestane soorten worden ruimer; geen enkele bestaande rij of regel verandert. De huidige
-- productie-app blijft dus werken. NIET TOEGEPAST tot Tuur akkoord geeft; eerst testen met
-- supabase/tests/crumbly_meer_starters_test.sql (draait zichzelf terug).

alter table public.bak_items drop constraint if exists bak_items_kind_check;
alter table public.bak_items add constraint bak_items_kind_check
  check (kind in ('starter', 'feed', 'recipe', 'bake', 'away', 'settings', 'starter_extra', 'feed_extra'));
