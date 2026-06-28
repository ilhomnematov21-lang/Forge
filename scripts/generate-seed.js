// node scripts/generate-seed.js > supabase/migrations/20260623_program_days_seed.sql

function esc(s) { return s.replace(/'/g, "''"); }

function row(programId, dayNum, weekNum, title, focus, exercises) {
  const ex = JSON.stringify(exercises).replace(/'/g, "''");
  return `('${programId}', ${dayNum}, ${weekNum}, '${esc(title)}', ${focus ? `'${esc(focus)}'` : 'NULL'}, '${ex}'::jsonb)`;
}

const rows = [];

// ─── PLANK-30  (30 дней, 7×/нед) ──────────────────────────────
const plankSecs = [
  20,25,30,30,35,40,40,  // w1
  45,50,55,60,65,70,75,  // w2
  80,85,90,95,100,110,120, // w3
  130,140,150,160,170,180,200, // w4
  240,300,               // w5
];
plankSecs.forEach((secs, i) => {
  const d = i + 1;
  const w = Math.ceil(d / 7);
  const side = Math.round(secs * 0.6);
  const sets = d <= 14 ? 2 : d <= 21 ? 3 : 4;
  rows.push(row("plank-30", d, w, `День ${d} — Планка`, `Пресс · Спина`, [
    { name: "Планка", muscleGroup: "Пресс", defaultSets: sets, defaultReps: `${secs} сек` },
    { name: "Боковая планка (лево)", muscleGroup: "Пресс", defaultSets: sets, defaultReps: `${side} сек` },
    { name: "Боковая планка (право)", muscleGroup: "Пресс", defaultSets: sets, defaultReps: `${side} сек` },
    { name: "Обратная планка", muscleGroup: "Спина", defaultSets: sets, defaultReps: `${Math.round(side * 0.75)} сек` },
  ]));
});

// ─── ABS-14  (14 дней, 7×/нед) ────────────────────────────────
const absExercises = [
  { name: "Скручивания",            muscleGroup: "Пресс" },
  { name: "Подъём ног лёжа",        muscleGroup: "Пресс" },
  { name: "Планка",                 muscleGroup: "Пресс" },
  { name: "Велосипед",              muscleGroup: "Пресс" },
  { name: "Русские скручивания",    muscleGroup: "Пресс" },
  { name: "Скалолаз",               muscleGroup: "Пресс" },
  { name: "V-подъём",              muscleGroup: "Пресс" },
];
const absRepsW1 = ["15","12","30 сек","20","20","20","12"];
const absRepsW2 = ["20","15","45 сек","25","25","25","15"];
const absDayExIdx = [
  [0,1,2],   // d1
  [3,4,2],   // d2
  [0,3,5],   // d3
  [6,1,2],   // d4
  [0,4,5],   // d5
  [3,6,2],   // d6
  [0,1,3,5], // d7
  [0,1,2,3], // d8
  [4,5,6,2], // d9
  [0,3,5,6], // d10
  [1,4,2,3], // d11
  [0,6,5,2], // d12
  [3,1,4,6], // d13
  [0,1,3,5,6,2], // d14
];
const absFoci = [
  "Пресс — база","Боковой пресс","Динамика","Нижний пресс",
  "Выносливость","Прогресс","Итог недели 1","Пресс — интенсив",
  "Боковой + динамика","Нижний + V","Выносливость","Пик сложности",
  "Финальная зарядка","Финал 14 дней 🔥",
];
absDayExIdx.forEach((idxArr, i) => {
  const d = i + 1;
  const w = d <= 7 ? 1 : 2;
  const sets = d <= 7 ? 3 : 4;
  const repsArr = d <= 7 ? absRepsW1 : absRepsW2;
  const exercises = idxArr.map(idx => ({
    name: absExercises[idx].name,
    muscleGroup: "Пресс",
    defaultSets: sets,
    defaultReps: repsArr[idx],
  }));
  rows.push(row("abs-14", d, w, `День ${d} — ${absFoci[i]}`, absFoci[i], exercises));
});

// ─── MORNING-7  (7 дней, 7×/нед) ──────────────────────────────
const morningDays = [
  { title: "День 1 — Пробуждение", focus: "Всё тело · Лёгкое начало", exercises: [
    { name: "Прыжки на месте",       muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "30 сек" },
    { name: "Наклоны в стороны",     muscleGroup: "Спина",    defaultSets: 2, defaultReps: "15" },
    { name: "Отжимания",             muscleGroup: "Грудь",    defaultSets: 2, defaultReps: "10" },
    { name: "Приседания",            muscleGroup: "Ноги",     defaultSets: 2, defaultReps: "15" },
    { name: "Планка",                muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "20 сек" },
  ]},
  { title: "День 2 — Энергия", focus: "Гибкость · Кор", exercises: [
    { name: "Бёрпи",                 muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "8" },
    { name: "Скручивания",           muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "15" },
    { name: "Наклоны в стороны",     muscleGroup: "Спина",    defaultSets: 2, defaultReps: "15" },
    { name: "Выпады",                muscleGroup: "Ноги",     defaultSets: 2, defaultReps: "10" },
    { name: "Кошка-корова",          muscleGroup: "Спина",    defaultSets: 2, defaultReps: "12" },
  ]},
  { title: "День 3 — Верх тела", focus: "Грудь · Плечи · Руки", exercises: [
    { name: "Отжимания",             muscleGroup: "Грудь",    defaultSets: 3, defaultReps: "12" },
    { name: "Отжимания узким хватом",muscleGroup: "Руки",     defaultSets: 2, defaultReps: "10" },
    { name: "Разводка в стороны",    muscleGroup: "Плечи",    defaultSets: 2, defaultReps: "15" },
    { name: "Планка",                muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "25 сек" },
    { name: "Прыжки на месте",       muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "30 сек" },
  ]},
  { title: "День 4 — Низ тела", focus: "Ноги · Ягодицы", exercises: [
    { name: "Приседания",            muscleGroup: "Ноги",     defaultSets: 3, defaultReps: "20" },
    { name: "Выпады",                muscleGroup: "Ноги",     defaultSets: 3, defaultReps: "12" },
    { name: "Мост",                  muscleGroup: "Ягодицы",  defaultSets: 3, defaultReps: "20" },
    { name: "Прыжки в приседе",      muscleGroup: "Ноги",     defaultSets: 2, defaultReps: "10" },
    { name: "Велосипед",             muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "20" },
  ]},
  { title: "День 5 — Кор", focus: "Пресс · Спина", exercises: [
    { name: "Планка",                muscleGroup: "Пресс",    defaultSets: 3, defaultReps: "30 сек" },
    { name: "Боковая планка (лево)", muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "20 сек" },
    { name: "Боковая планка (право)",muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "20 сек" },
    { name: "Скалолаз",              muscleGroup: "Пресс",    defaultSets: 2, defaultReps: "20" },
    { name: "Бёрпи",                 muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "8" },
  ]},
  { title: "День 6 — Полная зарядка", focus: "Всё тело", exercises: [
    { name: "Прыжки на месте",       muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "30 сек" },
    { name: "Отжимания",             muscleGroup: "Грудь",    defaultSets: 3, defaultReps: "12" },
    { name: "Приседания",            muscleGroup: "Ноги",     defaultSets: 3, defaultReps: "20" },
    { name: "Скручивания",           muscleGroup: "Пресс",    defaultSets: 3, defaultReps: "20" },
    { name: "Бёрпи",                 muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "10" },
  ]},
  { title: "День 7 — Финал недели 🌅", focus: "Всё тело", exercises: [
    { name: "Бёрпи",                 muscleGroup: "Всё тело", defaultSets: 3, defaultReps: "10" },
    { name: "Отжимания",             muscleGroup: "Грудь",    defaultSets: 3, defaultReps: "15" },
    { name: "Приседания",            muscleGroup: "Ноги",     defaultSets: 3, defaultReps: "20" },
    { name: "Планка",                muscleGroup: "Пресс",    defaultSets: 3, defaultReps: "30 сек" },
    { name: "Прыжки на месте",       muscleGroup: "Всё тело", defaultSets: 2, defaultReps: "30 сек" },
  ]},
];
morningDays.forEach((d, i) => {
  rows.push(row("morning-7", i + 1, 1, d.title, d.focus, d.exercises));
});

// ─── PUSHUP-100  (42 дня, 5×/нед) ────────────────────────────
for (let d = 1; d <= 42; d++) {
  const w = Math.ceil(d / 5);
  let total, sets;
  if      (d <= 8)  { total = 10 + d * 2;            sets = 3; }
  else if (d <= 16) { total = 26 + (d - 8) * 2;     sets = 4; }
  else if (d <= 24) { total = 42 + (d - 16) * 2;    sets = 4; }
  else if (d <= 32) { total = 58 + (d - 24) * 2;    sets = 5; }
  else              { total = 74 + (d - 32) * 2;    sets = 5; }
  total = Math.min(total, 100);
  const repsEach = Math.round(total / sets);
  const exercises = [
    { name: "Отжимания", muscleGroup: "Грудь", defaultSets: sets, defaultReps: String(repsEach) },
  ];
  if (d % 3 === 0) exercises.push({ name: "Отжимания узким хватом", muscleGroup: "Руки", defaultSets: 2, defaultReps: String(Math.ceil(repsEach * 0.6)) });
  if (d % 4 === 0) exercises.push({ name: "Отжимания широким хватом", muscleGroup: "Грудь", defaultSets: 2, defaultReps: String(Math.ceil(repsEach * 0.6)) });
  exercises.push({ name: "Планка", muscleGroup: "Пресс", defaultSets: 2, defaultReps: `${20 + d * 2} сек` });
  rows.push(row("pushup-100", d, w, `День ${d} — Отжимания (${total})`, `Грудь · Руки · ${total} повт.`, exercises));
}

// ─── LEGS-21  (21 день, 4×/нед) ──────────────────────────────
const legsTemplates = [
  { focus: "Квадрицепс · Ягодицы", exercises: [
    { name: "Приседания",            muscleGroup: "Ноги",    defaultSets: 4, defaultReps: "12" },
    { name: "Выпады",                muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "12" },
    { name: "Мост",                  muscleGroup: "Ягодицы", defaultSets: 3, defaultReps: "20" },
    { name: "Разведение ног",        muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "15" },
  ]},
  { focus: "Сумо · Ягодицы", exercises: [
    { name: "Сумо-приседания",       muscleGroup: "Ноги",    defaultSets: 4, defaultReps: "12" },
    { name: "Болгарские выпады",     muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "10" },
    { name: "Мост на одной ноге",    muscleGroup: "Ягодицы", defaultSets: 3, defaultReps: "12" },
    { name: "Подъём на носки",       muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "20" },
  ]},
  { focus: "Плиометрика · Ноги", exercises: [
    { name: "Прыжки в приседе",      muscleGroup: "Ноги",    defaultSets: 4, defaultReps: "12" },
    { name: "Обратные выпады",       muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "12" },
    { name: "Зашагивание на платформу", muscleGroup: "Ноги", defaultSets: 3, defaultReps: "12" },
    { name: "Мост",                  muscleGroup: "Ягодицы", defaultSets: 4, defaultReps: "20" },
  ]},
];
for (let d = 1; d <= 21; d++) {
  const w = Math.ceil(d / 4);
  const tmpl = legsTemplates[(d - 1) % 3];
  const mult = d <= 7 ? 1 : d <= 14 ? 1.1 : 1.2;
  const exercises = tmpl.exercises.map(e => ({
    ...e,
    defaultSets: Math.round(e.defaultSets * mult),
    defaultReps: e.defaultReps.includes("сек")
      ? `${Math.round(parseInt(e.defaultReps) * mult)} сек`
      : String(Math.round(parseInt(e.defaultReps) * mult)),
  }));
  const suffix = d === 21 ? " 🦵" : "";
  rows.push(row("legs-21", d, w, `День ${d} — Ноги${suffix}`, tmpl.focus, exercises));
}

// ─── FULLBODY-30  (30 дней, 5×/нед) ──────────────────────────
const fbTemplates = [
  { title: "Ноги и Грудь", focus: "Ноги · Грудь · Пресс", exercises: [
    { name: "Приседания со штангой", muscleGroup: "Ноги",  defaultSets: 4, defaultReps: "10" },
    { name: "Жим штанги лёжа",      muscleGroup: "Грудь", defaultSets: 4, defaultReps: "10" },
    { name: "Выпады",                muscleGroup: "Ноги",  defaultSets: 3, defaultReps: "12" },
    { name: "Разводка гантелей",    muscleGroup: "Грудь", defaultSets: 3, defaultReps: "12" },
    { name: "Планка",                muscleGroup: "Пресс", defaultSets: 3, defaultReps: "40 сек" },
  ]},
  { title: "Спина и Плечи", focus: "Спина · Плечи · Пресс", exercises: [
    { name: "Становая тяга",        muscleGroup: "Спина",  defaultSets: 4, defaultReps: "6" },
    { name: "Тяга штанги в наклоне",muscleGroup: "Спина",  defaultSets: 4, defaultReps: "10" },
    { name: "Армейский жим",        muscleGroup: "Плечи",  defaultSets: 4, defaultReps: "10" },
    { name: "Разводка в стороны",   muscleGroup: "Плечи",  defaultSets: 3, defaultReps: "15" },
    { name: "Скручивания",          muscleGroup: "Пресс",  defaultSets: 3, defaultReps: "20" },
  ]},
  { title: "Руки и Пресс", focus: "Руки · Пресс", exercises: [
    { name: "Подъём штанги на бицепс", muscleGroup: "Руки",  defaultSets: 4, defaultReps: "12" },
    { name: "Французский жим",         muscleGroup: "Руки",  defaultSets: 4, defaultReps: "12" },
    { name: "Молотки",                 muscleGroup: "Руки",  defaultSets: 3, defaultReps: "12" },
    { name: "Подъём ног лёжа",         muscleGroup: "Пресс", defaultSets: 4, defaultReps: "15" },
    { name: "Велосипед",               muscleGroup: "Пресс", defaultSets: 3, defaultReps: "25" },
  ]},
  { title: "Ноги и Спина", focus: "Ноги · Спина · Ягодицы", exercises: [
    { name: "Становая тяга",           muscleGroup: "Спина",   defaultSets: 4, defaultReps: "6" },
    { name: "Жим ногами",              muscleGroup: "Ноги",    defaultSets: 4, defaultReps: "12" },
    { name: "Тяга гантели одной рукой",muscleGroup: "Спина",   defaultSets: 3, defaultReps: "12" },
    { name: "Сгибание ног",            muscleGroup: "Ноги",    defaultSets: 3, defaultReps: "12" },
    { name: "Боковая планка (лево)",   muscleGroup: "Пресс",   defaultSets: 2, defaultReps: "30 сек" },
    { name: "Боковая планка (право)",  muscleGroup: "Пресс",   defaultSets: 2, defaultReps: "30 сек" },
  ]},
  { title: "Грудь и Плечи", focus: "Грудь · Плечи · Руки", exercises: [
    { name: "Жим штанги лёжа",         muscleGroup: "Грудь",  defaultSets: 4, defaultReps: "10" },
    { name: "Жим в наклоне",           muscleGroup: "Грудь",  defaultSets: 4, defaultReps: "10" },
    { name: "Армейский жим",           muscleGroup: "Плечи",  defaultSets: 4, defaultReps: "10" },
    { name: "Подтягивания",            muscleGroup: "Спина",  defaultSets: 3, defaultReps: "8" },
    { name: "Разгибание на трицепс",   muscleGroup: "Руки",   defaultSets: 3, defaultReps: "12" },
  ]},
];
for (let d = 1; d <= 30; d++) {
  const w = Math.ceil(d / 5);
  const tmpl = fbTemplates[(d - 1) % 5];
  const mult = d <= 10 ? 1 : d <= 20 ? 1.1 : 1.2;
  const exercises = tmpl.exercises.map(e => ({
    ...e,
    defaultSets: Math.round(e.defaultSets * mult),
    defaultReps: e.defaultReps.includes("сек")
      ? `${Math.round(parseInt(e.defaultReps) * mult)} сек`
      : String(Math.round(parseInt(e.defaultReps) * mult)),
  }));
  const suffix = d === 30 ? " 🏆" : "";
  rows.push(row("fullbody-30", d, w, `День ${d} — ${tmpl.title}${suffix}`, tmpl.focus, exercises));
}

// ─── OUTPUT ────────────────────────────────────────────────────
const sql = `-- Seed: program_days for all remaining programs
-- Generated ${new Date().toISOString().split("T")[0]}
-- Run in: Supabase Dashboard → SQL Editor → New query → paste → Run

INSERT INTO program_days (program_id, day_number, week_number, title, focus, exercises)
VALUES
${rows.join(",\n")}
ON CONFLICT (program_id, day_number) DO NOTHING;
`;

process.stdout.write(sql);
