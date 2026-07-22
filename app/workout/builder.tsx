import { useState } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, SafeAreaView, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import {
  PersonSimpleRun, Barbell, Lightning, Sparkle,
  ArrowsOut, PersonSimpleWalk, Fire, ArrowLeft, type Icon,
} from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";
import { logger } from "../../lib/logger";
import { EXERCISES, MUSCLE_GROUP_EN, type ExerciseInfo } from "../../lib/exercise-data";

type PhosphorIcon = Icon;

// ─── Данные шагов ──────────────────────────────────────────────────────────────

const EQUIPMENT_OPTIONS: { id: string; label: string; labelEn: string; Icon: PhosphorIcon; desc: string; descEn: string }[] = [
  { id: "body",      label: "Только тело",  labelEn: "Bodyweight",  Icon: PersonSimpleRun, desc: "Без снаряжения",        descEn: "No equipment" },
  { id: "dumbbells", label: "Гантели",      labelEn: "Dumbbells",   Icon: Barbell,         desc: "Гантели дома / в зале", descEn: "Dumbbells at home / gym" },
  { id: "barbell",   label: "Штанга",       labelEn: "Barbell",     Icon: Barbell,         desc: "Полноценный зал",        descEn: "Full gym" },
  { id: "all",       label: "Всё подряд",   labelEn: "Everything",  Icon: Lightning,       desc: "Любое оборудование",    descEn: "Any equipment" },
];

const FOCUS_OPTIONS: { id: string; label: string; labelEn: string; Icon: PhosphorIcon; groups: string[] }[] = [
  { id: "Всё тело", label: "Всё тело",       labelEn: "Full Body",        Icon: Sparkle,         groups: ["Грудь","Спина","Ноги","Плечи","Пресс"] },
  { id: "Грудь",    label: "Грудь + Руки",   labelEn: "Chest + Arms",     Icon: Barbell,         groups: ["Грудь","Руки"] },
  { id: "Спина",    label: "Спина + Плечи",  labelEn: "Back + Shoulders", Icon: ArrowsOut,       groups: ["Спина","Плечи"] },
  { id: "Ноги",     label: "Ноги",           labelEn: "Legs",             Icon: PersonSimpleWalk, groups: ["Ноги"] },
  { id: "Пресс",    label: "Пресс + Кардио", labelEn: "Core + Cardio",    Icon: Fire,            groups: ["Пресс","Кардио"] },
];

const DURATION_OPTIONS = [
  { min: 20, label: "20 min", desc: "Экспресс", descEn: "Express",   sets: 4 },
  { min: 30, label: "30 min", desc: "Стандарт", descEn: "Standard",  sets: 5 },
  { min: 45, label: "45 min", desc: "Полная",   descEn: "Full",      sets: 7 },
  { min: 60, label: "60 min", desc: "Интенсив", descEn: "Intensive", sets: 9 },
];

// Имена упражнений с собственным весом (без оборудования)
const BODYWEIGHT_NAMES = [
  "Отжимания", "Подтягивания", "Приседания", "Выпады", "Планка",
  "Скручивания", "Берпи", "Подъём ног", "Бег", "Велосипед",
  "Прыжки", "Гиперэкстензия", "Обратные отжимания", "Широкие отжимания",
];

function generateWorkout(equipment: string, focus: string, exCount: number): ExerciseInfo[] {
  const focusOpt = FOCUS_OPTIONS.find((f) => f.id === focus);
  const groups = focusOpt?.groups ?? ["Грудь", "Спина", "Ноги", "Пресс"];

  let pool = EXERCISES.filter((e) => groups.includes(e.muscleGroup));

  if (equipment === "body") {
    pool = pool.filter((e) => BODYWEIGHT_NAMES.some((n) => e.name.includes(n.split(" ")[0])));
    if (pool.length < 3) pool = EXERCISES.filter((e) => groups.includes(e.muscleGroup));
  }

  // Shuffle
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(exCount, shuffled.length));
}

// ─── Прогресс-бар шагов ───────────────────────────────────────────────────────
function StepBar({ step, total, accent }: { step: number; total: number; accent: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, marginBottom: 28 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            flex: 1, height: 4, borderRadius: 2,
            backgroundColor: i < step ? accent : accent + "33",
          }}
        />
      ))}
    </View>
  );
}

// ─── Карточка выбора ──────────────────────────────────────────────────────────
function OptionCard({
  Icon, label, desc, selected, onPress, accent, S,
}: {
  Icon: PhosphorIcon; label: string; desc?: string;
  selected: boolean; onPress: () => void;
  accent: string; S: any;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        backgroundColor: selected ? accent + "18" : S.card,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: selected ? accent : S.border,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
      }}
    >
      <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: selected ? accent + "22" : S.card2, alignItems: "center", justifyContent: "center" }}>
        <Icon size={22} color={selected ? accent : S.muted} weight="light" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: selected ? accent : S.text, fontWeight: "700", fontSize: 15 }}>{label}</Text>
        {desc && <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>{desc}</Text>}
      </View>
      <View style={{
        width: 22, height: 22, borderRadius: 12,
        borderWidth: 2, borderColor: selected ? accent : S.border,
        backgroundColor: selected ? accent : "transparent",
        alignItems: "center", justifyContent: "center",
      }}>
        {selected && <Text style={{ color: "#0d0d0d", fontSize: 12, fontWeight: "800" }}>✓</Text>}
      </View>
    </TouchableOpacity>
  );
}

