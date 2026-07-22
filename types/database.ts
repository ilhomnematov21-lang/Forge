export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Goal         = "lose_weight" | "gain_muscle" | "maintain";

export type ProgramDayExercise = {
  name:         string;
  muscleGroup:  string;
  defaultSets:  number;
  defaultReps:  string;
};

export type ProgramDay = {
  id:          string;
  program_id:  string;
  day_number:  number;
  week_number: number;
  title:       string;
  focus:       string | null;
  exercises:   ProgramDayExercise[];
  created_at:  string;
};

export type UserProgramProgress = {
  id:                 string;
  user_id:            string;
  program_id:         string;
  started_at:         string;
  completed_at:       string | null;
  days_completed:     number[];
  is_active:          boolean;
  last_activity_at:   string;
  created_at:         string;
};
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type ActivityLevel = "sedentary" | "lightly_active" | "moderately_active" | "very_active" | "extra_active";

export type Profile = {
  id: string;
  name: string | null;
  avatar_url: string | null;
  weight_kg: number | null;
  height_cm: number | null;
  goal: Goal;
  daily_calories_goal: number | null;
  gender: "male" | "female" | "other" | null;
  age: number | null;
  activity_level: ActivityLevel | null;
  daily_protein_goal: number | null;
  daily_carbs_goal: number | null;
  daily_fat_goal: number | null;
  onboarding_completed: boolean;
  consent_at: string | null;
  health_consent_at: string | null;
  created_at: string;
};

export type Exercise = {
  id: string;
  name: string;
  muscle_group: string;
  description: string | null;
  is_custom: boolean;
  user_id: string | null;
  created_at: string;
};

export type Workout = {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  created_at: string;
};

export type WorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  order_index: number;
};

export type WorkoutSet = {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  completed: boolean;
  tag: "normal" | "warmup" | "failure" | "dropset";
  created_at: string;
};

export type WaterLog = {
  id: string;
  user_id: string;
  amount_ml: number;
  logged_at: string;
  created_at: string;
};

export type TemplateExercise = {
  name:        string;
  muscleGroup: string;
  defaultSets: number;
};

export type PlannedWorkout = {
  id: string;
  user_id: string;
  source: string;
  title: string | null;
  exercises: TemplateExercise[];
  created_at: string;
};

export type WorkoutTemplate = {
  id:         string;
  user_id:    string;
  title:      string;
  exercises:  TemplateExercise[];
  created_at: string;
};

export type PersonalRecord = {
  id:            string;
  user_id:       string;
  exercise_name: string;
  weight_kg:     number;
  reps:          number;
  one_rm:        number;
  achieved_at:   string;
};

export type UserAchievement = {
  id:         string;
  user_id:    string;
  key:        string;
  created_at: string;
};

export type FoodLog = {
  id: string;
  user_id: string;
  food_name: string;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  amount_g: number | null;
  meal_type: MealType;
  logged_at: string;
  created_at: string;
};

export type BodyLog = {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_at: string;
  notes: string | null;
  created_at: string;
};

export type BodyMeasurement = {
  id:          string;
  user_id:     string;
  logged_at:   string;
  chest_cm:    number | null;
  waist_cm:    number | null;
  hips_cm:     number | null;
  arms_cm:     number | null;
  forearms_cm: number | null;
  legs_cm:     number | null;
  calves_cm:   number | null;
  notes:       string | null;
  created_at:  string;
};

export type SharedFood = {
  id: string;
  name: string;
  calories_100g: number;
  protein_100g: number;
  fat_100g: number;
  carbs_100g: number;
  category: string;
  added_by: string | null;
  use_count: number;
  created_at: string;
};

export type AiUsage = {
  id: string;
  user_id: string;
  feature: string;
  created_at: string;
};

export type ProgressPhoto = {
  id: string;
  user_id: string;
  storage_path: string;
  taken_at: string;
  note: string | null;
};

export type HealthLog = {
  id: string;
  user_id: string;
  type: string;
  value: number;
  source: string;
  logged_at: string;
};

export type AnalyticsEvent = {
  id: string;
  user_id: string;
  event: string;
  meta: Json | null;
  created_at: string;
};

