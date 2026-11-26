import { GOOGLE_CLIENT_ID } from './config.js';
import { emptyState, newPlan, addCheckin, merge } from './lib/data.js';
import { dayView, weekWorkouts } from './lib/plan.js';
import * as google from './lib/google.js';

const KEY = 'fit90-state';
const ID_KEY = 'fit90-client-id';
const SHEET_KEY = 'fit90-sheet';
const app = document.getElementById('app');
const nav = document.getElementById('nav');
const toastBox = document.getElementById('toast');

const readState = () => {
  try { return { ...emptyState(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return emptyState(); }
};
let state = readState();
const ui = { tab: 'today', step: null, draft: null, dietDay: null, sync: 'idle', syncError: '', timer: null };
const clientId = () => GOOGLE_CLIENT_ID || localStorage.getItem(ID_KEY) || '';

// ---------- small helpers ----------

// Text is always added as text nodes, so typed or synced data cannot inject HTML.
function h(tag, props = {}, ...children) {
  const svg = ['svg', 'circle', 'path', 'polyline'].includes(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'vars') for (const [name, v] of Object.entries(value)) el.style.setProperty(name, v);
    else if (value !== false && value != null) el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(3).filter((c) => c !== false && c != null));
  return el;
}

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function toast(message) {
  toastBox.textContent = message;
  toastBox.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toastBox.classList.remove('show'), 3500);
}

function save(next, { upload = true } = {}) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    toast('This phone is out of storage. Your last change was not saved.');
  }
  if (upload) scheduleSync();
}

// ---------- photos kept on the phone ----------

const database = () => new Promise((resolve, reject) => {
  const open = indexedDB.open('fit90', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('photos');
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});

async function inStore(mode, run) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', mode);
    const request = run(tx.objectStore('photos'));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  });
}

const photoStore = {
  get: (id) => inStore('readonly', (s) => s.get(id)),
  set: (id, blob) => inStore('readwrite', (s) => s.put(blob, id)),
  remove: (id) => inStore('readwrite', (s) => s.delete(id)),
  clear: () => inStore('readwrite', (s) => s.clear()),
};

// ---------- Google sync ----------

let syncTimer;
let running = false;

function scheduleSync() {
  clearTimeout(syncTimer);
  if (clientId() && google.signedIn()) syncTimer = setTimeout(runSync, 2500);
}

async function runSync() {
  if (running) return scheduleSync();
  running = true;
  ui.sync = 'busy';
  paintSync();
  const before = JSON.stringify(state);
  try {
    const result = await google.sync(state, photoStore);
    // Anything tapped while syncing is combined back in.
    const changed = JSON.stringify(state) !== before;
    save({ ...merge(state, result.state), account: result.state.account }, { upload: changed });
    localStorage.setItem(SHEET_KEY, result.sheetUrl);
    ui.sync = 'done';
    ui.syncError = '';
    if (!document.activeElement?.matches('input, textarea, select')) render();
  } catch (error) {
    ui.sync = 'error';
    ui.syncError = error.message;
    paintSync();
  } finally {
    running = false;
  }
}

async function connect() {
  try {
    await google.signIn(clientId());
    await runSync();
    toast(ui.sync === 'done' ? 'Saved to your Google Drive' : ui.syncError);
    render();
  } catch (error) {
    toast(error.message);
  }
}

function syncLabel() {
  if (ui.sync === 'busy') return '⟳ Saving…';
  if (ui.sync === 'error') return '⚠ Not synced';
  if (google.signedIn()) return '✓ Google saved';
  return clientId() ? '☁ Sync now' : '📱 On this phone';
}

function paintSync() {
  for (const el of document.querySelectorAll('[data-sync]')) {
    el.textContent = syncLabel();
    el.dataset.state = ui.sync;
  }
}

const syncPill = () => h('button', {
  class: 'pill', 'data-sync': true, 'data-state': ui.sync, type: 'button',
  onclick: () => {
    if (!clientId()) { ui.tab = 'me'; render(); return; }
    if (google.signedIn()) runSync();
    else connect();
  },
}, syncLabel());

// ---------- shared pieces ----------

