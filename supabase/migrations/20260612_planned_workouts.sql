-- Additive migration: plans created by builder and programs
-- Run in Supabase Dashboard → SQL Editor
--
-- source: 'builder' | 'program'
-- exercises: [{name, muscleGroup, defaultSets, defaultReps}]

CREATE TABLE IF NOT EXISTS planned_workouts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users NOT NULL,
  source      text NOT NULL DEFAULT 'builder',
  title       text,
  exercises   jsonb NOT NULL DEFAULT '[]',
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE planned_workouts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'planned_workouts' AND policyname = 'Users manage own plans'
  ) THEN
    CREATE POLICY "Users manage own plans"
      ON planned_workouts FOR ALL USING (auth.uid() = user_id);
  END IF;
END$$;
