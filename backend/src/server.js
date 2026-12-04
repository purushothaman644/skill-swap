import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { supabaseAdmin } from './config/supabase.js';
import { verifySupabaseToken } from './middleware/auth.js';
import { createNotification, setSocketIO } from './utils/notify.js';

const PORT = Number(process.env.PORT || 5000);
const app = createApp();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim()),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

setSocketIO(io);

// Track online user IDs
const onlineUsers = new Map(); // userId -> Set<socketId>

io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '') ||
      '';
    const verified = await verifySupabaseToken(token);
    socket.user = verified.profile;
    next();
  } catch (err) {
    next(new Error(err.message || 'Socket authentication failed'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.user.id;
  socket.join(`user:${userId}`);

  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socket.id);
  io.emit('presence:update', { onlineUserIds: [...onlineUsers.keys()] });

  socket.on('exchange:join', async (exchangeRequestId) => {
    if (!exchangeRequestId) return;
    const { data: exchange } = await supabaseAdmin
      .from('exchange_requests')
      .select('id, requester_id, recipient_id')
      .eq('id', exchangeRequestId)
      .maybeSingle();

    if (
      exchange &&
      (exchange.requester_id === userId || exchange.recipient_id === userId)
    ) {
      socket.join(`exchange:${exchangeRequestId}`);
    }
  });

  socket.on('exchange:leave', (exchangeRequestId) => {
    if (exchangeRequestId) {
      socket.leave(`exchange:${exchangeRequestId}`);
    }
  });

  socket.on('typing:start', ({ exchangeRequestId }) => {
    if (exchangeRequestId) {
      socket.to(`exchange:${exchangeRequestId}`).emit('typing:update', {
        exchangeRequestId,
        userId,
        name: socket.user.name,
        isTyping: true,
      });
    }
  });

  socket.on('typing:stop', ({ exchangeRequestId }) => {
    if (exchangeRequestId) {
      socket.to(`exchange:${exchangeRequestId}`).emit('typing:update', {
        exchangeRequestId,
        userId,
        name: socket.user.name,
        isTyping: false,
      });
    }
  });

  socket.on('message:send', async ({ exchangeRequestId, content }, callback) => {
    try {
      if (!exchangeRequestId || !content?.trim()) {
        callback?.({ error: 'Message content is required.' });
        return;
      }

      const { data: exchange } = await supabaseAdmin
        .from('exchange_requests')
        .select('id, requester_id, recipient_id, status')
        .eq('id', exchangeRequestId)
        .maybeSingle();

      if (!exchange) {
        callback?.({ error: 'Exchange not found.' });
        return;
      }
      if (exchange.requester_id !== userId && exchange.recipient_id !== userId) {
        callback?.({ error: 'Unauthorized conversation access.' });
        return;
      }
      if (!['accepted', 'completed'].includes(exchange.status)) {
        callback?.({ error: 'Messages are enabled only for accepted exchanges.' });
        return;
      }

      const receiverId =
        exchange.requester_id === userId ? exchange.recipient_id : exchange.requester_id;

      const { data: message, error } = await supabaseAdmin
        .from('messages')
        .insert({
          exchange_request_id: exchangeRequestId,
          sender_id: userId,
          receiver_id: receiverId,
          content: content.trim(),
        })
        .select('*')
        .single();

      if (error) {
        callback?.({ error: error.message });
        return;
      }

      io.to(`exchange:${exchangeRequestId}`).emit('message:new', message);
      io.to(`user:${receiverId}`).emit('message:new', message);

      await createNotification({
        userId: receiverId,
        type: 'message',
        title: `New message from ${socket.user.name}`,
        body: content.trim().slice(0, 90),
        link: `/messages/${exchangeRequestId}`,
        metadata: { exchange_request_id: exchangeRequestId, message_id: message.id },
      });

      callback?.({ message });
    } catch (err) {
      callback?.({ error: err.message || 'Failed to send message.' });
    }
  });

  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) onlineUsers.delete(userId);
    }
    io.emit('presence:update', { onlineUserIds: [...onlineUsers.keys()] });
  });
});

server.listen(PORT, () => {
  console.log(`SkillSwap backend & Socket.IO server running on http://localhost:${PORT}`);
});
