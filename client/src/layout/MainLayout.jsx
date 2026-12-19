import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, LayoutDashboard, LogOut, Menu, MessageSquare, Moon, Search, Sun, Ticket, UserCircle, Users, X, Zap, UserCheck, CircleCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useRealtime } from '../context/RealtimeContext';
import { Avatar } from '../components/ui';
import { timeAgo } from '../lib/format';

const NOTIF_ICON = { ticket: Ticket, assigned: UserCheck, reply: MessageSquare, resolved: CircleCheck, status: RefreshCw };
const NOTIF_COLOR = {
  ticket: 'bg-blue-500/15 text-blue-500', assigned: 'bg-purple-500/15 text-purple-500', reply: 'bg-purple-500/15 text-purple-500',
  resolved: 'bg-emerald-500/15 text-emerald-500', status: 'bg-cyan-500/15 text-cyan-500',
};

export default function MainLayout() {
  const { user, logout, isAdmin } = useAuth();
  const { isDark, toggle } = useTheme();
  const { notifications, unread, markRead, markAllRead } = useRealtime();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [search, setSearch] = useState('');
  const bellRef = useRef(null);

  // close drawers on navigation
  useEffect(() => { setMenuOpen(false); setBellOpen(false); }, [location.pathname]);

  // keep the topbar search in sync with ?q= on the tickets page
  useEffect(() => {
    if (location.pathname.startsWith('/tickets')) setSearch(new URLSearchParams(location.search).get('q') || '');
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDown = (e) => bellRef.current && !bellRef.current.contains(e.target) && setBellOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const nav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main' },
    { to: '/tickets', label: 'Tickets', icon: Ticket, group: 'Main' },
    ...(isAdmin ? [{ to: '/admin/users', label: 'Users', icon: Users, group: 'Admin' }] : []),
    { to: '/profile', label: 'Profile', icon: UserCircle, group: 'Support' },
  ];
  const groups = [...new Set(nav.map((n) => n.group))];

  const onSearch = (e) => {
    e.preventDefault();
    navigate(search.trim() ? `/tickets?q=${encodeURIComponent(search.trim())}` : '/tickets');
  };

  const openNotification = (n) => {
    markRead(n._id);
    setBellOpen(false);
    if (n.ticket) navigate(`/tickets/${n.ticket}`);
  };

  const handleLogout = async () => { await logout(); navigate('/'); };

  const sidebar = (
    <div className="flex h-full w-72 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-200 p-6 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 shadow-lg"><Zap className="h-6 w-6 text-white" /></div>
          <div>
            <h2 className="text-base font-bold leading-tight tracking-tight text-slate-900 dark:text-white">STS</h2>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{isAdmin ? 'Administrator' : 'Support'}</p>
          </div>
        </div>
        <button className="rounded-lg p-1 text-slate-500 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>

      <nav className="scroll-thin flex-1 space-y-6 overflow-y-auto p-4">
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-slate-400">{g}</p>
            {nav.filter((n) => n.group === g).map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/dashboard'}
                className={({ isActive }) => `mb-1.5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/30'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'}`}>
                <Icon className="h-5 w-5 shrink-0" />{label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
        <button onClick={toggle} className="flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70">
          <span className="flex items-center gap-3">{isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}Theme</span>
          <span className={`relative h-6 w-12 rounded-full transition-colors ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-all ${isDark ? 'left-0.5' : 'left-6'}`} />
          </span>
        </button>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
          <div className="mb-3 flex items-center gap-3">
            <Avatar name={user?.name || user?.username} />
            <div className="min-w-0">
              <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">{user?.name || user?.username}</h4>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400">
            <LogOut className="h-4 w-4" />Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 dark:bg-slate-950">
      <aside className="hidden lg:block">{sidebar}</aside>
      {menuOpen && (
        <div className="fade-in fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <div className="relative h-full w-72">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
          <button className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-slate-700 dark:text-slate-300" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>

          <form onSubmit={onSearch} className="relative max-w-lg flex-1" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets…" aria-label="Search tickets"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500" />
          </form>

          <div className="ml-auto flex items-center gap-2">
            <button onClick={toggle} aria-label="Toggle theme" className="hidden h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 sm:flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <div className="relative" ref={bellRef}>
              <button onClick={() => setBellOpen((o) => !o)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={bellOpen}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
              </button>

              {bellOpen && (
                <div className="fade-in absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-700">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Notifications</h3>
                    {unread > 0 && <button onClick={markAllRead} className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:underline dark:text-purple-400"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
                  </div>
                  <div className="scroll-thin max-h-96 overflow-y-auto">
                    {notifications.length === 0 && <p className="p-8 text-center text-sm text-slate-500">You're all caught up 🎉</p>}
                    {notifications.map((n) => {
                      const Icon = NOTIF_ICON[n.type] || Bell;
                      return (
                        <button key={n._id} onClick={() => openNotification(n)}
                          className={`flex w-full items-start gap-3 border-b border-slate-100 p-4 text-left hover:bg-slate-50 dark:border-slate-700/60 dark:hover:bg-slate-700/40 ${!n.read ? 'bg-purple-500/5' : ''}`}>
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${NOTIF_COLOR[n.type]}`}><Icon className="h-4 w-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</span>
                              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-purple-500" />}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400">{n.message}</span>
                            <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-8 dark:bg-slate-900">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
