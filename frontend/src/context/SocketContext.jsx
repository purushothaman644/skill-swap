import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { session, user, setUnreadNotifications, setUnreadMessages } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const token = session?.access_token;
    if (!token || !user?.id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
    const shouldConnectSocketIO = Boolean(configuredSocketUrl) || import.meta.env.DEV;

    if (shouldConnectSocketIO) {
      const socketUrl = configuredSocketUrl || window.location.origin;
      const client = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
      });

      socketRef.current = client;
      setSocket(client);

      client.on('connect', () => setConnected(true));
      client.on('disconnect', () => setConnected(false));
      client.on('presence:update', (payload) => {
        setOnlineUserIds(payload?.onlineUserIds || []);
      });
      client.on('notification:new', () => {
        setUnreadNotifications((prev) => prev + 1);
      });
      client.on('message:new', (msg) => {
        if (msg?.receiver_id === user.id) {
          setUnreadMessages((prev) => prev + 1);
        }
      });

      return () => {
        client.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      };
    }

    // Fallback to Supabase Realtime when deployed serverless without an external Socket.IO server
    if (!supabase) return undefined;

    const channel = supabase
      .channel(`realtime-user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          setUnreadNotifications((prev) => prev + 1);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          setUnreadMessages((prev) => prev + 1);
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
      setConnected(false);
    };
  }, [session?.access_token, user?.id, setUnreadNotifications, setUnreadMessages]);

  return (
    <SocketContext.Provider value={{ socket, connected, onlineUserIds }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}
