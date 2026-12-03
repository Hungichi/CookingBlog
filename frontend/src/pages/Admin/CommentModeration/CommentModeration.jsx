import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import StatusBadge from "../../../components/admin/StatusBadge";
import FilterTabs from "../../../components/admin/FilterTabs";
import {
  getAdminComments,
  approveAdminComment,
  deleteAdminComment,
  getErrorMessage,
} from "../../../services/adminService";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";
import EmptyState from "../../../components/common/EmptyState";
import { FiMessageSquare } from "react-icons/fi";
const TABS = ["All", "Reported"];

export default function CommentModeration() {
  const [comments, setComments] = useState([]);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchComments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminComments(tab === "Reported" ? { filter: "reported" } : {});
      setComments(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Duyet: bo qua cac bao cao, binh luan tro ve binh thuong
  const approve = async (comment) => {
    try {
      await approveAdminComment(comment._id);
      setComments((prev) =>
        prev
          .map((c) => (c._id === comment._id ? { ...c, reportCount: 0, reportReasons: [] } : c))
          // dang o tab Reported thi bo binh luan vua duyet
          .filter((c) => tab !== "Reported" || c.reportCount > 0)
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const remove = async (comment) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa bình luận này (kèm các trả lời)?")) return;
    try {
      await deleteAdminComment(comment._id);
      setComments((prev) => prev.filter((c) => c._id !== comment._id));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comment Moderation</h1>
        <FilterTabs options={TABS} value={tab} onChange={setTab} />
      </div>

            {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchComments} />
      ) : comments.length === 0 ? (
        <EmptyState
          icon={FiMessageSquare}
          title={tab === "Reported" ? "Không có bình luận bị báo cáo" : "Chưa có bình luận nào"}
          message={tab === "Reported" ? "Mọi bình luận đều ổn, không có gì cần xử lý." : undefined}
        />
      ) : (
        <div className="space-y-4">
          {comments.map((c) => {
            const reported = c.reportCount > 0;
            const username = c.author?.username || "Unknown";
            return (
              <div
                key={c._id}
                className={`rounded-lg border bg-white p-5 ${
                  reported ? "border-red-500" : "border-gray-200"
                }`}
              >
                {/* Hang tren: avatar, ten, bai viet, trang thai */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white ${
                        reported ? "bg-[#b23b3b]" : "bg-[#2f4a3a]"
                      }`}
                    >
                      {username.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold">{username}</span>
                    <span className="text-xs text-gray-400">on</span>
                    <span className="text-sm text-[#a8523a]">{c.post?.title || "Bài viết đã xóa"}</span>
                    {c.parent && <span className="text-xs text-gray-400">(trả lời)</span>}
                  </div>
                  {reported ? (
                    <StatusBadge color="red">Reported ({c.reportCount})</StatusBadge>
                  ) : (
                    <StatusBadge color="green">Approved</StatusBadge>
                  )}
                </div>

                {/* Noi dung */}
                <p className="mt-3 text-sm text-gray-700">{c.content}</p>

                {/* Ly do bi bao cao */}
                {reported && (
                  <p className="mt-2 text-xs text-red-600">
                    Lý do: {c.reportReasons.join(" · ")}
                  </p>
                )}

                {/* Nut hanh dong */}
                {reported ? (
                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => approve(c)}
                      className="flex items-center gap-1 rounded-md bg-green-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-green-800"
                    >
                      <FiCheck /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      className="flex items-center gap-1 rounded-md bg-red-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      <FiX /> Remove
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      className="text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}