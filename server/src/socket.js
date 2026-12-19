import { Server } from 'socket.io';
import { parse } from 'cookie';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { COOKIE_NAME, verifyToken } from './utils/tokens.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = parse(socket.handshake.headers.cookie || '')[COOKIE_NAME];
      if (!token) return next(new Error('unauthorized'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.sub).select('role isActive');
      if (!user || !user.isActive) return next(new Error('unauthorized'));
      socket.data.user = { id: String(user._id), role: user.role };
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.user.id}`);
    if (socket.data.user.role === 'admin') socket.join('admins');
  });
  return io;
}

export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
export const emitToAdmins = (event, payload) => io?.to('admins').emit(event, payload);
