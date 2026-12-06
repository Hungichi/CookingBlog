import { useCallback, useEffect, useState } from "react";
import { FiSearch, FiSlash, FiCheckCircle, FiTrash2, FiShield } from "react-icons/fi";
import { useAuth } from "../../../context/AuthContext";
import DataTable from "../../../components/admin/DataTable";
import StatusBadge from "../../../components/admin/StatusBadge";
import {
  getAdminUsers,
  updateAdminUser,
  deleteAdminUser,
  getErrorMessage,
} from "../../../services/adminService";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";

const avatarColors = ["bg-[#a8523a]", "bg-[#2f4a3a]"];

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// DataTable dung row.id lam key, backend tra ve _id
const toRow = (u) => ({ ...u, id: u._id });

const ORIGINAL_ADMIN_EMAIL = 'admin@thedailyplate.com';

export default function UserManagement() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState(""); // tu khoa da "chot" de goi API
  const [roleFilter, setRoleFilter] = useState(""); // "" | "user" | "admin"
  const [statusFilter, setStatusFilter] = useState(""); // "" | "active" | "suspended"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Doi nguoi dung ngung go 400ms roi moi tim, tranh goi API moi lan bam phim
  useEffect(() => {
    const timer = setTimeout(() => setSearch(keyword.trim()), 400);
    return () => clearTimeout(timer);
  }, [keyword]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await getAdminUsers(params);
      setUsers(res.data.map(toRow));
    } catch (err) {
      setError(getErrorMessage(err));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const toggleStatus = async (user) => {
    const newStatus = user.status === "suspended" ? "active" : "suspended";
    const action = newStatus === "suspended" ? "khóa" : "mở khóa";
    if (!window.confirm(`Bạn muốn ${action} tài khoản "${user.username}"?`)) return;
    try {
      const res = await updateAdminUser(user.id, { status: newStatus });
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: res.data.status } : u))
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Doi vai tro user <-> admin
  const changeRole = async (user, newRole) => {
    if (newRole === user.role) return;
    const label = newRole === "admin" ? "cấp quyền ADMIN cho" : "bỏ quyền admin của";
    if (!window.confirm(`Bạn muốn ${label} "${user.username}"?`)) return;
    try {
      const res = await updateAdminUser(user.id, { role: newRole });
      setUsers((prev) =>
        prev
          .map((u) => (u.id === user.id ? { ...u, role: res.data.role } : u))
          // dang loc theo role thi bo user khong con khop
          .filter((u) => !roleFilter || u.role === roleFilter)
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const removeUser = async (user) => {
    if (!window.confirm(`Xóa người dùng "${user.username}"? Không thể hoàn tác.`)) return;
    try {
      await deleteAdminUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: "username",
      label: "User",
      render: (u) => (
        <div className="flex items-center gap-3">
          {u.avatar ? (
            <img src={u.avatar} alt={u.username} className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium text-white ${
                avatarColors[u.username.length % 2]
              }`}
            >
              {u.username.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="font-medium">{u.username}</span>
        </div>
      ),
    },
    { key: "email", label: "Email" },
    {
      key: "role",
      label: "Role",
      render: (u) => {
        const isOriginal = u.email === ORIGINAL_ADMIN_EMAIL;
        const isSelf = u.id === me?.id;
        if (isOriginal) {
          return (
            <span className="inline-flex items-center gap-1 rounded-md border border-gray-800 bg-gray-800 px-2 py-1 text-xs font-semibold text-white">
              <FiShield size={12} /> Admin
            </span>
          );
        }
        return (
          <select
            value={u.role}
            onChange={(e) => changeRole(u, e.target.value)}
            disabled={isSelf}
            className={`rounded-md border px-2 py-1 text-xs outline-none focus:border-gray-400 ${
              u.role === "admin" ? "border-gray-800 bg-gray-800 font-semibold text-white" : "bg-white"
            } ${isSelf ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        );
      },
    },
    { key: "postsCount", label: "Posts" },
    {
      key: "status",
      label: "Status",
      render: (u) => (
        <StatusBadge color={u.status === "suspended" ? "red" : "green"}>
          {capitalize(u.status)}
        </StatusBadge>
      ),
    },
    { key: "createdAt", label: "Joined", render: (u) => formatDate(u.createdAt) },
    {
      key: "actions",
      label: "Actions",
      render: (u) => {
        const isOriginal = u.email === ORIGINAL_ADMIN_EMAIL;
        const isSelf = u.id === me?.id;
        const isProtected = isOriginal || isSelf;
        return (
          <div className="flex items-center gap-3 text-gray-500">
            <button
              type="button"
              title={isProtected ? "Không thể thay đổi" : u.status === "suspended" ? "Mở khóa" : "Khóa"}
              onClick={() => !isProtected && toggleStatus(u)}
              disabled={isProtected}
              className={isProtected ? "cursor-not-allowed opacity-30" : u.status === "suspended" ? "text-green-600 hover:text-green-700" : "hover:text-gray-900"}
            >
              {u.status === "suspended" ? <FiCheckCircle size={16} /> : <FiSlash size={16} />}
            </button>
            <button
              type="button"
              title={isProtected ? "Không thể xóa" : "Xóa"}
              onClick={() => !isProtected && removeUser(u)}
              disabled={isProtected}
              className={isProtected ? "cursor-not-allowed opacity-30" : "text-red-500 hover:text-red-700"}
            >
              <FiTrash2 size={16} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">User Management</h1>
        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-gray-400"
          >
            <option value="">All roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-gray-400"
          >
            <option value="">All status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <div className="relative w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search users..."
              className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-gray-400"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : (
        <DataTable columns={columns} data={users} emptyMessage="Không tìm thấy người dùng" />
      )}
    </div>
  );
}