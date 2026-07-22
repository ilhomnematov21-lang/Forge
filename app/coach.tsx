import { useState, useRef, useCallback, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { Alert } from "../components/ForgeAlert";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Robot, ChatCircle, CaretLeft, CaretDown, Microphone, Check } from "phosphor-react-native";
import * as Clipboard from "expo-clipboard";
import { useSettings } from "../lib/settings-context";
import { supabase, supabaseUrl, supabaseAnonKey } from "../lib/supabase";
import { logger } from "../lib/logger";
import CoachMarkdown from "../components/CoachMarkdown";
import { useAiRemaining } from "../hooks/use-ai-remaining";
import { useVoiceInput } from "../hooks/use-voice-input";

const DAILY_LIMIT = 20;

interface Message {
  id:      string;
  role:    "user" | "assistant";
  content: string;
}

const QUICK_RU = [
  "Чем заменить жим лёжа при травме плеча?",
  "Сколько белка мне нужно в день?",
  "Составь план тренировок на неделю",
  "Как правильно делать становую тягу?",
];

const QUICK_EN = [
  "How to replace bench press with shoulder injury?",
  "How much protein do I need per day?",
  "Make me a weekly workout plan",
  "How to properly do a deadlift?",
];

async function streamAICoachOnce(
  messages: { role: "user" | "assistant"; content: string }[],
  onDelta: (delta: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error("Not authenticated");

  const res = await fetch(`${supabaseUrl}/functions/v1/ai-coach`, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${token}`,
      "apikey":        supabaseAnonKey,
    },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}) as any);
    if (data?.error === "Daily limit reached") throw new Error(`LIMIT:${data.limit}`);
    throw new Error(data?.error ?? "AI service error");
  }

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith("data:")) continue;
      let parsed: any;
      try {
        parsed = JSON.parse(line.slice(5).trim());
      } catch {
        continue; // неполный фрагмент — игнорируем
      }
      // error приходит уже ВНУТРИ стрима (соединение к клиенту уже открыто,
      // сменить HTTP-статус на этом этапе нельзя) — бросаем явно, а не молча.
      if (parsed.error) throw new Error(parsed.error);
      if (parsed.delta) onDelta(parsed.delta);
    }
  }
}

async function streamAICoach(
  messages: { role: "user" | "assistant"; content: string }[],
  onDelta: (delta: string) => void,
  signal: AbortSignal,
): Promise<void> {
  // Обрыв соединения (HTTP/2 "stream was reset", сетевой сбой на мобильной
  // сети) — если ни одного токена ещё не пришло, безопасно повторить запрос
  // с нуля. Если обрыв случился после того как часть ответа уже показана
  // пользователю, повторять нельзя (получится дублирующийся текст) — просто
  // отдаём ошибку наверх, как раньше.
  let receivedAny = false;
  const trackedOnDelta = (delta: string) => { receivedAny = true; onDelta(delta); };
  try {
    await streamAICoachOnce(messages, trackedOnDelta, signal);
  } catch (e: any) {
    if (signal.aborted || e?.name === "AbortError" || receivedAny) throw e;
    await streamAICoachOnce(messages, trackedOnDelta, signal);
  }
}

export default function CoachScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const { remaining, refresh: refreshRemaining } = useAiRemaining("ai-coach", DAILY_LIMIT);
  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      // Не отменяем запрос при уходе с экрана — пусть AI дописывает ответ
      // в фоне, edge-функция сохранит его в coach_messages (см. flush()
      // в ai-coach/index.ts), и он подгрузится при следующем открытии чата.
      mountedRef.current = false;
    };
  }, []);

  const { listening, toggle: toggleVoice } = useVoiceInput(lang, (text) => {
    setInput(prev => (prev.trim() ? `${prev.trim()} ${text}` : text));
  });

  const copyMessage = useCallback(async (m: Message) => {
    await Clipboard.setStringAsync(m.content);
    setCopiedId(m.id);
    setTimeout(() => setCopiedId(id => (id === m.id ? null : id)), 1500);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("coach_messages")
        .select("id, role, content")
        .eq("user_id", user.id)
        .order("created_at");
      if (data?.length) {
        setMessages(data.map((r) => ({ id: r.id, role: r.role, content: r.content })));
      }
    })();
  }, []);

  const clearChat = useCallback(async () => {
    setMessages([]);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await supabase.from("coach_messages").delete().eq("user_id", user.id);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput("");

    const userMsg: Message = { id: `u${Date.now()}`, role: "user", content: trimmed };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from("coach_messages")
          .insert({ user_id: user.id, role: "user", content: trimmed })
          .then(() => {});
      }
    });

    const assistantId = `a${Date.now()}`;
    setMessages(prev => [...prev, { id: assistantId, role: "assistant", content: "" }]);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const history = nextMsgs.map(m => ({ role: m.role, content: m.content }));
      await streamAICoach(history, (delta) => {
        setMessages(prev => prev.map(m =>
          m.id === assistantId ? { ...m, content: m.content + delta } : m,
        ));
      }, controller.signal);
      refreshRemaining();
    } catch (e: any) {
      // Экран закрыт (навигация назад отменяет запрос) — ничего не показываем
      if (!mountedRef.current || e?.name === "AbortError") return;

      setMessages(prev => prev.filter(m => m.id !== assistantId));
      const msg: string = e?.message ?? String(e);
      if (!msg.startsWith("LIMIT:")) logger.warn("coach", "streamAICoach failed", { error: msg });
      if (msg.startsWith("LIMIT:")) {
        Alert.alert(
          ru ? "Лимит исчерпан" : "Daily limit reached",
          ru
            ? `Сегодня доступно ${msg.slice(6)} запросов. Приходи завтра!`
            : `You've used ${msg.slice(6)} requests today. Come back tomorrow!`,
        );
      } else {
        Alert.alert(ru ? "Ошибка" : "Error", msg);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [messages, loading, ru, refreshRemaining]);

  const quickPrompts = ru ? QUICK_RU : QUICK_EN;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: S.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Custom header (inside the KAV, so its height is naturally accounted
          for by KAV's keyboard-avoidance — expo-router's native Stack header
          sits outside the KAV's tree and can't be measured that way) */}
      <View style={{
        paddingTop: insets.top,
        backgroundColor: S.bg,
        borderBottomWidth: 1,
        borderColor: S.border,
      }}>
        <View style={{ height: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 4 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}
          >
            <CaretLeft size={22} color={S.text} weight="bold" />
          </TouchableOpacity>
          <View style={{
            flex: 1, flexDirection: "row", alignItems: "center",
            justifyContent: "center", gap: 6, marginRight: 48,
          }}>
            <Robot size={18} color={S.accent} weight="light" />
            <Text style={{ color: S.text, fontWeight: "800", fontSize: 17 }}>
              {ru ? "AI Тренер" : "AI Coach"}
            </Text>
          </View>
          {messages.length > 0 ? (
            <TouchableOpacity
              onPress={clearChat}
              style={{ paddingHorizontal: 14, height: 48, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: S.muted, fontSize: 13 }}>{ru ? "Очистить" : "Clear"}</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 48 }} />
          )}
        </View>
      </View>

      <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 4, flexGrow: 1 }}
        onContentSizeChange={() => {
          if (messages.length > 0 && !showScrollBtn) listRef.current?.scrollToEnd({ animated: true });
        }}
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
          const distanceFromBottom = contentSize.height - contentOffset.y - layoutMeasurement.height;
          setShowScrollBtn(distanceFromBottom > 120);
        }}
        scrollEventThrottle={100}
        ListEmptyComponent={
          <View style={{ flex: 1 }}>
            {/* Hero */}
            <View style={{ alignItems: "center", paddingTop: 32, paddingBottom: 28 }}>
              <View style={{
                width: 80, height: 80, borderRadius: 40,
                backgroundColor: S.accent + "22",
                alignItems: "center", justifyContent: "center",
                marginBottom: 14,
              }}>
                <Robot size={42} color={S.accent} weight="light" />
              </View>
              <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", textAlign: "center" }}>
                {ru ? "Привет! Я твой AI тренер" : "Hi! I'm your AI Coach"}
              </Text>
              <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
                {ru
                  ? "Спроси про технику упражнений,\nпитание или программу тренировок"
                  : "Ask about exercise technique,\nnutrition, or training programs"}
              </Text>
            </View>

            {/* Quick prompts */}
            <Text style={{
              color: S.muted, fontSize: 11, fontWeight: "700",
              letterSpacing: 1, textTransform: "uppercase", marginBottom: 10,
            }}>
              {ru ? "Частые вопросы" : "Quick prompts"}
            </Text>
            {quickPrompts.map((prompt, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => sendMessage(prompt)}
                activeOpacity={0.7}
                style={{
                  backgroundColor: S.card,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: S.border,
                  padding: 14,
                  marginBottom: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <ChatCircle size={18} color={S.muted} weight="light" />
                <Text style={{ color: S.textSub, fontSize: 14, flex: 1 }}>{prompt}</Text>
                <Text style={{ color: S.muted, fontSize: 16 }}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        renderItem={({ item: m }) => (
          <View style={{
            flexDirection: "row",
            justifyContent: m.role === "user" ? "flex-end" : "flex-start",
            marginBottom: 10,
            alignItems: "flex-end",
          }}>
            {m.role === "assistant" && (
              <View style={{
                width: 32, height: 32, borderRadius: 16,
                backgroundColor: S.accent + "22",
                alignItems: "center", justifyContent: "center",
                marginRight: 8, flexShrink: 0,
              }}>
                <Robot size={18} color={S.accent} weight="light" />
              </View>
            )}
            <View style={{ maxWidth: "75%" }}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={!m.content}
                onLongPress={() => copyMessage(m)}
                style={{
                  backgroundColor: m.role === "user" ? "#C7A86C" : S.card,
                  borderRadius: 18,
                  borderBottomRightRadius: m.role === "user" ? 4 : 18,
                  borderBottomLeftRadius:  m.role === "user" ? 18 : 4,
                  padding: 12,
                  borderWidth: m.role === "assistant" ? 1 : 0,
                  borderColor: S.border,
                }}
              >
                {m.role === "assistant" && m.content === "" && loading ? (
                  <ActivityIndicator size="small" color={S.muted} />
                ) : (
                  <CoachMarkdown text={m.content} color={m.role === "user" ? "#0D3A35" : S.text} />
                )}
              </TouchableOpacity>
              {copiedId === m.id && (
                <View style={{
                  flexDirection: "row", alignItems: "center", gap: 4,
                  marginTop: 4, alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                }}>
                  <Check size={11} color={S.muted} weight="bold" />
                  <Text style={{ color: S.muted, fontSize: 11 }}>{ru ? "Скопировано" : "Copied"}</Text>
                </View>
              )}
            </View>
          </View>
        )}
      />
      {showScrollBtn && (
        <TouchableOpacity
          onPress={() => {
            listRef.current?.scrollToEnd({ animated: true });
            setShowScrollBtn(false);
          }}
          style={{
            position: "absolute",
            right: 16,
            bottom: 16,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: S.card,
            borderWidth: 1,
            borderColor: S.border,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowOffset: { width: 0, height: 2 },
            shadowRadius: 4,
            elevation: 3,
          }}
        >
          <CaretDown size={20} color={S.text} weight="bold" />
        </TouchableOpacity>
      )}
      </View>

      {/* Input bar */}
      <View style={{
        borderTopWidth: 1,
        borderColor: S.border,
        backgroundColor: S.bg,
      }}>
        <Text style={{ color: S.muted, fontSize: 11, textAlign: "center", paddingTop: 8 }}>
          {ru ? `Осталось запросов сегодня: ${remaining} из ${DAILY_LIMIT}` : `Requests left today: ${remaining} of ${DAILY_LIMIT}`}
        </Text>
        <View style={{
          flexDirection: "row",
          alignItems: "flex-end",
          padding: 12,
          paddingBottom: Math.max(insets.bottom, 12) + (Platform.OS === "ios" ? 20 : 0),
          gap: 8,
        }}>
        <TextInput
          style={{
            flex: 1,
            backgroundColor: S.card,
            borderWidth: 1,
            borderColor: S.border,
            borderRadius: 22,
            paddingHorizontal: 16,
            paddingVertical: 10,
            fontSize: 15,
            color: S.text,
            maxHeight: 120,
          }}
          placeholder={ru ? "Спроси что-нибудь..." : "Ask something..."}
          placeholderTextColor={S.muted}
          value={input}
          onChangeText={setInput}
          multiline
        />
        <TouchableOpacity
          onPress={toggleVoice}
          style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: listening ? "#C7A86C" : S.card2,
            alignItems: "center", justifyContent: "center",
            borderWidth: listening ? 0 : 1,
            borderColor: S.border,
          }}
        >
          <Microphone size={20} color={listening ? "#0D3A35" : S.muted} weight={listening ? "fill" : "light"} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
          style={{
            width: 44, height: 44, borderRadius: 22,
            backgroundColor: input.trim() && !loading ? "#C7A86C" : S.card2,
            alignItems: "center", justifyContent: "center",
            borderWidth: input.trim() ? 0 : 1,
            borderColor: S.border,
          }}
        >
          <Text style={{ fontSize: 20, color: input.trim() && !loading ? "#0D3A35" : S.muted }}>↑</Text>
        </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
