import path from 'node:path';
import { Ticket } from '../models/Ticket.js';
import { User } from '../models/User.js';
import { nextSequence } from '../models/Counter.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notify } from '../utils/notify.js';
import { emitToAdmins, emitToUser } from '../socket.js';
import { removeFiles, toAttachment, UPLOAD_DIR } from '../middleware/upload.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isAdmin = (u) => u.role === 'admin';

const populate = (q) =>
  q
    .populate('requester', 'name username email')
    .populate('assignee', 'name username email')
    .populate('comments.author', 'name username role')
    .populate('activity.by', 'name username');

const idOf = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);

/** Users only see tickets they opened; admins see everything. */
const scopeFor = (user) => (isAdmin(user) ? {} : { requester: user._id });

async function loadAccessible(req) {
  const ticket = await populate(Ticket.findOne({ _id: req.params.id, ...scopeFor(req.user) }));
  if (!ticket) throw ApiError.notFound('Ticket not found');
  return ticket;
}

const broadcast = (ticket, action) => {
  const payload = { id: String(ticket._id), ticketId: ticket.ticketId, action };
  emitToAdmins('ticket:changed', payload);
  emitToUser(idOf(ticket.requester), 'ticket:changed', payload); // assignees are admins, already in the admins room
};

/** Returns the admin user for an assignee id, or null for "unassigned". */
async function resolveAssignee(value) {
  if (!value) return null;
  const admin = await User.findOne({ _id: value, role: 'admin', isActive: true }).select('name username');
  if (!admin) throw ApiError.badRequest('Assignee must be an active admin');
  return admin;
}

async function adminIds() {
  return (await User.find({ role: 'admin', isActive: true }).select('_id')).map((u) => u._id);
}

// ───────────────────────────── list / read ─────────────────────────────

export const listTickets = asyncHandler(async (req, res) => {
  const { page, limit, status, priority, category, q, assignee, mine, sort } = req.validatedQuery;
  const filter = { ...scopeFor(req.user) };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (mine === 'true') filter.requester = req.user._id;
  if (assignee === 'me') filter.assignee = req.user._id;
  else if (assignee === 'unassigned') filter.assignee = null;
  else if (assignee && /^[a-f\d]{24}$/i.test(assignee) && isAdmin(req.user)) filter.assignee = assignee;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { ticketId: rx }];
  }

  const sortBy = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, updated: { updatedAt: -1 } }[sort];
  const [data, total] = await Promise.all([
    Ticket.find(filter)
      .select('-comments -activity')
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('requester', 'name username email')
      .populate('assignee', 'name username email'),
    Ticket.countDocuments(filter),
  ]);

  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

export const getTicket = asyncHandler(async (req, res) => {
  res.json({ ticket: await loadAccessible(req) });
});

export const ticketStats = asyncHandler(async (req, res) => {
  const base = scopeFor(req.user);
  const count = (extra) => Ticket.countDocuments({ ...base, ...extra });

  const [total, open, inProgress, resolved, high, medium, low, unassigned] = await Promise.all([
    count({}), count({ status: 'open' }), count({ status: 'in-progress' }), count({ status: 'resolved' }),
    count({ priority: 'high' }), count({ priority: 'medium' }), count({ priority: 'low' }),
    isAdmin(req.user) ? count({ assignee: null, status: { $ne: 'resolved' } }) : Promise.resolve(0),
  ]);

  // Tickets created per day for the last 7 days (including today)
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const recent = await Ticket.find({ ...base, createdAt: { $gte: start } }).select('createdAt');
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { date: d.toISOString().slice(0, 10), count: 0 };
  });
  for (const t of recent) {
    const d = new Date(t.createdAt);
    const idx = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000);
    if (last7Days[idx]) last7Days[idx].count += 1;
  }

  let avgResolutionHours = null;
  const done = await Ticket.find({ ...base, status: 'resolved', resolvedAt: { $ne: null } })
    .select('createdAt resolvedAt').sort('-resolvedAt').limit(200);
  if (done.length) {
    const ms = done.reduce((sum, t) => sum + (t.resolvedAt - t.createdAt), 0) / done.length;
    avgResolutionHours = Math.round((ms / 3600000) * 10) / 10;
  }

  res.json({
    total, open, inProgress, resolved, unassigned, avgResolutionHours,
    byPriority: { high, medium, low },
    last7Days,
  });
});

// ───────────────────────────── create ─────────────────────────────

export const createTicket = asyncHandler(async (req, res) => {
  const files = (req.files || []).map(toAttachment);
  const { title, description, category, priority } = req.body;
  const assigneeUser = await resolveAssignee(req.body.assignee);
  const assigneeId = assigneeUser?._id ?? null;

  const ticket = await Ticket.create({
    ticketId: `TK-${await nextSequence('ticket', 1000)}`,
    title, description, category, priority,
    requester: req.user._id,
    assignee: assigneeId,
    attachments: files,
    activity: [{ type: 'created', by: req.user._id }],
  });

  const admins = await adminIds();
  await notify({
    recipients: admins.filter((id) => !assigneeId || String(id) !== String(assigneeId)),
    exceptUserId: req.user._id, type: 'ticket',
    title: `New ticket ${ticket.ticketId}`, message: ticket.title, ticket,
  });
  if (assigneeId) {
    await notify({
      recipients: [assigneeId], exceptUserId: req.user._id, type: 'assigned',
      title: `Ticket ${ticket.ticketId} assigned to you`, message: ticket.title, ticket,
    });
  }
  broadcast(ticket, 'created');

  const full = await populate(Ticket.findById(ticket._id));
  res.status(201).json({ ticket: full });
});

