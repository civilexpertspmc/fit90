// Body-number formulas. Estimates for healthy adults, not medical advice.

const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };

export const GOALS = {
  attractive: 'Look lean and athletic',
  lose_fat: 'Lose fat',
  build_muscle: 'Build muscle',
  fitness: 'General fitness',
};

const round = (n, step = 1) => Math.round(n / step) * step;

export function bmi(weightKg, heightCm) {
  return weightKg / (heightCm / 100) ** 2;
}

export function targets(p, calorieAdjust = 0) {
  const b = bmi(p.weight, p.height);
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * (ACTIVITY[p.activity] ?? ACTIVITY.light) + p.daysPerWeek * 30;

  let delta = 0;
  if (p.goal === 'lose_fat') delta = -Math.min(500, tdee * 0.2);
  else if (p.goal === 'build_muscle') delta = 300;
  else if (p.goal === 'attractive') delta = b >= 23 ? -Math.min(400, tdee * 0.18) : b < 20 ? 250 : -100;
  // Gaining towards a chosen weight: size the surplus to the target, within a safe range.
  const wantsGain = p.targetWeight > p.weight && b < 25;
  if (wantsGain && ['build_muscle', 'attractive'].includes(p.goal)) {
    delta = Math.min(500, Math.max(250, ((p.targetWeight - p.weight) * 7700) / 90));
  }
  // Never put an underweight person on a deficit.
  if (b < 18.5) delta = Math.max(delta, 300);

  const floor = p.sex === 'male' ? 1500 : 1200;
  const calories = round(Math.max(floor, tdee + delta + calorieAdjust), 10);

  const kidney = p.conditions?.includes('kidney');
  // Very high body weight would inflate protein, so cap the reference weight at BMI 27.
  const refWeight = Math.min(p.weight, 27 * (p.height / 100) ** 2);
  const perKg = kidney ? 0.8 : p.goal === 'fitness' ? 1.3 : 1.7;
  const protein = round(refWeight * perKg);
  const fat = round((calories * 0.25) / 9);
  const carbs = round((calories - protein * 4 - fat * 9) / 4);

  const limitFluid = kidney || p.conditions?.includes('heart');
  const waterMl = round(
    limitFluid ? Math.min(2000, p.weight * 30) : Math.min(4500, p.weight * 35 + 500),
    250,
  );

  const kgIn90 = ((calories - tdee) * 90) / 7700;
  return {
    bmi: Math.round(b * 10) / 10,
    bmr: round(bmr),
    tdee: round(tdee, 10),
    calories,
    surplus: round(calories - tdee, 10),
    protein,
    fat,
    carbs,
    waterMl,
    expectedWeight: Math.round((p.weight + kgIn90) * 10) / 10,
  };
}

export function warnings(p, t) {
  const out = [];
  if (p.conditions?.length) {
    out.push('You reported a health condition. Show this plan to your doctor before you start.');
  }
  if (p.conditions?.includes('kidney')) {
    out.push('Protein and water are kept low because of kidney disease. Your doctor must set the real limits.');
  }
  if (t.bmi < 18.5) out.push('Your BMI is below 18.5, so this plan adds food instead of cutting it.');
  if (p.targetWeight) {
    const wanted = p.targetWeight - p.weight;
    const expected = t.expectedWeight - p.weight;
    if (Math.abs(wanted) > Math.abs(expected) + 2 || (wanted * expected < 0 && Math.abs(wanted) > 2)) {
      out.push(
        `Your target of ${p.targetWeight} kg is unlikely to be safe or realistic in 90 days with this goal. ` +
          `Expect about ${t.expectedWeight} kg.`,
      );
    }
  }
  return out;
}
