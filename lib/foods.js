// Per 100 g (ml for milk), raw/uncooked weight. Nutrition and rupee prices are approximate
// and should be checked against your local market.
// [name, kcal, protein, carbs, fat, rupees, kind, allergens, unitGrams, unitName]
const RAW = {
  rice:        ['Rice (raw)',            356, 7.9, 78, 0.5, 6,  'vegan', []],
  atta:        ['Whole wheat atta',      340, 12, 70, 1.7, 4.5, 'vegan', ['gluten'], 30, 'roti'],
  oats:        ['Rolled oats',           389, 13, 66, 7,   18,  'vegan', ['gluten']],
  poha:        ['Poha',                  350, 7,  77, 1,   8,   'vegan', []],
  ragi:        ['Ragi flour',            328, 7,  72, 1.3, 7,   'vegan', []],
  bread:       ['Brown bread',           250, 9,  46, 3,   12,  'vegan', ['gluten'], 30, 'slice'],
  potato:      ['Potato',                77,  2,  17, 0.1, 3,   'vegan', []],
  toorDal:     ['Toor dal (raw)',        343, 22, 62, 1.5, 16,  'vegan', []],
  moongDal:    ['Moong dal (raw)',       348, 24, 60, 1.2, 14,  'vegan', []],
  chana:       ['Chickpeas (raw)',       364, 19, 61, 6,   11,  'vegan', []],
  rajma:       ['Rajma (raw)',           333, 24, 60, 0.8, 16,  'vegan', []],
  sprouts:     ['Moong sprouts',         100, 7,  18, 0.5, 8,   'vegan', []],
  roastedChana:['Roasted chana',         369, 20, 58, 6,   14,  'vegan', []],
  soya:        ['Soya chunks (dry)',     345, 52, 33, 0.5, 18,  'vegan', ['soy']],
  tofu:        ['Tofu',                  100, 11, 2,  5.5, 30,  'vegan', ['soy']],
  paneer:      ['Paneer',                290, 18, 4,  23,  42,  'veg',   ['dairy']],
  curd:        ['Curd (dahi)',           62,  3.5, 4.7, 3.3, 8, 'veg',   ['dairy']],
  milk:        ['Toned milk',       60,  3.2, 4.8, 3,  6,  'veg',   ['dairy']],
  egg:         ['Whole egg',             143, 12.6, 0.7, 9.5, 14, 'egg', ['egg'], 50, 'egg'],
  eggWhite:    ['Egg white',             52,  11, 0.7, 0.2, 18, 'egg',   ['egg'], 33, 'egg white'],
  chicken:     ['Chicken breast (raw)',  120, 23, 0,  2.6, 32,  'nonveg', []],
  fish:        ['Rohu fish (raw)',       100, 17, 0,  3,   28,  'nonveg', ['fish']],
  banana:      ['Banana',                89,  1.1, 23, 0.3, 6,  'vegan', [], 100, 'banana'],
  apple:       ['Apple or guava',        52,  0.5, 14, 0.2, 12, 'vegan', [], 150, 'fruit'],
  peanuts:     ['Peanuts',               567, 26, 16, 49,  15,  'vegan', ['nuts']],
  almonds:     ['Almonds',               579, 21, 22, 50,  90,  'vegan', ['nuts']],
  flax:        ['Flax seeds',            534, 18, 29, 42,  20,  'vegan', []],
  oil:         ['Cooking oil',           884, 0,  0,  100, 15,  'vegan', [], 5, 'tsp'],
  whey:        ['Protein powder (whey)',  390, 75, 8,  5,   300, 'veg',   ['dairy']],
  gainer:      ['Weight gainer',          385, 20, 72, 2,   130, 'veg',   ['dairy']],
  peanutButter:['Peanut butter',          590, 25, 20, 50,  40,  'vegan', ['nuts']],
  veg:         ['Mixed vegetables',      40,  2,  8,  0.3, 5,   'vegan', []],
  greens:      ['Spinach or other greens', 23, 2.9, 3.6, 0.4, 4, 'vegan', []],
  salad:       ['Cucumber-tomato-onion salad', 25, 1, 5, 0.2, 4, 'vegan', []],
};

export const FOODS = Object.fromEntries(
  Object.entries(RAW).map(([id, [name, kcal, protein, carbs, fat, price, kind, allergens, unit, unitName]]) => [
    id,
    { id, name, kcal, protein, carbs, fat, price, kind, allergens, unit, unitName },
  ]),
);

const ALLOWED = {
  vegan: ['vegan'],
  veg: ['vegan', 'veg'],
  egg: ['vegan', 'veg', 'egg'],
  nonveg: ['vegan', 'veg', 'egg', 'nonveg'],
};

export function allowed(foodId, profile) {
  const f = FOODS[foodId];
  return Boolean(f)
    && ALLOWED[profile.diet].includes(f.kind)
    && !f.allergens.some((a) => profile.allergies.includes(a));
}