// ───────────────────────────── update ─────────────────────────────

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await loadAccessible(req);
  const admin = isAdmin(req.user);
  const body = req.body;

  if (!admin) {
    if ('assignee' in body) throw ApiError.forbidden('Only admins can assign tickets');
    if (body.status && !['open', 'resolved'].includes(body.status)) {
      throw ApiError.forbidden('You can only resolve or reopen your own tickets');
    }
  }

  const activity = [];
  const prevStatus = ticket.status;
  const prevAssignee = idOf(ticket.assignee);

  for (const f of ['title', 'description', 'category']) {
    if (body[f] !== undefined && body[f] !== ticket[f]) ticket[f] = body[f];
  }
  if (body.priority && body.priority !== ticket.priority) {
    activity.push({ type: 'priority', by: req.user._id, from: ticket.priority, to: body.priority });
    ticket.priority = body.priority;
  }
  if (body.status && body.status !== ticket.status) {
    activity.push({ type: 'status', by: req.user._id, from: ticket.status, to: body.status });
    ticket.status = body.status;
    ticket.resolvedAt = body.status === 'resolved' ? new Date() : undefined;
  }
  let newAssigneeId = prevAssignee;
  if (admin && 'assignee' in body) {
    const assigneeUser = await resolveAssignee(body.assignee);
    newAssigneeId = assigneeUser ? String(assigneeUser._id) : null;
    if (newAssigneeId !== prevAssignee) {
      activity.push({
        type: 'assignee', by: req.user._id,
        from: ticket.assignee?.name || 'Unassigned', to: assigneeUser?.name || 'Unassigned',
      });
      ticket.assignee = assigneeUser?._id ?? null;
    }
  }
  if (!activity.length && ticket.isModified()) activity.push({ type: 'edited', by: req.user._id });
  ticket.activity.push(...activity);
  await ticket.save();

  const full = await populate(Ticket.findById(ticket._id));

  // Notifications
  if (ticket.status !== prevStatus) {
    await notify({
      recipients: [idOf(full.requester), idOf(full.assignee)], exceptUserId: req.user._id,
      type: ticket.status === 'resolved' ? 'resolved' : 'status',
      title: `Ticket ${ticket.ticketId} ${ticket.status === 'resolved' ? 'resolved' : `is now ${ticket.status.replace('-', ' ')}`}`,
      message: ticket.title, ticket,
    });
  }
  if (newAssigneeId && newAssigneeId !== prevAssignee) {
    await notify({
      recipients: [newAssigneeId], exceptUserId: req.user._id, type: 'assigned',
      title: `Ticket ${ticket.ticketId} assigned to you`, message: ticket.title, ticket,
    });
  }
  broadcast(full, 'updated');
  res.json({ ticket: full });
});

// ───────────────────────────── delete ─────────────────────────────

export const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await loadAccessible(req);
  const files = [...ticket.attachments, ...ticket.comments.flatMap((c) => c.attachments)];
  await ticket.deleteOne();
  await removeFiles(files);
  broadcast(ticket, 'deleted');
  res.status(204).end();
});

// ───────────────────────────── comments ─────────────────────────────

export const addComment = asyncHandler(async (req, res) => {
  const files = (req.files || []).map(toAttachment);
  const message = req.body.message;
  if (!message && !files.length) throw ApiError.badRequest('Write a message or attach a file');

  const ticket = await loadAccessible(req);
  const admin = isAdmin(req.user);
  ticket.comments.push({ author: req.user._id, role: admin ? 'agent' : 'customer', message, attachments: files });

  // Natural workflow: an agent's first reply starts work; a customer replying reopens a resolved ticket.
  if (admin && ticket.status === 'open') {
    ticket.activity.push({ type: 'status', by: req.user._id, from: 'open', to: 'in-progress' });
    ticket.status = 'in-progress';
  } else if (!admin && ticket.status === 'resolved') {
    ticket.activity.push({ type: 'status', by: req.user._id, from: 'resolved', to: 'open' });
    ticket.status = 'open';
    ticket.resolvedAt = undefined;
  }
  await ticket.save();

  const recipients = admin
    ? [idOf(ticket.requester)]
    : ticket.assignee ? [idOf(ticket.assignee)] : await adminIds();
  await notify({
    recipients, exceptUserId: req.user._id, type: 'reply',
    title: `New reply on ${ticket.ticketId}`,
    message: `${req.user.name || req.user.username}: ${(message || 'Sent an attachment').slice(0, 120)}`,
    ticket,
  });

  const full = await populate(Ticket.findById(ticket._id));
  broadcast(full, 'commented');
  res.status(201).json({ ticket: full });
});

// ───────────────────────────── attachments ─────────────────────────────

export const downloadAttachment = asyncHandler(async (req, res) => {
  const ticket = await loadAccessible(req);
  const { filename } = req.params;
  const all = [...ticket.attachments, ...ticket.comments.flatMap((c) => c.attachments)];
  const file = all.find((a) => a.filename === filename);
  if (!file) throw ApiError.notFound('Attachment not found');

  const full = path.join(UPLOAD_DIR, path.basename(file.filename));
  const inline = /^image\/(png|jpe?g|gif|webp)$/.test(file.mimetype || '') || file.mimetype === 'application/pdf';
  res.setHeader('Content-Type', file.mimetype || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${inline && !req.query.download ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.originalName)}`);
  res.sendFile(full, (err) => { if (err && !res.headersSent) res.status(404).json({ error: 'File missing' }); });
});
