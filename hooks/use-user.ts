import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";

export function useUser() {
  return useQuery({
    queryKey: ["auth", "user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
