import { useCallback, useEffect, useState } from "react";
import { FiSearch, FiEye, FiSlash, FiCheckCircle, FiTrash2 } from "react-icons/fi";
import DataTable from "../../../components/admin/DataTable";
import StatusBadge from "../../../components/admin/StatusBadge";
import {
  getAdminUsers,
  updateAdminUser,
  deleteAdminUser,
  getErrorMessage,
} from "../../../services/adminService";

const avatarColors = ["bg-[#a8523a]", "bg-[#2f4a3a]"];

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// DataTable dung row.id lam key, backend tra ve _id
const toRow = (u) => ({ ...u, id: u._id });

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState(""); // tu khoa da "chot" de goi API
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
      const res = await getAdminUsers(search ? { search } : {});
      setUsers(res.data.map(toRow));
    } catch (err) {
      setError(getErrorMessage(err));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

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

  const removeUser = async (user) => {
    if (!window.confirm(`Xóa người dùng "${user.username}"? Không thể hoàn tác.`)) return;
    try {
      await deleteAdminUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const viewUser = (user) => {
    // TODO: chuyen toi trang profile khi co route, vd navigate(`/users/${user.id}`)
    console.log("View user", user.id);
  };

  const columns = [
    {
      key: "username",
      label: "User",
      render: (u, i) => (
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
          {u.role === "admin" && (
            <span className="rounded bg-gray-800 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              ADMIN
            </span>
          )}
        </div>
      ),
    },
    { key: "email", label: "Email" },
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
      render: (u) => (
        <div className="flex items-center gap-3 text-gray-500">
          <button type="button" title="Xem" onClick={() => viewUser(u)} className="hover:text-gray-900">
            <FiEye size={16} />
          </button>
          <button
            type="button"
            title={u.status === "suspended" ? "Mở khóa" : "Khóa"}
            onClick={() => toggleStatus(u)}
            className={u.status === "suspended" ? "text-green-600 hover:text-green-700" : "hover:text-gray-900"}
          >
            {u.status === "suspended" ? <FiCheckCircle size={16} /> : <FiSlash size={16} />}
          </button>
          <button type="button" title="Xóa" onClick={() => removeUser(u)} className="text-red-500 hover:text-red-700">
            <FiTrash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">User Management</h1>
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

      {loading ? (
        <p className="py-10 text-center text-sm text-gray-400">Đang tải...</p>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={fetchUsers}
            className="mt-3 rounded-md border border-red-300 px-4 py-1.5 text-xs hover:bg-red-100">
            Thử lại
          </button>
        </div>
      ) : (
        <DataTable columns={columns} data={users} emptyMessage="Không tìm thấy người dùng" />
      )}
    </div>
  );
}