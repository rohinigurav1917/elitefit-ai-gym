import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import FitnessPlan from '../models/FitnessPlan.js';
import WorkoutTemplate from '../models/WorkoutTemplate.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

const getAI = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing in server/.env');
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

// Fast timeout + multi-model fallback across active Gemini 3 models
const generateJsonWithFallback = async (ai, params) => {
  const models = ['gemini-3.5-flash-lite', 'gemini-3-flash'];
  let lastError;

  for (let i = 0; i < models.length; i++) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model: models[i],
        config: {
          ...params.config,
          maxOutputTokens: 2048,
          temperature: 0.7,
          httpOptions: { timeout: 10000 },
        },
      });
      return JSON.parse(response.text);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
};

// Instant tailored fallback supporting 1 to 8 workout days
const buildFallbackPlan = ({ goal, level, daysPerWeek, dietPreference, equipment, targetCalories }) => {
  const cals = Number(targetCalories) || (goal.includes('Fat Loss') ? 1850 : 2250);
  const proteinG = Math.round((cals * 0.3) / 4);
  const carbsG = Math.round((cals * 0.45) / 4);
  const fatsG = Math.round((cals * 0.25) / 9);

  const isBodyweight = equipment?.includes('No Equipment');
  const isDumbbells = equipment?.includes('Dumbbells');

  const workoutTemplates = [
    {
      day: 'Day 1',
      focus: 'Upper Body Push & Core',
      exercises: isBodyweight
        ? ['Incline Push-Ups - 3 sets x 12 reps', 'Pike Shoulder Press - 3 sets x 10 reps', 'Tricep Bench Dips - 3 sets x 12 reps', 'Forearm Plank - 3 sets x 45 sec']
        : isDumbbells
        ? ['Dumbbell Floor/Bench Press - 4 sets x 10 reps', 'Seated Dumbbell Shoulder Press - 3 sets x 12 reps', 'Dumbbell Lateral Raises - 3 sets x 15 reps', 'Dead Bug Core Hold - 3 sets x 12 reps']
        : ['Barbell Bench Press - 4 sets x 8-10 reps', 'Overhead Dumbbell Press - 3 sets x 10 reps', 'Cable Tricep Pushdowns - 3 sets x 12 reps', 'Hanging Knee Raises - 3 sets x 15 reps'],
    },
    {
      day: 'Day 2',
      focus: 'Lower Body Strength',
      exercises: isBodyweight
        ? ['Bodyweight Squats - 4 sets x 15 reps', 'Reverse Lunges - 3 sets x 12 reps/leg', 'Glute Bridges - 3 sets x 15 reps', 'Standing Calf Raises - 3 sets x 20 reps']
        : isDumbbells
        ? ['Dumbbell Goblet Squats - 4 sets x 12 reps', 'Dumbbell Romanian Deadlifts - 3 sets x 12 reps', 'Dumbbell Walking Lunges - 3 sets x 10 reps/leg', 'Standing Dumbbell Calf Raises - 3 sets x 18 reps']
        : ['Barbell Back Squats - 4 sets x 8-10 reps', 'Romanian Deadlifts - 3 sets x 10 reps', 'Leg Press Machine - 3 sets x 12 reps', 'Seated Calf Raises - 3 sets x 15 reps'],
    },
    {
      day: 'Day 3',
      focus: 'Upper Body Pull & Posture',
      exercises: isBodyweight
        ? ['Doorframe/Table Inverted Rows - 4 sets x 10 reps', 'Superman Back Extensions - 3 sets x 15 reps', 'Towel Bicep Curls - 3 sets x 12 reps', 'Bicycle Crunches - 3 sets x 20 reps']
        : isDumbbells
        ? ['One-Arm Dumbbell Rows - 4 sets x 12 reps', 'Dumbbell Rear Delt Flyes - 3 sets x 15 reps', 'Alternating Dumbbell Curls - 3 sets x 12 reps', 'Russian Twists - 3 sets x 20 reps']
        : ['Lat Pulldowns - 4 sets x 10-12 reps', 'Seated Cable Rows - 3 sets x 12 reps', 'Face Pulls - 3 sets x 15 reps', 'EZ-Bar Bicep Curls - 3 sets x 12 reps'],
    },
    {
      day: 'Day 4',
      focus: 'Full Body Conditioning & Abs',
      exercises: isBodyweight
        ? ['Jumping Jacks - 3 sets x 40 sec', 'Mountain Climbers - 3 sets x 30 sec', 'Step-Back Burpees - 3 sets x 10 reps', 'Side Plank - 3 sets x 30 sec/side']
        : isDumbbells
        ? ['Dumbbell Thrusters - 3 sets x 12 reps', 'Dumbbell Farmers Walk - 3 sets x 40 sec', 'Renegade Rows - 3 sets x 10 reps', 'Weighted Russian Twists - 3 sets x 20 reps']
        : ['Kettlebell/Dumbbell Swings - 4 sets x 15 reps', 'Incline Treadmill Brisk Walk - 15 mins', 'Cable Woodchoppers - 3 sets x 12 reps/side', 'Ab Wheel / Plank - 3 sets x 45 sec'],
    },
    {
      day: 'Day 5',
      focus: 'Glutes, Shoulders & Arms',
      exercises: ['Hip Thrusts - 4 sets x 12 reps', 'Arnold Press - 3 sets x 12 reps', 'Hammer Curls - 3 sets x 12 reps', 'Plank Shoulder Taps - 3 sets x 20 reps'],
    },
    {
      day: 'Day 6',
      focus: 'Active Mobility & Core',
      exercises: ['Cat-Cow & Thoracic Mobility - 3 sets x 10 reps', 'Bodyweight Split Squats - 3 sets x 10 reps/leg', 'Bird-Dog Hold - 3 sets x 12 reps', '20-Min Brisk Walk / Cycling'],
    },
    {
      day: 'Day 7',
      focus: 'Core Stability & Conditioning',
      exercises: ['Dead Bug Holds - 3 sets x 12 reps', 'Glute Bridge March - 3 sets x 16 reps', 'Bird-Dog Extensions - 3 sets x 12 reps', '15-Min Steady Cardio'],
    },
    {
      day: 'Day 8',
      focus: 'Full-Body Athletic Finisher',
      exercises: ['Goblet Squat to Press - 3 sets x 12 reps', 'Push-Up to Renegade Row - 3 sets x 10 reps', 'Reverse Lunge + Knee Drive - 3 sets x 10 reps/leg', 'Plank Hold - 3 sets x 45 sec'],
    },
  ];

  const dietLower = (dietPreference || '').toLowerCase();
  const mealSample = dietLower.includes('jain')
    ? [
        'Breakfast: Moong Dal Chilla (2) with mint-coriander chutney & 1 glass toned milk',
        'Lunch: 2 Multigrain Rotis, 1 bowl Dal Tadka (no onion/garlic), 100g Paneer Bhurji & cucumber salad',
        'Snack: Roasted Makhana (1 bowl) with soaked almonds & walnuts',
        'Dinner: Quinoa & Moong Dal Khichdi with 1 bowl plain curd',
      ]
    : dietLower.includes('egg')
    ? [
        'Breakfast: 3 Egg White + 1 Whole Egg Omelette with 2 multigrain toasts',
        'Lunch: 2 Rotis, 1 bowl Dal, 100g Grilled Paneer/Soya chunks & green salad',
        'Snack: 2 Boiled Eggs with black coffee or green tea',
        'Dinner: 1 bowl Brown Rice, Egg Curry (2 eggs) & sauteed veggies',
      ]
    : dietLower.includes('non-veg')
    ? [
        'Breakfast: 3 Egg Scramble with oats porridge & berries',
        'Lunch: 150g Grilled Chicken Breast, 1 cup steamed rice, dal & salad',
        'Snack: Greek yogurt / curd bowl with 1 scoop whey or roasted chana',
        'Dinner: 150g Tandoori Chicken or Fish Tikka with 2 rotis & stir-fried veggies',
      ]
    : [
        'Breakfast: Besan & Paneer Chilla (2) with 1 bowl curd',
        'Lunch: 2 Rotis, 1 bowl Rajma/Dal, 100g Palak Paneer & kachumber salad',
        'Snack: Roasted Chana & Makhana mix with green tea',
        'Dinner: Soya Chunk & Veggie Pulao with 1 bowl boondi raita',
      ];

  const safeDays = Math.min(8, Math.max(1, Number(daysPerWeek) || 4));

  return {
    summary: `Structured ${safeDays}-day ${level.toLowerCase()} ${goal.toLowerCase()} split tailored for ${equipment} and a ${dietPreference} diet.`,
    dailyCalories: cals,
    macros: { protein: `${proteinG}g`, carbs: `${carbsG}g`, fats: `${fatsG}g` },
    workouts: workoutTemplates.slice(0, safeDays),
    mealSample,
  };
};

