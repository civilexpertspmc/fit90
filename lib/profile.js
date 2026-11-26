import { GOALS } from './nutrition.js';

export class InputError extends Error {}

function number(v, label, min, max) {
  const n = Number(v);
  if (v === '' || v == null || !Number.isFinite(n) || n < min || n > max) {
    throw new InputError(`${label} must be between ${min} and ${max}.`);
  }
  return n;
}

function oneOf(v, label, options) {
  if (!options.includes(v)) throw new InputError(`Choose a valid ${label}.`);
  return v;
}

const subset = (v, options) => (Array.isArray(v) ? options.filter((o) => v.includes(o)) : []);

function time(v, label) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v ?? '')) throw new InputError(`Enter a valid ${label}.`);
  return v;
}

export const LUNCH_TYPES = ['roti_thali', 'rice_thali', 'paneer_thali', 'egg_rice', 'chicken_rice'];

// What the person already eats. Absent unless they ask for a plan built around it.
function parseRoutine(r) {
  if (!r) return null;
  const amount = (key, label, max, fallback = 0) => number(r[key] === '' || r[key] == null ? fallback : r[key], label, 0, max);
  return {
    milk: amount('milk', 'Milk in ml', 1000),
    oats: amount('oats', 'Oats in g', 200),
    banana: amount('banana', 'Bananas', 4),
    nuts: amount('nuts', 'Nuts in g', 100),
    whey: amount('whey', 'Protein powder in g', 90),
    gainer: amount('gainer', 'Weight gainer in g', 200),
    wheyProtein: amount('wheyProtein', 'Protein per 100 g of protein powder', 95, 75),
    gainerProtein: amount('gainerProtein', 'Protein per 100 g of weight gainer', 60, 20),
    lunch: oneOf(r.lunch, 'lunch', LUNCH_TYPES),
    roti: amount('roti', 'Rotis at dinner', 10, 3),
    sabzi: amount('sabzi', 'Bowls of sabzi', 3, 1),
  };
}

export function parseProfile(body) {
  const conditions = subset(body.conditions, ['heart', 'diabetes', 'blood_pressure', 'kidney', 'pregnant', 'other']);
  if (conditions.includes('pregnant')) {
    throw new InputError('This app cannot plan for pregnancy. Please follow your doctor’s advice.');
  }
  return {
    age: number(body.age, 'Age (adults only)', 18, 70),
    sex: oneOf(body.sex, 'sex', ['male', 'female']),
    height: number(body.height, 'Height in cm', 120, 230),
    weight: number(body.weight, 'Weight in kg', 35, 220),
    targetWeight: body.targetWeight ? number(body.targetWeight, 'Target weight in kg', 35, 220) : null,
    goal: oneOf(body.goal, 'goal', Object.keys(GOALS)),
    goalNote: String(body.goalNote ?? '').slice(0, 500),
    experience: oneOf(body.experience, 'experience level', ['beginner', 'intermediate', 'advanced']),
    activity: oneOf(body.activity, 'activity level', ['sedentary', 'light', 'moderate', 'active']),
    daysPerWeek: number(Math.round(Number(body.daysPerWeek)), 'Gym days per week', 3, 6),
    equipment: oneOf(body.equipment, 'equipment', ['gym', 'dumbbells', 'none']),
    diet: oneOf(body.diet, 'food type', ['veg', 'vegan', 'egg', 'nonveg']),
    allergies: subset(body.allergies, ['dairy', 'nuts', 'gluten', 'soy', 'egg', 'fish']),
    budget: number(body.budget, 'Daily food budget in rupees', 80, 3000),
    conditions,
    routine: parseRoutine(body.routine),
    injuries: subset(body.injuries, ['knee', 'shoulder', 'back']),
    wakeTime: time(body.wakeTime, 'wake-up time'),
    sleepTime: time(body.sleepTime, 'sleep time'),
    workoutTime: time(body.workoutTime, 'gym time'),
  };
}
