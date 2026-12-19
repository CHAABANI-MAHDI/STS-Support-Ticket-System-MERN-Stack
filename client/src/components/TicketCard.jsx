import { MessageSquare, Paperclip } from 'lucide-react';
import { Avatar, cardCls, PriorityBadge, StatusBadge } from './ui';
import { categoryLabel, timeAgo } from '../lib/format';

export default function TicketCard({ ticket, onClick }) {
  const who = ticket.assignee?.name || ticket.assignee?.username;
  return (
    <button onClick={onClick} className={`${cardCls} group flex w-full flex-col p-5 text-left transition-all hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/10 dark:hover:border-purple-600/50`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">{ticket.ticketId}</span>
          <StatusBadge status={ticket.status} />
        </div>
        <PriorityBadge priority={ticket.priority} />
      </div>
      <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">{categoryLabel(ticket.category)}</div>
      <h3 className="mb-2 line-clamp-1 text-lg font-bold text-slate-900 dark:text-white">{ticket.title}</h3>
      <p className="mb-4 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{ticket.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-700">
        <div className="flex min-w-0 items-center gap-2">
          {who ? <Avatar name={who} size="sm" /> : <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-400 text-xs text-slate-400">?</div>}
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{who || 'Unassigned'}</p>
            <p className="text-xs text-slate-400">{timeAgo(ticket.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-slate-400">
          {ticket.attachments?.length > 0 && <span className="flex items-center gap-1 text-sm"><Paperclip className="h-4 w-4" />{ticket.attachments.length}</span>}
          <span className="flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300"><MessageSquare className="h-4 w-4 text-slate-400" />{ticket.commentCount || 0}</span>
        </div>
      </div>
    </button>
  );
}
