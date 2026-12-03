import { useState } from 'react';
import axios from 'axios';
import { X, Award, Save } from 'lucide-react';

export default function ProfileModal({ isOpen, onClose, user, token, onUserUpdated, stats }) {
  const [name, setName] = useState(user?.name || '');
  const [targetWeightKg, setTargetWeightKg] = useState(user?.targetWeightKg || '');
  const [dietNotes, setDietNotes] = useState(user?.dietNotes || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen || !user) return null;

  const badges = [
    {
      title: 'First AI Routine',
      unlocked: stats.plansCount >= 1,
      desc: 'Generated your first personalized plan',
    },
    {
      title: '100g Protein Club',
      unlocked: stats.maxProtein >= 100,
      desc: 'Logged 100g+ protein in a day',
    },
    {
      title: 'Hydration Master',
      unlocked: stats.maxWater >= 2500,
      desc: 'Drank 2500ml+ water in a day',
    },
    {
      title: 'Consistency Builder',
      unlocked: stats.logsCount >= 3,
      desc: 'Logged progress across 3+ days',
    },
  ];

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/auth/profile`,
        { name, targetWeightKg, dietNotes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      localStorage.setItem('elitefit_user', JSON.stringify(data));
      onUserUpdated(data);
      onClose();
    } catch {
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1F2833] w-full max-w-md rounded-2xl border border-[#66FCF1]/30 p-5 relative space-y-4 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-lg font-bold text-white">Member Profile & Badges</h2>
          <p className="text-xs text-gray-400">{user.email}</p>
        </div>

        {/* Achievement Badges */}
        <div>
          <div className="text-xs font-semibold text-[#66FCF1] mb-2 flex items-center gap-1.5">
            <Award className="w-4 h-4" /> Fitness Achievements
          </div>
          <div className="grid grid-cols-2 gap-2">
            {badges.map((b, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-xl border text-xs ${
                  b.unlocked
                    ? 'bg-[#00e676]/10 border-[#00e676]/40 text-white'
                    : 'bg-[#1a1c24] border-gray-800 text-gray-500'
                }`}
              >
                <div className="font-bold">{b.unlocked ? `🏆 ${b.title}` : `🔒 ${b.title}`}</div>
                <div className="text-[11px] mt-0.5">{b.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block text-gray-300 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-gray-300 mb-1">Goal Target Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              placeholder="e.g., 55"
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(e.target.value)}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-gray-300 mb-1">Dietary / Injury Notes</label>
            <textarea
              rows="2"
              placeholder="e.g., Lactose intolerant, avoid heavy overhead presses"
              value={dietNotes}
              onChange={(e) => setDietNotes(e.target.value)}
              className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}