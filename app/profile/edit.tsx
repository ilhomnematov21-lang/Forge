import { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  ActivityIndicator, KeyboardAvoidingView, Platform, Image, Modal,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, Stack } from "expo-router";
import {
  GenderMale, GenderFemale,
  Flame, Barbell, Scales, Lightning,
  Camera, ImageSquare, Trash,
} from "phosphor-react-native";
import type { ActivityLevel } from "../../types/database";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { decode } from "base64-arraybuffer";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import type { Goal } from "../../types/database";

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; desc: string }[] = [
  { value: "sedentary",         label: "Сидячий",        desc: "Офис, почти без спорта"       },
  { value: "lightly_active",    label: "Лёгкий",         desc: "1–2 тренировки в неделю"      },
  { value: "moderately_active", label: "Умеренный",      desc: "3–4 тренировки в неделю"      },
  { value: "very_active",       label: "Активный",       desc: "5–6 тренировок в неделю"      },
  { value: "extra_active",      label: "Очень активный", desc: "Ежедневно / физический труд"  },
];

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2, lightly_active: 1.375,
  moderately_active: 1.55, very_active: 1.725, extra_active: 1.9,
};

const GOALS: { value: Goal; label: string; desc: string }[] = [
  { value: "lose_weight", label: "Похудение",         desc: "Дефицит калорий, кардио"   },
  { value: "gain_muscle", label: "Набор мышц",        desc: "Профицит калорий, силовые" },
  { value: "maintain",    label: "Поддержание формы", desc: "Баланс калорий"            },
];

function GoalIcon({ value, color }: { value: Goal; color: string }) {
  const props = { size: 22, color, weight: "regular" as const };
  switch (value) {
    case "lose_weight": return <Flame {...props} />;
    case "gain_muscle": return <Barbell {...props} />;
    case "maintain":    return <Scales {...props} />;
  }
}