function ring(value, max, big, small, tone) {
  const share = Math.min(1, max ? value / max : 0);
  return h('div', { class: `ring ${tone}` },
    h('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' },
      h('circle', { cx: 50, cy: 50, r: 42, class: 'track' }),
      h('circle', { cx: 50, cy: 50, r: 42, class: 'value', pathLength: 100, vars: { '--offset': String(100 - share * 100) } })),
    h('div', {}, h('strong', {}, big), h('span', {}, small)));
}

const input = (label, name, props = {}) => h('label', {}, label, h('input', { name, ...props }));
const number = (label, name, value, extra = {}) => input(label, name, { type: 'number', inputmode: 'decimal', value, ...extra });
const chips = (legend, name, options, current, multiple = false) =>
  h('fieldset', {}, h('legend', {}, legend), h('div', { class: 'chips' }, Object.entries(options).map(([value, text]) =>
    h('label', { class: 'chip' },
      h('input', {
        type: multiple ? 'checkbox' : 'radio', name, value,
        checked: multiple ? (current ?? []).includes(value) : String(current) === value,
      }),
      h('span', {}, text)))));

function readForm(formEl, multi = []) {
  const data = new FormData(formEl);
  const values = Object.fromEntries(data);
  for (const name of multi) {
    if (formEl.querySelector(`[name="${name}"]`)) values[name] = data.getAll(name);
  }
  return values;
}

// ---------- welcome and setup wizard ----------

function welcomeView() {
  return [
    h('section', { class: 'hero welcome' },
      h('div', { class: 'logo' }, '90'),
      h('h1', {}, 'Fit90'),
      h('p', {}, 'Your gym, food and water plan for the next 90 days.')),
    h('div', { class: 'steps3' },
      [['📝', 'Tell us about you'], ['⚡', 'Get your daily plan'], ['📈', 'Watch yourself improve']]
        // These look tappable, so they are: each one leads into the setup.
        .map(([icon, text], i) => h('button', {
          type: 'button', class: 'card pop', vars: { '--i': String(i) },
          onclick: () => {
            startWizard();
            if (i) toast('First, tell us about you 👇');
          },
        }, h('span', {}, icon), text, h('b', { 'aria-hidden': 'true' }, '›')))),
    h('button', { class: 'wide', onclick: startWizard }, 'Start my plan →'),
    clientId() && h('button', { class: 'wide ghost', onclick: connect }, 'I already have data in Google Drive'),
  ];
}

function startWizard() {
  const p = state.profile ?? {};
  ui.draft = {
    name: state.name, sex: 'male', goal: 'build_muscle', experience: 'beginner', activity: 'light', daysPerWeek: '4',
    equipment: 'gym', diet: 'veg', budget: 200, allergies: [], conditions: [], injuries: [],
    wakeTime: '06:30', sleepTime: '22:30', workoutTime: '18:00', ...p,
    useRoutine: Boolean(p.routine),
  };
  for (const [key, value] of Object.entries(p.routine ?? {})) ui.draft[`r_${key}`] = value;
  ui.step = 0;
  render();
  window.scrollTo(0, 0);
}

