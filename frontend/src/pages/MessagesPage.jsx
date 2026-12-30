import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, Volume2, VolumeX, Check, CheckCheck, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { getErrorMessage } from '../services/api';
import { formatTimeAgo, getAvatarFallback } from '../utils/format';

const QUICK_REPLIES = ['On my way!', 'I have reached your location.', 'Could you share the gate/flat number?', 'Thank you, confirmed!'];

export default function MessagesPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, isUserOnline, soundMuted, toggleMute, playChime } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const typingTimer = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/conversations');
      setConversations(data.conversations || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  const loadMessages = useCallback(async (id) => {
    if (!id) return;
    try {
      const { data } = await api.get(`/messages/${id}`);
      setActiveConv(data.conversation);
      setMessages(data.messages || []);
      setConversations((prev) => prev.map((c) => (c.id === Number(id) ? { ...c, unreadCount: 0 } : c)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (conversationId) loadMessages(conversationId);
    else if (conversations.length > 0 && !activeConv) loadMessages(conversations[0].id);
  }, [conversationId, conversations.length]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, typingUser]);

  useEffect(() => {
    if (!socket || !activeConv?.id) return;
    socket.emit('join_conversation', activeConv.id);
    const onNewMessage = (msg) => {
      if (Number(msg.conversation_id) === Number(activeConv.id)) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (msg.sender_id !== user?.id && !soundMuted) playChime();
      }
      loadConversations();
    };
    const onTyping = ({ conversationId: cid, userId, userName, isTyping }) => {
      if (Number(cid) === Number(activeConv.id) && Number(userId) !== Number(user?.id)) setTypingUser(isTyping ? userName : null);
    };
    const onRead = ({ conversationId: cid, readBy }) => {
      if (Number(cid) === Number(activeConv.id) && Number(readBy) !== Number(user?.id)) {
        setMessages((prev) => prev.map((m) => (m.sender_id === user?.id ? { ...m, is_read: true } : m)));
      }
    };
    socket.on('new_message', onNewMessage);
    socket.on('user_typing', onTyping);
    socket.on('messages_read', onRead);
    return () => {
      socket.emit('leave_conversation', activeConv.id);
      socket.off('new_message', onNewMessage);
      socket.off('user_typing', onTyping);
      socket.off('messages_read', onRead);
    };
  }, [socket, activeConv?.id, user?.id, soundMuted, playChime, loadConversations]);

  const handleTyping = (value) => {
    setDraft(value);
    if (!socket || !activeConv?.id) return;
    socket.emit('typing', { conversationId: activeConv.id, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit('typing', { conversationId: activeConv.id, isTyping: false }), 1200);
  };

  const sendText = async (text, messageType = 'text') => {
    if (!text.trim() || !activeConv?.id) return;
    setSending(true);
    try {
      const { data } = await api.post('/messages', { conversation_id: activeConv.id, body: text.trim(), message_type: messageType });
      setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
      setDraft('');
      socket?.emit('typing', { conversationId: activeConv.id, isTyping: false });
      loadConversations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout
      title="Messages"
      subtitle="Private real-time booking conversations."
      actions={
        <button onClick={toggleMute} className="btn-secondary !py-2 text-xs">
          {soundMuted ? <VolumeX className="h-4 w-4 text-slate-500" /> : <Volume2 className="h-4 w-4 text-blue-600" />}
          {soundMuted ? 'Muted' : 'Sound On'}
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : conversations.length === 0 ? (
        <div className="card p-12 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-700">No conversations yet</p>
        </div>
      ) : (
        <div className="card grid h-[calc(100vh-190px)] min-h-[480px] overflow-hidden md:grid-cols-12">
          <div className="overflow-y-auto border-r border-slate-100 md:col-span-4">
            {conversations.map((c) => {
              const other = c.otherUser;
              const online = other && isUserOnline(other.id);
              return (
                <button key={c.id} onClick={() => navigate(`/messages/${c.id}`)} className={`flex w-full items-center gap-3 border-b border-slate-50 p-4 text-left transition ${activeConv?.id === c.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'}`}>
                  <div className="relative shrink-0">
                    <img src={other?.avatar_url || getAvatarFallback(other?.full_name)} alt="" className="h-11 w-11 rounded-xl object-cover" />
                    <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${online ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">{other?.full_name || 'User'}</p>
                      <span className="shrink-0 text-[10px] text-slate-400">{formatTimeAgo(c.last_message_at)}</span>
                    </div>
                    <p className="truncate text-[11px] font-medium text-blue-600">{c.booking?.booking_code || 'Direct'}</p>
                    <p className="truncate text-xs text-slate-500">{c.last_message_preview || 'No messages yet'}</p>
                  </div>
                  {c.unreadCount > 0 && <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">{c.unreadCount}</span>}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col md:col-span-8">
            {activeConv ? (
              <>
                <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
                  <img src={activeConv.otherUser?.avatar_url || getAvatarFallback(activeConv.otherUser?.full_name)} alt="" className="h-10 w-10 rounded-xl object-cover" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{activeConv.otherUser?.full_name}</p>
                    <p className="text-xs text-slate-500">
                      <span className={isUserOnline(activeConv.otherUser?.id) ? 'font-semibold text-emerald-600' : 'text-slate-400'}>
                        {isUserOnline(activeConv.otherUser?.id) ? '● Online' : '○ Offline'}
                      </span>
                      {activeConv.booking && ` • ${activeConv.booking.service_title}`}
                    </p>
                  </div>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-5">
                  {messages.map((m) => {
                    const isMine = Number(m.sender_id) === Number(user?.id);
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${isMine ? 'rounded-br-sm bg-gradient-to-r from-blue-600 to-violet-600 text-white' : 'rounded-bl-sm bg-white text-slate-800 border border-slate-100'}`}>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${isMine ? 'text-blue-100' : 'text-slate-400'}`}>
                            <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isMine && (m.is_read ? <CheckCheck className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {typingUser && <p className="text-xs italic text-slate-500">{typingUser} is typing...</p>}
                  <div ref={endRef} />
                </div>
                <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2">
                  {QUICK_REPLIES.map((qr) => (
                    <button key={qr} type="button" onClick={() => sendText(qr, 'quick_reply')} className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">{qr}</button>
                  ))}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); sendText(draft); }} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3.5">
                  <input value={draft} onChange={(e) => handleTyping(e.target.value)} placeholder="Type a message..." className="input-field !rounded-full" />
                  <button type="submit" disabled={sending || !draft.trim()} className="btn-primary !rounded-full !p-3"><Send className="h-4 w-4" /></button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Select a conversation</div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
