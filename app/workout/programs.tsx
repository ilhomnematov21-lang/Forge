import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { router, Stack, useFocusEffect } from "expo-router";
import { CaretRight, Lightning, Barbell, Flame, Trophy, PersonSimpleRun, SunHorizon, Heartbeat, Flower, Leaf, Sparkle, Star } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { PROGRAMS, type Program } from "../../lib/programs-data";
import { supabase } from "../../lib/supabase";
import type { UserProgramProgress } from "../../types/database";

export default function ProgramsScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const [progressMap, setProgressMap] = useState<Record<string, UserProgramProgress>>({});
  const [loading, setLoading]         = useState(true);

  useFocusEffect(useCallback(() => {
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("user_program_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("last_activity_at", { ascending: false });
      const map: Record<string, UserProgramProgress> = {};
      for (const row of (data ?? []) as UserProgramProgress[]) {
        if (!map[row.program_id]) map[row.program_id] = row;
      }
      setProgressMap(map);
      setLoading(false);
    })();
  }, []));

  const enrolled   = PROGRAMS.filter(p => progressMap[p.id]);
  const unenrolled = PROGRAMS.filter(p => !progressMap[p.id]);

  function navigate(programId: string) {
    router.push({ pathname: "/workout/program-detail", params: { programId } });
  }

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 22, paddingTop: 58, paddingBottom: 20 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginRight: 14 }}>
          <Text style={{ color: S.text, fontSize: 22 }}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
            {ru ? "Тренировки" : "Workout"}
          </Text>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 24, color: S.text, letterSpacing: -0.3, marginTop: 4 }}>
            {ru ? "Программы" : "Programs"}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={S.accent} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 48, gap: 12 }} showsVerticalScrollIndicator={false}>

          {enrolled.length > 0 && (
            <>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 2 }}>
                {ru ? "В процессе" : "In Progress"}
              </Text>
              {enrolled.map(prog => {
                const p     = progressMap[prog.id];
                const done  = p.days_completed.length;
                const total = prog.days;
                return (
                  <ProgramCard key={prog.id} prog={prog} S={S} ru={ru} onPress={() => navigate(prog.id)}>
                    <View style={{ marginTop: 14 }}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted }}>
                          {ru ? "Прогресс" : "Progress"}
                        </Text>
                        <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 12, color: S.accent }}>
                          {done} / {total} {ru ? "дней" : "days"}
                        </Text>
                      </View>
                      <View style={{ height: 4, borderRadius: 4, backgroundColor: S.border, overflow: "hidden" }}>
                        <View style={{ height: 4, borderRadius: 4, backgroundColor: S.accent, width: `${total > 0 ? Math.round((done / total) * 100) : 0}%` }} />
                      </View>
                    </View>
                  </ProgramCard>
                );
              })}
              <View style={{ height: 1, backgroundColor: S.border }} />
            </>
          )}

          {unenrolled.length > 0 && (
            <>
              {enrolled.length > 0 && (
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 2 }}>
                  {ru ? "Все программы" : "All Programs"}
                </Text>
              )}
              {unenrolled.map(prog => (
                <ProgramCard key={prog.id} prog={prog} S={S} ru={ru} onPress={() => navigate(prog.id)} />
              ))}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function ProgramIcon({ id, color }: { id: string; color: string }) {
  const props = { size: 24, color, weight: "light" as const };
  switch (id) {
    case "plank-30":            return <Lightning {...props} weight="fill" />;
    case "pushup-100":          return <Barbell {...props} />;
    case "abs-14":              return <Flame {...props} weight="fill" />;
    case "fullbody-30":         return <Trophy {...props} />;
    case "legs-21":             return <PersonSimpleRun {...props} />;
    case "fullbody-beginner":   return <Barbell {...props} />;
    case "morning-7":           return <SunHorizon {...props} />;
    case "glutes-28":           return <Heartbeat {...props} />;
    case "waist-hips-21":       return <Flower {...props} />;
    case "slim-flexible-21":    return <Leaf {...props} />;
    case "anticellulite-14":    return <Sparkle {...props} weight="fill" />;
    case "womens-body-30":      return <Star {...props} weight="fill" />;
    default:                    return <Barbell {...props} />;
  }
}

function ProgramCard({
  prog, S, ru, onPress, children,
}: {
  prog: Program; S: any; ru: boolean;
  onPress: () => void; children?: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        backgroundColor: S.card,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: `${prog.accent}30`,
        padding: 18,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14, shadowRadius: 24, elevation: 4,
      }}
    >
      {/* Top row */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
          <View style={{
            width: 50, height: 50, borderRadius: 16,
            backgroundColor: `${prog.accent}18`,
            borderWidth: 1, borderColor: `${prog.accent}28`,
            alignItems: "center", justifyContent: "center",
          }}>
            <ProgramIcon id={prog.id} color={prog.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 16, color: S.text, letterSpacing: -0.3 }} numberOfLines={1}>
              {ru ? prog.name : prog.nameEn}
            </Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 2 }}>
              {ru ? prog.subtitle : prog.subtitleEn}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 8 }}>
          <View style={{ backgroundColor: `${prog.accent}18`, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 }}>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 11, color: prog.accent }}>
              {prog.days} {ru ? "дн." : "d."}
            </Text>
          </View>
          <CaretRight size={14} color={S.muted} weight="light" />
        </View>
      </View>

      {/* Description */}
      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.textSub, lineHeight: 19, marginBottom: 14 }} numberOfLines={2}>
        {ru ? prog.description : prog.descriptionEn}
      </Text>

      {/* Footer: difficulty + muscles + freq */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {[1,2,3,4,5].map(i => (
            <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i <= prog.difficulty ? prog.accent : `${prog.accent}28` }} />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 5, flex: 1, justifyContent: "center" }}>
          {(ru ? prog.muscles : prog.musclesEn).slice(0, 3).map(m => (
            <View key={m} style={{ backgroundColor: `${prog.accent}14`, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: `${prog.accent}22` }}>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, color: prog.accent }}>{m}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
          {prog.sessionsPerWeek}×/{ru ? "нед" : "wk"}
        </Text>
      </View>

      {children}
    </TouchableOpacity>
  );
}
