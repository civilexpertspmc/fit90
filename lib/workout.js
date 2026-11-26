// Exercise photos: yuhonas/free-exercise-db (public domain), loaded from GitHub.
const PHOTOS = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

// load: starting weight as a fraction of body weight for a beginner man.
// Dumbbell loads are per dumbbell. needs: equipment level required. avoid: injuries.
const ex = (name, photo, muscle, needs, load, unit, avoid, ...steps) =>
  ({ name, photo, muscle, needs, load, unit, avoid, steps });

export const EXERCISES = {
  benchPress: ex('Barbell bench press', 'Barbell_Bench_Press_-_Medium_Grip', 'Chest', 'gym', 0.4, 'barbell total', ['shoulder'], 'Lie flat, feet on the floor, shoulder blades pulled back.', 'Lower the bar slowly to mid-chest.', 'Press up until arms are straight.'),
  dbPress: ex('Dumbbell bench press', 'Dumbbell_Bench_Press', 'Chest', 'dumbbells', 0.12, 'each dumbbell', [], 'Lie flat holding a dumbbell above each shoulder.', 'Lower until elbows are just below the bench.', 'Press up without clashing the weights.'),
  inclinePress: ex('Incline dumbbell press', 'Incline_Dumbbell_Press', 'Upper chest', 'gym', 0.1, 'each dumbbell', ['shoulder'], 'Set the bench to about 30 degrees.', 'Lower dumbbells to upper chest.', 'Press up and slightly together.'),
  pushup: ex('Push-up', 'Pushups', 'Chest', 'none', 0, 'bodyweight', [], 'Hands slightly wider than shoulders, body in one line.', 'Lower chest close to the floor.', 'Push back up. Drop to your knees if needed.'),
  inclinePushup: ex('Incline push-up', 'Incline_Push-Up', 'Chest', 'none', 0, 'bodyweight', [], 'Hands on a sturdy table or bench.', 'Lower chest to the edge.', 'Push back to straight arms.'),
  shoulderPress: ex('Dumbbell shoulder press', 'Dumbbell_Shoulder_Press', 'Shoulders', 'dumbbells', 0.08, 'each dumbbell', ['shoulder'], 'Sit upright, dumbbells at ear height.', 'Press overhead without arching your back.', 'Lower slowly to ear height.'),
  lateralRaise: ex('Side lateral raise', 'Side_Lateral_Raise', 'Side shoulders', 'dumbbells', 0.05, 'each dumbbell', ['shoulder'], 'Stand with dumbbells by your sides.', 'Raise arms out to shoulder height, elbows soft.', 'Lower for a count of three.'),
  reverseFly: ex('Rear delt fly', 'Reverse_Flyes', 'Rear shoulders', 'dumbbells', 0.04, 'each dumbbell', [], 'Lie chest-down on an incline or hinge forward.', 'Raise arms out to the sides.', 'Squeeze shoulder blades, then lower.'),
  pushdown: ex('Triceps pushdown', 'Triceps_Pushdown', 'Triceps', 'gym', 0.2, 'cable stack', [], 'Elbows tucked at your sides.', 'Push the bar down until arms are straight.', 'Let it rise to chest height only.'),
  overheadExt: ex('Overhead triceps extension', 'Standing_Dumbbell_Triceps_Extension', 'Triceps', 'dumbbells', 0.12, 'one dumbbell, both hands', ['shoulder'], 'Hold one dumbbell overhead with both hands.', 'Bend elbows to lower it behind your head.', 'Straighten without flaring elbows.'),
  benchDip: ex('Bench dip', 'Bench_Dips', 'Triceps', 'none', 0, 'bodyweight', ['shoulder'], 'Hands on the bench edge behind you.', 'Bend elbows to about 90 degrees.', 'Push back up.'),
  latPulldown: ex('Lat pulldown', 'Wide-Grip_Lat_Pulldown', 'Back width', 'gym', 0.4, 'cable stack', [], 'Grip wider than shoulders, thighs locked.', 'Pull the bar to your upper chest.', 'Return slowly to straight arms.'),
  cableRow: ex('Seated cable row', 'Seated_Cable_Rows', 'Mid back', 'gym', 0.35, 'cable stack', [], 'Sit tall, knees slightly bent.', 'Pull the handle to your stomach.', 'Reach forward without rounding your back.'),
  dbRow: ex('One-arm dumbbell row', 'One-Arm_Dumbbell_Row', 'Back', 'dumbbells', 0.14, 'one dumbbell', [], 'One knee and hand on a bench, back flat.', 'Pull the dumbbell to your hip.', 'Lower fully. Do both sides.'),
  facePull: ex('Face pull', 'Face_Pull', 'Rear shoulders', 'gym', 0.15, 'cable stack', [], 'Rope set at face height.', 'Pull towards your forehead, elbows high.', 'Return under control.'),
  superman: ex('Superman hold', 'Superman', 'Lower back', 'none', 0, 'bodyweight', ['back'], 'Lie face down, arms forward.', 'Lift arms and legs a few inches.', 'Hold two seconds and lower.'),
  curl: ex('Dumbbell biceps curl', 'Dumbbell_Bicep_Curl', 'Biceps', 'dumbbells', 0.1, 'each dumbbell', [], 'Stand tall, palms forward, elbows by your ribs.', 'Curl up without swinging.', 'Lower all the way for a count of three.'),
  hammerCurl: ex('Hammer curl', 'Hammer_Curls', 'Biceps and forearm', 'dumbbells', 0.1, 'each dumbbell', [], 'Palms face each other.', 'Curl up keeping that grip.', 'Lower slowly.'),
  squat: ex('Barbell squat', 'Barbell_Squat', 'Legs and glutes', 'gym', 0.4, 'barbell total', ['knee', 'back'], 'Bar on upper back, feet shoulder width.', 'Sit down and back until thighs are level.', 'Drive up through your whole foot.'),
  gobletSquat: ex('Goblet squat', 'Goblet_Squat', 'Legs and glutes', 'dumbbells', 0.18, 'one dumbbell', ['knee'], 'Hold a dumbbell at your chest.', 'Squat between your knees, chest up.', 'Stand and squeeze your glutes.'),
  bwSquat: ex('Bodyweight squat', 'Bodyweight_Squat', 'Legs', 'none', 0, 'bodyweight', ['knee'], 'Feet shoulder width.', 'Sit back and down.', 'Stand up fully.'),
  legPress: ex('Leg press', 'Leg_Press', 'Legs', 'gym', 0.8, 'machine plates', ['knee'], 'Feet shoulder width on the platform.', 'Lower until knees are near 90 degrees.', 'Press without locking knees hard.'),
  rdl: ex('Romanian deadlift', 'Romanian_Deadlift', 'Hamstrings and glutes', 'gym', 0.4, 'barbell total', ['back'], 'Stand holding the bar, knees soft.', 'Push hips back, bar close to legs, back flat.', 'Drive hips forward to stand.'),
  dbRdl: ex('Dumbbell stiff-leg deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Hamstrings', 'dumbbells', 0.14, 'each dumbbell', ['back'], 'Dumbbells in front of thighs.', 'Hinge at hips with a flat back.', 'Return by squeezing glutes.'),
  lunge: ex('Dumbbell lunge', 'Dumbbell_Lunges', 'Legs and glutes', 'dumbbells', 0.08, 'each dumbbell', ['knee'], 'Step forward with one leg.', 'Lower the back knee towards the floor.', 'Push back to standing and switch.'),
  legExt: ex('Leg extension', 'Leg_Extensions', 'Front thighs', 'gym', 0.3, 'machine stack', ['knee'], 'Sit with the pad above your ankles.', 'Straighten your knees.', 'Lower slowly.'),
  legCurl: ex('Lying leg curl', 'Lying_Leg_Curls', 'Hamstrings', 'gym', 0.25, 'machine stack', [], 'Lie face down, pad above heels.', 'Curl heels towards your hips.', 'Lower with control.'),
  bridge: ex('Glute bridge', 'Butt_Lift_Bridge', 'Glutes', 'none', 0, 'bodyweight', [], 'Lie on your back, knees bent.', 'Lift hips until body is straight from knees to shoulders.', 'Squeeze two seconds and lower.'),
  calfRaise: ex('Standing calf raise', 'Standing_Dumbbell_Calf_Raise', 'Calves', 'dumbbells', 0.14, 'each dumbbell', [], 'Stand with balls of feet on a step if possible.', 'Rise as high as you can.', 'Lower below step level.'),
  plank: ex('Plank', 'Plank', 'Core', 'none', 0, 'seconds', ['shoulder'], 'Forearms under shoulders.', 'Body in one straight line.', 'Breathe and hold.'),
  crunch: ex('Crunch', 'Crunches', 'Abs', 'none', 0, 'bodyweight', ['back'], 'Lie on your back, knees bent.', 'Curl shoulders off the floor.', 'Lower slowly, do not pull your neck.'),
  airBike: ex('Bicycle crunch', 'Air_Bike', 'Abs and obliques', 'none', 0, 'bodyweight', ['back'], 'Lie back, hands by your head.', 'Bring opposite elbow and knee together.', 'Alternate smoothly.'),
};