const STEPS = [
  ['About you', (d) => [
    input('Your name', 'name', { value: d.name, autocomplete: 'given-name' }),
    chips('I am', 'sex', { male: 'Male', female: 'Female' }, d.sex),
    h('div', { class: 'grid' },
      number('Age', 'age', d.age), number('Height (cm)', 'height', d.height),
      number('Weight (kg)', 'weight', d.weight, { step: '0.1' }),
      number('Target kg (optional)', 'targetWeight', d.targetWeight, { step: '0.1' })),
  ]],
  ['Your goal', (d) => [
    chips('In 90 days I want to', 'goal', { build_muscle: '💪 Build muscle', lose_fat: '🔥 Lose fat', attractive: '✨ Look athletic', fitness: '❤️ Get fit' }, d.goal),
    chips('Gym experience', 'experience', { beginner: 'Beginner', intermediate: 'Some', advanced: 'Advanced' }, d.experience),
    chips('Gym days a week', 'daysPerWeek', { 3: '3', 4: '4', 5: '5', 6: '6' }, d.daysPerWeek),
    chips('Equipment', 'equipment', { gym: 'Full gym', dumbbells: 'Dumbbells', none: 'None' }, d.equipment),
    chips('My normal day', 'activity', { sedentary: 'Sitting', light: 'Light', moderate: 'Active', active: 'Very active' }, d.activity),
  ]],
  ['Your food', (d) => [
    chips('Food type', 'diet', { veg: '🥦 Veg', egg: '🥚 Veg + egg', nonveg: '🍗 Non-veg', vegan: '🌱 Vegan' }, d.diet),
    number('Food budget per day (₹)', 'budget', d.budget),
    chips('I cannot eat', 'allergies', { dairy: 'Dairy', nuts: 'Nuts', gluten: 'Wheat', soy: 'Soy', egg: 'Egg', fish: 'Fish' }, d.allergies, true),
    h('label', { class: 'switch' }, h('input', { type: 'checkbox', name: 'useRoutine', checked: d.useRoutine }), 'Build around the meals I already eat'),
    h('div', { class: 'routine' },
      h('p', { class: 'muted' }, 'Morning smoothie (put 0 if you leave it out)'),
      h('div', { class: 'grid' },
        [['Milk (ml)', 'milk', 300], ['Oats (g)', 'oats', 30], ['Bananas', 'banana', 1], ['Nuts (g)', 'nuts', 20],
          ['Protein powder (g)', 'whey', 0], ['Weight gainer (g)', 'gainer', 0],
          ['Protein per 100 g powder', 'wheyProtein', 75], ['Protein per 100 g gainer', 'gainerProtein', 20],
          ['Rotis at dinner', 'roti', 3], ['Bowls of veg', 'sabzi', 1]]
          .map(([label, key, fallback]) => number(label, `r_${key}`, d[`r_${key}`] ?? fallback))),
      chips('Usual outside lunch', 'r_lunch', { rice_thali: 'Rice thali', roti_thali: 'Roti thali', paneer_thali: 'Paneer thali', egg_rice: 'Egg + rice', chicken_rice: 'Chicken + rice' }, d.r_lunch ?? 'rice_thali')),
  ]],
  ['Your day', (d) => [
    h('div', { class: 'grid' },
      input('Wake up', 'wakeTime', { type: 'time', value: d.wakeTime }),
      input('Sleep', 'sleepTime', { type: 'time', value: d.sleepTime }),
      input('Gym', 'workoutTime', { type: 'time', value: d.workoutTime })),
    chips('Health conditions', 'conditions', { heart: 'Heart', diabetes: 'Diabetes', blood_pressure: 'Blood pressure', kidney: 'Kidney', pregnant: 'Pregnant', other: 'Other' }, d.conditions, true),
    chips('Pain or injury', 'injuries', { knee: 'Knee', shoulder: 'Shoulder', back: 'Lower back' }, d.injuries, true),
  ]],
];

function planValues(draft) {
  const values = { ...draft };
  const routine = {};
  for (const key of Object.keys(values)) {
    if (!key.startsWith('r_')) continue;
    routine[key.slice(2)] = values[key];
    delete values[key];
  }
  values.routine = draft.useRoutine ? routine : null;
  return values;
}

// Checks only what the current step asked for, so mistakes show up where they were made.
function stepProblem(step, d) {
  const outside = (v, min, max) => !(Number(v) >= min && Number(v) <= max);
  if (step === 0) {
    if (outside(d.age, 18, 70)) return 'Age must be 18 to 70.';
    if (outside(d.height, 120, 230)) return 'Height must be 120 to 230 cm.';
    if (outside(d.weight, 35, 220)) return 'Weight must be 35 to 220 kg.';
    if (d.targetWeight && outside(d.targetWeight, 35, 220)) return 'Target must be 35 to 220 kg.';
  }
  if (step === 2 && outside(d.budget, 80, 3000)) return 'Budget must be ₹80 to ₹3000.';
  return '';
}

