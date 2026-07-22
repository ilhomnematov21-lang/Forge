// Интеграционные тесты RLS-политик и RPC против ЖИВОГО Supabase-проекта.
//
// Зачем против живого проекта, а не локального Postgres из миграций: часть
// базовых таблиц (workouts, profiles, exercises и т.д.) созданы до введения
// миграций и не отражены в supabase/migrations — `supabase test db` с
// локальным стеком дал бы неполную/неверную схему.
//
// Требует два постоянных тестовых аккаунта (см. README.md рядом) и
// переменные окружения:
//   EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY (публичные)
//   SUPABASE_TEST_USER_A_EMAIL / _PASSWORD
//   SUPABASE_TEST_USER_B_EMAIL / _PASSWORD
// Если тестовые креды не заданы (например, локальный прогон без секретов) —
// весь набор пропускается, а не падает.
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../types/database";

// crypto.randomUUID() — глобальная (Node 19+/CI node24); не тянем пакет uuid
// сюда отдельно, чтобы не возиться с transformIgnorePatterns для его ESM-сборки.
const uuidv4 = () => (globalThis as any).crypto.randomUUID() as string;

const SUPABASE_URL      = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

const CREDS_A = {
  email:    process.env.SUPABASE_TEST_USER_A_EMAIL ?? "",
  password: process.env.SUPABASE_TEST_USER_A_PASSWORD ?? "",
};
const CREDS_B = {
  email:    process.env.SUPABASE_TEST_USER_B_EMAIL ?? "",
  password: process.env.SUPABASE_TEST_USER_B_PASSWORD ?? "",
};

const hasCreds =
  !!SUPABASE_URL && !!SUPABASE_ANON_KEY &&
  !!CREDS_A.email && !!CREDS_A.password &&
  !!CREDS_B.email && !!CREDS_B.password;

function freshClient(): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function cleanupWorkout(client: SupabaseClient<Database>, workoutId: string) {
  const { data: weRows } = await client
    .from("workout_exercises").select("id").eq("workout_id", workoutId);
  const weIds = (weRows ?? []).map((r) => r.id);
  if (weIds.length) {
    await client.from("workout_sets").delete().in("workout_exercise_id", weIds);
    await client.from("workout_exercises").delete().eq("workout_id", workoutId);
  }
  await client.from("workouts").delete().eq("id", workoutId);
}

(hasCreds ? describe : describe.skip)("RLS / RPC integration (live project)", () => {
  let clientA: SupabaseClient<Database>;
  let clientB: SupabaseClient<Database>;
  let userAId: string;
  let userBId: string;
  let exerciseId: string;

  beforeAll(async () => {
    clientA = freshClient();
    clientB = freshClient();

    const [{ data: authA, error: errA }, { data: authB, error: errB }] = await Promise.all([
      clientA.auth.signInWithPassword(CREDS_A),
      clientB.auth.signInWithPassword(CREDS_B),
    ]);
    if (errA || !authA.user) throw new Error(`Не удалось войти под тестовым пользователем A: ${errA?.message}`);
    if (errB || !authB.user) throw new Error(`Не удалось войти под тестовым пользователем B: ${errB?.message}`);
    userAId = authA.user.id;
    userBId = authB.user.id;

    const { data: exRow, error: exErr } = await clientA
      .from("exercises").select("id").limit(1).single();
    if (exErr || !exRow) throw new Error(`В таблице exercises нет ни одной записи: ${exErr?.message}`);
    exerciseId = exRow.id;
  });

  test("RLS: пользователь не видит тренировки другого пользователя", async () => {
    const workoutId = uuidv4();
    const { error: insertError } = await clientA.from("workouts").insert({
      id: workoutId,
      user_id: userAId,
      title: "integration-test workout (RLS isolation)",
      notes: null,
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
      duration_seconds: 60,
    });
    expect(insertError).toBeNull();

    try {
      const { data: seenByB, error: selectError } = await clientB
        .from("workouts").select("id").eq("id", workoutId);
      expect(selectError).toBeNull();
      expect(seenByB ?? []).toHaveLength(0);
    } finally {
      await cleanupWorkout(clientA, workoutId);
    }
  });

  test("finish_workout: повторный вызов с теми же ID идемпотентен", async () => {
    const workoutId = uuidv4();
    const weId       = uuidv4();
    const setId      = uuidv4();

    const payload = {
      p_workout: {
        id: workoutId, user_id: userAId, title: "integration-test workout (idempotency)",
        notes: null, started_at: new Date().toISOString(), finished_at: new Date().toISOString(),
        duration_seconds: 120,
      },
      p_workout_exercises: [{ id: weId, workout_id: workoutId, exercise_id: exerciseId, order_index: 0 }],
      p_workout_sets: [{
        id: setId, workout_exercise_id: weId, set_number: 1,
        weight_kg: 40, reps: 10, completed: true, tag: "normal",
      }],
    };

    try {
      const first  = await clientA.rpc("finish_workout", payload);
      expect(first.error).toBeNull();

      const second = await clientA.rpc("finish_workout", payload);
      expect(second.error).toBeNull();

      const { data: workouts } = await clientA.from("workouts").select("id").eq("id", workoutId);
      expect(workouts).toHaveLength(1);
      const { data: sets } = await clientA.from("workout_sets").select("id").eq("workout_exercise_id", weId);
      expect(sets).toHaveLength(1);
    } finally {
      await cleanupWorkout(clientA, workoutId);
    }
  });

  test("finish_workout: отклоняет user_id, не совпадающий с вызывающим", async () => {
    const workoutId = uuidv4();
    const { error } = await clientA.rpc("finish_workout", {
      p_workout: {
        id: workoutId, user_id: userBId, title: "should be rejected",
        notes: null, started_at: new Date().toISOString(), finished_at: new Date().toISOString(),
        duration_seconds: 60,
      },
      p_workout_exercises: [],
      p_workout_sets: [],
    });
    expect(error).not.toBeNull();
    expect(error?.message ?? "").toMatch(/user_id mismatch/i);
  });

  test("check_and_increment_ai_usage: недоступна напрямую authenticated-роли", async () => {
    const { error } = await clientA.rpc("check_and_increment_ai_usage", {
      p_user_id: userAId,
      p_feature: "ai-coach",
      p_daily_limit: 5,
    });
    expect(error).not.toBeNull();
    expect(error?.code ?? "").toBe("42501"); // permission denied
  });
});