// Each slot lists choices in order of preference; the first one the user can do is used.
const SPLITS = {
  push: ['Chest, shoulders, triceps', [['benchPress', 'dbPress', 'pushup'], ['inclinePress', 'dbPress', 'inclinePushup'], ['shoulderPress', 'pushup'], ['lateralRaise', 'inclinePushup'], ['pushdown', 'overheadExt', 'benchDip', 'inclinePushup'], ['plank', 'crunch', 'bridge']]],
  pull: ['Back and biceps', [['latPulldown', 'dbRow', 'superman', 'bridge'], ['cableRow', 'dbRow', 'bridge'], ['facePull', 'reverseFly', 'superman'], ['curl', 'bridge'], ['hammerCurl'], ['crunch', 'plank']]],
  legs: ['Legs and core', [['squat', 'gobletSquat', 'bwSquat', 'bridge'], ['rdl', 'dbRdl', 'bridge'], ['legPress', 'lunge', 'bridge'], ['legCurl', 'superman'], ['calfRaise'], ['airBike', 'plank']]],
  upper: ['Upper body', [['dbPress', 'pushup'], ['latPulldown', 'dbRow', 'superman'], ['shoulderPress', 'inclinePushup'], ['cableRow', 'dbRow', 'reverseFly'], ['curl'], ['pushdown', 'overheadExt', 'benchDip']]],
  full: ['Full body', [['gobletSquat', 'bwSquat', 'bridge'], ['dbPress', 'pushup'], ['latPulldown', 'dbRow', 'superman'], ['dbRdl', 'bridge'], ['lateralRaise', 'reverseFly', 'inclinePushup'], ['curl', 'bridge'], ['plank', 'crunch']]],
};

