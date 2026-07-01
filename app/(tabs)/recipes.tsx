import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, Image, ActivityIndicator,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { Camera, Images, Sparkle, Clock, ForkKnife } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";
import { track } from "../../lib/track";

// ─── Types ────────────────────────────────────────────────────────────────────
interface NutritionInfo { calories: number; protein: number; fat: number; carbs: number; }
interface Recipe {
  name: string; time_minutes: number; servings: number;
  ingredients: string[]; steps: string[];
  nutrition_per_serving: NutritionInfo;
}
interface AIResult { detected_ingredients?: string[]; recipes: Recipe[]; }

async function callAIChef(body: { mode: "photo" | "text"; imageBase64?: string; ingredients?: string }): Promise<AIResult> {
  const { data, error } = await supabase.functions.invoke("ai-chef", { body });
  if (error) throw new Error(error.message);
  if (data?.error) {
    if (data.error === "Daily limit reached") throw new Error(`LIMIT:${data.limit}`);
    throw new Error(data.error);
  }
  return data as AIResult;
}

async function imageUriToBase64(uri: string): Promise<string> {
  let path = uri;
  if (!uri.startsWith("file://")) {
    const tmp = FileSystem.cacheDirectory + `chef_${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: uri, to: tmp });
    path = tmp;
  }
  return FileSystem.readAsStringAsync(path, { encoding: FileSystem.EncodingType.Base64 });
}

// ─── Macro badge ──────────────────────────────────────────────────────────────
function MacroBadge({ label, value, unit, color, S }: { label: string; value: number; unit: string; color: string; S: any }) {
  return (
    <View style={{ flex: 1, alignItems: "center", backgroundColor: color + "15", borderRadius: 12, paddingVertical: 8, borderWidth: 1, borderColor: color + "30" }}>
      <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 17, color, fontVariant: ["tabular-nums"] }}>{value}</Text>
      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 9, letterSpacing: 0.5, color: color + "CC", marginTop: 1 }}>{unit}</Text>
      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 9, letterSpacing: 0.5, color: S.muted, marginTop: 1 }}>{label}</Text>
    </View>
  );
}

// ─── Recipe card ──────────────────────────────────────────────────────────────
function RecipeCard({ recipe, S, lang }: { recipe: Recipe; S: any; lang: "ru" | "en" }) {
  const ru = lang === "ru";
  const [open, setOpen] = useState(false);
  const n = recipe.nutrition_per_serving;

  return (
    <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, marginBottom: 12, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 26, elevation: 4 }}>
      <TouchableOpacity onPress={() => setOpen(v => !v)} activeOpacity={0.85}
        style={{ padding: 18, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 18, color: S.text, letterSpacing: -0.2 }}>{recipe.name}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}>
            <Clock size={11} color={S.muted} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
              {recipe.time_minutes} {ru ? "мин" : "min"}
            </Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>·</Text>
            <ForkKnife size={11} color={S.muted} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
              {recipe.servings} {ru ? "порц." : "serv."}
            </Text>
          </View>
        </View>
        <Text style={{ color: S.muted, fontSize: 16 }}>{open ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      <View style={{ flexDirection: "row", gap: 6, paddingHorizontal: 18, paddingBottom: 16 }}>
        <MacroBadge label={ru ? "ккал" : "kcal"} value={n.calories} unit={ru ? "ккал" : "kcal"} color={S.orange}  S={S} />
        <MacroBadge label={ru ? "белки" : "prot"} value={n.protein}  unit="g"                    color={S.protein} S={S} />
        <MacroBadge label={ru ? "жиры" : "fat"}   value={n.fat}      unit="g"                    color={S.fat as string}     S={S} />
        <MacroBadge label={ru ? "углев." : "carb"} value={n.carbs}   unit="g"                    color={S.carbs as string}   S={S} />
      </View>

      {open && (
        <View style={{ borderTopWidth: 1, borderColor: S.border, padding: 18, gap: 16 }}>
          <View>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 13, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
              {ru ? "Ингредиенты" : "Ingredients"}
            </Text>
            {recipe.ingredients.map((ing, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
                <Text style={{ color: S.accent, fontSize: 10, marginTop: 5 }}>●</Text>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.textSub, flex: 1, lineHeight: 20 }}>{ing}</Text>
              </View>
            ))}
          </View>
          <View>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 13, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
              {ru ? "Приготовление" : "Instructions"}
            </Text>
            {recipe.steps.map((step, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(199,168,108,0.15)", borderWidth: 1, borderColor: "rgba(199,168,108,0.3)", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 10, color: S.accent }}>{i + 1}</Text>
                </View>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.textSub, flex: 1, lineHeight: 21 }}>{step}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function RecipesScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [mode,        setMode]        = useState<"photo" | "text">("photo");
  const [imageUri,    setImageUri]    = useState<string | null>(null);
  const [ingredients, setIngredients] = useState("");
  const [loading,     setLoading]     = useState(false);
  const [result,      setResult]      = useState<AIResult | null>(null);

  async function pickImage(source: "camera" | "gallery") {
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { Alert.alert(ru ? "Нет доступа к камере" : "No camera access"); return; }
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7, allowsEditing: false });
      if (!r.canceled) { setImageUri(r.assets[0].uri); setResult(null); }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert(ru ? "Нет доступа к галерее" : "No gallery access"); return; }
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
      if (!r.canceled) { setImageUri(r.assets[0].uri); setResult(null); }
    }
  }

  async function handleAnalyze() {
    setLoading(true);
    try {
      let res: AIResult;
      if (mode === "photo") {
        if (!imageUri) return;
        const b64 = await imageUriToBase64(imageUri);
        res = await callAIChef({ mode: "photo", imageBase64: b64 });
      } else {
        if (!ingredients.trim()) return;
        res = await callAIChef({ mode: "text", ingredients: ingredients.trim() });
      }
      setResult(res);
      track("ai_chef_used", { mode });
    } catch (e: any) {
      const msg: string = e?.message ?? String(e);
      if (msg.startsWith("LIMIT:")) {
        Alert.alert(ru ? "Лимит исчерпан" : "Daily limit reached",
          ru ? `Сегодня доступно ${msg.slice(6)} запросов. Приходи завтра!` : `You've used ${msg.slice(6)} requests today. Come back tomorrow!`);
      } else {
        Alert.alert(ru ? "Ошибка" : "Error", msg);
      }
    } finally { setLoading(false); }
  }

  const canAnalyze = mode === "photo" ? !!imageUri : !!ingredients.trim();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: S.bg }}
      contentContainerStyle={{ paddingTop: 58, paddingBottom: 48, paddingHorizontal: 22 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >

      {/* ── Header ── */}
      <View style={{ marginBottom: 22 }}>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
          AI Chef
        </Text>
        <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 28, lineHeight: 31, color: S.text, letterSpacing: -0.3, marginTop: 9 }}>
          {ru ? "Рецепты из\nтвоих продуктов" : "Recipes from\nyour ingredients"}
        </Text>
      </View>

      {/* ── Mode switcher ── */}
      <View style={{ flexDirection: "row", backgroundColor: S.card2, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: S.border, marginBottom: 20 }}>
        {([["photo", ru ? "Фото" : "Photo"], ["text", ru ? "Продукты" : "Ingredients"]] as ["photo" | "text", string][]).map(([m, label]) => (
          <TouchableOpacity key={m} onPress={() => { setMode(m); setResult(null); }}
            style={{ flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: "center", backgroundColor: mode === m ? "#C7A86C" : "transparent" }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: mode === m ? "#0D3A35" : S.muted }}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Photo mode ── */}
      {mode === "photo" && (
        <View style={{ gap: 12 }}>
          <TouchableOpacity onPress={() => pickImage("camera")} activeOpacity={0.85}
            style={{ height: 200, borderRadius: 20, borderWidth: imageUri ? 1 : 2, borderColor: imageUri ? S.border : "rgba(199,168,108,0.2)", borderStyle: imageUri ? "solid" : "dashed", overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: S.card }}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
            ) : (
              <View style={{ alignItems: "center", gap: 12 }}>
                <Camera size={44} color="rgba(199,168,108,0.5)" weight="thin" />
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.muted, textAlign: "center", lineHeight: 19 }}>
                  {ru ? "Сфотографируй холодильник\nили выбери из галереи" : "Photo your fridge\nor pick from gallery"}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity onPress={() => pickImage("camera")}
              style={{ flex: 1, backgroundColor: S.card, borderRadius: 13, borderWidth: 1, borderColor: S.border, paddingVertical: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}>
              <Camera size={17} color={S.accent} weight="light" />
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.text }}>{ru ? "Камера" : "Camera"}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => pickImage("gallery")}
              style={{ flex: 1, backgroundColor: S.card, borderRadius: 13, borderWidth: 1, borderColor: S.border, paddingVertical: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}>
              <Images size={17} color={S.accent} weight="light" />
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.text }}>{ru ? "Галерея" : "Gallery"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Text mode ── */}
      {mode === "text" && (
        <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, gap: 12 }}>
          <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
            {ru ? "Какие продукты есть?" : "What ingredients do you have?"}
          </Text>
          <TextInput
            style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 13, padding: 14, fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.text, minHeight: 110, textAlignVertical: "top" }}
            multiline
            placeholder={ru ? "Куриная грудка, рис, помидоры,\nброкколи, чеснок, оливковое масло..." : "Chicken breast, rice, tomatoes,\nbroccoli, garlic, olive oil..."}
            placeholderTextColor={S.muted}
            value={ingredients}
            onChangeText={setIngredients}
          />
        </View>
      )}

      {/* ── Analyze button ── */}
      <TouchableOpacity onPress={handleAnalyze} disabled={!canAnalyze || loading}
        style={{ marginTop: 14, height: 50, borderRadius: 14, backgroundColor: canAnalyze && !loading ? S.accent : "rgba(199,168,108,0.15)", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, borderWidth: canAnalyze ? 0 : 1, borderColor: "rgba(199,168,108,0.2)", shadowColor: S.accent, shadowOffset: { width: 0, height: 8 }, shadowOpacity: canAnalyze ? 0.22 : 0, shadowRadius: 20, elevation: canAnalyze ? 4 : 0 }}>
        {loading ? (
          <ActivityIndicator color="#0D3A35" />
        ) : (
          <>
            <Sparkle size={17} color={canAnalyze ? "#0D3A35" : "rgba(199,168,108,0.5)"} weight="fill" />
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: canAnalyze ? "#0D3A35" : "rgba(199,168,108,0.5)" }}>
              {mode === "photo" ? (ru ? "Составить меню" : "Create Menu") : (ru ? "Найти рецепты" : "Find Recipes")}
            </Text>
          </>
        )}
      </TouchableOpacity>

      {/* ── Results ── */}
      {result && !loading && (
        <View style={{ marginTop: 28 }}>
          {result.detected_ingredients && result.detected_ingredients.length > 0 && (
            <View style={{ marginBottom: 18 }}>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
                {ru ? `Обнаружено · ${result.detected_ingredients.length}` : `Detected · ${result.detected_ingredients.length}`}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
                {result.detected_ingredients.map((ing, i) => (
                  <View key={i} style={{ backgroundColor: "rgba(199,168,108,0.1)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: "rgba(199,168,108,0.2)" }}>
                    <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.accent }}>{ing}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 14 }}>
            {ru ? `Рецепты · ${result.recipes.length}` : `Recipes · ${result.recipes.length}`}
          </Text>
          {result.recipes.map((recipe, i) => (
            <RecipeCard key={i} recipe={recipe} S={S} lang={lang} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
