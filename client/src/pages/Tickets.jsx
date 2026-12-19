import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Search, Ticket } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { cardCls, EmptyState, gradientBtn, inputCls, PageLoader, Pagination, PriorityBadge, Select, StatusBadge, useDebounced } from '../components/ui';
import CreateTicketModal from '../components/CreateTicketModal';
import { PRIORITIES, STATUSES, timeAgo } from '../lib/format';
import TicketDetail from './tickets/TicketDetail';

export default function Tickets() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const { version } = useRealtime();

  const status = params.get('status') || 'all';
  const priority = params.get('priority') || 'all';
  const assignee = params.get('assignee') || 'all';
  const q = params.get('q') || '';
  const [page, setPage] = useState(1);
  const [localQ, setLocalQ] = useState(q);
  const debouncedQ = useDebounced(localQ);
  const [data, setData] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => setLocalQ(q), [q]); // topbar search → local box

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key); else next.set(key, value);
    setParams(next, { replace: true });
    setPage(1);
  };

  // local search box → URL (debounced)
  // Deliberately keyed on the debounced text only: depending on `q` would let a stale debounced value
  // overwrite a fresh search coming from the topbar.
  useEffect(() => {
    if (debouncedQ.trim() !== q) setParam('q', debouncedQ.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  useEffect(() => {
    const ctrl = new AbortController();
    api.tickets({ status, priority, assignee, q, page, limit: 20 }, ctrl.signal)
      .then((d) => { setData(d.data); setPagination(d.pagination); setError(''); })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => ctrl.abort();
  }, [status, priority, assignee, q, page, version]);

  const base = '/tickets';
  const open = (t) => navigate({ pathname: `${base}/${t._id}`, search: params.toString() });
  const back = () => navigate({ pathname: base, search: params.toString() });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Support Tickets</h1>
          <p className="mt-1 text-sm text-slate-500">{isAdmin ? 'Manage and respond to all tickets' : 'Track your support requests'}</p>
        </div>
        <button onClick={() => setShowCreate(true)} className={gradientBtn}><Plus className="h-5 w-5" />New Ticket</button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(320px,400px)_1fr]">
        {/* list column (hidden on mobile while a ticket is open) */}
        <section className={`${id ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col gap-3`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={localQ} onChange={(e) => setLocalQ(e.target.value)} placeholder="Search title, ID or description…" aria-label="Search tickets" className={`${inputCls} pl-9`} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select aria-label="Filter by status" className="!w-auto flex-1" value={status} onChange={(v) => setParam('status', v)} options={[{ value: 'all', label: 'All status' }, ...STATUSES]} />
            <Select aria-label="Filter by priority" className="!w-auto flex-1" value={priority} onChange={(v) => setParam('priority', v)} options={[{ value: 'all', label: 'All priority' }, ...PRIORITIES]} />
            {isAdmin && <Select aria-label="Filter by assignee" className="!w-auto flex-1" value={assignee} onChange={(v) => setParam('assignee', v)} options={[{ value: 'all', label: 'Anyone' }, { value: 'me', label: 'Assigned to me' }, { value: 'unassigned', label: 'Unassigned' }]} />}
          </div>

          <div className={`${cardCls} scroll-thin min-h-0 flex-1 overflow-y-auto`}>
            {error && <p className="p-4 text-sm text-red-500">{error}</p>}
            {!data ? <PageLoader /> : data.length === 0 ? (
              <EmptyState icon={Ticket} title="No tickets found">{q || status !== 'all' || priority !== 'all' ? 'Try adjusting your search or filters.' : 'Nothing here yet — create a ticket to get started.'}</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {data.map((t) => (
                  <li key={t._id}>
                    <button onClick={() => open(t)} className={`w-full p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30 ${id === t._id ? 'bg-purple-500/10 ring-1 ring-inset ring-purple-500/40' : ''}`}>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-purple-600 dark:text-purple-400">{t.ticketId}</span>
                        <span className="text-xs text-slate-400">{timeAgo(t.createdAt)}</span>
                      </div>
                      <h3 className="mb-2 line-clamp-1 text-sm font-semibold text-slate-900 dark:text-white">{t.title}</h3>
                      <div className="flex flex-wrap items-center gap-1.5"><StatusBadge status={t.status} /><PriorityBadge priority={t.priority} />
                        {isAdmin && <span className="ml-auto truncate text-xs text-slate-400">{t.requester?.name || t.requester?.username}</span>}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onChange={setPage} />
        </section>

        {/* detail column */}
        <section className={`${id ? 'flex' : 'hidden lg:flex'} ${cardCls} min-h-[28rem] min-w-0 flex-col overflow-hidden`}>
          {id ? (
            <TicketDetail key={id} id={id} onBack={back} onDeleted={back} />
          ) : (
            <EmptyState icon={Ticket} title="Select a ticket">Choose a ticket from the list to read the conversation and reply.</EmptyState>
          )}
        </section>
      </div>

      {showCreate && <CreateTicketModal onClose={() => setShowCreate(false)} onCreated={(t) => navigate(`${base}/${t._id}`)} />}
    </div>
  );
}