// Index 0 = Monday. null = rest day.
const WEEKS = {
  3: ['full', null, 'full', null, 'full', null, null],
  4: ['upper', 'legs', null, 'upper', 'legs', null, null],
  5: ['push', 'pull', 'legs', null, 'upper', 'legs', null],
  6: ['push', 'pull', 'legs', 'push', 'pull', 'legs', null],
};

const PHASES = [
  { until: 28, name: 'Phase 1: learn the movements', sets: 3, reps: 15, rest: 60, step: 0 },
  { until: 56, name: 'Phase 2: build strength', sets: 3, reps: 12, rest: 75, step: 1 },
  { until: 84, name: 'Phase 3: build muscle', sets: 4, reps: 10, rest: 90, step: 2 },
  { until: 90, name: 'Final week: lighter, recover', sets: 2, reps: 12, rest: 60, step: 0 },
];

export function phaseFor(day) {
  return PHASES.find((ph) => day <= ph.until) ?? PHASES.at(-1);
}

const LEVEL = { none: 0, dumbbells: 1, gym: 2 };
const EXPERIENCE = { beginner: 1, intermediate: 1.35, advanced: 1.7 };

export function startWeight(exercise, profile, step = 0, loadFactor = 1) {
  if (!exercise.load) return null;
  let kg = profile.weight * exercise.load * EXPERIENCE[profile.experience] * loadFactor;
  if (profile.sex === 'female') kg *= 0.6;
  if (profile.age > 50) kg *= 0.8;
  if (profile.conditions.length) kg *= 0.8;
  const increment = exercise.load >= 0.2 ? 5 : 2.5;
  kg += step * (exercise.load >= 0.2 ? 5 : 1.25);
  const grid = kg < 10 ? 2.5 : increment === 5 ? 5 : 2.5;
  return Math.max(2.5, Math.round(kg / grid) * grid);
}

function pick(choices, profile, used) {
  return choices.find((id) => {
    const e = EXERCISES[id];
    return !used.has(id)
      && LEVEL[e.needs] <= LEVEL[profile.equipment]
      && !e.avoid.some((injury) => profile.injuries.includes(injury));
  });
}

export function workoutDay(profile, dayNumber, weekdayIndex, loadFactor = 1) {
  const phase = phaseFor(dayNumber);
  const key = WEEKS[profile.daysPerWeek][weekdayIndex];
  if (!key) {
    return { rest: true, title: 'Rest and recovery', phase: phase.name, note: 'Walk 20-30 minutes and stretch. Muscles grow while you rest.', exercises: [] };
  }
  const [title, slots] = SPLITS[key];
  const used = new Set();
  const exercises = [];
  for (const choices of slots) {
    const id = pick(choices, profile, used);
    if (!id) continue;
    used.add(id);
    const e = EXERCISES[id];
    exercises.push({
      id,
      name: e.name,
      muscle: e.muscle,
      sets: phase.sets,
      reps: e.unit === 'seconds' ? `${20 + phase.step * 15} sec` : `${phase.reps}`,
      rest: phase.rest,
      weightKg: startWeight(e, profile, phase.step, loadFactor),
      weightNote: e.unit,
      steps: e.steps,
      images: [`${PHOTOS}/${e.photo}/0.jpg`, `${PHOTOS}/${e.photo}/1.jpg`],
    });
  }
  const gentle = profile.conditions.length || profile.age > 50;
  return {
    rest: false,
    title,
    phase: phase.name,
    warmup: '8 minutes brisk walk or cycling, arm and leg circles, then one light set of the first exercise.',
    cardio: profile.goal === 'build_muscle' ? '10 minutes easy walking.' : gentle ? '15 minutes easy walking.' : '20 minutes incline walk or cycling.',
    cooldown: '5 minutes of stretching.',
    exercises,
  };
}
