import { useEffect, useState } from 'react';
import axios from 'axios';
import { Shield, Trash2, Users, FileText, Sparkles } from 'lucide-react';

export default function AdminPanel({ token, activePlanDoc }) {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPlans: 0,
    announcements: [],
    templates: [],
  });
  const [form, setForm] = useState({ title: '', message: '', badge: 'Gym Update' });
  const [tplTitle, setTplTitle] = useState('');

  const loadStats = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/stats`, { headers: { Authorization: `Bearer ${token}` },
      });
      setStats(data);
    } catch {
      // Ignore if unauthorized
    }
  };

  useEffect(() => {
    if (token) loadStats();
  }, [token]);

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/admin/announcements`, form, { headers: { Authorization: `Bearer ${token}` },
      });
      setForm({ title: '', message: '', badge: 'Gym Update' });
      loadStats();
    } catch {
      alert('Failed to post announcement');
    }
  };

  const handlePublishTemplate = async (e) => {
    e.preventDefault();
    if (!activePlanDoc) {
      alert('Generate a workout plan in AI Planner first, then publish it here as a template!');
      return;
    }
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/admin/templates`, { title: tplTitle, goal: activePlanDoc.goal, level: activePlanDoc.level, daysPerWeek: activePlanDoc.daysPerWeek, dietPreference: activePlanDoc.dietPreference, equipment: activePlanDoc.equipment, planData: activePlanDoc.planData, }, { headers: { Authorization: `Bearer ${token}` } }
      );
      setTplTitle('');
      loadStats();
    } catch {
      alert('Failed to publish template');
    }
  };

  return (
    <div className="animate-panel space-y-6 pb-4">
      <div className="flex items-center gap-2 text-white font-bold text-xl">
        <Shield className="w-5 h-5 text-[#66FCF1]" />
        <span>Gym Admin Dashboard</span>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glow-card p-4 rounded-2xl">
          <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
            <Users className="w-4 h-4 text-[#66FCF1]" /> Total Members
          </div>
          <div className="text-2xl font-bold text-white">{stats.totalUsers}</div>
        </div>
        <div className="glow-card p-4 rounded-2xl border-[#00e676]/25">
          <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
            <FileText className="w-4 h-4 text-[#00e676]" /> AI Plans Generated
          </div>
          <div className="text-2xl font-bold text-white">{stats.totalPlans}</div>
        </div>
      </div>

      {/* Publish Active Plan as Curated Template */}
      <form
        onSubmit={handlePublishTemplate}
        className="glow-card p-5 rounded-2xl border-[#00e676]/30 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#00e676]">
          <Sparkles className="w-4 h-4" />
          <span>Publish Active Plan as Curated Member Template</span>
        </div>
        <p className="text-xs text-gray-400">
          {activePlanDoc
            ? `Ready to publish: ${activePlanDoc.goal} (${activePlanDoc.level},${activePlanDoc.daysPerWeek} days/wk)`
            : 'Tip: Generate a plan in AI Planner first to publish it as a 1-click template for all users.'}
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Template Name (e.g., 4-Day Veg Lean Bulk)"
            value={tplTitle}
            onChange={(e) => setTplTitle(e.target.value)}
            className="min-w-0 flex-1 bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#00e676] text-[#1a1c24] font-bold text-xs shrink-0 cursor-pointer"
          >
            Publish
          </button>
        </div>

        {stats.templates?.map((t) => (
          <div
            key={t._id}
            className="bg-[#1a1c24] p-3 rounded-xl flex items-center justify-between text-xs"
          >
            <span className="text-white font-semibold">{t.title}</span>
            <button
              type="button"
              onClick={async () => {
                await axios.delete(`${import.meta.env.VITE_API_URL}/api/admin/templates/${t._id}`, {
                  headers: { Authorization: `Bearer ${token}` }, }); loadStats(); }} className="text-gray-500 hover:text-red-400 cursor-pointer" > <Trash2 className="w-4 h-4" /> </button> </div> ))} </form>  {/* Post Gym Announcement */} <form onSubmit={handleCreateAnnouncement} className="glow-card p-5 rounded-2xl space-y-3"> <h3 className="font-bold text-white text-sm">Post Gym Announcement / Challenge</h3> <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"> <input type="text" required placeholder="Title (e.g., 30-Day Core Challenge)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="sm:col-span-2 bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm" /> <input type="text" placeholder="Badge" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} className="bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm" /> </div> <textarea rows="2" required placeholder="Announcement details..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full bg-[#1a1c24] text-white p-2.5 rounded-xl border border-gray-700 text-sm" /> <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-bold text-sm cursor-pointer" > Publish Banner </button>  {stats.announcements?.map((a) => ( <div key={a._id} className="bg-[#1a1c24] p-3 rounded-xl flex items-center justify-between gap-3 text-xs" > <div> <span className="text-[#66FCF1] font-semibold">[{a.badge}] </span> <strong className="text-white">{a.title}: </strong> <span className="text-gray-400">{a.message}</span> </div> <button type="button" onClick={async () => { await axios.delete( `${import.meta.env.VITE_API_URL}/api/admin/announcements/${a._id}`, { headers: { Authorization: `Bearer ${token}` } }
                );
                loadStats();
              }}
              className="text-gray-500 hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </form>
    </div>
  );
}