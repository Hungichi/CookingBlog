import { useCallback, useEffect, useState } from "react";
import { FiUsers, FiFileText, FiCheckCircle, FiFlag, FiBell } from "react-icons/fi";
import StatCard from "../../../components/admin/StatCard";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";
import EmptyState from "../../../components/common/EmptyState";
import { getAdminDashboard, getErrorMessage } from "../../../services/adminService";
import { useAuth } from "../../../context/AuthContext";

// "5 min ago", "2 hours ago"... tu thoi gian tao
const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
};

const AVATAR_COLORS = ["#A94F36", "#344B3B", "#4A6FA5", "#6B4C9A"];

export default function Dashboard() {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminDashboard();
      setStats(res.data.stats);
      setActivities(res.data.activities);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const cards = stats
    ? [
        { title: "Total Users", icon: FiUsers, iconClass: "bg-green-100 text-green-700", ...stats.totalUsers },
        { title: "Total Posts", icon: FiFileText, iconClass: "bg-orange-100 text-[#a8523a]", ...stats.totalPosts },
        { title: "Published", icon: FiCheckCircle, iconClass: "bg-green-100 text-green-700", ...stats.published },
        { title: "Pending Reports", icon: FiFlag, iconClass: "bg-red-100 text-red-600", ...stats.pendingReports },
      ]
    : [];

  return (
    <div>
      {/* Tieu de + chuong + avatar */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex items-center gap-4">
          <button type="button" title="Thông báo" className="text-gray-600 hover:text-gray-900">
            <FiBell size={20} />
          </button>
          {currentUser?.avatar ? (
            <img src={currentUser.avatar} alt={currentUser.username} className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
              {(currentUser?.username || "A").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Đang tải số liệu..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboard} />
      ) : (
        <>
          {/* 4 the so lieu */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((c) => (
              <StatCard key={c.title} {...c} />
            ))}
          </div>

          {/* Hoat dong gan day */}
          <div className="mt-6 rounded-lg border bg-white p-5">
            <h2 className="mb-4 text-lg font-semibold">Recent Activity</h2>

            {activities.length === 0 ? (
              <EmptyState title="Chưa có hoạt động nào" compact />
            ) : (
              <ul>
                {activities.map((a) => {
                  const initial = (a.actor || "?").charAt(0).toUpperCase();
                  const colorIdx = [...(a.actor || "")].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_COLORS.length;
                  return (
                    <li
                      key={a.id}
                      className="flex items-center gap-3 border-b py-3 text-sm last:border-b-0"
                    >
                      {a.avatar ? (
                        <img src={a.avatar} alt={a.actor} className="h-8 w-8 shrink-0 rounded-full object-cover" />
                      ) : (
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: AVATAR_COLORS[colorIdx] }}
                        >
                          {initial}
                        </div>
                      )}
                      <p className="flex-1 min-w-0">
                        <span className="font-semibold">{a.actor}</span>{" "}
                        {a.action && <span className="text-gray-600">{a.action} </span>}
                        {a.target && <span className="text-[#a8523a]">{a.target}</span>}
                      </p>
                      <span className="shrink-0 text-xs text-gray-400">{timeAgo(a.createdAt)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}