export default function EditProfileScreen() {
  const { colors: C, lang } = useSettings();
  const ru = lang === "ru";

  const INPUT = {
    backgroundColor: C.card2,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: C.text,
  } as const;

  const [name,     setName]     = useState("");
  const [weight,   setWeight]   = useState("");
  const [height,   setHeight]   = useState("");
  const [calories, setCalories] = useState("");
  const [protein,  setProtein]  = useState("");
  const [fat,      setFat]      = useState("");
  const [carbs,    setCarbs]    = useState("");
  const [goal,     setGoal]     = useState<Goal>("maintain");
  const [gender,   setGender]   = useState<"male" | "female" | "other" | "">("");
  const [age,      setAge]      = useState("");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("lightly_active");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading,       setLoading]       = useState(true);
  const [saving,        setSaving]        = useState(false);
  const [originalWeight, setOriginalWeight] = useState<number | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarSheet, setAvatarSheet] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await (supabase.from("profiles") as any).select("*").eq("id", user.id).single() as { data: import("../../types/database").Profile | null };
      if (data) {
        setName(data.name ?? "");
        setWeight(data.weight_kg?.toString() ?? "");
        setOriginalWeight(data.weight_kg ?? null);
        setHeight(data.height_cm?.toString() ?? "");
        setCalories(data.daily_calories_goal?.toString() ?? "");
        setProtein(data.daily_protein_goal?.toString() ?? "");
        setFat(data.daily_fat_goal?.toString() ?? "");
        setCarbs(data.daily_carbs_goal?.toString() ?? "");
        setGoal((data.goal as Goal) ?? "maintain");
        setGender((data.gender as "male" | "female") ?? "");
        setAge(data.age?.toString() ?? "");
        setActivityLevel((data.activity_level as ActivityLevel) ?? "lightly_active");
        setAvatarUrl(data.avatar_url ?? null);
      }
      setLoading(false);
    })();
  }, []);

  async function uploadAvatar(uri: string) {
    setUploadingAvatar(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { Alert.alert("Ошибка", "Не авторизован"); return; }

      const storagePath = `${user.id}.jpg`;
      let uploadData: Blob | ArrayBuffer;
      if (Platform.OS === "web") {
        const resp = await fetch(uri);
        uploadData = await resp.blob();
      } else {
        const tmp = FileSystem.cacheDirectory + `av_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: uri, to: tmp });
        const b64 = await FileSystem.readAsStringAsync(tmp, {
          encoding: FileSystem.EncodingType.Base64,
        });
        uploadData = decode(b64);
      }

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(storagePath, uploadData, { contentType: "image/jpeg", upsert: true });

      if (uploadError) { Alert.alert("Ошибка загрузки", uploadError.message); return; }

      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(storagePath);
      const newUrl = `${urlData.publicUrl}?v=${Date.now()}`;

      const { error: updateError } = await (supabase.from("profiles") as any)
        .update({ avatar_url: newUrl }).eq("id", user.id);

      if (updateError) { Alert.alert("Ошибка сохранения", updateError.message); return; }

      setAvatarUrl(newUrl);
      Alert.alert("Готово!", "Фото профиля обновлено ✅");
    } catch (e: any) {
      Alert.alert("Ошибка", String(e?.message ?? e));
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function pickFromCamera() {
    setAvatarSheet(false);
    if (Platform.OS === "web") {
      return new Promise<void>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        (input as any).capture = "environment";
        input.onchange = async () => {
          const file = input.files?.[0];
          if (file) { const uri = URL.createObjectURL(file); await uploadAvatar(uri); URL.revokeObjectURL(uri); }
          resolve();
        };
        input.click();
      });
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert("Нет доступа к камере"); return; }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (!result.canceled) uploadAvatar(result.assets[0].uri);
  }

  async function pickFromGallery() {
    setAvatarSheet(false);
    if (Platform.OS === "web") {
      return new Promise<void>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = async () => {
          const file = input.files?.[0];
          if (file) { const uri = URL.createObjectURL(file); await uploadAvatar(uri); URL.revokeObjectURL(uri); }
          resolve();
        };
        input.click();
      });
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert("Нет доступа к галерее"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (!result.canceled) uploadAvatar(result.assets[0].uri);
  }

  async function removeAvatar() {
    setAvatarSheet(false);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await (supabase.from("profiles") as any).update({ avatar_url: null }).eq("id", user.id);
    setAvatarUrl(null);
  }

  function calcMacros() {
    const W = weight ? parseFloat(weight) : null;
    const H = height ? parseInt(height)  : null;
    const A = age    ? parseInt(age)     : null;
    if (!W || !H || !A || !gender) {
      Alert.alert("Недостаточно данных", "Заполни вес, рост, возраст и пол.");
      return;
    }
    const bmr    = gender === "female"
      ? 10 * W + 6.25 * H - 5 * A - 161
      : 10 * W + 6.25 * H - 5 * A + 5;
    const tdee   = bmr * ACTIVITY_MULTIPLIERS[activityLevel];
    const kcal   = Math.round(goal === "lose_weight" ? tdee * 0.8 : goal === "gain_muscle" ? tdee * 1.1 : tdee);
    const prot   = Math.round(W * (goal === "gain_muscle" ? 2.2 : goal === "lose_weight" ? 2.0 : 1.8));
    const fatG   = Math.round(kcal * (goal === "gain_muscle" ? 0.25 : 0.30) / 9);
    const carbsG = Math.max(Math.round((kcal - prot * 4 - fatG * 9) / 4), 50);
    setCalories(String(kcal));
    setProtein(String(prot));
    setFat(String(fatG));
    setCarbs(String(carbsG));
  }

  async function handleSave() {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const W = weight ? parseFloat(weight) : null;
    const H = height ? parseInt(height)   : null;
    const A = age    ? parseInt(age)      : null;

    if (W !== null && (W < 10 || W > 500)) { Alert.alert(ru ? "Ошибка" : "Error", ru ? "Вес должен быть от 10 до 500 кг" : "Weight must be 10–500 kg"); setSaving(false); return; }
    if (H !== null && (H < 50 || H > 300)) { Alert.alert(ru ? "Ошибка" : "Error", ru ? "Рост должен быть от 50 до 300 см" : "Height must be 50–300 cm"); setSaving(false); return; }
    if (A !== null && (A < 5  || A > 120)) { Alert.alert(ru ? "Ошибка" : "Error", ru ? "Возраст должен быть от 5 до 120 лет" : "Age must be 5–120"); setSaving(false); return; }

    const { error } = await (supabase.from("profiles") as any).upsert({
      id: user.id,
      name:                name.trim() || null,
      weight_kg:           W,
      height_cm:           H,
      goal,
      gender:              gender || null,
      age:                 A,
      activity_level:      activityLevel,
      daily_calories_goal: calories ? parseInt(calories) : null,
      daily_protein_goal:  protein  ? parseInt(protein)  : null,
      daily_fat_goal:      fat      ? parseInt(fat)      : null,
      daily_carbs_goal:    carbs    ? parseInt(carbs)    : null,
    });

    if (!error && W !== null && W !== originalWeight) {
      await (supabase.from("body_logs") as any).insert({
        user_id: user.id, weight_kg: W, logged_at: new Date().toISOString(),
      });
      setOriginalWeight(W);
    }

    setSaving(false);
    if (error) { Alert.alert("Ошибка", error.message); } else { router.back(); }
  }

  const initials = name.trim() ? name.trim()[0].toUpperCase() : "?";

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{
        title: "Редактировать профиль",
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: "700" },
      }} />

      {/* ─── Avatar bottom sheet ─── */}
      <Modal visible={avatarSheet} transparent animationType="slide" onRequestClose={() => setAvatarSheet(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}
          activeOpacity={1}
          onPress={() => setAvatarSheet(false)}
        >
          <TouchableOpacity activeOpacity={1}>
            <View style={{
              backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28,
              padding: 20, paddingBottom: 40, borderTopWidth: 1, borderColor: C.border,
            }}>
              <View style={{ width: 36, height: 4, backgroundColor: C.border, borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />
              <Text style={{ color: C.text, fontSize: 17, fontWeight: "700", marginBottom: 16, textAlign: "center" }}>
                Фото профиля
              </Text>

              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderColor: C.border }}
                onPress={pickFromCamera}
              >
                <Camera size={22} color={C.text} weight="light" />
                <Text style={{ color: C.text, fontSize: 16, fontWeight: "500" }}>Сфотографироваться</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16, borderBottomWidth: avatarUrl ? 1 : 0, borderColor: C.border }}
                onPress={pickFromGallery}
              >
                <ImageSquare size={22} color={C.text} weight="light" />
                <Text style={{ color: C.text, fontSize: 16, fontWeight: "500" }}>Выбрать из галереи</Text>
              </TouchableOpacity>

              {avatarUrl && (
                <TouchableOpacity
                  style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16 }}
                  onPress={removeAvatar}
                >
                  <Trash size={22} color={C.red} weight="light" />
                  <Text style={{ color: C.red, fontSize: 16, fontWeight: "500" }}>Удалить фото</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>

          {/* ─── Avatar ─── */}
          <View style={{ alignItems: "center", marginBottom: 24, marginTop: 8 }}>
            <TouchableOpacity onPress={() => setAvatarSheet(true)} activeOpacity={0.8}>
              <View style={{
                width: 100, height: 100, borderRadius: 50,
                borderWidth: 2, borderColor: C.accent + "88",
                overflow: "hidden", backgroundColor: C.accent + "22",
                alignItems: "center", justifyContent: "center",
              }}>
                {uploadingAvatar ? (
                  <ActivityIndicator color={C.accent} size="large" />
                ) : avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={{ width: 100, height: 100 }} resizeMode="cover" />
                ) : (
                  <Text style={{ color: C.accent, fontSize: 38, fontWeight: "700" }}>{initials}</Text>
                )}
              </View>
              <View style={{
                position: "absolute", bottom: 2, right: 2,
                width: 30, height: 30, borderRadius: 16,
                backgroundColor: C.accent,
                alignItems: "center", justifyContent: "center",
                borderWidth: 2, borderColor: C.bg,
              }}>
                <Camera size={14} color={C.bg} weight="fill" />
              </View>
            </TouchableOpacity>
            <Text style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>
              Нажми, чтобы изменить фото
            </Text>
          </View>

          {/* ─── Основное ─── */}
          <View style={{
            backgroundColor: C.card, borderRadius: 20,
            borderWidth: 1, borderColor: C.border,
            padding: 16, gap: 14, marginBottom: 12,
          }}>
            <Text style={{ color: C.text, fontWeight: "700", fontSize: 15 }}>Основное</Text>

            {/* Имя */}
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textSub, fontSize: 13 }}>Имя</Text>
              <TextInput style={INPUT} placeholder="Иван" placeholderTextColor={C.muted} value={name} onChangeText={setName} />
            </View>

            {/* Пол */}
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textSub, fontSize: 13 }}>Пол</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {([ { value: "male" as const, label: "Мужской" }, { value: "female" as const, label: "Женский" } ]).map((g) => {
                  const sel = gender === g.value;
                  return (
                    <TouchableOpacity
                      key={g.value}
                      style={{
                        flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 2,
                        alignItems: "center", gap: 6,
                        borderColor: sel ? C.accent : C.border,
                        backgroundColor: sel ? C.accent + "22" : C.card2,
                      }}
                      onPress={() => setGender(g.value)}
                    >
                      {g.value === "male"
                        ? <GenderMale size={22} color={sel ? C.accent : C.muted} weight="regular" />
                        : <GenderFemale size={22} color={sel ? C.accent : C.muted} weight="regular" />
                      }
                      <Text style={{ fontSize: 12, fontWeight: "600", color: sel ? C.accent : C.muted }}>
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Возраст */}
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textSub, fontSize: 13 }}>Возраст</Text>
              <View style={{ flexDirection: "row" }}>
                <View style={{ flex: 1 }}>
                  <TextInput style={INPUT} placeholder="25" placeholderTextColor={C.muted} keyboardType="number-pad" value={age} onChangeText={setAge} />
                </View>
                <View style={{ flex: 1 }} />
              </View>
            </View>

            {/* Уровень активности */}
            <View style={{ gap: 6 }}>
              <Text style={{ color: C.textSub, fontSize: 13 }}>Уровень активности</Text>
              <View style={{ gap: 6 }}>
                {ACTIVITY_LEVELS.map((al) => (
                  <TouchableOpacity
                    key={al.value}
                    style={{
                      flexDirection: "row", alignItems: "center",
                      paddingHorizontal: 14, paddingVertical: 11,
                      borderRadius: 16, borderWidth: 2,
                      borderColor: activityLevel === al.value ? C.accent : C.border,
                      backgroundColor: activityLevel === al.value ? C.accent + "18" : C.card2,
                    }}
                    onPress={() => setActivityLevel(al.value)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "600", fontSize: 14, color: activityLevel === al.value ? C.accent : C.text }}>
                        {al.label}
                      </Text>
                      <Text style={{ color: C.muted, fontSize: 12, marginTop: 1 }}>{al.desc}</Text>
                    </View>
                    {activityLevel === al.value && <Text style={{ color: C.accent, fontSize: 16 }}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Вес и рост */}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ color: C.textSub, fontSize: 13 }}>Вес (кг)</Text>
                <TextInput style={INPUT} placeholder="75" placeholderTextColor={C.muted} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ color: C.textSub, fontSize: 13 }}>Рост (см)</Text>
                <TextInput style={INPUT} placeholder="175" placeholderTextColor={C.muted} keyboardType="number-pad" value={height} onChangeText={setHeight} />
              </View>
            </View>

            {/* КБЖУ */}
            <View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Text style={{ color: C.textSub, fontSize: 13 }}>КБЖУ (цели в день)</Text>
                <TouchableOpacity
                  onPress={calcMacros}
                  style={{ backgroundColor: C.accent + "22", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: C.accent + "55" }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Lightning size={12} color={C.accent} weight="fill" />
                    <Text style={{ color: C.accent, fontSize: 12, fontWeight: "700" }}>Рассчитать</Text>
                  </View>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 3 }}>
                  <TextInput style={[INPUT, { textAlign: "center" }]} placeholder="ккал" placeholderTextColor={C.muted} keyboardType="number-pad" value={calories} onChangeText={setCalories} />
                  <Text style={{ color: C.muted, fontSize: 10, textAlign: "center", marginTop: 3 }}>ккал</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <TextInput style={[INPUT, { textAlign: "center" }]} placeholder="Б г" placeholderTextColor={C.muted} keyboardType="number-pad" value={protein} onChangeText={setProtein} />
                  <Text style={{ color: C.muted, fontSize: 10, textAlign: "center", marginTop: 3 }}>белки г</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <TextInput style={[INPUT, { textAlign: "center" }]} placeholder="У г" placeholderTextColor={C.muted} keyboardType="number-pad" value={carbs} onChangeText={setCarbs} />
                  <Text style={{ color: C.muted, fontSize: 10, textAlign: "center", marginTop: 3 }}>углев. г</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <TextInput style={[INPUT, { textAlign: "center" }]} placeholder="Ж г" placeholderTextColor={C.muted} keyboardType="number-pad" value={fat} onChangeText={setFat} />
                  <Text style={{ color: C.muted, fontSize: 10, textAlign: "center", marginTop: 3 }}>жиры г</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ─── Цель тренировок ─── */}
          <View style={{
            backgroundColor: C.card, borderRadius: 20,
            borderWidth: 1, borderColor: C.border,
            padding: 16, gap: 10, marginBottom: 16,
          }}>
            <Text style={{ color: C.text, fontWeight: "700", fontSize: 15 }}>Цель тренировок</Text>
            {GOALS.map((g) => (
              <TouchableOpacity
                key={g.value}
                style={{
                  flexDirection: "row", alignItems: "center",
                  padding: 14, borderRadius: 16, borderWidth: 2,
                  borderColor: goal === g.value ? C.accent : C.border,
                  backgroundColor: goal === g.value ? C.accent + "18" : C.card2,
                }}
                onPress={() => setGoal(g.value)}
              >
                <View style={{
                  width: 40, height: 40, borderRadius: 12,
                  backgroundColor: goal === g.value ? C.accent + "22" : C.card2,
                  alignItems: "center", justifyContent: "center",
                  marginRight: 12,
                  borderWidth: 1, borderColor: goal === g.value ? C.accent + "44" : C.border,
                }}>
                  <GoalIcon value={g.value} color={goal === g.value ? C.accent : C.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "600", fontSize: 14, color: goal === g.value ? C.accent : C.text }}>{g.label}</Text>
                  <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{g.desc}</Text>
                </View>
                {goal === g.value && <Text style={{ color: C.accent, fontSize: 18, fontWeight: "700" }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* ─── Сохранить ─── */}
          <TouchableOpacity
            style={{ backgroundColor: C.accent, borderRadius: 20, paddingVertical: 16, alignItems: "center" }}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color={C.bg} />
              : <Text style={{ color: C.bg, fontWeight: "800", fontSize: 16 }}>Сохранить</Text>
            }
          </TouchableOpacity>
          <Text style={{ color: C.muted, fontSize: 12, textAlign: "center", marginTop: 10 }}>
            Нажми ⚡ Рассчитать чтобы заполнить КБЖУ автоматически по формуле Mifflin-St Jeor
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