function wizardView() {
  const [title, fields] = STEPS[ui.step];
  const last = ui.step === STEPS.length - 1;
  const error = h('p', { class: 'error', role: 'alert' });
  const keep = (formEl) => {
    Object.assign(ui.draft, readForm(formEl, ['allergies', 'conditions', 'injuries']));
    if (formEl.querySelector('[name=useRoutine]')) ui.draft.useRoutine = formEl.elements.useRoutine.checked;
  };
  const form = h('form', {
    class: 'card slide', novalidate: true,
    onsubmit: (event) => {
      event.preventDefault();
      keep(form);
      error.textContent = stepProblem(ui.step, ui.draft);
      if (error.textContent) return;
      if (!last) { ui.step += 1; render(); window.scrollTo(0, 0); return; }
      try {
        save(newPlan(state, planValues(ui.draft), today()));
      } catch (e) {
        error.textContent = e.message;
        return;
      }
      ui.step = null;
      ui.tab = 'today';
      render();
      window.scrollTo(0, 0);
      toast('Your 90-day plan is ready 🎉');
    },
  },
  fields(ui.draft),
  error,
  h('div', { class: 'actions' },
    h('button', {
      type: 'button', class: 'ghost',
      onclick: () => { keep(form); ui.step = ui.step ? ui.step - 1 : null; render(); },
    }, 'Back'),
    h('button', { type: 'submit' }, last ? 'Build my plan ⚡' : 'Next →')));

  return [
    h('div', { class: 'dots', 'aria-label': `Step ${ui.step + 1} of ${STEPS.length}` },
      STEPS.map((_, i) => h('i', { class: i <= ui.step ? 'on' : '' }))),
    h('h1', {}, title),
    form,
  ];
}

// ---------- today ----------

const logFor = (date) => state.logs[date] ?? { waterMl: 0, done: [] };

function saveLog(date, change) {
  save({ ...state, logs: { ...state.logs, [date]: { ...logFor(date), ...change, at: Date.now() } } });
  render();
}

function toggle(date, id) {
  const { done } = logFor(date);
  const adding = !done.includes(id);
  saveLog(date, { done: adding ? [...done, id] : done.filter((x) => x !== id) });
  if (adding) toast('Nice! Done ✔');
}

const check = (date, id, label) => {
  const on = logFor(date).done.includes(id);
  return h('button', {
    class: on ? 'check on' : 'check', type: 'button', 'aria-pressed': String(on), 'aria-label': `Done: ${label}`,
    onclick: () => toggle(date, id),
  }, '✓');
};

function todayView() {
  const day = dayView(state.profile, state.plan, today());
  const t = state.plan.targets;
  const log = logFor(day.date);
  const tasks = day.schedule.filter((e) => e.type === 'meal' || e.type === 'workout');
  const doneCount = tasks.filter((e) => log.done.includes(e.slot ?? 'workout')).length;
  const glasses = Math.round(t.waterMl / 250);
  const filled = Math.floor(log.waterMl / 250);
  const now = new Date().toTimeString().slice(0, 5);
  const next = tasks.find((e) => !log.done.includes(e.slot ?? 'workout') && e.time >= now) ?? tasks.find((e) => !log.done.includes(e.slot ?? 'workout'));
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return [
    h('section', { class: 'hero' },
      h('div', { class: 'bar' }, h('span', {}, `${hello}${state.name ? `, ${state.name}` : ''} 👋`), syncPill()),
      h('div', { class: 'rings' },
        ring(day.dayNumber, 90, String(day.dayNumber), 'of 90 days', 'a'),
        ring(doneCount, tasks.length, `${doneCount}/${tasks.length}`, 'done today', 'b'),
        ring(log.waterMl, t.waterMl, `${(log.waterMl / 1000).toFixed(2)} L`, 'water', 'c'))),
    day.finished && h('p', { class: 'card' }, '🏆 Your 90 days are complete. Open “Me” to start the next plan.'),
    next
      ? h('div', { class: 'card next' },
        h('div', {}, h('span', { class: 'muted' }, `Next up · ${next.time}`), h('strong', {}, next.title)),
        check(day.date, next.slot ?? 'workout', next.title))
      : h('div', { class: 'card next win' }, h('strong', {}, '🎉 Everything done today. Great work!')),
    h('div', { class: 'card' },
      h('h3', {}, `💧 Water · ${filled} of ${glasses} glasses`),
      h('div', { class: 'glasses' }, Array.from({ length: glasses }, (_, i) => h('button', {
        type: 'button', class: i < filled ? 'glass full' : 'glass', 'aria-label': `Glass ${i + 1}`, 'aria-pressed': String(i < filled),
        // Tapping the last full glass empties it again.
        onclick: () => saveLog(day.date, { waterMl: (i + 1 === filled ? i : i + 1) * 250 }),
      }))),
      h('p', { class: 'muted' }, 'Tap a glass each time you drink 250 ml.')),
    h('div', { class: 'stats' },
      [['🔥', t.calories, 'kcal'], ['🥩', `${t.protein} g`, 'protein'], ['💰', `₹${day.totals.cost}`, 'food today']]
        .map(([icon, value, label]) => h('div', {}, h('em', {}, icon), h('strong', {}, String(value)), h('span', {}, label)))),
    state.plan.warnings.length > 0 && h('div', { class: 'card warn' }, h('ul', {}, state.plan.warnings.map((w) => h('li', {}, w)))),
    h('h2', {}, 'Your day'),
    h('ol', { class: 'timeline' }, day.schedule.filter((e) => e.type !== 'water').map((e, i) => {
      const id = e.type === 'meal' ? e.slot : e.type === 'workout' ? 'workout' : null;
      const icon = { wake: '🌅', meal: '🍽️', workout: '🏋️', sleep: '😴' }[e.type];
      return h('li', { class: `pop${id && log.done.includes(id) ? ' done' : ''}`, vars: { '--i': String(i) } },
        h('span', { class: 'dot' }, icon),
        h('div', {}, h('time', {}, e.time), h('div', {}, e.title)),
        id && check(day.date, id, e.title));
    })),
  ];
}

