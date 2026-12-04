import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Button,
  CircularProgress,
  IconButton,
  TextField,
} from '@mui/material';
import { Calendar, MessageSquare, Send } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { supabase } from '../../lib/supabase';
import api from '../../services/api';

export default function MessagesPage() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { user, setUnreadMessages } = useAuth();
  const { socket, onlineUserIds } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [typingPartner, setTypingPartner] = useState('');
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/conversations');
      const list = data.conversations || [];
      setConversations(list);
      const totalUnread = list.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setUnreadMessages(totalUnread);

      if (!requestId && list.length > 0) {
        navigate(`/messages/${list[0].exchangeId}`, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingConvos(false);
    }
  }, [requestId, navigate, setUnreadMessages]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (exId) => {
    if (!exId) return;
    setLoadingMsgs(true);
    setError('');
    try {
      const { data } = await api.get(`/messages/${exId}`);
      setMessages(data.messages || []);
      setConversations((prev) =>
        prev.map((c) => (c.exchangeId === exId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    if (requestId) {
      loadMessages(requestId);
    }
  }, [requestId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket.IO room join & live message listener (with Supabase Realtime fallback on serverless)
  useEffect(() => {
    if (!requestId) return undefined;

    if (socket) {
      socket.emit('exchange:join', requestId);

      const handleNewMessage = (msg) => {
        if (msg.exchange_request_id === requestId) {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
        loadConversations();
      };

      const handleTyping = (payload) => {
        if (payload.exchangeRequestId === requestId && payload.userId !== user?.id) {
          setTypingPartner(payload.isTyping ? `${payload.name} is typing...` : '');
        }
      };

      socket.on('message:new', handleNewMessage);
      socket.on('typing:update', handleTyping);

      return () => {
        socket.emit('exchange:leave', requestId);
        socket.off('message:new', handleNewMessage);
        socket.off('typing:update', handleTyping);
        setTypingPartner('');
      };
    }

    if (!supabase) return undefined;
    const channel = supabase
      .channel(`chat-${requestId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `exchange_request_id=eq.${requestId}`,
        },
        (payload) => {
          const msg = payload.new;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [socket, requestId, user?.id, loadConversations]);

  const handleDraftChange = (val) => {
    setDraft(val);
    if (socket && requestId) {
      socket.emit('typing:start', { exchangeRequestId: requestId });
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { exchangeRequestId: requestId });
      }, 1200);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !requestId) return;

    const text = draft.trim();
    setDraft('');
    setSending(true);
    setError('');

    try {
      if (socket?.connected) {
        socket.emit('typing:stop', { exchangeRequestId: requestId });
        await new Promise((resolve, reject) => {
          socket.emit('message:send', { exchangeRequestId: requestId, content: text }, (ack) => {
            if (ack?.error) reject(new Error(ack.error));
            else {
              if (ack?.message) {
                setMessages((prev) =>
                  prev.some((m) => m.id === ack.message.id) ? prev : [...prev, ack.message]
                );
              }
              resolve();
            }
          });
        });
      } else {
        const { data } = await api.post(`/messages/${requestId}`, { content: text });
        setMessages((prev) => [...prev, data.message]);
      }
      loadConversations();
    } catch (err) {
      setError(err.message);
      setDraft(text);
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find((c) => c.exchangeId === requestId);

  return (
    <AppShell
      title="Messages"
      subtitle="Real-time Socket.IO chat with your accepted skill exchange partners."
    >
      {error && <Alert severity="error" className="mb-4">{error}</Alert>}

      {loadingConvos ? (
        <div className="flex justify-center py-20">
          <CircularProgress />
        </div>
      ) : conversations.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-3">
          <MessageSquare className="w-8 h-8 mx-auto text-blue-600" />
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">No Conversations Yet</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Messaging unlocks automatically once an exchange request is accepted.
          </p>
          <Button component={Link} to="/matching" variant="contained">
            Find Skill Matches
          </Button>
        </div>
      ) : (
        <div className="glass-card overflow-hidden grid md:grid-cols-12 h-[calc(100vh-180px)] min-h-[520px]">
          {/* Conversations List */}
          <div className="md:col-span-4 border-r border-slate-200 dark:border-slate-800 overflow-y-auto">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-800 dark:text-slate-100">
              Active Exchanges ({conversations.length})
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {conversations.map((conv) => {
                const isSelected = conv.exchangeId === requestId;
                const isOnline = onlineUserIds.includes(conv.partner?.id);
                return (
                  <Link
                    key={conv.exchangeId}
                    to={`/messages/${conv.exchangeId}`}
                    className={`flex items-center gap-3 p-4 transition-colors ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="relative">
                      <Avatar
                        src={conv.partner?.avatar_url || undefined}
                        sx={{ bgcolor: '#4F46E5', fontWeight: 700 }}
                      >
                        {conv.partner?.name?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {conv.partner?.name}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-600 text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {conv.lastMessage?.content ||
                          `${conv.offeredSkill?.name || 'Skill'} ↔ ${conv.requestedSkill?.name || 'Skill'}`}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Chat Thread */}
          <div className="md:col-span-8 flex flex-col h-full">
            {activeConversation ? (
              <>
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={activeConversation.partner?.avatar_url || undefined}
                      sx={{ bgcolor: '#4F46E5', fontWeight: 700 }}
                    >
                      {activeConversation.partner?.name?.charAt(0)?.toUpperCase()}
                    </Avatar>
                    <div className="min-w-0">
                      <Link
                        to={`/students/${activeConversation.partner?.id}`}
                        className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 truncate block"
                      >
                        {activeConversation.partner?.name}
                      </Link>
                      <p className="text-xs text-slate-500 truncate">
                        {onlineUserIds.includes(activeConversation.partner?.id)
                          ? 'Online'
                          : 'Offline'}{' '}
                        • {activeConversation.offeredSkill?.name || 'Swap'} ↔{' '}
                        {activeConversation.requestedSkill?.name || 'Swap'}
                      </p>
                    </div>
                  </div>
                  <Button
                    component={Link}
                    to={`/sessions?exchangeId=${activeConversation.exchangeId}`}
                    size="small"
                    variant="outlined"
                    startIcon={<Calendar className="w-3.5 h-3.5" />}
                  >
                    Schedule Session
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40">
                  {loadingMsgs ? (
                    <div className="flex justify-center py-10">
                      <CircularProgress size={26} />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="text-center text-sm text-slate-400 py-10">
                      Say hello and coordinate your first skill exchange session!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.sender_id === user?.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                              isMine
                                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-xs'
                                : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-xs'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                            <p
                              className={`text-[10px] mt-1 ${
                                isMine ? 'text-blue-100 text-right' : 'text-slate-400'
                              }`}
                            >
                              {new Date(msg.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  {typingPartner && (
                    <p className="text-xs italic text-slate-400 px-2">{typingPartner}</p>
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
                >
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Write a message..."
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    disabled={sending}
                  />
                  <IconButton
                    type="submit"
                    color="primary"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                  >
                    <Send className="w-5 h-5" />
                  </IconButton>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
                Select a conversation to start messaging.
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
