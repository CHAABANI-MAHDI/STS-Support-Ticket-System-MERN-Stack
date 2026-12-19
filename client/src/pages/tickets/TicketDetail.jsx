import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, FileText, Pencil, RotateCcw, Send, Trash2, Paperclip, ArrowRightLeft } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { Avatar, Button, ConfirmDialog, EmptyState, gradientBtn, PageLoader, PriorityBadge, Select, StatusBadge } from '../../components/ui';
import FileDropzone, { FileChips } from '../../components/FileDropzone';
import { categoryLabel, fileSize, fullDate, mergeFiles, STATUSES, timeAgo } from '../../lib/format';
import EditTicketModal from './EditTicketModal';

function Attachments({ ticketId, items }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((a) => {
        const url = api.attachmentUrl(ticketId, a.filename);
        const isImg = /^image\//.test(a.mimetype || '');
        return isImg ? (
          <a key={a.filename} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 dark:border-slate-600">
            <img src={url} alt={a.originalName} loading="lazy" className="h-24 w-32 object-cover" />
          </a>
        ) : (
          <a key={a.filename} href={api.attachmentUrl(ticketId, a.filename, true)} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white/60 px-3 py-2 text-xs text-slate-700 hover:bg-white dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-200">
            <FileText className="h-4 w-4 shrink-0 text-purple-500" /><span className="max-w-40 truncate">{a.originalName}</span>
            <span className="text-slate-400">{fileSize(a.size)}</span><Download className="h-3.5 w-3.5 text-slate-400" />
          </a>
        );
      })}
    </div>
  );
}

function activityText(a) {
  const by = a.by?.name || a.by?.username || 'Someone';
  switch (a.type) {
    case 'created': return `${by} opened this ticket`;
    case 'status': return `${by} changed status from ${a.from.replace('-', ' ')} to ${a.to.replace('-', ' ')}`;
    case 'priority': return `${by} changed priority from ${a.from} to ${a.to}`;
    case 'assignee': return `${by} reassigned from ${a.from || 'Unassigned'} to ${a.to || 'Unassigned'}`;
    default: return `${by} edited the ticket`;
  }
}

