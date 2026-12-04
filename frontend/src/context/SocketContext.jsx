import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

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

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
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
