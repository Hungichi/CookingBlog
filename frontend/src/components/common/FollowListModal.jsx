import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiX } from 'react-icons/fi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function FollowListModal({ userId, type, onClose, onCountChange }) {
  const { user: me, isLoggedIn } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    api
      .get(`/users/${userId}/${type}`)
      .then((res) => setUsers(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId, type]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleFollow = async (targetId, isFollowing) => {
    if (!isLoggedIn) return;
    setActionLoading(targetId);
    try {
      const res = isFollowing
        ? await api.delete(`/users/${targetId}/follow`)
        : await api.post(`/users/${targetId}/follow`);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetId ? { ...u, isFollowing: res.data.data.isFollowing } : u
        )
      );
      if (onCountChange) onCountChange(targetId, res.data.data);
    } catch { /* empty */ } finally {
      setActionLoading(null);
    }
  };

  const title = type === 'followers' ? 'Followers' : 'Following';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="relative mx-4 w-full max-w-md rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cream-dark px-5 py-4">
          <h2 className="font-heading text-lg font-bold text-secondary">{title}</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <FiX size={20} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="h-10 w-10 rounded-full bg-cream-dark" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-24 rounded bg-cream-dark" />
                    <div className="h-2.5 w-16 rounded bg-cream-dark" />
                  </div>
                </div>
              ))}
            </div>
          ) : users.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              {type === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
            </p>
          ) : (
            <div className="space-y-2">
              {users.map((u) => {
                const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username;
                const initial = name.charAt(0).toUpperCase();
                const isSelf = me && String(me.id) === String(u.id);
                return (
                  <div key={u.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-cream">
                    <Link to={`/profile/${u.id}`} onClick={onClose} className="shrink-0">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.username} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-sm font-bold text-white">
                          {initial}
                        </span>
                      )}
                    </Link>
                    <Link to={`/profile/${u.id}`} onClick={onClose} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
                      <p className="truncate text-xs text-gray-500">@{u.username}</p>
                    </Link>
                    {isLoggedIn && !isSelf && (
                      <button
                        type="button"
                        disabled={actionLoading === u.id}
                        onClick={() => toggleFollow(u.id, u.isFollowing)}
                        className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                          u.isFollowing
                            ? 'border border-cream-dark bg-white text-gray-700 hover:border-primary hover:text-primary'
                            : 'bg-primary text-white hover:bg-primary-dark'
                        }`}
                      >
                        {u.isFollowing ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