// POST /api/ai/generate-plan (Protected)
router.post('/generate-plan', requireAuth, async (req, res) => {
  const { goal, level, daysPerWeek, dietPreference, equipment, targetCalories } = req.body;
  let planData;

  try {
    const ai = getAI();
    const calorieNote = targetCalories
      ? `Target around ${targetCalories} kcal/day.`
      : 'Calculate appropriate daily calories.';

    const prompt = `Create a concise ${daysPerWeek}-day gym workout and Indian nutrition plan for a ${level} user whose goal is ${goal}.
    Diet: ${dietPreference}. Equipment: ${equipment || 'Full Gym'}. ${calorieNote}
    Keep summary to 2 short sentences, 4-5 exercises per day, and 4 daily meals.`;

    planData = await generateJsonWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            dailyCalories: { type: Type.NUMBER },
            macros: {
              type: Type.OBJECT,
              properties: {
                protein: { type: Type.STRING },
                carbs: { type: Type.STRING },
                fats: { type: Type.STRING },
              },
            },
            workouts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  exercises: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
              },
            },
            mealSample: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['summary', 'dailyCalories', 'macros', 'workouts', 'mealSample'],
        },
      },
    });
  } catch (error) {
    console.warn('Gemini busy, serving tailored fallback routine:', error.message);
    planData = buildFallbackPlan({ goal, level, daysPerWeek, dietPreference, equipment, targetCalories });
  }

  try {
    const savedPlan = await FitnessPlan.create({
      userId: req.user._id,
      goal,
      level,
      daysPerWeek,
      dietPreference,
      equipment: equipment || 'Full Gym',
      targetCalories: planData.dailyCalories,
      planData,
    });

    res.status(201).json(savedPlan);
  } catch (dbErr) {
    res.status(500).json({ message: 'Failed to save fitness plan', error: dbErr.message });
  }
});

