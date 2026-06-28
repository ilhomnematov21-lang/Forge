export type Goal         = "lose_weight" | "gain_muscle" | "maintain";

export interface ProgramDayExercise {
  name:         string;
  muscleGroup:  string;
  defaultSets:  number;
  defaultReps:  string;
}

export interface ProgramDay {
  id:          string;
  program_id:  string;
  day_number:  number;
  week_number: number;
  title:       string;
  focus:       string | null;
  exercises:   ProgramDayExercise[];
  created_at:  string;
}

export interface UserProgramProgress {
  id:                 string;
  user_id:            string;
  program_id:         string;
  started_at:         string;
  completed_at:       string | null;
  days_completed:     number[];
  is_active:          boolean;
  last_activity_at:   string;
  created_at:         string;
}
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type ActivityLevel = "sedentary" | "lightly_active" | "moderately_active" | "very_active" | "extra_active";

export interface Profile {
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
  created_at: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscle_group: string;
  description: string | null;
  is_custom: boolean;
  user_id: string | null;
  created_at: string;
}

export interface Workout {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  created_at: string;
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  order_index: number;
}

export interface WorkoutSet {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  completed: boolean;
  tag: "normal" | "warmup" | "failure" | "dropset";
  created_at: string;
}

export interface WaterLog {
  id: string;
  user_id: string;
  amount_ml: number;
  logged_at: string;
  created_at: string;
}

export interface PlannedWorkout {
  id: string;
  user_id: string;
  source: string;
  title: string | null;
  exercises: unknown;
  created_at: string;
}

export interface FoodLog {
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
}

export interface BodyLog {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_at: string;
  notes: string | null;
  created_at: string;
}

export interface BodyMeasurement {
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
}

export interface SharedFood {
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
}

// Тип для Supabase createClient<Database>
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at"> & { created_at?: string };
        Update: Partial<Omit<Profile, "id" | "created_at">>;
      };
      exercises: {
        Row: Exercise;
        Insert: Omit<Exercise, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<Exercise, "id" | "created_at">>;
      };
      workouts: {
        Row: Workout;
        Insert: Omit<Workout, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<Workout, "id" | "user_id" | "created_at">>;
      };
      workout_exercises: {
        Row: WorkoutExercise;
        Insert: Omit<WorkoutExercise, "id"> & { id?: string };
        Update: Partial<Omit<WorkoutExercise, "id">>;
      };
      workout_sets: {
        Row: WorkoutSet;
        Insert: Omit<WorkoutSet, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<WorkoutSet, "id" | "created_at">>;
      };
      food_logs: {
        Row: FoodLog;
        Insert: Omit<FoodLog, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<FoodLog, "id" | "user_id" | "created_at">>;
      };
      body_logs: {
        Row: BodyLog;
        Insert: Omit<BodyLog, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<BodyLog, "id" | "user_id" | "created_at">>;
      };
      shared_foods: {
        Row: SharedFood;
        Insert: Omit<SharedFood, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<SharedFood, "id" | "created_at">>;
      };
      water_logs: {
        Row: WaterLog;
        Insert: Omit<WaterLog, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<WaterLog, "id" | "user_id" | "created_at">>;
      };
      planned_workouts: {
        Row: PlannedWorkout;
        Insert: Omit<PlannedWorkout, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<PlannedWorkout, "id" | "user_id" | "created_at">>;
      };
      program_days: {
        Row: ProgramDay;
        Insert: Omit<ProgramDay, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<ProgramDay, "id" | "created_at">>;
      };
      user_program_progress: {
        Row: UserProgramProgress;
        Insert: Omit<UserProgramProgress, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Omit<UserProgramProgress, "id" | "created_at">>;
      };
    };
  };
};
