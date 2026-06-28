export interface Achievement {
  key:     string;
  emoji:   string;
  nameRu:  string;
  nameEn:  string;
  descRu:  string;
  descEn:  string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    key: "first_workout",
    emoji: "🏋️",
    nameRu: "Первая тренировка",  nameEn: "First Workout",
    descRu: "Заверши свою первую тренировку", descEn: "Complete your first workout",
  },
  {
    key: "ten_workouts",
    emoji: "💪",
    nameRu: "10 тренировок",     nameEn: "10 Workouts",
    descRu: "Заверши 10 тренировок",          descEn: "Complete 10 workouts",
  },
  {
    key: "fifty_workouts",
    emoji: "⚡",
    nameRu: "Железная воля",     nameEn: "Iron Will",
    descRu: "Заверши 50 тренировок",          descEn: "Complete 50 workouts",
  },
  {
    key: "week_streak",
    emoji: "🔥",
    nameRu: "Неделя без пропусков", nameEn: "7-Day Streak",
    descRu: "Тренируйся 7 дней подряд",       descEn: "Work out 7 days in a row",
  },
  {
    key: "first_pr",
    emoji: "🏆",
    nameRu: "Личный рекорд",     nameEn: "Personal Record",
    descRu: "Побей свой первый рекорд",       descEn: "Set your first personal record",
  },
  {
    key: "early_bird",
    emoji: "🌅",
    nameRu: "Ранняя пташка",     nameEn: "Early Bird",
    descRu: "Начни тренировку до 8 утра",     descEn: "Start a workout before 8am",
  },
  {
    key: "template_creator",
    emoji: "📋",
    nameRu: "Планировщик",       nameEn: "Planner",
    descRu: "Сохрани шаблон тренировки",      descEn: "Save a workout template",
  },
];

export function achievementName(a: Achievement, lang: string) {
  return lang === "ru" ? a.nameRu : a.nameEn;
}

export function achievementDesc(a: Achievement, lang: string) {
  return lang === "ru" ? a.descRu : a.descEn;
}

// Epley formula: estimated 1-rep max
export function epley(weightKg: number, reps: number): number {
  if (reps <= 0) return weightKg;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

// Calculate workout streak from sorted workouts (desc by date)
export function calcStreak(startedAts: string[]): number {
  if (!startedAts.length) return 0;
  const dateSet = new Set(startedAts.map(d => d.slice(0, 10)));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i <= 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (dateSet.has(key)) {
      streak++;
    } else if (i === 0) {
      continue; // no workout today yet — still check yesterday
    } else {
      break;
    }
  }
  return streak;
}
