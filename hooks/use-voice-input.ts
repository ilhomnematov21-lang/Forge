import { useCallback, useState } from "react";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { Alert } from "../components/ForgeAlert";

export function useVoiceInput(lang: "ru" | "en", onFinalResult: (text: string) => void) {
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => setListening(false));

  useSpeechRecognitionEvent("result", (e) => {
    if (!e.isFinal) return;
    const transcript = e.results[0]?.transcript?.trim();
    if (transcript) onFinalResult(transcript);
  });

  useSpeechRecognitionEvent("error", (e) => {
    setListening(false);
    if (e.error === "no-speech" || e.error === "aborted") return;
    Alert.alert(
      lang === "ru" ? "Ошибка распознавания" : "Recognition error",
      lang === "ru" ? "Не удалось распознать речь" : "Couldn't recognize speech",
    );
  });

  const start = useCallback(async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        lang === "ru" ? "Нет доступа к микрофону" : "No microphone access",
        lang === "ru"
          ? "Разреши доступ к микрофону и распознаванию речи в настройках телефона"
          : "Grant microphone and speech recognition access in phone settings",
      );
      return;
    }
    ExpoSpeechRecognitionModule.start({
      lang: lang === "ru" ? "ru-RU" : "en-US",
      interimResults: false,
      continuous: false,
    });
  }, [lang]);

  const stop = useCallback(() => {
    ExpoSpeechRecognitionModule.stop();
  }, []);

  const toggle = useCallback(() => {
    if (listening) stop(); else start();
  }, [listening, start, stop]);

  return { listening, toggle };
}
