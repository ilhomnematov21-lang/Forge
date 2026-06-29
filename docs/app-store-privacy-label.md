# Forge — App Store Privacy Nutrition Label

Заполняется в App Store Connect → App → App Privacy.
URL: https://appstoreconnect.apple.com → выбери Forge → General → App Privacy

---

## 1. Do you collect data from this app?
**YES**

---

## 2. Data types — что отмечать

### Contact Info
| Поле | Собирается | Linked to identity | Used to track |
|------|-----------|-------------------|---------------|
| Name | ✅ | ✅ Linked | ❌ No |
| Email Address | ✅ | ✅ Linked | ❌ No |
| Phone Number | ❌ | — | — |

**Purpose для Name + Email:** App Functionality

---

### Health & Fitness
| Поле | Собирается | Linked to identity | Used to track |
|------|-----------|-------------------|---------------|
| Health | ✅ | ✅ Linked | ❌ No |
| Fitness | ✅ | ✅ Linked | ❌ No |

**Что именно:**
- Health: вес, рост, возраст, цель (похудение/масса/форма), КБЖУ-план
- Fitness: тренировки (упражнения, подходы, длительность, стрик), шаги, пульс, сон (из Apple Health через HealthKit)

**Purpose:** App Functionality

---

### User Content
| Поле | Собирается | Linked to identity | Used to track |
|------|-----------|-------------------|---------------|
| Photos or Videos | ✅ | ❌ NOT Linked | ❌ No |

**Что именно:** Фото еды для AI-шефа — отправляются в Anthropic API для анализа и **не сохраняются** в базе данных Forge. Фото профиля хранятся в Supabase Storage.

**Purpose:** App Functionality

> ⚠️ Фото профиля — Linked to identity. Фото для AI-шефа — NOT linked (только transit, не хранится).
> Если Apple требует разделить: создай два отдельных пункта Photos.

---

### Usage Data
| Поле | Собирается | Linked to identity | Used to track |
|------|-----------|-------------------|---------------|
| Product Interaction | ✅ | ✅ Linked | ❌ No |

**Что именно:** `analytics_events` — app_open, onboarding_done, food_log, workout_done, ai_chef_used. Хранится в Supabase с user_id.

**Purpose:** Analytics, App Functionality

---

### Identifiers
| Поле | Собирается | Linked to identity | Used to track |
|------|-----------|-------------------|---------------|
| User ID | ✅ | ✅ Linked | ❌ No |

**Что именно:** UUID из Supabase Auth. Используется как первичный ключ всех таблиц.

**Purpose:** App Functionality

---

### Diagnostics (опционально)
Если нет краш-аналитики (Sentry, Bugsnag и т.д.) — **НЕ отмечай**.

---

## 3. Что НЕ отмечать
- Location (не используется)
- Browsing History
- Search History
- Financial Info
- Sensitive Info
- Contacts
- Purchases

---

## 4. "Do you or your third-party partners use data from this app to track users?"
**NO** — данные не передаются рекламным сетям, не используются для cross-app tracking.

---

## 5. Third-party SDKs в приложении (для внутреннего учёта)
| SDK / Сервис | Что получает | Privacy Policy |
|---|---|---|
| Supabase | Все данные пользователя | supabase.com/privacy |
| Anthropic Claude API | Текст сообщений, фото блюд | anthropic.com/privacy |
| OpenFoodFacts API | Штрих-код продукта (без авторизации) | openfoodfacts.org/privacy |
| Apple HealthKit | Шаги, пульс, сон | — (системный фреймворк) |
| Expo / EAS | Build metadata | expo.dev/privacy |

---

## 6. Privacy Policy URL (обязателен для App Store)
Нужна публичная страница. Минимальный вариант:
- Создай страницу на Notion (notion.so) или GitHub Pages
- Или используй сервис типа privacypolicygenerator.info
- URL вставляется в App Store Connect → General → App Information → Privacy Policy URL

**Минимальное содержание policy:**
1. Какие данные собираются (см. таблицы выше)
2. Как используются (тренировки, питание, AI-анализ)
3. Кому передаются (Supabase, Anthropic, OpenFoodFacts)
4. Как удалить аккаунт (Settings → Профиль → Удалить аккаунт)
5. Контакт: ilhomnematov21@gmail.com

---

## 7. TestFlight перед сабмитом

### Команды для сборки:
```bash
# Сначала — логин в EAS (один раз)
npx eas-cli login

# TestFlight сборка (загружается прямо в App Store Connect)
npx eas build --platform ios --profile testflight

# После завершения билда — отправить в TestFlight:
npx eas submit --platform ios --profile production --latest
```

### Чеклист тестирования на iPhone:
- [ ] Онбординг: welcome → goal → activity → body → result → register → tabs
- [ ] Логин существующего аккаунта
- [ ] Войти → Начать с нуля (убеждаемся что идёт в онбординг, не напрямую в register)
- [ ] Добавить еду вручную + сканер штрих-кода
- [ ] Когда продукт не найден — появляется "Ввести вручную"
- [ ] Запустить тренировку → завершить → проверить что бонус появился (если цель не похудение)
- [ ] AI-шеф: текст-режим + повторный запрос тех же ингредиентов (должен вернуть cached: true мгновенно)
- [ ] AI-коуч: несколько сообщений подряд
- [ ] Сгенерировать план питания → повторно (должен быть из кэша)
- [ ] Push-уведомления: разрешить / отклонить
- [ ] HealthKit: разрешить / отклонить доступ
- [ ] Смена темы (Лес / Рассвет) в настройках
- [ ] Удаление аккаунта — доступно из настроек (Apple требует обязательно)
- [ ] Экран загрузки показывает "FITNESS APP" под иконкой
