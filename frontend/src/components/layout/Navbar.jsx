import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  FiMenu, FiX, FiSearch, FiBell, FiPlus, FiBookmark,
  FiUser, FiEdit2, FiLogOut, FiGrid,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/categories', label: 'Categories' },
  { to: '/about', label: 'About Us' },
];

function UserAvatar({ user, size = 'h-9 w-9' }) {
  const initial = (user.firstName || user.username || '?').charAt(0).toUpperCase();
  return user.avatar ? (
    <img src={user.avatar} alt={user.username} className={`${size} rounded-full object-cover`} />
  ) : (
    <span
      className={`${size} flex items-center justify-center rounded-full bg-cream-dark text-sm font-semibold text-primary`}
    >
      {initial}
    </span>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef(null);
  const { user, isLoggedIn, logout } = useAuth();
  const { on } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const fetchUnread = useCallback(() => {
    if (!isLoggedIn) return;
    api.get('/notifications/unread-count').then((res) => {
      setUnreadCount(res.data.count || 0);
    }).catch(() => {});
  }, [isLoggedIn]);

  // Polling fallback: goi API dem thong bao chua doc moi 30 giay
  // Phong truong hop WebSocket mat ket noi, van co du lieu gan dung
  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [fetchUnread]);

  // ===== SOCKET: LANG NGHE THONG BAO REAL-TIME =====
  // Khi backend emit "new_notification" (tu emitNotification.js),
  // event toi day → badge +1 tuc thi, khong can doi polling 30 giay.
  // Luong: User A like bai → backend emit → socket gui toi room cua minh → day chay
  useEffect(() => {
    if (!on) return;
    return on('new_notification', () => {
      setUnreadCount((c) => c + 1);
    });
  }, [on]);

  useEffect(() => {
    if (location.pathname === '/notifications') setUnreadCount(0);
  }, [location.pathname]);

  // Đóng menu avatar khi bấm ra ngoài hoặc nhấn Esc
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const menuItemClass =
    'flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-cream hover:text-primary';

  return (
    <header className="bg-white sticky top-0 z-50 border-b border-cream-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-primary text-xl">&#9752;</span>
            <span className="font-heading font-bold text-lg text-secondary">
              The Daily Plate
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-primary'
                      : 'text-gray-600 hover:text-primary'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-4">
            <Link to="/explore" className="text-gray-500 hover:text-primary transition-colors">
              <FiSearch size={20} />
            </Link>

            {isLoggedIn ? (
              <>
                <Link to="/saved" className="text-gray-500 hover:text-primary transition-colors">
                  <FiBookmark size={20} />
                </Link>
                <Link to="/notifications" className="relative text-gray-500 hover:text-primary transition-colors">
                  <FiBell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold px-1 leading-none">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/create"
                  className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  <FiPlus size={16} />
                  Create Post
                </Link>

                {/* Avatar + menu */}
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-label="Account menu"
                    className="rounded-full focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <UserAvatar user={user} />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-cream-dark bg-white shadow-lg"
                    >
                      <div className="border-b border-cream-dark px-4 py-3">
                        <p className="truncate text-sm font-semibold text-secondary">
                          {[user.firstName, user.lastName].filter(Boolean).join(' ') || user.username}
                        </p>
                        <p className="truncate text-xs text-gray-500">{user.email}</p>
                      </div>
                      <Link to={`/profile/${user.id}`} onClick={() => setMenuOpen(false)} className={menuItemClass}>
                        <FiUser size={16} /> My Profile
                      </Link>
                      <Link to="/profile/edit" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                        <FiEdit2 size={16} /> Edit Profile
                      </Link>
                      {user.role === 'admin' && (
                        <Link to="/admin" onClick={() => setMenuOpen(false)} className={menuItemClass}>
                          <FiGrid size={16} /> Admin Dashboard
                        </Link>
                      )}
                      <button type="button" onClick={handleLogout} className={`${menuItemClass} border-t border-cream-dark`}>
                        <FiLogOut size={16} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-primary hover:underline">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden text-gray-600"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <nav className="md:hidden bg-white border-t border-cream-dark px-4 pb-4">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block py-3 text-sm font-medium border-b border-cream-dark ${
                  isActive ? 'text-primary' : 'text-gray-600'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}

          {isLoggedIn ? (
            <>
              <Link to="/saved" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-gray-600 border-b border-cream-dark">
                Saved Posts
              </Link>
              <Link to="/notifications" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-sm font-medium text-gray-600 border-b border-cream-dark">
                Notifications
                {unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 flex items-center justify-center rounded-full bg-red-500 text-white text-[11px] font-bold px-1.5">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
              <Link to={`/profile/${user.id}`} onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-gray-600 border-b border-cream-dark">
                My Profile
              </Link>
              <Link to="/profile/edit" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-gray-600 border-b border-cream-dark">
                Edit Profile
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-gray-600 border-b border-cream-dark">
                  Admin Dashboard
                </Link>
              )}
              <Link
                to="/create"
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex items-center justify-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg"
              >
                <FiPlus size={16} />
                Create Post
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cream-dark py-2 text-sm font-medium text-gray-700"
              >
                <FiLogOut size={16} /> Sign Out
              </button>
            </>
          ) : (
            <div className="mt-3 flex gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg border border-primary py-2 text-center text-sm font-medium text-primary"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg bg-primary py-2 text-center text-sm font-medium text-white"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}