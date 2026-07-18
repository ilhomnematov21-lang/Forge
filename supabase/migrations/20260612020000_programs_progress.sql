-- Additive migration: program_days + user_program_progress
-- Run in Supabase Dashboard → SQL Editor

-- ─── program_days ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS program_days (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id  text NOT NULL,
  day_number  integer NOT NULL,
  week_number integer NOT NULL,
  title       text NOT NULL,
  focus       text,
  exercises   jsonb NOT NULL DEFAULT '[]',
  created_at  timestamptz DEFAULT now(),
  UNIQUE (program_id, day_number)
);

CREATE INDEX IF NOT EXISTS idx_program_days_program_id ON program_days (program_id);

ALTER TABLE program_days ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'program_days' AND policyname = 'Public read program_days'
  ) THEN
    CREATE POLICY "Public read program_days" ON program_days FOR SELECT USING (true);
  END IF;
END$$;

-- ─── user_program_progress ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_program_progress (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  program_id       text NOT NULL,
  started_at       timestamptz DEFAULT now() NOT NULL,
  completed_at     timestamptz,
  days_completed   integer[] NOT NULL DEFAULT '{}',
  is_active        boolean NOT NULL DEFAULT true,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  created_at       timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_prog_progress_user_id ON user_program_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_user_prog_progress_prog_id ON user_program_progress (program_id);

ALTER TABLE user_program_progress ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'user_program_progress' AND policyname = 'Users manage own progress'
  ) THEN
    CREATE POLICY "Users manage own progress"
      ON user_program_progress FOR ALL USING (auth.uid() = user_id);
  END IF;
END$$;

-- ─── Seed: fullbody-beginner (12 дней, 4 недели, 3 дня/нед) ─────────────────
-- Patterns: A = Ноги+Грудь, B = Спина+Плечи, C = Всё тело+Руки
-- Weeks 1-2: 3 подхода / Weeks 3-4: 4 подхода

INSERT INTO program_days (program_id, day_number, week_number, title, focus, exercises) VALUES

