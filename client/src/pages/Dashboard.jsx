import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock, Plus, Timer, UserX, Zap, Ticket } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { cardCls, EmptyState, gradientBtn, PageLoader, Pagination, Select } from '../components/ui';
import TicketCard from '../components/TicketCard';
import CreateTicketModal from '../components/CreateTicketModal';
import { PRIORITIES, STATUSES } from '../lib/format';

function StatCard({ title, value, icon: Icon, color, onClick }) {
  return (
    <button onClick={onClick} className={`${cardCls} group flex items-center gap-4 p-5 text-left transition-all hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/10 dark:hover:border-purple-600/50`}>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${color} shadow-md`}><Icon className="h-6 w-6 text-white" /></div>
      <div>
        <h3 className="mb-0.5 text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">{title}</h3>
        <span className="text-3xl font-bold text-slate-900 dark:text-white">{value ?? '–'}</span>
      </div>
    </button>
  );
}

function Last7Days({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-32 items-end gap-2" role="img" aria-label="Tickets created in the last 7 days">
      {days.map((d) => (
        <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{d.count || ''}</span>
          <div className="w-full rounded-t-md bg-gradient-to-t from-purple-600 to-blue-500" style={{ height: `${Math.max(4, (d.count / max) * 80)}px`, opacity: d.count ? 1 : 0.2 }} />
          <span className="text-[10px] uppercase text-slate-400">{new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>
        </div>
      ))}
    </div>
  );
}

function Breakdown({ rows, total }) {
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-slate-700 dark:text-slate-200">{r.label}</span><span className="text-slate-500">{r.value}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div className={`h-full rounded-full ${r.color}`} style={{ width: total ? `${(r.value / total) * 100}%` : 0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { version } = useRealtime();
  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback(() => api.ticketStats().then(setStats).catch(() => {}), []);
  useEffect(() => { loadStats(); }, [loadStats, version]);

  useEffect(() => {
    const ctrl = new AbortController();
    api.tickets({ status, priority, page, limit: 9 }, ctrl.signal)
      .then((d) => { setTickets(d.data); setPagination(d.pagination); setError(''); })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => ctrl.abort();
  }, [status, priority, page, version]);

  const go = (qs) => navigate(`/tickets${qs}`);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Welcome back, {user?.name || user?.username} 👋</p>
        </div>
        <button onClick={() => setShowCreate(true)} className={gradientBtn}><Plus className="h-5 w-5" />Create Ticket</button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total tickets" value={stats?.total} icon={ClipboardList} color="from-indigo-500 to-purple-600" onClick={() => go('')} />
        <StatCard title="Open" value={stats?.open} icon={Clock} color="from-purple-600 to-blue-600" onClick={() => go('?status=open')} />
        <StatCard title="In progress" value={stats?.inProgress} icon={Zap} color="from-blue-600 to-purple-600" onClick={() => go('?status=in-progress')} />
        <StatCard title="Resolved" value={stats?.resolved} icon={CheckCircle2} color="from-purple-500 to-blue-500" onClick={() => go('?status=resolved')} />
      </div>

      {stats && (
        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className={`${cardCls} p-5 lg:col-span-2`}>
            <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Tickets created · last 7 days</h2>
            <Last7Days days={stats.last7Days} />
          </div>
          <div className={`${cardCls} p-5`}>
            <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">By priority</h2>
            <Breakdown total={stats.total} rows={[
              { label: 'High', value: stats.byPriority.high, color: 'bg-red-500' },
              { label: 'Medium', value: stats.byPriority.medium, color: 'bg-orange-500' },
              { label: 'Low', value: stats.byPriority.low, color: 'bg-slate-400' },
            ]} />
            {isAdmin && (
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                <button onClick={() => go('?assignee=unassigned')} className="rounded-lg bg-slate-100 p-3 text-left hover:bg-slate-200 dark:bg-slate-700/50 dark:hover:bg-slate-700">
                  <UserX className="mb-1 h-4 w-4 text-orange-500" /><p className="text-xl font-bold text-slate-900 dark:text-white">{stats.unassigned}</p><p className="text-xs text-slate-500">Unassigned</p>
                </button>
                <div className="rounded-lg bg-slate-100 p-3 dark:bg-slate-700/50">
                  <Timer className="mb-1 h-4 w-4 text-emerald-500" /><p className="text-xl font-bold text-slate-900 dark:text-white">{stats.avgResolutionHours != null ? `${stats.avgResolutionHours}h` : '–'}</p><p className="text-xs text-slate-500">Avg. resolution</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-bold text-slate-900 dark:text-white">{isAdmin ? 'All tickets' : 'My tickets'}</h2>
        <Select aria-label="Filter by status" className="!w-auto" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: 'All status' }, ...STATUSES]} />
        <Select aria-label="Filter by priority" className="!w-auto" value={priority} onChange={(v) => { setPriority(v); setPage(1); }} options={[{ value: 'all', label: 'All priority' }, ...PRIORITIES]} />
      </div>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
      {!tickets ? <PageLoader /> : tickets.length === 0 ? (
        <div className={cardCls}>
          <EmptyState icon={Ticket} title="No tickets found">
            {status !== 'all' || priority !== 'all' ? 'Try clearing the filters.' : 'Create your first ticket to get started.'}
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tickets.map((t) => <TicketCard key={t._id} ticket={t} onClick={() => navigate(`/tickets/${t._id}`)} />)}
          </div>
          <div className="mt-4"><Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onChange={setPage} /></div>
        </>
      )}

      {showCreate && <CreateTicketModal onClose={() => setShowCreate(false)} onCreated={(t) => { loadStats(); navigate(`/tickets/${t._id}`); }} />}
    </div>
  );
}
