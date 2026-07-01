import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, Stack, useFocusEffect } from "expo-router";
import { Files, Trash, ArrowLeft, Play } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { getExerciseByName } from "../../lib/exercise-data";
import { SkeletonBox } from "../../components/SkeletonBox";

interface Template {
  id: string;
  title: string;
  exercises: { name: string; muscleGroup: string; defaultSets: number }[];
  created_at: string;
}

export default function TemplatesScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => { load(); }, []));

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("workout_templates")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setTemplates((data ?? []) as Template[]);
    setLoading(false);
  }

  async function deleteTemplate(id: string, title: string) {
    Alert.alert(
      ru ? "Удалить шаблон?" : "Delete template?",
      ru ? `«${title}» будет удалён.` : `"${title}" will be deleted.`,
      [
        { text: ru ? "Отмена" : "Cancel", style: "cancel" },
        {
          text: ru ? "Удалить" : "Delete", style: "destructive",
          onPress: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            await supabase.from("workout_templates").delete().eq("id", id).eq("user_id", user.id);
            setTemplates(prev => prev.filter(t => t.id !== id));
          },
        },
      ],
    );
  }

  function startFromTemplate(template: Template) {
    router.push({ pathname: "/workout/active", params: { templateId: template.id } } as any);
  }

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 20 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginRight: 16 }}>
          <ArrowLeft size={22} color={S.text} weight="light" />
        </TouchableOpacity>
        <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5, flex: 1 }}>
          {ru ? "Мои шаблоны" : "My Templates"}
        </Text>
      </View>

      {loading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48, gap: 12 }}>
          {[1, 2, 3].map(i => (
            <View key={i} style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, gap: 12 }}>
              <SkeletonBox height={18} width="60%" />
              <SkeletonBox height={12} width="35%" />
              <View style={{ gap: 6 }}>
                <SkeletonBox height={12} width="80%" />
                <SkeletonBox height={12} width="70%" />
                <SkeletonBox height={12} width="60%" />
              </View>
              <SkeletonBox height={44} borderRadius={14} />
            </View>
          ))}
        </ScrollView>
      ) : templates.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: S.accent + "18", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
            <Files size={38} color={S.accent} weight="light" />
          </View>
          <Text style={{ color: S.text, fontSize: 18, fontWeight: "700", textAlign: "center" }}>
            {ru ? "Шаблонов пока нет" : "No templates yet"}
          </Text>
          <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
            {ru ? "После тренировки нажми «Сохранить как шаблон»" : 'After a workout, tap "Save as template"'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48, gap: 10 }}>
          {templates.map((tmpl) => (
            <View
              key={tmpl.id}
              style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16 }}
            >
              <View style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: S.text, fontWeight: "700", fontSize: 16 }}>{tmpl.title}</Text>
                  <Text style={{ color: S.muted, fontSize: 12, marginTop: 3 }}>
                    {new Date(tmpl.created_at).toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "long" })}
                    {" · "}{tmpl.exercises.length} {ru ? "упр." : "ex."}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => deleteTemplate(tmpl.id, tmpl.title)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={{ backgroundColor: S.red + "18", borderRadius: 8, width: 32, height: 32, alignItems: "center", justifyContent: "center" }}
                >
                  <Trash size={15} color={S.red} weight="light" />
                </TouchableOpacity>
              </View>

              <View style={{ gap: 5, marginBottom: 14 }}>
                {tmpl.exercises.slice(0, 4).map((ex, i) => (
                  <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: S.accent }} />
                    <Text style={{ color: S.textSub, fontSize: 13 }}>
                      {ru ? ex.name : (getExerciseByName(ex.name)?.nameEn ?? ex.name)}
                    </Text>
                  </View>
                ))}
                {tmpl.exercises.length > 4 && (
                  <Text style={{ color: S.muted, fontSize: 12, marginLeft: 10 }}>
                    +{tmpl.exercises.length - 4} {ru ? "ещё" : "more"}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                onPress={() => startFromTemplate(tmpl)}
                style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
              >
                <Play size={15} color="#0D3A35" weight="fill" />
                <Text style={{ color: "#0D3A35", fontWeight: "700", fontSize: 14 }}>
                  {ru ? "Начать тренировку" : "Start Workout"}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
