import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import PlanGenerator from './components/PlanGenerator';
import SavedPlans from './components/SavedPlans';
import ToolsAndTracker from './components/ToolsAndTracker';
import MealScanner from './components/MealScanner';
import AiCoachChat from './components/AiCoachChat';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [activeTab, setActiveTab] = useState('planner');
  const [profileOpen, setProfileOpen] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem('elitefit_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('elitefit_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Automatically open auth gate when not signed in
  const [authOpen, setAuthOpen] = useState(() => !localStorage.getItem('elitefit_token'));

  const [activePlanDoc, setActivePlanDoc] = useState(null);
  const [prefillCalories, setPrefillCalories] = useState(null);
  const [badgeStats, setBadgeStats] = useState({
    plansCount: 0,
    logsCount: 0,
    maxProtein: 0,
    maxWater: 0,
  });

  const handleLogout = () => {
    localStorage.removeItem('elitefit_token');
    localStorage.removeItem('elitefit_user');
    setToken('');
    setUser(null);
    setActivePlanDoc(null);
    setPrefillCalories(null);
    setBadgeStats({ plansCount: 0, logsCount: 0, maxProtein: 0, maxWater: 0 });
    setActiveTab('planner');
    setAuthOpen(true);
  };

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401 && token) {
          handleLogout();
        }
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [token]);

  useEffect(() => {
    if (!token) {
      setAuthOpen(true);
      return;
    }
    setAuthOpen(false);
    Promise.all([
      axios.get(`${import.meta.env.VITE_API_URL}/api/ai/plans`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get(`${import.meta.env.VITE_API_URL}/api/tracker`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(([pRes, lRes]) => {
        const logs = lRes.data || [];
        setBadgeStats({
          plansCount: pRes.data?.length || 0,
          logsCount: logs.length,
          maxProtein: logs.reduce((m, l) => Math.max(m, l.proteinGrams || 0), 0),
          maxWater: logs.reduce((m, l) => Math.max(m, l.waterMl || 0), 0),
        });
      })
      .catch(() => {});
  }, [token, activePlanDoc]);

  const handleTabSelect = (tab) => {
    if (!token) {
      setAuthOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-[#1a1c24] text-white flex flex-col">
      <div className={!token ? 'pointer-events-none select-none flex-1 flex flex-col' : 'flex-1 flex flex-col'}>
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleTabSelect}
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-4 pt-3.5 sm:pt-5">
          {activeTab === 'planner' && (
            <PlanGenerator
              activePlanDoc={activePlanDoc}
              setActivePlanDoc={setActivePlanDoc}
              token={token}
              prefillCalories={prefillCalories}
              onNavigate={handleTabSelect}
              onOpenAuth={() => setAuthOpen(true)}
              user={user}
            />
          )}

          {activeTab === 'saved' && token && (
            <SavedPlans
              token={token}
              activePlanDoc={activePlanDoc}
              onSelectPlan={(planDoc) => {
                setActivePlanDoc(planDoc);
                setActiveTab('planner');
              }}
            />
          )}

          {activeTab === 'tracker' && (
            <ToolsAndTracker
              token={token}
              onOpenAuth={() => setAuthOpen(true)}
              onApplyCalories={(kcal) => {
                setPrefillCalories(kcal);
                setActiveTab('planner');
              }}
              onLogsUpdated={(logs) =>
                setBadgeStats((prev) => ({
                  ...prev,
                  logsCount: logs.length,
                  maxProtein: logs.reduce((m, l) => Math.max(m, l.proteinGrams || 0), 0),
                  maxWater: logs.reduce((m, l) => Math.max(m, l.waterMl || 0), 0),
                }))
              }
            />
          )}

          {activeTab === 'scanner' && token && (
            <MealScanner token={token} onOpenAuth={() => setAuthOpen(true)} />
          )}

          {activeTab === 'coach' && token && (
            <AiCoachChat activePlanDoc={activePlanDoc} token={token} onOpenAuth={() => setAuthOpen(true)} />
          )}

          {activeTab === 'admin' && user?.role === 'admin' && (
            <AdminPanel token={token} activePlanDoc={activePlanDoc} />
          )}
        </main>

        {activeTab !== 'coach' && (
          <footer className="no-print border-t border-gray-800/80 pt-3.5 pb-20 sm:pb-4 px-4 text-center text-[11px] text-gray-500">
            Built with MERN & Gemini AI • Developed by <span className="text-[#66FCF1]">Rohini Gurav</span>
          </footer>
        )}
      </div>

      <AuthModal
        isOpen={authOpen || !token}
        locked={!token}
        onClose={() => {
          if (token) setAuthOpen(false);
        }}
        onSuccess={(u, t) => {
          setUser(u);
          setToken(t);
          setAuthOpen(false);
        }}
      />

      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        token={token}
        onUserUpdated={(updated) => setUser(updated)}
        stats={badgeStats}
      />
    </div>
  );
}