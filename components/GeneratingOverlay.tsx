import { useEffect, useRef, useState } from "react";
import { Modal, View, Text, Animated, ActivityIndicator } from "react-native";
import { Barbell } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";

const FACTS: { ru: string; en: string }[] = [
  {
    ru: "Мышцы растут не во время тренировки, а во время отдыха и сна.",
    en: "Muscles don't grow during the workout — they grow during rest and sleep.",
  },
  {
    ru: "Регулярные тренировки поднимают уровень эндорфинов сильнее, чем шоколад.",
    en: "Regular exercise boosts endorphins more effectively than chocolate.",
  },
  {
    ru: "Первые современные Олимпийские игры прошли в Афинах в 1896 году.",
    en: "The first modern Olympic Games were held in Athens in 1896.",
  },
  {
    ru: "У тренированных спортсменов пульс покоя может быть всего 40 ударов в минуту.",
    en: "A well-trained athlete's resting heart rate can be as low as 40 beats per minute.",
  },
  {
    ru: "Силовая тренировка ускоряет метаболизм ещё 24–48 часов после занятия.",
    en: "Strength training keeps your metabolism elevated for 24–48 hours afterward.",
  },
  {
    ru: "Футболист пробегает в среднем 8–12 км за один матч.",
    en: "A footballer covers roughly 8–12 km on average during a single match.",
  },
  {
    ru: "Достаточное количество воды напрямую повышает силовые показатели.",
    en: "Proper hydration can noticeably improve your strength performance.",
  },
  {
    ru: "Растяжка после тренировки помогает снизить уровень кортизола — гормона стресса.",
    en: "Post-workout stretching helps lower cortisol, the stress hormone.",
  },
  {
    ru: "Официальную марафонскую дистанцию — 42,195 км — закрепили только в 1921 году.",
    en: "The official marathon distance of 42.195 km wasn't standardized until 1921.",
  },
  {
    ru: "Белок, съеденный в течение часа после тренировки, ускоряет восстановление мышц.",
    en: "Eating protein within an hour after training speeds up muscle recovery.",
  },
  {
    ru: "Профессиональный теннисист пробегает до 5 км за один матч.",
    en: "A pro tennis player can run up to 5 km during a single match.",
  },
  {
    ru: "Сон менее 6 часов может снижать силовые результаты почти на 20%.",
    en: "Sleeping less than 6 hours can reduce strength performance by up to 20%.",
  },
  {
    ru: "Высота баскетбольного кольца — 3,05 м — не менялась уже больше 100 лет.",
    en: "The basketball hoop has been fixed at 3.05 m for over a century.",
  },
  {
    ru: "Плавание задействует практически все крупные группы мышц одновременно.",
    en: "Swimming engages almost every major muscle group at once.",
  },
  {
    ru: "Даже 10 минут ходьбы после еды помогают снизить скачок сахара в крови.",
    en: "Just 10 minutes of walking after a meal can blunt a blood sugar spike.",
  },
  {
    ru: "Первый чемпионат мира по футболу прошёл в 1930 году в Уругвае.",
    en: "The first FIFA World Cup was held in Uruguay in 1930.",
  },
  {
    ru: "Кофеин за 30–60 минут до тренировки может повысить выносливость.",
    en: "Caffeine 30–60 minutes before training can boost endurance.",
  },
  {
    ru: "Мышечная ткань примерно на 75% состоит из воды.",
    en: "Muscle tissue is roughly 75% water.",
  },
  {
    ru: "Одно приседание задействует более 200 мышц тела.",
    en: "A single squat activates more than 200 muscles in the body.",
  },
  {
    ru: "Регулярные кардионагрузки увеличивают объём областей мозга, отвечающих за память.",
    en: "Regular cardio can increase the volume of brain regions linked to memory.",
  },
];

function shuffledIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function GeneratingOverlay({ visible }: { visible: boolean }) {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const orderRef = useRef<number[]>(shuffledIndices(FACTS.length));
  const posRef   = useRef(0);
  const opacity  = useRef(new Animated.Value(1)).current;
  const [factIndex, setFactIndex] = useState(orderRef.current[0]);

  useEffect(() => {
    if (!visible) return;

    orderRef.current = shuffledIndices(FACTS.length);
    posRef.current = 0;
    setFactIndex(orderRef.current[0]);
    opacity.setValue(1);

    const interval = setInterval(() => {
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        posRef.current = (posRef.current + 1) % orderRef.current.length;
        setFactIndex(orderRef.current[posRef.current]);
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [visible, opacity]);

  if (!visible) return null;

  const fact = FACTS[factIndex];

  return (
    <Modal transparent animationType="fade" visible statusBarTranslucent>
      <View style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.32)",
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
      }}>
        <View style={{
          width: "100%",
          maxWidth: 280,
          backgroundColor: S.card,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: S.border,
          paddingVertical: 20,
          paddingHorizontal: 20,
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.3,
          shadowRadius: 18,
          elevation: 12,
        }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
            <ActivityIndicator size="small" color={S.accent} />
            <Barbell size={18} color={S.accent} weight="light" />
          </View>

          <Text style={{
            marginTop: 10,
            fontFamily: "HankenGrotesk_700Bold",
            fontSize: 13,
            color: S.text,
            textAlign: "center",
          }}>
            {ru ? "Не уходите, уже почти готово" : "Don't go anywhere, almost done"}
          </Text>

          <View style={{ height: 1, backgroundColor: S.border, alignSelf: "stretch", marginVertical: 12 }} />

          <Text style={{
            fontFamily: "HankenGrotesk_500Medium",
            fontSize: 9,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            color: S.muted,
            marginBottom: 8,
          }}>
            {ru ? "Знаете ли вы?" : "Did you know?"}
          </Text>

          <Animated.Text style={{
            opacity,
            fontFamily: "HankenGrotesk_400Regular",
            fontSize: 12,
            color: S.textSub,
            textAlign: "center",
            lineHeight: 17,
            minHeight: 50,
          }}>
            {ru ? fact.ru : fact.en}
          </Animated.Text>
        </View>
      </View>
    </Modal>
  );
}
