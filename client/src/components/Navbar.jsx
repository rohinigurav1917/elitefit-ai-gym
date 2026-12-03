import {
  Dumbbell,
  Sparkles,
  BookmarkCheck,
  Activity,
  Camera,
  MessageSquare,
  Shield,
  LogIn,
  LogOut,
  Award,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  user,
  onOpenAuth,
  onOpenProfile,
  onLogout,
}) {
  const navItems = [
    { id: 'planner', label: 'Planner', icon: Sparkles },
    { id: 'saved', label: 'Plans', icon: BookmarkCheck },
    { id: 'tracker', label: 'Tracker', icon: Activity },
    { id: 'scanner', label: 'Scan', icon: Camera },
    { id: 'coach', label: 'Coach', icon: MessageSquare },
  ];

  if (user?.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Admin', icon: Shield });
  }

  return (
    <>
      {/* Compact Single-Row Top Bar */}
      <header className="no-print sticky top-0 z-40 h-14 bg-[#1a1c24]/95 backdrop-blur-md border-b border-[#66FCF1]/15 px-3.5 flex items-center justify-between gap-2">
        <div
          onClick={() => setActiveTab('planner')}
          className="flex items-center gap-2 shrink-0 cursor-pointer active:scale-95 transition"
        >
          <div className="p-1.5 rounded-lg bg-[#66FCF1]/15 border border-[#66FCF1]/30">
            <Dumbbell className="w-4 h-4 text-[#66FCF1]" />
          </div>
          <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
            EliteFit <span className="text-[#66FCF1]">AI</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {user ? (
            <>
              <button
                onClick={onOpenProfile}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-full bg-[#1F2833] text-[#66FCF1] border border-[#66FCF1]/30 active:scale-95 transition cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-18.75 truncate">{user.name.split(' ')[0]}</span>
              </button>
              <button
                onClick={onLogout}
                title="Logout"
                className="p-1.5 rounded-full bg-[#1F2833] text-gray-300 border border-gray-700 hover:border-red-400 active:scale-95 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-red-400" />
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1 text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#66FCF1] text-[#1a1c24] active:scale-95 transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Desktop Navigation Tabs */}
      <div className="no-print hidden sm:flex max-w-5xl w-full mx-auto px-4 pt-4 gap-2 flex-wrap">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#66FCF1] text-[#1a1c24]'
                  : 'bg-[#1F2833] text-gray-300 hover:text-white border border-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Clean Full-Width Mobile Bottom Navigation Bar */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-40 h-16 bg-[#161920]/95 backdrop-blur-lg border-t border-gray-800 flex items-center justify-around px-1 sm:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl text-[10px] font-semibold gap-1 transition cursor-pointer ${
                active ? 'text-[#66FCF1]' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <div
                className={`px-3 py-1 rounded-full transition ${
                  active ? 'bg-[#66FCF1]/15' : 'bg-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}