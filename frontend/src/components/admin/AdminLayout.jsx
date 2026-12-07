import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { FiGrid, FiUsers, FiFileText, FiMessageSquare, FiFlag, FiLogOut, FiHome } from "react-icons/fi";
import { LuChefHat } from "react-icons/lu";
import { useAuth } from "../../context/AuthContext";

const menu = [
  { to: "/admin", label: "Dashboard", icon: FiGrid, end: true },
  { to: "/admin/users", label: "Users", icon: FiUsers },
  { to: "/admin/posts", label: "Posts", icon: FiFileText },
  { to: "/admin/comments", label: "Comments", icon: FiMessageSquare },
  { to: "/admin/reports", label: "Reports", icon: FiFlag },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
    isActive
      ? "bg-neutral-700 text-white"
      : "text-gray-400 hover:bg-neutral-800 hover:text-gray-200"
  }`;

export default function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  // Dang xuat bang AuthContext: huy token o backend, xoa token + user, ve trang chu
const handleLogout = async () => {
  if (!window.confirm("Bạn muốn đăng xuất?")) return;
  setLoggingOut(true);
  await logout();
  navigate("/", { replace: true });
};

  return (
    <div className="flex min-h-screen bg-gray-100 font-body text-[#1a1a1a]">
      <aside className="flex w-56 shrink-0 flex-col bg-neutral-900 p-4">
        <div className="mb-6 flex items-center gap-2 px-3">
          <LuChefHat size={20} className="text-primary" />
          <span className="font-heading text-lg font-bold text-white">Admin Panel</span>
        </div>

        <nav className="space-y-1">
          {menu.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="my-4 border-t border-neutral-700" />

        <Link
          to="/"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-400 transition-colors hover:bg-neutral-800 hover:text-gray-200"
        >
          <FiHome size={18} />
          Back to Homepage
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-400 transition-colors hover:bg-neutral-800 hover:text-red-400 disabled:opacity-50"
        >
          <FiLogOut size={18} />
          {loggingOut ? "Đang đăng xuất..." : "Logout"}
        </button>
      </aside>

      {/* Noi dung: moi <h1> trong cac trang con tu dung font serif */}
      <main className="min-w-0 flex-1 p-8 [&_h1]:font-heading [&_h1]:text-3xl [&_h1]:font-bold">
        <Outlet />
      </main>
    </div>
  );
}