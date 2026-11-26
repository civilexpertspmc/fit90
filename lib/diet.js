import { FOODS, allowed } from './foods.js';

export const SLOTS = [
  { key: 'breakfast', label: 'Breakfast', share: 0.25 },
  { key: 'snack', label: 'Mid-morning snack', share: 0.1 },
  { key: 'lunch', label: 'Lunch', share: 0.3 },
  { key: 'preworkout', label: 'Pre-workout / evening', share: 0.1 },
  { key: 'dinner', label: 'Dinner', share: 0.25 },
];

// role: p = scaled to hit protein, c = scaled to hit calories, f = fixed grams
const p = (id, grams, max) => ({ id, role: 'p', grams, min: grams * 0.4, max });
const c = (id, grams, max) => ({ id, role: 'c', grams, min: grams * 0.3, max });
const f = (id, grams) => ({ id, role: 'f', grams });
const meal = (name, method, ...items) => ({ name, method, items });

const MEALS = {
  breakfast: [
    meal('Oats with milk and banana', 'Simmer oats in milk for 5 minutes. Top with banana and seeds.', c('oats', 50, 120), p('milk', 200, 350), f('banana', 100), f('flax', 10)),
    meal('Egg bhurji with toast', 'Scramble eggs with onion and tomato in oil. Serve with toasted bread.', p('egg', 100, 200), c('bread', 60, 150), f('salad', 100), f('oil', 5)),
    meal('Moong dal chilla', 'Soak dal 4 hours, grind, and cook thin pancakes on a tawa.', p('moongDal', 60, 120), f('veg', 80), f('oil', 7), f('banana', 100)),
    meal('Vegetable poha with sprouts', 'Rinse poha, saute vegetables, steam together. Add sprouts and lemon.', c('poha', 60, 130), p('sprouts', 100, 220), f('veg', 80), f('oil', 7)),
    meal('Paneer stuffed roti', 'Stuff atta dough with crumbled paneer and roast with a little oil.', p('paneer', 60, 150), c('atta', 60, 150), f('salad', 100), f('oil', 5)),
    meal('Tofu bhurji with roti', 'Crumble tofu and saute with onion, tomato and spices.', p('tofu', 120, 250), c('atta', 60, 150), f('veg', 80), f('oil', 5)),
  ],
  snack: [
    meal('Roasted chana and fruit', 'No cooking needed.', p('roastedChana', 30, 70), f('apple', 150)),
    meal('Sprout chaat', 'Mix sprouts with chopped salad, lemon and chaat masala.', p('sprouts', 100, 220), f('salad', 100)),
    meal('Curd and banana', 'Slice banana into plain curd.', p('curd', 150, 350), f('banana', 100)),
    meal('Boiled eggs and fruit', 'Boil eggs for 10 minutes.', p('egg', 100, 150), f('apple', 150)),
  ],
  lunch: [
    meal('Dal, rice and sabzi', 'Pressure cook dal. Cook rice. Make a dry sabzi in oil.', p('toorDal', 50, 100), c('rice', 70, 160), f('veg', 150), f('oil', 8), f('salad', 100)),
    meal('Rajma chawal', 'Soak rajma overnight, pressure cook, simmer with onion-tomato masala.', p('rajma', 60, 110), c('rice', 70, 160), f('salad', 150), f('oil', 8)),
    meal('Chole with roti', 'Soak chickpeas overnight, pressure cook, simmer with masala.', p('chana', 60, 110), c('atta', 60, 150), f('salad', 150), f('oil', 8)),
    meal('Soya chunk curry with rice', 'Soak chunks in hot water, squeeze, cook in onion-tomato gravy.', p('soya', 40, 80), c('rice', 70, 160), f('veg', 150), f('oil', 8)),
    meal('Chicken curry with rice', 'Cook chicken with onion, tomato and spices in oil.', p('chicken', 120, 250), c('rice', 70, 160), f('veg', 100), f('salad', 100), f('oil', 8)),
    meal('Fish curry with rice', 'Marinate fish in turmeric and salt, simmer in curry.', p('fish', 120, 250), c('rice', 70, 160), f('veg', 150), f('oil', 8)),
    meal('Egg curry with roti', 'Boil eggs and simmer in onion-tomato gravy.', p('egg', 100, 200), c('atta', 60, 150), f('veg', 150), f('oil', 8)),
  ],
  preworkout: [
    meal('Banana and peanuts', 'Eat 45-60 minutes before training.', c('banana', 100, 250), f('peanuts', 15)),
    meal('Banana and roasted chana', 'Eat 45-60 minutes before training.', c('banana', 100, 250), f('roastedChana', 25)),
    meal('Ragi porridge', 'Whisk ragi in water and cook until thick. Add mashed banana.', c('ragi', 30, 80), f('banana', 100)),
    meal('Boiled potato chaat', 'Boil potato, add lemon, salt and chaat masala.', c('potato', 150, 350), f('salad', 80)),
  ],
  dinner: [
    meal('Paneer sabzi with roti', 'Saute paneer with vegetables in oil.', p('paneer', 80, 180), c('atta', 60, 120), f('veg', 150), f('oil', 5)),
    meal('Soya and vegetables with roti', 'Soak chunks, squeeze and stir-fry with vegetables.', p('soya', 35, 70), c('atta', 60, 120), f('veg', 150), f('oil', 7)),
    meal('Moong dal khichdi with curd', 'Pressure cook rice, dal and vegetables together. Serve with curd.', p('moongDal', 50, 100), c('rice', 40, 100), f('veg', 150), f('curd', 100), f('oil', 5)),
    meal('Dal palak with roti', 'Cook dal with spinach and a light tempering.', p('toorDal', 50, 100), c('atta', 60, 120), f('greens', 150), f('oil', 7)),
    meal('Grilled chicken with roti and salad', 'Marinate chicken and pan-grill.', p('chicken', 120, 250), c('atta', 60, 120), f('salad', 200), f('oil', 5)),
    meal('Tofu stir-fry with rice', 'Stir-fry tofu and vegetables on high heat.', p('tofu', 150, 300), c('rice', 50, 120), f('veg', 150), f('oil', 7)),
    meal('Egg white bhurji with roti', 'Scramble egg whites with onion and tomato.', p('eggWhite', 130, 300), c('atta', 60, 120), f('veg', 150), f('oil', 7)),
  ],
};