-- НЕДЕЛЯ 1
('fullbody-beginner', 1, 1, 'День 1 — Ноги и Грудь', 'Ноги · Грудь · Пресс',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"8"},
   {"name":"Жим штанги лёжа","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"8"},
   {"name":"Выпады","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"10"},
   {"name":"Разводка гантелей","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"12"},
   {"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"30 сек"}]'::jsonb),

('fullbody-beginner', 2, 1, 'День 2 — Спина и Плечи', 'Спина · Плечи · Пресс',
 '[{"name":"Становая тяга","muscleGroup":"Спина","defaultSets":3,"defaultReps":"5"},
   {"name":"Армейский жим","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"8"},
   {"name":"Тяга штанги в наклоне","muscleGroup":"Спина","defaultSets":3,"defaultReps":"8"},
   {"name":"Разводка в стороны","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"12"},
   {"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"}]'::jsonb),

('fullbody-beginner', 3, 1, 'День 3 — Всё тело', 'Всё тело · Руки',
 '[{"name":"Жим ногами","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"10"},
   {"name":"Горизонтальная тяга","muscleGroup":"Спина","defaultSets":3,"defaultReps":"10"},
   {"name":"Жим в наклоне","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},
   {"name":"Подъём штанги на бицепс","muscleGroup":"Руки","defaultSets":3,"defaultReps":"10"},
   {"name":"Французский жим","muscleGroup":"Руки","defaultSets":3,"defaultReps":"10"},
   {"name":"Подъём ног","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"}]'::jsonb),

-- НЕДЕЛЯ 2
('fullbody-beginner', 4, 2, 'День 4 — Ноги и Грудь', 'Ноги · Грудь · Пресс',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"10"},
   {"name":"Жим штанги лёжа","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},
   {"name":"Выпады","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},
   {"name":"Отжимания","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"12"},
   {"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"}]'::jsonb),

('fullbody-beginner', 5, 2, 'День 5 — Спина и Плечи', 'Спина · Плечи · Пресс',
 '[{"name":"Становая тяга","muscleGroup":"Спина","defaultSets":3,"defaultReps":"5"},
   {"name":"Тяга штанги в наклоне","muscleGroup":"Спина","defaultSets":3,"defaultReps":"10"},
   {"name":"Армейский жим","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"10"},
   {"name":"Тяга к подбородку","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"12"},
   {"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"40 сек"}]'::jsonb),

('fullbody-beginner', 6, 2, 'День 6 — Всё тело', 'Всё тело · Руки',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"10"},
   {"name":"Подтягивания","muscleGroup":"Спина","defaultSets":3,"defaultReps":"6"},
   {"name":"Жим гантелей лёжа","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"12"},
   {"name":"Молотки","muscleGroup":"Руки","defaultSets":3,"defaultReps":"12"},
   {"name":"Разгибание на трицепс","muscleGroup":"Руки","defaultSets":3,"defaultReps":"12"},
   {"name":"Подъём ног","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"}]'::jsonb),

-- НЕДЕЛЯ 3 (4 подхода)
('fullbody-beginner', 7, 3, 'День 7 — Ноги и Грудь', 'Ноги · Грудь · Пресс',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"8"},
   {"name":"Жим штанги лёжа","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"8"},
   {"name":"Разгибание ног","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},
   {"name":"Жим в наклоне","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},
   {"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25"}]'::jsonb),

('fullbody-beginner', 8, 3, 'День 8 — Спина и Плечи', 'Спина · Плечи · Пресс',
 '[{"name":"Становая тяга","muscleGroup":"Спина","defaultSets":4,"defaultReps":"5"},
   {"name":"Тяга штанги в наклоне","muscleGroup":"Спина","defaultSets":4,"defaultReps":"8"},
   {"name":"Армейский жим","muscleGroup":"Плечи","defaultSets":4,"defaultReps":"8"},
   {"name":"Разводка в стороны","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"15"},
   {"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"}]'::jsonb),

('fullbody-beginner', 9, 3, 'День 9 — Всё тело', 'Всё тело · Руки',
 '[{"name":"Жим ногами","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"12"},
   {"name":"Горизонтальная тяга","muscleGroup":"Спина","defaultSets":4,"defaultReps":"10"},
   {"name":"Жим в наклоне","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"12"},
   {"name":"Подъём штанги на бицепс","muscleGroup":"Руки","defaultSets":3,"defaultReps":"12"},
   {"name":"Жим узким хватом","muscleGroup":"Руки","defaultSets":3,"defaultReps":"10"},
   {"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"50 сек"}]'::jsonb),

-- НЕДЕЛЯ 4 (4 подхода)
('fullbody-beginner', 10, 4, 'День 10 — Ноги и Грудь', 'Ноги · Грудь · Пресс',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"10"},
   {"name":"Жим штанги лёжа","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"10"},
   {"name":"Сгибание ног","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},
   {"name":"Разводка гантелей","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"12"},
   {"name":"Подъём ног","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"15"}]'::jsonb),

('fullbody-beginner', 11, 4, 'День 11 — Спина и Плечи', 'Спина · Плечи · Пресс',
 '[{"name":"Становая тяга","muscleGroup":"Спина","defaultSets":4,"defaultReps":"5"},
   {"name":"Тяга гантели одной рукой","muscleGroup":"Спина","defaultSets":4,"defaultReps":"10"},
   {"name":"Армейский жим","muscleGroup":"Плечи","defaultSets":4,"defaultReps":"8"},
   {"name":"Жим гантелей сидя","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"12"},
   {"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"}]'::jsonb),

('fullbody-beginner', 12, 4, 'День 12 — Финальная', 'Всё тело',
 '[{"name":"Приседания со штангой","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"10"},
   {"name":"Жим штанги лёжа","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"10"},
   {"name":"Становая тяга","muscleGroup":"Спина","defaultSets":4,"defaultReps":"5"},
   {"name":"Армейский жим","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"8"},
   {"name":"Подъём штанги на бицепс","muscleGroup":"Руки","defaultSets":3,"defaultReps":"10"},
   {"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"60 сек"}]'::jsonb)

ON CONFLICT (program_id, day_number) DO NOTHING;
