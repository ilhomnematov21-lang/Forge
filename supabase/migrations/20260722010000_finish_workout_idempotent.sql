-- finish_workout не был идемпотентным: мутация зарегистрирована через
-- queryClient.setMutationDefaults(["finish_workout"], ...) (services/query-client.ts)
-- с networkMode "online" по умолчанию — при потере сети мутация паузится и
-- автоматически повторяется при восстановлении связи/перезапуске приложения
-- (resumePausedMutations). Если исходный вызов уже закоммитился на сервере, но
-- ответ не дошёл до клиента (обрыв соединения после commit), повтор с теми же
-- client-generated id падал на unique_violation по PK — пользователь видел
-- ошибку сохранения для тренировки, которая на самом деле уже сохранена.
--
-- Все три insert теперь ON CONFLICT (id) DO NOTHING — повтор с тем же payload
-- становится no-op, а не ошибкой. v_workout_id больше не зависит от RETURNING
-- (которое не сработало бы на конфликтующей строке), а берётся напрямую из
-- входного payload — id всё равно генерируется клиентом до вызова RPC.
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
  v_workout_id uuid := (p_workout->>'id')::uuid;
begin
  if v_user_id is distinct from auth.uid() then
    raise exception 'user_id mismatch';
  end if;

  insert into public.workouts (id, user_id, title, notes, started_at, finished_at, duration_seconds)
  values (
    v_workout_id,
    v_user_id,
    p_workout->>'title',
    p_workout->>'notes',
    (p_workout->>'started_at')::timestamptz,
    (p_workout->>'finished_at')::timestamptz,
    (p_workout->>'duration_seconds')::integer
  )
  on conflict (id) do nothing;

  if jsonb_array_length(p_workout_exercises) > 0 then
    insert into public.workout_exercises (id, workout_id, exercise_id, order_index)
    select
      (e->>'id')::uuid,
      (e->>'workout_id')::uuid,
      (e->>'exercise_id')::uuid,
      (e->>'order_index')::integer
    from jsonb_array_elements(p_workout_exercises) as e
    on conflict (id) do nothing;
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
    from jsonb_array_elements(p_workout_sets) as s
    on conflict (id) do nothing;
  end if;

  return v_workout_id;
end;
$$;
