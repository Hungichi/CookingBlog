import { useCallback, useEffect, useState } from "react";
import { FiEye, FiEyeOff, FiTrash2 } from "react-icons/fi";
import DataTable from "../../../components/admin/DataTable";
import StatusBadge from "../../../components/admin/StatusBadge";
import FilterTabs from "../../../components/admin/FilterTabs";
import {
  getAdminPosts,
  updateAdminPost,
  deleteAdminPost,
  getCategories,
  getErrorMessage,
} from "../../../services/adminService";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";

// Ten tab hien thi -> gia tri status ma backend dung
const TABS = ["All", "Published", "Draft", "Hidden"];
const TAB_TO_STATUS = { Published: "published", Draft: "draft", Hidden: "hidden" };

const statusColor = { published: "green", draft: "yellow", hidden: "gray" };
const typeColor = { recipe: "red", story: "gray" };

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// DataTable dung row.id lam key, backend tra ve _id
const toRow = (p) => ({ ...p, id: p._id });

export default function PostManagement() {
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState("All");
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState(""); // "" = tat ca danh muc
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (TAB_TO_STATUS[tab]) params.status = TAB_TO_STATUS[tab];
      if (category) params.category = category;
      const res = await getAdminPosts(params);
      setPosts(res.data.map(toRow));
    } catch (err) {
      setError(getErrorMessage(err));
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [tab, category]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Lay danh sach danh muc 1 lan de lam bo loc
  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]));
  }, []);

  // An bai = hidden; bam lan nua de hien lai (published)
  const toggleHidden = async (post) => {
    const newStatus = post.status === "hidden" ? "published" : "hidden";
    try {
      const res = await updateAdminPost(post.id, { status: newStatus });
      const updated = toRow(res.data);
      setPosts((prev) =>
        prev
          .map((p) => (p.id === updated.id ? updated : p))
          // dang loc theo tab thi bo bai khong con khop tab
          .filter((p) => !TAB_TO_STATUS[tab] || p.status === TAB_TO_STATUS[tab])
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const deletePost = async (post) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa "${post.title}"?`)) return;
    try {
      await deleteAdminPost(post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const viewPost = (post) => {
    // TODO: chuyen toi trang chi tiet bai viet khi co route, vd navigate(`/posts/${post.id}`)
    console.log("View post", post.id);
  };

  const columns = [
    { key: "title", label: "Title" },
    { key: "author", label: "Author", render: (p) => p.author?.username || "—" },
    { key: "category", label: "Category", render: (p) => p.category?.name || "—" },
    {
      key: "type",
      label: "Type",
      render: (p) => <StatusBadge color={typeColor[p.type]}>{capitalize(p.type)}</StatusBadge>,
    },
    {
      key: "status",
      label: "Status",
      render: (p) => <StatusBadge color={statusColor[p.status]}>{capitalize(p.status)}</StatusBadge>,
    },
    { key: "createdAt", label: "Date", render: (p) => formatDate(p.createdAt) },
    {
      key: "actions",
      label: "Actions",
      render: (p) => (
        <div className="flex items-center gap-3">
          <button type="button" title="Xem" onClick={() => viewPost(p)}
            className="text-gray-500 hover:text-gray-800">
            <FiEye />
          </button>
          <button type="button" title={p.status === "hidden" ? "Hiện lại" : "Ẩn"}
            onClick={() => toggleHidden(p)}
            className="text-gray-500 hover:text-gray-800">
            {p.status === "hidden" ? <FiEye /> : <FiEyeOff />}
          </button>
          <button type="button" title="Xóa" onClick={() => deletePost(p)}
            className="text-red-600 hover:text-red-700">
            <FiTrash2 />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Post Management</h1>
        <div className="flex items-center gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-full border bg-white px-3 py-1.5 text-xs text-gray-600 outline-none focus:border-gray-400"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <FilterTabs options={TABS} value={tab} onChange={setTab} />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchPosts} />
      ) : (
        <DataTable columns={columns} data={posts} emptyMessage="Không có bài viết nào." />
      )}
    </div>
  );
}