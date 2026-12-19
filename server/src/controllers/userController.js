import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { setAuthCookie, signToken } from '../utils/tokens.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Lightweight list of active admins, used for the "assign to" dropdown. */
export const listAdmins = asyncHandler(async (_req, res) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('name username').sort('name');
  res.json({ data: admins });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, q, role } = req.validatedQuery;
  const filter = {};
  if (role) filter.role = role;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { username: rx }, { email: rx }];
  }
  const [data, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

export const adminUpdateUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');
  if (String(target._id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot change your own role or status');
  }
  const { role, isActive } = req.body;
  if (role !== undefined) target.role = role;
  if (isActive !== undefined) target.isActive = isActive;
  await target.save();
  res.json({ user: target });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { notificationPrefs, ...fields } = req.body;
  const user = req.user;

  if (fields.email && fields.email !== user.email) {
    const taken = await User.exists({ email: fields.email, _id: { $ne: user._id } });
    if (taken) throw ApiError.conflict('That email is already in use');
  }
  Object.assign(user, fields);
  if (notificationPrefs) {
    for (const [k, v] of Object.entries(notificationPrefs)) user.notificationPrefs[k] = v;
  }
  await user.save();
  res.json({ user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  user.password = req.body.newPassword;
  user.passwordChangedAt = new Date();
  await user.save();
  // Re-issue the cookie so this session stays signed in; other sessions are invalidated.
  setAuthCookie(res, signToken(user._id));
  user.password = undefined;
  res.json({ user, message: 'Password updated' });
});
