import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiMessageCircle, FiX, FiChevronLeft, FiSend,
  FiUsers, FiMessageSquare, FiSearch,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

function Avatar({ user, size = 40 }) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
  const initial = name.charAt(0).toUpperCase();
  const cls = `rounded-full object-cover`;
  return user.avatar ? (
    <img src={user.avatar} alt={user.username} className={cls} style={{ width: size, height: size }} />
  ) : (
    <span
      className="flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initial}
    </span>
  );
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function dateSeparator(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = (now.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 animate-pulse">
      <div className="h-11 w-11 rounded-full bg-gray-200" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-24 rounded-full bg-gray-200" />
        <div className="h-3 w-36 rounded-full bg-gray-100" />
      </div>
    </div>
  );
}

export default function ChatWidget() {
  const { user: me, isLoggedIn } = useAuth();
  const { on } = useSocket();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('conversations');
  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [visible, setVisible] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
    }
  }, [open]);

  const scrollToBottom = useCallback((instant) => {
    messagesEndRef.current?.scrollIntoView({ behavior: instant ? 'instant' : 'smooth' });
  }, []);

  const fetchConversations = useCallback(() => {
    if (!isLoggedIn) return;
    setListLoading(true);
    api.get('/chat/conversations').then((res) => {
      setConversations(res.data.data || []);
    }).catch(() => {}).finally(() => setListLoading(false));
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
      const conv = conversations.find((c) => String(c.userId) === String(user.userId));
      if (conv?.unreadCount) {
        setConversations((prev) =>
          prev.map((c) => (String(c.userId) === String(user.userId) ? { ...c, unreadCount: 0 } : c))
        );
        setUnreadTotal((t) => Math.max(0, t - conv.unreadCount));
      }
    } catch { /* empty */ } finally {
      setLoading(false);
    }
  }, [conversations]);

  useEffect(() => {
    if (activeChat && !loading) {
      setTimeout(() => scrollToBottom(true), 50);
      inputRef.current?.focus();
    }
  }, [activeChat, loading, scrollToBottom]);

  useEffect(() => {
    if (activeChat && messages.length) {
      scrollToBottom(false);
    }
  }, [messages.length, activeChat, scrollToBottom]);

  // ===== SOCKET: LANG NGHE TIN NHAN REAL-TIME =====
  // Khi backend emit "new_message" (tu chatController.sendMessage),
  // event toi day voi data { _id, sender, content, createdAt, senderInfo }.
  //
  // 2 truong hop:
  //   1. Dang mo chat voi nguoi gui → hien tin nhan ngay + tu dong mark read
  //   2. Khong mo chat → badge +1, cap nhat conversation list (day len dau)
  useEffect(() => {
    if (!on) return;
    return on('new_message', (msg) => {
      if (activeChat && String(msg.sender) === String(activeChat.userId)) {
        // Truong hop 1: dang chat voi nguoi nay → them tin nhan vao man hinh
        setMessages((prev) => [...prev, msg]);
        // Tu dong danh dau da doc vi user dang xem conversation nay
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
    const content = input.trim();
    setInput('');
    setSending(true);
    try {
      const res = await api.post(`/chat/${activeChat.userId}`, { content });
      setMessages((prev) => [...prev, res.data.data]);
      setConversations((prev) => {
        const newMsg = { content: res.data.data.content, createdAt: res.data.data.createdAt, sender: me.id };
        const existing = prev.find((c) => String(c.userId) === String(activeChat.userId));
        if (existing) {
          return prev.map((c) =>
            String(c.userId) === String(activeChat.userId) ? { ...c, lastMessage: newMsg } : c
          ).sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
        }
        return [{ userId: activeChat.userId, username: activeChat.username, firstName: activeChat.firstName, lastName: activeChat.lastName, avatar: activeChat.avatar, lastMessage: newMsg, unreadCount: 0 }, ...prev];
      });
    } catch {
      setInput(content);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  if (!isLoggedIn) return null;

  const chatUserName = activeChat
    ? [activeChat.firstName, activeChat.lastName].filter(Boolean).join(' ') || activeChat.username
    : '';

  const filteredContacts = search.trim()
    ? contacts.filter((c) => {
        const q = search.toLowerCase();
        return (c.username || '').toLowerCase().includes(q) ||
          (c.firstName || '').toLowerCase().includes(q) ||
          (c.lastName || '').toLowerCase().includes(q);
      })
    : contacts;

  const filteredConversations = search.trim()
    ? conversations.filter((c) => {
        const q = search.toLowerCase();
        return (c.username || '').toLowerCase().includes(q) ||
          (c.firstName || '').toLowerCase().includes(q) ||
          (c.lastName || '').toLowerCase().includes(q);
      })
    : conversations;

  let lastDateLabel = '';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Panel */}
      {open && (
        <div
          ref={panelRef}
          className={`flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xl transition-all duration-300 ease-out ${
            visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
          }`}
          style={{ width: 368, height: 520 }}
        >
          {!activeChat ? (
            <>
              {/* Header */}
              <div className="bg-gradient-to-r from-primary to-primary-dark px-5 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white tracking-tight">Messages</h3>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <FiX size={18} />
                  </button>
                </div>
                {/* Search */}
                <div className="relative mt-3">
                  <FiSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full rounded-full bg-white/15 py-2 pl-9 pr-4 text-sm text-white placeholder-white/50 outline-none focus:bg-white/20 transition-colors"
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex bg-gray-50/80">
                {[
                  { key: 'conversations', icon: FiMessageSquare, label: 'Chats' },
                  { key: 'contacts', icon: FiUsers, label: 'Contacts' },
                ].map(({ key, icon: Icon, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition-all relative ${
                      tab === key ? 'text-primary' : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <Icon size={14} /> {label}
                    {tab === key && (
                      <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-primary" />
                    )}
                  </button>
                ))}
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto">
                {listLoading ? (
                  <>
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                  </>
                ) : tab === 'conversations' ? (
                  filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-6">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 mb-3">
                        <FiMessageSquare size={24} className="text-gray-300" />
                      </div>
                      <p className="text-sm font-medium text-gray-400">
                        {search ? 'No results found' : 'No conversations yet'}
                      </p>
                      {!search && (
                        <p className="mt-1 text-xs text-gray-300">Start chatting from Contacts tab</p>
                      )}
                    </div>
                  ) : (
                    filteredConversations.map((c) => {
                      const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.username;
                      const isMine = String(c.lastMessage?.sender) === String(me.id);
                      const hasUnread = c.unreadCount > 0;
                      return (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => openChat(c)}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors group ${
                            hasUnread ? 'bg-primary/[0.03]' : ''
                          } hover:bg-gray-50`}
                        >
                          <div className="relative shrink-0">
                            <Avatar user={c} size={44} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className={`truncate text-[13px] ${hasUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                {name}
                              </p>
                              <span className="shrink-0 text-[10px] text-gray-400">
                                {c.lastMessage ? timeAgo(c.lastMessage.createdAt) : ''}
                              </span>
                            </div>
                            <p className={`truncate text-xs mt-0.5 ${hasUnread ? 'font-semibold text-gray-700' : 'text-gray-400'}`}>
                              {isMine && <span className="text-gray-400">You: </span>}
                              {c.lastMessage?.content || ''}
                            </p>
                          </div>
                          {hasUnread && (
                            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white shrink-0">
                              {c.unreadCount > 99 ? '99+' : c.unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )
                ) : (
                  filteredContacts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-6">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 mb-3">
                        <FiUsers size={24} className="text-gray-300" />
                      </div>
                      <p className="text-sm font-medium text-gray-400">
                        {search ? 'No results found' : 'No contacts yet'}
                      </p>
                      {!search && (
                        <p className="mt-1 text-xs text-gray-300">Follow users to see them here</p>
                      )}
                    </div>
                  ) : (
                    filteredContacts.map((c) => {
                      const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.username;
                      return (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => openChat(c)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors group"
                        >
                          <Avatar user={c} size={44} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium text-gray-700 group-hover:text-primary transition-colors">{name}</p>
                            <p className="truncate text-xs text-gray-400">@{c.username}</p>
                          </div>
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity text-primary">
                            <FiMessageCircle size={18} />
                          </span>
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
              <div className="flex items-center gap-2.5 bg-gradient-to-r from-primary to-primary-dark px-3 py-3">
                <button
                  type="button"
                  onClick={() => { setActiveChat(null); setSearch(''); }}
                  className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <FiChevronLeft size={20} />
                </button>
                <Link
                  to={`/profile/${activeChat.userId}`}
                  onClick={() => { setOpen(false); setActiveChat(null); }}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <Avatar user={activeChat} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white leading-tight">{chatUserName}</p>
                    <p className="text-[10px] text-white/50">@{activeChat.username}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => { setOpen(false); setActiveChat(null); }}
                  className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <FiX size={18} />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-3 py-3 bg-gradient-to-b from-gray-50/50 to-white">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <Avatar user={activeChat} size={56} />
                    <p className="mt-3 text-sm font-medium text-gray-500">{chatUserName}</p>
                    <p className="mt-1 text-xs text-gray-400">Start a conversation</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {messages.map((msg, i) => {
                      const isMine = String(msg.sender) === String(me.id);
                      const prev = messages[i - 1];
                      const next = messages[i + 1];
                      const sameSenderAsPrev = prev && String(prev.sender) === String(msg.sender);
                      const sameSenderAsNext = next && String(next.sender) === String(msg.sender);

                      const msgDate = dateSeparator(msg.createdAt);
                      let showDate = false;
                      if (msgDate !== lastDateLabel) {
                        lastDateLabel = msgDate;
                        showDate = true;
                      }

                      const isFirst = !sameSenderAsPrev;
                      const isLast = !sameSenderAsNext;

                      const radius = isMine
                        ? `${isFirst ? '1.125rem' : '0.375rem'} 0.375rem 0.375rem ${isLast ? '1.125rem' : '0.375rem'}`
                        : `0.375rem ${isFirst ? '1.125rem' : '0.375rem'} ${isLast ? '1.125rem' : '0.375rem'} 0.375rem`;

                      return (
                        <div key={msg._id}>
                          {showDate && (
                            <div className="flex items-center justify-center py-2">
                              <span className="rounded-full bg-gray-100 px-3 py-0.5 text-[10px] font-medium text-gray-400">
                                {msgDate}
                              </span>
                            </div>
                          )}
                          <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${isFirst && i > 0 ? 'mt-2' : 'mt-0.5'}`}>
                            {!isMine && isFirst && (
                              <div className="mr-1.5 mt-auto shrink-0">
                                <Avatar user={activeChat} size={24} />
                              </div>
                            )}
                            {!isMine && !isFirst && <div className="w-[30px] shrink-0" />}
                            <div
                              className={`max-w-[72%] px-3 py-1.5 text-[13px] leading-relaxed break-words ${
                                isMine
                                  ? 'bg-primary text-white'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                              style={{ borderRadius: radius }}
                            >
                              <p className="whitespace-pre-wrap">{msg.content}</p>
                              {isLast && (
                                <p className={`mt-0.5 text-[9px] leading-tight ${isMine ? 'text-white/50 text-right' : 'text-gray-400'}`}>
                                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Input */}
              <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-gray-100 bg-white px-3 py-2.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Aa"
                  maxLength={2000}
                  className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                    input.trim()
                      ? 'bg-primary text-white hover:bg-primary-dark scale-100'
                      : 'bg-gray-100 text-gray-300 scale-95'
                  } disabled:opacity-50`}
                >
                  <FiSend size={15} className={input.trim() ? '-rotate-0' : 'rotate-45'} style={{ transition: 'transform 0.2s' }} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating bubble */}
      <button
        type="button"
        onClick={() => {
          if (open) {
            setVisible(false);
            setTimeout(() => setOpen(false), 200);
          } else {
            setOpen(true);
          }
        }}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-110 active:scale-95"
        aria-label="Chat"
      >
        <FiMessageCircle
          size={24}
          className={`transition-transform duration-200 ${open ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}
          style={{ position: open ? 'absolute' : 'static' }}
        />
        <FiX
          size={24}
          className={`transition-transform duration-200 ${open ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}
          style={{ position: !open ? 'absolute' : 'static' }}
        />
        {unreadTotal > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white ring-2 ring-white animate-pulse">
            {unreadTotal > 99 ? '99+' : unreadTotal}
          </span>
        )}
      </button>
    </div>
  );
}