// POST /api/ai/grocery-list (Protected)
router.post('/grocery-list', requireAuth, async (req, res) => {
  try {
    const ai = getAI();
    const { meals, dietPreference } = req.body;

    const prompt = `Create a concise 7-day Indian grocery shopping list based on these daily meals: ${JSON.stringify(
      meals
    )}. Diet style: ${dietPreference}. Group items into 4 clear categories with 4-6 items per category.`;

    const data = await generateJsonWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  items: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
          },
          required: ['categories'],
        },
      },
    });

    res.json(data);
  } catch {
    res.json({
      categories: [
        { category: 'Proteins & Dairy', items: ['Paneer (400g)', 'Low-fat Curd / Dahi', 'Moong Dal & Chana Dal', 'Soya Chunks'] },
        { category: 'Grains & Staples', items: ['Multigrain Atta', 'Brown Rice / Quinoa', 'Rolled Oats', 'Roasted Makhana'] },
        { category: 'Fresh Vegetables', items: ['Spinach (Palak)', 'Cucumber & Tomatoes', 'Capsicum & Broccoli', 'Coriander & Mint'] },
        { category: 'Healthy Fats & Spices', items: ['Almonds & Walnuts', 'Cow Ghee', 'Cumin, Turmeric & Garam Masala', 'Flaxseeds'] },
      ],
    });
  }
});

// POST /api/ai/exercise-guide (Protected)
router.post('/exercise-guide', requireAuth, async (req, res) => {
  const { exercise, equipment } = req.body;
  try {
    const ai = getAI();
    const prompt = `Provide concise gym coaching guidance for "${exercise}" using "${
      equipment || 'Full Gym'
    }". Keep cues short (1 sentence each).`;

    const data = await generateJsonWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetMuscles: { type: Type.STRING },
            formCues: { type: Type.ARRAY, items: { type: Type.STRING } },
            commonMistake: { type: Type.STRING },
            jointFriendlyAlternative: { type: Type.STRING },
          },
          required: ['targetMuscles', 'formCues', 'commonMistake', 'jointFriendlyAlternative'],
        },
      },
    });

    res.json(data);
  } catch {
    res.json({
      targetMuscles: 'Primary Mover & Core Stabilizers',
      formCues: [
        'Brace your core and keep your spine neutral before starting each rep.',
        'Control the lowering (eccentric) phase for 2 seconds and exhale as you push/pull.',
      ],
      commonMistake: 'Using momentum or rushing reps instead of maintaining full muscle tension.',
      jointFriendlyAlternative: `Lighter Tempo ${exercise} (3 sets x 12 controlled reps)`,
    });
  }
});

