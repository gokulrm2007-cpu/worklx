import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';
import api, { SOCKET_URL, getAccessToken } from '../services/api';

const SocketContext = createContext(null);

const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Audio playback blocked by browser policy
  }
};

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [soundMuted, setSoundMuted] = useState(() => localStorage.getItem('wlx_mute') === 'true');
  const mutedRef = useRef(soundMuted);
  mutedRef.current = soundMuted;

  const toggleMute = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      localStorage.setItem('wlx_mute', String(next));
      return next;
    });
  };

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadNotifications(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications?limit=15');
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // Ignore silently on unauth
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      return;
    }

    const token = getAccessToken();
    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('online_users_snapshot', ({ userIds }) => {
      setOnlineUserIds(new Set(userIds || []));
    });

    s.on('user_presence', ({ userId, online }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(Number(userId));
        else next.delete(Number(userId));
        return next;
      });
    });

    s.on('new_notification', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 30));
      setUnreadNotifications((c) => c + 1);
      toast.info(notif.title, { description: notif.message });
      if (!mutedRef.current) playChime();
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [isAuthenticated, user?.id]);

  const markNotificationRead = async (id) => {
    try {
      const { data } = await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadNotifications(data.unreadCount ?? 0);
    } catch {
      // Ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadNotifications(0);
    } catch {
      // Ignore
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUserIds,
        isUserOnline: (id) => onlineUserIds.has(Number(id)),
        notifications,
        unreadNotifications,
        fetchNotifications,
        markNotificationRead,
        markAllRead,
        soundMuted,
        toggleMute,
        playChime,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