// ---------- diet ----------

function dietView() {
  const day = dayView(state.profile, state.plan, today());
  const current = ui.dietDay ?? (day.dayNumber - 1) % 7;
  const menu = state.plan.diet[current];
  const m = menu.totals;
  const t = state.plan.targets;
  return [
    h('h1', {}, '🍽️ Your food'),
    h('div', { class: 'scroller' }, state.plan.diet.map((d, i) => h('button', {
      type: 'button', class: i === current ? 'tab on' : 'tab',
      onclick: () => { ui.dietDay = i; render(); },
    }, `Menu ${d.day}`))),
    h('div', { class: 'card rings small' },
      ring(m.kcal, t.calories, String(m.kcal), 'kcal', 'a'),
      ring(m.protein, t.protein, `${m.protein} g`, 'protein', 'b'),
      ring(m.cost, state.profile.budget, `₹${m.cost}`, 'cost', 'c')),
    menu.meals.map((meal, i) => h('details', { class: 'card pop', open: i === 0, vars: { '--i': String(i) } },
      h('summary', {}, h('span', { class: 'muted' }, meal.label), h('strong', {}, meal.name)),
      h('ul', {}, meal.items.map((x) => h('li', {}, `${x.name}: ${x.measure}`))),
      meal.method && h('p', {}, meal.method),
      h('p', { class: 'muted' }, `${meal.totals.kcal} kcal · ${meal.totals.protein} g protein · about ₹${meal.totals.cost}`))),
    h('p', { class: 'muted' }, 'The 7 menus repeat. Weights are raw, before cooking. Prices are estimates.'),
  ];
}

// ---------- gym ----------

function startRest(seconds) {
  clearInterval(ui.timer);
  const end = Date.now() + seconds * 1000;
  const tick = () => {
    const left = Math.max(0, Math.round((end - Date.now()) / 1000));
    toast(left ? `⏱ Rest ${left} s` : 'Go! Next set 💪');
    if (!left) {
      clearInterval(ui.timer);
      navigator.vibrate?.(300);
    }
  };
  ui.timer = setInterval(tick, 1000);
  tick();
}

function exerciseCard(e, index, date) {
  const load = e.weightKg ? `${e.weightKg} kg` : 'Body weight';
  const reps = e.reps.endsWith('sec') ? e.reps : `${e.reps} reps`;
  return h('article', { class: 'card pop', vars: { '--i': String(index) } },
    h('div', { class: 'bar' },
      h('div', {}, h('h3', {}, `${index + 1}. ${e.name}`), h('span', { class: 'muted' }, e.muscle)),
      date && check(date, `ex-${e.id}`, e.name)),
    // The two positions fade into each other to show the movement.
    h('div', { class: 'move' }, e.images.map((src, i) => h('img', { src, alt: `${e.name}, position ${i + 1}`, loading: 'lazy' }))),
    h('div', { class: 'tags' }, h('b', {}, `${e.sets} sets × ${reps}`), h('b', {}, load),
      e.weightKg ? h('span', { class: 'muted' }, e.weightNote) : null),
    h('details', {}, h('summary', {}, 'How to do it'), h('ol', {}, e.steps.map((s) => h('li', {}, s)))),
    date && h('button', { type: 'button', class: 'ghost', onclick: () => startRest(e.rest) }, `⏱ Rest ${e.rest} s`));
}

