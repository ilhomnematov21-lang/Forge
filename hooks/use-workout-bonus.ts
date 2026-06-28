import { useQuery } from "@tanstack/react-query";
import { useUser } from "./use-user";
import { computeWorkoutBonus } from "../lib/workout-bonus";

export function useWorkoutBonus(enabled: boolean) {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["workout_bonus", user?.id],
    queryFn: () => computeWorkoutBonus(user!.id),
    enabled: !!user?.id && enabled,
    staleTime: 15 * 60 * 1000,
  });
}