export default function TicketDetail({ id, onBack, onDeleted }) {
  const { user, isAdmin } = useAuth();
  const { version } = useRealtime();
  const toast = useToast();
  const [ticket, setTicket] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [files, setFiles] = useState([]);
  const [showAttach, setShowAttach] = useState(false);
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const lastCount = useRef(0);

  const load = useCallback(() => {
    const ctrl = new AbortController();
    api.ticket(id, ctrl.signal).then((d) => { setTicket(d.ticket); setError(''); })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.status === 404 ? 'This ticket no longer exists or you do not have access to it.' : e.message); });
    return () => ctrl.abort();
  }, [id]);

  useEffect(() => { setTicket(null); setReply(''); setFiles([]); setShowAttach(false); lastCount.current = 0; return load(); }, [load]);
  useEffect(() => { if (version) return load(); return undefined; }, [version, load]);
  useEffect(() => { if (isAdmin) api.admins().then((d) => setAdmins(d.data)).catch(() => {}); }, [isAdmin]);

  // Merge comments and activity into one chronological timeline
  const timeline = useMemo(() => {
    if (!ticket) return [];
    const items = [
      ...ticket.comments.map((c) => ({ kind: 'comment', at: c.createdAt, key: c._id, c })),
      ...ticket.activity.filter((a) => a.type !== 'created' && a.type !== 'edited').map((a) => ({ kind: 'activity', at: a.at, key: a._id, a })),
    ];
    return items.sort((x, y) => new Date(x.at) - new Date(y.at));
  }, [ticket]);

  useEffect(() => {
    if (timeline.length !== lastCount.current) {
      endRef.current?.scrollIntoView({ behavior: lastCount.current ? 'smooth' : 'auto', block: 'nearest' });
      lastCount.current = timeline.length;
    }
  }, [timeline]);

  const patch = async (body, okMsg) => {
    setBusy(true);
    try {
      const { ticket: t } = await api.updateTicket(id, body);
      setTicket(t);
      if (okMsg) toast.success(okMsg);
    } catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const send = async () => {
    if (sending || (!reply.trim() && !files.length)) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('message', reply.trim());
      files.forEach((f) => fd.append('files', f));
      const { ticket: t } = await api.addComment(id, fd);
      setTicket(t); setReply(''); setFiles([]); setShowAttach(false);
    } catch (e) { toast.error(e.message); }
    finally { setSending(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.deleteTicket(id); toast.success('Ticket deleted'); onDeleted?.(); }
    catch (e) { toast.error(e.message); setBusy(false); setDeleting(false); }
  };

  const onPaste = (e) => {
    const imgs = Array.from(e.clipboardData?.files || []);
    if (imgs.length) { const m = mergeFiles(files, imgs); setFiles(m.files); if (m.error) toast.error(m.error); }
  };

  if (error) return <div className="flex h-full flex-col"><button onClick={onBack} className="m-4 flex items-center gap-1 text-sm text-purple-500 lg:hidden"><ArrowLeft className="h-4 w-4" />Back</button><EmptyState title="Ticket unavailable">{error}</EmptyState></div>;
  if (!ticket) return <PageLoader />;

  const canManage = isAdmin || ticket.requester?._id === user._id;
  const isOwner = ticket.requester?._id === user._id;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* header */}
      <div className="border-b border-slate-200 p-4 sm:p-5 dark:border-slate-700">
        <button onClick={onBack} className="mb-3 flex items-center gap-1 text-sm font-medium text-purple-600 lg:hidden dark:text-purple-400"><ArrowLeft className="h-4 w-4" />All tickets</button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">{ticket.ticketId}</span>
              <StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{categoryLabel(ticket.category)}</span>
            </div>
            <h2 className="break-words text-xl font-bold text-slate-900 dark:text-white">{ticket.title}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Opened by <b className="font-semibold text-slate-700 dark:text-slate-200">{ticket.requester?.name || ticket.requester?.username || 'Deleted user'}</b> · <span title={fullDate(ticket.createdAt)}>{timeAgo(ticket.createdAt)}</span>
            </p>
          </div>
          {canManage && (
            <div className="flex gap-2">
              <button onClick={() => setEditing(true)} aria-label="Edit ticket" className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => setDeleting(true)} aria-label="Delete ticket" className="rounded-lg border border-red-300 p-2 text-red-500 hover:bg-red-50 dark:border-red-500/40 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
            </div>
          )}
        </div>

        {/* controls */}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {isAdmin ? (
            <>
              <label className="text-xs font-medium text-slate-500">Status
                <Select aria-label="Status" className="mt-1 !w-40" disabled={busy} value={ticket.status} onChange={(v) => patch({ status: v }, 'Status updated')} options={STATUSES} />
              </label>
              <label className="text-xs font-medium text-slate-500">Assignee
                <Select aria-label="Assignee" className="mt-1 !w-52" disabled={busy} value={ticket.assignee?._id || ''} onChange={(v) => patch({ assignee: v }, 'Assignee updated')}
                  options={[{ value: '', label: '— Unassigned —' }, ...admins.map((a) => ({ value: a._id, label: a.name || a.username }))]} />
              </label>
            </>
          ) : (
            <>
              {isOwner && ticket.status !== 'resolved' && <Button loading={busy} onClick={() => patch({ status: 'resolved' }, 'Marked as resolved')} className={gradientBtn}><CheckCircle2 className="h-4 w-4" />Mark as resolved</Button>}
              {isOwner && ticket.status === 'resolved' && <Button loading={busy} onClick={() => patch({ status: 'open' }, 'Ticket reopened')} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"><RotateCcw className="h-4 w-4" />Reopen</Button>}
              <p className="text-xs text-slate-500">Assigned to: <b className="text-slate-700 dark:text-slate-200">{ticket.assignee?.name || ticket.assignee?.username || 'Unassigned'}</b></p>
            </>
          )}
        </div>
      </div>

      {/* conversation */}
      <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/40">
          <div className="mb-2 flex items-center gap-2">
            <Avatar name={ticket.requester?.name || ticket.requester?.username} size="sm" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">{ticket.requester?.name || ticket.requester?.username}</span>
            <span className="text-xs text-slate-400">original request</span>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-300">{ticket.description}</p>
          <Attachments ticketId={ticket._id} items={ticket.attachments} />
        </div>

        {timeline.map((item) => item.kind === 'activity' ? (
          <div key={item.key} className="flex items-center justify-center gap-2 text-xs text-slate-400"><ArrowRightLeft className="h-3 w-3" />{activityText(item.a)} · {timeAgo(item.at)}</div>
        ) : (
          <div key={item.key} className={`flex gap-3 ${item.c.role === 'agent' ? 'flex-row-reverse' : ''}`}>
            <Avatar name={item.c.author?.name || item.c.author?.username} size="sm" />
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${item.c.role === 'agent' ? 'rounded-tr-sm bg-gradient-to-br from-purple-600 to-blue-600 text-white' : 'rounded-tl-sm bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-100'}`}>
              <div className={`mb-1 flex items-center gap-2 text-xs ${item.c.role === 'agent' ? 'text-purple-100' : 'text-slate-500 dark:text-slate-400'}`}>
                <b>{item.c.author?.name || item.c.author?.username || 'Deleted user'}</b>
                {item.c.role === 'agent' && <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">Agent</span>}
                <span title={fullDate(item.at)}>{timeAgo(item.at)}</span>
              </div>
              {item.c.message && <p className="whitespace-pre-wrap break-words text-sm">{item.c.message}</p>}
              <Attachments ticketId={ticket._id} items={item.c.attachments} />
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* reply box */}
      <div className="border-t border-slate-200 p-3 sm:p-4 dark:border-slate-700">
        {showAttach && <div className="mb-3"><FileDropzone files={files} onChange={setFiles} onError={toast.error} /></div>}
        {!showAttach && files.length > 0 && <div className="mb-2"><FileChips files={files} onRemove={(i) => setFiles(files.filter((_, x) => x !== i))} /></div>}
        <div className="flex items-end gap-2">
          <button onClick={() => setShowAttach((s) => !s)} aria-label="Attach files" className={`rounded-lg border p-2.5 ${showAttach || files.length ? 'border-purple-500 text-purple-500' : 'border-slate-300 text-slate-500 dark:border-slate-600'} hover:bg-slate-100 dark:hover:bg-slate-700`}><Paperclip className="h-5 w-5" /></button>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} onPaste={onPaste} rows={2} maxLength={5000}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Type your reply… (Enter to send, Shift+Enter for a new line)"
            className="min-h-11 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 dark:border-slate-600 dark:bg-slate-700/50 dark:text-white" />
          <Button loading={sending} onClick={send} disabled={!reply.trim() && !files.length} className={`${gradientBtn} !px-4`} aria-label="Send reply"><Send className="h-5 w-5" /></Button>
        </div>
      </div>

      {editing && <EditTicketModal ticket={ticket} admins={admins} onClose={() => setEditing(false)} onSaved={(t) => { setTicket(t); toast.success('Ticket updated'); }} />}
      {deleting && <ConfirmDialog danger title="Delete ticket?" confirmLabel="Delete" loading={busy} onClose={() => setDeleting(false)} onConfirm={remove}
        message={`This will permanently delete ${ticket.ticketId} and all of its replies and attachments. This cannot be undone.`} />}
    </div>
  );
}