// POST /api/ai/swap-item (Protected)
router.post('/swap-item', requireAuth, async (req, res) => {
  try {
    const ai = getAI();
    const { type, currentItem, context } = req.body;

    const prompt =
      type === 'exercise'
        ? `Suggest 1 single replacement gym/home exercise for "${currentItem}" targeting the same muscle group. Context: ${context}. Return ONLY the exercise name with sets and reps (e.g., "Incline Dumbbell Press - 3 sets x 12 reps"), no extra text.`
        : `Suggest 1 single replacement meal for "${currentItem}" with similar calories and protein. Diet preference: ${context}. Return ONLY the meal description, no extra text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { maxOutputTokens: 120, httpOptions: { timeout: 8000 } },
    });

    res.json({ replacement: response.text.trim() });
  } catch (error) {
    console.error('Swap Error:', error.message);
    res.status(500).json({ message: 'Failed to swap item' });
  }
});

// POST /api/ai/analyze-meal (Protected)
router.post('/analyze-meal', requireAuth, async (req, res) => {
  try {
    const ai = getAI();
    const { imageBase64, mimeType, notes } = req.body;
    if (!imageBase64) return res.status(400).json({ message: 'Meal image is required' });

    const data = await generateJsonWithFallback(ai, {
      contents: [
        {
          inlineData: {
            data: imageBase64,
            mimeType: mimeType || 'image/jpeg',
          },
        },
        `Identify the food items in this meal photo and estimate realistic calories and macros. User notes: ${
          notes || 'None'
        }. Keep healthTip concise (1-2 sentences).`,
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mealName: { type: Type.STRING },
            itemsDetected: { type: Type.ARRAY, items: { type: Type.STRING } },
            calories: { type: Type.NUMBER },
            proteinGrams: { type: Type.NUMBER },
            carbsGrams: { type: Type.NUMBER },
            fatsGrams: { type: Type.NUMBER },
            healthTip: { type: Type.STRING },
          },
          required: [
            'mealName',
            'itemsDetected',
            'calories',
            'proteinGrams',
            'carbsGrams',
            'fatsGrams',
            'healthTip',
          ],
        },
      },
    });

    res.json(data);
  } catch (error) {
    console.error('Meal Scan Error:', error.message);
    res.status(500).json({ message: 'Could not analyze meal photo', error: error.message });
  }
});

// GET /api/ai/plans (Protected - returns ONLY the logged-in user's plans)
router.get('/plans', requireAuth, async (req, res) => {
  try {
    const plans = await FitnessPlan.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(15);
    res.json(plans);
  } catch {
    res.status(500).json({ message: 'Failed to fetch saved plans' });
  }
});

// POST /api/ai/clone-template/:templateId (Protected)
router.post('/clone-template/:templateId', requireAuth, async (req, res) => {
  try {
    const tpl = await WorkoutTemplate.findById(req.params.templateId);
    if (!tpl) return res.status(404).json({ message: 'Template not found' });

    const cloned = await FitnessPlan.create({
      userId: req.user._id,
      goal: tpl.goal,
      level: tpl.level,
      daysPerWeek: tpl.daysPerWeek,
      dietPreference: tpl.dietPreference,
      equipment: tpl.equipment,
      targetCalories: tpl.planData?.dailyCalories || 2000,
      planData: tpl.planData,
    });

    res.status(201).json(cloned);
  } catch {
    res.status(500).json({ message: 'Failed to clone template' });
  }
});

// PATCH /api/ai/plans/:id/toggle-exercise (Protected + Ownership Verified)
router.patch('/plans/:id/toggle-exercise', requireAuth, async (req, res) => {
  try {
    const { exerciseKey } = req.body;
    const plan = await FitnessPlan.findOne({ _id: req.params.id, userId: req.user._id });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    const exists = plan.completedExercises.includes(exerciseKey);
    plan.completedExercises = exists
      ? plan.completedExercises.filter((k) => k !== exerciseKey)
      : [...plan.completedExercises, exerciseKey];
    await plan.save();
    res.json(plan);
  } catch {
    res.status(500).json({ message: 'Failed to update checklist' });
  }
});

// DELETE /api/ai/plans/:id (Protected + Ownership Verified)
router.delete('/plans/:id', requireAuth, async (req, res) => {
  try {
    const deleted = await FitnessPlan.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Plan not found' });
    res.json({ message: 'Plan deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete plan' });
  }
});

// POST /api/ai/coach-chat (Protected with multi-model fallback)
router.post('/coach-chat', requireAuth, async (req, res) => {
  const { message, activePlan, history } = req.body;
  const models = ['gemini-3.5-flash-lite', 'gemini-3-flash'];

  const planContext = activePlan
    ? `User's Active Plan: Goal=${activePlan.goal}, Level=${activePlan.level}, Diet=${activePlan.dietPreference}, Target=${activePlan.planData?.dailyCalories} kcal.`
    : 'User has not generated a plan yet.';

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
        .join('\n')
    : '';

  const fullPrompt = `${planContext}\n\nRecent Conversation:\n${recentHistory}\n\nUser: ${message}`;

  try {
    const ai = getAI();
    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: fullPrompt,
          config: {
            maxOutputTokens: 600,
            httpOptions: { timeout: 15000 },
            systemInstruction:
              'You are EliteFit AI Coach, a concise, motivating certified strength and nutrition coach. Reference the user active plan when relevant. Keep answers practical, safe, and easy to read on mobile screens.',
          },
        });
        return res.json({ reply: response.text });
      } catch (err) {
        console.warn(`Coach model ${model} failed:`, err.message);
      }
    }
    throw new Error('All Gemini models failed');
  } catch (error) {
    console.error('Gemini Chat Error:', error.message);
    res.status(500).json({ message: 'Coach unavailable right now' });
  }
});

export default router;