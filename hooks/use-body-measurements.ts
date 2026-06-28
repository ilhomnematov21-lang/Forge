import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

export interface BodyMeasurementRow {
  id: string;
  logged_at: string;
  chest_cm:    number | null;
  waist_cm:    number | null;
  hips_cm:     number | null;
  arms_cm:     number | null;
  forearms_cm: number | null;
  legs_cm:     number | null;
  calves_cm:   number | null;
}

export function useBodyMeasurements() {
  const { data: user } = useUser();
  return useQuery<BodyMeasurementRow[]>({
    queryKey: ["body_measurements", user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("body_measurements")
        .select("id, logged_at, chest_cm, waist_cm, hips_cm, arms_cm, forearms_cm, legs_cm, calves_cm")
        .eq("user_id", user!.id)
        .order("logged_at", { ascending: true });
      return (data ?? []) as BodyMeasurementRow[];
    },
  });
}
