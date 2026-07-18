import { ScrollView, View, Text } from "react-native";
import { Stack } from "expo-router";
import { useSettings } from "../lib/settings-context";

const CONTACT_EMAIL = "ilhomnematov21@gmail.com";
const APP_NAME = "Forge";

export default function PrivacyScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const sections = ru ? [
    {
      title: "1. Какие данные мы собираем",
      body: `• Аккаунт: email-адрес и зашифрованный пароль\n• Профиль: имя, возраст, рост, вес, цель\n• Тренировки: упражнения, подходы, веса, длительность, заметки\n• Питание: приёмы пищи, продукты, калории, макронутриенты\n• Здоровье: шаги, сон, пульс (из Health Connect / Apple Health)\n• Прогресс-фото: фотографии загружаемые вами\n• AI чаты: сообщения в AI Тренере и AI Шефе`,
    },
    {
      title: "2. Зачем мы собираем данные",
      body: `Все данные используются исключительно для предоставления функций приложения ${APP_NAME}: отслеживание тренировок, питания, здоровья и персонализированных AI-рекомендаций. Мы не продаём ваши данные третьим лицам.`,
    },
    {
      title: "3. Где хранятся данные",
      body: `Данные хранятся на серверах Supabase (supabase.com). AI-запросы обрабатываются по цепочке субобработчиков: OpenRouter (OpenRouter Inc., США) принимает запрос и маршрутизирует его модели Qwen (Alibaba Cloud, Китай), которая формирует ответ. В зависимости от функции передаётся: текст переписки с AI Тренером, текст рецепта в AI Шефе или фотография еды (в режиме распознавания по фото), текст плана питания. Передача выполняется без привязки к вашему имени или email — только текст/фото запроса и идентификатор сессии. Поиск продуктов питания по штрихкоду выполняется через открытую базу Open Food Facts (openfoodfacts.org) — передаётся только штрихкод/название продукта, без личных данных.`,
    },
    {
      title: "4. Здоровье и биометрические данные",
      body: `Данные о шагах, сне и пульсе считываются с разрешения пользователя из Google Health Connect (Android) или Apple Health (iOS). Эти данные хранятся в вашем аккаунте Forge и не передаются третьим лицам.`,
    },
    {
      title: "5. Ваши права",
      body: `• Доступ: вы можете просмотреть все свои данные в приложении\n• Исправление: редактируйте профиль в любое время\n• Удаление: удалите аккаунт в Профиле → «Удалить аккаунт» — все данные будут удалены безвозвратно\n• Экспорт: выгрузите данные в PDF через раздел «Экспорт»`,
    },
    {
      title: "6. Безопасность",
      body: `Все данные передаются по HTTPS. Пароли не хранятся в открытом виде. Токены аутентификации хранятся в защищённом хранилище устройства (Keychain / Keystore). Доступ к данным разграничен на уровне базы данных (Row Level Security).`,
    },
    {
      title: "7. Дети",
      body: `Приложение не предназначено для лиц младше 16 лет. Мы не собираем намеренно данные детей.`,
    },
    {
      title: "8. Изменения политики",
      body: `Мы можем обновлять эту политику. Об изменениях уведомим в приложении. Продолжение использования после изменений означает согласие с новой версией.`,
    },
    {
      title: "9. Контакт",
      body: `По вопросам конфиденциальности: ${CONTACT_EMAIL}`,
    },
  ] : [
    {
      title: "1. Data We Collect",
      body: `• Account: email address and encrypted password\n• Profile: name, age, height, weight, goal\n• Workouts: exercises, sets, weights, duration, notes\n• Nutrition: meals, foods, calories, macronutrients\n• Health: steps, sleep, heart rate (from Health Connect / Apple Health)\n• Progress photos: photos you upload\n• AI chats: messages in AI Coach and AI Chef`,
    },
    {
      title: "2. Why We Collect Data",
      body: `All data is used solely to provide ${APP_NAME} app features: tracking workouts, nutrition, health, and personalized AI recommendations. We do not sell your data to third parties.`,
    },
    {
      title: "3. Data Storage",
      body: `Data is stored on Supabase servers (supabase.com). AI requests are processed through a subprocessor chain: OpenRouter (OpenRouter Inc., USA) receives the request and routes it to the Qwen model (Alibaba Cloud, China), which generates the response. Depending on the feature, this includes: AI Coach chat text, AI Chef recipe text, a photo of food (in photo-recognition mode), or meal plan text. Transfers are not linked to your name or email — only the request text/photo and a session identifier are sent. Barcode food lookups use the open Open Food Facts database (openfoodfacts.org) — only the barcode/product name is sent, no personal data.`,
    },
    {
      title: "4. Health & Biometric Data",
      body: `Steps, sleep, and heart rate data are read with your permission from Google Health Connect (Android) or Apple Health (iOS). This data is stored in your Forge account and is not shared with third parties.`,
    },
    {
      title: "5. Your Rights",
      body: `• Access: view all your data in the app\n• Correction: edit your profile at any time\n• Deletion: delete your account in Profile → "Delete Account" — all data will be permanently removed\n• Export: export data as PDF via the Export section`,
    },
    {
      title: "6. Security",
      body: `All data is transmitted over HTTPS. Passwords are not stored in plain text. Auth tokens are stored in device secure storage (Keychain / Keystore). Data access is restricted at the database level (Row Level Security).`,
    },
    {
      title: "7. Children",
      body: `The app is not intended for persons under 16 years of age. We do not knowingly collect data from children.`,
    },
    {
      title: "8. Policy Changes",
      body: `We may update this policy. We will notify you of changes within the app. Continued use after changes constitutes acceptance of the new version.`,
    },
    {
      title: "9. Contact",
      body: `For privacy questions: ${CONTACT_EMAIL}`,
    },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <Stack.Screen options={{
        title: ru ? "Политика конфиденциальности" : "Privacy Policy",
        headerShown: true,
        headerStyle: { backgroundColor: S.bg },
        headerTintColor: S.text,
        headerTitleStyle: { fontWeight: "800" },
      }} />

      <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", marginBottom: 4 }}>
        {ru ? "Политика конфиденциальности" : "Privacy Policy"}
      </Text>
      <Text style={{ color: S.muted, fontSize: 13, marginBottom: 24 }}>
        {APP_NAME} · {ru ? "Последнее обновление: июль 2026" : "Last updated: July 2026"}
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
