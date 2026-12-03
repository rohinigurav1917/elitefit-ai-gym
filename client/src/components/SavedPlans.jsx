import { useEffect, useState } from 'react';
import axios from 'axios';
import { Trash2, CheckCircle2, Calendar, Dumbbell, Loader2, Copy, Sparkles } from 'lucide-react';

export default function SavedPlans({ token, activePlanDoc, onSelectPlan }) {
  const [plans, setPlans] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [plansRes, tplRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/api/ai/plans`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL}/api/admin/templates`),
      ]);
      setPlans(plansRes.data);
      setTemplates(tplRes.data);
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleCloneTemplate = async (tplId) => {
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/clone-template/${tplId}`,
        {},
        { headers }
      );
      onSelectPlan(data);
    } catch {
      alert('Failed to clone workout template');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/ai/plans/${id}`);
      setPlans((prev) => prev.filter((p) => p._id !== id));
    } catch {
      alert('Failed to delete plan');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12 text-[#66FCF1]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-panel space-y-6 pb-4">
      {templates.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[#00e676] font-bold text-base">
            <Sparkles className="w-4 h-4" />
            <span>Coach-Curated Gym Templates</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {templates.map((t) => (
              <div
                key={t._id}
                className="glow-card p-4 rounded-2xl border-[#00e676]/30 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white text-sm">{t.title}</h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#00e676]/15 text-[#00e676]">
                    {t.daysPerWeek}d/wk • {t.level}
                  </span>
                </div>
                <p className="text-xs text-gray-400 line-clamp-2">{t.planData?.summary}</p>
                <button
                  onClick={() => handleCloneTemplate(t._id)}
                  className="w-full py-2 rounded-xl bg-[#00e676] text-[#1a1c24] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Clone & Start Routine</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Your Saved Routines ({plans.length})
          </h2>
          <span className="text-xs text-gray-400">Tap to open</span>
        </div>

        {plans.length === 0 ? (
          <div className="glow-card p-6 rounded-2xl text-center text-sm text-gray-400">
            No saved plans yet. Generate a routine in AI Planner or clone a template above!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plans.map((p) => {
              const isActive = activePlanDoc?._id === p._id;
              return (
                <div
                  key={p._id}
                  onClick={() => onSelectPlan(p)}
                  className={`glow-card p-4 rounded-2xl border transition cursor-pointer space-y-2 ${
                    isActive ? 'border-[#66FCF1]' : 'border-gray-800 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#66FCF1]/15 text-[#66FCF1] font-semibold">
                      {p.goal}
                    </span>
                    <button
                      onClick={(e) => handleDelete(p._id, e)}
                      className="text-gray-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-gray-300">
                    <span className="flex items-center gap-1">
                      <Dumbbell className="w-3.5 h-3.5 text-[#00e676]" /> {p.level} ({p.equipment})
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#66FCF1]" /> {p.daysPerWeek} days/wk
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 line-clamp-2">{p.planData?.summary}</p>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-[#00e676] font-semibold">
                      {p.planData?.dailyCalories} kcal/day
                    </span>
                    {isActive && (
                      <span className="flex items-center gap-1 text-[#66FCF1] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}