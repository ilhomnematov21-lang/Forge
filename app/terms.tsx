import { ScrollView, View, Text } from "react-native";
import { Stack } from "expo-router";
import { useSettings } from "../lib/settings-context";

const CONTACT_EMAIL = "ilhomnematov21@gmail.com";
const APP_NAME = "Forge";

export default function TermsScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const sections = ru ? [
    { title: "1. Принятие условий", body: `Используя ${APP_NAME}, вы соглашаетесь с настоящими условиями. Если вы не согласны — не используйте приложение.` },
    { title: "2. Описание сервиса", body: `${APP_NAME} — мобильное приложение для отслеживания тренировок, питания и здоровья с AI-функциями. Приложение предназначено для личного, некоммерческого использования.` },
    { title: "3. Аккаунт", body: `Вы несёте ответственность за безопасность своего аккаунта. Не передавайте данные для входа третьим лицам. При подозрении на взлом немедленно измените пароль.` },
    { title: "4. AI-функции", body: `AI Тренер, AI Шеф и AI Меню предоставляют рекомендации в образовательных целях и не являются медицинской консультацией. Перед началом тренировочной программы проконсультируйтесь с врачом.` },
    { title: "5. Ограничения использования", body: `Запрещено:\n• Использовать приложение в незаконных целях\n• Пытаться получить несанкционированный доступ к данным других пользователей\n• Злоупотреблять AI-функциями (автоматизированные запросы)\n• Загружать материалы, нарушающие права третьих лиц` },
    { title: "6. Здоровье и безопасность", body: `${APP_NAME} не является медицинским устройством. Данные о здоровье (шаги, пульс, сон) носят информационный характер. При наличии заболеваний проконсультируйтесь с врачом перед изменением режима тренировок или питания.` },
    { title: "7. Интеллектуальная собственность", body: `Все элементы дизайна, код и контент приложения принадлежат разработчику. Пользовательские данные (тренировки, питание, фото) принадлежат пользователю.` },
    { title: "8. Прекращение доступа", body: `Мы вправе заблокировать аккаунт при нарушении условий использования. Вы можете удалить аккаунт в любое время через настройки профиля.` },
    { title: "9. Ограничение ответственности", body: `${APP_NAME} предоставляется «как есть». Разработчик не несёт ответственности за травмы, ущерб здоровью или иной ущерб, возникший в результате следования рекомендациям приложения.` },
    { title: "10. Контакт", body: `По вопросам: ${CONTACT_EMAIL}` },
  ] : [
    { title: "1. Acceptance of Terms", body: `By using ${APP_NAME}, you agree to these terms. If you disagree, do not use the app.` },
    { title: "2. Service Description", body: `${APP_NAME} is a mobile app for tracking workouts, nutrition, and health with AI features. The app is intended for personal, non-commercial use.` },
    { title: "3. Account", body: `You are responsible for the security of your account. Do not share login credentials with third parties. If you suspect unauthorized access, change your password immediately.` },
    { title: "4. AI Features", body: `AI Coach, AI Chef, and AI Meal Plan provide recommendations for educational purposes and do not constitute medical advice. Consult a doctor before starting any training program.` },
    { title: "5. Usage Restrictions", body: `Prohibited:\n• Using the app for illegal purposes\n• Attempting to gain unauthorized access to other users' data\n• Abusing AI features (automated requests)\n• Uploading content that infringes third-party rights` },
    { title: "6. Health & Safety", body: `${APP_NAME} is not a medical device. Health data (steps, heart rate, sleep) is informational. Consult a doctor before changing your workout or nutrition routine if you have any medical conditions.` },
    { title: "7. Intellectual Property", body: `All design elements, code, and app content belong to the developer. User data (workouts, nutrition, photos) belongs to the user.` },
    { title: "8. Account Termination", body: `We may suspend an account for violation of these terms. You may delete your account at any time via profile settings.` },
    { title: "9. Limitation of Liability", body: `${APP_NAME} is provided "as is." The developer is not liable for injuries, health damage, or other harm resulting from following the app's recommendations.` },
    { title: "10. Contact", body: `Questions: ${CONTACT_EMAIL}` },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <Stack.Screen options={{
        title: ru ? "Условия использования" : "Terms of Service",
        headerShown: true,
        headerStyle: { backgroundColor: S.bg },
        headerTintColor: S.text,
        headerTitleStyle: { fontWeight: "800" },
      }} />

      <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", marginBottom: 4 }}>
        {ru ? "Условия использования" : "Terms of Service"}
      </Text>
      <Text style={{ color: S.muted, fontSize: 13, marginBottom: 24 }}>
        {APP_NAME} · {ru ? "Последнее обновление: июнь 2026" : "Last updated: June 2026"}
      </Text>

      {sections.map((s, i) => (
        <View key={i} style={{ marginBottom: 20 }}>
          <Text style={{ color: S.text, fontSize: 15, fontWeight: "700", marginBottom: 8 }}>{s.title}</Text>
          <Text style={{ color: S.muted, fontSize: 14, lineHeight: 22 }}>{s.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
