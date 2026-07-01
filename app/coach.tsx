import { useState, useRef, useCallback } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { Alert } from "../components/ForgeAlert";
import { Stack } from "expo-router";
import { Robot, ChatCircle } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";
import { supabase } from "../lib/supabase";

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

async function callAICoach(
  messages: { role: "user" | "assistant"; content: string }[],
): Promise<string> {
  const { data, error } = await supabase.functions.invoke("ai-coach", { body: { messages } });
  if (error) throw new Error(error.message);
  if (data?.error) {
    if (data.error === "Daily limit reached") throw new Error(`LIMIT:${data.limit}`);
    throw new Error(data.error);
  }
  return data.reply as string;
}

export default function CoachScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [messages, setMessages] = useState<Message[]>([]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput("");

    const userMsg: Message = { id: `u${Date.now()}`, role: "user", content: trimmed };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);

    setLoading(true);
    try {
      const history = nextMsgs.map(m => ({ role: m.role, content: m.content }));
      const reply = await callAICoach(history);
      setMessages(prev => [...prev, { id: `a${Date.now()}`, role: "assistant", content: reply }]);
    } catch (e: any) {
      const msg: string = e?.message ?? String(e);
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
      setLoading(false);
    }
  }, [messages, loading, ru]);

  const quickPrompts = ru ? QUICK_RU : QUICK_EN;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: S.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{
        title:             ru ? "AI Тренер" : "AI Coach",
        headerShown:       true,
        headerStyle:       { backgroundColor: S.bg },
        headerTintColor:   S.text,
        headerTitleStyle:  { fontWeight: "800", fontSize: 17 },
        headerRight: messages.length > 0
          ? () => (
              <TouchableOpacity
                onPress={() => setMessages([])}
                style={{ marginRight: 16, padding: 4 }}
              >
                <Text style={{ color: S.muted, fontSize: 13 }}>
                  {ru ? "Очистить" : "Clear"}
                </Text>
              </TouchableOpacity>
            )
          : undefined,
      }} />

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 4, flexGrow: 1 }}
        onContentSizeChange={() => {
          if (messages.length > 0) listRef.current?.scrollToEnd({ animated: true });
        }}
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
            <View style={{
              maxWidth: "75%",
              backgroundColor: m.role === "user" ? "#C7A86C" : S.card,
              borderRadius: 18,
              borderBottomRightRadius: m.role === "user" ? 4 : 18,
              borderBottomLeftRadius:  m.role === "user" ? 18 : 4,
              padding: 12,
              borderWidth: m.role === "assistant" ? 1 : 0,
              borderColor: S.border,
            }}>
              <Text style={{
                color:      m.role === "user" ? "#0D3A35" : S.text,
                fontSize:   15,
                lineHeight: 22,
              }}>
                {m.content}
              </Text>
            </View>
          </View>
        )}
      />

      {/* Typing indicator */}
      {loading && (
        <View style={{
          flexDirection: "row", alignItems: "center",
          paddingHorizontal: 16, paddingVertical: 8, gap: 8,
        }}>
          <View style={{
            width: 32, height: 32, borderRadius: 16,
            backgroundColor: S.accent + "22",
            alignItems: "center", justifyContent: "center",
          }}>
            <Robot size={18} color={S.accent} weight="light" />
          </View>
          <View style={{
            backgroundColor: S.card, borderRadius: 18, borderBottomLeftRadius: 4,
            padding: 12, borderWidth: 1, borderColor: S.border,
          }}>
            <ActivityIndicator size="small" color={S.muted} />
          </View>
        </View>
      )}

      {/* Input bar */}
      <View style={{
        flexDirection: "row",
        alignItems: "flex-end",
        padding: 12,
        paddingBottom: Platform.OS === "ios" ? 32 : 12,
        gap: 8,
        borderTopWidth: 1,
        borderColor: S.border,
        backgroundColor: S.bg,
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
    </KeyboardAvoidingView>
  );
}
