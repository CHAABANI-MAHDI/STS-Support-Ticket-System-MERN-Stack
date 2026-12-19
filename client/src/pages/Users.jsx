import { useEffect, useState } from 'react';
import { Search, Users as UsersIcon } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, cardCls, EmptyState, inputCls, PageLoader, Pagination, Select, useDebounced } from '../components/ui';
import { fullDate } from '../lib/format';

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const [role, setRole] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [busyId, setBusyId] = useState(null);

  useEffect(() => { setPage(1); }, [dq, role]);
  useEffect(() => {
    const ctrl = new AbortController();
    api.users({ q: dq, role, page, limit: 15 })
      .then((d) => { if (!ctrl.signal.aborted) { setData(d.data); setPagination(d.pagination); } })
      .catch((e) => toast.error(e.message));
    return () => ctrl.abort();
  }, [dq, role, page, toast]);

  const update = async (u, body, msg) => {
    setBusyId(u._id);
    try {
      const { user } = await api.updateUser(u._id, body);
      setData((rows) => rows.map((r) => (r._id === user._id ? user : r)));
      toast.success(msg);
    } catch (e) { toast.error(e.message); }
    finally { setBusyId(null); }
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Users</h1>
        <p className="mt-1 text-sm text-slate-500">Manage roles and access for everyone on the platform</p>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, username or email…" aria-label="Search users" className={`${inputCls} pl-9`} />
        </div>
        <Select aria-label="Role" className="!w-auto" value={role} onChange={setRole} options={[{ value: 'all', label: 'All roles' }, { value: 'admin', label: 'Admins' }, { value: 'user', label: 'Users' }]} />
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        {!data ? <PageLoader /> : data.length === 0 ? <EmptyState icon={UsersIcon} title="No users found">Try a different search.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-700">
                <tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {data.map((u) => {
                  const self = u._id === me._id;
                  return (
                    <tr key={u._id} className={u.isActive ? '' : 'opacity-60'}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name || u.username} size="sm" />
                          <div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{u.name}{self && <span className="ml-2 text-xs font-normal text-slate-400">(you)</span>}</p><p className="truncate text-xs text-slate-500">{u.email} · @{u.username}</p></div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-500">{fullDate(u.createdAt)}</td>
                      <td className="px-5 py-3">
                        <Select aria-label={`Role for ${u.username}`} className="!w-28 !py-1.5" disabled={self || busyId === u._id} value={u.role}
                          onChange={(v) => update(u, { role: v }, `${u.username} is now ${v === 'admin' ? 'an admin' : 'a user'}`)} options={[{ value: 'user', label: 'User' }, { value: 'admin', label: 'Admin' }]} />
                      </td>
                      <td className="px-5 py-3">
                        <button disabled={self || busyId === u._id} onClick={() => update(u, { isActive: !u.isActive }, u.isActive ? `${u.username} disabled` : `${u.username} re-enabled`)}
                          className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase disabled:cursor-not-allowed disabled:opacity-50 ${u.isActive ? 'bg-emerald-500/15 text-emerald-600 hover:bg-red-500/15 hover:text-red-500 dark:text-emerald-400' : 'bg-red-500/15 text-red-500 hover:bg-emerald-500/15 hover:text-emerald-600'}`}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="mt-4"><Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onChange={setPage} /></div>
    </div>
  );
}
