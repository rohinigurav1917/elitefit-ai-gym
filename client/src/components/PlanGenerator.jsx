import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Flame,
  Utensils,
  Loader2,
  RefreshCw,
  CheckSquare,
  Square,
  Timer,
  Printer,
  Megaphone,
  ShoppingCart,
  Info,
  Camera,
  MessageSquare,
  Activity,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Dumbbell,
  Building2,
  PersonStanding,
  Leaf,
  Egg,
  Sprout,
  Beef,
  AlertCircle,
} from 'lucide-react';
import ExerciseFormModal from './ExerciseFormModal';

const EQUIPMENT_OPTIONS = [
  { label: 'Full Gym', value: 'Full Gym', icon: Building2 },
  { label: 'Dumbbells', value: 'Dumbbells Only', icon: Dumbbell },
  { label: 'Bodyweight', value: 'Home (No Equipment)', icon: PersonStanding },
];

const DIET_PRESETS = [
  { label: 'Vegetarian', sub: 'Paneer & Dal', value: 'High Protein Vegetarian', icon: Leaf },
  { label: 'Eggetarian', sub: 'Eggs & Veg', value: 'Eggetarian High Protein', icon: Egg },
  { label: 'Jain Veg', sub: 'No Root Veg', value: 'Jain Vegetarian', icon: Sprout },
  { label: 'Non-Veg', sub: 'Chicken & Fish', value: 'Non-Veg Lean Protein', icon: Beef },
];