function workoutBody(w, date) {
  if (w.rest) return [h('p', { class: 'card' }, `😌 ${w.note}`)];
  return [
    h('p', { class: 'card' }, h('strong', {}, '🔥 Warm-up: '), w.warmup),
    w.exercises.map((e, i) => exerciseCard(e, i, date)),
    h('p', { class: 'card' }, h('strong', {}, '🚴 Cardio: '), w.cardio),
    h('p', { class: 'card' }, h('strong', {}, '🧘 Cool-down: '), w.cooldown),
  ];
}

function gymView() {
  const day = dayView(state.profile, state.plan, today());
  return [
    h('h1', {}, `🏋️ ${day.workout.title}`),
    h('p', { class: 'muted' }, day.workout.phase),
    h('p', { class: 'card warn' }, 'Weights are starting guesses. The last 2 reps should be hard but clean. Stop if you feel pain, chest discomfort or dizziness.'),
    workoutBody(day.workout, day.date),
    h('h2', {}, 'Whole week'),
    weekWorkouts(state.profile, state.plan, day.date).map((w) =>
      h('details', { class: 'card' }, h('summary', {}, `${w.name}: ${w.title}`),
        w.rest ? h('p', {}, w.note) : h('ul', {}, w.exercises.map((e) => h('li', {}, `${e.name}: ${e.sets} × ${e.reps}`))))),
  ];
}

// ---------- progress ----------

function weightChart() {
  const points = state.checkins.slice(-12);
  if (points.length < 2) return h('p', { class: 'muted' }, 'Your weight line appears after two check-ins.');
  const weights = points.map((c) => c.weight);
  const min = Math.min(...weights) - 1;
  const max = Math.max(...weights) + 1;
  const xy = points.map((c, i) => [10 + (i * 280) / (points.length - 1), 90 - ((c.weight - min) / (max - min)) * 80]);
  return h('figure', { class: 'chart' },
    h('svg', { viewBox: '0 0 300 100', role: 'img', 'aria-label': `Weight from ${weights[0]} kg to ${weights.at(-1)} kg` },
      h('polyline', { points: xy.map((p) => p.join(',')).join(' '), pathLength: 100 }),
      xy.map(([cx, cy]) => h('circle', { cx, cy, r: 3 }))),
    h('figcaption', {}, h('span', {}, `${points[0].date}: ${weights[0]} kg`), h('span', {}, `${points.at(-1).date}: ${weights.at(-1)} kg`)));
}

// Shrinks the picture before saving; this also drops location data stored in the file.
async function toJpeg(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = h('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty'))), 'image/jpeg', 0.85));
}

const VIEWS = { full: 'Front, full body', upper: 'Front, upper body', side: 'Side' };

function photoFigure(photo, label) {
  const img = h('img', { alt: `${VIEWS[photo.kind]}, ${photo.date}` });
  photoStore.get(photo.id).then((blob) => {
    if (!blob) return;
    img.src = URL.createObjectURL(blob);
    img.onload = () => URL.revokeObjectURL(img.src);
  });
  return h('figure', {}, img, h('figcaption', {}, `${label}: ${photo.date} `, h('button', {
    type: 'button', class: 'link',
    onclick: async () => {
      if (!confirm('Delete this photo?')) return;
      await photoStore.remove(photo.id);
      save({ ...state, photos: state.photos.map((p) => (p.id === photo.id ? { ...p, deleted: true } : p)) });
      render();
    },
  }, 'Delete')));
}