export type MealPlan = {
  id: string;
  user_id: string;
  calories: number;
  goal: string;
  lang: string;
  plan: Json;
  label: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CoachMessage = {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

type TableDef<Row, Insert, Update> = {
  Row:           Row;
  Insert:        Insert;
  Update:        Update;
  Relationships: {
    foreignKeyName: string;
    columns: string[];
    isOneToOne?: boolean;
    referencedRelation: string;
    referencedColumns: string[];
  }[];
};

type FunctionDef<Args, Returns> = {
  Args: Args;
  Returns: Returns;
};

// Тип для Supabase createClient<Database>
// Формат соответствует выводу `supabase gen types typescript` (TS 6 + supabase-js 2.x требуют
// наличия Relationships, Views, Functions, Enums, CompositeTypes — иначе Insert/Update → never).
// ВАЖНО: Row/Insert/Update должны быть построены из `type` (object literal), а не `interface` —
// interface без индексной сигнатуры не проходит `extends Record<string, unknown>` в условных типах,
// из-за чего supabase-js молча резолвит Schema в `never`, и .update()/.insert() ловят TS2345.
export type Database = {
  public: {
    Tables: {
      profiles: TableDef<
        Profile,
        Omit<Profile, "created_at"> & { created_at?: string },
        Partial<Omit<Profile, "id" | "created_at">>
      >;
      exercises: TableDef<
        Exercise,
        Omit<Exercise, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<Exercise, "id" | "created_at">>
      >;
      workouts: TableDef<
        Workout,
        Omit<Workout, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<Workout, "id" | "user_id" | "created_at">>
      >;
      workout_exercises: TableDef<
        WorkoutExercise,
        Omit<WorkoutExercise, "id"> & { id?: string },
        Partial<Omit<WorkoutExercise, "id">>
      >;
      workout_sets: TableDef<
        WorkoutSet,
        Omit<WorkoutSet, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<WorkoutSet, "id" | "created_at">>
      >;
      food_logs: TableDef<
        FoodLog,
        Omit<FoodLog, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<FoodLog, "id" | "user_id" | "created_at">>
      >;
      body_logs: TableDef<
        BodyLog,
        Omit<BodyLog, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<BodyLog, "id" | "user_id" | "created_at">>
      >;
      shared_foods: TableDef<
        SharedFood,
        Omit<SharedFood, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<SharedFood, "id" | "created_at">>
      >;
      water_logs: TableDef<
        WaterLog,
        Omit<WaterLog, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<WaterLog, "id" | "user_id" | "created_at">>
      >;
      planned_workouts: TableDef<
        PlannedWorkout,
        Omit<PlannedWorkout, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<PlannedWorkout, "id" | "user_id" | "created_at">>
      >;
      program_days: TableDef<
        ProgramDay,
        Omit<ProgramDay, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<ProgramDay, "id" | "created_at">>
      >;
      user_program_progress: TableDef<
        UserProgramProgress,
        Omit<UserProgramProgress, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<UserProgramProgress, "id" | "created_at">>
      >;
      workout_templates: TableDef<
        WorkoutTemplate,
        Omit<WorkoutTemplate, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<WorkoutTemplate, "id" | "user_id" | "created_at">>
      >;
      personal_records: TableDef<
        PersonalRecord,
        Omit<PersonalRecord, "id" | "achieved_at"> & { id?: string; achieved_at?: string },
        Partial<Omit<PersonalRecord, "id" | "user_id" | "achieved_at">>
      >;
      user_achievements: TableDef<
        UserAchievement,
        Omit<UserAchievement, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<UserAchievement, "id" | "user_id" | "created_at">>
      >;
      body_measurements: TableDef<
        BodyMeasurement,
        Omit<BodyMeasurement, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<BodyMeasurement, "id" | "user_id" | "created_at">>
      >;
      ai_usage: TableDef<
        AiUsage,
        Omit<AiUsage, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<AiUsage, "id" | "user_id" | "created_at">>
      >;
      progress_photos: TableDef<
        ProgressPhoto,
        Omit<ProgressPhoto, "id"> & { id?: string },
        Partial<Omit<ProgressPhoto, "id" | "user_id">>
      >;
      health_logs: TableDef<
        HealthLog,
        Omit<HealthLog, "id"> & { id?: string },
        Partial<Omit<HealthLog, "id" | "user_id">>
      >;
      analytics_events: TableDef<
        AnalyticsEvent,
        Omit<AnalyticsEvent, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<AnalyticsEvent, "id" | "user_id" | "created_at">>
      >;
      meal_plans: TableDef<
        MealPlan,
        Omit<MealPlan, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string; updated_at?: string },
        Partial<Omit<MealPlan, "id" | "user_id">>
      >;
      coach_messages: TableDef<
        CoachMessage,
        Omit<CoachMessage, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<Omit<CoachMessage, "id" | "user_id" | "created_at">>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      finish_workout: FunctionDef<
        {
          p_workout: Json;
          p_workout_exercises: Json;
          p_workout_sets: Json;
        },
        string
      >;
      // service_role-only (см. supabase/migrations/20260722020000_revoke_execute_from_public.sql) —
      // объявлена здесь для типизации интеграционных тестов, которые проверяют,
      // что authenticated/anon получают permission denied при прямом вызове.
      check_and_increment_ai_usage: FunctionDef<
        {
          p_user_id: string;
          p_feature: string;
          p_daily_limit: number;
        },
        Json
      >;
    };
  };
};
