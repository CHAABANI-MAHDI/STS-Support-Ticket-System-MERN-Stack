import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, randomToken, setAuthCookie, sha256, signToken } from '../utils/tokens.js';
import { sendMail } from '../utils/mailer.js';
import { env } from '../config/env.js';

// Compared against when the user doesn't exist, so unknown-user logins take as long as real ones.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

export const register = asyncHandler(async (req, res) => {
  const { username, name, email, password } = req.body;
  const exists = await User.findOne({ $or: [{ email }, { username: username.toLowerCase() }] });
  if (exists) throw ApiError.conflict('A user with that email or username already exists');

  // Role is never taken from the request: public sign-ups are always regular users.
  const user = await User.create({ username, name, email, password, role: 'user' });
  setAuthCookie(res, signToken(user._id));
  res.status(201).json({ user });
});

export const login = asyncHandler(async (req, res) => {
  const identifier = req.body.identifier.toLowerCase();
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');

  let ok = false;
  if (user) ok = await user.matchPassword(req.body.password);
  else await bcrypt.compare(req.body.password, DUMMY_HASH);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');
  if (!user.isActive) throw ApiError.forbidden('This account has been disabled');

  setAuthCookie(res, signToken(user._id));
  user.password = undefined;
  res.json({ user });
});

export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out' });
};

export const me = (req, res) => res.json({ user: req.user });

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email, isActive: true });
  if (user) {
    const token = randomToken();
    user.resetPasswordToken = sha256(token);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    await sendMail({
      to: user.email,
      subject: 'Reset your STS password',
      text: `Use this link to choose a new password (valid for 30 minutes):\n${env.clientUrl}/reset-password/${token}\n\nIf you did not request this, ignore this email.`,
    });
  }
  // Same response either way so emails can't be enumerated.
  res.json({ message: 'If that email is registered, a reset link is on its way.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: sha256(req.params.token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');

  user.password = req.body.password;
  user.passwordChangedAt = new Date();
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  setAuthCookie(res, signToken(user._id));
  res.json({ user });
});
