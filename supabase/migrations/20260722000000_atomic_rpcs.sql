-- Two RPCs that close TOCTOU races the code review flagged:
--
-- 1. finish_workout — batches the 3-step workout save (workouts →
--    workout_exercises → workout_sets) into one transaction. Previously the
--    client did 3 sequential inserts (see app/_layout.tsx setMutationDefaults);
--    a crash/offline-drop between them left an orphaned/partial workout.
--
-- 2. check_and_increment_ai_usage — atomically checks the daily AI quota and
--    reserves a slot in one statement (serialized per user+feature via an
--    advisory lock), instead of the old check-then-insert-later pattern where
--    two concurrent requests could both read "under limit" before either one
--    logged usage. Returns usage_id so the caller can delete the reservation
--    if the LLM call itself later fails (failed calls shouldn't burn quota).

-- ─── 1. finish_workout ─────────────────────────────────────────────────────
create or replace function public.finish_workout(
  p_workout           jsonb,
  p_workout_exercises jsonb,
  p_workout_sets      jsonb
) returns uuid
language plpgsql
security invoker
as $$
declare
  v_user_id    uuid := (p_workout->>'user_id')::uuid;
  v_workout_id uuid;
begin
  if v_user_id is distinct from auth.uid() then
    raise exception 'user_id mismatch';
  end if;

  insert into public.workouts (id, user_id, title, notes, started_at, finished_at, duration_seconds)
  select
    (p_workout->>'id')::uuid,
    v_user_id,
    p_workout->>'title',
    p_workout->>'notes',
    (p_workout->>'started_at')::timestamptz,
    (p_workout->>'finished_at')::timestamptz,
    (p_workout->>'duration_seconds')::integer
  returning id into v_workout_id;

  if jsonb_array_length(p_workout_exercises) > 0 then
    insert into public.workout_exercises (id, workout_id, exercise_id, order_index)
    select
      (e->>'id')::uuid,
      (e->>'workout_id')::uuid,
      (e->>'exercise_id')::uuid,
      (e->>'order_index')::integer
    from jsonb_array_elements(p_workout_exercises) as e;
  end if;

  if jsonb_array_length(p_workout_sets) > 0 then
    insert into public.workout_sets (id, workout_exercise_id, set_number, weight_kg, reps, completed, tag)
    select
      (s->>'id')::uuid,
      (s->>'workout_exercise_id')::uuid,
      (s->>'set_number')::integer,
      (s->>'weight_kg')::numeric,
      (s->>'reps')::integer,
      (s->>'completed')::boolean,
      coalesce(s->>'tag', 'normal')
    from jsonb_array_elements(p_workout_sets) as s;
  end if;

  return v_workout_id;
end;
$$;

-- security invoker (default) — runs as the calling user, so the existing
-- RLS policies on workouts/workout_exercises/workout_sets still apply as
-- defense-in-depth on top of the explicit auth.uid() check above.
grant execute on function public.finish_workout(jsonb, jsonb, jsonb) to authenticated;


-- ─── 2. check_and_increment_ai_usage ───────────────────────────────────────
create or replace function public.check_and_increment_ai_usage(
  p_user_id     uuid,
  p_feature     text,
  p_daily_limit integer
) returns table(allowed boolean, used integer, remaining integer, usage_id uuid)
language plpgsql
security invoker
as $$
declare
  v_today_start timestamptz := date_trunc('day', now());
  v_used        integer;
  v_usage_id    uuid;
begin
  -- Сериализуем конкурентные вызовы для одной пары (user, feature) —
  -- держится до конца транзакции, снимается автоматически на commit/rollback.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_feature, 0));

  select count(*) into v_used
  from public.ai_usage
  where user_id = p_user_id and feature = p_feature and created_at >= v_today_start;

  if v_used >= p_daily_limit then
    return query select false, v_used, 0, null::uuid;
    return;
  end if;

  insert into public.ai_usage (user_id, feature)
  values (p_user_id, p_feature)
  returning id into v_usage_id;

  return query select true, v_used + 1, greatest(p_daily_limit - v_used - 1, 0), v_usage_id;
end;
$$;

-- Только для service_role (вызывается исключительно из edge functions с
-- сервисным ключом) — p_user_id не проверяется против сессии, поэтому
-- давать этот RPC anon/authenticated нельзя: иначе любой пользователь мог бы
-- расходовать/подделывать чужую квоту, подставив чужой p_user_id.
revoke execute on function public.check_and_increment_ai_usage(uuid, text, integer) from anon, authenticated;
