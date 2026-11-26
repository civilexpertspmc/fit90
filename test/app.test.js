import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseProfile } from '../lib/profile.js';
import { createPlan, dayView } from '../lib/plan.js';
import { allowed } from '../lib/foods.js';
import { emptyState, newPlan, addCheckin, merge, sheetTabs } from '../lib/data.js';

const base = {
  age: 30, sex: 'male', height: 175, weight: 75, goal: 'attractive', experience: 'beginner', activity: 'light',
  daysPerWeek: 4, equipment: 'gym', diet: 'nonveg', allergies: [], budget: 250, conditions: [], injuries: [],
  wakeTime: '06:30', sleepTime: '22:30', workoutTime: '18:00',
};

test('plans stay close to their targets for every food type and goal', () => {
  for (const diet of ['veg', 'vegan', 'egg', 'nonveg']) {
    for (const goal of ['attractive', 'lose_fat', 'build_muscle', 'fitness']) {
      const profile = parseProfile({ ...base, diet, goal });
      const plan = createPlan(profile, '2026-01-05');
      for (const day of plan.diet) {
        assert.ok(Math.abs(day.totals.kcal - plan.targets.calories) <= plan.targets.calories * 0.15, `${diet} ${goal}`);
        assert.ok(day.meals.every((m) => m.items.every((i) => allowed(i.id, profile))), `${diet} ${goal}`);
      }
      assert.ok(dayView(profile, plan, '2026-01-05').schedule.length > 4);
    }
  }
});

test('a check-in is stored and adjusts the plan', () => {
  const state = newPlan(emptyState(), { ...base, name: 'A' }, '2026-01-05', 1);
  const next = addCheckin(state, { weight: '74', difficulty: 'easy', hunger: 'ok', waist: '80' }, '2026-01-12', 2);
  assert.equal(next.profile.weight, 74);
  assert.equal(next.checkins[0].waist, 80);
  assert.ok(next.plan.adjust.loadFactor > 1);
  assert.throws(() => addCheckin(state, { weight: '' }, '2026-01-12'));
});

test('merging keeps the newer entries from both sides and keeps deletions', () => {
  const phone = newPlan(emptyState(), base, '2026-01-05', 10);
  phone.logs = { '2026-01-05': { waterMl: 500, done: [], at: 20 } };
  phone.photos = [{ id: '1', date: '2026-01-05', kind: 'full', deleted: true }];
  const drive = newPlan(emptyState(), { ...base, weight: 70 }, '2026-01-06', 30);
  drive.logs = { '2026-01-05': { waterMl: 250, done: [], at: 5 }, '2026-01-06': { waterMl: 750, done: [], at: 6 } };
  drive.photos = [{ id: '1', date: '2026-01-05', kind: 'full', driveId: 'abc' }];
  const out = merge(phone, drive);
  assert.equal(out.profile.weight, 70);
  assert.equal(out.logs['2026-01-05'].waterMl, 500);
  assert.equal(out.logs['2026-01-06'].waterMl, 750);
  assert.deepEqual(out.photos, [{ id: '1', date: '2026-01-05', kind: 'full', driveId: 'abc', deleted: true }]);
  // A fresh phone takes everything from Drive.
  assert.equal(merge(emptyState(), drive).profile.weight, 70);
});

test('every sheet tab is a table of plain values', () => {
  const state = addCheckin(newPlan(emptyState(), base, '2026-01-05', 1), { weight: 75, notes: '=1+1' }, '2026-01-12', 2);
  for (const rows of Object.values(sheetTabs(state))) {
    assert.ok(rows.every((r) => r.every((c) => ['string', 'number'].includes(typeof c))));
  }
});

test('every file the offline cache and manifest name exists', () => {
  const root = new URL('../', import.meta.url);
  const list = /SHELL = \[([\s\S]*?)\]/.exec(readFileSync(new URL('sw.js', root), 'utf8'))[1];
  const icons = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8')).icons.map((i) => i.src);
  for (const file of [...[...list.matchAll(/'([^']+)'/g)].map((m) => m[1]), ...icons]) {
    assert.ok(file === './' || existsSync(new URL(file, root)), file);
  }
});
