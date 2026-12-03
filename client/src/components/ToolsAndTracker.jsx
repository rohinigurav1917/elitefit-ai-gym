import { useState, useEffect } from 'react';
import axios from 'axios';
import { Calculator, Droplets, Beef, Scale, ArrowRight, TrendingUp } from 'lucide-react';

export default function ToolsAndTracker({ token, onApplyCalories, onOpenAuth, onLogsUpdated }) {
  const [calc, setCalc] = useState({
    gender: 'female',
    age: 22,
    weight: 58,
    height: 162,
    activity: 1.55,
    goalType: 'maintain',
  });
  const [calcResult, setCalcResult] = useState(null);

  const [logs, setLogs] = useState([]);
  const [todayLog, setTodayLog] = useState({ waterMl: 0, proteinGrams: 0, weightKg: '' });
  const [weightInput, setWeightInput] = useState('');

  const calculateMacros = (e) => {
    e.preventDefault();
    const w = Number(calc.weight);
    const h = Number(calc.height);
    const a = Number(calc.age);

    const bmi = (w / ((h / 100) * (h / 100))).toFixed(1);
    const bmr =
      calc.gender === 'male'
        ? 10 * w + 6.25 * h - 5 * a + 5
        : 10 * w + 6.25 * h - 5 * a - 161;
    let tdee = Math.round(bmr * Number(calc.activity));
    if (calc.goalType === 'cut') tdee -= 350;
    if (calc.goalType === 'bulk') tdee += 300;

    const protein = Math.round(w * 1.8);
    const fats = Math.round((tdee * 0.25) / 9);
    const carbs = Math.round((tdee - protein * 4 - fats * 9) / 4);

    setCalcResult({ bmi, tdee, protein, carbs, fats });
  };

  useEffect(() => {
    if (!token) return;
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/tracker`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setLogs(res.data);
        if (onLogsUpdated) onLogsUpdated(res.data);
        const todayStr = new Date().toISOString().split('T')[0];
        const found = res.data.find((l) => l.date === todayStr);
        if (found) setTodayLog(found);
      })
      .catch(() => {});
  }, [token]);

  const updateTracker = async (payload) => {
    if (!token) {
      onOpenAuth();
      return;
    }
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/tracker/log`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTodayLog(data.today);
      setLogs(data.logs);
      if (onLogsUpdated) onLogsUpdated(data.logs);
    } catch {
      alert('Failed to log progress');
    }
  };

  const waterPct = Math.min(100, Math.round(((todayLog.waterMl || 0) / 3000) * 100));
  const proteinTarget = calcResult?.protein || 100;
  const proteinPct = Math.min(100, Math.round(((todayLog.proteinGrams || 0) / proteinTarget) * 100));

  const chronological = [...logs].reverse();
  const weightPoints = chronological.filter((l) => typeof l.weightKg === 'number');
  const minW = weightPoints.length ? Math.min(...weightPoints.map((w) => w.weightKg)) - 1 : 50;
  const maxW = weightPoints.length ? Math.max(...weightPoints.map((w) => w.weightKg)) + 1 : 80;
  const maxProtein = Math.max(120, ...chronological.map((l) => l.proteinGrams || 0));

  return (
    <div className="animate-panel space-y-6 pb-4">
      <div className="glow-card p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Today's Live Metrics</h2>
          {!token && <span className="text-xs text-[#66FCF1]">Sign in to sync</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#1a1c24] p-4 rounded-2xl border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#66FCF1] text-sm font-semibold">
                <Droplets className="w-4 h-4" />
                <span>Hydration</span>
              </div>
              <span className="text-xs font-bold text-[#66FCF1]">{waterPct}%</span>
            </div>
            <div className="text-2xl font-extrabold text-white">
              {todayLog.waterMl || 0} <span className="text-xs font-normal text-gray-400">/ 3000 ml</span>
            </div>
            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${waterPct}%` }}
                className="h-full bg-[#66FCF1] transition-all duration-300"
              />
            </div>
            <button
              onClick={() => updateTracker({ addWaterMl: 250 })}
              className="w-full py-2.5 rounded-xl bg-[#66FCF1]/15 text-[#66FCF1] text-xs font-bold hover:bg-[#66FCF1]/25 active:scale-95 transition cursor-pointer"
            >
              + 250 ml Glass
            </button>
          </div>

          <div className="bg-[#1a1c24] p-4 rounded-2xl border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#00e676] text-sm font-semibold">
                <Beef className="w-4 h-4" />
                <span>Protein</span>
              </div>
              <span className="text-xs font-bold text-[#00e676]">{proteinPct}%</span>
            </div>
            <div className="text-2xl font-extrabold text-white">
              {todayLog.proteinGrams || 0}{' '}
              <span className="text-xs font-normal text-gray-400">/ {proteinTarget}g</span>
            </div>
            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${proteinPct}%` }}
                className="h-full bg-[#00e676] transition-all duration-300"
              />
            </div>
            <button
              onClick={() => updateTracker({ addProteinGrams: 25 })}
              className="w-full py-2.5 rounded-xl bg-[#00e676]/15 text-[#00e676] text-xs font-bold hover:bg-[#00e676]/25 active:scale-95 transition cursor-pointer"
            >
              + 25g Scoop / Meal
            </button>
          </div>

          <div className="bg-[#1a1c24] p-4 rounded-2xl border border-gray-800 flex flex-col justify-between space-y-3">
            <div className="flex items-center gap-2 text-purple-400 text-sm font-semibold">
              <Scale className="w-4 h-4" />
              <span>Body Weight</span>
            </div>
            <div className="text-2xl font-extrabold text-white">
              {todayLog.weightKg ? `${todayLog.weightKg} kg` : '-- kg'}
            </div>
            <div className="flex gap-1.5">
              <input
                type="number"
                step="0.1"
                placeholder="kg"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full bg-[#1F2833] text-white px-3 py-2 rounded-xl text-xs border border-gray-700 outline-none"
              />
              <button
                onClick={() => {
                  if (weightInput) {
                    updateTracker({ weightKg: weightInput });
                    setWeightInput('');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-purple-500/20 text-purple-300 text-xs font-bold active:scale-95 transition cursor-pointer"
              >
                Log
              </button>
            </div>
          </div>
        </div>

        {chronological.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="bg-[#1a1c24] p-4 rounded-2xl border border-gray-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00e676] mb-3">
                <TrendingUp className="w-4 h-4" />
                <span>Protein Consistency (g)</span>
              </div>
              <div className="flex items-end gap-2 h-28 pt-2">
                {chronological.map((l) => {
                  const pct = Math.min(100, Math.round(((l.proteinGrams || 0) / maxProtein) * 100));
                  return (
                    <div key={l._id} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] text-gray-300">{l.proteinGrams || 0}g</span>
                      <div className="w-full bg-gray-800 rounded-t-md h-16 flex items-end overflow-hidden">
                        <div
                          style={{ height: `${Math.max(8, pct)}%` }}
                          className="w-full bg-[#00e676] rounded-t-md transition-all"
                        />
                      </div>
                      <span className="text-[9px] text-gray-500">{l.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#1a1c24] p-4 rounded-2xl border border-gray-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#66FCF1] mb-3">
                <Scale className="w-4 h-4" />
                <span>Weight Trend (kg)</span>
              </div>
              {weightPoints.length >= 2 ? (
                <svg viewBox="0 0 240 90" className="w-full h-28 overflow-visible">
                  <polyline
                    fill="none"
                    stroke="#66FCF1"
                    strokeWidth="2.5"
                    points={weightPoints
                      .map((pt, idx) => {
                        const x = (idx / (weightPoints.length - 1)) * 220 + 10;
                        const y = 75 - ((pt.weightKg - minW) / (maxW - minW || 1)) * 60;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {weightPoints.map((pt, idx) => {
                    const x = (idx / (weightPoints.length - 1)) * 220 + 10;
                    const y = 75 - ((pt.weightKg - minW) / (maxW - minW || 1)) * 60;
                    return (
                      <g key={pt._id}>
                        <circle cx={x} cy={y} r="3.5" fill="#00e676" />
                        <text x={x} y={y - 7} fontSize="8" fill="#ffffff" textAnchor="middle">
                          {pt.weightKg}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <div className="h-28 flex items-center justify-center text-xs text-gray-500 text-center">
                  Log weight on 2+ days to unlock your trend curve.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={calculateMacros} className="glow-card p-5 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 text-white font-bold text-lg">
          <Calculator className="w-5 h-5 text-[#66FCF1]" />
          <span>BMI & Daily Macro Calculator</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Gender</label>
            <select
              value={calc.gender}
              onChange={(e) => setCalc({ ...calc, gender: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Age (yrs)</label>
            <input
              type="number"
              value={calc.age}
              onChange={(e) => setCalc({ ...calc, age: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Weight (kg)</label>
            <input
              type="number"
              value={calc.weight}
              onChange={(e) => setCalc({ ...calc, weight: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Height (cm)</label>
            <input
              type="number"
              value={calc.height}
              onChange={(e) => setCalc({ ...calc, height: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Activity</label>
            <select
              value={calc.activity}
              onChange={(e) => setCalc({ ...calc, activity: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            >
              <option value="1.2">Sedentary</option>
              <option value="1.375">Light (1-3 days)</option>
              <option value="1.55">Moderate (3-5 days)</option>
              <option value="1.725">Active (6-7 days)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Target</label>
            <select
              value={calc.goalType}
              onChange={(e) => setCalc({ ...calc, goalType: e.target.value })}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
            >
              <option value="cut">Fat Loss (-350 kcal)</option>
              <option value="maintain">Maintain</option>
              <option value="bulk">Lean Bulk (+300 kcal)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-bold text-sm active:scale-98 transition cursor-pointer"
        >
          Calculate Macros
        </button>

        {calcResult && (
          <div className="bg-[#1a1c24] p-4 rounded-xl border border-[#00e676]/30 space-y-3">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span>
                BMI: <strong className="text-[#66FCF1]">{calcResult.bmi}</strong>
              </span>
              <span>
                Target: <strong className="text-[#00e676]">{calcResult.tdee} kcal</strong>
              </span>
              <span>
                <strong>{calcResult.protein}g P</strong> / {calcResult.carbs}g C /{' '}
                {calcResult.fats}g F
              </span>
            </div>
            <button
              type="button"
              onClick={() => onApplyCalories(calcResult.tdee)}
              className="flex items-center gap-1.5 text-xs font-bold text-[#66FCF1] hover:underline cursor-pointer"
            >
              <span>Apply {calcResult.tdee} kcal to AI Routine Builder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </form>
    </div>
  );
}