function photoSection() {
  return [
    h('h2', {}, '📸 Progress photos'),
    h('p', { class: 'muted' }, 'Day 1, 30, 60 and 90: same place, light and pose. Kept on this phone, and in your Google Drive if you connect it.'),
    Object.entries(VIEWS).map(([kind, title]) => {
      const mine = state.photos.filter((p) => p.kind === kind && !p.deleted);
      return h('div', { class: 'card' },
        h('h3', {}, title),
        mine.length > 0 && h('div', { class: 'photos' },
          photoFigure(mine[0], 'First'), mine.length > 1 && photoFigure(mine.at(-1), 'Latest')),
        h('label', { class: 'upload' }, '＋ Add photo', h('input', {
          type: 'file', accept: 'image/*',
          onchange: async (event) => {
            const file = event.target.files[0];
            if (!file) return;
            try {
              const id = String(Date.now());
              await photoStore.set(id, await toJpeg(file));
              save({ ...state, photos: [...state.photos, { id, date: today(), kind }] });
              render();
              toast('Photo saved 📸');
            } catch {
              toast('Could not read that photo.');
            }
          },
        })));
    }),
  ];
}

function progressView() {
  const day = dayView(state.profile, state.plan, today());
  const logged = Object.keys(state.logs).filter((d) => d >= state.plan.startDate).length;
  const start = state.profile.weight;
  const change = state.plan.targets.expectedWeight - start;
  const error = h('p', { class: 'error', role: 'alert' });
  const form = h('form', {
    class: 'card', novalidate: true,
    onsubmit: (event) => {
      event.preventDefault();
      const values = readForm(form);
      try {
        save(addCheckin(state, values, today()));
      } catch (e) {
        error.textContent = e.message;
        return;
      }
      render();
      toast('Saved. Your plan is adjusted 👍');
    },
  },
  number('Weight today (kg)', 'weight', state.profile.weight, { step: '0.1' }),
  chips('Workouts felt', 'difficulty', { easy: '😎 Easy', right: '👌 Right', hard: '🥵 Hard' }, 'right'),
  chips('Hunger', 'hunger', { low: 'Low', ok: 'Normal', high: 'Very hungry' }, 'ok'),
  h('details', {}, h('summary', {}, 'Add tape measurements (cm)'),
    h('div', { class: 'grid' }, ['chest', 'waist', 'arm', 'thigh'].map((key) =>
      number(key[0].toUpperCase() + key.slice(1), key, '', { step: '0.5' })))),
  h('label', {}, 'Note', h('textarea', { name: 'notes', rows: 2, maxlength: 500 })),
  error,
  h('button', { type: 'submit', class: 'wide' }, 'Save check-in'));

  return [
    h('h1', {}, '📈 Progress'),
    h('div', { class: 'card rings small' },
      ring(logged, day.dayNumber, `${logged}`, 'days logged', 'a'),
      ring(day.dayNumber, 90, `${Math.round((day.dayNumber / 90) * 100)}%`, 'of the plan', 'b')),
    h('div', { class: 'card' }, h('h3', {}, 'Weight'), weightChart()),
    h('h2', {}, 'Weekly check-in'),
    form,
    h('h2', {}, 'What to expect'),
    h('ol', { class: 'timeline' }, [30, 60, 90].map((d, i) => h('li', {},
      h('span', { class: 'dot' }, ['🌱', '🌿', '🌳'][i]),
      h('div', {}, h('time', {}, `Day ${d}`), h('div', {}, `About ${(start + (change * d) / 90).toFixed(1)} kg`))))),
    h('p', { class: 'muted' }, 'An estimate from your numbers, not a promise.'),
    state.checkins.length > 0 && h('details', { class: 'card' }, h('summary', {}, 'Check-in history'),
      h('ul', {}, state.checkins.slice().reverse().map((c) => h('li', {}, `${c.date}: ${c.weight} kg, ${c.difficulty}${c.notes ? ` · ${c.notes}` : ''}`)))),
    photoSection(),
  ];
}

// ---------- me ----------

async function erase() {
  if (!confirm('Remove all Fit90 data from this phone? Anything already in Google Drive stays there.')) return;
  google.signOut();
  clearTimeout(syncTimer);
  localStorage.removeItem(KEY);
  localStorage.removeItem(SHEET_KEY);
  await photoStore.clear();
  state = emptyState();
  ui.sync = 'idle';
  ui.tab = 'today';
  render();
}

