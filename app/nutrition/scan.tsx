import { useState, useCallback, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { router, useLocalSearchParams, Stack, useFocusEffect } from "expo-router";
import { Camera } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { mealLabel } from "../../lib/meal-label";
import { logger } from "../../lib/logger";

const BARCODE_TYPES: any[] = ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"];

export default function ScanScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const { meal_type } = useLocalSearchParams<{ meal_type: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const { width, height } = useWindowDimensions();

  // Небольшая задержка перед монтированием CameraView —
  // даёт layout time to settle, иначе Android показывает чёрный экран
  useEffect(() => {
    if (!permission?.granted) return;
    setCameraReady(false);
    const t = setTimeout(() => setCameraReady(true), 200);
    return () => { clearTimeout(t); setCameraReady(false); };
  }, [permission?.granted]);

  useFocusEffect(useCallback(() => {
    setScanned(false);
    if (permission?.granted) {
      setCameraReady(false);
      const t = setTimeout(() => setCameraReady(true), 200);
      return () => { clearTimeout(t); setCameraReady(false); };
    }
  }, [permission?.granted]));

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: S.bg }} />;
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: S.bg, alignItems: "center", justifyContent: "center", padding: 32 }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Camera size={56} color={S.accent} weight="light" style={{ marginBottom: 16 }} />
        <Text style={{ color: S.text, fontSize: 20, fontWeight: "800", textAlign: "center", marginBottom: 8 }}>
          {ru ? "Нужен доступ к камере" : "Camera access required"}
        </Text>
        <Text style={{ color: S.textSub, fontSize: 14, textAlign: "center", marginBottom: 32 }}>
          {ru ? "Чтобы сканировать штрих-коды продуктов" : "To scan product barcodes"}
        </Text>
        <TouchableOpacity
          style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingHorizontal: 32, paddingVertical: 14 }}
          onPress={requestPermission}
        >
          <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 15 }}>{ru ? "Разрешить доступ" : "Allow access"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 16 }} onPress={() => router.back()}>
          <Text style={{ color: S.muted, fontSize: 14 }}>{ru ? "Отмена" : "Cancel"}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function handleBarcodeScanned(result: BarcodeScanningResult) {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);

    try {
      const res  = await fetch(`https://world.openfoodfacts.org/api/v0/product/${result.data}.json`);
      const json = await res.json();

      if (json.status === 0 || !json.product) {
        Alert.alert(
          ru ? "Продукт не найден" : "Product not found",
          ru ? "Этого продукта нет в базе." : "This product isn't in the database.",
          [
            { text: ru ? "Сканировать снова" : "Scan again", onPress: () => { setScanned(false); setLoading(false); } },
            {
              text: ru ? "Ввести вручную" : "Enter manually",
              onPress: () => router.replace({
                pathname: "/nutrition/add-food",
                params: {
                  meal_type,
                  product: JSON.stringify({ name: "", calories_100g: 0, protein_100g: 0, fat_100g: 0, carbs_100g: 0 }),
                },
              }),
            },
            { text: ru ? "Назад" : "Back", onPress: () => router.back() },
          ]
        );
        return;
      }

      const p = json.product;
      const product = {
        name:          (ru ? p.product_name_ru : p.product_name_en) || p.product_name || (ru ? "Неизвестный продукт" : "Unknown product"),
        calories_100g: Math.round(p.nutriments?.["energy-kcal_100g"] ?? p.nutriments?.["energy-kcal"] ?? 0),
        protein_100g:  Math.round((p.nutriments?.proteins_100g     ?? 0) * 10) / 10,
        fat_100g:      Math.round((p.nutriments?.fat_100g           ?? 0) * 10) / 10,
        carbs_100g:    Math.round((p.nutriments?.carbohydrates_100g ?? 0) * 10) / 10,
      };

      router.replace({
        pathname: "/nutrition/add-food",
        params: { meal_type, product: JSON.stringify(product) },
      });
    } catch (err) {
      logger.warn("scan", "barcode lookup failed", { error: String(err) });
      Alert.alert(
        ru ? "Ошибка сети" : "Network error",
        ru ? "Не удалось получить данные. Проверь интернет." : "Could not fetch data. Check your connection.",
        [
          { text: ru ? "Повторить" : "Retry", onPress: () => { setScanned(false); setLoading(false); } },
          { text: ru ? "Назад" : "Back", onPress: () => router.back() },
        ]
      );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Stack.Screen options={{ headerShown: false }} />

      {cameraReady && !mountError && (
        <CameraView
          style={{ position: "absolute", top: 0, left: 0, width, height }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          onMountError={(e) => setMountError(e.message)}
        />
      )}
      {(!cameraReady || mountError) && (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", gap: 12 }]}>
          {mountError
            ? <Text style={{ color: "#f43f5e", fontSize: 13, textAlign: "center", paddingHorizontal: 24 }}>Ошибка камеры: {mountError}</Text>
            : <Text style={{ color: "#fff", fontSize: 14 }}>Открываем камеру...</Text>
          }
        </View>
      )}

      {/* Dim overlay */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, flexDirection: "row" }}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
          <View style={{ width: 256 }} />
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
        </View>
        <View style={{ height: 256, flexDirection: "row" }}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
          <View style={{ width: 256 }} />
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
        </View>
        <View style={{ flex: 1, flexDirection: "row" }}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
          <View style={{ width: 256 }} />
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
        </View>
      </View>

      {/* Corner frame */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 256, height: 256 }}>
            <View style={{ position: "absolute", top: 0,    left: 0,  width: 32, height: 32, borderTopWidth: 3,    borderLeftWidth: 3,  borderColor: "#fff", borderRadius: 4 }} />
            <View style={{ position: "absolute", top: 0,    right: 0, width: 32, height: 32, borderTopWidth: 3,    borderRightWidth: 3, borderColor: "#fff", borderRadius: 4 }} />
            <View style={{ position: "absolute", bottom: 0, left: 0,  width: 32, height: 32, borderBottomWidth: 3, borderLeftWidth: 3,  borderColor: "#fff", borderRadius: 4 }} />
            <View style={{ position: "absolute", bottom: 0, right: 0, width: 32, height: 32, borderBottomWidth: 3, borderRightWidth: 3, borderColor: "#fff", borderRadius: 4 }} />
          </View>
        </View>
      </View>

      {/* Bottom bar */}
      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, paddingBottom: 48, paddingTop: 24, alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)" }}>
        <Text style={{ color: "#fff", fontSize: 16, textAlign: "center", marginBottom: 16 }}>
          {loading
            ? (ru ? "⏳  Ищем продукт..." : "⏳  Looking up product...")
            : (ru ? "Наведи на штрих-код" : "Point at a barcode")}
        </Text>
        <TouchableOpacity
          style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", borderRadius: 20, paddingHorizontal: 24, paddingVertical: 10 }}
          onPress={() => router.back()}
        >
          <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 14 }}>{ru ? "Отмена" : "Cancel"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
