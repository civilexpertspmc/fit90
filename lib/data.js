// The app's data as one plain object, plus the rules for combining two copies of it.
import { parseProfile } from './profile.js';
import { createPlan, applyCheckin } from './plan.js';

export const emptyState = () => ({
  v: 1, name: '', profile: null, plan: null, profileAt: 0, logs: {}, checkins: [], photos: [], account: null,
});

export function newPlan(state, values, today, now = Date.now()) {
  const profile = parseProfile(values);
  const plan = createPlan(profile, today);
  return { ...state, name: String(values.name ?? state.name).trim().slice(0, 60), profile, plan, profileAt: now };
}

export function addCheckin(state, values, today, now = Date.now()) {
  const checkin = {
    id: String(now),
    date: today,
    weight: Number(values.weight),
    difficulty: ['easy', 'right', 'hard'].includes(values.difficulty) ? values.difficulty : 'right',
    hunger: ['low', 'ok', 'high'].includes(values.hunger) ? values.hunger : 'ok',
    notes: String(values.notes ?? '').slice(0, 500),
  };
  for (const key of ['chest', 'waist', 'arm', 'thigh']) {
    const cm = Number(values[key]);
    if (cm >= 15 && cm <= 200) checkin[key] = cm;
  }
  const profile = parseProfile({ ...state.profile, weight: checkin.weight });
  const adjust = applyCheckin(profile, state.plan, checkin, state.profile.weight);
  const plan = createPlan(profile, state.plan.startDate, adjust);
  return { ...state, profile, plan, profileAt: now, checkins: [...state.checkins, checkin] };
}

// Combines the phone copy with the Drive copy. Newer entries win and deletions stay deleted.
export function merge(local, remote) {
  if (!remote) return local;
  const newer = (remote.profileAt ?? 0) > (local.profileAt ?? 0) ? remote : local;

  const logs = { ...remote.logs };
  for (const [date, log] of Object.entries(local.logs)) {
    if (!logs[date] || (log.at ?? 0) >= (logs[date].at ?? 0)) logs[date] = log;
  }

  const byId = (a = [], b = []) => {
    const out = new Map();
    for (const entry of [...a, ...b]) {
      const old = out.get(entry.id);
      out.set(entry.id, { ...old, ...entry, ...(old?.deleted && { deleted: true }) });
    }
    return [...out.values()].sort((x, y) => Number(x.id) - Number(y.id));
  };

  return {
    ...local,
    name: newer.name || local.name || remote.name || '',
    profile: newer.profile,
    plan: newer.plan,
    profileAt: newer.profileAt,
    logs,
    checkins: byId(remote.checkins, local.checkins),
    photos: byId(remote.photos, local.photos),
  };
}

// Rows for each tab of the Google Sheet.
export function sheetTabs(state) {
  const p = state.profile ?? {};
  const profile = [['Field', 'Value'], ['name', state.name]];
  for (const [key, value] of Object.entries(p)) {
    profile.push([key, Array.isArray(value) ? value.join(', ') : value && typeof value === 'object' ? JSON.stringify(value) : value ?? '']);
  }
  const t = state.plan?.targets;
  if (t) {
    profile.push(['daily calories', t.calories], ['daily protein g', t.protein], ['daily water ml', t.waterMl], ['plan start', state.plan.startDate]);
  }

  const measures = ['chest', 'waist', 'arm', 'thigh'];
  return {
    Profile: profile,
    'Daily log': [['Date', 'Water (ml)', 'Completed'],
      ...Object.keys(state.logs).sort().map((date) => [date, state.logs[date].waterMl, state.logs[date].done.join(', ')])],
    'Check-ins': [['Date', 'Weight (kg)', 'Workouts felt', 'Hunger', 'Chest', 'Waist', 'Arm', 'Thigh', 'Notes'],
      ...state.checkins.map((c) => [c.date, c.weight, c.difficulty, c.hunger, ...measures.map((k) => c[k] ?? ''), c.notes])],
    'Diet plan': [['Menu day', 'Meal', 'Dish', 'Items', 'kcal', 'Protein (g)', 'Cost (Rs)'],
      ...(state.plan?.diet ?? []).flatMap((d) => d.meals.map((m) => [
        d.day, m.label, m.name, m.items.map((i) => `${i.name}: ${i.measure}`).join('; '), m.totals.kcal, m.totals.protein, m.totals.cost,
      ]))],
    Photos: [['Date', 'View', 'Drive link'],
      ...state.photos.filter((x) => !x.deleted).map((x) => [x.date, x.kind, x.driveId ? `https://drive.google.com/file/d/${x.driveId}/view` : ''])],
  };
}
