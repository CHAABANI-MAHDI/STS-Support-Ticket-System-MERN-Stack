// End-to-end API test. Run: MONGO_URI=mongodb://127.0.0.1:27017/sts-test node --test test/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { io as ioc } from 'socket.io-client';

process.env.NODE_ENV = 'test';
const { connectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { initSocket } = await import('../src/socket.js');
const { User } = await import('../src/models/User.js');

let server, base;
const jar = {};
const call = async (who, method, path, body, { form, raw } = {}) => {
  const headers = {};
  if (jar[who]) headers.cookie = jar[who];
  let payload;
  if (form) payload = form;
  else if (body) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(base + path, { method, headers, body: payload });
  const sc = res.headers.getSetCookie?.() || [];
  const tok = sc.find((c) => c.startsWith('sts_token='));
  if (tok) jar[who] = tok.split(';')[0];
  if (raw) return res;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};

before(async () => {
  await connectDB('mongodb://127.0.0.1:27017/sts-test');
  await mongoose.connection.dropDatabase();
  server = http.createServer(createApp());
  initSocket(server);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await mongoose.disconnect(); server.close(); });

let ticketId, adminId, userId;

test('auth: register validates and ignores role escalation', async () => {
  let r = await call('u', 'POST', '/api/auth/register', { username: 'ab', email: 'x', password: '1' });
  assert.equal(r.status, 400);
  r = await call('u', 'POST', '/api/auth/register', { username: 'alice', email: 'alice@x.com', password: 'Passw0rdX', role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'user');
  assert.equal(r.body.user.password, undefined);
  userId = r.body.user._id;
  r = await call('u2', 'POST', '/api/auth/register', { username: 'alice', email: 'other@x.com', password: 'Passw0rdX' });
  assert.equal(r.status, 409);
});

test('auth: password stored hashed, login by email or username, wrong password rejected', async () => {
  const raw = await User.findOne({ username: 'alice' }).select('+password');
  assert.match(raw.password, /^\$2[aby]\$/);
  let r = await call('u3', 'POST', '/api/auth/login', { identifier: 'ALICE@x.com', password: 'Passw0rdX' });
  assert.equal(r.status, 200);
  r = await call('u3', 'POST', '/api/auth/login', { identifier: 'alice', password: 'Passw0rdX' });
  assert.equal(r.status, 200);
  r = await call('x', 'POST', '/api/auth/login', { identifier: 'alice', password: 'wrong' });
  assert.equal(r.status, 401);
  r = await call('x', 'POST', '/api/auth/login', { identifier: 'ghost', password: 'wrong' });
  assert.equal(r.status, 401);
});

test('protected routes need auth', async () => {
  assert.equal((await call('none', 'GET', '/api/tickets')).status, 401);
  assert.equal((await call('none', 'GET', '/api/users')).status, 401);
  assert.equal((await call('u', 'GET', '/api/users')).status, 403);
});

test('setup admin', async () => {
  const a = await User.create({ username: 'boss', email: 'boss@x.com', password: 'Passw0rdX', role: 'admin', name: 'Boss' });
  adminId = String(a._id);
  const r = await call('a', 'POST', '/api/auth/login', { identifier: 'boss', password: 'Passw0rdX' });
  assert.equal(r.status, 200);
  assert.equal((await call('a', 'GET', '/api/auth/me')).body.user.role, 'admin');
});

test('tickets: create with attachment, sequential ids, admin notified', async () => {
  const fd = new FormData();
  fd.append('title', 'Printer on fire');
  fd.append('description', 'It is smoking');
  fd.append('priority', 'high');
  fd.append('category', 'TECHNICAL');
  fd.append('files', new Blob(['hello log'], { type: 'text/plain' }), 'trace.log');
  let r = await call('u', 'POST', '/api/tickets', null, { form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.match(r.body.ticket.ticketId, /^TK-1001$/);
  assert.equal(r.body.ticket.attachments.length, 1);
  assert.equal(r.body.ticket.requester.username, 'alice');
  ticketId = r.body.ticket._id;

  r = await call('u', 'POST', '/api/tickets', { title: 'Second one', description: 'again' });
  assert.equal(r.body.ticket.ticketId, 'TK-1002');

  r = await call('a', 'GET', '/api/notifications');
  assert.equal(r.body.unread, 2);
  assert.equal(r.body.data[0].type, 'ticket');
});

test('tickets: bad uploads and bad payloads rejected', async () => {
  const fd = new FormData();
  fd.append('title', 'x'); fd.append('description', 'y');
  assert.equal((await call('u', 'POST', '/api/tickets', null, { form: fd })).status, 400);
  const fd2 = new FormData();
  fd2.append('title', 'Valid title'); fd2.append('description', 'y');
  fd2.append('files', new Blob(['MZ'], { type: 'application/x-msdownload' }), 'virus.exe');
  const r = await call('u', 'POST', '/api/tickets', null, { form: fd2 });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /not allowed/);
});

test('failed requests leave no orphaned uploads', async () => {
  const { readdirSync } = await import('node:fs');
  const dir = new URL('../uploads/', import.meta.url);
  const before = readdirSync(dir).length;
  const fd = new FormData();
  fd.append('title', 'x'); // too short -> zod rejects after multer already saved the file
  fd.append('description', 'y');
  fd.append('files', new Blob(['data'], { type: 'text/plain' }), 'note.txt');
  const r = await call('u', 'POST', '/api/tickets', null, { form: fd });
  assert.equal(r.status, 400);
  await new Promise((res) => setTimeout(res, 150));
  assert.equal(readdirSync(dir).length, before);
});

test('tickets: access control (users only see their own)', async () => {
  await call('bob', 'POST', '/api/auth/register', { username: 'bob', email: 'bob@x.com', password: 'Passw0rdX' });
  let r = await call('bob', 'GET', '/api/tickets');
  assert.equal(r.body.data.length, 0);
  assert.equal((await call('bob', 'GET', `/api/tickets/${ticketId}`)).status, 404);
  assert.equal((await call('bob', 'PATCH', `/api/tickets/${ticketId}`, { title: 'hacked' })).status, 404);
  assert.equal((await call('bob', 'DELETE', `/api/tickets/${ticketId}`)).status, 404);
  assert.equal((await call('bob', 'GET', `/api/tickets/${ticketId}/attachments/x.log`)).status, 404);
  r = await call('a', 'GET', '/api/tickets');
  assert.equal(r.body.pagination.total, 2);
});

test('tickets: filters, search, pagination', async () => {
  let r = await call('a', 'GET', '/api/tickets?priority=high');
  assert.equal(r.body.data.length, 1);
  r = await call('a', 'GET', '/api/tickets?q=printer');
  assert.equal(r.body.data.length, 1);
  r = await call('a', 'GET', '/api/tickets?q=' + encodeURIComponent('.*'));
  assert.equal(r.body.data.length, 0); // regex is escaped
  r = await call('a', 'GET', '/api/tickets?limit=1&page=2');
  assert.equal(r.body.data.length, 1);
  assert.equal(r.body.pagination.pages, 2);
  r = await call('a', 'GET', '/api/tickets?assignee=unassigned');
  assert.equal(r.body.data.length, 2);
  assert.equal((await call('a', 'GET', '/api/tickets?status=bogus')).status, 400);
});

test('tickets: admin assigns + changes status; user cannot', async () => {
  let r = await call('u', 'PATCH', `/api/tickets/${ticketId}`, { assignee: adminId });
  assert.equal(r.status, 403);
  r = await call('u', 'PATCH', `/api/tickets/${ticketId}`, { status: 'in-progress' });
  assert.equal(r.status, 403);

  r = await call('a', 'PATCH', `/api/tickets/${ticketId}`, { assignee: adminId, status: 'in-progress' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ticket.assignee.username, 'boss');
  assert.equal(r.body.ticket.status, 'in-progress');
  const types = r.body.ticket.activity.map((x) => x.type);
  assert.ok(types.includes('assignee') && types.includes('status'));

  r = await call('u', 'GET', '/api/notifications');
  assert.ok(r.body.data.some((n) => n.type === 'status'));

  r = await call('a', 'PATCH', `/api/tickets/${ticketId}`, { assignee: userId }); // non-admin assignee
  assert.equal(r.status, 400);
  r = await call('a', 'PATCH', `/api/tickets/${ticketId}`, { assignee: '' });
  assert.equal(r.body.ticket.assignee, null);
});

test('comments: persisted, notify, attachment download, auto-status', async () => {
  let r = await call('u', 'POST', `/api/tickets/${ticketId}/comments`, { message: '' });
  assert.equal(r.status, 400);

  const fd = new FormData();
  fd.append('message', 'Any update?');
  fd.append('files', new Blob(['PNGDATA'], { type: 'image/png' }), 'shot.png');
  r = await call('u', 'POST', `/api/tickets/${ticketId}/comments`, null, { form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.ticket.comments.length, 1);
  assert.equal(r.body.ticket.comments[0].role, 'customer');
  assert.equal(r.body.ticket.commentCount, 1);
  const lst = await call('u', 'GET', '/api/tickets?q=printer');
  assert.equal(lst.body.data[0].commentCount, 1);
  assert.equal(lst.body.data[0].comments, undefined); // list responses stay light
  const stored = r.body.ticket.comments[0].attachments[0].filename;

  const dl = await call('u', 'GET', `/api/tickets/${ticketId}/attachments/${stored}`, null, { raw: true });
  assert.equal(dl.status, 200);
  assert.equal(await dl.text(), 'PNGDATA');
  assert.equal((await call('bob', 'GET', `/api/tickets/${ticketId}/attachments/${stored}`)).status, 404);
  assert.equal((await call('u', 'GET', `/api/tickets/${ticketId}/attachments/..%2F..%2Fpackage.json`)).status, 404);

  r = await call('a', 'POST', `/api/tickets/${ticketId}/comments`, { message: 'On it' });
  assert.equal(r.body.ticket.comments[1].role, 'agent');
  r = await call('u', 'GET', '/api/notifications');
  assert.ok(r.body.data.some((n) => n.type === 'reply'));

  // resolve then customer replies -> reopens
  r = await call('u', 'PATCH', `/api/tickets/${ticketId}`, { status: 'resolved' });
  assert.equal(r.body.ticket.status, 'resolved');
  assert.ok(r.body.ticket.resolvedAt);
  r = await call('u', 'POST', `/api/tickets/${ticketId}/comments`, { message: 'Still broken' });
  assert.equal(r.body.ticket.status, 'open');
});

test('stats are scoped and correct', async () => {
  let r = await call('u', 'GET', '/api/tickets/stats');
  assert.equal(r.body.total, 2);
  assert.equal(r.body.last7Days.length, 7);
  assert.equal(r.body.last7Days[6].count, 2);
  r = await call('bob', 'GET', '/api/tickets/stats');
  assert.equal(r.body.total, 0);
});

test('profile + password change + session invalidation', async () => {
  let r = await call('u', 'PATCH', '/api/users/me', { name: 'Alice A', bio: 'hi', notificationPrefs: { resolved: true }, role: 'admin' });
  assert.equal(r.body.user.name, 'Alice A');
  assert.equal(r.body.user.role, 'user');
  assert.equal(r.body.user.notificationPrefs.resolved, true);
  assert.equal(r.body.user.notificationPrefs.tickets, true);

  r = await call('u', 'PATCH', '/api/users/me/password', { currentPassword: 'nope', newPassword: 'NewPassw0rd' });
  assert.equal(r.status, 400);
  r = await call('u', 'PATCH', '/api/users/me/password', { currentPassword: 'Passw0rdX', newPassword: 'weak' });
  assert.equal(r.status, 400);
  const oldCookie = jar.u3; // another session
  r = await call('u', 'PATCH', '/api/users/me/password', { currentPassword: 'Passw0rdX', newPassword: 'NewPassw0rd' });
  assert.equal(r.status, 200);
  assert.equal((await call('u', 'GET', '/api/auth/me')).status, 200); // current session reissued
  await new Promise((r2) => setTimeout(r2, 1100));
  jar.old = oldCookie;
  assert.equal((await call('old', 'GET', '/api/auth/me')).status, 401); // other session killed
});

test('admin user management; cannot self-demote', async () => {
  let r = await call('a', 'GET', '/api/users?q=ali');
  assert.equal(r.body.data.length, 1);
  r = await call('a', 'PATCH', `/api/users/${userId}`, { isActive: false });
  assert.equal(r.body.user.isActive, false);
  assert.equal((await call('u', 'GET', '/api/auth/me')).status, 401);
  assert.equal((await call('x', 'POST', '/api/auth/login', { identifier: 'alice', password: 'NewPassw0rd' })).status, 403);
  await call('a', 'PATCH', `/api/users/${userId}`, { isActive: true });
  assert.equal((await call('a', 'PATCH', `/api/users/${adminId}`, { role: 'user' })).status, 400);
});

test('forgot/reset password', async () => {
  const origLog = console.log; let mail = '';
  console.log = (...a) => { mail += a.join(' ') + '\n'; };
  let r = await call('x', 'POST', '/api/auth/forgot-password', { email: 'alice@x.com' });
  const r2 = await call('x', 'POST', '/api/auth/forgot-password', { email: 'nobody@x.com' });
  console.log = origLog;
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, r2.body); // no user enumeration
  const token = mail.match(/reset-password\/([a-f0-9]{64})/)[1];
  assert.equal((await call('x', 'POST', '/api/auth/reset-password/' + '0'.repeat(64), { password: 'Another1pass' })).status, 400);
  r = await call('x', 'POST', `/api/auth/reset-password/${token}`, { password: 'Another1pass' });
  assert.equal(r.status, 200);
  assert.equal((await call('x', 'POST', `/api/auth/reset-password/${token}`, { password: 'Another1pass2' })).status, 400); // single-use
  assert.equal((await call('y', 'POST', '/api/auth/login', { identifier: 'alice', password: 'Another1pass' })).status, 200);
});

test('socket.io: authenticated, receives realtime notification', async () => {
  const port = server.address().port;
  const bad = ioc(`http://127.0.0.1:${port}`, { transports: ['websocket'] });
  await new Promise((res) => bad.on('connect_error', res));
  bad.close();

  const sock = ioc(`http://127.0.0.1:${port}`, { transports: ['websocket'], extraHeaders: { cookie: jar.y } });
  await new Promise((res, rej) => { sock.on('connect', res); sock.on('connect_error', rej); });
  const got = new Promise((res) => sock.on('notification', res));
  await call('a', 'POST', `/api/tickets/${ticketId}/comments`, { message: 'realtime ping' });
  const n = await Promise.race([got, new Promise((_, rej) => setTimeout(() => rej(new Error('no socket event')), 3000))]);
  assert.equal(n.type, 'reply');
  sock.close();
});

test('delete ticket (owner) removes it and its files', async () => {
  const r = await call('y', 'DELETE', `/api/tickets/${ticketId}`);
  assert.equal(r.status, 204);
  assert.equal((await call('a', 'GET', `/api/tickets/${ticketId}`)).status, 404);
});
