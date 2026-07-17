-- Pre-launch security fixes found via `supabase db advisors` + manual review.
--
-- 1. planned_workouts.user_id had no ON DELETE CASCADE — deleting a user via
--    supabaseAdmin.auth.admin.deleteUser() (delete-account edge function)
--    fails with a foreign key violation for any user who ever used the
--    workout builder or started a program. This breaks the mandatory
--    account-deletion flow required by Google Play / App Store review.
alter table public.planned_workouts drop constraint planned_workouts_user_id_fkey;
alter table public.planned_workouts
  add constraint planned_workouts_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

-- 2. "avatars" storage bucket is public=true (needed for getPublicUrl() to
--    work in profile.tsx without an auth header), so it doesn't need its own
--    broad SELECT policy on storage.objects — that policy only adds the
--    ability to LIST every file in the bucket (flagged by db advisors as
--    public_bucket_allows_listing). Public buckets already bypass RLS for
--    plain GET-by-known-path, so dropping this policy removes the listing
--    capability without breaking avatar display.
drop policy if exists "avatars_select" on storage.objects;

-- 3. handle_new_user() is SECURITY DEFINER and only meant to run via the
--    on_auth_user_created trigger (which executes as the function owner
--    regardless of grants). Exposing it as a directly callable RPC
--    (flagged by db advisors) serves no purpose and is unnecessary attack
--    surface.
revoke execute on function public.handle_new_user() from anon, authenticated;
