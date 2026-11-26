// Keeps the meals the person already eats and adds easy, mostly no-cook food to close the gap.
import { FOODS, allowed } from './foods.js';
import { describe, scale, sum } from './diet.js';

// Outside meals cannot be weighed, so these are rough typical values for one plate.
export const OUTSIDE_LUNCH = {
  roti_thali: { name: 'Roti thali', plate: '3 rotis, 1 bowl dal, 1 bowl sabzi, salad', needs: ['atta', 'toorDal'], kcal: 600, protein: 19, carbs: 90, fat: 18, cost: 90 },
  rice_thali: { name: 'Rice thali', plate: '2 cups rice, 1 bowl dal, 1 bowl sabzi, 1 small curd', needs: ['rice', 'toorDal', 'curd'], kcal: 700, protein: 21, carbs: 115, fat: 17, cost: 100 },
  paneer_thali: { name: 'Paneer thali', plate: '3 rotis, paneer curry, dal, salad', needs: ['atta', 'paneer'], kcal: 800, protein: 28, carbs: 85, fat: 38, cost: 150 },
  egg_rice: { name: 'Egg curry with rice', plate: '2 eggs in curry, 2 cups rice, salad', needs: ['egg', 'rice'], kcal: 700, protein: 24, carbs: 95, fat: 24, cost: 110 },
  chicken_rice: { name: 'Chicken curry with rice', plate: '150 g chicken curry, 2 cups rice, salad', needs: ['chicken', 'rice'], kcal: 750, protein: 38, carbs: 90, fat: 25, cost: 160 },
};

const item = (id, grams) => ({ id, grams });
const add = (id, grams, role, max) => ({ id, grams, role, min: role === 'f' ? grams : grams * 0.4, max });
const addOn = (name, method, ...items) => ({ name, method, items });

const SNACKS = [
  addOn('Peanut butter banana sandwich', 'No cooking. Spread on bread and add banana slices.', add('bread', 60, 'c', 150), add('peanutButter', 20, 'f'), add('banana', 100, 'f')),
  addOn('Roasted chana and banana', 'No cooking.', add('roastedChana', 40, 'c', 100), add('banana', 100, 'f')),
  addOn('Curd, banana and peanuts', 'Mix in a bowl.', add('curd', 200, 'c', 400), add('banana', 100, 'f'), add('peanuts', 20, 'f')),
  addOn('Boiled eggs and bread', 'Boil eggs for 10 minutes.', add('egg', 100, 'f'), add('bread', 60, 'c', 150)),
];
const EVENING = [
  addOn('Banana and peanuts', 'Eat 45-60 minutes before training.', add('banana', 100, 'c', 250), add('peanuts', 25, 'f')),
  addOn('Peanut butter bread', 'Eat 45-60 minutes before training.', add('bread', 60, 'c', 150), add('peanutButter', 20, 'f')),
  addOn('Banana and roasted chana', 'Eat 45-60 minutes before training.', add('banana', 100, 'c', 250), add('roastedChana', 30, 'f')),
];
// One protein side for dinner, rotated through the week: [food, most grams, how to prepare].
const SIDES = [
  ['paneer', 150, 'Saute the paneer with the sabzi'],
  ['egg', 150, 'Boil the eggs or make an omelette'],
  ['soya', 50, 'Soak and squeeze the soya chunks, then cook them into the sabzi'],
  ['curd', 300, 'Have a bowl of curd with dinner'],
  ['chicken', 150, 'Pan-grill the chicken or make a simple curry'],
  ['toorDal', 50, 'Pressure cook a bowl of dal'],
];

const usable = (list, profile) => list.filter((m) => m.items.every((i) => allowed(i.id, profile)));

export function routinePlan(profile, t) {
  const r = profile.routine;
  const lunch = OUTSIDE_LUNCH[r.lunch];
  const shake = [
    item('milk', r.milk), item('oats', r.oats), item('banana', r.banana * 100),
    item('almonds', r.nuts), item('whey', r.whey), item('gainer', r.gainer),
  ].filter((i) => i.grams > 0);

  const clash = [...shake.map((i) => i.id), ...lunch.needs, ...(r.roti ? ['atta'] : [])].find((id) => !allowed(id, profile));
  if (clash) {
    throw new Error(`Your usual meals include ${FOODS[clash].name}, which does not match your food type or allergies.`);
  }

  const powder = (id, protein) => ({ protein, carbs: Math.max(0, FOODS[id].carbs + FOODS[id].protein - protein) });
  const labels = { whey: powder('whey', r.wheyProtein), gainer: powder('gainer', r.gainerProtein) };
  const breakfast = describe('Your morning smoothie', 'Blend everything and drink it fresh.', shake, labels);
  const lunchMeal = {
    name: `${lunch.name} (outside)`,
    method: 'Estimate for one typical plate. Ask for extra dal or salad and less oil where you can.',
    items: [{ name: 'One plate', measure: lunch.plate }],
    totals: { kcal: lunch.kcal, protein: lunch.protein, carbs: lunch.carbs, fat: lunch.fat, cost: lunch.cost },
  };
  const dinnerItems = [item('atta', r.roti * 30), item('veg', r.sabzi * 150), item('oil', r.sabzi * 5)].filter((i) => i.grams > 0);
  const usual = describe('Roti and mixed veg', '', dinnerItems);

  const current = sum([breakfast, lunchMeal, usual]);
  const gap = Math.max(0, t.calories - current.kcal);
  const snacks = usable(SNACKS, profile);
  const evenings = usable(EVENING, profile);
  const sides = SIDES.filter(([id]) => allowed(id, profile));
  const kidney = profile.conditions.includes('kidney');

  const week = Array.from({ length: 7 }, (_, day) => {
    const meals = [{ slot: 'breakfast', label: 'Breakfast', ...breakfast }];
    // Add-ons are only offered when there is a real shortfall.
    const extra = (slot, label, list, share) => {
      if (gap * share < 100 || !list.length) return;
      meals.push({ slot, label, ...scale(list[day % list.length], gap * share, 0) });
    };
    extra('snack', 'Mid-morning snack', snacks, 0.4);
    meals.push({ slot: 'lunch', label: 'Lunch', ...lunchMeal });
    extra('preworkout', 'Pre-workout / evening', evenings, 0.3);

    const dinner = [...dinnerItems];
    let method = 'Cook the vegetables in the listed oil and make fresh rotis.';
    const missing = t.protein - sum(meals).protein - usual.totals.protein;
    if (missing >= 8 && sides.length && !kidney) {
      const [id, most, how] = sides[day % sides.length];
      const unit = FOODS[id].unit ?? 5;
      const grams = Math.max(unit, Math.round(Math.min(most, (missing / FOODS[id].protein) * 100) / unit) * unit);
      dinner.push(item(id, grams));
      method += ` ${how}.`;
    }
    // Calories still missing become extra rotis, at most two.
    const planned = sum([...meals, describe('', '', dinner)]).kcal;
    const rotis = Math.min(2, Math.max(0, Math.round((t.calories - planned) / 102)));
    if (rotis && allowed('atta', profile)) {
      const at = dinner.findIndex((i) => i.id === 'atta');
      if (at >= 0) dinner[at] = item('atta', dinner[at].grams + rotis * 30);
      else dinner.unshift(item('atta', rotis * 30));
    }
    meals.push({ slot: 'dinner', label: 'Dinner', ...describe('Roti, mixed veg and protein', method, dinner) });
    return { day: day + 1, meals, totals: sum(meals) };
  });

  return { week, current };
}
