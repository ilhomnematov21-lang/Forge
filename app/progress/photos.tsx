import { useState, useCallback } from "react";
import {
  View, Text, TouchableOpacity, Image,
  ActivityIndicator, FlatList, Modal, Dimensions,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { Stack, useFocusEffect } from "expo-router";
import { Camera, ImageSquare } from "phosphor-react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";

const { width: SW } = Dimensions.get("window");
const PHOTO_SIZE   = (SW - 32 - 8) / 2;

interface Photo {
  id:           string;
  storage_path: string;
  taken_at:     string;
  url:          string;
}

function fmt(iso: string, lang: "ru" | "en") {
  return new Date(iso).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export default function PhotosScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [photos,     setPhotos]     = useState<Photo[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [uploading,  setUploading]  = useState(false);
  const [preview,    setPreview]    = useState<Photo | null>(null);
  const [comparing,  setComparing]  = useState(false);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("progress_photos")
        .select("id,storage_path,taken_at")
        .eq("user_id", user.id)
        .order("taken_at", { ascending: false });

      if (error) throw error;
      if (!data?.length) { setPhotos([]); setLoading(false); return; }

      const paths = data.map((p) => p.storage_path);
      const { data: signed } = await supabase.storage
        .from("progress-photos")
        .createSignedUrls(paths, 3600);

      const urlMap: Record<string, string> = {};
      (signed ?? []).forEach((s) => { if (s.signedUrl && s.path) urlMap[s.path] = s.signedUrl; });

      setPhotos(
        data.map((p) => ({
          id:           p.id,
          storage_path: p.storage_path,
          taken_at:     p.taken_at,
          url:          urlMap[p.storage_path] ?? "",
        }))
      );
    } catch (e: any) {
      Alert.alert(ru ? "Ошибка" : "Error", e.message);
    } finally {
      setLoading(false);
    }
  }, [ru]);

  useFocusEffect(useCallback(() => { loadPhotos(); }, [loadPhotos]));

  async function pickAndUpload(source: "camera" | "gallery") {
    let result;
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { Alert.alert(ru ? "Нет доступа к камере" : "Camera permission denied"); return; }
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.75 });
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert(ru ? "Нет доступа к галерее" : "Gallery permission denied"); return; }
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75 });
    }
    if (result.canceled) return;

    const asset = result.assets[0];
    const MAX_BYTES = 10 * 1024 * 1024;
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      Alert.alert(ru ? "Файл слишком большой" : "File too large", ru ? "Максимум 10 МБ" : "Max 10 MB");
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let uri = asset.uri;
      // Android content:// → copy to cache
      if (!uri.startsWith("file://")) {
        const tmp = `${FileSystem.cacheDirectory}prog_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: uri, to: tmp });
        uri = tmp;
      }

      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const byteChars = atob(base64);
      const bytes = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);

      const ext = asset.mimeType === "image/png" ? "png" : "jpg";
      const contentType = asset.mimeType ?? "image/jpeg";
      const storagePath = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("progress-photos")
        .upload(storagePath, bytes, { contentType });
      if (uploadErr) throw uploadErr;

      const { error: dbErr } = await supabase
        .from("progress_photos")
        .insert({ user_id: user.id, storage_path: storagePath, taken_at: new Date().toISOString(), note: null });
      if (dbErr) throw dbErr;

      await loadPhotos();
    } catch (e: any) {
      Alert.alert(ru ? "Ошибка загрузки" : "Upload error", e.message);
    } finally {
      setUploading(false);
    }
  }

  async function deletePhoto(photo: Photo) {
    Alert.alert(
      ru ? "Удалить фото?" : "Delete photo?",
      ru ? "Это действие нельзя отменить" : "This cannot be undone",
      [
        { text: ru ? "Отмена" : "Cancel", style: "cancel" },
        {
          text: ru ? "Удалить" : "Delete",
          style: "destructive",
          onPress: async () => {
            await supabase.storage.from("progress-photos").remove([photo.storage_path]);
            await supabase.from("progress_photos").delete().eq("id", photo.id);
            setPreview(null);
            loadPhotos();
          },
        },
      ],
    );
  }

  const first  = photos.length > 0 ? photos[photos.length - 1] : null;
  const latest = photos.length > 0 ? photos[0] : null;
  const canCompare = photos.length >= 2;

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{
        title:            ru ? "Прогресс-фото" : "Progress Photos",
        headerShown:      true,
        headerStyle:      { backgroundColor: S.bg },
        headerTintColor:  S.text,
        headerTitleStyle: { fontWeight: "800" },
        headerRight: canCompare
          ? () => (
              <TouchableOpacity onPress={() => setComparing(true)} style={{ marginRight: 16 }}>
                <Text style={{ color: S.accent, fontWeight: "700", fontSize: 13 }}>
                  {ru ? "Сравнить" : "Compare"}
                </Text>
              </TouchableOpacity>
            )
          : undefined,
      }} />

      {/* Add buttons */}
      <View style={{ flexDirection: "row", gap: 8, padding: 16 }}>
        {([
          { label: ru ? "Камера" : "Camera",   Icon: Camera,      src: "camera"  as const },
          { label: ru ? "Галерея" : "Gallery", Icon: ImageSquare, src: "gallery" as const },
        ] as const).map(btn => (
          <TouchableOpacity
            key={btn.src}
            onPress={() => pickAndUpload(btn.src)}
            disabled={uploading}
            style={{
              flex: 1, backgroundColor: S.card, borderRadius: 16,
              borderWidth: 1, borderColor: S.border,
              paddingVertical: 13, alignItems: "center",
              flexDirection: "row", justifyContent: "center", gap: 6,
            }}
          >
            {uploading
              ? <ActivityIndicator size="small" color={S.muted} />
              : <>
                  <btn.Icon size={15} color={S.text} weight="light" />
                  <Text style={{ color: S.text, fontWeight: "600", fontSize: 14 }}>{btn.label}</Text>
                </>
            }
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={S.accent} />
      ) : photos.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 60, gap: 12 }}>
          <Camera size={56} color={S.muted} weight="light" />
          <Text style={{ color: S.text, fontSize: 18, fontWeight: "700" }}>
            {ru ? "Пока нет фото" : "No photos yet"}
          </Text>
          <Text style={{ color: S.muted, fontSize: 14, textAlign: "center" }}>
            {ru ? "Делай фото раз в неделю\nи следи за прогрессом" : "Take a photo once a week\nand track your progress"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={photos}
          keyExtractor={p => p.id}
          numColumns={2}
          contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 8 }}
          columnWrapperStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => setPreview(item)} activeOpacity={0.85}>
              <Image
                source={{ uri: item.url }}
                style={{ width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: 16, backgroundColor: S.card2 }}
                resizeMode="cover"
              />
              <Text style={{ color: S.muted, fontSize: 11, marginTop: 4, textAlign: "center" }}>
                {fmt(item.taken_at, lang)}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Preview modal */}
      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", alignItems: "center", justifyContent: "center" }}>
          {preview && (
            <>
              <Image
                source={{ uri: preview.url }}
                style={{ width: SW - 32, height: SW - 32, borderRadius: 20 }}
                resizeMode="contain"
              />
              <Text style={{ color: "#fff", marginTop: 12, fontSize: 14 }}>
                {fmt(preview.taken_at, lang)}
              </Text>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
                <TouchableOpacity
                  onPress={() => deletePhoto(preview)}
                  style={{ backgroundColor: "#c0392b22", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 12, borderWidth: 1, borderColor: "#c0392b55" }}
                >
                  <Text style={{ color: "#e74c3c", fontWeight: "600" }}>{ru ? "Удалить" : "Delete"}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPreview(null)}
                  style={{ backgroundColor: S.card2, borderRadius: 16, paddingHorizontal: 24, paddingVertical: 12, borderWidth: 1, borderColor: S.border }}
                >
                  <Text style={{ color: S.text, fontWeight: "600" }}>{ru ? "Закрыть" : "Close"}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </Modal>

      {/* Compare modal */}
      <Modal visible={comparing} transparent animationType="slide" onRequestClose={() => setComparing(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)" }}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16 }}>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800", flex: 1 }}>
              {ru ? "Сравнение" : "Comparison"}
            </Text>
            <TouchableOpacity onPress={() => setComparing(false)}>
              <Text style={{ color: "#aaa", fontSize: 16 }}>{ru ? "Закрыть" : "Close"}</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 12 }}>
            {[first, latest].map((p, i) => (
              <View key={i} style={{ flex: 1, gap: 6 }}>
                <Text style={{ color: "#aaa", fontSize: 11, textAlign: "center", fontWeight: "700" }}>
                  {i === 0
                    ? (ru ? "ПЕРВОЕ" : "FIRST")
                    : (ru ? "ПОСЛЕДНЕЕ" : "LATEST")}
                </Text>
                {p && (
                  <>
                    <Image
                      source={{ uri: p.url }}
                      style={{ width: "100%", aspectRatio: 1, borderRadius: 16 }}
                      resizeMode="cover"
                    />
                    <Text style={{ color: "#aaa", fontSize: 11, textAlign: "center" }}>
                      {fmt(p.taken_at, lang)}
                    </Text>
                  </>
                )}
              </View>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}
