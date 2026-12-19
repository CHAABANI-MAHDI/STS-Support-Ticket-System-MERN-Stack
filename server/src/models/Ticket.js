import mongoose from 'mongoose';

export const STATUSES = ['open', 'in-progress', 'resolved'];
export const PRIORITIES = ['low', 'medium', 'high'];
export const CATEGORIES = ['TECHNICAL', 'BILLING', 'GENERAL', 'FEATURE_REQUEST', 'BUG_REPORT'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true }, // stored name on disk
    originalName: { type: String, required: true },
    mimetype: String,
    size: Number,
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['agent', 'customer'], required: true },
    message: { type: String, trim: true, maxlength: 5000, default: '' },
    attachments: [attachmentSchema],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['created', 'status', 'priority', 'assignee', 'edited'], required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    from: String,
    to: String,
  },
  { timestamps: { createdAt: 'at', updatedAt: false } }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, unique: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: CATEGORIES, default: 'TECHNICAL' },
    status: { type: String, enum: STATUSES, default: 'open', index: true },
    priority: { type: String, enum: PRIORITIES, default: 'medium', index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    attachments: [attachmentSchema],
    comments: [commentSchema],
    activity: [activitySchema],
    commentCount: { type: Number, default: 0 },
    resolvedAt: Date,
  },
  { timestamps: true }
);

ticketSchema.index({ createdAt: -1 });

// Denormalised so list views don't need to load every comment just to show a reply count.
ticketSchema.pre('save', function syncCount() {
  this.commentCount = this.comments.length;
});

ticketSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Ticket = mongoose.model('Ticket', ticketSchema);
