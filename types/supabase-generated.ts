// AUTO-GENERATED — не редактировать руками.
// Регенерация: npm run gen:types
// CI (job "types-check" в .github/workflows/ci.yml) регенерирует этот файл и
// падает при расхождении с закоммиченной версией — сигнал, что схема БД
// (миграция) изменилась, а типы не обновили.
//
// Это отдельный файл от types/database.ts (там — рукописные доменные типы,
// которыми пользуется основной код приложения) — замена database.ts на
// сгенерированный Database-тип потребовала бы рефакторинга всех мест
// использования и не входит в эту правку.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          feature: string
          hits: number
          id: string
          response: Json
        }
        Insert: {
          cache_key: string
          created_at?: string
          expires_at: string
          feature: string
          hits?: number
          id?: string
          response: Json
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          feature?: string
          hits?: number
          id?: string
          response?: Json
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          feature: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feature?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event: string
          id: string
          meta: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string
          event: string
          id?: string
          meta?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          meta?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      body_logs: {
        Row: {
          created_at: string
          id: string
          logged_at: string
          notes: string | null
          user_id: string
          weight_kg: number
        }
        Insert: {
          created_at?: string
          id?: string
          logged_at?: string
          notes?: string | null
          user_id: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          id?: string
          logged_at?: string
          notes?: string | null
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arms_cm: number | null
          calves_cm: number | null
          chest_cm: number | null
          created_at: string
          forearms_cm: number | null
          hips_cm: number | null
          id: string
          legs_cm: number | null
          logged_at: string
          notes: string | null
          user_id: string
          waist_cm: number | null
        }
        Insert: {
          arms_cm?: number | null
          calves_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          forearms_cm?: number | null
          hips_cm?: number | null
          id?: string
          legs_cm?: number | null
          logged_at?: string
          notes?: string | null
          user_id: string
          waist_cm?: number | null
        }
        Update: {
          arms_cm?: number | null
          calves_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          forearms_cm?: number | null
          hips_cm?: number | null
          id?: string
          legs_cm?: number | null
          logged_at?: string
          notes?: string | null
          user_id?: string
          waist_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "body_measurements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      exercises: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_custom: boolean | null
          muscle_group: string
          name: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_custom?: boolean | null
          muscle_group: string
          name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_custom?: boolean | null
          muscle_group?: string
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      food_logs: {
        Row: {
          amount_g: number | null
          calories: number
          carbs_g: number | null
          created_at: string
          fat_g: number | null
          food_name: string
          id: string
          logged_at: string
          meal_type: string | null
          protein_g: number | null
          user_id: string
        }
        Insert: {
          amount_g?: number | null
          calories: number
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          food_name: string
          id?: string
          logged_at?: string
          meal_type?: string | null
          protein_g?: number | null
          user_id: string
        }
        Update: {
          amount_g?: number | null
          calories?: number
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          food_name?: string
          id?: string
          logged_at?: string
          meal_type?: string | null
          protein_g?: number | null
          user_id?: string
        }
        Relationships: []
      }
      health_logs: {
        Row: {
          id: string
          logged_at: string
          source: string
          type: string
          user_id: string
          value: number
        }
        Insert: {
          id?: string
          logged_at?: string
          source?: string
          type: string
          user_id: string
          value: number
        }
        Update: {
          id?: string
          logged_at?: string
          source?: string
          type?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      meal_plans: {
        Row: {
          calories: number
          created_at: string
          goal: string
          id: string
          is_active: boolean
          label: string
          lang: string
          plan: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          calories: number
          created_at?: string
          goal: string
          id?: string
          is_active?: boolean
          label?: string
          lang: string
          plan: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          calories?: number
          created_at?: string
          goal?: string
          id?: string
          is_active?: boolean
          label?: string
          lang?: string
          plan?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_records: {
        Row: {
          achieved_at: string
          exercise_name: string
          id: string
          one_rm: number | null
          reps: number | null
          user_id: string
          weight_kg: number | null
        }
        Insert: {
          achieved_at?: string
          exercise_name: string
          id?: string
          one_rm?: number | null
          reps?: number | null
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          achieved_at?: string
          exercise_name?: string
          id?: string
          one_rm?: number | null
          reps?: number | null
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      planned_workouts: {
        Row: {
          created_at: string | null
          exercises: Json
          id: string
          source: string
          title: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          exercises?: Json
          id?: string
          source?: string
          title?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          exercises?: Json
          id?: string
          source?: string
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activity_level: string | null
          age: number | null
          avatar_url: string | null
          consent_at: string | null
          created_at: string
          daily_calories_goal: number | null
          daily_carbs_goal: number | null
          daily_fat_goal: number | null
          daily_protein_goal: number | null
          gender: string | null
          goal: string | null
          health_consent_at: string | null
          height_cm: number | null
          id: string
          name: string | null
          onboarding_completed: boolean
          weight_kg: number | null
        }
        Insert: {
          activity_level?: string | null
          age?: number | null
          avatar_url?: string | null
          consent_at?: string | null
          created_at?: string
          daily_calories_goal?: number | null
          daily_carbs_goal?: number | null
          daily_fat_goal?: number | null
          daily_protein_goal?: number | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          height_cm?: number | null
          id: string
          name?: string | null
          onboarding_completed?: boolean
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string | null
          age?: number | null
          avatar_url?: string | null
          consent_at?: string | null
          created_at?: string
          daily_calories_goal?: number | null
          daily_carbs_goal?: number | null
          daily_fat_goal?: number | null
          daily_protein_goal?: number | null
          gender?: string | null
          goal?: string | null
          health_consent_at?: string | null
          height_cm?: number | null
          id?: string
          name?: string | null
          onboarding_completed?: boolean
          weight_kg?: number | null
        }
        Relationships: []
      }
      program_days: {
        Row: {
          created_at: string | null
          day_number: number
          exercises: Json
          focus: string | null
          id: string
          program_id: string
          title: string
          week_number: number
        }
        Insert: {
          created_at?: string | null
          day_number: number
          exercises?: Json
          focus?: string | null
          id?: string
          program_id: string
          title: string
          week_number: number
        }
        Update: {
          created_at?: string | null
          day_number?: number
          exercises?: Json
          focus?: string | null
          id?: string
          program_id?: string
          title?: string
          week_number?: number
        }
        Relationships: []
      }
      progress_photos: {
        Row: {
          id: string
          note: string | null
          storage_path: string
          taken_at: string
          user_id: string
        }
        Insert: {
          id?: string
          note?: string | null
          storage_path: string
          taken_at?: string
          user_id: string
        }
        Update: {
          id?: string
          note?: string | null
          storage_path?: string
          taken_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_foods: {
        Row: {
          added_by: string | null
          calories_100g: number
          carbs_100g: number | null
          category: string | null
          created_at: string | null
          fat_100g: number | null
          id: string
          name: string
          protein_100g: number | null
          use_count: number | null
        }
        Insert: {
          added_by?: string | null
          calories_100g: number
          carbs_100g?: number | null
          category?: string | null
          created_at?: string | null
          fat_100g?: number | null
          id?: string
          name: string
          protein_100g?: number | null
          use_count?: number | null
        }
        Update: {
          added_by?: string | null
          calories_100g?: number
          carbs_100g?: number | null
          category?: string | null
          created_at?: string | null
          fat_100g?: number | null
          id?: string
          name?: string
          protein_100g?: number | null
          use_count?: number | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          id: string
          key: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          id?: string
          key: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          id?: string
          key?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_program_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          days_completed: number[]
          id: string
          is_active: boolean
          last_activity_at: string
          program_id: string
          started_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          days_completed?: number[]
          id?: string
          is_active?: boolean
          last_activity_at?: string
          program_id: string
          started_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          days_completed?: number[]
          id?: string
          is_active?: boolean
          last_activity_at?: string
          program_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          amount_ml: number
          id: string
          logged_at: string
          user_id: string
        }
        Insert: {
          amount_ml: number
          id?: string
          logged_at?: string
          user_id: string
        }
        Update: {
          amount_ml?: number
          id?: string
          logged_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "water_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          exercise_id: string
          id: string
          order_index: number
          workout_id: string
        }
        Insert: {
          exercise_id: string
          id?: string
          order_index?: number
          workout_id: string
        }
        Update: {
          exercise_id?: string
          id?: string
          order_index?: number
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          completed: boolean | null
          created_at: string
          duration_seconds: number | null
          id: string
          reps: number | null
          set_number: number
          tag: string
          weight_kg: number | null
          workout_exercise_id: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          reps?: number | null
          set_number: number
          tag?: string
          weight_kg?: number | null
          workout_exercise_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          reps?: number | null
          set_number?: number
          tag?: string
          weight_kg?: number | null
          workout_exercise_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_workout_exercise_id_fkey"
            columns: ["workout_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_templates: {
        Row: {
          created_at: string
          exercises: Json
          id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          exercises?: Json
          id?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          exercises?: Json
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      workouts: {
        Row: {
          created_at: string
          duration_seconds: number | null
          finished_at: string | null
          id: string
          notes: string | null
          started_at: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          finished_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          finished_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
