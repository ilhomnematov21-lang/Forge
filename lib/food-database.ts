export interface FoodItem {
  name: string;
  nameEn: string;
  calories_100g: number;
  protein_100g: number;
  fat_100g: number;
  carbs_100g: number;
  category: string;
  categoryEn: string;
}

export const FOOD_DATABASE: FoodItem[] = [
  // ── Мясо и птица ──────────────────────────────────────────────────────────
  { name: "Куриная грудка варёная",       nameEn: "Chicken breast, boiled",       calories_100g: 165, protein_100g: 31.0, fat_100g: 3.6,  carbs_100g: 0.0,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Куриная грудка жареная",       nameEn: "Chicken breast, fried",        calories_100g: 197, protein_100g: 29.8, fat_100g: 8.1,  carbs_100g: 0.4,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Куриное бедро варёное",        nameEn: "Chicken thigh, boiled",        calories_100g: 215, protein_100g: 21.3, fat_100g: 13.6, carbs_100g: 0.1,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Куриное яйцо варёное",         nameEn: "Chicken egg, boiled",          calories_100g: 155, protein_100g: 12.6, fat_100g: 10.6, carbs_100g: 1.1,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Говядина варёная",             nameEn: "Beef, boiled",                 calories_100g: 254, protein_100g: 25.8, fat_100g: 16.8, carbs_100g: 0.0,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Говяжий фарш жареный",         nameEn: "Ground beef, fried",           calories_100g: 218, protein_100g: 24.2, fat_100g: 13.1, carbs_100g: 0.0,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Свинина жареная",              nameEn: "Pork, fried",                  calories_100g: 294, protein_100g: 23.0, fat_100g: 21.0, carbs_100g: 0.0,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Индейка варёная",              nameEn: "Turkey, boiled",               calories_100g: 195, protein_100g: 28.6, fat_100g: 8.3,  carbs_100g: 0.0,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Сосиски молочные",             nameEn: "Milk frankfurters",            calories_100g: 266, protein_100g: 12.4, fat_100g: 22.8, carbs_100g: 1.4,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Колбаса Докторская",           nameEn: "Doktorskaya sausage",          calories_100g: 257, protein_100g: 13.0, fat_100g: 22.0, carbs_100g: 2.7,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },
  { name: "Котлеты домашние",             nameEn: "Homemade patties",             calories_100g: 220, protein_100g: 16.2, fat_100g: 15.0, carbs_100g: 8.4,  category: "Мясо и птица", categoryEn: "Meat & Poultry" },

  // ── Рыба и морепродукты ────────────────────────────────────────────────────
  { name: "Лосось жареный",               nameEn: "Salmon, fried",                calories_100g: 206, protein_100g: 25.0, fat_100g: 11.0, carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Тунец в воде (консерва)",      nameEn: "Tuna in water (canned)",       calories_100g: 96,  protein_100g: 22.0, fat_100g: 0.8,  carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Минтай варёный",               nameEn: "Pollock, boiled",              calories_100g: 79,  protein_100g: 17.6, fat_100g: 0.9,  carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Скумбрия запечённая",          nameEn: "Mackerel, baked",              calories_100g: 221, protein_100g: 20.3, fat_100g: 15.3, carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Треска варёная",               nameEn: "Cod, boiled",                  calories_100g: 78,  protein_100g: 17.8, fat_100g: 0.6,  carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Сёмга слабосолёная",           nameEn: "Salmon, lightly salted",       calories_100g: 202, protein_100g: 22.5, fat_100g: 12.5, carbs_100g: 0.0,  category: "Рыба", categoryEn: "Fish & Seafood" },
  { name: "Креветки варёные",             nameEn: "Shrimp, boiled",               calories_100g: 99,  protein_100g: 20.9, fat_100g: 1.1,  carbs_100g: 0.9,  category: "Рыба", categoryEn: "Fish & Seafood" },

  // ── Молочные продукты ──────────────────────────────────────────────────────
  { name: "Молоко 2.5%",                  nameEn: "Milk 2.5%",                    calories_100g: 52,  protein_100g: 2.8,  fat_100g: 2.5,  carbs_100g: 4.7,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Молоко 3.2%",                  nameEn: "Milk 3.2%",                    calories_100g: 58,  protein_100g: 2.9,  fat_100g: 3.2,  carbs_100g: 4.7,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Кефир 1%",                     nameEn: "Kefir 1%",                     calories_100g: 40,  protein_100g: 2.8,  fat_100g: 1.0,  carbs_100g: 4.0,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Творог 5%",                    nameEn: "Cottage cheese 5%",            calories_100g: 121, protein_100g: 17.2, fat_100g: 5.0,  carbs_100g: 1.8,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Творог 0%",                    nameEn: "Cottage cheese 0%",            calories_100g: 71,  protein_100g: 16.5, fat_100g: 0.0,  carbs_100g: 1.3,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Творог 9%",                    nameEn: "Cottage cheese 9%",            calories_100g: 159, protein_100g: 16.7, fat_100g: 9.0,  carbs_100g: 2.0,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Сыр российский",               nameEn: "Russian cheese",               calories_100g: 364, protein_100g: 23.2, fat_100g: 29.5, carbs_100g: 0.3,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Сыр моцарелла",               nameEn: "Mozzarella cheese",            calories_100g: 280, protein_100g: 18.0, fat_100g: 22.0, carbs_100g: 2.2,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Сметана 15%",                  nameEn: "Sour cream 15%",               calories_100g: 160, protein_100g: 2.6,  fat_100g: 15.0, carbs_100g: 3.0,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Йогурт натуральный 2%",        nameEn: "Natural yogurt 2%",            calories_100g: 60,  protein_100g: 4.3,  fat_100g: 2.0,  carbs_100g: 6.0,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Ряженка 4%",                   nameEn: "Ryazhenka 4%",                 calories_100g: 67,  protein_100g: 2.8,  fat_100g: 4.0,  carbs_100g: 4.2,  category: "Молочные", categoryEn: "Dairy" },

  // ── Крупы ─────────────────────────────────────────────────────────────────
  { name: "Гречка варёная",               nameEn: "Buckwheat, cooked",            calories_100g: 110, protein_100g: 4.2,  fat_100g: 1.1,  carbs_100g: 21.2, category: "Крупы", categoryEn: "Grains" },
  { name: "Овсянка на воде",              nameEn: "Oatmeal on water",             calories_100g: 84,  protein_100g: 3.0,  fat_100g: 1.7,  carbs_100g: 15.0, category: "Крупы", categoryEn: "Grains" },
  { name: "Овсянка на молоке",            nameEn: "Oatmeal on milk",              calories_100g: 102, protein_100g: 3.5,  fat_100g: 2.8,  carbs_100g: 16.5, category: "Крупы", categoryEn: "Grains" },
  { name: "Рис белый варёный",            nameEn: "White rice, cooked",           calories_100g: 130, protein_100g: 2.7,  fat_100g: 0.3,  carbs_100g: 28.2, category: "Крупы", categoryEn: "Grains" },
  { name: "Рис бурый варёный",            nameEn: "Brown rice, cooked",           calories_100g: 112, protein_100g: 2.6,  fat_100g: 0.9,  carbs_100g: 23.5, category: "Крупы", categoryEn: "Grains" },
  { name: "Перловка варёная",             nameEn: "Pearl barley, cooked",         calories_100g: 109, protein_100g: 3.6,  fat_100g: 0.4,  carbs_100g: 22.2, category: "Крупы", categoryEn: "Grains" },
  { name: "Пшено варёное",                nameEn: "Millet, cooked",               calories_100g: 119, protein_100g: 3.1,  fat_100g: 0.7,  carbs_100g: 25.8, category: "Крупы", categoryEn: "Grains" },
  { name: "Кукурузная крупа варёная",     nameEn: "Corn grits, cooked",           calories_100g: 86,  protein_100g: 2.5,  fat_100g: 0.5,  carbs_100g: 18.6, category: "Крупы", categoryEn: "Grains" },
  { name: "Мюсли с орехами",              nameEn: "Muesli with nuts",             calories_100g: 398, protein_100g: 8.5,  fat_100g: 9.5,  carbs_100g: 68.0, category: "Крупы", categoryEn: "Grains" },
  { name: "Хлопья кукурузные Kellogg's",  nameEn: "Kellogg's Corn Flakes",        calories_100g: 371, protein_100g: 6.7,  fat_100g: 0.9,  carbs_100g: 84.0, category: "Крупы", categoryEn: "Grains" },
  { name: "Granola с мёдом",              nameEn: "Granola with honey",           calories_100g: 421, protein_100g: 8.0,  fat_100g: 14.0, carbs_100g: 67.0, category: "Крупы", categoryEn: "Grains" },
  { name: "Геркулес Myllyn Paras",        nameEn: "Myllyn Paras oats",            calories_100g: 352, protein_100g: 12.5, fat_100g: 6.0,  carbs_100g: 59.5, category: "Крупы", categoryEn: "Grains" },

  // ── Хлеб и выпечка ────────────────────────────────────────────────────────
  { name: "Хлеб белый пшеничный",         nameEn: "White wheat bread",            calories_100g: 265, protein_100g: 7.7,  fat_100g: 3.2,  carbs_100g: 51.4, category: "Хлеб", categoryEn: "Bread" },
  { name: "Хлеб чёрный ржаной",           nameEn: "Dark rye bread",               calories_100g: 201, protein_100g: 6.8,  fat_100g: 1.3,  carbs_100g: 40.7, category: "Хлеб", categoryEn: "Bread" },
  { name: "Хлеб цельнозерновой",          nameEn: "Whole grain bread",            calories_100g: 248, protein_100g: 9.0,  fat_100g: 3.8,  carbs_100g: 46.2, category: "Хлеб", categoryEn: "Bread" },
  { name: "Батон нарезной",               nameEn: "Sliced white loaf",            calories_100g: 266, protein_100g: 8.0,  fat_100g: 3.3,  carbs_100g: 51.0, category: "Хлеб", categoryEn: "Bread" },
  { name: "Лаваш тонкий",                 nameEn: "Thin lavash (flatbread)",      calories_100g: 277, protein_100g: 9.1,  fat_100g: 1.1,  carbs_100g: 57.0, category: "Хлеб", categoryEn: "Bread" },

  // ── Макароны ──────────────────────────────────────────────────────────────
  { name: "Макароны варёные",             nameEn: "Pasta, cooked",                calories_100g: 158, protein_100g: 5.5,  fat_100g: 0.9,  carbs_100g: 32.0, category: "Макароны", categoryEn: "Pasta" },
  { name: "Спагетти варёные",             nameEn: "Spaghetti, cooked",            calories_100g: 157, protein_100g: 5.8,  fat_100g: 0.9,  carbs_100g: 31.3, category: "Макароны", categoryEn: "Pasta" },
  { name: "Гречневая лапша варёная",      nameEn: "Buckwheat noodles, cooked",    calories_100g: 99,  protein_100g: 5.1,  fat_100g: 0.2,  carbs_100g: 21.4, category: "Макароны", categoryEn: "Pasta" },

  // ── Овощи ─────────────────────────────────────────────────────────────────
  { name: "Картофель варёный",            nameEn: "Potato, boiled",               calories_100g: 86,  protein_100g: 2.0,  fat_100g: 0.1,  carbs_100g: 20.0, category: "Овощи", categoryEn: "Vegetables" },
  { name: "Картофель жареный",            nameEn: "Potato, fried",                calories_100g: 192, protein_100g: 2.8,  fat_100g: 9.5,  carbs_100g: 26.0, category: "Овощи", categoryEn: "Vegetables" },
  { name: "Морковь сырая",                nameEn: "Carrot, raw",                  calories_100g: 41,  protein_100g: 0.9,  fat_100g: 0.2,  carbs_100g: 9.6,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Огурец свежий",                nameEn: "Cucumber, fresh",              calories_100g: 15,  protein_100g: 0.7,  fat_100g: 0.1,  carbs_100g: 2.5,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Помидор свежий",               nameEn: "Tomato, fresh",                calories_100g: 20,  protein_100g: 0.9,  fat_100g: 0.2,  carbs_100g: 3.7,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Капуста белокочанная",         nameEn: "White cabbage",                calories_100g: 28,  protein_100g: 1.8,  fat_100g: 0.1,  carbs_100g: 6.8,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Лук репчатый",                 nameEn: "Onion",                        calories_100g: 41,  protein_100g: 1.4,  fat_100g: 0.2,  carbs_100g: 9.5,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Перец болгарский",             nameEn: "Bell pepper",                  calories_100g: 27,  protein_100g: 1.0,  fat_100g: 0.3,  carbs_100g: 5.7,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Брокколи варёная",             nameEn: "Broccoli, boiled",             calories_100g: 35,  protein_100g: 2.8,  fat_100g: 0.4,  carbs_100g: 7.2,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Шпинат свежий",               nameEn: "Spinach, fresh",               calories_100g: 23,  protein_100g: 2.9,  fat_100g: 0.4,  carbs_100g: 3.6,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Свёкла варёная",               nameEn: "Beetroot, boiled",             calories_100g: 49,  protein_100g: 1.9,  fat_100g: 0.2,  carbs_100g: 11.8, category: "Овощи", categoryEn: "Vegetables" },
  { name: "Кабачок варёный",              nameEn: "Zucchini, boiled",             calories_100g: 24,  protein_100g: 0.8,  fat_100g: 0.1,  carbs_100g: 5.0,  category: "Овощи", categoryEn: "Vegetables" },
  { name: "Чеснок",                       nameEn: "Garlic",                       calories_100g: 149, protein_100g: 6.4,  fat_100g: 0.5,  carbs_100g: 33.1, category: "Овощи", categoryEn: "Vegetables" },

  // ── Фрукты и ягоды ────────────────────────────────────────────────────────
  { name: "Яблоко",                       nameEn: "Apple",                        calories_100g: 52,  protein_100g: 0.3,  fat_100g: 0.2,  carbs_100g: 13.8, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Банан",                        nameEn: "Banana",                       calories_100g: 89,  protein_100g: 1.1,  fat_100g: 0.3,  carbs_100g: 22.8, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Апельсин",                     nameEn: "Orange",                       calories_100g: 47,  protein_100g: 0.9,  fat_100g: 0.1,  carbs_100g: 11.8, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Груша",                        nameEn: "Pear",                         calories_100g: 57,  protein_100g: 0.4,  fat_100g: 0.1,  carbs_100g: 15.5, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Виноград",                     nameEn: "Grapes",                       calories_100g: 67,  protein_100g: 0.6,  fat_100g: 0.2,  carbs_100g: 17.2, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Клубника",                     nameEn: "Strawberry",                   calories_100g: 33,  protein_100g: 0.7,  fat_100g: 0.3,  carbs_100g: 7.7,  category: "Фрукты", categoryEn: "Fruits" },
  { name: "Арбуз",                        nameEn: "Watermelon",                   calories_100g: 30,  protein_100g: 0.6,  fat_100g: 0.1,  carbs_100g: 7.6,  category: "Фрукты", categoryEn: "Fruits" },
  { name: "Мандарин",                     nameEn: "Tangerine",                    calories_100g: 53,  protein_100g: 0.8,  fat_100g: 0.2,  carbs_100g: 13.3, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Персик",                       nameEn: "Peach",                        calories_100g: 39,  protein_100g: 0.9,  fat_100g: 0.1,  carbs_100g: 9.5,  category: "Фрукты", categoryEn: "Fruits" },
  { name: "Слива",                        nameEn: "Plum",                         calories_100g: 46,  protein_100g: 0.7,  fat_100g: 0.3,  carbs_100g: 11.4, category: "Фрукты", categoryEn: "Fruits" },
  { name: "Черника",                      nameEn: "Blueberry",                    calories_100g: 57,  protein_100g: 0.7,  fat_100g: 0.3,  carbs_100g: 14.5, category: "Фрукты", categoryEn: "Fruits" },

  // ── Орехи и семена ────────────────────────────────────────────────────────
  { name: "Миндаль",                      nameEn: "Almonds",                      calories_100g: 576, protein_100g: 21.2, fat_100g: 49.4, carbs_100g: 21.6, category: "Орехи", categoryEn: "Nuts & Seeds" },
  { name: "Грецкий орех",                 nameEn: "Walnut",                       calories_100g: 654, protein_100g: 15.2, fat_100g: 65.2, carbs_100g: 13.7, category: "Орехи", categoryEn: "Nuts & Seeds" },
  { name: "Семена подсолнечника",         nameEn: "Sunflower seeds",              calories_100g: 584, protein_100g: 20.8, fat_100g: 51.5, carbs_100g: 20.0, category: "Орехи", categoryEn: "Nuts & Seeds" },
  { name: "Арахис жареный",               nameEn: "Peanuts, roasted",             calories_100g: 567, protein_100g: 25.8, fat_100g: 49.2, carbs_100g: 16.1, category: "Орехи", categoryEn: "Nuts & Seeds" },
  { name: "Кешью",                        nameEn: "Cashews",                      calories_100g: 553, protein_100g: 18.2, fat_100g: 43.9, carbs_100g: 30.2, category: "Орехи", categoryEn: "Nuts & Seeds" },

  // ── Масла ─────────────────────────────────────────────────────────────────
  { name: "Масло сливочное",              nameEn: "Butter",                       calories_100g: 717, protein_100g: 0.9,  fat_100g: 81.1, carbs_100g: 0.1,  category: "Масла", categoryEn: "Oils" },
  { name: "Масло подсолнечное",           nameEn: "Sunflower oil",                calories_100g: 899, protein_100g: 0.0,  fat_100g: 99.9, carbs_100g: 0.0,  category: "Масла", categoryEn: "Oils" },
  { name: "Оливковое масло",              nameEn: "Olive oil",                    calories_100g: 884, protein_100g: 0.0,  fat_100g: 100.0,carbs_100g: 0.0,  category: "Масла", categoryEn: "Oils" },

  // ── Соусы ─────────────────────────────────────────────────────────────────
  { name: "Майонез",                      nameEn: "Mayonnaise",                   calories_100g: 680, protein_100g: 2.4,  fat_100g: 74.0, carbs_100g: 2.6,  category: "Соусы", categoryEn: "Sauces" },
  { name: "Кетчуп",                       nameEn: "Ketchup",                      calories_100g: 93,  protein_100g: 1.8,  fat_100g: 0.1,  carbs_100g: 23.0, category: "Соусы", categoryEn: "Sauces" },
  { name: "Соевый соус",                  nameEn: "Soy sauce",                    calories_100g: 53,  protein_100g: 5.6,  fat_100g: 0.1,  carbs_100g: 7.0,  category: "Соусы", categoryEn: "Sauces" },
  { name: "Горчица",                      nameEn: "Mustard",                      calories_100g: 143, protein_100g: 9.9,  fat_100g: 6.4,  carbs_100g: 14.3, category: "Соусы", categoryEn: "Sauces" },

  // ── Готовые блюда ─────────────────────────────────────────────────────────
  { name: "Борщ с мясом",                 nameEn: "Borscht with meat",            calories_100g: 50,  protein_100g: 3.0,  fat_100g: 2.0,  carbs_100g: 5.0,  category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Пельмени варёные",             nameEn: "Pelmeni (dumplings), boiled",  calories_100g: 275, protein_100g: 11.9, fat_100g: 13.9, carbs_100g: 25.4, category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Вареники с картошкой",         nameEn: "Varenyky with potato",         calories_100g: 190, protein_100g: 5.8,  fat_100g: 4.1,  carbs_100g: 32.1, category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Солянка",                      nameEn: "Solyanka soup",                calories_100g: 47,  protein_100g: 3.9,  fat_100g: 2.5,  carbs_100g: 2.2,  category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Окрошка",                      nameEn: "Okroshka (cold soup)",         calories_100g: 38,  protein_100g: 2.1,  fat_100g: 1.7,  carbs_100g: 4.1,  category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Блины",                        nameEn: "Blini (pancakes)",             calories_100g: 233, protein_100g: 6.1,  fat_100g: 12.3, carbs_100g: 26.2, category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Омлет",                        nameEn: "Omelette",                     calories_100g: 184, protein_100g: 9.5,  fat_100g: 15.4, carbs_100g: 2.3,  category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Яичница глазунья",             nameEn: "Fried eggs (sunny-side up)",   calories_100g: 192, protein_100g: 13.0, fat_100g: 15.3, carbs_100g: 0.7,  category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Плов с говядиной",             nameEn: "Plov (pilaf) with beef",       calories_100g: 222, protein_100g: 8.4,  fat_100g: 9.5,  carbs_100g: 26.9, category: "Готовые блюда", categoryEn: "Prepared Meals" },
  { name: "Гречка с курицей",             nameEn: "Buckwheat with chicken",       calories_100g: 130, protein_100g: 12.0, fat_100g: 3.5,  carbs_100g: 14.0, category: "Готовые блюда", categoryEn: "Prepared Meals" },

  // ── Напитки ───────────────────────────────────────────────────────────────
  { name: "Кофе чёрный",                  nameEn: "Black coffee",                 calories_100g: 2,   protein_100g: 0.3,  fat_100g: 0.0,  carbs_100g: 0.0,  category: "Напитки", categoryEn: "Drinks" },
  { name: "Кофе с молоком",               nameEn: "Coffee with milk",             calories_100g: 22,  protein_100g: 0.8,  fat_100g: 1.0,  carbs_100g: 2.5,  category: "Напитки", categoryEn: "Drinks" },
  { name: "Чай без сахара",               nameEn: "Tea, unsweetened",             calories_100g: 1,   protein_100g: 0.0,  fat_100g: 0.0,  carbs_100g: 0.3,  category: "Напитки", categoryEn: "Drinks" },
  { name: "Апельсиновый сок",             nameEn: "Orange juice",                 calories_100g: 45,  protein_100g: 0.7,  fat_100g: 0.2,  carbs_100g: 10.4, category: "Напитки", categoryEn: "Drinks" },
  { name: "Red Bull (250мл)",             nameEn: "Red Bull (250ml)",             calories_100g: 45,  protein_100g: 0.4,  fat_100g: 0.0,  carbs_100g: 11.0, category: "Напитки", categoryEn: "Drinks" },
  { name: "Coca-Cola",                    nameEn: "Coca-Cola",                    calories_100g: 42,  protein_100g: 0.0,  fat_100g: 0.0,  carbs_100g: 10.6, category: "Напитки", categoryEn: "Drinks" },
  { name: "Coca-Cola Zero",               nameEn: "Coca-Cola Zero",               calories_100g: 1,   protein_100g: 0.0,  fat_100g: 0.0,  carbs_100g: 0.1,  category: "Напитки", categoryEn: "Drinks" },
  { name: "Протеиновый коктейль (шейк)",  nameEn: "Protein shake",                calories_100g: 60,  protein_100g: 8.0,  fat_100g: 1.5,  carbs_100g: 5.0,  category: "Напитки", categoryEn: "Drinks" },

  // ── Сладости и снеки ──────────────────────────────────────────────────────
  { name: "Шоколад молочный",             nameEn: "Milk chocolate",               calories_100g: 535, protein_100g: 6.9,  fat_100g: 29.7, carbs_100g: 60.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Шоколад горький 70%",          nameEn: "Dark chocolate 70%",           calories_100g: 539, protein_100g: 8.0,  fat_100g: 35.4, carbs_100g: 52.6, category: "Снеки", categoryEn: "Snacks" },
  { name: "Мёд",                          nameEn: "Honey",                        calories_100g: 304, protein_100g: 0.3,  fat_100g: 0.0,  carbs_100g: 82.4, category: "Снеки", categoryEn: "Snacks" },
  { name: "Протеиновый батончик",         nameEn: "Protein bar",                  calories_100g: 350, protein_100g: 30.0, fat_100g: 12.0, carbs_100g: 35.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Мороженое пломбир",            nameEn: "Plombir ice cream",            calories_100g: 227, protein_100g: 3.5,  fat_100g: 12.0, carbs_100g: 27.5, category: "Снеки", categoryEn: "Snacks" },
  { name: "Сухарики ржаные",              nameEn: "Rye croutons",                 calories_100g: 331, protein_100g: 8.7,  fat_100g: 3.5,  carbs_100g: 68.5, category: "Снеки", categoryEn: "Snacks" },
  { name: "Чипсы Lay's классические",     nameEn: "Lay's Classic chips",          calories_100g: 536, protein_100g: 6.5,  fat_100g: 30.0, carbs_100g: 60.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Печенье Oreo",                 nameEn: "Oreo cookies",                 calories_100g: 471, protein_100g: 5.0,  fat_100g: 20.0, carbs_100g: 68.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Шоколад Milka молочный",       nameEn: "Milka milk chocolate",         calories_100g: 534, protein_100g: 7.0,  fat_100g: 30.0, carbs_100g: 60.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Батончик Snickers",            nameEn: "Snickers bar",                 calories_100g: 488, protein_100g: 7.7,  fat_100g: 21.3, carbs_100g: 67.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Батончик KitKat",              nameEn: "KitKat bar",                   calories_100g: 506, protein_100g: 6.1,  fat_100g: 25.6, carbs_100g: 65.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Печенье Юбилейное",            nameEn: "Yubileynoe cookies",           calories_100g: 435, protein_100g: 7.5,  fat_100g: 13.0, carbs_100g: 72.0, category: "Снеки", categoryEn: "Snacks" },
  { name: "Зефир",                        nameEn: "Zefir (marshmallow)",          calories_100g: 299, protein_100g: 0.8,  fat_100g: 0.1,  carbs_100g: 76.6, category: "Снеки", categoryEn: "Snacks" },
  { name: "Мармелад",                     nameEn: "Marmalade",                    calories_100g: 321, protein_100g: 1.0,  fat_100g: 0.5,  carbs_100g: 79.4, category: "Снеки", categoryEn: "Snacks" },

  // ── Брендовые молочные ────────────────────────────────────────────────────
  { name: "Йогурт Activia натуральный",   nameEn: "Activia natural yogurt",       calories_100g: 66,  protein_100g: 4.4,  fat_100g: 3.2,  carbs_100g: 5.1,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Творожок Danone Danissimo",     nameEn: "Danone Danissimo quark",       calories_100g: 134, protein_100g: 7.0,  fat_100g: 7.5,  carbs_100g: 10.0, category: "Молочные", categoryEn: "Dairy" },
  { name: "Йогурт Chobani Greek",         nameEn: "Chobani Greek yogurt",         calories_100g: 59,  protein_100g: 10.0, fat_100g: 0.0,  carbs_100g: 3.6,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Творог Простоквашино 5%",      nameEn: "Prostokvashino cottage 5%",    calories_100g: 121, protein_100g: 16.5, fat_100g: 5.0,  carbs_100g: 3.0,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Кефир Простоквашино 1%",       nameEn: "Prostokvashino kefir 1%",      calories_100g: 40,  protein_100g: 3.0,  fat_100g: 1.0,  carbs_100g: 4.1,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Молоко Домик в деревне 2.5%",  nameEn: "Domik v Derevne milk 2.5%",   calories_100g: 52,  protein_100g: 2.8,  fat_100g: 2.5,  carbs_100g: 4.7,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Сыр Hochland сливочный",       nameEn: "Hochland cream cheese",        calories_100g: 250, protein_100g: 6.0,  fat_100g: 23.0, carbs_100g: 4.5,  category: "Молочные", categoryEn: "Dairy" },
  { name: "Сыр Oltermanni 17%",           nameEn: "Oltermanni cheese 17%",        calories_100g: 271, protein_100g: 26.0, fat_100g: 17.0, carbs_100g: 0.0,  category: "Молочные", categoryEn: "Dairy" },

  // ── Фастфуд ───────────────────────────────────────────────────────────────
  { name: "McDonald's Биг Мак",           nameEn: "McDonald's Big Mac",           calories_100g: 247, protein_100g: 12.2, fat_100g: 13.0, carbs_100g: 23.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "McDonald's Картофель фри (M)", nameEn: "McDonald's Fries (M)",         calories_100g: 323, protein_100g: 3.4,  fat_100g: 15.0, carbs_100g: 43.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "McDonald's Чикен Бургер",      nameEn: "McDonald's Chicken Burger",    calories_100g: 218, protein_100g: 11.0, fat_100g: 8.5,  carbs_100g: 25.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "KFC Крылышки (1 шт ~50г)",     nameEn: "KFC Wings (1 pc ~50g)",        calories_100g: 260, protein_100g: 18.0, fat_100g: 15.0, carbs_100g: 14.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "Шаурма",                       nameEn: "Shawarma",                     calories_100g: 215, protein_100g: 9.0,  fat_100g: 11.0, carbs_100g: 22.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "Пицца Маргарита",              nameEn: "Pizza Margherita",             calories_100g: 250, protein_100g: 10.0, fat_100g: 10.0, carbs_100g: 31.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "Роллы Калифорния",             nameEn: "California rolls",             calories_100g: 175, protein_100g: 6.9,  fat_100g: 5.7,  carbs_100g: 24.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "Суши с лососем (1 шт ~20г)",   nameEn: "Salmon sushi (1 pc ~20g)",     calories_100g: 149, protein_100g: 8.0,  fat_100g: 3.5,  carbs_100g: 22.0, category: "Фастфуд", categoryEn: "Fast Food" },
  { name: "Хот-дог",                      nameEn: "Hot dog",                      calories_100g: 290, protein_100g: 11.5, fat_100g: 17.0, carbs_100g: 26.0, category: "Фастфуд", categoryEn: "Fast Food" },

  // ── Спортивное питание ────────────────────────────────────────────────────
  { name: "Протеин Whey (1 мерная)",      nameEn: "Whey protein (1 scoop)",       calories_100g: 380, protein_100g: 75.0, fat_100g: 5.0,  carbs_100g: 12.0, category: "Спортпит", categoryEn: "Sports Nutrition" },
  { name: "Протеин казеин",               nameEn: "Casein protein",               calories_100g: 360, protein_100g: 80.0, fat_100g: 2.0,  carbs_100g: 9.0,  category: "Спортпит", categoryEn: "Sports Nutrition" },
  { name: "Гейнер",                       nameEn: "Mass gainer",                  calories_100g: 380, protein_100g: 25.0, fat_100g: 3.0,  carbs_100g: 65.0, category: "Спортпит", categoryEn: "Sports Nutrition" },
  { name: "BCAA порошок",                 nameEn: "BCAA powder",                  calories_100g: 360, protein_100g: 83.0, fat_100g: 0.0,  carbs_100g: 3.0,  category: "Спортпит", categoryEn: "Sports Nutrition" },
  { name: "Арахисовая паста",             nameEn: "Peanut butter",                calories_100g: 588, protein_100g: 25.0, fat_100g: 50.0, carbs_100g: 20.0, category: "Спортпит", categoryEn: "Sports Nutrition" },
  { name: "Творог с бананом",             nameEn: "Cottage cheese with banana",   calories_100g: 108, protein_100g: 11.0, fat_100g: 2.0,  carbs_100g: 13.0, category: "Спортпит", categoryEn: "Sports Nutrition" },
];

export const CATEGORIES = [...new Set(FOOD_DATABASE.map((f) => f.category))];
export const CATEGORIES_EN = [...new Set(FOOD_DATABASE.map((f) => f.categoryEn))];

export function getDisplayName(item: FoodItem, lang: string): string {
  return lang === "en" ? item.nameEn : item.name;
}

export function getDisplayCategory(item: FoodItem, lang: string): string {
  return lang === "en" ? item.categoryEn : item.category;
}

export function searchLocal(query: string, lang?: string): FoodItem[] {
  if (!query.trim()) return FOOD_DATABASE;
  const q = query.toLowerCase();
  return FOOD_DATABASE.filter((f) => {
    if (lang === "en") {
      return f.nameEn.toLowerCase().includes(q) || f.categoryEn.toLowerCase().includes(q);
    }
    return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
  });
}