export function totals(items, labels = {}) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 };
  for (const { id, grams } of items) {
    // labels: nutrition the user copied from their own supplement tub.
    const food = { ...FOODS[id], ...labels[id] };
    const k = grams / 100;
    t.kcal += food.kcal * k;
    t.protein += food.protein * k;
    t.carbs += food.carbs * k;
    t.fat += food.fat * k;
    t.cost += food.price * k;
  }
  for (const key of Object.keys(t)) t[key] = Math.round(t[key]);
  return t;
}

function roundGrams(id, grams) {
  const { unit } = FOODS[id];
  if (unit) return Math.max(1, Math.round(grams / unit)) * unit;
  return Math.max(5, Math.round(grams / 5) * 5);
}

export function measure(id, grams) {
  const { unit, unitName } = FOODS[id];
  if (!unit) return `${grams} ${id === 'milk' ? 'ml' : 'g'}`;
  const n = Math.round(grams / unit);
  const plural = n === 1 ? unitName : unitName === 'tsp' ? 'tsp' : `${unitName}s`;
  return `${n} ${plural} (${grams} g)`;
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function describe(name, method, items, labels) {
  return {
    name,
    method,
    items: items.map(({ id, grams }) => ({ id, grams, name: FOODS[id].name, measure: measure(id, grams) })),
    totals: totals(items, labels),
  };
}

export function scale(template, kcalTarget, proteinTarget) {
  const items = template.items.map((i) => ({ ...i }));
  for (let pass = 0; pass < 4; pass++) {
    for (const role of ['p', 'c']) {
      const key = role === 'p' ? 'protein' : 'kcal';
      const goal = role === 'p' ? proteinTarget : kcalTarget;
      const mine = items.filter((i) => i.role === role);
      if (!mine.length) continue;
      const have = totals(mine)[key];
      const rest = totals(items.filter((i) => i.role !== role))[key];
      const ratio = have ? (goal - rest) / have : 1;
      for (const i of mine) i.grams = clamp(i.grams * ratio, i.min, i.max);
    }
  }
  return describe(template.name, template.method, items.map((i) => ({ id: i.id, grams: roundGrams(i.id, i.grams) })));
}

function candidates(slot, profile, t) {
  return MEALS[slot.key]
    .filter((m) => m.items.every((i) => allowed(i.id, profile)))
    .map((m) => scale(m, t.calories * slot.share, t.protein * slot.share));
}

// Protein left over after the five meals is topped up with the cheapest allowed source.
function topUp(meals, profile, t) {
  const day = sum(meals);
  const shortfall = t.protein - day.protein;
  if (shortfall < 10 || profile.conditions.includes('kidney')) return;
  const source = ['soya', 'roastedChana', 'curd', 'sprouts', 'eggWhite', 'chicken']
    .filter((id) => allowed(id, profile))
    .sort((a, b) => FOODS[a].price / FOODS[a].protein - FOODS[b].price / FOODS[b].protein)[0];
  if (!source) return;
  const maxGrams = { soya: 50, roastedChana: 60, curd: 400, sprouts: 200, eggWhite: 200, chicken: 150 }[source];
  const grams = roundGrams(source, Math.min(maxGrams, (shortfall / FOODS[source].protein) * 100));
  const how = source === 'soya'
    ? 'Boil, squeeze and add to your lunch or dinner gravy.'
    : 'Have this with any meal.';
  meals.push({ slot: 'extra', label: 'Protein top-up', ...describe('Protein top-up', how, [{ id: source, grams }]) });
}

export function sum(meals) {
  const out = { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 };
  for (const meal of meals) for (const key of Object.keys(out)) out[key] += meal.totals[key];
  return out;
}

const STAPLES = ["rice", "atta", "oats", "poha", "bread", "ragi", "potato"];

// Whole-day correction: grow or shrink staple portions until calories land near the target.
// When staples alone cannot remove enough, oil and nuts are trimmed too.
function balance(meals, t) {
  const trim = (ids, lowest, highest) => {
    const gap = sum(meals).kcal - t.calories;
    if (Math.abs(gap) <= t.calories * 0.04) return;
    const items = meals.flatMap((m) => m.items).filter((i) => ids.includes(i.id));
    const energy = totals(items).kcal;
    if (!energy) return;
    const ratio = clamp(1 - gap / energy, lowest, highest);
    for (const meal of meals) {
      if (!meal.items.some((i) => ids.includes(i.id))) continue;
      const next = meal.items.map((i) => ({ id: i.id, grams: ids.includes(i.id) ? roundGrams(i.id, i.grams * ratio) : i.grams }));
      Object.assign(meal, describe(meal.name, meal.method, next));
    }
  };
  trim(STAPLES, 0.55, 1.4);
  trim(["oil", "peanuts", "flax"], 0.4, 1);
  trim([...STAPLES, "banana", "roastedChana"], 0.6, 1.3);
}

function buildDay(day, options, profile, t) {
  const picks = SLOTS.map((slot, s) => {
    const list = options[s];
    return list[(day + s) % list.length];
  });
  const assemble = () => {
    const meals = picks.map((m, s) => ({ slot: SLOTS[s].key, label: SLOTS[s].label, ...m }));
    topUp(meals, profile, t);
    balance(meals, t);
    return meals;
  };

  let meals = assemble();
  // Over budget: swap whichever meal saves the most money, one at a time.
  while (sum(meals).cost > profile.budget) {
    let best = null;
    picks.forEach((current, s) => {
      for (const option of options[s]) {
        const saving = current.totals.cost - option.totals.cost;
        if (saving > 0 && (!best || saving > best.saving)) best = { s, option, saving };
      }
    });
    if (!best) break;
    picks[best.s] = best.option;
    meals = assemble();
  }
  return { day: day + 1, meals, totals: sum(meals) };
}

export function dietPlan(profile, t) {
  const options = SLOTS.map((slot) => candidates(slot, profile, t));
  const empty = SLOTS.filter((_, s) => !options[s].length);
  if (empty.length) {
    throw new Error(`No ${empty[0].label.toLowerCase()} fits your food type and allergies. Remove one restriction and try again.`);
  }
  return Array.from({ length: 7 }, (_, day) => buildDay(day, options, profile, t));
}

export function dietNotes(week, profile, t) {
  const avg = (key) => Math.round(week.reduce((n, d) => n + d.totals[key], 0) / week.length);
  const notes = [];
  if (week.some((d) => d.totals.cost > profile.budget)) {
    notes.push(`Some days cost about ₹${Math.max(...week.map((d) => d.totals.cost))}, above your ₹${profile.budget} budget.${profile.routine ? ' This includes your supplements and outside lunch.' : ' This was the cheapest mix available.'}`);
  }
  if (avg('protein') < t.protein * 0.9) {
    notes.push(`Meals average ${avg('protein')} g protein against a target of ${t.protein} g with your food choices.`);
  }
  if (Math.abs(avg('kcal') - t.calories) > t.calories * 0.1) {
    notes.push(`Meals average ${avg('kcal')} kcal against a target of ${t.calories} kcal.`);
  }
  if (profile.diet === 'vegan') notes.push('Vegan diets need a vitamin B12 source. Ask a doctor about a supplement.');
  return notes;
}