export default function PlanGenerator({
  activePlanDoc,
  setActivePlanDoc,
  token,
  prefillCalories,
  onNavigate,
  onOpenAuth,
  user,
}) {
  const [form, setForm] = useState({
    goal: 'Muscle Gain & Toning',
    level: 'Beginner',
    daysPerWeek: 4,
    dietPreference: 'High Protein Vegetarian',
    equipment: 'Full Gym',
    targetCalories: prefillCalories || '',
  });
  const [loading, setLoading] = useState(false);
  const [swappingKey, setSwappingKey] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [formExpanded, setFormExpanded] = useState(!activePlanDoc);
  const [statusMsg, setStatusMsg] = useState('');

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalRestSeconds, setTotalRestSeconds] = useState(60);

  const [groceryList, setGroceryList] = useState(null);
  const [loadingGrocery, setLoadingGrocery] = useState(false);
  const [checkedGroceries, setCheckedGroceries] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);

  const authHeaders = () => ({ headers: { Authorization: `Bearer ${token}` } });

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  useEffect(() => {
    if (prefillCalories) {
      setForm((prev) => ({ ...prev, targetCalories: prefillCalories }));
      setFormExpanded(true);
    }
  }, [prefillCalories]);

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/admin/announcements`)
      .then((res) => setAnnouncements(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const startTimer = (sec) => {
    setTotalRestSeconds(sec);
    setSecondsLeft(sec);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!token) {
      onOpenAuth();
      return;
    }
    setLoading(true);
    setGroceryList(null);
    setStatusMsg('');
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/generate-plan`,
        form,
        authHeaders()
      );
      setActivePlanDoc(data);
      setSelectedDayIdx(0);
      setFormExpanded(false);
    } catch (err) {
      if (err.response?.status !== 401) {
        notify(err.response?.data?.message || 'Could not generate plan right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateGrocery = async () => {
    if (!token) return onOpenAuth();
    if (!activePlanDoc?.planData?.mealSample) return;
    setLoadingGrocery(true);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/grocery-list`,
        {
          meals: activePlanDoc.planData.mealSample,
          dietPreference: activePlanDoc.dietPreference || form.dietPreference,
        },
        authHeaders()
      );
      setGroceryList(data.categories);
      setCheckedGroceries([]);
    } catch {
      notify('Could not generate grocery list right now.');
    } finally {
      setLoadingGrocery(false);
    }
  };

  const handleToggleExercise = async (exerciseKey) => {
    if (!token) return onOpenAuth();
    if (!activePlanDoc?._id) return;
    try {
      const { data } = await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/ai/plans/${activePlanDoc._id}/toggle-exercise`,
        { exerciseKey },
        authHeaders()
      );
      setActivePlanDoc(data);
    } catch {
      const list = activePlanDoc.completedExercises || [];
      const updated = list.includes(exerciseKey)
        ? list.filter((k) => k !== exerciseKey)
        : [...list, exerciseKey];
      setActivePlanDoc({ ...activePlanDoc, completedExercises: updated });
    }
  };

  const handleSwapExercise = async (dayIdx, exIdx, currentItem) => {
    if (!token) return onOpenAuth();
    const key = `ex-${dayIdx}-${exIdx}`;
    setSwappingKey(key);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/swap-item`,
        {
          type: 'exercise',
          currentItem,
          context: `${form.equipment}, ${form.level}`,
        },
        authHeaders()
      );
      const updatedWorkouts = [...activePlanDoc.planData.workouts];
      updatedWorkouts[dayIdx].exercises[exIdx] = data.replacement;
      setActivePlanDoc({
        ...activePlanDoc,
        planData: { ...activePlanDoc.planData, workouts: updatedWorkouts },
      });
    } catch {
      notify('Could not swap exercise right now.');
    } finally {
      setSwappingKey(null);
    }
  };

  const handleSwapMeal = async (mealIdx, currentItem) => {
    if (!token) return onOpenAuth();
    const key = `meal-${mealIdx}`;
    setSwappingKey(key);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/swap-item`,
        {
          type: 'meal',
          currentItem,
          context: form.dietPreference,
        },
        authHeaders()
      );
      const updatedMeals = [...activePlanDoc.planData.mealSample];
      updatedMeals[mealIdx] = data.replacement;
      setActivePlanDoc({
        ...activePlanDoc,
        planData: { ...activePlanDoc.planData, mealSample: updatedMeals },
      });
    } catch {
      notify('Could not swap meal right now.');
    } finally {
      setSwappingKey(null);
    }
  };

  const plan = activePlanDoc?.planData;
  const completedList = activePlanDoc?.completedExercises || [];
  const workouts = plan?.workouts || [];
  const currentWorkout = workouts[selectedDayIdx] || workouts[0];

  const dayExercises = currentWorkout?.exercises || [];
  const dayCompletedCount = dayExercises.filter((_, idx) =>
    completedList.includes(`${selectedDayIdx}-${idx}`)
  ).length;
  const dayProgressPct = dayExercises.length
    ? Math.round((dayCompletedCount / dayExercises.length) * 100)
    : 0;

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    secondsLeft > 0 ? circumference - (secondsLeft / totalRestSeconds) * circumference : 0;

  return (
    <div className="animate-panel space-y-4 pb-4">
      {/* Styled Dark-Mode Toast Notification */}
      {statusMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-[#1F2833] border border-red-500/40 text-red-200 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Mobile Quick-Action Bento Header */}
      <div className="no-print glow-card rounded-2xl p-4 space-y-3">
        <div>
          <p className="text-[11px] text-[#66FCF1] font-semibold">
            {user ? `Ready to train, ${user.name.split(' ')[0]}?` : 'Welcome to EliteFit AI'}
          </p>
          <h1 className="text-base sm:text-xl font-bold text-white leading-snug">
            {plan ? `${activePlanDoc.goal} • ${plan.dailyCalories} kcal` : 'Your AI Personal Trainer'}
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#242e3d] border border-[#66FCF1]/30 text-[11px] font-semibold text-gray-100 active:scale-95 transition cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#66FCF1] shrink-0" />
            <span>Scan Meal</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#242e3d] border border-[#00e676]/30 text-[11px] font-semibold text-gray-100 active:scale-95 transition cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 text-[#00e676] shrink-0" />
            <span>Tracker</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('coach')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#242e3d] border border-purple-400/30 text-[11px] font-semibold text-gray-100 active:scale-95 transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span>AI Coach</span>
          </button>
        </div>
      </div>

      {/* Gym Announcements Banner */}
      {announcements.length > 0 && (
        <div className="no-print bg-[#1F2833]/90 border border-[#66FCF1]/30 rounded-2xl p-3.5 flex items-start gap-3">
          <Megaphone className="w-5 h-5 text-[#66FCF1] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="px-2 py-0.5 rounded-full bg-[#66FCF1]/20 text-[#66FCF1] font-bold mr-2">
              {announcements[0].badge}
            </span>
            <strong className="text-white">{announcements[0].title}: </strong>
            <span className="text-gray-200">{announcements[0].message}</span>
          </div>
        </div>
      )}

      {/* Collapsible Generator Form Card */}
      <div className="no-print glow-card rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setFormExpanded(!formExpanded)}
          className="w-full p-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#66FCF1]" />
            <span className="font-bold text-white text-sm sm:text-base">
              {plan ? 'Customize / Generate New Routine' : 'Build Your AI Routine'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {form.targetCalories && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#00e676]/20 text-[#00e676]">
                {form.targetCalories} kcal
              </span>
            )}
            {formExpanded ? (
              <ChevronUp className="w-4 h-4 text-gray-300" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-300" />
            )}
          </div>
        </button>

        {formExpanded && (
          <form
            onSubmit={handleGenerate}
            className="px-4 pb-5 pt-2 space-y-4 border-t border-gray-800/80"
          >
            <div>
              <label className="block text-xs text-gray-300 mb-2">Training Setup</label>
              <div className="grid grid-cols-3 gap-2">
                {EQUIPMENT_OPTIONS.map((eq) => {
                  const Icon = eq.icon;
                  const active = form.equipment === eq.value;
                  return (
                    <button
                      type="button"
                      key={eq.value}
                      onClick={() => setForm({ ...form, equipment: eq.value })}
                      className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-2xl border transition active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-[#66FCF1]/20 text-[#66FCF1] border-[#66FCF1] shadow-[0_0_15px_rgba(102,252,241,0.18)]'
                          : 'bg-[#263140] text-gray-200 border-gray-700 hover:border-gray-500'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-bold tracking-tight leading-none">
                        {eq.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-300 mb-2">Indian Diet Style</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIET_PRESETS.map((diet) => {
                  const Icon = diet.icon;
                  const active = form.dietPreference === diet.value;
                  return (
                    <button
                      type="button"
                      key={diet.value}
                      onClick={() => setForm({ ...form, dietPreference: diet.value })}
                      className={`flex flex-col items-center justify-center text-center py-3 px-2 rounded-2xl border transition active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-[#00e676]/20 border-[#00e676] text-white shadow-[0_0_15px_rgba(0,230,118,0.15)]'
                          : 'bg-[#263140] border-gray-700 text-gray-100 hover:border-gray-500'
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-xl mb-1.5 ${
                          active ? 'bg-[#00e676] text-[#1a1c24]' : 'bg-[#1a1c24] text-gray-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-xs font-bold leading-tight">{diet.label}</div>
                      <div className="text-[10px] text-gray-300 mt-0.5 leading-tight">{diet.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-gray-300 mb-1">Fitness Goal</label>
                <select
                  value={form.goal}
                  onChange={(e) => setForm({ ...form, goal: e.target.value })}
                  className="w-full bg-[#242e3d] text-white p-3 rounded-xl border border-gray-600 focus:border-[#66FCF1] outline-none text-sm"
                >
                  <option>Fat Loss & Conditioning</option>
                  <option>Muscle Gain & Toning</option>
                  <option>Strength & Endurance</option>
                  <option>Home Bodyweight Fitness</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Experience Level</label>
                <select
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                  className="w-full bg-[#242e3d] text-white p-3 rounded-xl border border-gray-600 focus:border-[#66FCF1] outline-none text-sm"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5">Workout Days</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setForm({ ...form, daysPerWeek: d })}
                      className={`py-2 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer ${
                        form.daysPerWeek === d
                          ? 'bg-[#66FCF1] text-[#1a1c24] border-[#66FCF1]'
                          : 'bg-[#263140] text-gray-100 border-gray-600'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Custom Diet Preference</label>
                <input
                  type="text"
                  value={form.dietPreference}
                  onChange={(e) => setForm({ ...form, dietPreference: e.target.value })}
                  className="w-full bg-[#242e3d] text-white p-3 rounded-xl border border-gray-600 focus:border-[#66FCF1] outline-none text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(102,252,241,0.3)] active:scale-98 transition cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Crafting Your Routine...
                </>
              ) : (
                'Generate AI Routine'
              )}
            </button>
          </form>
        )}
      </div>

      {/* Generated Routine Dashboard */}
      {plan && (
        <div className="animate-panel space-y-4">
          <div className="no-print glow-card p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {secondsLeft > 0 ? (
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <svg className="w-10 h-10 -rotate-90">
                    <circle
                      cx="20"
                      cy="20"
                      r={radius}
                      stroke="#2a3441"
                      strokeWidth="3.5"
                      fill="transparent"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r={radius}
                      stroke="#00e676"
                      strokeWidth="3.5"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[11px] font-mono font-bold text-[#00e676]">
                    {secondsLeft}
                  </span>
                </div>
              ) : (
                <div className="p-2 rounded-xl bg-[#263140] text-[#66FCF1]">
                  <Timer className="w-4 h-4" />
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startTimer(60)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#263140] text-xs font-bold text-[#66FCF1] border border-[#66FCF1]/35 active:scale-95 transition cursor-pointer"
                >
                  60s Rest
                </button>
                <button
                  type="button"
                  onClick={() => startTimer(90)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#263140] text-xs font-bold text-[#66FCF1] border border-[#66FCF1]/35 active:scale-95 transition cursor-pointer"
                >
                  90s Rest
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleGenerateGrocery}
                disabled={loadingGrocery}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00e676]/20 text-xs font-bold text-[#00e676] border border-[#00e676]/35 active:scale-95 transition cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{loadingGrocery ? 'Loading...' : 'Grocery List'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#263140] text-xs font-bold text-gray-100 border border-gray-600 active:scale-95 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#66FCF1]" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {groceryList && (
            <div className="print-card glow-card p-5 rounded-2xl border-[#00e676]/40 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#00e676] flex items-center gap-2 text-sm">
                  <ShoppingCart className="w-4 h-4" /> Weekly Indian Grocery Checklist
                </h3>
                <button
                  onClick={() => setGroceryList(null)}
                  className="text-xs text-gray-300 hover:text-white cursor-pointer"
                >
                  Hide
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {groceryList.map((cat, cIdx) => (
                  <div key={cIdx} className="bg-[#242e3d] p-3.5 rounded-xl space-y-2">
                    <div className="font-bold text-[#66FCF1]">{cat.category}</div>
                    {cat.items?.map((item, iIdx) => {
                      const gKey = `${cIdx}-${iIdx}`;
                      const checked = checkedGroceries.includes(gKey);
                      return (
                        <div
                          key={iIdx}
                          onClick={() =>
                            setCheckedGroceries((prev) =>
                              checked ? prev.filter((x) => x !== gKey) : [...prev, gKey]
                            )
                          }
                          className={`flex items-center gap-2 cursor-pointer ${
                            checked ? 'line-through text-gray-400' : 'text-gray-100'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#00e676] shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-gray-400 shrink-0" />
                          )}
                          <span>{item}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="print-card glow-card p-4 sm:p-5 rounded-2xl border-[#00e676]/30">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-[#00e676] font-bold text-sm sm:text-base">
                <Flame className="w-4 h-4" />
                <span>{plan.dailyCalories} kcal / day</span>
              </div>
              <span className="text-[11px] text-gray-300">{activePlanDoc.equipment}</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-200 mb-3.5 leading-relaxed">{plan.summary}</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#242e3d] p-2.5 rounded-xl border border-[#66FCF1]/20">
                <div className="text-[11px] text-gray-300">Protein</div>
                <div className="font-extrabold text-[#66FCF1] text-sm sm:text-base">
                  {plan.macros?.protein}
                </div>
              </div>
              <div className="bg-[#242e3d] p-2.5 rounded-xl border border-gray-700">
                <div className="text-[11px] text-gray-300">Carbs</div>
                <div className="font-extrabold text-white text-sm sm:text-base">
                  {plan.macros?.carbs}
                </div>
              </div>
              <div className="bg-[#242e3d] p-2.5 rounded-xl border border-gray-700">
                <div className="text-[11px] text-gray-300">Fats</div>
                <div className="font-extrabold text-white text-sm sm:text-base">
                  {plan.macros?.fats}
                </div>
              </div>
            </div>
          </div>

          {workouts.length > 0 && currentWorkout && (
            <div className="print-card glow-card p-4 sm:p-5 rounded-2xl space-y-4">
              <div className="no-print flex flex-wrap gap-2">
                {workouts.map((w, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer ${
                      selectedDayIdx === idx
                        ? 'bg-[#66FCF1] text-[#1a1c24] shadow-[0_0_12px_rgba(102,252,241,0.3)]'
                        : 'bg-[#2a3647] text-gray-100 border border-[#66FCF1]/25 hover:bg-[#334155]'
                    }`}
                  >
                    {w.day}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-white">{currentWorkout.day}</span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#00e676]/15 text-[#00e676]">
                    {dayProgressPct}% Done
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#b5f8f2] leading-relaxed">
                  {currentWorkout.focus}
                </p>
                <div className="w-full h-2 bg-[#263140] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${dayProgressPct}%` }}
                    className="h-full bg-linear-to-r from-[#66FCF1] to-[#00e676] transition-all duration-300"
                  />
                </div>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-gray-100">
                {currentWorkout.exercises?.map((ex, exIdx) => {
                  const checkKey = `${selectedDayIdx}-${exIdx}`;
                  const isDone = completedList.includes(checkKey);
                  const swapId = `ex-${selectedDayIdx}-${exIdx}`;

                  return (
                    <li
                      key={exIdx}
                      className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition ${
                        isDone
                          ? 'bg-[#242e3d]/60 border-[#00e676]/30'
                          : 'bg-[#242e3d] border-gray-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleExercise(checkKey)}
                        className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                      >
                        {isDone ? (
                          <CheckSquare className="w-4 h-4 text-[#00e676] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
                        )}
                        <span className={`leading-snug ${isDone ? 'line-through text-gray-400' : ''}`}>
                          {ex}
                        </span>
                      </button>

                      <div className="no-print flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Form Cues & Injury Modification"
                          onClick={() => {
                            if (!token) return onOpenAuth();
                            setSelectedExercise({ dayIdx: selectedDayIdx, exIdx, name: ex });
                          }}
                          className="p-2 rounded-lg bg-[#1a1c24] text-gray-200 hover:text-[#00e676] active:scale-90 transition cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Swap Exercise"
                          onClick={() => handleSwapExercise(selectedDayIdx, exIdx, ex)}
                          disabled={swappingKey === swapId}
                          className="p-2 rounded-lg bg-[#1a1c24] text-gray-200 hover:text-[#66FCF1] active:scale-90 transition cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              swappingKey === swapId ? 'animate-spin text-[#66FCF1]' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="print-card glow-card p-4 sm:p-5 rounded-2xl">
            <div className="flex items-center gap-2 text-[#66FCF1] font-bold text-sm sm:text-base mb-3">
              <Utensils className="w-4 h-4" />
              <span>Daily Nutrition Plan</span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-gray-100">
              {plan.mealSample?.map((meal, idx) => {
                const swapId = `meal-${idx}`;
                return (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 bg-[#242e3d] p-3 rounded-xl border border-gray-700"
                  >
                    <span className="leading-snug">{meal}</span>
                    <button
                      type="button"
                      title="Swap Meal"
                      onClick={() => handleSwapMeal(idx, meal)}
                      disabled={swappingKey === swapId}
                      className="no-print p-2 rounded-lg bg-[#1a1c24] text-gray-200 hover:text-[#00e676] shrink-0 active:scale-90 transition cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          swappingKey === swapId ? 'animate-spin text-[#00e676]' : ''
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <ExerciseFormModal
        exercise={selectedExercise?.name}
        equipment={activePlanDoc?.equipment || form.equipment}
        token={token}
        onClose={() => setSelectedExercise(null)}
        onApplyModification={(newExercise) => {
          if (!selectedExercise || !activePlanDoc) return;
          const updatedWorkouts = [...activePlanDoc.planData.workouts];
          updatedWorkouts[selectedExercise.dayIdx].exercises[selectedExercise.exIdx] = newExercise;
          setActivePlanDoc({
            ...activePlanDoc,
            planData: { ...activePlanDoc.planData, workouts: updatedWorkouts },
          });
        }}
      />
    </div>
  );
}