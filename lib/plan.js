import { targets, warnings } from './nutrition.js';
import { dietPlan, dietNotes } from './diet.js';
import { routinePlan } from './routine.js';
import { workoutDay } from './workout.js';

const DAY_MS = 86400000;
const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const toClock = (m) => {
  const x = ((Math.round(m / 5) * 5) % 1440 + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

export function createPlan(profile, startDate, adjust = {}) {
  const t = targets(profile, adjust.calories ?? 0);
  const routine = profile.routine ? routinePlan(profile, t) : null;
  const diet = routine ? routine.week : dietPlan(profile, t);
  return {
    startDate,
    adjust: { calories: adjust.calories ?? 0, loadFactor: adjust.loadFactor ?? 1 },
    targets: t,
    current: routine?.current ?? null,
    warnings: [...warnings(profile, t), ...dietNotes(diet, profile, t)],
    diet,
    source: 'formulas',
    coachNote: null,
  };
}

function schedule(profile, meals, workout, waterMl) {
  const wake = toMinutes(profile.wakeTime);
  let sleep = toMinutes(profile.sleepTime);
  if (sleep <= wake) sleep += 1440;
  let gym = toMinutes(profile.workoutTime);
  if (gym < wake) gym += 1440;

  const events = [{ at: wake, type: 'wake', title: 'Wake up' }];
  const at = { breakfast: wake + 45, snack: wake + 210, lunch: wake + 390, preworkout: gym - 60, dinner: Math.max(sleep - 150, gym + 90) };
  for (const m of meals) {
    if (m.slot === 'extra') continue;
    const label = m.slot === 'preworkout' && workout.rest ? 'Evening snack' : m.label;
    events.push({ at: at[m.slot], type: 'meal', slot: m.slot, title: `${label}: ${m.name}` });
  }
  if (!workout.rest) events.push({ at: gym, type: 'workout', title: `Gym: ${workout.title}` });

  const glasses = Math.round(waterMl / 250);
  const span = sleep - wake - 60;
  for (let i = 0; i < glasses; i++) {
    events.push({ at: wake + Math.round((i * span) / glasses), type: 'water', title: 'Drink 250 ml water' });
  }
  events.push({ at: sleep, type: 'sleep', title: 'Sleep' });
  return events.sort((a, b) => a.at - b.at).map(({ at: minutes, ...e }) => ({ time: toClock(minutes), ...e }));
}

export function dayView(profile, plan, date) {
  const elapsed = Math.round((Date.parse(date) - Date.parse(plan.startDate)) / DAY_MS);
  const dayNumber = Math.min(90, Math.max(1, elapsed + 1));
  const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const diet = plan.diet[(dayNumber - 1) % 7];
  const workout = workoutDay(profile, dayNumber, weekday, plan.adjust.loadFactor);
  return {
    date,
    dayNumber,
    finished: elapsed >= 90,
    meals: diet.meals,
    totals: diet.totals,
    workout,
    schedule: schedule(profile, diet.meals, workout, plan.targets.waterMl),
  };
}

export function weekWorkouts(profile, plan, date) {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const { dayNumber } = dayView(profile, plan, date);
  return names.map((name, i) => ({ name, ...workoutDay(profile, dayNumber, i, plan.adjust.loadFactor) }));
}

// Weekly feedback nudges calories and weights in small, bounded steps.
export function applyCheckin(profile, plan, checkin, previousWeight) {
  let { calories, loadFactor } = plan.adjust;
  if (checkin.difficulty === 'easy') loadFactor += 0.07;
  if (checkin.difficulty === 'hard') loadFactor -= 0.1;
  loadFactor = Math.min(1.6, Math.max(0.6, Math.round(loadFactor * 100) / 100));

  const change = checkin.weight - previousWeight;
  const losing = plan.targets.expectedWeight < profile.weight - 1;
  const gaining = plan.targets.expectedWeight > profile.weight + 1;
  if (checkin.hunger === 'high') calories += 100;
  else if (losing && change >= 0) calories -= 100;
  else if (gaining && change <= 0) calories += 100;
  if (change < -1.2) calories += 150;
  calories = Math.min(400, Math.max(-300, calories));

  return { calories, loadFactor };
}
