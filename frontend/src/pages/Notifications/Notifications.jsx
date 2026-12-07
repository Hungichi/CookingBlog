import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiBell, FiHeart, FiMessageSquare, FiUserPlus, FiArrowLeft, FiCheck, FiFileText,
} from 'react-icons/fi';
import api from '../../services/api';

function getNotifLink(notif) {
  if (!notif.post) {
    if (notif.type === 'new_follower' && notif.sender) return `/profile/${notif.sender._id}`;
    return null;
  }
  const prefix = notif.post.type === 'story' ? '/story' : '/recipe';
  const base = `${prefix}/${notif.post._id}`;
  if ((notif.type === 'post_commented' || notif.type === 'comment_reply') && notif.comment) {
    return `${base}#comment-${notif.comment._id}`;
  }
  return base;
}

const TYPE_CONFIG = {
  post_liked: { icon: FiHeart, color: 'text-red-500 bg-red-50', label: 'liked your post' },
  post_commented: { icon: FiMessageSquare, color: 'text-blue-500 bg-blue-50', label: 'commented on your post' },
  comment_reply: { icon: FiMessageSquare, color: 'text-primary bg-primary/10', label: 'replied to your comment' },
  new_follower: { icon: FiUserPlus, color: 'text-green-500 bg-green-50', label: 'started following you' },
  new_post: { icon: FiFileText, color: 'text-purple-500 bg-purple-50', label: 'published a new post' },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [unreadCount, setUnreadCount] = useState(0);

  const token = localStorage.getItem('token');

  const fetchNotifications = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', { params: { page, limit: 20 } });
      setNotifications(data.data);
      setPagination(data.pagination);
      setUnreadCount(data.unreadCount);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchNotifications();
    else setLoading(false);
  }, [token]);

  const markRead = async (notifId) => {
    try {
      await api.put(`/notifications/${notifId}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notifId ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch { /* empty */ }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch { /* empty */ }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center gap-4">
        <FiBell size={48} className="text-gray-300" />
        <p className="text-gray-500">Please log in to see your notifications.</p>
        <Link to="/login" className="text-primary hover:underline text-sm font-medium">Log In</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-400 hover:text-gray-600 transition-colors">
              <FiArrowLeft size={20} />
            </Link>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
              <FiBell className="text-primary" size={24} />
              Notifications
              {unreadCount > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-primary text-white text-xs font-bold rounded-full">
                  {unreadCount}
                </span>
              )}
            </h1>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 text-sm text-primary hover:text-primary-dark font-medium transition-colors"
            >
              <FiCheck size={16} />
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse flex gap-3">
                <div className="w-10 h-10 rounded-full bg-cream-dark" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-cream-dark rounded w-3/4" />
                  <div className="h-3 bg-cream-dark rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16">
            <FiBell size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No notifications yet</p>
            <p className="text-gray-400 text-sm mt-1">
              When someone interacts with your posts, you'll see it here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notif) => {
              const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.post_liked;
              const Icon = config.icon;
              const link = getNotifLink(notif);

              const handleClick = () => {
                if (!notif.read) markRead(notif._id);
                if (link) navigate(link);
              };

              return (
                <div
                  key={notif._id}
                  onClick={handleClick}
                  className={`flex items-start gap-3 p-4 rounded-xl transition-colors cursor-pointer ${
                    notif.read ? 'bg-white hover:bg-gray-50' : 'bg-primary/5 hover:bg-primary/10'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${config.color}`}>
                    <Icon size={18} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold text-gray-900">{notif.sender?.username}</span>
                      {' '}{config.label}
                      {notif.post && (
                        <>
                          {' '}
                          <span className="font-medium text-primary">{notif.post.title}</span>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{timeAgo(notif.createdAt)}</p>
                  </div>

                  {!notif.read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 mt-1.5" />
                  )}
                </div>
              );
            })}

            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 pt-6">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => fetchNotifications(p)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      p === pagination.page
                        ? 'bg-primary text-white'
                        : 'bg-white text-gray-600 hover:bg-cream-dark'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
