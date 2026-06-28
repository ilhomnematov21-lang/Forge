-- Seed: program_days for 5 female programs
-- glutes-28 | waist-hips-21 | slim-flexible-21 | anticellulite-14 | womens-body-30
-- Pattern: TT-R-TT-RR per week for glutes (4/wk), TTTTT-RR for others (5/wk)
-- Run in: Supabase Dashboard → SQL Editor → New query → paste → Run

DELETE FROM program_days
WHERE program_id IN ('glutes-28', 'waist-hips-21', 'slim-flexible-21', 'anticellulite-14', 'womens-body-30');

INSERT INTO program_days (program_id, day_number, week_number, title, focus, exercises)
VALUES

-- ══════════════════════════════════════════════════════════════
-- GLUTES-28 · 4 тренировки/нед · паттерн TT-R-TT-RR
-- ══════════════════════════════════════════════════════════════

-- НЕДЕЛЯ 1
('glutes-28', 1, 1, 'День 1 — Активация ягодиц', 'Ягодицы · Активация',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Кик-бэки на четвереньках","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"15"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('glutes-28', 2, 1, 'День 2 — Приседания и выпады', 'Ноги · Ягодицы',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"},{"name":"Выпады назад","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"20"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"}]'::jsonb),
('glutes-28', 3, 1, 'День 3 — Восстановление', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка сгибателей бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"12"}]'::jsonb),
('glutes-28', 4, 1, 'День 4 — Ягодицы интенсив', 'Ягодицы · Сила',
 '[{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"15"},{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"12"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('glutes-28', 5, 1, 'День 5 — Ноги и ягодицы', 'Ноги · Ягодицы',
 '[{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Разведение ног сидя","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"20"}]'::jsonb),
('glutes-28', 6, 1, 'День 6 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"},{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),
('glutes-28', 7, 1, 'День 7 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"12"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"30 сек"}]'::jsonb),

-- НЕДЕЛЯ 2
('glutes-28', 8, 2, 'День 8 — Мостик и активация', 'Ягодицы · Прогресс',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Кик-бэки на четвереньках","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"18"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"18"}]'::jsonb),
('glutes-28', 9, 2, 'День 9 — Выпады и приседания', 'Ноги · Ягодицы',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"},{"name":"Выпады назад","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"25"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('glutes-28', 10, 2, 'День 10 — Восстановление', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка сгибателей бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"}]'::jsonb),
('glutes-28', 11, 2, 'День 11 — Полный комплекс', 'Ягодицы · Сила',
 '[{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"14"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"18"},{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"15"}]'::jsonb),
('glutes-28', 12, 2, 'День 12 — Ноги и ягодицы', 'Ноги · Ягодицы',
 '[{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"},{"name":"Разведение ног сидя","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"22"}]'::jsonb),
('glutes-28', 13, 2, 'День 13 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"},{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"}]'::jsonb),
('glutes-28', 14, 2, 'День 14 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),

-- НЕДЕЛЯ 3
('glutes-28', 15, 3, 'День 15 — Пиковая активация', 'Ягодицы · Интенсив',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Кик-бэки на четвереньках","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('glutes-28', 16, 3, 'День 16 — Прыжковые серии', 'Ноги · Кардио',
 '[{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"12"},{"name":"Выпады назад","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"25"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('glutes-28', 17, 3, 'День 17 — Восстановление', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"},{"name":"Растяжка сгибателей бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"45 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"}]'::jsonb),
('glutes-28', 18, 3, 'День 18 — Силовой блок', 'Ягодицы · Максимум',
 '[{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"15"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"},{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"18"}]'::jsonb),
('glutes-28', 19, 3, 'День 19 — Комплексная тренировка', 'Ноги · Ягодицы',
 '[{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"16"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Разведение ног сидя","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('glutes-28', 20, 3, 'День 20 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"45 сек"},{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"}]'::jsonb),
('glutes-28', 21, 3, 'День 21 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"45 сек"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"}]'::jsonb),

-- НЕДЕЛЯ 4 (финальная)
('glutes-28', 22, 4, 'День 22 — Пик недели', 'Ягодицы · Финал',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Кик-бэки на четвереньках","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('glutes-28', 23, 4, 'День 23 — Взрывной блок', 'Ноги · Взрыв',
 '[{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"15"},{"name":"Выпады со сменой ног","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"30"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('glutes-28', 24, 4, 'День 24 — Восстановление', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"},{"name":"Растяжка сгибателей бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"50 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"}]'::jsonb),
('glutes-28', 25, 4, 'День 25 — Финальный силовой', 'Ягодицы · Рекорд',
 '[{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"18"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"22"},{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"}]'::jsonb),
('glutes-28', 26, 4, 'День 26 — Финальный комплекс', 'Всё тело · Финал',
 '[{"name":"Приседания сумо","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"20"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"16"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Разведение ног сидя","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"25"},{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"}]'::jsonb),
('glutes-28', 27, 4, 'День 27 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"},{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"60 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"50 сек"}]'::jsonb),
('glutes-28', 28, 4, 'День 28 — Финал 28 дней', 'Ягодицы · Максимум',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"30"},{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"},{"name":"Кик-бэки на четвереньках","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"},{"name":"Ягодичный мостик с паузой","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"}]'::jsonb),

-- ══════════════════════════════════════════════════════════════
-- WAIST-HIPS-21 · 5 тренировок/нед · паттерн TTTTT-RR
-- ══════════════════════════════════════════════════════════════

-- НЕДЕЛЯ 1
('waist-hips-21', 1, 1, 'День 1 — Косые мышцы', 'Пресс · Косые',
 '[{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"30 сек"}]'::jsonb),
('waist-hips-21', 2, 1, 'День 2 — Бёдра и ягодицы', 'Бёдра · Ягодицы',
 '[{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Приведение ног лёжа","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"20"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('waist-hips-21', 3, 1, 'День 3 — Кор и талия', 'Пресс · Талия',
 '[{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25 сек"},{"name":"Наклоны в стороны","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"18"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"}]'::jsonb),
('waist-hips-21', 4, 1, 'День 4 — Нижний пресс', 'Пресс · Низ',
 '[{"name":"Подъём ног лёжа","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"12"},{"name":"V-подъём","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"10"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"18"}]'::jsonb),
('waist-hips-21', 5, 1, 'День 5 — Полный комплекс', 'Пресс · Бёдра',
 '[{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"30 сек"}]'::jsonb),
('waist-hips-21', 6, 1, 'День 6 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Наклоны в стороны стоя","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка боков","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"30 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"12"}]'::jsonb),
('waist-hips-21', 7, 1, 'День 7 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"40 сек"},{"name":"Скрутки лёжа","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка боков","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"30 сек"}]'::jsonb),

-- НЕДЕЛЯ 2
('waist-hips-21', 8, 2, 'День 8 — Косые (интенсив)', 'Пресс · Косые',
 '[{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"18"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"}]'::jsonb),
('waist-hips-21', 9, 2, 'День 9 — Бёдра (прогресс)', 'Бёдра · Ягодицы',
 '[{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"},{"name":"Приведение ног лёжа","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"22"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('waist-hips-21', 10, 2, 'День 10 — Кор (сила)', 'Пресс · Талия',
 '[{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30 сек"},{"name":"Наклоны в стороны","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"22"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"20"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('waist-hips-21', 11, 2, 'День 11 — Нижний пресс', 'Пресс · Низ',
 '[{"name":"Подъём ног лёжа","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"14"},{"name":"V-подъём","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"12"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('waist-hips-21', 12, 2, 'День 12 — Комплекс', 'Пресс · Бёдра',
 '[{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"18"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"}]'::jsonb),
('waist-hips-21', 13, 2, 'День 13 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Наклоны в стороны стоя","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка боков","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"40 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"}]'::jsonb),
('waist-hips-21', 14, 2, 'День 14 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"45 сек"},{"name":"Скрутки лёжа","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка боков","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),

-- НЕДЕЛЯ 3 (финальная)
('waist-hips-21', 15, 3, 'День 15 — Максимум косых', 'Пресс · Пик',
 '[{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"20"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"}]'::jsonb),
('waist-hips-21', 16, 3, 'День 16 — Финал бёдер', 'Бёдра · Ягодицы',
 '[{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Приведение ног лёжа","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"25"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"16"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"20"}]'::jsonb),
('waist-hips-21', 17, 3, 'День 17 — Силовой кор', 'Пресс · Максимум',
 '[{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"35 сек"},{"name":"Наклоны в стороны","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"25"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"22"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"}]'::jsonb),
('waist-hips-21', 18, 3, 'День 18 — Взрывной нижний', 'Пресс · Низ',
 '[{"name":"Подъём ног лёжа","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"16"},{"name":"V-подъём","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"14"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"}]'::jsonb),
('waist-hips-21', 19, 3, 'День 19 — Финальный комплекс', 'Пресс · Бёдра',
 '[{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Боковые скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"20"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"}]'::jsonb),
('waist-hips-21', 20, 3, 'День 20 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Наклоны в стороны стоя","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"45 сек"},{"name":"Растяжка боков","muscleGroup":"Пресс","defaultSets":2,"defaultReps":"45 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"}]'::jsonb),
('waist-hips-21', 21, 3, 'День 21 — Финал 21 дня', 'Пресс · Рекорд',
 '[{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"35"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"35"},{"name":"Боковая планка (лево)","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"},{"name":"Боковая планка (право)","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"}]'::jsonb),

-- ══════════════════════════════════════════════════════════════
-- SLIM-FLEXIBLE-21 · 5 тренировок/нед · Йога + Кардио
-- ══════════════════════════════════════════════════════════════

-- НЕДЕЛЯ 1
('slim-flexible-21', 1, 1, 'День 1 — Пробуждение тела', 'Гибкость · Кор',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":3,"defaultReps":"12"},{"name":"Поза собаки мордой вниз","muscleGroup":"Спина","defaultSets":3,"defaultReps":"30 сек"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25 сек"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('slim-flexible-21', 2, 1, 'День 2 — Лёгкое кардио', 'Кардио · Всё тело',
 '[{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"30 сек"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":2,"defaultReps":"8"}]'::jsonb),
('slim-flexible-21', 3, 1, 'День 3 — Йога-поток', 'Гибкость · Баланс',
 '[{"name":"Поза воина 1","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"},{"name":"Поза воина 2","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"},{"name":"Поза треугольника","muscleGroup":"Спина","defaultSets":2,"defaultReps":"30 сек"},{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":3,"defaultReps":"40 сек"}]'::jsonb),
('slim-flexible-21', 4, 1, 'День 4 — Тонус тела', 'Всё тело · Подтяжка',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25 сек"}]'::jsonb),
('slim-flexible-21', 5, 1, 'День 5 — Растяжка + кор', 'Гибкость · Пресс',
 '[{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"30 сек"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"18"},{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":3,"defaultReps":"30 сек"}]'::jsonb),
('slim-flexible-21', 6, 1, 'День 6 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"40 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"12"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"30 сек"}]'::jsonb),
('slim-flexible-21', 7, 1, 'День 7 — Отдых', 'Глубокое восстановление',
 '[{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"},{"name":"Поза бабочки","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"},{"name":"Наклоны вперёд сидя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),

-- НЕДЕЛЯ 2
('slim-flexible-21', 8, 2, 'День 8 — Йога-сила', 'Гибкость · Кор',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":3,"defaultReps":"14"},{"name":"Поза собаки мордой вниз","muscleGroup":"Спина","defaultSets":3,"defaultReps":"35 сек"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"30 сек"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('slim-flexible-21', 9, 2, 'День 9 — Кардио интенсив', 'Кардио · Всё тело',
 '[{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"35 сек"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"10"}]'::jsonb),
('slim-flexible-21', 10, 2, 'День 10 — Глубокий поток', 'Гибкость · Баланс',
 '[{"name":"Поза воина 1","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"35 сек"},{"name":"Поза воина 2","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"35 сек"},{"name":"Поза треугольника","muscleGroup":"Спина","defaultSets":3,"defaultReps":"35 сек"},{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":3,"defaultReps":"45 сек"}]'::jsonb),
('slim-flexible-21', 11, 2, 'День 11 — Тонус (прогресс)', 'Всё тело · Сила',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"12"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"18"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30 сек"}]'::jsonb),
('slim-flexible-21', 12, 2, 'День 12 — Кор и гибкость', 'Гибкость · Пресс',
 '[{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"40 сек"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"22"},{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":3,"defaultReps":"40 сек"}]'::jsonb),
('slim-flexible-21', 13, 2, 'День 13 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"45 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),
('slim-flexible-21', 14, 2, 'День 14 — Отдых', 'Глубокое восстановление',
 '[{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"},{"name":"Поза бабочки","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"50 сек"},{"name":"Наклоны вперёд сидя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"50 сек"}]'::jsonb),

-- НЕДЕЛЯ 3
('slim-flexible-21', 15, 3, 'День 15 — Финальный поток', 'Гибкость · Пик',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":4,"defaultReps":"15"},{"name":"Поза собаки мордой вниз","muscleGroup":"Спина","defaultSets":4,"defaultReps":"40 сек"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('slim-flexible-21', 16, 3, 'День 16 — Кардио-финал', 'Кардио · Взрыв',
 '[{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"40 сек"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"16"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"12"}]'::jsonb),
('slim-flexible-21', 17, 3, 'День 17 — Глубокий поток 2', 'Гибкость · Баланс',
 '[{"name":"Поза воина 1","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"40 сек"},{"name":"Поза воина 2","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"40 сек"},{"name":"Поза треугольника","muscleGroup":"Спина","defaultSets":3,"defaultReps":"40 сек"},{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":4,"defaultReps":"50 сек"}]'::jsonb),
('slim-flexible-21', 18, 3, 'День 18 — Силовой финал', 'Всё тело · Максимум',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"15"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"20"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"}]'::jsonb),
('slim-flexible-21', 19, 3, 'День 19 — Кор-финал', 'Гибкость · Пресс',
 '[{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"45 сек"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":4,"defaultReps":"45 сек"}]'::jsonb),
('slim-flexible-21', 20, 3, 'День 20 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"50 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"45 сек"}]'::jsonb),
('slim-flexible-21', 21, 3, 'День 21 — Финал 21 дня', 'Всё тело · Завершение',
 '[{"name":"Поза собаки мордой вниз","muscleGroup":"Спина","defaultSets":4,"defaultReps":"40 сек"},{"name":"Поза воина 1","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"40 сек"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"40 сек"},{"name":"Мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":3,"defaultReps":"60 сек"}]'::jsonb),

-- ══════════════════════════════════════════════════════════════
-- ANTICELLULITE-14 · 6 тренировок/нед · Взрывные серии
-- ══════════════════════════════════════════════════════════════

-- НЕДЕЛЯ 1
('anticellulite-14', 1, 1, 'День 1 — Плие и кик-бэки', 'Ноги · Ягодицы',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('anticellulite-14', 2, 1, 'День 2 — Прыжковые серии', 'Ноги · Кардио',
 '[{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"},{"name":"Прыжки со сменой ног","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"10"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"40 сек"}]'::jsonb),
('anticellulite-14', 3, 1, 'День 3 — Ягодицы + ноги', 'Ягодицы · Дренаж',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"16"},{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"14"}]'::jsonb),
('anticellulite-14', 4, 1, 'День 4 — Интенсив', 'Ноги · Взрыв',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"22"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"22"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"25"}]'::jsonb),
('anticellulite-14', 5, 1, 'День 5 — Кардио-блок', 'Кардио · Всё тело',
 '[{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"12"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30"},{"name":"Прыжки со сменой ног","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"40 сек"}]'::jsonb),
('anticellulite-14', 6, 1, 'День 6 — Комплекс', 'Ноги · Ягодицы',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"22"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"22"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"}]'::jsonb),
('anticellulite-14', 7, 1, 'День 7 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"},{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"}]'::jsonb),

-- НЕДЕЛЯ 2 (финальная)
('anticellulite-14', 8, 2, 'День 8 — Пик плие', 'Ноги · Максимум',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"25"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"30"}]'::jsonb),
('anticellulite-14', 9, 2, 'День 9 — Финальный взрыв', 'Кардио · Взрыв',
 '[{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"18"},{"name":"Прыжки со сменой ног","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"25"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"14"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"45 сек"}]'::jsonb),
('anticellulite-14', 10, 2, 'День 10 — Силовой финал', 'Ягодицы · Рекорд',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"},{"name":"Отведение ног назад","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"22"},{"name":"Выпады боковые","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"18"},{"name":"Мостик на одной ноге","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"16"}]'::jsonb),
('anticellulite-14', 11, 2, 'День 11 — Взрыв + сила', 'Ноги · Взрыв',
 '[{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":6,"defaultReps":"25"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":6,"defaultReps":"25"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"18"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"30"}]'::jsonb),
('anticellulite-14', 12, 2, 'День 12 — Кардио-финал', 'Кардио · Всё тело',
 '[{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":5,"defaultReps":"14"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"35"},{"name":"Прыжки со сменой ног","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"25"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":5,"defaultReps":"45 сек"}]'::jsonb),
('anticellulite-14', 13, 2, 'День 13 — Финальный комплекс', 'Ноги · Ягодицы',
 '[{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":6,"defaultReps":"28"},{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":6,"defaultReps":"25"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":6,"defaultReps":"25"},{"name":"Отведение ног лёжа на боку","muscleGroup":"Ягодицы","defaultSets":6,"defaultReps":"28"}]'::jsonb),
('anticellulite-14', 14, 2, 'День 14 — Финал 14 дней', 'Ноги · Ягодицы · Рекорд',
 '[{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"20"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"30"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"15"},{"name":"Пульсирующие приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"30"}]'::jsonb),

-- ══════════════════════════════════════════════════════════════
-- WOMENS-BODY-30 · 5 тренировок/нед · Силовые + кардио
-- ══════════════════════════════════════════════════════════════

-- НЕДЕЛЯ 1
('womens-body-30', 1, 1, 'День 1 — Верх тела', 'Руки · Грудь',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},{"name":"Отжимания узким хватом","muscleGroup":"Руки","defaultSets":3,"defaultReps":"8"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25 сек"},{"name":"Разведение рук","muscleGroup":"Плечи","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('womens-body-30', 2, 1, 'День 2 — Низ тела', 'Ноги · Ягодицы',
 '[{"name":"Приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('womens-body-30', 3, 1, 'День 3 — Кор', 'Пресс · Талия',
 '[{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25 сек"},{"name":"Боковая планка","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20 сек"}]'::jsonb),
('womens-body-30', 4, 1, 'День 4 — Кардио', 'Всё тело · Жиросжигание',
 '[{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"30 сек"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":3,"defaultReps":"8"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"20"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('womens-body-30', 5, 1, 'День 5 — Полное тело', 'Всё тело · Комплекс',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"15"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":3,"defaultReps":"20"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"15"}]'::jsonb),
('womens-body-30', 6, 1, 'День 6 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"12"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"30 сек"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"}]'::jsonb),
('womens-body-30', 7, 1, 'День 7 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"40 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"30 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"30 сек"}]'::jsonb),

-- НЕДЕЛЯ 2
('womens-body-30', 8, 2, 'День 8 — Верх (прогресс)', 'Руки · Грудь',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"12"},{"name":"Отжимания узким хватом","muscleGroup":"Руки","defaultSets":4,"defaultReps":"10"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30 сек"},{"name":"Разведение рук","muscleGroup":"Плечи","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('womens-body-30', 9, 2, 'День 9 — Низ (прогресс)', 'Ноги · Ягодицы',
 '[{"name":"Приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"14"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('womens-body-30', 10, 2, 'День 10 — Кор (сила)', 'Пресс · Талия',
 '[{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"18"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"30 сек"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"20"}]'::jsonb),
('womens-body-30', 11, 2, 'День 11 — Кардио (интенсив)', 'Всё тело · Жиросжигание',
 '[{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"35 сек"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"10"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":3,"defaultReps":"12"}]'::jsonb),
('womens-body-30', 12, 2, 'День 12 — Полное тело', 'Всё тело · Комплекс',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"12"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"22"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('womens-body-30', 13, 2, 'День 13 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"14"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"40 сек"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),
('womens-body-30', 14, 2, 'День 14 — Отдых', 'Лёгкая растяжка',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"45 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"40 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"40 сек"}]'::jsonb),

-- НЕДЕЛЯ 3
('womens-body-30', 15, 3, 'День 15 — Верх (сила)', 'Руки · Грудь',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"14"},{"name":"Отжимания узким хватом","muscleGroup":"Руки","defaultSets":4,"defaultReps":"12"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"},{"name":"Разведение рук","muscleGroup":"Плечи","defaultSets":4,"defaultReps":"20"},{"name":"Отжимания широким хватом","muscleGroup":"Грудь","defaultSets":3,"defaultReps":"10"}]'::jsonb),
('womens-body-30', 16, 3, 'День 16 — Низ (мощь)', 'Ноги · Ягодицы',
 '[{"name":"Приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"20"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"25"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"16"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"20"},{"name":"Приседания плие","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"18"}]'::jsonb),
('womens-body-30', 17, 3, 'День 17 — Кор (пик)', 'Пресс · Максимум',
 '[{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"20"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"28"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"35 сек"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"25"},{"name":"Подъём ног лёжа","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"14"}]'::jsonb),
('womens-body-30', 18, 3, 'День 18 — Кардио-взрыв', 'Всё тело · Взрыв',
 '[{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":5,"defaultReps":"12"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"28"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"40 сек"}]'::jsonb),
('womens-body-30', 19, 3, 'День 19 — Полное тело (сила)', 'Всё тело · Сила',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"14"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"20"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":4,"defaultReps":"25"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"20"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":3,"defaultReps":"25"}]'::jsonb),
('womens-body-30', 20, 3, 'День 20 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"45 сек"},{"name":"Наклоны вперёд стоя","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"45 сек"}]'::jsonb),
('womens-body-30', 21, 3, 'День 21 — Отдых', 'Глубокое восстановление',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"50 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"45 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"45 сек"}]'::jsonb),

-- НЕДЕЛЯ 4 (финальная)
('womens-body-30', 22, 4, 'День 22 — Верх (финал)', 'Руки · Грудь · Пик',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":5,"defaultReps":"15"},{"name":"Отжимания узким хватом","muscleGroup":"Руки","defaultSets":5,"defaultReps":"13"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"},{"name":"Разведение рук","muscleGroup":"Плечи","defaultSets":5,"defaultReps":"22"},{"name":"Отжимания широким хватом","muscleGroup":"Грудь","defaultSets":4,"defaultReps":"12"}]'::jsonb),
('womens-body-30', 23, 4, 'День 23 — Низ (финал)', 'Ноги · Ягодицы · Пик',
 '[{"name":"Приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"22"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"},{"name":"Выпады","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"16"},{"name":"Кик-бэки стоя","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"22"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":4,"defaultReps":"15"}]'::jsonb),
('womens-body-30', 24, 4, 'День 24 — Кор (финал)', 'Пресс · Рекорд',
 '[{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"22"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"},{"name":"Русские скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"28"},{"name":"Подъём ног лёжа","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"16"}]'::jsonb),
('womens-body-30', 25, 4, 'День 25 — Финальное кардио', 'Всё тело · Взрыв',
 '[{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":5,"defaultReps":"15"},{"name":"Скалолаз","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"30"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"18"},{"name":"Прыжки на месте","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"45 сек"}]'::jsonb),
('womens-body-30', 26, 4, 'День 26 — Силовой финал', 'Всё тело · Максимум',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":5,"defaultReps":"15"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"22"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"22"},{"name":"Велосипед","muscleGroup":"Пресс","defaultSets":4,"defaultReps":"28"}]'::jsonb),
('womens-body-30', 27, 4, 'День 27 — Отдых', 'Растяжка · Отдых',
 '[{"name":"Кошка-корова","muscleGroup":"Спина","defaultSets":2,"defaultReps":"15"},{"name":"Растяжка ягодиц лёжа","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"},{"name":"Поза голубя","muscleGroup":"Ягодицы","defaultSets":2,"defaultReps":"50 сек"}]'::jsonb),
('womens-body-30', 28, 4, 'День 28 — Отдых', 'Глубокое восстановление',
 '[{"name":"Поза ребёнка","muscleGroup":"Спина","defaultSets":2,"defaultReps":"50 сек"},{"name":"Скрутки лёжа","muscleGroup":"Спина","defaultSets":2,"defaultReps":"50 сек"},{"name":"Растяжка бедра","muscleGroup":"Ноги","defaultSets":2,"defaultReps":"50 сек"}]'::jsonb),
('womens-body-30', 29, 4, 'День 29 — Финальный комплекс', 'Всё тело · Перед финалом',
 '[{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":5,"defaultReps":"15"},{"name":"Приседания","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"22"},{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":4,"defaultReps":"12"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"40 сек"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"}]'::jsonb),
('womens-body-30', 30, 4, 'День 30 — Финал 30 дней', 'Всё тело · Рекорд',
 '[{"name":"Бёрпи","muscleGroup":"Всё тело","defaultSets":5,"defaultReps":"15"},{"name":"Отжимания","muscleGroup":"Грудь","defaultSets":5,"defaultReps":"15"},{"name":"Приседания с прыжком","muscleGroup":"Ноги","defaultSets":5,"defaultReps":"18"},{"name":"Ягодичный мостик","muscleGroup":"Ягодицы","defaultSets":5,"defaultReps":"28"},{"name":"Скручивания","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"22"},{"name":"Планка","muscleGroup":"Пресс","defaultSets":5,"defaultReps":"45 сек"}]'::jsonb);
