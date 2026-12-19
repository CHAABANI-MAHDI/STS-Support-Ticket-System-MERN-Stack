import { z } from 'zod';
import { CATEGORIES, PRIORITIES, STATUSES } from '../models/Ticket.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Password must contain a letter and a number');

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(30)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, dashes and underscores'),
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password,
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email address') });
export const resetSchema = z.object({ password });

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80).optional(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').optional(),
  department: z.string().trim().max(80).optional(),
  location: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  notificationPrefs: z.object({
    email: z.boolean().optional(),
    tickets: z.boolean().optional(),
    replies: z.boolean().optional(),
    resolved: z.boolean().optional(),
  }).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: password,
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

// Ticket payloads arrive as JSON or multipart (strings), so empty assignee ('') means "unassigned".
const assignee = z.union([objectId, z.literal(''), z.null()]).optional();

export const ticketCreateSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(1, 'Description is required').max(5000),
  category: z.enum(CATEGORIES).default('TECHNICAL'),
  priority: z.enum(PRIORITIES).default('medium'),
  assignee,
});

export const ticketUpdateSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(1).max(5000).optional(),
  category: z.enum(CATEGORIES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  status: z.enum(STATUSES).optional(),
  assignee,
});

export const commentSchema = z.object({ message: z.string().trim().max(5000).optional().default('') });

export const ticketQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
  assignee: z.string().optional(), // 'me' | 'unassigned' | <id>
  mine: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'oldest', 'updated']).default('newest'),
});

export const userQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  role: z.enum(['user', 'admin']).optional(),
});
