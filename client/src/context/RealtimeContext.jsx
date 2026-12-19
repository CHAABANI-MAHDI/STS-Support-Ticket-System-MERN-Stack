import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const RealtimeContext = createContext(null);

/**
 * Owns the Socket.IO connection and the notification list.
 * `version` increments whenever any ticket the user can see changes, so pages can refetch.
 */
export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [version, setVersion] = useState(0);
  const userId = user?._id;

  useEffect(() => {
    if (!userId) { setNotifications([]); return undefined; }

    let alive = true;
    api.notifications().then((d) => { if (alive) setNotifications(d.data); }).catch(() => {});

    const socket = io({ withCredentials: true, transports: ['websocket', 'polling'] });
    socket.on('notification', (n) => {
      setNotifications((prev) => [n, ...prev].slice(0, 30));
      toast.info(n.message, n.title);
    });
    socket.on('ticket:changed', () => setVersion((v) => v + 1));

    return () => { alive = false; socket.close(); };
  }, [userId, toast]);

  const markRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    api.markNotificationRead(id).catch(() => {});
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    api.markAllNotificationsRead().catch(() => {});
  }, []);

  const unread = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const value = useMemo(() => ({ notifications, unread, version, markRead, markAllRead }), [notifications, unread, version, markRead, markAllRead]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export const useRealtime = () => useContext(RealtimeContext);
