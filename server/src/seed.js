import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Ticket } from './models/Ticket.js';
import { Counter, nextSequence } from './models/Counter.js';
import { Notification } from './models/Notification.js';

const reset = process.argv.includes('--reset');
const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@sts.local';
const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

await connectDB();

if (reset) {
  await Promise.all([User.deleteMany({}), Ticket.deleteMany({}), Notification.deleteMany({}), Counter.deleteMany({})]);
  console.log('Collections cleared.');
}

async function ensureUser(data) {
  const existing = await User.findOne({ email: data.email });
  if (existing) return existing;
  return User.create(data);
}

const superadmin = await ensureUser({ username: 'superadmin', name: 'Superadmin', email: adminEmail, password: adminPassword, role: 'admin', department: 'Administration', location: 'Tunis, Tunisia' });
const adminDev = await ensureUser({ username: 'admin.dev', name: 'Admin Developpement', email: 'dev@sts.local', password: adminPassword, role: 'admin', department: 'Engineering' });
await ensureUser({ username: 'admin.commercial', name: 'Admin Commercial', email: 'commercial@sts.local', password: adminPassword, role: 'admin', department: 'Sales' });
const demo = await ensureUser({ username: 'demo', name: 'Demo User', email: 'demo@sts.local', password: 'Demo@12345', role: 'user', department: 'Customer', location: 'Nabeul, Tunisia', bio: 'Demo customer account.' });

if ((await Ticket.countDocuments()) === 0) {
  const samples = [
    { title: 'Cannot log in on mobile', description: 'The login button does nothing on Safari iOS. Tried clearing cache already.', category: 'BUG_REPORT', priority: 'high', status: 'open' },
    { title: 'Invoice shows wrong VAT', description: 'Invoice #2291 applies 19% VAT instead of 7% for our plan.', category: 'BILLING', priority: 'medium', status: 'in-progress', assignee: superadmin._id },
    { title: 'Add CSV export for reports', description: 'It would help a lot to export the monthly report as CSV.', category: 'FEATURE_REQUEST', priority: 'low', status: 'open' },
    { title: 'API returns 500 on bulk upload', description: 'Uploading more than 200 rows triggers an internal server error.', category: 'TECHNICAL', priority: 'high', status: 'in-progress', assignee: adminDev._id },
    { title: 'How do I change my plan?', description: 'I cannot find where to upgrade to the yearly plan.', category: 'GENERAL', priority: 'low', status: 'resolved', assignee: superadmin._id },
  ];
  for (const [i, s] of samples.entries()) {
    const createdAt = new Date(Date.now() - (i * 20 + 3) * 3600 * 1000);
    await Ticket.create({
      ...s, ticketId: `TK-${await nextSequence('ticket', 1000)}`, requester: demo._id, createdAt,
      resolvedAt: s.status === 'resolved' ? new Date() : undefined,
      activity: [{ type: 'created', by: demo._id }],
      comments: s.status === 'in-progress'
        ? [{ author: s.assignee, role: 'agent', message: 'Thanks for reporting this, we are looking into it now.' }] : [],
    });
  }
  console.log(`Seeded ${samples.length} sample tickets.`);
}

console.log('\nSeed complete. Sign-in accounts:');
console.log(`  admin  ${adminEmail} / ${adminPassword}`);
console.log('  user   demo@sts.local / Demo@12345');
await mongoose.disconnect();
