-- Существующие "revoke execute ... from anon, authenticated" (см.
-- 20260713010000_prelaunch_security_fixes.sql, 20260718_consent_tracking.sql,
-- 20260722000000_atomic_rpcs.sql) на самом деле НЕ закрывают доступ.
--
-- PostgreSQL при CREATE FUNCTION автоматически выдаёт EXECUTE
-- псевдо-роли PUBLIC — это отдельный грант, независимый от именных ролей.
-- Проверка прав — это ИЛИ: у роли есть привилегия, если она выдана либо ей
-- лично, либо PUBLIC. REVOKE ... FROM anon снимает только собственный грант
-- anon (в т.ч. выданный автонастройкой Supabase через
-- ALTER DEFAULT PRIVILEGES), но не трогает грант PUBLIC — а он выдаётся
-- автоматически при создании функции и никогда не отзывался явно. Поэтому
-- anon/authenticated фактически сохраняли доступ к этим RPC через PUBLIC,
-- несмотря на явные revoke.
--
-- Отзываем EXECUTE у PUBLIC для всех кастомных функций проекта и
-- восстанавливаем только нужные точечные гранты.

revoke execute on function public.handle_new_user() from public;
-- Без положительного гранта кому-либо: вызывается только через триггер
-- on_auth_user_created, который выполняет SECURITY DEFINER функцию от имени
-- её владельца независимо от прав вызывающей роли — прямой RPC-доступ не нужен.

revoke execute on function public.finish_workout(jsonb, jsonb, jsonb) from public;
grant  execute on function public.finish_workout(jsonb, jsonb, jsonb) to authenticated;

revoke execute on function public.check_and_increment_ai_usage(uuid, text, integer) from public;
grant  execute on function public.check_and_increment_ai_usage(uuid, text, integer) to service_role;
-- Вызывается только из edge functions через supabaseAdmin (сервисный ключ);
-- p_user_id не проверяется против сессии, поэтому anon/authenticated доступ
-- не должны иметь ни через персональный грант, ни через PUBLIC.
