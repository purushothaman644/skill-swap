import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, CircularProgress, IconButton, Snackbar } from '@mui/material';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

export default function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      const list = data.notifications || [];
      setNotifications(list);
      setUnreadNotifications(list.filter((n) => !n.is_read).length);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (n) => {
      setNotifications((prev) => [n, ...prev]);
    };
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadNotifications((prev) => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadNotifications(0);
    setToast('All notifications marked as read.');
  };

  const deleteNotification = async (id, wasUnread) => {
    await api.delete(`/notifications/${id}`);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (wasUnread) setUnreadNotifications((prev) => Math.max(0, prev - 1));
  };

  return (
    <AppShell
      title="Notifications"
      subtitle="Stay updated on exchange requests, messages, scheduled sessions, and reviews."
      actions={
        <Button
          size="small"
          variant="outlined"
          startIcon={<CheckCheck className="w-4 h-4" />}
          onClick={markAllRead}
          disabled={notifications.every((n) => n.is_read)}
        >
          Mark All Read
        </Button>
      }
    >
      {error && <Alert severity="error" className="mb-4">{error}</Alert>}

      {loading ? (
        <div className="flex justify-center py-16">
          <CircularProgress />
        </div>
      ) : notifications.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-2 text-slate-500">
          <Bell className="w-8 h-8 mx-auto text-blue-600" />
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div className="glass-card divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 ${
                !n.is_read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{n.title}</p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{n.body}</p>
                <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
                  <span>{new Date(n.created_at).toLocaleString()}</span>
                  {n.link && (
                    <Link
                      to={n.link}
                      onClick={() => !n.is_read && markRead(n.id)}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      Open
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!n.is_read && (
                  <Button size="small" onClick={() => markRead(n.id)}>
                    Mark read
                  </Button>
                )}
                <IconButton
                  size="small"
                  onClick={() => deleteNotification(n.id, !n.is_read)}
                  aria-label="Delete notification"
                >
                  <Trash2 className="w-4 h-4 text-slate-400" />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
