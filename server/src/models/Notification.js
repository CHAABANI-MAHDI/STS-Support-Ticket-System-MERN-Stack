import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['ticket', 'assigned', 'reply', 'status', 'resolved'], required: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
    ticketId: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.set('toJSON', { transform: (_d, r) => { delete r.__v; return r; } });

export const Notification = mongoose.model('Notification', notificationSchema);