function googleCard() {
  const sheet = localStorage.getItem(SHEET_KEY);
  if (!clientId()) {
    const field = input('Google client ID', 'clientId', { placeholder: '…apps.googleusercontent.com', autocomplete: 'off' });
    return h('div', { class: 'card' },
      h('h3', {}, '☁ Google Drive and Sheets'),
      h('p', {}, 'Not set up yet. Your data is only on this phone.'),
      field,
      h('button', {
        type: 'button', class: 'wide',
        onclick: () => {
          const value = field.querySelector('input').value.trim();
          if (!value.endsWith('.apps.googleusercontent.com')) return toast('That is not a Google client ID.');
          localStorage.setItem(ID_KEY, value);
          google.loadLibrary().catch((e) => toast(e.message));
          render();
        },
      }, 'Save'),
      h('p', {}, h('a', { href: 'https://github.com/civilexpertspmc/fit90#connect-google-drive-and-sheets', target: '_blank', rel: 'noopener' }, 'How to get a client ID')));
  }
  return h('div', { class: 'card' },
    h('h3', {}, '☁ Google Drive and Sheets'),
    h('p', {}, google.signedIn() ? 'Connected. Changes save by themselves.' : 'Tap the button to connect and save.'),
    ui.sync === 'error' && h('p', { class: 'error' }, ui.syncError),
    h('button', { type: 'button', class: 'wide', onclick: () => (google.signedIn() ? runSync() : connect()) }, 'Sync now'),
    sheet && h('p', {}, h('a', { href: sheet, target: '_blank', rel: 'noopener' }, 'Open my Google Sheet ↗')),
    !GOOGLE_CLIENT_ID && h('button', {
      type: 'button', class: 'link',
      onclick: () => { localStorage.removeItem(ID_KEY); google.signOut(); render(); },
    }, 'Change client ID'));
}

function meView() {
  const t = state.plan.targets;
  const line = (label, value) => h('div', { class: 'row' }, h('span', {}, label), h('strong', {}, value));
  return [
    h('h1', {}, `👤 ${state.name || 'Me'}`),
    googleCard(),
    h('div', { class: 'card' },
      h('h3', {}, 'Your numbers'),
      line('At complete rest', `${t.bmr} kcal`),
      line('Used on a normal day', `${t.tdee} kcal`),
      line('Eat each day', `${t.calories} kcal`),
      line('Protein · carbs · fat', `${t.protein} · ${t.carbs} · ${t.fat} g`),
      line('Water', `${t.waterMl} ml`),
      line('BMI', String(t.bmi))),
    h('button', { type: 'button', class: 'wide', onclick: startWizard }, 'Change my details'),
    h('p', { class: 'muted' }, 'Saving new details starts a new 90-day plan from today.'),
    h('button', { type: 'button', class: 'wide ghost danger', onclick: erase }, 'Remove data from this phone'),
    h('p', { class: 'muted' }, 'Fit90 gives general guidance, not medical advice.'),
  ];
}

// ---------- shell ----------

const TABS = {
  today: ['🏠', 'Today', todayView], diet: ['🍽️', 'Food', dietView], gym: ['🏋️', 'Gym', gymView],
  progress: ['📈', 'Progress', progressView], me: ['👤', 'Me', meView],
};

let shown = '';
function render() {
  const wizard = ui.step !== null;
  const ready = Boolean(state.plan) && !wizard;
  const screen = wizard ? `step${ui.step}` : ready ? ui.tab : 'welcome';
  // Entry animations only play when the screen changes, not on every tap.
  app.classList.toggle('enter', screen !== shown);
  shown = screen;
  app.replaceChildren(...(wizard ? wizardView() : ready ? TABS[ui.tab][2]() : welcomeView()).flat(3).filter(Boolean));
  nav.hidden = !ready;
  nav.replaceChildren(...(ready ? Object.entries(TABS).map(([key, [icon, label]]) => h('button', {
    type: 'button', 'aria-current': ui.tab === key ? 'page' : null,
    onclick: () => { ui.tab = key; render(); window.scrollTo(0, 0); },
  }, h('span', {}, icon), label)) : []));
}

if (clientId()) google.loadLibrary().catch(() => {});
render();
if (google.signedIn()) runSync();

// A new day should show the new plan when the app is reopened.
let openedOn = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || today() === openedOn) return;
  openedOn = today();
  ui.dietDay = null;
  render();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