// ─── Главный экран ─────────────────────────────────────────────────────────────
export default function BuilderScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [step,      setStep]      = useState(1);
  const [equipment, setEquipment] = useState("");
  const [focus,     setFocus]     = useState("");
  const [duration,  setDuration]  = useState(0);
  const [workout,   setWorkout]   = useState<ExerciseInfo[]>([]);

  const TOTAL_STEPS = 3;
  const [saving, setSaving] = useState(false);

  function handleGenerate() {
    const durOpt = DURATION_OPTIONS.find((d) => d.min === duration)!;
    const generated = generateWorkout(equipment, focus, durOpt.sets);
    setWorkout(generated);
    setStep(4);
  }

  async function startWorkout() {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const exercises = workout.map((ex) => ({
          name:         ex.name,
          muscleGroup:  ex.muscleGroup,
          defaultSets:  ex.defaultSets,
          defaultReps:  ex.defaultReps,
        }));
        const title = (ru ? FOCUS_OPTIONS.find((f) => f.id === focus)?.label : FOCUS_OPTIONS.find((f) => f.id === focus)?.labelEn) ?? (ru ? "Тренировка" : "Workout");
        const { data: plan } = await supabase.from("planned_workouts")
          .insert({ user_id: user.id, source: "builder", title, exercises })
          .select("id").single();
        if (plan?.id) {
          router.push({ pathname: "/workout/active", params: { planId: plan.id } });
          return;
        }
      }
    } catch (err) {
      logger.warn("workout/builder", "startWorkout save failed", { error: String(err) });
    }
    // fallback: open empty workout
    router.push("/workout/active");
    setSaving(false);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>

        {/* Назад */}
        <TouchableOpacity onPress={() => step > 1 && step < 4 ? setStep(step - 1) : router.back()} style={{ marginBottom: 20 }}>
          <Text style={{ color: S.cyan, fontSize: 15, fontWeight: "600" }}>{ru ? "← Назад" : "← Back"}</Text>
        </TouchableOpacity>

        {step < 4 && <StepBar step={step} total={TOTAL_STEPS} accent={S.cyan} />}

        {/* ── Шаг 1: Оборудование ── */}
        {step === 1 && (
          <>
            <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>{ru ? "Шаг 1 из 3" : "Step 1 of 3"}</Text>
            <Text style={{ color: S.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5, marginBottom: 4 }}>
              {ru ? "Что есть из оборудования?" : "What equipment do you have?"}
            </Text>
            <Text style={{ color: S.textSub, fontSize: 14, marginBottom: 24 }}>{ru ? "Выбери то, что доступно прямо сейчас" : "Pick what you have available right now"}</Text>
            <View style={{ gap: 10 }}>
              {EQUIPMENT_OPTIONS.map((opt) => (
                <OptionCard
                  key={opt.id}
                  Icon={opt.Icon} label={ru ? opt.label : opt.labelEn} desc={ru ? opt.desc : opt.descEn}
                  selected={equipment === opt.id}
                  onPress={() => setEquipment(opt.id)}
                  accent={S.cyan} S={S}
                />
              ))}
            </View>
            <TouchableOpacity
              style={{ backgroundColor: equipment ? S.cyan : S.card, borderRadius: 20, paddingVertical: 18, alignItems: "center", marginTop: 28, opacity: equipment ? 1 : 0.5 }}
              onPress={() => equipment && setStep(2)}
              disabled={!equipment}
            >
              <Text style={{ color: equipment ? "#0d0d0d" : S.muted, fontWeight: "800", fontSize: 16 }}>{ru ? "Далее →" : "Next →"}</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Шаг 2: Фокус ── */}
        {step === 2 && (
          <>
            <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>{ru ? "Шаг 2 из 3" : "Step 2 of 3"}</Text>
            <Text style={{ color: S.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5, marginBottom: 4 }}>
              {ru ? "Что тренируем?" : "What to train?"}
            </Text>
            <Text style={{ color: S.textSub, fontSize: 14, marginBottom: 24 }}>{ru ? "Выбери группу мышц или всё тело" : "Pick a muscle group or full body"}</Text>
            <View style={{ gap: 10 }}>
              {FOCUS_OPTIONS.map((opt) => (
                <OptionCard
                  key={opt.id}
                  Icon={opt.Icon} label={ru ? opt.label : opt.labelEn}
                  selected={focus === opt.id}
                  onPress={() => setFocus(opt.id)}
                  accent={S.cyan} S={S}
                />
              ))}
            </View>
            <TouchableOpacity
              style={{ backgroundColor: focus ? S.cyan : S.card, borderRadius: 20, paddingVertical: 18, alignItems: "center", marginTop: 28, opacity: focus ? 1 : 0.5 }}
              onPress={() => focus && setStep(3)}
              disabled={!focus}
            >
              <Text style={{ color: focus ? "#0d0d0d" : S.muted, fontWeight: "800", fontSize: 16 }}>{ru ? "Далее →" : "Next →"}</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Шаг 3: Длительность ── */}
        {step === 3 && (
          <>
            <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>{ru ? "Шаг 3 из 3" : "Step 3 of 3"}</Text>
            <Text style={{ color: S.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5, marginBottom: 4 }}>
              {ru ? "Сколько времени?" : "How long?"}
            </Text>
            <Text style={{ color: S.textSub, fontSize: 14, marginBottom: 24 }}>{ru ? "Выбери продолжительность тренировки" : "Choose workout duration"}</Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {DURATION_OPTIONS.map((opt) => {
                const sel = duration === opt.min;
                return (
                  <TouchableOpacity
                    key={opt.min}
                    onPress={() => setDuration(opt.min)}
                    style={{
                      width: "47%",
                      backgroundColor: sel ? S.cyan + "18" : S.card,
                      borderRadius: 20,
                      borderWidth: 2,
                      borderColor: sel ? S.cyan : S.border,
                      padding: 20,
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Text style={{ color: sel ? S.cyan : S.text, fontSize: 26, fontWeight: "800" }}>{opt.label}</Text>
                    <Text style={{ color: S.muted, fontSize: 12 }}>{ru ? opt.desc : opt.descEn}</Text>
                    <Text style={{ color: S.muted, fontSize: 11, marginTop: 2 }}>{opt.sets} {ru ? "упражнений" : "exercises"}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={{ backgroundColor: duration ? S.cyan : S.card, borderRadius: 20, paddingVertical: 18, alignItems: "center", marginTop: 28, opacity: duration ? 1 : 0.5 }}
              onPress={() => duration && handleGenerate()}
              disabled={!duration}
            >
              <Text style={{ color: duration ? "#0d0d0d" : S.muted, fontWeight: "800", fontSize: 16 }}>{ru ? "Сгенерировать" : "Generate"}</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Результат: готовая тренировка ── */}
        {step === 4 && (
          <>
            <View style={{ marginBottom: 24 }}>
              <Text style={{ color: S.cyan, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 }}>{ru ? "Твоя тренировка" : "Your workout"}</Text>
              <Text style={{ color: S.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 }}>
                {ru ? FOCUS_OPTIONS.find((f) => f.id === focus)?.label : FOCUS_OPTIONS.find((f) => f.id === focus)?.labelEn}
              </Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                <View style={{ backgroundColor: S.card2, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Text style={{ color: S.textSub, fontSize: 12 }}>
                    {EQUIPMENT_OPTIONS.find((e) => e.id === equipment)?.label}
                  </Text>
                </View>
                <View style={{ backgroundColor: S.card2, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Text style={{ color: S.textSub, fontSize: 12 }}>⏱ {duration} min</Text>
                </View>
                <View style={{ backgroundColor: S.card2, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Text style={{ color: S.textSub, fontSize: 12 }}>{workout.length} {ru ? "упражнений" : "exercises"}</Text>
                </View>
              </View>
            </View>

            {/* Список упражнений */}
            <View style={{ gap: 10, marginBottom: 24 }}>
              {workout.map((ex, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: S.card,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: S.border,
                    padding: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 14,
                  }}
                >
                  <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: S.cyan + "22", alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: S.cyan, fontWeight: "800", fontSize: 15 }}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: S.text, fontWeight: "600", fontSize: 14 }}>{ru ? ex.name : ex.nameEn}</Text>
                    <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                      {ex.defaultSets} {ru ? "подхода" : "sets"} · {ex.defaultReps} {ru ? "повторений" : "reps"}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: S.card2, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={{ color: S.muted, fontSize: 11 }}>{ru ? ex.muscleGroup : (MUSCLE_GROUP_EN[ex.muscleGroup] ?? ex.muscleGroup)}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Кнопки */}
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 18, alignItems: "center", opacity: saving ? 0.7 : 1 }}
                onPress={startWorkout}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color="#0D3A35" />
                  : <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 16 }}>{ru ? "Начать тренировку" : "Start Workout"}</Text>
                }
              </TouchableOpacity>
              <TouchableOpacity
                style={{ backgroundColor: S.card, borderRadius: 20, paddingVertical: 16, alignItems: "center", borderWidth: 1, borderColor: S.border }}
                onPress={handleGenerate}
                disabled={saving}
              >
                <Text style={{ color: S.text, fontWeight: "600", fontSize: 15 }}>{ru ? "Перегенерировать" : "Regenerate"}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
