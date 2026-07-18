-- 152-ФЗ ст. 9: фиксируем факт и время согласия на обработку персональных
-- данных (при регистрации) и отдельно — на обработку данных о здоровье как
-- специальной категории (ст. 10, при подключении Health Connect / Apple Health).

alter table public.profiles
  add column if not exists consent_at        timestamptz,
  add column if not exists health_consent_at timestamptz;

-- handle_new_user() создаёт строку profiles сразу при insert в auth.users —
-- это происходит даже если требуется подтверждение email (в отличие от
-- клиентского upsert в register.tsx, который выполняется только при наличии
-- сессии сразу после signUp). Поэтому consent_at/age надёжнее протащить
-- через raw_user_meta_data (options.data при signUp), чтобы согласие не
-- терялось для пользователей с отложенным подтверждением почты.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, age, consent_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data->>'age', '')::integer,
    nullif(new.raw_user_meta_data->>'consent_at', '')::timestamptz
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from anon, authenticated;
