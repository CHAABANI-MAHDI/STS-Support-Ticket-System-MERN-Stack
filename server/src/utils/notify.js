import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { emitToUser } from '../socket.js';
import { sendMail } from './mailer.js';

/** Which preference key gates each notification type. */
const PREF_FOR_TYPE = { ticket: 'tickets', assigned: 'tickets', reply: 'replies', resolved: 'resolved', status: null };

/**
 * Creates an in-app notification (and optionally an email) for each recipient.
 * `exceptUserId` is the actor, who never notifies themselves.
 */
export async function notify({ recipients, exceptUserId, type, title, message, ticket }) {
  const ids = [...new Set(recipients.filter(Boolean).map(String))].filter((id) => id !== String(exceptUserId));
  if (!ids.length) return;

  const users = await User.find({ _id: { $in: ids }, isActive: true });
  for (const user of users) {
    const prefKey = PREF_FOR_TYPE[type];
    if (prefKey && user.notificationPrefs?.[prefKey] === false) continue;

    const doc = await Notification.create({
      user: user._id, type, title, message, ticket: ticket._id, ticketId: ticket.ticketId,
    });
    emitToUser(user._id, 'notification', doc.toJSON());
    if (user.notificationPrefs?.email) {
      sendMail({ to: user.email, subject: `[${ticket.ticketId}] ${title}`, text: `${message}\n\nOpen the ticket in STS to see more.` });
    }
  }
}
