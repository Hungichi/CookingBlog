import { useCallback, useEffect, useRef, useState } from 'react';
import { FiMessageCircle, FiX, FiChevronLeft, FiSend, FiUsers, FiMessageSquare } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

function Avatar({ user, size = 'h-10 w-10' }) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
  const initial = name.charAt(0).toUpperCase();
  return user.avatar ? (
    <img src={user.avatar} alt={user.username} className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`${size} flex items-center justify-center rounded-full bg-secondary text-sm font-bold text-white`}>
      {initial}
    </span>
  );
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function ChatWidget() {
  const { user: me, isLoggedIn } = useAuth();
  const { on, connected } = useSocket();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('conversations');
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const fetchConversations = useCallback(() => {
    if (!isLoggedIn) return;
    api.get('/chat/conversations').then((res) => {
      setConversations(res.data.data || []);
    }).catch(() => {});
  }, [isLoggedIn]);

  const fetchContacts = useCallback(() => {
    if (!isLoggedIn) return;
    api.get('/chat/contacts').then((res) => {
      setContacts(res.data.data || []);
    }).catch(() => {});
  }, [isLoggedIn]);

  const fetchUnreadCount = useCallback(() => {
    if (!isLoggedIn) return;
    api.get('/chat/unread-count').then((res) => {
      setUnreadTotal(res.data.count || 0);
    }).catch(() => {});
  }, [isLoggedIn]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (!open) return;
    fetchConversations();
    fetchContacts();
  }, [open, fetchConversations, fetchContacts]);

  const openChat = useCallback(async (user) => {
    setActiveChat(user);
    setMessages([]);
    setLoading(true);
    try {
      const res = await api.get(`/chat/${user.userId}`);
      setMessages(res.data.data || []);
      setConversations((prev) =>
        prev.map((c) => (c.userId === user.userId ? { ...c, unreadCount: 0 } : c))
      );
      setUnreadTotal((t) => {
        const conv = conversations.find((c) => c.userId === user.userId);
        return Math.max(0, t - (conv?.unreadCount || 0));
      });
    } catch { /* empty */ } finally {
      setLoading(false);
    }
  }, [conversations]);

  useEffect(() => {
    if (activeChat) {
      setTimeout(scrollToBottom, 100);
      inputRef.current?.focus();
    }
  }, [activeChat, messages.length, scrollToBottom]);

  useEffect(() => {
    if (!on) return;
    return on('new_message', (msg) => {
      if (activeChat && String(msg.sender) === String(activeChat.userId)) {
        setMessages((prev) => [...prev, msg]);
        api.put(`/chat/${activeChat.userId}/read`).catch(() => {});
      } else {
        setUnreadTotal((t) => t + 1);
        setConversations((prev) => {
          const existing = prev.find((c) => String(c.userId) === String(msg.sender));
          if (existing) {
            return prev.map((c) =>
              String(c.userId) === String(msg.sender)
                ? { ...c, lastMessage: { content: msg.content, createdAt: msg.createdAt, sender: msg.sender }, unreadCount: c.unreadCount + 1 }
                : c
            ).sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
          }
          if (msg.senderInfo) {
            return [{
              userId: msg.sender,
              username: msg.senderInfo.username,
              avatar: msg.senderInfo.avatar,
              firstName: '',
              lastName: '',
              lastMessage: { content: msg.content, createdAt: msg.createdAt, sender: msg.sender },
              unreadCount: 1,
            }, ...prev];
          }
          return prev;
        });
      }
    });
  }, [on, activeChat]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending || !activeChat) return;
    setSending(true);
    try {
      const res = await api.post(`/chat/${activeChat.userId}`, { content: input.trim() });
      setMessages((prev) => [...prev, res.data.data]);
      setInput('');
      setConversations((prev) => {
        const existing = prev.find((c) => String(c.userId) === String(activeChat.userId));
        const newMsg = { content: res.data.data.content, createdAt: res.data.data.createdAt, sender: me.id };
        if (existing) {
          return prev.map((c) =>
            String(c.userId) === String(activeChat.userId)
              ? { ...c, lastMessage: newMsg }
              : c
          ).sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
        }
        return [{ userId: activeChat.userId, username: activeChat.username, firstName: activeChat.firstName, lastName: activeChat.lastName, avatar: activeChat.avatar, lastMessage: newMsg, unreadCount: 0 }, ...prev];
      });
    } catch { /* empty */ } finally {
      setSending(false);
    }
  };

  if (!isLoggedIn) return null;

  const chatUserName = activeChat
    ? [activeChat.firstName, activeChat.lastName].filter(Boolean).join(' ') || activeChat.username
    : '';

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-gray-200 flex flex-col overflow-hidden" style={{ height: '480px' }}>
          {!activeChat ? (
            <>
              {/* Panel header */}
              <div className="flex items-center justify-between bg-primary px-4 py-3">
                <h3 className="text-sm font-bold text-white">Messages</h3>
                <button type="button" onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
                  <FiX size={18} />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100">
                <button
                  type="button"
                  onClick={() => setTab('conversations')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
                    tab === 'conversations' ? 'text-primary border-b-2 border-primary' : 'text-gray-500 hover:text-primary'
                  }`}
                >
                  <FiMessageSquare size={14} /> Chats
                </button>
                <button
                  type="button"
                  onClick={() => setTab('contacts')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
                    tab === 'contacts' ? 'text-primary border-b-2 border-primary' : 'text-gray-500 hover:text-primary'
                  }`}
                >
                  <FiUsers size={14} /> Contacts
                </button>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto">
                {tab === 'conversations' ? (
                  conversations.length === 0 ? (
                    <p className="py-12 text-center text-xs text-gray-400">No conversations yet</p>
                  ) : (
                    conversations.map((c) => {
                      const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.username;
                      const isMine = String(c.lastMessage?.sender) === String(me.id);
                      return (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => openChat(c)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-cream transition-colors"
                        >
                          <Avatar user={c} size="h-10 w-10" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <p className={`truncate text-sm ${c.unreadCount > 0 ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>{name}</p>
                              <span className="shrink-0 text-[10px] text-gray-400">{c.lastMessage ? timeAgo(c.lastMessage.createdAt) : ''}</span>
                            </div>
                            <p className={`truncate text-xs ${c.unreadCount > 0 ? 'font-semibold text-gray-800' : 'text-gray-500'}`}>
                              {isMine ? 'You: ' : ''}{c.lastMessage?.content || ''}
                            </p>
                          </div>
                          {c.unreadCount > 0 && (
                            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                              {c.unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )
                ) : (
                  contacts.length === 0 ? (
                    <p className="py-12 text-center text-xs text-gray-400">Follow users to chat with them</p>
                  ) : (
                    contacts.map((c) => {
                      const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.username;
                      return (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => openChat(c)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-cream transition-colors"
                        >
                          <Avatar user={c} size="h-10 w-10" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-700">{name}</p>
                            <p className="truncate text-xs text-gray-400">@{c.username}</p>
                          </div>
                        </button>
                      );
                    })
                  )
                )}
              </div>
            </>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 bg-primary px-3 py-3">
                <button
                  type="button"
                  onClick={() => setActiveChat(null)}
                  className="text-white/80 hover:text-white"
                >
                  <FiChevronLeft size={20} />
                </button>
                <Link
                  to={`/profile/${activeChat.userId}`}
                  onClick={() => { setOpen(false); setActiveChat(null); }}
                  className="flex items-center gap-2 min-w-0"
                >
                  <Avatar user={activeChat} size="h-8 w-8" />
                  <span className="truncate text-sm font-semibold text-white">{chatUserName}</span>
                </Link>
                <button type="button" onClick={() => { setOpen(false); setActiveChat(null); }} className="ml-auto text-white/80 hover:text-white">
                  <FiX size={18} />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-gray-50">
                {loading ? (
                  <p className="py-12 text-center text-xs text-gray-400">Loading...</p>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-gray-400">Send a message to start chatting</p>
                ) : (
                  messages.map((msg) => {
                    const isMine = String(msg.sender) === String(me.id);
                    return (
                      <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm break-words ${
                            isMine
                              ? 'bg-primary text-white rounded-br-md'
                              : 'bg-white text-gray-800 border border-gray-200 rounded-bl-md'
                          }`}
                        >
                          <p>{msg.content}</p>
                          <p className={`mt-0.5 text-[10px] ${isMine ? 'text-white/60' : 'text-gray-400'}`}>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-gray-100 bg-white px-3 py-2.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={2000}
                  className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none focus:border-primary focus:bg-white transition-colors"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-40 transition-colors"
                >
                  <FiSend size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Chat bubble */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg hover:bg-primary-dark transition-all hover:scale-105"
        aria-label="Chat"
      >
        {open ? <FiX size={24} /> : <FiMessageCircle size={24} />}
        {!open && unreadTotal > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadTotal > 99 ? '99+' : unreadTotal}
          </span>
        )}
      </button>
    </div>
  );
}
